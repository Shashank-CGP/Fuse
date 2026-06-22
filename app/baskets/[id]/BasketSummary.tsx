"use client";

import Link from "next/link";
import { Fragment, useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  AlertTriangle,
  Eye,
  CheckCircle2,
  XCircle,
  AlertOctagon,
  Sparkles,
  MoreVertical,
  FileSpreadsheet,
} from "lucide-react";
import { useApp, useBasket } from "@/app/providers/AppContext";
import type { Basket, Customer, Quote, QuoteState, UserId } from "@/app/data/types";
import { USERS } from "@/app/data/users";
import {
  aggregateQuoteDecision,
  customerCreditExposure,
  customerExposure,
  fmtDate,
  fmtDateTime,
  fmtGBP,
  fmtKWh,
  greatestSiteExposure,
  isQuoteThresholdBreach,
  rollUpSentiment,
  rollUpSentimentForQuote,
} from "@/app/data/helpers";
import { Button } from "@/app/components/ui/Button";
import { Pill } from "@/app/components/ui/Pill";
import {
  AlgorithmBadge,
  QuoteStateBadge,
} from "@/app/components/ui/StatusBadge";
import { Avatar } from "@/app/components/ui/Avatar";
import { SentimentBar } from "@/app/components/ui/SentimentBar";
import { DelegateModal } from "@/app/components/DelegateModal";
import { QuoteActions } from "@/app/components/ui/QuoteActions";
import { SentimentSelect } from "@/app/components/ui/SentimentSelect";
import { exportBasketToExcel } from "@/app/lib/exportBasket";

type Tab =
  | "overview"
  | "todo"
  | "insurance_pending"
  | "escalated"
  | "completed"
  | "history";

export function BasketSummary({ basketId }: { basketId: string }) {
  const basket = useBasket(basketId);
  if (!basket) {
    return (
      <div className="mx-auto max-w-[1500px] px-6 py-12 text-center">
        <p className="text-sm text-[var(--color-muted)]">Basket not found.</p>
        <Link href="/credit-queue?view=baskets" className="text-[var(--color-crown-blue)] hover:underline text-sm mt-2 inline-block">
          ← Back to credit queue
        </Link>
      </div>
    );
  }
  return <BasketSummaryInner basket={basket} />;
}

function BasketSummaryInner({ basket }: { basket: Basket }) {
  const { currentUser, decideBasket, pushToast, threshold } = useApp();
  const [tab, setTab] = useState<Tab>("overview");
  const [delegateFor, setDelegateFor] = useState<Customer | null>(null);

  const totals = useMemo(() => basketKpis(basket, threshold.value), [basket, threshold.value]);
  const isDecided = !!basket.decision;
  const isOwnedByMe = basket.decision?.by === currentUser;
  const lockedByOther = isDecided && !isOwnedByMe;

  const handleDecide = (status: "accepted" | "rejected" | "escalated") => {
    if (lockedByOther) return;
    decideBasket(basket.id, status);
    pushToast({
      tone: status === "accepted" ? "success" : status === "rejected" ? "error" : "warn",
      message: `Basket ${status} by ${USERS[currentUser].name}`,
    });
  };

  return (
    <div className="mx-auto max-w-[1500px] px-6 py-6 space-y-5">
      {/* ---- Back ---- */}
      <div>
        <Link
          href="/credit-queue?view=baskets"
          className="inline-flex items-center gap-1 text-sm text-[var(--color-crown-blue)] hover:underline"
        >
          <ChevronLeft size={16} /> Credit queue
        </Link>
      </div>

      {/* ---- Header ---- */}
      <div className="bg-white border border-[var(--color-border)] rounded-lg p-5">
        <div className="flex items-start justify-between gap-6 flex-wrap">
          <div className="min-w-0">
            <div className="flex items-center gap-3">
              <h1 className="text-[22px] font-semibold text-[var(--color-crown-navy)]">
                {basket.id} — {basket.name}
              </h1>
              {basket.decision && (
                <Pill tone={basket.decision.status === "accepted" ? "green" : basket.decision.status === "rejected" ? "red" : "amber"}>
                  {basket.decision.status === "accepted"
                    ? "Accepted"
                    : basket.decision.status === "rejected"
                    ? "Rejected"
                    : "Escalated"}{" "}
                  · {USERS[basket.decision.by].name.split(" ")[0]}
                </Pill>
              )}
            </div>
            <p className="text-sm text-[var(--color-muted)] mt-1">
              Deal ref: <span className="text-[var(--color-body)]">{basket.dealRef}</span> · Account
              manager: <span className="text-[var(--color-body)]">{basket.accountManager}</span> ·
              Lead source: <span className="text-[var(--color-body)]">{basket.leadSource}</span>
              {basket.owner && (
                <>
                  {" "}· Owner:{" "}
                  <span className="inline-flex items-center gap-1.5 align-middle">
                    <Avatar userId={basket.owner} size={18} /> {USERS[basket.owner].name}
                  </span>
                </>
              )}
            </p>
          </div>

          {/* Right rail: action buttons + sentiment strip */}
          <div className="flex flex-col items-end gap-3">
            <div className="flex items-center gap-2 flex-wrap justify-end">
              <Button
                variant="outline"
                onClick={() => {
                  exportBasketToExcel(basket, threshold);
                  pushToast({
                    tone: "success",
                    message: `Exported ${basket.id} to Excel`,
                  });
                }}
                leadingIcon={<FileSpreadsheet size={15} className="text-[var(--color-status-green)]" />}
              >
                Export to Excel
              </Button>
              <Button
                variant="primary"
                onClick={() => handleDecide("accepted")}
                disabled={lockedByOther}
                title={lockedByOther ? `This basket has been ${basket.decision!.status} by ${USERS[basket.decision!.by].name}.` : undefined}
                leadingIcon={<CheckCircle2 size={15} />}
              >
                Accept basket
              </Button>
              <Button
                variant="danger"
                onClick={() => handleDecide("rejected")}
                disabled={lockedByOther}
                title={lockedByOther ? `This basket has been ${basket.decision!.status} by ${USERS[basket.decision!.by].name}.` : undefined}
                leadingIcon={<XCircle size={15} />}
              >
                Reject basket
              </Button>
              <Button
                variant="amber"
                onClick={() => handleDecide("escalated")}
                disabled={lockedByOther}
                leadingIcon={<AlertOctagon size={15} />}
              >
                Escalate
              </Button>
            </div>
            {lockedByOther && (
              <div className="text-xs text-[var(--color-muted)] italic">
                This basket has been {basket.decision!.status} by {USERS[basket.decision!.by].name}.
              </div>
            )}
            <SentimentStrip
              positive={totals.sentiment.positivePct}
              neutral={totals.sentiment.neutralPct}
              negative={totals.sentiment.negativePct}
            />
          </div>
        </div>

        {/* KPI strip */}
        <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          <KPI label="Customers / Sites" value={`${totals.customers} / ${totals.sites}`} />
          <KPI label="Basket ROI" value={`${totals.roi.toFixed(1)}%`} />
          <KPI label="Wtd. avg. score" value={`${totals.weightedScore}`} />
          <KPI label="Basket EAC" value={fmtKWh(totals.eac)} />
          <KPI label="Total exposure" value={fmtGBP(totals.exposure, { compact: true })} />
          <KPI label="Credit exposure" value={fmtGBP(totals.creditExposure, { compact: true })} />
          <KPI
            label="Insured / Uninsured"
            value={`${fmtGBP(totals.insured, { compact: true })} / ${fmtGBP(totals.uninsured, { compact: true })}`}
            sub={`${Math.round((totals.insured / Math.max(totals.exposure, 1)) * 100)}% / ${Math.round((totals.uninsured / Math.max(totals.exposure, 1)) * 100)}%`}
          />
        </div>

        {totals.thresholdBreaches > 0 && (
          <div className="mt-4 text-sm text-[var(--color-status-red)] bg-[var(--color-status-red-50)] border border-[var(--color-status-red)]/20 rounded-md px-3 py-2 inline-flex items-center gap-2">
            <AlertTriangle size={15} />
            {totals.thresholdBreaches} quote{totals.thresholdBreaches === 1 ? "" : "s"} breach the configurable threshold ({fmtGBP(threshold.value)}).
          </div>
        )}
      </div>

      {/* ---- Tabs ---- */}
      <div className="flex items-center gap-1 border-b border-[var(--color-border)]">
        <TabButton id="overview" tab={tab} setTab={setTab}>
          Basket overview <Count n={basket.customers.length} />
        </TabButton>
        <TabButton id="todo" tab={tab} setTab={setTab}>
          To Do <Count n={countByState(basket, "todo")} />
        </TabButton>
        <TabButton id="insurance_pending" tab={tab} setTab={setTab}>
          Insurance Pending <Count n={countByState(basket, "insurance_pending")} />
        </TabButton>
        <TabButton id="escalated" tab={tab} setTab={setTab}>
          Escalated <Count n={countByState(basket, "escalated")} />
        </TabButton>
        <TabButton id="completed" tab={tab} setTab={setTab}>
          Completed <Count n={countAllCompleted(basket)} />
        </TabButton>
        <span className="mx-1 text-[var(--color-border-strong)]">|</span>
        <TabButton id="history" tab={tab} setTab={setTab}>
          Decision history <Count n={basket.history.length} />
        </TabButton>
      </div>

      {/* ---- Body ---- */}
      {tab === "history" ? (
        <DecisionHistory basket={basket} />
      ) : (
        <CustomerTable
          basket={basket}
          tab={tab}
          onDelegate={(c) => setDelegateFor(c)}
        />
      )}

      {delegateFor && (
        <DelegateModal
          basketId={basket.id}
          customer={delegateFor}
          onClose={() => setDelegateFor(null)}
        />
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Pieces                                                                      */
/* -------------------------------------------------------------------------- */

function KPI({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="bg-[var(--color-page)] border border-[var(--color-border)] rounded-md px-3 py-2.5">
      <div className="text-[11px] uppercase tracking-wide text-[var(--color-muted)] font-medium">{label}</div>
      <div className="text-[18px] font-semibold text-[var(--color-crown-navy)] mt-0.5 tabular-nums">{value}</div>
      {sub && <div className="text-[11px] text-[var(--color-muted)]">{sub}</div>}
    </div>
  );
}

function SentimentStrip({
  positive,
  neutral,
  negative,
}: {
  positive: number;
  neutral: number;
  negative: number;
}) {
  return (
    <div className="flex items-center gap-2">
      <div className="text-[10px] uppercase tracking-wide text-[var(--color-muted)] mr-1 cgp-tooltip">
        Site-weighted (AQ × Exp.)
        <span className="cgp-tooltip-content">
          Each site's contribution = AQ × exposure, normalised across the basket
        </span>
      </div>
      <span className="px-2.5 py-1 rounded-full bg-[var(--color-status-green-50)] text-[var(--color-status-green)] text-xs font-semibold tabular-nums">
        Happy {positive}%
      </span>
      <span className="px-2.5 py-1 rounded-full bg-[var(--color-status-amber-50)] text-[var(--color-status-amber)] text-xs font-semibold tabular-nums">
        Neutral {neutral}%
      </span>
      <span className="px-2.5 py-1 rounded-full bg-[var(--color-status-red-50)] text-[var(--color-status-red)] text-xs font-semibold tabular-nums">
        Unhappy {negative}%
      </span>
    </div>
  );
}

function TabButton({
  id,
  tab,
  setTab,
  children,
}: {
  id: Tab;
  tab: Tab;
  setTab: (t: Tab) => void;
  children: React.ReactNode;
}) {
  const active = id === tab;
  return (
    <button
      onClick={() => setTab(id)}
      className={[
        "px-3.5 py-2.5 text-sm border-b-2 -mb-px transition",
        active
          ? "border-[var(--color-crown-blue)] text-[var(--color-crown-navy)] font-semibold"
          : "border-transparent text-[var(--color-muted)] hover:text-[var(--color-body)]",
      ].join(" ")}
    >
      {children}
    </button>
  );
}

function Count({ n }: { n: number }) {
  return <span className="text-xs text-[var(--color-muted)] ml-1">({n})</span>;
}

/* -------------------------------------------------------------------------- */
/* Customer table                                                              */
/* -------------------------------------------------------------------------- */

function CustomerTable({
  basket,
  tab,
  onDelegate,
}: {
  basket: Basket;
  tab: Tab;
  onDelegate: (c: Customer) => void;
}) {
  const { presence, currentUser, threshold } = useApp();
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  const filtered = useMemo(() => {
    return basket.customers.filter((c) => filterCustomer(c, tab));
  }, [basket.customers, tab]);

  const toggle = (id: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div className="bg-white border border-[var(--color-border)] rounded-lg overflow-hidden">
      <div className="overflow-x-auto">
        <table className="cgp-table">
          <thead>
            <tr>
              <th className="w-8"></th>
              <th className="w-8"></th>
              <th>Company</th>
              <th>Reg.</th>
              <th className="text-right">Quotes</th>
              <th className="text-right">Sites</th>
              <th className="text-right">Score</th>
              <th className="text-right">Total customer exp.</th>
              <th className="text-right">ROI</th>
              <th className="text-right">Profit</th>
              <th className="text-right">Exposure</th>
              <th className="text-right">Credit exp.</th>
              <th>Algorithm</th>
              <th>Sentiment</th>
              <th>Threshold</th>
              <th>Assigned</th>
              <th>Working</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && (
              <tr>
                <td colSpan={18} className="text-center text-[var(--color-muted)] py-8">
                  No customers match this filter.
                </td>
              </tr>
            )}
            {filtered.map((c) => {
              const isOpen = expanded.has(c.id);
              const sentiment = rollUpSentiment(c.sites);
              const exp = customerExposure(c);
              const credExp = customerCreditExposure(c);
              const profit = c.quotes.reduce((s, q) => s + q.profit, 0);
              const avgRoi = c.quotes.length === 0 ? 0 : c.quotes.reduce((s, q) => s + q.roi, 0) / c.quotes.length;
              const breach = c.quotes.filter((q) => isQuoteThresholdBreach(q, threshold.value)).length;
              const working = presence.find((p) => p.customerId === c.id && p.user !== currentUser);

              return (
                <Fragment key={c.id}>
                  <tr className={isOpen ? "expanded-row" : ""}>
                    <td>
                      <input type="checkbox" className="accent-[var(--color-crown-blue)]" />
                    </td>
                    <td>
                      <button
                        onClick={() => toggle(c.id)}
                        className="text-[var(--color-muted)] hover:text-[var(--color-body)]"
                        aria-label={isOpen ? "Collapse" : "Expand"}
                      >
                        {isOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                      </button>
                    </td>
                    <td>
                      <div className="flex items-center gap-2 flex-wrap">
                        <Link
                          href={`/baskets/${basket.id}/customer/${c.id}`}
                          className="text-[var(--color-crown-blue)] font-semibold hover:underline"
                        >
                          {c.name}
                        </Link>
                        {c.previousLatePayment && (
                          <span className="cgp-tooltip">
                            <Pill tone="red">
                              <AlertTriangle size={11} className="mr-1 inline -mt-px" />
                              Overdue
                            </Pill>
                            <span className="cgp-tooltip-content">Previous late payment</span>
                          </span>
                        )}
                        {c.quotes.some((q) => q.algorithm.isPriorDecision) && (
                          <span className="text-[10px] uppercase tracking-wide text-[var(--color-muted)]">
                            Prior decision
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="text-[var(--color-muted)]">{c.companyReg}</td>
                    <td className="text-right tabular-nums">{c.quotes.length}</td>
                    <td className="text-right tabular-nums">{c.sites.length}</td>
                    <td className="text-right">
                      <ScorePill score={c.creditScore} />
                    </td>
                    <td className="text-right tabular-nums">{fmtGBP(exp)}</td>
                    <td className="text-right tabular-nums">{avgRoi.toFixed(1)}%</td>
                    <td className="text-right tabular-nums">{fmtGBP(profit)}</td>
                    <td className="text-right tabular-nums">{fmtGBP(exp)}</td>
                    <td className="text-right tabular-nums">{fmtGBP(credExp)}</td>
                    <td>
                      <CustomerAlgorithmCell customer={c} />
                    </td>
                    <td>
                      <div className="flex items-center gap-2 min-w-[120px]">
                        <SentimentBar
                          positive={sentiment.positivePct}
                          neutral={sentiment.neutralPct}
                          negative={sentiment.negativePct}
                        />
                        <span className="text-[11px] text-[var(--color-muted)] tabular-nums whitespace-nowrap">
                          {sentiment.net >= 0 ? "+" : ""}{sentiment.net}%
                        </span>
                      </div>
                    </td>
                    <td>
                      {breach > 0 ? (
                        <span
                          className="inline-flex items-center gap-1 text-[var(--color-status-red)] text-xs font-semibold cgp-tooltip"
                          title={`${breach} site${breach === 1 ? "" : "s"} breach the £${threshold.value.toLocaleString()} threshold`}
                        >
                          <AlertTriangle size={13} /> Breach
                          <span className="cgp-tooltip-content">
                            {breach} site{breach === 1 ? "" : "s"} breach £{threshold.value.toLocaleString()}
                          </span>
                        </span>
                      ) : (
                        <span className="text-[var(--color-muted)] text-xs">—</span>
                      )}
                    </td>
                    <td>
                      {c.assignedTo ? (
                        <Avatar userId={c.assignedTo} showName />
                      ) : (
                        <span className="text-[var(--color-muted)] text-xs">Unassigned</span>
                      )}
                    </td>
                    <td>
                      {working ? (
                        <span className="inline-flex items-center gap-1.5 text-xs text-[var(--color-status-amber)] font-semibold">
                          <Eye size={13} /> {USERS[working.user].name.split(" ")[0]}
                        </span>
                      ) : (
                        <span className="text-[var(--color-muted)] text-xs">—</span>
                      )}
                    </td>
                    <td>
                      <button
                        className="p-1 rounded hover:bg-slate-100 text-[var(--color-muted)]"
                        onClick={() => onDelegate(c)}
                        aria-label="Customer actions"
                        title="Delegate"
                      >
                        <MoreVertical size={16} />
                      </button>
                    </td>
                  </tr>
                  {isOpen && (
                    <tr className="expanded-row">
                      <td colSpan={18} className="!p-0">
                        <QuotesPeek basket={basket} customer={c} />
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function ScorePill({ score }: { score: number }) {
  const tone = score >= 80 ? "green" : score >= 60 ? "amber" : "red";
  return <Pill tone={tone}>{score}</Pill>;
}

function QuoteFlagPills({
  quote,
  thresholdValue,
}: {
  quote: Quote;
  thresholdValue: number;
}) {
  const breach = quote.exposure > thresholdValue;
  if (!breach && !quote.aqVariance) {
    return <span className="text-[var(--color-muted)] text-xs">—</span>;
  }
  return (
    <div className="flex items-center gap-1 flex-wrap">
      {breach && (
        <span className="cgp-tooltip">
          <Pill tone="red">
            <AlertTriangle size={11} className="mr-1 inline -mt-px" />
            Threshold
          </Pill>
          <span className="cgp-tooltip-content">
            {fmtGBP(quote.exposure)} &gt; {fmtGBP(thresholdValue)}
          </span>
        </span>
      )}
      {quote.aqVariance && (
        <Pill tone="amber">
          <AlertTriangle size={11} className="mr-1 inline -mt-px" />
          AQ variance
        </Pill>
      )}
    </div>
  );
}

function CustomerAlgorithmCell({ customer }: { customer: Customer }) {
  const agg = aggregateQuoteDecision(customer.quotes);
  if (!agg) {
    return <span className="text-[var(--color-muted)] text-xs">—</span>;
  }
  return (
    <span
      className="cgp-tooltip inline-flex items-center gap-1.5"
      title={`Across ${customer.quotes.length} quote${customer.quotes.length === 1 ? "" : "s"}: ${agg.counts.pass} pass, ${agg.counts.fail} fail`}
    >
      <AlgorithmBadge decision={agg.decision} />
      {agg.hasMixed && (
        <span className="text-[10px] uppercase tracking-wide text-[var(--color-muted)]">Mixed</span>
      )}
      <span className="cgp-tooltip-content">
        {agg.counts.pass} pass · {agg.counts.fail} fail
      </span>
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/* Quotes peek (inline expanded panel)                                         */
/* -------------------------------------------------------------------------- */

function QuotesPeek({ basket, customer }: { basket: Basket; customer: Customer }) {
  const { setQuoteState, setSiteSentiment, currentUser, pushToast, threshold } = useApp();
  const [peekTab, setPeekTab] = useState<"quotes" | "sites">("quotes");
  const exp = customerExposure(customer);
  const totalBasketExp = basket.customers.reduce((s, c) => s + customerExposure(c), 0) || 1;
  const pctOfBasket = Math.round((exp / totalBasketExp) * 100);
  const available = customer.insuranceLimit - exp;
  // Site weight = AQ × Exposure (combined importance)
  const totalSiteWeight = customer.sites.reduce((s, x) => s + x.aq * x.exposure, 0) || 1;

  const handleSetState = (q: Quote, state: QuoteState) => {
    setQuoteState(basket.id, customer.id, q.id, state);
    pushToast({
      tone: toastTone(state),
      message: `${q.id} → ${labelForState(state)} by ${USERS[currentUser].name}`,
    });
  };

  return (
    <div className="bg-[var(--color-page)] border-y border-[var(--color-border)] px-5 py-4">
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-4">
        <MetaCell label="Available insurance" value={fmtGBP(Math.max(available, 0))} />
        <MetaCell label="Insurance type" value={customer.insuranceType} />
        <MetaCell
          label="Action"
          value={
            customer.quotes.some((q) => q.state === "insurance_pending")
              ? <Pill tone="amber">Insurance pending</Pill>
              : <span className="text-xs text-[var(--color-muted)]">—</span>
          }
        />
        <MetaCell label="% of basket" value={`${pctOfBasket}%`} />
        <MetaCell
          label="Overdue debt 60+"
          value={
            <span className={customer.overdueDebt60Plus > 0 ? "text-[var(--color-status-red)] font-semibold" : ""}>
              {fmtGBP(customer.overdueDebt60Plus)}
            </span>
          }
        />
      </div>

      <div className="bg-white border border-[var(--color-border)] rounded-md overflow-hidden">
        <div className="px-3 py-1.5 border-b border-[var(--color-border)] flex items-center gap-1">
          <button
            onClick={() => setPeekTab("quotes")}
            className={[
              "px-3 py-1 rounded text-xs font-medium transition",
              peekTab === "quotes"
                ? "bg-[var(--color-crown-blue-50)] text-[var(--color-crown-blue)]"
                : "text-[var(--color-muted)] hover:text-[var(--color-body)]",
            ].join(" ")}
          >
            Quotes ({customer.quotes.length})
          </button>
          <button
            onClick={() => setPeekTab("sites")}
            className={[
              "px-3 py-1 rounded text-xs font-medium transition",
              peekTab === "sites"
                ? "bg-[var(--color-crown-blue-50)] text-[var(--color-crown-blue)]"
                : "text-[var(--color-muted)] hover:text-[var(--color-body)]",
            ].join(" ")}
          >
            Sites ({customer.sites.length})
          </button>
        </div>
        {peekTab === "quotes" ? (
        <table className="cgp-table">
          <thead>
            <tr>
              <th>Quote ref</th>
              <th>Type</th>
              <th className="text-right">Sites</th>
              <th>CSD</th>
              <th>Quote date</th>
              <th className="text-right">ROI</th>
              <th className="text-right">Profit</th>
              <th className="text-right">Exposure</th>
              <th className="text-right">Credit exp.</th>
              <th>Algorithm</th>
              <th>Sentiment</th>
              <th>Flags</th>
              <th>State</th>
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {customer.quotes.map((q) => {
              const qSent = rollUpSentimentForQuote(q, customer.sites);
              return (
              <tr key={q.id}>
                <td>
                  <Link
                    href={`/baskets/${basket.id}/customer/${customer.id}?quote=${q.id}`}
                    className="text-[var(--color-crown-blue)] font-medium hover:underline"
                  >
                    {q.id}
                  </Link>
                </td>
                <td><Pill tone="navy">{q.type}</Pill></td>
                <td className="text-right tabular-nums">{q.siteIds.length}</td>
                <td>{fmtDate(q.csd)}</td>
                <td>{fmtDate(q.quoteDate)}</td>
                <td className="text-right tabular-nums">{q.roi.toFixed(1)}%</td>
                <td className="text-right tabular-nums">{fmtGBP(q.profit)}</td>
                <td className="text-right tabular-nums">{fmtGBP(q.exposure)}</td>
                <td className="text-right tabular-nums">{fmtGBP(q.creditExposure)}</td>
                <td>
                  <AlgorithmBadge decision={q.algorithm.decision} prior={q.algorithm.isPriorDecision} />
                </td>
                <td>
                  <div className="flex items-center gap-2 min-w-[140px]">
                    <SentimentBar positive={qSent.positivePct} neutral={qSent.neutralPct} negative={qSent.negativePct} />
                    <span className="text-[11px] text-[var(--color-muted)] tabular-nums whitespace-nowrap">
                      {qSent.net >= 0 ? "+" : ""}{qSent.net}%
                    </span>
                  </div>
                </td>
                <td>
                  <QuoteFlagPills quote={q} thresholdValue={threshold.value} />
                </td>
                <td><QuoteStateBadge state={q.state} /></td>
                <td className="text-right">
                  <div className="inline-flex justify-end">
                    <QuoteActions
                      state={q.state}
                      onChange={(next) => handleSetState(q, next)}
                    />
                  </div>
                </td>
              </tr>
              );
            })}
          </tbody>
        </table>
        ) : (
        <table className="cgp-table">
          <thead>
            <tr>
              <th>Type</th>
              <th>MPAN/MPRN</th>
              <th>Address</th>
              <th>Postcode</th>
              <th className="text-right">AQ</th>
              <th className="text-right">Exposure</th>
              <th className="text-right">Credit exp.</th>
              <th>Sentiment</th>
            </tr>
          </thead>
          <tbody>
            {customer.sites.map((s) => {
              const siteWeightPct = Math.round(((s.aq * s.exposure) / totalSiteWeight) * 100);
              return (
                <tr key={s.id}>
                  <td>
                    <Pill tone={s.meterType === "MPAN" ? "blue" : "amber"}>{s.meterType}</Pill>
                  </td>
                  <td className="font-mono text-xs">
                    <span className="inline-flex items-center gap-1.5">
                      {s.meterRef}
                      {s.isNew && <Pill tone="blue">New</Pill>}
                    </span>
                  </td>
                  <td>{s.address}</td>
                  <td>{s.postcode}</td>
                  <td className="text-right tabular-nums">{fmtKWh(s.aq)}</td>
                  <td className="text-right tabular-nums">{fmtGBP(s.exposure)}</td>
                  <td className="text-right tabular-nums">{fmtGBP(s.creditExposure)}</td>
                  <td>
                    <SentimentSelect
                      value={s.sentiment}
                      weight={siteWeightPct}
                      onChange={(next) => {
                        if (next === s.sentiment) return;
                        setSiteSentiment(basket.id, customer.id, s.id, next);
                        pushToast({
                          tone: "info",
                          message: `${s.meterRef.split(" ").slice(-2).join("")} sentiment → ${next === "positive" ? "Happy" : next === "neutral" ? "Neutral" : "Unhappy"}`,
                        });
                      }}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        )}
      </div>

      <div className="mt-3">
        <Link
          href={`/baskets/${basket.id}/customer/${customer.id}?tab=${peekTab === "sites" ? "sites" : "quotes"}`}
          className="text-xs text-[var(--color-crown-blue)] hover:underline"
        >
          Open {customer.name} →
        </Link>
      </div>
    </div>
  );
}

function MetaCell({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="bg-white border border-[var(--color-border)] rounded-md px-3 py-2">
      <div className="text-[10px] uppercase tracking-wide text-[var(--color-muted)] font-semibold">{label}</div>
      <div className="text-sm font-medium text-[var(--color-crown-navy)] mt-0.5">{value}</div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Decision history                                                            */
/* -------------------------------------------------------------------------- */

function DecisionHistory({ basket }: { basket: Basket }) {
  const sorted = [...basket.history].sort((a, b) => (a.timestamp < b.timestamp ? 1 : -1));
  return (
    <div className="bg-white border border-[var(--color-border)] rounded-lg p-5">
      <div className="flex items-center gap-2 mb-3">
        <Sparkles size={16} className="text-[var(--color-crown-blue)]" />
        <h3 className="text-sm font-semibold text-[var(--color-crown-navy)]">Decision history</h3>
      </div>
      {sorted.length === 0 ? (
        <p className="text-sm text-[var(--color-muted)]">No events yet.</p>
      ) : (
        <ol className="space-y-3">
          {sorted.map((e) => (
            <li key={e.id} className="flex items-start gap-3">
              <Avatar userId={e.user as UserId} size={28} />
              <div className="flex-1">
                <div className="text-sm">
                  <span className="font-medium">{USERS[e.user as UserId].name}</span>{" "}
                  <span className="text-[var(--color-muted)]">·</span>{" "}
                  <span>{e.action}</span>
                </div>
                {e.note && <div className="text-xs text-[var(--color-muted)] mt-0.5">{e.note}</div>}
                <div className="text-[11px] text-[var(--color-muted)] mt-0.5">
                  {fmtDateTime(e.timestamp)} · {e.scope}
                  {e.scopeRef ? ` ${e.scopeRef}` : ""}
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Helpers                                                                     */
/* -------------------------------------------------------------------------- */

function basketKpis(basket: Basket, thresholdValue: number) {
  let sites = 0;
  let exposure = 0;
  let creditExposure = 0;
  let profit = 0;
  let roiNumerator = 0;
  let eac = 0;
  let weightedScoreNumerator = 0;
  let totalAq = 0;
  let insured = 0;
  let thresholdBreaches = 0;
  // Sentiment is weighted by AQ × Exposure (combined site importance)
  let totalSiteWeight = 0;
  let posW = 0,
    neuW = 0,
    negW = 0;

  for (const c of basket.customers) {
    sites += c.sites.length;
    const cExp = customerExposure(c);
    exposure += cExp;
    creditExposure += customerCreditExposure(c);
    insured += Math.min(c.insuranceLimit, cExp);
    for (const s of c.sites) {
      eac += s.aq;
      totalAq += s.aq;
      const w = s.aq * s.exposure;
      totalSiteWeight += w;
      weightedScoreNumerator += w * c.creditScore;
      if (s.sentiment === "positive") posW += w;
      else if (s.sentiment === "neutral") neuW += w;
      else negW += w;
    }
    for (const q of c.quotes) {
      profit += q.profit;
      roiNumerator += q.roi * q.exposure;
      if (q.exposure > thresholdValue) thresholdBreaches += 1;
    }
  }

  const totalQuoteExp = basket.customers.reduce(
    (s, c) => s + c.quotes.reduce((ss, q) => ss + q.exposure, 0),
    0,
  );

  return {
    customers: basket.customers.length,
    sites,
    roi: totalQuoteExp === 0 ? 0 : roiNumerator / totalQuoteExp,
    weightedScore: totalSiteWeight === 0 ? 0 : Math.round(weightedScoreNumerator / totalSiteWeight),
    eac,
    exposure,
    creditExposure,
    profit,
    insured,
    uninsured: Math.max(exposure - insured, 0),
    thresholdBreaches,
    sentiment: {
      positivePct: totalSiteWeight === 0 ? 0 : Math.round((posW / totalSiteWeight) * 100),
      neutralPct: totalSiteWeight === 0 ? 0 : Math.round((neuW / totalSiteWeight) * 100),
      negativePct: totalSiteWeight === 0 ? 0 : Math.round((negW / totalSiteWeight) * 100),
    },
  };
}

const COMPLETED_STATES: QuoteState[] = ["reviewed"];

function filterCustomer(c: Customer, tab: Tab): boolean {
  switch (tab) {
    case "overview":
      return true;
    case "todo":
      return c.quotes.some((q) => q.state === "todo");
    case "insurance_pending":
      return c.quotes.some((q) => q.state === "insurance_pending");
    case "escalated":
      return c.quotes.some((q) => q.state === "escalated");
    case "completed":
      return c.quotes.length > 0 && c.quotes.every((q) => COMPLETED_STATES.includes(q.state));
    case "history":
      return true;
  }
}

function countByState(basket: Basket, state: QuoteState): number {
  return basket.customers.filter((c) => c.quotes.some((q) => q.state === state)).length;
}

function countAllCompleted(basket: Basket): number {
  return basket.customers.filter(
    (c) => c.quotes.length > 0 && c.quotes.every((q) => COMPLETED_STATES.includes(q.state)),
  ).length;
}

function labelForState(s: QuoteState): string {
  switch (s) {
    case "todo":
      return "To Do";
    case "reviewed":
      return "Reviewed";
    case "insurance_pending":
      return "Insurance Pending";
    case "escalated":
      return "Escalated";
  }
}

function toastTone(s: QuoteState): "success" | "warn" | "error" | "info" {
  switch (s) {
    case "reviewed":
      return "success";
    case "escalated":
      return "error";
    case "insurance_pending":
      return "warn";
    case "todo":
      return "info";
  }
}
