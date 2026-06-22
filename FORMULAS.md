# Fuse — Credit Basket Formulas

Single source of truth for every calculation in the Fuse prototype. Each entry includes the plain-English description, the maths, and where it lives in the code.

---

## 1. Site weight (combined importance)

A site's contribution to any weighted basket metric.

```
siteWeight = site.AQ × site.exposure
```

Site weight share of customer / basket (used as the `%` shown next to each site's sentiment pill):

```
siteWeight%  =  (site.AQ × site.exposure) / Σ(site.AQ × site.exposure)  × 100
```

> `app/data/helpers.ts` — `siteWeight()`, `siteWeightPct()`

---

## 2. Site-weighted sentiment roll-up

Sentiment lives only on **sites** (team-set: Happy / Neutral / Unhappy). It aggregates upward to quote, customer, and basket using the same AQ × Exposure weighting in every direction.

```
Happy %     = Σ(siteWeight where sentiment = Happy)     / Σ(siteWeight) × 100
Neutral %   = Σ(siteWeight where sentiment = Neutral)   / Σ(siteWeight) × 100
Unhappy %   = Σ(siteWeight where sentiment = Unhappy)   / Σ(siteWeight) × 100

Net sentiment %  =  Happy %  −  Unhappy %     ( -100 … +100 )
```

`siteWeight = site.AQ × site.exposure` (see §1).

| Level | Site set used | Helper |
|---|---|---|
| Quote | sites in `quote.siteIds` | `rollUpSentimentForQuote(quote, customerSites)` |
| Customer | all `customer.sites` | `rollUpSentiment(customer.sites)` |
| Basket | every site across every customer | `basketKpis()` inline |

> `app/data/helpers.ts` — `rollUpSentiment()`, `rollUpSentimentForQuote()`
>
> Surfaces on: Sentiment column in basket quotes peek + customer Quotes tab (quote-level), Customer Summary algorithm panel + customer rows in the basket table (customer-level), Basket header "Site-weighted (AQ × Exp.)" strip (basket-level).

---

## 3. Exposure totals (customer level)

```
customerExposure         =  Σ site.exposure         for site in customer.sites
customerCreditExposure   =  Σ site.creditExposure   for site in customer.sites
greatestSiteExposure     =  max(site.exposure)      for site in customer.sites
```

Available insurance (single customer):

```
availableInsurance  =  max( customer.insuranceLimit  −  customerExposure ,  0 )
```

Customer % of basket (shown in inline quotes peek):

```
% of basket  =  customerExposure  /  Σ(customerExposure across basket)   × 100
```

> `app/data/helpers.ts` — `customerExposure()`, `customerCreditExposure()`, `greatestSiteExposure()`

---

## 4. Basket-level KPIs

All summed across every customer in the basket.

| KPI | Formula |
|---|---|
| Customers | `basket.customers.length` |
| Sites | `Σ customer.sites.length` |
| Quotes | `Σ customer.quotes.length` |
| Total exposure | `Σ customerExposure` |
| Credit exposure | `Σ customerCreditExposure` |
| Basket EAC (kWh) | `Σ site.AQ` across every site |
| Profit | `Σ quote.profit` across every quote |
| Insured (£) | `Σ min( customer.insuranceLimit ,  customerExposure )` |
| Uninsured (£) | `max( totalExposure − insured ,  0 )` |
| Threshold breaches | `count( quote where quote.exposure > threshold.value )` |

> `app/baskets/[id]/BasketSummary.tsx` — `basketKpis()`

---

## 5. Basket ROI

Exposure-weighted average of quote ROIs:

```
Basket ROI %  =  Σ ( quote.ROI × quote.exposure )   /   Σ quote.exposure
```

> `app/baskets/[id]/BasketSummary.tsx` — `basketKpis()` → `roi`

---

## 6. Weighted average credit score (basket)

Site-weighted (AQ × Exposure) average of each customer's bureau credit score:

```
Wtd. avg. score  =  Σ ( site.AQ × site.exposure × customer.creditScore )
                    ─────────────────────────────────────────────────────
                              Σ ( site.AQ × site.exposure )
```

> `app/baskets/[id]/BasketSummary.tsx` — `basketKpis()` → `weightedScore`

---

## 7. Threshold breach (quote level)

A quote breaches the configurable threshold when its total exposure exceeds the threshold value set in **System Config**.

```
isQuoteThresholdBreach( quote, threshold )  =  quote.exposure  >  threshold.value
```

The basket header banner `"N quotes breach the configurable threshold (£X)"` counts quotes (not sites).

> `app/data/helpers.ts` — `isQuoteThresholdBreach()`
> Surfaces on: Quote Flags column, Customer Summary, Basket header, basket queue row.

---

## 8. Algorithm decision (per quote)

The algorithm runs at the **quote** level and returns a binary outcome.

```
quote.algorithm.decision  ∈  { "pass", "fail" }
```

Each quote also carries a `confidence` (0–100), a short `rationale`, and `fullReasoning` text. None of these are derived in-app — they come pre-computed in the quote payload.

### Customer-level rollup

Worst-case decision across the customer's quotes:

```
customer.decision  =  "fail"   if  any  quote.algorithm.decision == "fail"
                      "pass"   otherwise
```

`Mixed` tag is shown when a customer has at least one pass AND at least one fail.

> `app/data/helpers.ts` — `aggregateQuoteDecision()`

---

## 9. Quote workflow state

Quote state is **pure workflow** — it does not carry sentiment. Sentiment is derived from the quote's sites (see §2). There is no per-quote "Accept" — Accept / Reject lives only at the **basket** level (single owner).

```
QuoteState  ∈  { "todo", "reviewed", "insurance_pending", "escalated" }
```

Initial state at basket arrival is set from the algorithm result:

```
algorithm = pass   →   state = "reviewed"   ( auto-completed, no review needed )
algorithm = fail   →   state = "todo"       ( appears in the To Do tab for review )
```

The team then moves quotes between states:

```
{ "todo"  →  "reviewed" | "insurance_pending" | "escalated" }
{ "reviewed"  →  "todo"  (undo) | "insurance_pending" | "escalated" }
```

> Initial states set in `app/data/baskets.ts`; transitions handled by `setQuoteState` in `app/providers/AppContext.tsx`. UI in `app/components/ui/QuoteActions.tsx`.

---

## 10. Basket filter tab membership

| Tab | A customer appears here when … |
|---|---|
| Basket overview | always (all customers) |
| To Do | any quote is in state `todo` |
| Insurance Pending | any quote is in state `insurance_pending` |
| Escalated | any quote is in state `escalated` |
| Completed | every quote is in state `reviewed` |

> `app/baskets/[id]/BasketSummary.tsx` — `filterCustomer()` + `COMPLETED_STATES`

---

## 11. Site sentiment colour mapping

Display only — no maths beyond a lookup.

| Sentiment value | Label | Colour token |
|---|---|---|
| `positive` | Happy | green (#16a34a) |
| `neutral` | Neutral | amber (#f59e0b) |
| `negative` | Unhappy | red (#d50032) |

Bureau credit score → pill colour:

```
score ≥ 80   →  green
60 ≤ score < 80   →  amber
score < 60   →  red
```

> `app/data/helpers.ts` — `sentimentColor()`; component `ScoreCell` in `BasketSummary.tsx`.

---

## 12. Mock data defaults (not business rules — useful to know for the demo)

These are conveniences applied when the seed data didn't specify a value explicitly:

```
defaultCreditExposure  =  round( exposure × 0.95 )       // mkSite, mkQuote
defaultProfit          =  round( quote.exposure × 0.06 )  // mkQuote
```

> `app/data/baskets.ts` — `mkSite()`, `mkQuote()`

---

## 13. Configurable threshold

Persisted in browser `localStorage` and edited on the **System Config** page.

```
ThresholdConfig = {
  value: number              // £ — used for quote threshold breach
  percentOfCreditLimit: number   // % — informational, not consumed yet
  log: Array<{ user, oldValue, newValue, timestamp }>
}
```

> Default `value = £50,000`. Storage key `fuse:threshold`.

---

## Notes on units

| Symbol | Unit |
|---|---|
| AQ | kWh / year (annual consumption) |
| Exposure / Credit exposure / Insurance limit | £ (GBP) |
| ROI / Confidence / Sentiment % | % (0 – 100, or −100 … +100 for net) |
| Credit score | 0 – 100 (bureau scale) |

`siteWeight` is the product `AQ × £`, so its raw unit is `kWh·£`. It only matters as a ratio against `Σ siteWeight`, so units cancel.
