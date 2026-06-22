"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Eye,
  ShieldCheck,
  AlertTriangle,
  Info,
  Save,
  UserPlus,
} from "lucide-react";
import { useApp, useCustomer } from "@/app/providers/AppContext";
import type { Customer, Quote, QuoteState, Site } from "@/app/data/types";
import { USERS } from "@/app/data/users";
import {
  customerExposure,
  decisionColor,
  fmtDate,
  fmtGBP,
  fmtKWh,
  isQuoteThresholdBreach,
  rollUpSentiment,
  rollUpSentimentForQuote,
} from "@/app/data/helpers";
import { Card, CardBody, CardHeader } from "@/app/components/ui/Card";
import { Button } from "@/app/components/ui/Button";
import { Pill } from "@/app/components/ui/Pill";
import {
  AlgorithmBadge,
  QuoteStateBadge,
} from "@/app/components/ui/StatusBadge";
import { SentimentBar } from "@/app/components/ui/SentimentBar";
import { SentimentSelect } from "@/app/components/ui/SentimentSelect";
import { QuoteActions } from "@/app/components/ui/QuoteActions";
import { Avatar } from "@/app/components/ui/Avatar";
import { DelegateModal } from "@/app/components/DelegateModal";

type Tab = "summary" | "sites" | "quotes";

export function CustomerSummary({
  basketId,
  customerId,
}: {
  basketId: string;
  customerId: string;
}) {
  const { basket, customer } = useCustomer(basketId, customerId);
  const sp = useSearchParams();
  const router = useRouter();

  if (!basket || !customer) {
    return (
      <div className="mx-auto max-w-[1500px] px-6 py-12 text-center">
        <p className="text-sm text-[var(--color-muted)]">Customer not found.</p>
        <Link href="/credit-queue?view=baskets" className="text-[var(--color-crown-blue)] hover:underline text-sm mt-2 inline-block">
          ← Back to credit queue
        </Link>
      </div>
    );
  }

  const tabParam = (sp?.get("tab") as Tab) ?? "summary";
  const quoteParam = sp?.get("quote") ?? null;

  const setTab = (t: Tab) => {
    const params = new URLSearchParams(sp?.toString());
    params.set("tab", t);
    router.replace(`/baskets/${basketId}/customer/${customerId}?${params.toString()}`);
  };
  const setActiveQuoteId = (id: string) => {
    const params = new URLSearchParams(sp?.toString());
    params.set("quote", id);
    router.replace(`/baskets/${basketId}/customer/${customerId}?${params.toString()}`);
  };

  return (
    <CustomerSummaryInner
      basketId={basketId}
      customer={customer}
      basketName={basket.name}
      tab={tabParam}
      setTab={setTab}
      activeQuoteId={quoteParam}
      setActiveQuoteId={setActiveQuoteId}
    />
  );
}

function CustomerSummaryInner({
  basketId,
  customer,
  basketName,
  tab,
  setTab,
  activeQuoteId,
  setActiveQuoteId,
}: {
  basketId: string;
  customer: Customer;
  basketName: string;
  tab: Tab;
  setTab: (t: Tab) => void;
  activeQuoteId: string | null;
  setActiveQuoteId: (id: string) => void;
}) {
  const { setQuoteState, setWorking, presence, currentUser, pushToast } = useApp();
  const [delegateOpen, setDelegateOpen] = useState(false);
  const handleDelegate = () => setDelegateOpen(true);

  const activeQuote: Quote =
    customer.quotes.find((q) => q.id === activeQuoteId) ??
    customer.quotes[customer.quotes.length - 1] ??
    customer.quotes[0];

  // Set "working" presence for this customer
  useEffect(() => {
    setWorking(basketId, customer.id);
    return () => setWorking(basketId, null);
  }, [basketId, customer.id, setWorking]);

  const others = presence.filter((p) => p.customerId === customer.id && p.user !== currentUser);

  const handleSetState = (state: QuoteState) => {
    if (!activeQuote) return;
    setQuoteState(basketId, customer.id, activeQuote.id, state);
    pushToast({
      tone: toastTone(state),
      message: `${activeQuote.id} → ${labelForState(state)}`,
    });
  };

  return (
    <div className="mx-auto max-w-[1500px] px-6 py-6 space-y-5">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-[var(--color-muted)]">
        <Link href="/credit-queue?view=baskets" className="hover:text-[var(--color-body)]">
          Credit queue
        </Link>
        <span>›</span>
        <Link href={`/baskets/${basketId}`} className="hover:text-[var(--color-body)]">
          {basketId}
        </Link>
        <span>›</span>
        <span className="text-[var(--color-body)]">{customer.name}</span>
      </div>

      {/* Header */}
      <div className="bg-white border border-[var(--color-border)] rounded-lg p-5">
        <div className="flex items-start justify-between gap-6 flex-wrap">
          <div className="min-w-0">
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-[20px] font-semibold text-[var(--color-crown-navy)]">
                {activeQuote?.id ?? ""} — {customer.name}
              </h1>
              {customer.assignedTo && (
                <span className="inline-flex items-center gap-2 text-xs text-[var(--color-muted)]">
                  Reviewing by <Avatar userId={customer.assignedTo} size={20} showName />
                </span>
              )}
              {others.length > 0 && (
                <span className="inline-flex items-center gap-1.5 text-xs text-[var(--color-status-amber)] font-semibold">
                  <Eye size={13} /> Working: {others.map((o) => USERS[o.user].name).join(", ")}
                </span>
              )}
            </div>
            <p className="text-sm text-[var(--color-muted)] mt-1">
              Reg: {customer.companyReg} · Credit score{" "}
              <span className="text-[var(--color-body)] font-medium">{customer.creditScore}</span> ·
              Insurance limit{" "}
              <span className="text-[var(--color-body)] font-medium">{fmtGBP(customer.insuranceLimit)}</span>{" "}
              · Total exposure{" "}
              <span className="text-[var(--color-body)] font-medium">{fmtGBP(customerExposure(customer))}</span>
            </p>
            {customer.previousLatePayment && (
              <div className="mt-2 inline-flex items-center gap-1.5">
                <Pill tone="red">
                  <AlertTriangle size={11} className="mr-1 inline -mt-px" />
                  Previous late payment
                </Pill>
              </div>
            )}
          </div>
          <div className="flex items-center gap-2 flex-wrap justify-end">
            <Button variant="outline" leadingIcon={<UserPlus size={14} />} onClick={handleDelegate}>
              Delegate
            </Button>
            {activeQuote && (
              <QuoteActions
                state={activeQuote.state}
                onChange={(next) => handleSetState(next)}
                variant="header"
              />
            )}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 border-b border-[var(--color-border)]">
        {(["summary", "sites", "quotes"] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={[
              "px-4 py-2.5 text-sm border-b-2 -mb-px transition capitalize",
              tab === t
                ? "border-[var(--color-crown-blue)] text-[var(--color-crown-navy)] font-semibold"
                : "border-transparent text-[var(--color-muted)] hover:text-[var(--color-body)]",
            ].join(" ")}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === "summary" && (
        <CustomerSummaryTab
          customer={customer}
          activeQuote={activeQuote}
          setActiveQuoteId={setActiveQuoteId}
          basketName={basketName}
        />
      )}
      {tab === "sites" && <CustomerSitesTab customer={customer} basketId={basketId} />}
      {tab === "quotes" && (
        <CustomerQuotesTab
          customer={customer}
          basketId={basketId}
          onSelectQuote={(id) => {
            setActiveQuoteId(id);
            setTab("summary");
          }}
        />
      )}

      {delegateOpen && (
        <DelegateModal
          basketId={basketId}
          customer={customer}
          onClose={() => setDelegateOpen(false)}
        />
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Summary tab                                                                 */
/* -------------------------------------------------------------------------- */

function CustomerSummaryTab({
  customer,
  activeQuote,
  setActiveQuoteId,
  basketName,
}: {
  customer: Customer;
  activeQuote: Quote | undefined;
  setActiveQuoteId: (id: string) => void;
  basketName: string;
}) {
  const totalExp = customerExposure(customer);
  const available = customer.insuranceLimit - totalExp;
  // Sentiment roll-up uses ONLY the sites the active quote covers, since the
  // algorithm runs at the quote level and quotes have their own site subset.
  const quoteSites = useMemo(
    () => (activeQuote ? customer.sites.filter((s) => activeQuote.siteIds.includes(s.id)) : customer.sites),
    [customer.sites, activeQuote],
  );
  const sentiment = useMemo(() => rollUpSentiment(quoteSites), [quoteSites]);
  const algo = activeQuote?.algorithm;
  const dec = decisionColor(algo?.decision ?? "pass");
  const [showRationale, setShowRationale] = useState(false);
  const [showFailed, setShowFailed] = useState(true);
  const [showPassed, setShowPassed] = useState(false);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
      <div className="xl:col-span-2 space-y-5">
        {/* Algorithm Decision Panel — per quote */}
        <Card>
          <CardHeader
            title={
              <span className="inline-flex items-center gap-2">
                <ShieldCheck size={16} className="text-[var(--color-crown-blue)]" />
                Credit Algorithm Decision
                {activeQuote && (
                  <span className="text-xs font-normal text-[var(--color-muted)]">
                    for {activeQuote.id}
                  </span>
                )}
              </span>
            }
            subtitle="The algorithm runs per quote. Site sentiment is set by the credit team — the algorithm uses it as input."
          />
          <CardBody>
            {algo ? (
              <>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className={`rounded-md border ${dec.bg} px-4 py-3`}>
                    <div className="text-[10px] uppercase tracking-wide text-[var(--color-muted)] font-semibold">
                      Decision
                    </div>
                    <div className={`text-[22px] font-semibold mt-1 ${dec.text}`}>{dec.label}</div>
                    <div className="text-xs text-[var(--color-muted)] mt-1">
                      Confidence{" "}
                      <span className="font-semibold text-[var(--color-body)]">
                        {algo.confidence}%
                      </span>
                      {algo.isPriorDecision && (
                        <span className="ml-2 px-1.5 py-0.5 rounded bg-[var(--color-crown-navy)]/10 text-[var(--color-crown-navy)] text-[10px] uppercase tracking-wide font-semibold">
                          Prior decision
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="rounded-md border border-[var(--color-border)] px-4 py-3">
                    <div className="text-[10px] uppercase tracking-wide text-[var(--color-muted)] font-semibold">
                      Weighted sentiment (AQ × Exp.)
                    </div>
                    <div className="mt-2 flex items-center gap-3">
                      <div className="flex-1">
                        <SentimentBar
                          positive={sentiment.positivePct}
                          neutral={sentiment.neutralPct}
                          negative={sentiment.negativePct}
                          height={8}
                        />
                      </div>
                      <span className="text-sm font-semibold tabular-nums">
                        {sentiment.net >= 0 ? "+" : ""}{sentiment.net}%
                      </span>
                    </div>
                    <div className="mt-2 flex items-center gap-3 text-[11px] text-[var(--color-muted)] tabular-nums">
                      <span>+{sentiment.positivePct}% happy</span>
                      <span>{sentiment.neutralPct}% neutral</span>
                      <span>−{sentiment.negativePct}% unhappy</span>
                    </div>
                  </div>
                  <div className="rounded-md border border-[var(--color-border)] px-4 py-3">
                    <div className="text-[10px] uppercase tracking-wide text-[var(--color-muted)] font-semibold">
                      Sites in this quote
                    </div>
                    <div className="text-[22px] font-semibold mt-1 text-[var(--color-crown-navy)] tabular-nums">
                      {quoteSites.length}
                    </div>
                    <div className="text-xs text-[var(--color-muted)] mt-1">
                      Customer total {customer.sites.length} sites · {basketName}
                    </div>
                  </div>
                </div>

                <div className="mt-4 text-sm text-[var(--color-body)]">
                  <div className="text-[11px] uppercase tracking-wide text-[var(--color-muted)] font-semibold mb-1">
                    Decision rationale
                  </div>
                  <p className="leading-snug">{algo.rationale}</p>
                  <button
                    onClick={() => setShowRationale((s) => !s)}
                    className="mt-2 text-xs text-[var(--color-crown-blue)] hover:underline inline-flex items-center gap-1"
                  >
                    {showRationale ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                    {showRationale ? "Hide rationale" : "View rationale"}
                  </button>
                  {showRationale && (
                    <div className="mt-2 text-sm text-[var(--color-body)] bg-[var(--color-page)] border border-[var(--color-border)] rounded-md px-3 py-2.5 leading-relaxed">
                      {algo.fullReasoning}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <p className="text-sm text-[var(--color-muted)]">No quote selected.</p>
            )}
          </CardBody>
        </Card>

        {/* Quote Information */}
        <Card>
          <CardHeader title="Quote information" />
          <CardBody>
            {activeQuote ? (
              <div className="space-y-4">
                <div className="flex items-center gap-3 flex-wrap">
                  <span className="text-[var(--color-muted)] text-xs">Term:</span>
                  {[12, 24, 36].map((m) => (
                    <span
                      key={m}
                      className={[
                        "px-2.5 py-1 rounded-md text-xs font-medium border",
                        m === activeQuote.termMonths
                          ? "border-[var(--color-crown-blue)] text-[var(--color-crown-blue)] bg-[var(--color-crown-blue-50)]"
                          : "border-[var(--color-border)] text-[var(--color-muted)]",
                      ].join(" ")}
                    >
                      {m} months
                    </span>
                  ))}
                </div>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-sm">
                  <KV label="Quote ref" value={activeQuote.id} />
                  <KV label="Type" value={<Pill tone="navy">{activeQuote.type}</Pill>} />
                  <KV label="State" value={<QuoteStateBadge state={activeQuote.state} />} />
                  <KV label="Contract start" value={fmtDate(activeQuote.csd)} />
                  <KV label="Quote date" value={fmtDate(activeQuote.quoteDate)} />
                  <KV label="ROI" value={`${activeQuote.roi.toFixed(1)}%`} />
                  <KV label="Profit" value={fmtGBP(activeQuote.profit)} />
                  <KV label="Exposure" value={fmtGBP(activeQuote.exposure)} />
                  <KV label="Credit exposure" value={fmtGBP(activeQuote.creditExposure)} />
                </div>
                {customer.quotes.length > 1 && (
                  <div className="text-xs text-[var(--color-muted)]">
                    Switch quote:{" "}
                    {customer.quotes.map((q) => (
                      <button
                        key={q.id}
                        onClick={() => setActiveQuoteId(q.id)}
                        className={[
                          "ml-1 px-2 py-0.5 rounded text-xs",
                          q.id === activeQuote.id
                            ? "bg-[var(--color-crown-blue)] text-white"
                            : "border border-[var(--color-border)] hover:border-[var(--color-crown-blue)]",
                        ].join(" ")}
                      >
                        {q.id}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <p className="text-sm text-[var(--color-muted)]">No quotes for this customer.</p>
            )}
          </CardBody>
        </Card>

        {/* Insurance and Exposures */}
        <InsuranceAndExposures
          customer={customer}
          totalExp={totalExp}
          available={available}
        />


        {/* Reasons for Manual Credit Checks */}
        <Card>
          <CardHeader title="Reasons for manual credit checks" />
          <CardBody>
            <Accordion
              title={
                <span className="inline-flex items-center gap-2 text-[var(--color-status-red)]">
                  <AlertTriangle size={14} /> Failed checks ({customer.failedChecks.length})
                </span>
              }
              open={showFailed}
              onToggle={() => setShowFailed((v) => !v)}
            >
              {customer.failedChecks.length === 0 ? (
                <p className="text-sm text-[var(--color-muted)]">No failed checks.</p>
              ) : (
                <ul className="text-sm space-y-1.5 list-disc pl-5 marker:text-[var(--color-status-red)]">
                  {customer.failedChecks.map((c, i) => (
                    <li key={i}>{c}</li>
                  ))}
                </ul>
              )}
            </Accordion>
            <Accordion
              title={
                <span className="inline-flex items-center gap-2 text-[var(--color-status-green)]">
                  <CheckCircle2 size={14} /> Passed checks ({customer.passedChecks.length})
                </span>
              }
              open={showPassed}
              onToggle={() => setShowPassed((v) => !v)}
            >
              <ul className="text-sm space-y-1.5 list-disc pl-5 marker:text-[var(--color-status-green)]">
                {customer.passedChecks.map((c, i) => (
                  <li key={i}>{c}</li>
                ))}
              </ul>
            </Accordion>
          </CardBody>
        </Card>
      </div>

      {/* Right column */}
      <div className="space-y-5">
        <Card>
          <CardHeader title="Customer information" />
          <CardBody>
            <div className="space-y-3 text-sm">
              <KV label="Company name" value={customer.name} />
              <KV label="Reg." value={customer.companyReg} />
              <KV label="Credit score" value={<ScoreCell score={customer.creditScore} />} />
              <KV label="Nature of business" value={customer.natureOfBusiness} />
              <KV label="Credit limit" value={fmtGBP(customer.creditLimit)} />
              <KV label="Expiry date" value={fmtDate(customer.insuranceExpiry)} />
              <KV label="Registered address" value={customer.registeredAddress} />
              <KV
                label="Previous late payment"
                value={
                  customer.previousLatePayment ? (
                    <span className="text-[var(--color-status-red)] font-semibold">Yes</span>
                  ) : (
                    "No"
                  )
                }
              />
            </div>
            <div className="mt-4 flex justify-end">
              <Button variant="outline" size="sm">Credit check</Button>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Previous decisions" />
          <CardBody className="!p-0">
            {customer.previousDecisions.length === 0 ? (
              <div className="px-5 py-4 text-sm text-[var(--color-muted)]">No previous decisions.</div>
            ) : (
              <table className="cgp-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Decision</th>
                    <th>By</th>
                  </tr>
                </thead>
                <tbody>
                  {customer.previousDecisions.map((d, i) => (
                    <tr key={i}>
                      <td>{fmtDate(d.date)}</td>
                      <td>{d.decision}</td>
                      <td>{d.by}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Ledger information" />
          <CardBody>
            <div className="space-y-2 text-sm">
              <KV label="Open invoices" value={fmtGBP(customer.ledger.openInvoices)} />
              <KV label="Paid (last 90 days)" value={fmtGBP(customer.ledger.paidLast90Days)} />
              <KV label="Avg. days to pay" value={`${customer.ledger.avgDaysToPay} days`} />
              <KV
                label="Overdue debt 60+ days"
                value={
                  <span className={customer.overdueDebt60Plus > 0 ? "text-[var(--color-status-red)] font-semibold" : ""}>
                    {fmtGBP(customer.overdueDebt60Plus)}
                  </span>
                }
              />
            </div>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}

function ScoreCell({ score }: { score: number }) {
  const tone = score >= 80 ? "green" : score >= 60 ? "amber" : "red";
  return <Pill tone={tone}>{score}</Pill>;
}

const NO_INSURANCE_REASONS = [
  "MIC",
  "Matrix",
  "Offshore",
  "Director Approval",
  "Managing Agent Portfolio",
  "Dormant",
];

const INSURANCE_TYPES = ["DLA", "Qcheck", "QBE", "Partial Cover", "Uninsured"];

function InsuranceAndExposures({
  customer,
  totalExp,
  available,
}: {
  customer: Customer;
  totalExp: number;
  available: number;
}) {
  const { pushToast } = useApp();
  const [insuranceLimit, setInsuranceLimit] = useState<string>(
    customer.insuranceLimit.toFixed(2),
  );
  const [noReason, setNoReason] = useState<string>("");
  const [partiallyCovered, setPartiallyCovered] = useState<boolean>(
    customer.partiallyCovered,
  );
  const [insuranceType, setInsuranceType] = useState<string>(customer.insuranceType);
  const [cidRef, setCidRef] = useState<string>(customer.cidReference);

  const handleUpdate = () => {
    pushToast({
      tone: "success",
      message: `Insurance details for ${customer.name} updated`,
    });
  };

  const inputCls =
    "w-full text-sm border border-[var(--color-border)] rounded-md px-3 py-2 focus:outline-none focus:border-[var(--color-crown-blue)]";
  const selectCls = `${inputCls} bg-white pr-8`;

  return (
    <Card>
      <CardHeader title="Insurance and exposures" />
      <CardBody>
        <div className="space-y-3">
          <FormRow label="Insurance Limit">
            <input
              type="number"
              step="0.01"
              value={insuranceLimit}
              onChange={(e) => setInsuranceLimit(e.target.value)}
              className={inputCls}
            />
          </FormRow>

          <FormRow label="No Insurance Reason">
            <select
              value={noReason}
              onChange={(e) => setNoReason(e.target.value)}
              className={selectCls}
            >
              <option value="">Select No Insurance Reason</option>
              {NO_INSURANCE_REASONS.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </FormRow>

          <FormRow label="Partially Covered">
            <Toggle checked={partiallyCovered} onChange={setPartiallyCovered} />
          </FormRow>

          <FormRow label="Insurance Type">
            <select
              value={insuranceType}
              onChange={(e) => setInsuranceType(e.target.value)}
              className={selectCls}
            >
              {INSURANCE_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </FormRow>

          <FormRow label="CID Reference Number">
            <input
              type="text"
              value={cidRef}
              onChange={(e) => setCidRef(e.target.value)}
              placeholder="Enter CID Reference Number"
              className={inputCls}
            />
          </FormRow>
        </div>

        <div className="mt-5 pt-4 border-t border-[var(--color-border)] grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          <div className="inline-flex items-center gap-2">
            <span className="font-semibold text-[var(--color-crown-navy)]">
              Total Customer Exposure: {fmtGBP(totalExp)}
            </span>
            <span
              className="cgp-tooltip inline-flex"
              title="Sum of exposure across all of this customer's sites"
            >
              <Info size={13} className="text-[var(--color-muted)]" />
              <span className="cgp-tooltip-content">
                Sum of exposure across all of this customer's sites
              </span>
            </span>
          </div>
          <div className="sm:text-right">
            <span className="font-semibold text-[var(--color-crown-navy)]">
              Available Insurance:{" "}
              <span className={available < 0 ? "text-[var(--color-status-red)]" : ""}>
                {fmtGBP(Math.max(available, 0))}
              </span>
            </span>
          </div>
        </div>

        <div className="mt-4 flex justify-end">
          <Button
            variant="outline"
            size="sm"
            leadingIcon={<Save size={14} className="text-[var(--color-status-green)]" />}
            onClick={handleUpdate}
          >
            Update
          </Button>
        </div>
      </CardBody>
    </Card>
  );
}

function FormRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-[200px_1fr] items-center gap-3">
      <label className="text-sm font-semibold text-[var(--color-crown-navy)]">{label}</label>
      <div>{children}</div>
    </div>
  );
}

function Toggle({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={[
        "relative inline-flex h-6 w-11 items-center rounded-full transition",
        checked ? "bg-[var(--color-crown-blue)]" : "bg-slate-300",
      ].join(" ")}
    >
      <span
        className={[
          "inline-block h-5 w-5 transform rounded-full bg-white shadow transition",
          checked ? "translate-x-5" : "translate-x-0.5",
        ].join(" ")}
      />
    </button>
  );
}

function KV({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <span className="text-xs text-[var(--color-muted)] uppercase tracking-wide font-semibold">{label}</span>
      <span className="text-sm text-[var(--color-body)] text-right">{value}</span>
    </div>
  );
}

function Accordion({
  title,
  open,
  onToggle,
  children,
}: {
  title: React.ReactNode;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="border-b border-[var(--color-border)] last:border-b-0 py-3 first:pt-0">
      <button onClick={onToggle} className="w-full flex items-center justify-between text-sm font-medium">
        {title}
        {open ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
      </button>
      {open && <div className="mt-3">{children}</div>}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Sites tab                                                                   */
/* -------------------------------------------------------------------------- */

function CustomerSitesTab({ customer, basketId }: { customer: Customer; basketId: string }) {
  const { setSiteSentiment, pushToast, threshold } = useApp();
  const [search, setSearch] = useState("");
  const [sentimentFilter, setSentimentFilter] = useState<"all" | "positive" | "neutral" | "negative">("all");
  const [sortBy, setSortBy] = useState<"sentiment" | "exposure" | "credit" | "aq">("exposure");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  // Site weight = AQ × Exposure (combined importance)
  const totalSiteWeight = customer.sites.reduce((s, x) => s + x.aq * x.exposure, 0) || 1;

  const rows: Site[] = useMemo(() => {
    let list = customer.sites.filter((s) => {
      if (sentimentFilter !== "all" && s.sentiment !== sentimentFilter) return false;
      if (search) {
        const q = search.toLowerCase();
        if (
          !s.meterRef.toLowerCase().includes(q) &&
          !s.address.toLowerCase().includes(q) &&
          !s.postcode.toLowerCase().includes(q)
        ) return false;
      }
      return true;
    });
    list = [...list].sort((a, b) => {
      const dir = sortDir === "asc" ? 1 : -1;
      const sentimentOrder: Record<Site["sentiment"], number> = { negative: 0, neutral: 1, positive: 2 };
      switch (sortBy) {
        case "sentiment":
          return (sentimentOrder[a.sentiment] - sentimentOrder[b.sentiment]) * dir;
        case "exposure":
          return (a.exposure - b.exposure) * dir;
        case "credit":
          return (a.creditExposure - b.creditExposure) * dir;
        case "aq":
          return (a.aq - b.aq) * dir;
      }
    });
    return list;
  }, [customer.sites, search, sentimentFilter, sortBy, sortDir]);

  const toggleSort = (col: typeof sortBy) => {
    if (sortBy === col) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortBy(col);
      setSortDir("desc");
    }
  };
  const sortIcon = (col: typeof sortBy) =>
    sortBy === col ? (sortDir === "asc" ? "↑" : "↓") : "";

  return (
    <Card>
      <CardHeader
        title={`Sites (${customer.sites.length})`}
        actions={
          <div className="flex items-center gap-2">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search MPAN/MPRN, address…"
              className="text-sm border border-[var(--color-border)] rounded px-2.5 py-1.5 w-56 focus:outline-none focus:border-[var(--color-crown-blue)]"
            />
            <select
              value={sentimentFilter}
              onChange={(e) => setSentimentFilter(e.target.value as typeof sentimentFilter)}
              className="text-sm border border-[var(--color-border)] rounded px-2 py-1.5"
            >
              <option value="all">All sentiment</option>
              <option value="positive">Happy</option>
              <option value="neutral">Neutral</option>
              <option value="negative">Unhappy</option>
            </select>
            {(search || sentimentFilter !== "all") && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSearch("");
                  setSentimentFilter("all");
                }}
              >
                Clear filters
              </Button>
            )}
          </div>
        }
      />
      <CardBody className="!p-0">
        <table className="cgp-table">
          <thead>
            <tr>
              <th>Type</th>
              <th>MPAN/MPRN</th>
              <th>Start date</th>
              <th>Address</th>
              <th>Post code</th>
              <th className="text-right cursor-pointer" onClick={() => toggleSort("aq")}>
                AQ {sortIcon("aq")}
              </th>
              <th className="text-right cursor-pointer" onClick={() => toggleSort("exposure")}>
                Exposure {sortIcon("exposure")}
              </th>
              <th className="text-right cursor-pointer" onClick={() => toggleSort("credit")}>
                Credit exp. {sortIcon("credit")}
              </th>
              <th className="cursor-pointer" onClick={() => toggleSort("sentiment")}>
                Sentiment {sortIcon("sentiment")}
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={9} className="text-center text-[var(--color-muted)] py-8">
                  No sites match.
                </td>
              </tr>
            )}
            {rows.map((s) => {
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
                  <td>{fmtDate(s.startDate)}</td>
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
                        setSiteSentiment(basketId, customer.id, s.id, next);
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
      </CardBody>
    </Card>
  );
}

function QuoteFlags({
  quote,
  thresholdValue,
}: {
  quote: Quote;
  thresholdValue: number;
}) {
  const breach = isQuoteThresholdBreach(quote, thresholdValue);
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
            Quote exposure {fmtGBP(quote.exposure)} exceeds threshold {fmtGBP(thresholdValue)}
          </span>
        </span>
      )}
      {quote.aqVariance && (
        <span className="cgp-tooltip">
          <Pill tone="amber">
            <AlertTriangle size={11} className="mr-1 inline -mt-px" />
            AQ variance
          </Pill>
          <span className="cgp-tooltip-content">
            Forecast vs actual AQ differs &gt;15%
          </span>
        </span>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Quotes tab                                                                  */
/* -------------------------------------------------------------------------- */

function CustomerQuotesTab({
  customer,
  basketId,
  onSelectQuote,
}: {
  customer: Customer;
  basketId: string;
  onSelectQuote: (id: string) => void;
}) {
  const { setQuoteState, currentUser, pushToast, threshold } = useApp();

  const handleSet = (q: Quote, state: QuoteState) => {
    setQuoteState(basketId, customer.id, q.id, state);
    pushToast({
      tone: toastTone(state),
      message: `${q.id} → ${labelForState(state)} by ${USERS[currentUser].name}`,
    });
  };

  return (
    <Card>
      <CardHeader title={`Quotes (${customer.quotes.length})`} />
      <CardBody className="!p-0">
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
                  <button
                    onClick={() => onSelectQuote(q.id)}
                    className="text-[var(--color-crown-blue)] font-medium hover:underline"
                  >
                    {q.id}
                  </button>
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
                  <QuoteSentimentCell positivePct={qSent.positivePct} neutralPct={qSent.neutralPct} negativePct={qSent.negativePct} net={qSent.net} />
                </td>
                <td>
                  <QuoteFlags quote={q} thresholdValue={threshold.value} />
                </td>
                <td><QuoteStateBadge state={q.state} /></td>
                <td className="text-right">
                  <div className="inline-flex justify-end">
                    <QuoteActions state={q.state} onChange={(next) => handleSet(q, next)} />
                  </div>
                </td>
              </tr>
              );
            })}
          </tbody>
        </table>
      </CardBody>
    </Card>
  );
}

function QuoteSentimentCell({
  positivePct,
  neutralPct,
  negativePct,
  net,
}: {
  positivePct: number;
  neutralPct: number;
  negativePct: number;
  net: number;
}) {
  return (
    <div className="flex items-center gap-2 min-w-[140px]">
      <SentimentBar positive={positivePct} neutral={neutralPct} negative={negativePct} />
      <span className="text-[11px] text-[var(--color-muted)] tabular-nums whitespace-nowrap">
        {net >= 0 ? "+" : ""}{net}%
      </span>
    </div>
  );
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
