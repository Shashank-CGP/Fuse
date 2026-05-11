import * as XLSX from "xlsx";
import type { Basket, ThresholdConfig } from "@/app/data/types";
import { USERS } from "@/app/data/users";
import {
  customerCreditExposure,
  customerExposure,
  rollUpSentiment,
} from "@/app/data/helpers";

const STATE_LABEL: Record<string, string> = {
  todo: "To Do",
  happy: "Happy",
  neutral: "Neutral",
  unhappy: "Unhappy",
  insurance_pending: "Insurance Pending",
  escalated: "Escalated",
};

function formatDate(iso: string): string {
  return new Date(iso).toISOString().slice(0, 10);
}

function fmtDateTime(iso: string): string {
  return new Date(iso).toISOString().replace("T", " ").slice(0, 16);
}

export function exportBasketToExcel(basket: Basket, threshold: ThresholdConfig): void {
  const wb = XLSX.utils.book_new();

  /* ------------------------- Sheet 1: Basket Summary ----------------------- */
  let totalSites = 0;
  let totalQuotes = 0;
  let totalExposure = 0;
  let totalCreditExposure = 0;
  let totalInsured = 0;
  let totalEac = 0;
  let thresholdBreaches = 0;
  let posW = 0,
    neuW = 0,
    negW = 0;
  let totalSiteWeight = 0;

  for (const c of basket.customers) {
    totalSites += c.sites.length;
    totalQuotes += c.quotes.length;
    const cExp = customerExposure(c);
    totalExposure += cExp;
    totalCreditExposure += customerCreditExposure(c);
    totalInsured += Math.min(c.insuranceLimit, cExp);
    for (const s of c.sites) {
      totalEac += s.aq;
      const w = s.aq * s.exposure;
      totalSiteWeight += w;
      if (s.sentiment === "positive") posW += w;
      else if (s.sentiment === "neutral") neuW += w;
      else negW += w;
    }
    for (const q of c.quotes) {
      if (q.exposure > threshold.value) thresholdBreaches += 1;
    }
  }

  const summary: Array<[string, string | number]> = [
    ["Basket reference", basket.id],
    ["Basket name", basket.name],
    ["Deal reference", basket.dealRef],
    ["Account manager", basket.accountManager],
    ["Lead source", basket.leadSource],
    ["Created", formatDate(basket.createdDate)],
    ["Status", basket.status === "completed" ? "Completed" : "To Do"],
    ["Owner", basket.owner ? USERS[basket.owner].name : "Unassigned"],
    ["Decision", basket.decision ? `${basket.decision.status} by ${USERS[basket.decision.by].name} on ${fmtDateTime(basket.decision.at)}` : "Pending"],
    ["", ""],
    ["Customers", basket.customers.length],
    ["Sites", totalSites],
    ["Quotes", totalQuotes],
    ["Total exposure (£)", totalExposure],
    ["Credit exposure (£)", totalCreditExposure],
    ["Insured (£)", totalInsured],
    ["Uninsured (£)", Math.max(totalExposure - totalInsured, 0)],
    ["Estimated annual consumption (kWh)", totalEac],
    ["Threshold (£)", threshold.value],
    ["Threshold breaches (quotes)", thresholdBreaches],
    ["", ""],
    ["Site-weighted Happy %", totalSiteWeight ? Math.round((posW / totalSiteWeight) * 100) : 0],
    ["Site-weighted Neutral %", totalSiteWeight ? Math.round((neuW / totalSiteWeight) * 100) : 0],
    ["Site-weighted Unhappy %", totalSiteWeight ? Math.round((negW / totalSiteWeight) * 100) : 0],
  ];
  const summarySheet = XLSX.utils.aoa_to_sheet(summary);
  summarySheet["!cols"] = [{ wch: 36 }, { wch: 50 }];
  XLSX.utils.book_append_sheet(wb, summarySheet, "Basket Summary");

  /* ------------------------- Sheet 2: Customers ---------------------------- */
  const customerHeaders = [
    "Customer ID",
    "Name",
    "Reg.",
    "Nature of business",
    "Credit score",
    "Credit limit (£)",
    "Insurance type",
    "Insurance limit (£)",
    "Insurance expiry",
    "Partially covered",
    "Preferred customer",
    "Previous late payment",
    "Overdue debt 60+ days (£)",
    "Total exposure (£)",
    "Credit exposure (£)",
    "Available insurance (£)",
    "Quote count",
    "Site count",
    "Site sentiment net",
    "Assigned to",
  ];
  const customerRows: (string | number)[][] = [customerHeaders];
  for (const c of basket.customers) {
    const cExp = customerExposure(c);
    const sentiment = rollUpSentiment(c.sites);
    customerRows.push([
      c.id,
      c.name,
      c.companyReg,
      c.natureOfBusiness,
      c.creditScore,
      c.creditLimit,
      c.insuranceType,
      c.insuranceLimit,
      formatDate(c.insuranceExpiry),
      c.partiallyCovered ? "Yes" : "No",
      c.preferredCustomer ? "Yes" : "No",
      c.previousLatePayment ? "Yes" : "No",
      c.overdueDebt60Plus,
      cExp,
      customerCreditExposure(c),
      Math.max(c.insuranceLimit - cExp, 0),
      c.quotes.length,
      c.sites.length,
      `${sentiment.net >= 0 ? "+" : ""}${sentiment.net}%`,
      c.assignedTo ? USERS[c.assignedTo].name : "Unassigned",
    ]);
  }
  const customersSheet = XLSX.utils.aoa_to_sheet(customerRows);
  customersSheet["!cols"] = customerHeaders.map((h) => ({ wch: Math.max(h.length + 2, 14) }));
  XLSX.utils.book_append_sheet(wb, customersSheet, "Customers");

  /* ------------------------- Sheet 3: Quotes ------------------------------- */
  const quoteHeaders = [
    "Quote ref",
    "Customer",
    "Customer reg.",
    "Type",
    "State",
    "Algorithm",
    "Confidence",
    "Prior decision",
    "AQ variance",
    "Threshold breach",
    "Sites in quote",
    "Contract start",
    "Quote date",
    "Term (months)",
    "ROI %",
    "Profit (£)",
    "Exposure (£)",
    "Credit exposure (£)",
    "Algorithm rationale",
  ];
  const quoteRows: (string | number)[][] = [quoteHeaders];
  for (const c of basket.customers) {
    for (const q of c.quotes) {
      quoteRows.push([
        q.id,
        c.name,
        c.companyReg,
        q.type,
        STATE_LABEL[q.state] ?? q.state,
        q.algorithm.decision === "pass" ? "Pass" : "Fail",
        q.algorithm.confidence,
        q.algorithm.isPriorDecision ? "Yes" : "No",
        q.aqVariance ? "Yes" : "No",
        q.exposure > threshold.value ? "Yes" : "No",
        q.siteIds.length,
        formatDate(q.csd),
        formatDate(q.quoteDate),
        q.termMonths,
        q.roi,
        q.profit,
        q.exposure,
        q.creditExposure,
        q.algorithm.rationale,
      ]);
    }
  }
  const quotesSheet = XLSX.utils.aoa_to_sheet(quoteRows);
  quotesSheet["!cols"] = quoteHeaders.map((h, i) => ({
    wch: i === quoteHeaders.length - 1 ? 60 : Math.max(h.length + 2, 14),
  }));
  XLSX.utils.book_append_sheet(wb, quotesSheet, "Quotes");

  /* ------------------------- Sheet 4: Sites -------------------------------- */
  const siteHeaders = [
    "Customer",
    "Customer reg.",
    "Site ID",
    "Type",
    "MPAN/MPRN",
    "Address",
    "Postcode",
    "Start date",
    "AQ (kWh)",
    "Exposure (£)",
    "Credit exposure (£)",
    "Sentiment",
    "Newly added",
  ];
  const siteRows: (string | number)[][] = [siteHeaders];
  for (const c of basket.customers) {
    for (const s of c.sites) {
      siteRows.push([
        c.name,
        c.companyReg,
        s.id,
        s.meterType,
        s.meterRef,
        s.address,
        s.postcode,
        formatDate(s.startDate),
        s.aq,
        s.exposure,
        s.creditExposure,
        s.sentiment === "positive" ? "Happy" : s.sentiment === "neutral" ? "Neutral" : "Unhappy",
        s.isNew ? "Yes" : "No",
      ]);
    }
  }
  const sitesSheet = XLSX.utils.aoa_to_sheet(siteRows);
  sitesSheet["!cols"] = siteHeaders.map((h, i) => ({
    wch: i === 5 ? 40 : Math.max(h.length + 2, 14),
  }));
  XLSX.utils.book_append_sheet(wb, sitesSheet, "Sites");

  /* ------------------------- Sheet 5: Decision History --------------------- */
  const historyHeaders = ["Timestamp", "User", "Scope", "Reference", "Action", "Note"];
  const historyRows: (string | number)[][] = [historyHeaders];
  const sortedHistory = [...basket.history].sort((a, b) =>
    a.timestamp < b.timestamp ? -1 : 1,
  );
  for (const e of sortedHistory) {
    historyRows.push([
      fmtDateTime(e.timestamp),
      USERS[e.user]?.name ?? e.user,
      e.scope,
      e.scopeRef ?? "",
      e.action,
      e.note ?? "",
    ]);
  }
  const historySheet = XLSX.utils.aoa_to_sheet(historyRows);
  historySheet["!cols"] = historyHeaders.map((h, i) => ({
    wch: i === historyHeaders.length - 2 ? 50 : Math.max(h.length + 2, 16),
  }));
  XLSX.utils.book_append_sheet(wb, historySheet, "Decision History");

  /* ------------------------- Write file ----------------------------------- */
  const today = new Date().toISOString().slice(0, 10);
  const safeName = basket.name.replace(/[^A-Za-z0-9]+/g, "-");
  const filename = `${basket.id}_${safeName}_${today}.xlsx`;
  XLSX.writeFile(wb, filename);
}
