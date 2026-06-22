export type UserId = "emma" | "icie" | "sarah" | "tom" | "carissa";

export type User = {
  id: UserId;
  name: string;
  initials: string;
  /** Tailwind/CGP-friendly hex used for the avatar background */
  color: string;
  role: string;
};

/**
 * Per-quote workflow state. The team's job is to **review** a quote — sentiment
 * lives on sites and aggregates upward to quote/customer/basket; it is not a
 * per-quote workflow decision.
 *
 *   todo               — failed algorithm, awaiting human review
 *   reviewed           — team has reviewed the quote (terminal)
 *   insurance_pending  — team routed it to insurance review
 *   escalated          — team escalated to team lead
 */
export type QuoteState =
  | "todo"
  | "reviewed"
  | "insurance_pending"
  | "escalated";

/** Terminal states that count toward "Completed" in the basket filter tabs. */
export const COMPLETED_QUOTE_STATES: QuoteState[] = ["reviewed"];

export type QuoteType = "COT" | "New Biz" | "Renewal";

export type AlgorithmDecision = "pass" | "fail";

export type Sentiment = "positive" | "neutral" | "negative";

export type Site = {
  id: string;
  /** "MPAN" (electricity) or "MPRN" (gas) */
  meterType: "MPAN" | "MPRN";
  meterRef: string;
  startDate: string; // ISO date
  address: string;
  postcode: string;
  /** Annual consumption (kWh) */
  aq: number;
  /** Team-set sentiment — Happy / Neutral / Unhappy. The credit team owns this. */
  sentiment: Sentiment;
  exposure: number; // GBP
  creditExposure: number; // GBP
  /** Site added since last review — the only site-level flag. */
  isNew?: boolean;
};

export type AlgorithmAssessment = {
  decision: AlgorithmDecision;
  confidence: number; // 0–100
  rationale: string;
  fullReasoning: string;
  isPriorDecision: boolean;
};

export type Quote = {
  id: string; // e.g. PQ10009
  type: QuoteType;
  /** Site IDs included in this quote */
  siteIds: string[];
  csd: string; // contract start date, ISO
  quoteDate: string; // ISO
  roi: number; // %
  profit: number; // GBP
  exposure: number; // GBP
  creditExposure: number; // GBP
  state: QuoteState;
  termMonths: 12 | 24 | 36;
  /** Algorithm runs at the quote level — this is the per-quote decision and rationale. */
  algorithm: AlgorithmAssessment;
  /**
   * AQ variance flag — set when forecast vs actual consumption differs significantly.
   * Sourced externally; sits at the quote level because it's about the quote's
   * combined consumption profile.
   */
  aqVariance: boolean;
  // NB: threshold breach is derived live from quote.exposure vs the System Config threshold.
};

export type Customer = {
  id: string;
  name: string;
  companyReg: string;
  natureOfBusiness: string;
  registeredAddress: string;
  /** Bureau credit score 0–100 */
  creditScore: number;
  creditLimit: number; // GBP
  insuranceLimit: number; // GBP
  insuranceType: string;
  insuranceExpiry: string; // ISO
  cidReference: string;
  partiallyCovered: boolean;
  preferredCustomer: boolean;
  overdueDebt60Plus: number; // GBP
  /** Customer has had a previous late payment (>30 days) — historical flag. */
  previousLatePayment: boolean;
  ledger: {
    openInvoices: number;
    paidLast90Days: number;
    avgDaysToPay: number;
  };
  previousDecisions: Array<{
    date: string;
    decision: string;
    by: string;
    note?: string;
  }>;
  failedChecks: string[];
  passedChecks: string[];
  quotes: Quote[];
  sites: Site[];
  /** UserId or undefined */
  assignedTo?: UserId;
};

export type DecisionEvent = {
  id: string;
  timestamp: string; // ISO datetime
  user: UserId;
  action: string; // e.g. "Accepted basket", "Delegated H CARE LIMITED to Icie Bernhard"
  scope: "basket" | "customer" | "quote";
  scopeRef?: string; // customer id, quote id, etc.
  note?: string;
};

export type BasketDecision = {
  status: "accepted" | "rejected" | "escalated";
  by: UserId;
  at: string; // ISO datetime
  note?: string;
};

export type Basket = {
  id: string; // BSK0000127
  name: string; // "MAP Portfolio"
  dealRef: string; // DL000012
  accountManager: string;
  leadSource: string;
  createdDate: string; // ISO
  status: "todo" | "completed";
  owner?: UserId;
  decision?: BasketDecision; // set once a single-owner action is taken
  customers: Customer[];
  history: DecisionEvent[];
};

export type ThresholdConfig = {
  value: number; // GBP
  percentOfCreditLimit: number; // %
  log: Array<{
    user: UserId;
    oldValue: number;
    newValue: number;
    timestamp: string;
  }>;
};
