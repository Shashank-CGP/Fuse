import type { AlgorithmAssessment, Basket, Customer, Quote, Site } from "./types";

/* -------------------------------------------------------------------------- */
/* Site / quote builders                                                       */
/* -------------------------------------------------------------------------- */

let siteCounter = 0;
function mkSite(partial: Partial<Site> & Pick<Site, "exposure" | "aq">): Site {
  siteCounter += 1;
  const id = `site-${siteCounter}`;
  const isElec = partial.meterType ? partial.meterType === "MPAN" : siteCounter % 2 === 0;
  const meterRef =
    partial.meterRef ??
    (isElec
      ? `S 01 801 002 ${String(10000 + siteCounter).padStart(5, "0")} ${String(100 + siteCounter).padStart(3, "0")}`
      : `${1100002214000 + siteCounter}`);
  return {
    id,
    meterType: isElec ? "MPAN" : "MPRN",
    meterRef,
    startDate: partial.startDate ?? "2026-10-01",
    address: partial.address ?? "12 Industrial Way, Warehouse Unit",
    postcode: partial.postcode ?? "LS10 2QR",
    aq: partial.aq,
    sentiment: partial.sentiment ?? "positive",
    exposure: partial.exposure,
    creditExposure: partial.creditExposure ?? Math.round(partial.exposure * 0.95),
    isNew: partial.isNew,
  };
}

// Hero basket explicit IDs run PQ10009 — PQ10033. Start the auto-counter past
// that range so lightCustomer-generated quotes can't collide.
let quoteCounter = 10100;
function mkQuote(
  partial: Partial<Quote> & Pick<Quote, "siteIds" | "exposure" | "algorithm">,
): Quote {
  const id = partial.id ?? `PQ${quoteCounter++}`;
  return {
    id,
    type: partial.type ?? "New Biz",
    siteIds: partial.siteIds,
    csd: partial.csd ?? "2026-11-01",
    quoteDate: partial.quoteDate ?? "2026-04-12",
    roi: partial.roi ?? 14.2,
    profit: partial.profit ?? Math.round(partial.exposure * 0.06),
    exposure: partial.exposure,
    creditExposure: partial.creditExposure ?? Math.round(partial.exposure * 0.95),
    state: partial.state ?? "todo",
    termMonths: partial.termMonths ?? 24,
    algorithm: partial.algorithm,
    aqVariance: partial.aqVariance ?? false,
  };
}

function mkAlgo(a: Partial<AlgorithmAssessment> & Pick<AlgorithmAssessment, "decision" | "rationale">): AlgorithmAssessment {
  return {
    decision: a.decision,
    confidence: a.confidence ?? 80,
    rationale: a.rationale,
    fullReasoning: a.fullReasoning ?? a.rationale,
    isPriorDecision: a.isPriorDecision ?? false,
  };
}

/* -------------------------------------------------------------------------- */
/* Hero basket: BSK0000127 — MAP Portfolio                                     */
/* -------------------------------------------------------------------------- */

// ---------------- H CARE LIMITED ----------------
const hcareSites: Site[] = [
  mkSite({
    meterType: "MPRN",
    meterRef: "1100002214575",
    address: "Albion Court Care Home, 14 Queens Rd",
    postcode: "M14 6FE",
    aq: 240_000,
    sentiment: "neutral",
    exposure: 28_500,
  }),
  mkSite({
    meterType: "MPAN",
    meterRef: "S 01 801 002 33421 100",
    address: "Albion Court Care Home, 14 Queens Rd",
    postcode: "M14 6FE",
    aq: 95_000,
    sentiment: "negative",
    exposure: 22_000,
  }),
  mkSite({
    meterType: "MPRN",
    meterRef: "1100002214612",
    address: "Beech House, 4 Park Lane",
    postcode: "M20 1AA",
    aq: 180_000,
    sentiment: "neutral",
    exposure: 19_400,
  }),
  mkSite({
    meterType: "MPAN",
    meterRef: "S 01 801 002 33445 100",
    address: "Beech House, 4 Park Lane",
    postcode: "M20 1AA",
    aq: 80_000,
    sentiment: "neutral",
    exposure: 14_200,
  }),
];
const hcareQuotes: Quote[] = [
  mkQuote({
    id: "PQ10009",
    type: "Renewal",
    siteIds: hcareSites.slice(0, 2).map((s) => s.id),
    csd: "2026-11-01",
    quoteDate: "2026-04-08",
    roi: 11.4,
    exposure: 50_500,
    state: "todo",
    termMonths: 24,
    algorithm: mkAlgo({
      decision: "fail",
      confidence: 65,
      rationale:
        "Albion Court MPAN flagged Unhappy with prior late payment; quote exposure £50.5k > £50k threshold.",
      fullReasoning:
        "Renewal quote covers 2 of 4 H Care sites — both at Albion Court. MPAN site is team-flagged Unhappy with previous late payment >30 days. Quote exposure £50,500 marginally over £50k configurable threshold. Customer credit score 64 (mid-band). Quote fails algorithm — manual review required.",
      isPriorDecision: true,
    }),
  }),
  mkQuote({
    id: "PQ10010",
    type: "New Biz",
    siteIds: hcareSites.slice(2).map((s) => s.id),
    csd: "2026-11-01",
    quoteDate: "2026-04-09",
    roi: 12.8,
    exposure: 33_600,
    state: "insurance_pending",
    termMonths: 24,
    algorithm: mkAlgo({
      decision: "fail",
      confidence: 76,
      rationale:
        "Beech House sites currently Neutral; quote within threshold but customer aggregate exposure breaches insurance limit.",
      fullReasoning:
        "New Biz quote covers 2 Beech House sites, both team-flagged Neutral. Quote exposure £33,600 within site threshold. However combined H Care exposure (£84,100) exceeds £60k insurance limit (140%). Quote fails — pending insurance review.",
    }),
  }),
];

const hcare: Customer = {
  id: "cus-hcare",
  name: "H CARE LIMITED",
  companyReg: "05616585",
  natureOfBusiness: "Residential care activities",
  registeredAddress: "14 Queens Rd, Manchester, M14 6FE",
  creditScore: 64,
  creditLimit: 75_000,
  insuranceLimit: 60_000,
  insuranceType: "Partial Cover",
  insuranceExpiry: "2027-03-31",
  cidReference: "CID-7741",
  partiallyCovered: true,
  preferredCustomer: false,
  overdueDebt60Plus: 4_220,
  previousLatePayment: true,
  ledger: {
    openInvoices: 12_300,
    paidLast90Days: 41_800,
    avgDaysToPay: 38,
  },
  previousDecisions: [
    {
      date: "2025-10-12",
      decision: "Accepted with conditions",
      by: "Tom Reilly",
      note: "DLA reduced from £85k → £60k; required quarterly review.",
    },
    {
      date: "2024-09-04",
      decision: "Accepted",
      by: "Emma Burgess",
    },
  ],
  failedChecks: [
    "Aggregate exposure exceeds insurance limit (£84k vs £60k)",
    "1 site team-flagged Unhappy with previous late payment in last 12 months",
  ],
  passedChecks: [
    "Bureau credit score above floor (64 ≥ 50)",
    "No CCJs in last 24 months",
    "Filing history up-to-date",
  ],
  quotes: hcareQuotes,
  sites: hcareSites,
};

// ---------------- BRIGHTPATH SOLICITORS LTD ----------------
const brightpathSites: Site[] = [
  mkSite({
    meterType: "MPAN",
    meterRef: "S 01 801 002 41128 200",
    address: "1 Cathedral Sq, Bristol",
    postcode: "BS1 5DD",
    aq: 65_000,
    sentiment: "positive",
    exposure: 11_400,
  }),
  mkSite({
    meterType: "MPRN",
    meterRef: "1100002215001",
    address: "1 Cathedral Sq, Bristol",
    postcode: "BS1 5DD",
    aq: 110_000,
    sentiment: "positive",
    exposure: 14_900,
  }),
];
const brightpathQuotes: Quote[] = [
  mkQuote({
    id: "PQ10011",
    type: "Renewal",
    siteIds: brightpathSites.map((s) => s.id),
    csd: "2026-12-01",
    quoteDate: "2026-04-04",
    roi: 16.1,
    exposure: 26_300,
    state: "reviewed",
    termMonths: 24,
    algorithm: mkAlgo({
      decision: "pass",
      confidence: 92,
      rationale:
        "Both sites team-flagged Happy; exposure £26.3k well within insurance limit.",
      fullReasoning:
        "Renewal quote covers both Brightpath sites (Cathedral Sq MPAN + MPRN), both team-flagged Happy. Quote exposure £26,300 / 37% of £70k insurance limit. Bureau credit score 88 (high). No overdue debt. Recommend accept.",
    }),
  }),
];
const brightpath: Customer = {
  id: "cus-brightpath",
  name: "BRIGHTPATH SOLICITORS LTD",
  companyReg: "08812345",
  natureOfBusiness: "Solicitors / legal services",
  registeredAddress: "1 Cathedral Sq, Bristol, BS1 5DD",
  creditScore: 88,
  creditLimit: 80_000,
  insuranceLimit: 70_000,
  insuranceType: "DLA",
  insuranceExpiry: "2027-06-30",
  cidReference: "CID-8801",
  partiallyCovered: false,
  preferredCustomer: true,
  overdueDebt60Plus: 0,
  previousLatePayment: false,
  ledger: { openInvoices: 4_100, paidLast90Days: 28_400, avgDaysToPay: 24 },
  previousDecisions: [
    { date: "2024-12-10", decision: "Accepted", by: "Emma Burgess" },
  ],
  failedChecks: [],
  passedChecks: [
    "Bureau credit score 88 (high)",
    "No overdue debt",
    "Consistent payment history",
    "Within insurance limit",
  ],
  quotes: brightpathQuotes,
  sites: brightpathSites,
};

// ---------------- NORTHERN HARVEST FOODS LTD ----------------
const nhfSites: Site[] = [
  mkSite({
    meterType: "MPRN",
    meterRef: "1100002215120",
    address: "Plant 1, Hull Docks",
    postcode: "HU9 1RR",
    aq: 1_200_000,
    sentiment: "positive",
    exposure: 92_000,
  }),
  mkSite({
    meterType: "MPAN",
    meterRef: "S 01 801 002 51128 200",
    address: "Plant 1, Hull Docks",
    postcode: "HU9 1RR",
    aq: 800_000,
    sentiment: "positive",
    exposure: 64_000,
  }),
  mkSite({
    meterType: "MPAN",
    meterRef: "S 01 801 002 51129 200",
    address: "Cold Store, Hull Docks",
    postcode: "HU9 1RR",
    aq: 420_000,
    sentiment: "neutral",
    exposure: 38_500,
  }),
  mkSite({
    meterType: "MPRN",
    meterRef: "1100002215140",
    address: "Plant 2, Grimsby",
    postcode: "DN31 3LL",
    aq: 680_000,
    sentiment: "positive",
    exposure: 51_000,
  }),
  mkSite({
    meterType: "MPAN",
    meterRef: "S 01 801 002 51140 200",
    address: "Plant 2, Grimsby",
    postcode: "DN31 3LL",
    aq: 510_000,
    sentiment: "positive",
    exposure: 42_300,
  }),
];
const nhfQuotes: Quote[] = [
  mkQuote({
    id: "PQ10012",
    type: "COT",
    siteIds: nhfSites.slice(0, 2).map((s) => s.id),
    csd: "2026-10-15",
    quoteDate: "2026-04-02",
    roi: 12.9,
    exposure: 156_000,
    state: "reviewed",
    termMonths: 24,
    algorithm: mkAlgo({
      decision: "pass",
      confidence: 90,
      rationale:
        "Plant 1 sites team-flagged Happy; quote exposure £156k within insurance limit.",
      fullReasoning:
        "COT quote covers Plant 1 MPAN + MPRN (£1.2m and £800k AQ), both Happy. Quote exposure £156,000 / 52% of £300k insurance limit. Customer credit score 81. Recommend accept.",
    }),
  }),
  mkQuote({
    id: "PQ10013",
    type: "New Biz",
    siteIds: [nhfSites[2].id],
    csd: "2026-11-01",
    quoteDate: "2026-04-06",
    roi: 11.3,
    exposure: 38_500,
    state: "insurance_pending",
    termMonths: 24,
    aqVariance: true,
    algorithm: mkAlgo({
      decision: "fail",
      confidence: 74,
      rationale:
        "Cold Store site team-flagged Neutral pending AQ variance review.",
      fullReasoning:
        "New Biz quote covers Cold Store MPAN. Site team-flagged Neutral due to high AQ variance vs historical baseline. Quote exposure £38,500. Quote fails — pending consumption forecast review.",
    }),
  }),
  mkQuote({
    id: "PQ10014",
    type: "Renewal",
    siteIds: nhfSites.slice(3).map((s) => s.id),
    csd: "2027-01-01",
    quoteDate: "2026-04-10",
    roi: 13.5,
    exposure: 93_300,
    state: "reviewed",
    termMonths: 36,
    algorithm: mkAlgo({
      decision: "pass",
      confidence: 88,
      rationale:
        "Plant 2 sites team-flagged Happy; 36-month term with stable AQ.",
      fullReasoning:
        "Renewal quote covers both Plant 2 sites (Grimsby), team-flagged Happy. Quote exposure £93,300. Stable consumption history over 24 months. Recommend accept.",
    }),
  }),
];
const nhf: Customer = {
  id: "cus-nhf",
  name: "NORTHERN HARVEST FOODS LTD",
  companyReg: "07334221",
  natureOfBusiness: "Food processing — frozen seafood",
  registeredAddress: "Plant 1, Hull Docks, HU9 1RR",
  creditScore: 81,
  creditLimit: 350_000,
  insuranceLimit: 300_000,
  insuranceType: "Qcheck",
  insuranceExpiry: "2027-09-30",
  cidReference: "CID-9012",
  partiallyCovered: false,
  preferredCustomer: true,
  overdueDebt60Plus: 0,
  previousLatePayment: false,
  ledger: { openInvoices: 18_400, paidLast90Days: 142_000, avgDaysToPay: 28 },
  previousDecisions: [
    { date: "2025-04-22", decision: "Accepted", by: "Tom Reilly" },
  ],
  failedChecks: [],
  passedChecks: [
    "Bureau credit score 81",
    "Trading history >5 years",
    "No overdue debt",
  ],
  quotes: nhfQuotes,
  sites: nhfSites,
};

// ---------------- MIDLAND METALWORKS PLC ----------------
const mmwSites: Site[] = [
  mkSite({
    meterType: "MPAN",
    meterRef: "S 01 801 002 60011 100",
    address: "Forge Lane, Wolverhampton",
    postcode: "WV2 4PR",
    aq: 2_400_000,
    sentiment: "negative",
    exposure: 142_000,
  }),
  mkSite({
    meterType: "MPRN",
    meterRef: "1100002216001",
    address: "Forge Lane, Wolverhampton",
    postcode: "WV2 4PR",
    aq: 1_800_000,
    sentiment: "negative",
    exposure: 96_000,
  }),
  mkSite({
    meterType: "MPAN",
    meterRef: "S 01 801 002 60014 100",
    address: "Annex Workshop, Wolverhampton",
    postcode: "WV2 4PR",
    aq: 480_000,
    sentiment: "neutral",
    exposure: 28_400,
  }),
];
const mmwQuotes: Quote[] = [
  mkQuote({
    id: "PQ10015",
    type: "Renewal",
    siteIds: mmwSites.slice(0, 2).map((s) => s.id),
    csd: "2026-12-01",
    quoteDate: "2026-04-11",
    roi: 9.1,
    exposure: 238_000,
    state: "escalated",
    termMonths: 24,
    algorithm: mkAlgo({
      decision: "fail",
      confidence: 95,
      rationale:
        "Forge Lane sites team-flagged Unhappy with prior late payment; quote exposure 198% of insurance limit.",
      fullReasoning:
        "Renewal quote covers both Forge Lane sites — both team-flagged Unhappy and breaching £50k threshold. Bureau credit score 49 below floor (50). Quote exposure £238,000 / 198% of £120k insurance limit. £18,900 overdue debt 60+ days. Recommend reject.",
    }),
  }),
  mkQuote({
    id: "PQ10016",
    type: "New Biz",
    siteIds: [mmwSites[2].id],
    csd: "2027-02-01",
    quoteDate: "2026-04-13",
    roi: 13.8,
    exposure: 28_400,
    state: "todo",
    termMonths: 24,
    algorithm: mkAlgo({
      decision: "fail",
      confidence: 70,
      rationale:
        "Annex site team-flagged Neutral; customer overdue debt and low credit score.",
      fullReasoning:
        "New Biz quote covers Annex Workshop only — team-flagged Neutral. Quote exposure £28,400 within threshold. However customer-level concerns: credit score 49, £18,900 overdue debt. Quote fails despite contained quote exposure.",
    }),
  }),
];
const mmw: Customer = {
  id: "cus-mmw",
  name: "MIDLAND METALWORKS PLC",
  companyReg: "06112987",
  natureOfBusiness: "Heavy metal forging",
  registeredAddress: "Forge Lane, Wolverhampton, WV2 4PR",
  creditScore: 49,
  creditLimit: 200_000,
  insuranceLimit: 120_000,
  insuranceType: "Partial Cover",
  insuranceExpiry: "2026-12-31",
  cidReference: "CID-6045",
  partiallyCovered: true,
  preferredCustomer: false,
  overdueDebt60Plus: 18_900,
  previousLatePayment: true,
  ledger: { openInvoices: 64_200, paidLast90Days: 88_000, avgDaysToPay: 52 },
  previousDecisions: [
    {
      date: "2025-08-19",
      decision: "Accepted with conditions",
      by: "Tom Reilly",
      note: "DLA reduced; required monthly review and PG.",
    },
  ],
  failedChecks: [
    "Bureau credit score 49 below floor (50)",
    "Aggregate exposure 222% of insurance limit",
    "£18,900 overdue debt > 60 days",
    "2 of 3 sites breach configurable threshold",
  ],
  passedChecks: ["Filing history up-to-date"],
  quotes: mmwQuotes,
  sites: mmwSites,
};

// ---------------- LANGLEYS LOGISTICS LIMITED ----------------
const langSites: Site[] = [
  mkSite({
    meterType: "MPAN",
    meterRef: "S 01 801 002 70011 100",
    address: "Hub 1, Daventry",
    postcode: "NN11 0EE",
    aq: 920_000,
    sentiment: "neutral",
    exposure: 64_500,
  }),
  mkSite({
    meterType: "MPAN",
    meterRef: "S 01 801 002 70012 100",
    address: "Hub 2, Crewe",
    postcode: "CW1 6XX",
    aq: 760_000,
    sentiment: "neutral",
    exposure: 51_200,
  }),
  mkSite({
    meterType: "MPRN",
    meterRef: "1100002217001",
    address: "Hub 1, Daventry",
    postcode: "NN11 0EE",
    aq: 540_000,
    sentiment: "positive",
    exposure: 38_400,
  }),
  mkSite({
    meterType: "MPRN",
    meterRef: "1100002217002",
    address: "Hub 2, Crewe",
    postcode: "CW1 6XX",
    aq: 480_000,
    sentiment: "neutral",
    exposure: 34_800,
  }),
];
const langQuotes: Quote[] = [
  mkQuote({
    id: "PQ10017",
    type: "Renewal",
    siteIds: langSites.slice(0, 2).map((s) => s.id),
    csd: "2026-11-15",
    quoteDate: "2026-04-07",
    roi: 12.0,
    exposure: 115_700,
    state: "insurance_pending",
    termMonths: 24,
    aqVariance: true,
    algorithm: mkAlgo({
      decision: "fail",
      confidence: 78,
      rationale:
        "MPAN sites team-flagged Neutral due to AQ variance; exposure 64% of insurance limit.",
      fullReasoning:
        "Renewal quote covers Hub 1 + Hub 2 MPAN sites, both Neutral. Quote exposure £115,700 / 64% of £180k insurance limit. AQ variance >15% requires forecast verification. Quote fails on AQ variance check.",
    }),
  }),
  mkQuote({
    id: "PQ10018",
    type: "New Biz",
    siteIds: langSites.slice(2).map((s) => s.id),
    csd: "2027-01-01",
    quoteDate: "2026-04-10",
    roi: 13.7,
    exposure: 73_200,
    state: "todo",
    termMonths: 36,
    aqVariance: true,
    algorithm: mkAlgo({
      decision: "fail",
      confidence: 73,
      rationale:
        "Mixed site sentiment (1 Happy, 1 Neutral); combined customer exposure approaching limit.",
      fullReasoning:
        "New Biz quote covers Hub 1 + Hub 2 MPRN sites — Hub 1 Happy, Hub 2 Neutral. Quote exposure £73,200. Combined customer exposure across both Langleys quotes £188.9k vs £180k limit (105%). Quote fails — aggregate exposure over insurance limit.",
    }),
  }),
];
const lang: Customer = {
  id: "cus-langleys",
  name: "LANGLEYS LOGISTICS LIMITED",
  companyReg: "07881122",
  natureOfBusiness: "Road freight transport",
  registeredAddress: "Hub 1, Daventry, NN11 0EE",
  creditScore: 71,
  creditLimit: 220_000,
  insuranceLimit: 180_000,
  insuranceType: "QBE",
  insuranceExpiry: "2027-04-30",
  cidReference: "CID-5512",
  partiallyCovered: false,
  preferredCustomer: false,
  overdueDebt60Plus: 0,
  previousLatePayment: false,
  ledger: { openInvoices: 22_400, paidLast90Days: 96_000, avgDaysToPay: 31 },
  previousDecisions: [
    { date: "2024-11-04", decision: "Accepted", by: "Emma Burgess" },
  ],
  failedChecks: [
    "Aggregate exposure 105% of insurance limit",
    "AQ variance >15% on 3 of 4 sites",
  ],
  passedChecks: [
    "Bureau credit score 71",
    "No overdue debt",
    "Consistent payment history",
  ],
  quotes: langQuotes,
  sites: langSites,
};

// ---------------- MERIDIAN ENERGY LTD ----------------
const merSites: Site[] = [
  mkSite({
    meterType: "MPAN",
    meterRef: "S 01 801 002 80011 100",
    address: "Solar Farm 1, Truro",
    postcode: "TR1 2NN",
    aq: 240_000,
    sentiment: "positive",
    exposure: 18_500,
  }),
  mkSite({
    meterType: "MPRN",
    meterRef: "1100002218001",
    address: "Office, Truro",
    postcode: "TR1 1AA",
    aq: 90_000,
    sentiment: "positive",
    exposure: 7_800,
    isNew: true,
  }),
];
const merQuotes: Quote[] = [
  mkQuote({
    id: "PQ10019",
    type: "New Biz",
    siteIds: merSites.map((s) => s.id),
    csd: "2026-12-15",
    quoteDate: "2026-04-13",
    roi: 17.4,
    exposure: 26_300,
    state: "reviewed",
    termMonths: 24,
    algorithm: mkAlgo({
      decision: "pass",
      confidence: 88,
      rationale:
        "Both sites team-flagged Happy; quote exposure £26.3k within £50k insurance limit.",
      fullReasoning:
        "New Biz quote covers Solar Farm 1 + new Office site, both team-flagged Happy. Quote exposure £26,300 / 53% of £50k insurance limit. New customer, bureau credit score 82. Recommend accept.",
    }),
  }),
];
const meridian: Customer = {
  id: "cus-meridian",
  name: "MERIDIAN ENERGY LTD",
  companyReg: "12044567",
  natureOfBusiness: "Renewable energy generation",
  registeredAddress: "Office, Truro, TR1 1AA",
  creditScore: 82,
  creditLimit: 60_000,
  insuranceLimit: 50_000,
  insuranceType: "DLA",
  insuranceExpiry: "2027-08-31",
  cidReference: "CID-4112",
  partiallyCovered: false,
  preferredCustomer: false,
  overdueDebt60Plus: 0,
  previousLatePayment: false,
  ledger: { openInvoices: 0, paidLast90Days: 0, avgDaysToPay: 0 },
  previousDecisions: [],
  failedChecks: [],
  passedChecks: ["New customer", "Bureau credit score 82", "Within limit"],
  quotes: merQuotes,
  sites: merSites,
};

// ---------------- ASHBOURNE PROPERTIES LTD ----------------
const ashSites: Site[] = [
  mkSite({
    meterType: "MPAN",
    meterRef: "S 01 801 002 90011 100",
    address: "Building 1, Ashbourne",
    postcode: "DE6 1GH",
    aq: 380_000,
    sentiment: "negative",
    exposure: 32_400,
  }),
  mkSite({
    meterType: "MPRN",
    meterRef: "1100002219001",
    address: "Building 1, Ashbourne",
    postcode: "DE6 1GH",
    aq: 280_000,
    sentiment: "negative",
    exposure: 21_900,
  }),
  mkSite({
    meterType: "MPAN",
    meterRef: "S 01 801 002 90012 100",
    address: "Building 2, Derby",
    postcode: "DE1 2QQ",
    aq: 320_000,
    sentiment: "neutral",
    exposure: 28_700,
  }),
];
const ashQuotes: Quote[] = [
  mkQuote({
    id: "PQ10020",
    type: "Renewal",
    siteIds: ashSites.slice(0, 2).map((s) => s.id),
    csd: "2026-11-01",
    quoteDate: "2026-04-05",
    roi: 8.7,
    exposure: 54_300,
    state: "escalated",
    termMonths: 24,
    algorithm: mkAlgo({
      decision: "fail",
      confidence: 91,
      rationale:
        "Both Building 1 sites team-flagged Unhappy with prior late payment; uninsured customer.",
      fullReasoning:
        "Renewal quote covers Building 1 MPAN + MPRN, both team-flagged Unhappy with previous late payment. No active insurance cover. Customer credit score 56 below preferred floor. Quote fails on multiple checks.",
    }),
  }),
  mkQuote({
    id: "PQ10021",
    type: "New Biz",
    siteIds: [ashSites[2].id],
    csd: "2027-01-01",
    quoteDate: "2026-04-09",
    roi: 11.0,
    exposure: 28_700,
    state: "escalated",
    termMonths: 24,
    algorithm: mkAlgo({
      decision: "fail",
      confidence: 68,
      rationale:
        "Building 2 site team-flagged Neutral; customer uninsured and credit score below preferred floor.",
      fullReasoning:
        "New Biz quote covers Building 2 MPAN — team-flagged Neutral. Quote exposure £28,700 within threshold. Customer-level concerns remain: no insurance, credit score 56, £6.4k overdue. Quote fails — PG requirement triggered.",
    }),
  }),
];
const ashbourne: Customer = {
  id: "cus-ashbourne",
  name: "ASHBOURNE PROPERTIES LTD",
  companyReg: "08442211",
  natureOfBusiness: "Real estate / commercial lettings",
  registeredAddress: "Building 1, Ashbourne, DE6 1GH",
  creditScore: 56,
  creditLimit: 90_000,
  insuranceLimit: 50_000,
  insuranceType: "Uninsured",
  insuranceExpiry: "2026-09-30",
  cidReference: "CID-3019",
  partiallyCovered: false,
  preferredCustomer: false,
  overdueDebt60Plus: 6_400,
  previousLatePayment: true,
  ledger: { openInvoices: 14_800, paidLast90Days: 32_000, avgDaysToPay: 47 },
  previousDecisions: [
    {
      date: "2025-06-12",
      decision: "Accepted with conditions",
      by: "Sarah Khan",
      note: "Required PG and 50% prepay.",
    },
  ],
  failedChecks: [
    "No active insurance cover",
    "2 of 3 sites previous late payment",
    "£6,400 overdue debt > 60 days",
  ],
  passedChecks: ["Bureau credit score 56 (mid)"],
  quotes: ashQuotes,
  sites: ashSites,
};

// ---------------- CROWN GAS AND POWER LTD (flagship) ----------------
const cgpSites: Site[] = Array.from({ length: 12 }, (_, i) => {
  const isElec = i % 2 === 0;
  const aq = 80_000 + i * 35_000;
  return mkSite({
    meterType: isElec ? "MPAN" : "MPRN",
    meterRef: isElec
      ? `S 01 801 002 ${91000 + i} 100`
      : `${1100002220000 + i}`,
    address: `Crown HQ, Floor ${i + 1}`,
    postcode: "M2 7AB",
    aq,
    sentiment: i % 4 === 3 ? "neutral" : "positive",
    exposure: 6_400 + i * 1_400,
  });
});

const cgpQuotes: Quote[] = Array.from({ length: 12 }, (_, i) => {
  // Default state per quote: pass-algo → "happy", fail-algo (i=3,7,11) → "todo".
  // For demo variety, two of the failed quotes have already been moved by users:
  // i=3 → insurance_pending, i=11 → escalated. i=7 stays in todo.
  const states: Quote["state"][] = [
    "reviewed",
    "reviewed",
    "reviewed",
    "insurance_pending",
    "reviewed",
    "reviewed",
    "reviewed",
    "todo",
    "reviewed",
    "reviewed",
    "reviewed",
    "escalated",
  ];
  const types: Quote["type"][] = [
    "Renewal",
    "New Biz",
    "COT",
    "New Biz",
    "Renewal",
    "Renewal",
    "New Biz",
    "Renewal",
    "COT",
    "New Biz",
    "Renewal",
    "New Biz",
  ];
  const siteIsNeutral = i % 4 === 3;
  return mkQuote({
    id: `PQ${10022 + i}`,
    type: types[i],
    siteIds: [cgpSites[i].id],
    csd: `2026-${String(10 + (i % 3)).padStart(2, "0")}-01`,
    quoteDate: `2026-04-${String(1 + (i % 14)).padStart(2, "0")}`,
    roi: 13.4 + ((i * 0.7) % 4),
    exposure: 6_400 + i * 1_400,
    state: states[i],
    termMonths: i % 3 === 0 ? 36 : 24,
    aqVariance: siteIsNeutral,
    algorithm: mkAlgo({
      decision: siteIsNeutral ? "fail" : "pass",
      confidence: siteIsNeutral ? 78 : 96,
      rationale: siteIsNeutral
        ? `Floor ${i + 1} site team-flagged Neutral pending AQ variance review.`
        : `Floor ${i + 1} site team-flagged Happy; within all thresholds.`,
      fullReasoning: siteIsNeutral
        ? `Quote covers Floor ${i + 1} site — team-flagged Neutral due to AQ variance. Quote exposure within £50k threshold. Customer credit score 100. Quote fails on AQ variance — pending consumption review.`
        : `Quote covers Floor ${i + 1} site — team-flagged Happy. Quote exposure within £50k threshold. Customer credit score 100. Recommend accept.`,
    }),
  });
});

const cgp: Customer = {
  id: "cus-cgp",
  name: "CROWN GAS AND POWER LTD",
  companyReg: "123456789",
  natureOfBusiness: "Energy supply",
  registeredAddress: "Crown HQ, Floor 1, Manchester, M2 7AB",
  creditScore: 100,
  creditLimit: 500_000,
  insuranceLimit: 400_000,
  insuranceType: "DLA",
  insuranceExpiry: "2028-01-31",
  cidReference: "CID-0001",
  partiallyCovered: false,
  preferredCustomer: true,
  overdueDebt60Plus: 0,
  previousLatePayment: false,
  ledger: { openInvoices: 0, paidLast90Days: 145_000, avgDaysToPay: 14 },
  previousDecisions: [
    { date: "2025-01-12", decision: "Accepted", by: "Emma Burgess" },
  ],
  failedChecks: [],
  passedChecks: [
    "Maximum bureau credit score",
    "Long trading history",
    "No overdue debt",
    "Within all thresholds",
  ],
  quotes: cgpQuotes,
  sites: cgpSites,
};

/* -------------------------------------------------------------------------- */

const heroBasket: Basket = {
  id: "BSK0000127",
  name: "MAP Portfolio",
  dealRef: "DL000012",
  accountManager: "Sarah Khan",
  leadSource: "Savills",
  createdDate: "2026-04-02",
  status: "todo",
  customers: [hcare, brightpath, nhf, mmw, lang, meridian, ashbourne, cgp],
  history: [
    {
      id: "evt-1",
      timestamp: "2026-04-02T09:14:00Z",
      user: "sarah",
      action: "Created basket from MAP Portfolio deal",
      scope: "basket",
    },
    {
      id: "evt-2",
      timestamp: "2026-04-08T10:22:00Z",
      user: "tom",
      action: "Algorithm decisions generated for all quotes",
      scope: "basket",
    },
    {
      id: "evt-3",
      timestamp: "2026-04-12T14:01:00Z",
      user: "emma",
      action: "Picked up basket for review",
      scope: "basket",
    },
  ],
};

/* -------------------------------------------------------------------------- */
/* Sibling baskets (lighter detail)                                            */
/* -------------------------------------------------------------------------- */

function lightCustomer(
  i: number,
  name: string,
  companyReg: string,
  state: Quote["state"],
  exposureBase: number,
  decision: AlgorithmAssessment["decision"] = "pass",
  sentiment: Site["sentiment"] = "positive",
): Customer {
  const sites: Site[] = Array.from({ length: 3 + (i % 3) }, (_, k) =>
    mkSite({
      meterType: k % 2 === 0 ? "MPAN" : "MPRN",
      address: `${name} site ${k + 1}`,
      postcode: "B1 1AA",
      aq: 120_000 + k * 60_000,
      sentiment,
      exposure: Math.round(exposureBase / (3 + (i % 3))),
    }),
  );
  const quotes: Quote[] = [
    mkQuote({
      siteIds: sites.map((s) => s.id),
      type: i % 2 === 0 ? "New Biz" : "Renewal",
      csd: "2026-12-01",
      exposure: exposureBase,
      state,
      roi: 12 + (i % 5),
      algorithm: mkAlgo({
        decision,
        confidence: 80 + (i % 15),
        rationale: "Routine algorithm assessment based on team-set site sentiment.",
      }),
    }),
  ];
  return {
    id: `cus-lite-${i}`,
    name,
    companyReg,
    natureOfBusiness: "Commercial",
    registeredAddress: "1 Mock Lane, Birmingham, B1 1AA",
    creditScore: 70 + (i % 25),
    creditLimit: exposureBase * 2,
    insuranceLimit: exposureBase,
    insuranceType: i % 2 === 0 ? "Qcheck" : "DLA",
    insuranceExpiry: "2027-06-30",
    cidReference: `CID-${1000 + i}`,
    partiallyCovered: false,
    preferredCustomer: false,
    overdueDebt60Plus: 0,
    previousLatePayment: false,
    ledger: { openInvoices: 4_000, paidLast90Days: 18_000, avgDaysToPay: 25 },
    previousDecisions: [],
    failedChecks: [],
    passedChecks: ["Bureau credit score", "Within insurance limit"],
    quotes,
    sites,
  };
}

const basket125: Basket = {
  id: "BSK0000125",
  name: "Sentinel Properties Q2",
  dealRef: "DL000010",
  accountManager: "Sarah Khan",
  leadSource: "Direct",
  createdDate: "2026-03-21",
  status: "todo",
  customers: [
    lightCustomer(1, "SENTINEL HOLDINGS PLC", "07223344", "reviewed", 84_000, "pass", "positive"),
    lightCustomer(2, "WILLOW BUSINESS PARK LTD", "08221155", "insurance_pending", 64_400, "fail", "neutral"),
    lightCustomer(3, "PEMBERLEY ASSET MGMT", "09008812", "reviewed", 41_200),
  ],
  history: [],
};

const basket126: Basket = {
  id: "BSK0000126",
  name: "Acme Industrial Renewals",
  dealRef: "DL000011",
  accountManager: "Tom Reilly",
  leadSource: "Broker — JLL",
  createdDate: "2026-03-28",
  status: "todo",
  customers: [
    lightCustomer(4, "ACME INDUSTRIAL LTD", "06554477", "todo", 122_000, "fail", "neutral"),
    lightCustomer(5, "BANBURY COATINGS LTD", "07332299", "reviewed", 58_700),
  ],
  history: [],
};

const basket122: Basket = {
  id: "BSK0000122",
  name: "Ridgeway Care Group Q1",
  dealRef: "DL000007",
  accountManager: "Emma Burgess",
  leadSource: "Direct",
  createdDate: "2026-02-04",
  status: "completed",
  decision: { status: "accepted", by: "emma", at: "2026-03-04T16:40:00Z" },
  owner: "emma",
  customers: [
    lightCustomer(6, "RIDGEWAY CARE GROUP", "06112277", "reviewed", 76_400, "pass"),
    lightCustomer(7, "RIDGEWAY HOMES LTD", "06112299", "reviewed", 54_100, "pass"),
  ],
  history: [
    {
      id: "evt-r1",
      timestamp: "2026-03-04T16:40:00Z",
      user: "emma",
      action: "Accepted basket",
      scope: "basket",
    },
  ],
};

const basket123: Basket = {
  id: "BSK0000123",
  name: "Northgate Hotels Renewal",
  dealRef: "DL000008",
  accountManager: "Carissa Aseme",
  leadSource: "Broker — Knight Frank",
  createdDate: "2026-02-15",
  status: "completed",
  decision: { status: "rejected", by: "tom", at: "2026-03-12T11:15:00Z" },
  owner: "tom",
  customers: [
    lightCustomer(8, "NORTHGATE HOTELS LTD", "07999122", "escalated", 188_000, "fail", "negative"),
  ],
  history: [
    {
      id: "evt-n1",
      timestamp: "2026-03-12T11:15:00Z",
      user: "tom",
      action: "Rejected basket — exposure 220% of insurance limit",
      scope: "basket",
    },
  ],
};

export const SEED_BASKETS: Basket[] = [
  heroBasket,
  basket125,
  basket126,
  basket122,
  basket123,
];

export const HERO_BASKET_ID = heroBasket.id;
