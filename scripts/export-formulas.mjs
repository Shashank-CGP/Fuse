// One-off: generate FORMULAS.xlsx from the formula registry below.
// Run with:  node scripts/export-formulas.mjs
import * as XLSX from "xlsx";
import * as fs from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

// Tell SheetJS we are in Node so it can use fs to write the file
XLSX.set_fs(fs);

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.join(__dirname, "..");

const sheets = [
  {
    name: "Overview",
    headers: ["Section", "Topic", "One-liner"],
    rows: [
      ["1", "Site weight", "AQ × Exposure — combined importance underpinning every weighted metric"],
      ["2", "Sentiment roll-up", "Site-weighted Happy / Neutral / Unhappy % and net score"],
      ["3", "Exposure totals", "Customer-level sums, available insurance, % of basket"],
      ["4", "Basket KPIs", "Counts and £ sums for the basket header strip"],
      ["5", "Basket ROI", "Exposure-weighted average of quote ROIs"],
      ["6", "Wtd. avg. score", "Site-weighted average of bureau credit scores"],
      ["7", "Threshold breach", "Quote exposure > configurable threshold"],
      ["8", "Algorithm decision", "Pass/Fail per quote + customer-level rollup"],
      ["9", "Quote state init", "Algorithm pass → Happy; fail → To Do"],
      ["10", "Filter tabs", "How customers land in each basket tab"],
      ["11", "Colour mapping", "Sentiment + credit-score score → pill colour"],
      ["12", "Mock defaults", "Seed data convenience defaults (creditExposure, profit)"],
      ["13", "Threshold config", "Persisted System Config value (£) — drives breach checks"],
    ],
  },
  {
    name: "1. Site weight",
    headers: ["Metric", "Formula", "Description", "Source"],
    rows: [
      [
        "siteWeight",
        "site.AQ × site.exposure",
        "Combined importance of a site. A high-volume site with low £ does not dominate, and vice versa.",
        "app/data/helpers.ts → siteWeight()",
      ],
      [
        "siteWeight %",
        "(site.AQ × site.exposure) / Σ(siteWeight) × 100",
        "Site's share of total combined weight across its customer (or basket). Surfaced as the % next to each sentiment pill.",
        "app/data/helpers.ts → siteWeightPct()",
      ],
    ],
  },
  {
    name: "2. Sentiment rollup",
    headers: ["Metric", "Formula", "Description", "Source"],
    rows: [
      [
        "Happy %",
        "Σ(siteWeight | sentiment = Happy) / Σ(siteWeight) × 100",
        "Share of weighted importance held by Happy sites. Sentiment lives only on sites; aggregates to quote, customer, basket.",
        "app/data/helpers.ts → rollUpSentiment()",
      ],
      [
        "Neutral %",
        "Σ(siteWeight | sentiment = Neutral) / Σ(siteWeight) × 100",
        "Share held by Neutral sites.",
        "rollUpSentiment()",
      ],
      [
        "Unhappy %",
        "Σ(siteWeight | sentiment = Unhappy) / Σ(siteWeight) × 100",
        "Share held by Unhappy sites.",
        "rollUpSentiment()",
      ],
      [
        "Net sentiment %",
        "Happy %  −  Unhappy %",
        "Range −100 … +100. Shown in the algorithm panel and customer rows.",
        "rollUpSentiment()",
      ],
      [
        "Quote sentiment (derived)",
        "rollUpSentiment( sites where site.id ∈ quote.siteIds )",
        "Quote-level sentiment is NOT stored — derived from the sites the quote covers.",
        "app/data/helpers.ts → rollUpSentimentForQuote()",
      ],
    ],
  },
  {
    name: "3. Customer exposure",
    headers: ["Metric", "Formula", "Description", "Source"],
    rows: [
      [
        "customerExposure",
        "Σ site.exposure for site in customer.sites",
        "Total £ exposure of a customer across all sites.",
        "app/data/helpers.ts → customerExposure()",
      ],
      [
        "customerCreditExposure",
        "Σ site.creditExposure for site in customer.sites",
        "Credit-insurable £ exposure of the customer.",
        "app/data/helpers.ts → customerCreditExposure()",
      ],
      [
        "greatestSiteExposure",
        "max(site.exposure) for site in customer.sites",
        "Largest single-site exposure (legacy KPI; column renamed to Total customer exp.).",
        "app/data/helpers.ts → greatestSiteExposure()",
      ],
      [
        "availableInsurance",
        "max(customer.insuranceLimit − customerExposure, 0)",
        "Headroom against the customer's insurance limit. Negative is clamped to zero (overflow shown in red).",
        "Computed inline in Customer Summary and quotes peek",
      ],
      [
        "% of basket",
        "customerExposure / Σ(customerExposure across basket) × 100",
        "Customer's share of total basket exposure. Shown in the inline quotes peek meta strip.",
        "app/baskets/[id]/BasketSummary.tsx → QuotesPeek",
      ],
    ],
  },
  {
    name: "4. Basket KPIs",
    headers: ["KPI", "Formula", "Where shown"],
    rows: [
      ["Customers", "basket.customers.length", "KPI strip"],
      ["Sites", "Σ customer.sites.length", "KPI strip"],
      ["Quotes", "Σ customer.quotes.length", "KPI strip / queue row"],
      ["Total exposure", "Σ customerExposure", "KPI strip / queue row"],
      ["Credit exposure", "Σ customerCreditExposure", "KPI strip / queue row"],
      ["Basket EAC (kWh)", "Σ site.AQ across every site", "KPI strip"],
      ["Profit", "Σ quote.profit across every quote", "Internal totals"],
      [
        "Insured (£)",
        "Σ min(customer.insuranceLimit, customerExposure)",
        "KPI strip Insured/Uninsured",
      ],
      [
        "Uninsured (£)",
        "max(totalExposure − insured, 0)",
        "KPI strip",
      ],
      [
        "Threshold breaches",
        "count(quote where quote.exposure > threshold.value)",
        "Header banner + queue row",
      ],
    ],
  },
  {
    name: "5. Basket ROI",
    headers: ["Metric", "Formula", "Description", "Source"],
    rows: [
      [
        "Basket ROI %",
        "Σ (quote.ROI × quote.exposure)  /  Σ quote.exposure",
        "Exposure-weighted average of every quote's ROI. Larger quotes pull the average more.",
        "app/baskets/[id]/BasketSummary.tsx → basketKpis() → roi",
      ],
    ],
  },
  {
    name: "6. Wtd. avg. score",
    headers: ["Metric", "Formula", "Description", "Source"],
    rows: [
      [
        "Wtd. avg. score",
        "Σ(site.AQ × site.exposure × customer.creditScore)  /  Σ(site.AQ × site.exposure)",
        "Site-weighted (AQ × Exposure) average of bureau credit scores. Customers with bigger sites by both volume and £ dominate.",
        "app/baskets/[id]/BasketSummary.tsx → basketKpis() → weightedScore",
      ],
    ],
  },
  {
    name: "7. Threshold breach",
    headers: ["Metric", "Formula", "Description", "Source"],
    rows: [
      [
        "isQuoteThresholdBreach",
        "quote.exposure > threshold.value",
        "True if a quote breaches the System Config threshold. Drives the red Threshold pill on quotes.",
        "app/data/helpers.ts → isQuoteThresholdBreach()",
      ],
      [
        "Basket breach count",
        "count(quote across basket where quote.exposure > threshold.value)",
        "Shown in basket header banner and as a count badge on the queue row.",
        "basketKpis() / CreditQueue basketTotals()",
      ],
    ],
  },
  {
    name: "8. Algorithm decision",
    headers: ["Metric", "Formula / Rule", "Description", "Source"],
    rows: [
      [
        "quote.algorithm.decision",
        '∈ { "pass", "fail" }',
        "Binary outcome computed for the quote (rationale and confidence pre-computed in payload).",
        "Type in app/data/types.ts",
      ],
      [
        "Customer rollup decision",
        '"fail" if any quote = fail; else "pass"',
        "Worst-case rollup. Surfaced in the basket customer table Algorithm column.",
        "app/data/helpers.ts → aggregateQuoteDecision()",
      ],
      [
        "Customer rollup hasMixed",
        "counts.pass > 0  AND  counts.fail > 0",
        "When true, the table shows a 'Mixed' tag with tooltip breakdown (e.g. '8 pass · 4 fail').",
        "aggregateQuoteDecision()",
      ],
    ],
  },
  {
    name: "9. Quote state",
    headers: ["Algorithm result", "Initial quote state", "Notes"],
    rows: [
      ["pass", "reviewed", "Auto-completed; appears in Completed tab"],
      ["fail", "todo", "Appears in To Do tab — needs human review"],
      [
        "—",
        "—",
        "QuoteState ∈ { todo, reviewed, insurance_pending, escalated }. Sentiment is NOT a quote state — it lives on sites and aggregates up.",
      ],
      [
        "—",
        "—",
        "Team can move quotes to reviewed, insurance_pending, or escalated. 'Reviewed' button when already reviewed acts as Undo → todo.",
      ],
    ],
  },
  {
    name: "10. Filter tabs",
    headers: ["Tab", "Customer appears when ..."],
    rows: [
      ["Basket overview", "always (no filter)"],
      ["To Do", "any quote is in state 'todo'"],
      ["Insurance Pending", "any quote is in state 'insurance_pending'"],
      ["Escalated", "any quote is in state 'escalated'"],
      ["Completed", "every quote is in state 'reviewed'"],
      ["Decision history", "always — but shows event log not customer table"],
    ],
  },
  {
    name: "11. Colour mapping",
    headers: ["Domain", "Value", "Label", "Tone"],
    rows: [
      ["Sentiment", "positive", "Happy", "green (#16a34a)"],
      ["Sentiment", "neutral", "Neutral", "amber (#f59e0b)"],
      ["Sentiment", "negative", "Unhappy", "red (#d50032)"],
      ["Credit score", "≥ 80", "—", "green"],
      ["Credit score", "60 – 79", "—", "amber"],
      ["Credit score", "< 60", "—", "red"],
      ["Algorithm", "pass", "Pass", "green"],
      ["Algorithm", "fail", "Fail", "red"],
    ],
  },
  {
    name: "12. Mock defaults",
    headers: ["Field", "Default formula", "Where set"],
    rows: [
      ["Site creditExposure", "round(exposure × 0.95)", "mkSite() in baskets.ts"],
      ["Quote creditExposure", "round(exposure × 0.95)", "mkQuote() in baskets.ts"],
      ["Quote profit", "round(exposure × 0.06)", "mkQuote() in baskets.ts"],
    ],
  },
  {
    name: "13. Threshold config",
    headers: ["Field", "Type", "Notes"],
    rows: [
      ["value", "number (£)", "Default £50,000. Drives quote-level threshold breach across the app."],
      ["percentOfCreditLimit", "number (%)", "Informational; not consumed by any current rule. Reserved for future."],
      ["log[]", "audit entries", "Append-only log of { user, oldValue, newValue, timestamp }."],
      ["Storage", "browser localStorage", "Key 'fuse:threshold'. Only persisted value in the app."],
    ],
  },
];

const wb = XLSX.utils.book_new();

for (const s of sheets) {
  const aoa = [s.headers, ...s.rows];
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  // Reasonable column widths
  const colWidths = s.headers.map((h, i) => {
    const maxData = s.rows.reduce(
      (m, r) => Math.max(m, String(r[i] ?? "").length),
      h.length,
    );
    return { wch: Math.min(Math.max(maxData + 2, 14), 80) };
  });
  ws["!cols"] = colWidths;
  // Bold the header row by setting it as the freeze
  ws["!freeze"] = { xSplit: 0, ySplit: 1 };
  XLSX.utils.book_append_sheet(wb, ws, s.name.slice(0, 31)); // sheet name max 31 chars
}

const out = path.join(repoRoot, "FORMULAS.xlsx");
XLSX.writeFile(wb, out);
console.log(`Wrote ${out}`);
