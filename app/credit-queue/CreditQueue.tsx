"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo } from "react";
import { useApp } from "@/app/providers/AppContext";
import type { Basket, Customer, Quote } from "@/app/data/types";
import { fmtDate, fmtGBP } from "@/app/data/helpers";
import { Pill } from "@/app/components/ui/Pill";
import { QuoteStateBadge } from "@/app/components/ui/StatusBadge";
import { Avatar } from "@/app/components/ui/Avatar";
import { AlertTriangle } from "lucide-react";

type View = "quotes" | "baskets";
type QuoteSubTab = "todo" | "completed" | "insurance_pending" | "escalated";
type BasketSubTab = "todo" | "completed";

export function CreditQueue() {
  const router = useRouter();
  const sp = useSearchParams();
  const view = (sp?.get("view") as View) || "baskets";
  const sub = sp?.get("sub") || (view === "quotes" ? "todo" : "todo");

  const setView = (next: View) => {
    const params = new URLSearchParams(sp?.toString());
    params.set("view", next);
    params.set("sub", "todo");
    router.push(`/credit-queue?${params.toString()}`);
  };

  const setSub = (next: string) => {
    const params = new URLSearchParams(sp?.toString());
    params.set("sub", next);
    router.push(`/credit-queue?${params.toString()}`);
  };

  return (
    <div className="mx-auto max-w-[1500px] px-6 py-6">
      <div className="flex items-baseline justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-[var(--color-crown-navy)]">Credit queue</h1>
          <p className="text-sm text-[var(--color-muted)] mt-0.5">
            All quotes and baskets awaiting credit review.
          </p>
        </div>
      </div>

      {/* Top-level view tabs */}
      <div className="mt-5 border-b border-[var(--color-border)] flex items-center gap-2">
        {(["quotes", "baskets"] as View[]).map((v) => {
          const active = view === v;
          return (
            <button
              key={v}
              onClick={() => setView(v)}
              className={[
                "px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition",
                active
                  ? "border-[var(--color-crown-blue)] text-[var(--color-crown-navy)]"
                  : "border-transparent text-[var(--color-muted)] hover:text-[var(--color-body)]",
              ].join(" ")}
            >
              {v === "quotes" ? "Quotes" : "Baskets"}
            </button>
          );
        })}
      </div>

      {view === "quotes" ? (
        <QuotesView sub={sub as QuoteSubTab} setSub={setSub} />
      ) : (
        <BasketsView sub={sub as BasketSubTab} setSub={setSub} />
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Quotes view                                                                 */
/* -------------------------------------------------------------------------- */

const QUOTE_TABS: Array<{ id: QuoteSubTab; label: string; match: (q: Quote) => boolean }> = [
  { id: "todo", label: "To Do", match: (q) => q.state === "todo" },
  {
    id: "completed",
    label: "Completed",
    match: (q) => q.state === "happy" || q.state === "neutral" || q.state === "unhappy",
  },
  { id: "insurance_pending", label: "Insurance Pending", match: (q) => q.state === "insurance_pending" },
  { id: "escalated", label: "Escalated", match: (q) => q.state === "escalated" },
];

type QuoteRow = {
  basket: Basket;
  customer: Customer;
  quote: Quote;
};

function QuotesView({ sub, setSub }: { sub: QuoteSubTab; setSub: (s: string) => void }) {
  const { baskets } = useApp();

  const allRows: QuoteRow[] = useMemo(() => {
    const out: QuoteRow[] = [];
    for (const b of baskets) {
      for (const c of b.customers) {
        for (const q of c.quotes) {
          out.push({ basket: b, customer: c, quote: q });
        }
      }
    }
    return out;
  }, [baskets]);

  const tab = QUOTE_TABS.find((t) => t.id === sub) ?? QUOTE_TABS[0];
  const rows = allRows.filter((r) => tab.match(r.quote));

  return (
    <>
      <div className="mt-4 flex items-center gap-1">
        {QUOTE_TABS.map((t) => {
          const count = allRows.filter((r) => t.match(r.quote)).length;
          const active = t.id === sub;
          return (
            <button
              key={t.id}
              onClick={() => setSub(t.id)}
              className={[
                "px-3 py-1.5 rounded-md text-sm transition",
                active
                  ? "bg-[var(--color-crown-blue)] text-white"
                  : "bg-white text-[var(--color-body)] border border-[var(--color-border)] hover:border-[var(--color-crown-blue)]",
              ].join(" ")}
            >
              {t.label}{" "}
              <span className={active ? "opacity-80" : "text-[var(--color-muted)]"}>{count}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-4 bg-white border border-[var(--color-border)] rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="cgp-table">
            <thead>
              <tr>
                <th>Quote ref</th>
                <th>Source</th>
                <th>Status</th>
                <th>Customer</th>
                <th>Reg.</th>
                <th>Lead source</th>
                <th>Account mgr</th>
                <th>CSD</th>
                <th>Quote date</th>
                <th className="text-right">Exposure</th>
                <th className="text-right">Credit Exp.</th>
                <th className="text-right">Profit</th>
                <th className="text-right">ROI</th>
                <th>Reviewing by</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && (
                <tr>
                  <td colSpan={14} className="text-center text-[var(--color-muted)] py-8">
                    No quotes in this state.
                  </td>
                </tr>
              )}
              {rows.map((r) => (
                <tr key={r.quote.id}>
                  <td>
                    <Link
                      href={`/baskets/${r.basket.id}/customer/${r.customer.id}?quote=${r.quote.id}`}
                      className="text-[var(--color-crown-blue)] font-medium hover:underline"
                    >
                      {r.quote.id}
                    </Link>
                  </td>
                  <td><Pill tone="navy">{r.basket.id}</Pill></td>
                  <td><QuoteStateBadge state={r.quote.state} /></td>
                  <td className="font-medium">{r.customer.name}</td>
                  <td className="text-[var(--color-muted)]">{r.customer.companyReg}</td>
                  <td>{r.basket.leadSource}</td>
                  <td>{r.basket.accountManager}</td>
                  <td>{fmtDate(r.quote.csd)}</td>
                  <td>{fmtDate(r.quote.quoteDate)}</td>
                  <td className="text-right tabular-nums">{fmtGBP(r.quote.exposure)}</td>
                  <td className="text-right tabular-nums">{fmtGBP(r.quote.creditExposure)}</td>
                  <td className="text-right tabular-nums">{fmtGBP(r.quote.profit)}</td>
                  <td className="text-right tabular-nums">{r.quote.roi.toFixed(1)}%</td>
                  <td>
                    {r.customer.assignedTo ? (
                      <Avatar userId={r.customer.assignedTo} showName />
                    ) : (
                      <span className="text-[var(--color-muted)] text-xs">Unassigned</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* Baskets view                                                                */
/* -------------------------------------------------------------------------- */

const BASKET_TABS: Array<{ id: BasketSubTab; label: string; match: (b: Basket) => boolean }> = [
  { id: "todo", label: "To Do", match: (b) => b.status === "todo" },
  { id: "completed", label: "Completed", match: (b) => b.status === "completed" },
];

function BasketsView({ sub, setSub }: { sub: BasketSubTab; setSub: (s: string) => void }) {
  const { baskets, threshold } = useApp();
  const tab = BASKET_TABS.find((t) => t.id === sub) ?? BASKET_TABS[0];
  const rows = baskets.filter(tab.match);

  return (
    <>
      <div className="mt-4 flex items-center gap-1">
        {BASKET_TABS.map((t) => {
          const count = baskets.filter(t.match).length;
          const active = t.id === sub;
          return (
            <button
              key={t.id}
              onClick={() => setSub(t.id)}
              className={[
                "px-3 py-1.5 rounded-md text-sm transition",
                active
                  ? "bg-[var(--color-crown-blue)] text-white"
                  : "bg-white text-[var(--color-body)] border border-[var(--color-border)] hover:border-[var(--color-crown-blue)]",
              ].join(" ")}
            >
              {t.label}{" "}
              <span className={active ? "opacity-80" : "text-[var(--color-muted)]"}>{count}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-4 bg-white border border-[var(--color-border)] rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="cgp-table">
            <thead>
              <tr>
                <th>Basket ref</th>
                <th>Name</th>
                <th>Account mgr</th>
                <th>Lead source</th>
                <th className="text-right">Customers</th>
                <th className="text-right">Sites</th>
                <th className="text-right">Quotes</th>
                <th className="text-right">Total Exp.</th>
                <th className="text-right">Credit Exp.</th>
                <th>Insurance</th>
                <th>Threshold</th>
                <th>Owner</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && (
                <tr>
                  <td colSpan={13} className="text-center text-[var(--color-muted)] py-8">
                    No baskets in this state.
                  </td>
                </tr>
              )}
              {rows.map((b) => {
                const totals = basketTotals(b, threshold.value);
                return (
                  <tr
                    key={b.id}
                    className="cursor-pointer"
                    onClick={() => (window.location.href = `/baskets/${b.id}`)}
                  >
                    <td>
                      <Link
                        href={`/baskets/${b.id}`}
                        className="text-[var(--color-crown-blue)] font-medium hover:underline"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {b.id}
                      </Link>
                    </td>
                    <td className="font-medium">{b.name}</td>
                    <td>{b.accountManager}</td>
                    <td>{b.leadSource}</td>
                    <td className="text-right tabular-nums">{totals.customers}</td>
                    <td className="text-right tabular-nums">{totals.sites}</td>
                    <td className="text-right tabular-nums">{totals.quotes}</td>
                    <td className="text-right tabular-nums">{fmtGBP(totals.exposure)}</td>
                    <td className="text-right tabular-nums">{fmtGBP(totals.creditExposure)}</td>
                    <td>
                      <span className="text-xs text-[var(--color-muted)]">
                        {Math.round((totals.insured / Math.max(totals.exposure, 1)) * 100)}% insured
                      </span>
                    </td>
                    <td>
                      {totals.thresholdBreaches > 0 ? (
                        <span className="inline-flex items-center gap-1 text-[var(--color-status-red)] text-xs font-semibold">
                          <AlertTriangle size={13} /> {totals.thresholdBreaches}
                        </span>
                      ) : (
                        <span className="text-[var(--color-muted)] text-xs">—</span>
                      )}
                    </td>
                    <td>
                      {b.owner ? (
                        <Avatar userId={b.owner} showName />
                      ) : (
                        <span className="text-[var(--color-muted)] text-xs">Unassigned</span>
                      )}
                    </td>
                    <td>{fmtDate(b.createdDate)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* Utils                                                                       */
/* -------------------------------------------------------------------------- */

function basketTotals(b: Basket, thresholdValue: number) {
  let sites = 0;
  let quotes = 0;
  let exposure = 0;
  let creditExposure = 0;
  let insured = 0;
  let thresholdBreaches = 0;
  for (const c of b.customers) {
    sites += c.sites.length;
    quotes += c.quotes.length;
    for (const s of c.sites) {
      exposure += s.exposure;
      creditExposure += s.creditExposure;
    }
    for (const q of c.quotes) {
      if (q.exposure > thresholdValue) thresholdBreaches += 1;
    }
    insured += Math.min(c.insuranceLimit, c.sites.reduce((s, x) => s + x.exposure, 0));
  }
  return {
    customers: b.customers.length,
    sites,
    quotes,
    exposure,
    creditExposure,
    insured,
    thresholdBreaches,
  };
}

