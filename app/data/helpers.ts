import type { Sentiment, AlgorithmDecision, Quote, Site } from "./types";

export function fmtGBP(n: number, opts?: { compact?: boolean }): string {
  if (opts?.compact) {
    if (Math.abs(n) >= 1_000_000) return `£${(n / 1_000_000).toFixed(2)}m`;
    if (Math.abs(n) >= 1_000) return `£${Math.round(n / 1_000)}k`;
    return `£${n.toLocaleString("en-GB")}`;
  }
  return `£${n.toLocaleString("en-GB", { maximumFractionDigits: 0 })}`;
}

export function fmtKWh(n: number): string {
  return `${n.toLocaleString("en-GB")} kWh`;
}

export function fmtPercent(n: number, digits = 1): string {
  return `${n.toFixed(digits)}%`;
}

export function fmtDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function fmtDateTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function sentimentColor(s: Sentiment): {
  bg: string;
  text: string;
  border: string;
  label: string;
} {
  switch (s) {
    case "positive":
      return {
        bg: "bg-[var(--color-status-green-50)]",
        text: "text-[var(--color-status-green)]",
        border: "border-[var(--color-status-green)]",
        label: "Happy",
      };
    case "neutral":
      return {
        bg: "bg-[var(--color-status-amber-50)]",
        text: "text-[var(--color-status-amber)]",
        border: "border-[var(--color-status-amber)]",
        label: "Neutral",
      };
    case "negative":
      return {
        bg: "bg-[var(--color-status-red-50)]",
        text: "text-[var(--color-status-red)]",
        border: "border-[var(--color-status-red)]",
        label: "Unhappy",
      };
  }
}

export function decisionColor(d: AlgorithmDecision): {
  bg: string;
  text: string;
  label: string;
} {
  switch (d) {
    case "pass":
      return {
        bg: "bg-[var(--color-status-green-50)]",
        text: "text-[var(--color-status-green)]",
        label: "Pass",
      };
    case "fail":
      return {
        bg: "bg-[var(--color-status-red-50)]",
        text: "text-[var(--color-status-red)]",
        label: "Fail",
      };
  }
}

/**
 * Weight a site by both its AQ and its exposure. Combined importance —
 * a high-AQ site with low exposure shouldn't dominate a low-AQ site with
 * high exposure (or vice versa).
 */
export function siteWeight(site: Site): number {
  return site.aq * site.exposure;
}

/**
 * Site-weighted sentiment roll-up (weighted by AQ × Exposure). Returns the
 * percentage breakdown and a single net score in -100..+100
 * (positive = +1, neutral = 0, negative = -1).
 */
export function rollUpSentiment(sites: Site[]) {
  const totalW = sites.reduce((s, x) => s + siteWeight(x), 0) || 1;
  let pos = 0,
    neu = 0,
    neg = 0;
  for (const s of sites) {
    const w = (siteWeight(s) / totalW) * 100;
    if (s.sentiment === "positive") pos += w;
    else if (s.sentiment === "neutral") neu += w;
    else neg += w;
  }
  return {
    positivePct: Math.round(pos),
    neutralPct: Math.round(neu),
    negativePct: Math.round(neg),
    net: Math.round(pos - neg),
  };
}

/** Returns this site's combined-weight share of its customer (0–100). */
export function siteWeightPct(site: Site, sites: Site[]): number {
  const total = sites.reduce((s, x) => s + siteWeight(x), 0) || 1;
  return Math.round((siteWeight(site) / total) * 100);
}

/**
 * Roll up the sentiment of the sites a specific quote covers. Quote sentiment
 * is NOT stored — it derives from the sites in `quote.siteIds`.
 */
export function rollUpSentimentForQuote(quote: Quote, customerSites: Site[]) {
  const sites = customerSites.filter((s) => quote.siteIds.includes(s.id));
  return rollUpSentiment(sites);
}

/**
 * Returns the dominant sentiment across a set of sites, weighted by AQ × Exposure.
 * Used for compact display in tables.
 */
export function dominantSentiment(sites: Site[]): Sentiment {
  const r = rollUpSentiment(sites);
  if (r.positivePct >= r.neutralPct && r.positivePct >= r.negativePct) return "positive";
  if (r.negativePct >= r.neutralPct) return "negative";
  return "neutral";
}

export function customerExposure(customer: { sites: Site[] }): number {
  return customer.sites.reduce((s, x) => s + x.exposure, 0);
}

export function customerCreditExposure(customer: { sites: Site[] }): number {
  return customer.sites.reduce((s, x) => s + x.creditExposure, 0);
}

export function greatestSiteExposure(sites: Site[]): number {
  return sites.reduce((m, s) => Math.max(m, s.exposure), 0);
}

/**
 * Threshold breach is derived at the QUOTE level — a quote breaches threshold
 * when its total exposure exceeds the System Config threshold value.
 */
export function isQuoteThresholdBreach(quote: Quote, thresholdValue: number): boolean {
  return quote.exposure > thresholdValue;
}

/**
 * The algorithm runs at the quote level (pass/fail). For a customer-level rollup,
 * we surface fail if any quote failed; otherwise pass.
 */
export function aggregateQuoteDecision(quotes: Quote[]): {
  decision: AlgorithmDecision;
  counts: Record<AlgorithmDecision, number>;
  hasMixed: boolean;
} | null {
  if (quotes.length === 0) return null;
  const counts: Record<AlgorithmDecision, number> = { pass: 0, fail: 0 };
  for (const q of quotes) counts[q.algorithm.decision] += 1;
  const decision: AlgorithmDecision = counts.fail > 0 ? "fail" : "pass";
  const hasMixed = counts.pass > 0 && counts.fail > 0;
  return { decision, counts, hasMixed };
}
