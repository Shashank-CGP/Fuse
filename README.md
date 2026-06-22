# Fuse — Credit Basket v2 Prototype

Clickable Next.js prototype of Crown Gas & Power's internal Credit & Risk review platform.
All data is mocked; no backend required.

---

## Prerequisites

- **Node.js** 20 or later (tested on 24) — https://nodejs.org/
- A terminal: PowerShell, Git Bash, or your IDE's built-in terminal

> Windows + PowerShell users: if `npm` fails with a script-execution policy error, either run
> `npm.cmd run dev` or set the policy once with
> `Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned`.

---

## Run it locally

```bash
git clone https://github.com/Shashank-CGP/Fuse.git
cd Fuse
npm install
npm run dev
```

Open **http://localhost:3000**.

`npm install` takes a couple of minutes the first time. Subsequent `npm run dev` starts in ~2 seconds.

If port 3000 is busy:
```bash
npm run dev -- --port 3001
```

---

## What's in here

| Route | What you'll see |
|---|---|
| `/` | Redirects to the credit queue |
| `/credit-queue?view=baskets` | List of baskets (the demo focus) |
| `/credit-queue?view=quotes` | Flat list of every quote across baskets |
| `/baskets/BSK0000127` | Hero basket — MAP Portfolio (8 customers, 40 sites, 25 quotes) |
| `/baskets/BSK0000127/customer/cus-hcare` | Customer summary with per-quote algorithm decision |
| `/system-config` | Configurable credit threshold (persisted in localStorage) |
| `/api-docs` | Swagger UI describing the hypothetical future backend |

---

## Things to try in the demo

1. **Multi-user simulation** — open the basket in two browser tabs. Use the user switcher in the top-right (Emma / Icie). One user accepts the basket; the other sees the buttons lock instantly.
2. **Editable site sentiment** — drill into a customer → Sites tab. Click the **Happy / Neutral / Unhappy** pill. Watch the customer's roll-up and the basket strip update live across tabs.
3. **Threshold breach** — open *System Config*, drop the threshold from £50,000 to £30,000. Return to the basket — extra red "Threshold" pills appear on quotes that newly breach.
4. **Excel export** — *Export to Excel* button on the basket header generates a 5-sheet workbook (summary, customers, quotes, sites, decision history).
5. **Delegate** — click the kebab menu on a customer row → assign to a teammate → confirmation toast.

---

## Project layout

```
app/
  data/         Mock baskets, types, helpers (rollUpSentiment, exposure totals, etc.)
  providers/    React Context + BroadcastChannel multi-tab sync
  components/   UI primitives (Pill, Button, Avatar, SentimentSelect, …)
  baskets/[id]/ Basket summary screen + expandable customer rows
    customer/[customerId]/  Customer summary with Summary / Sites / Quotes tabs
  credit-queue/ Queue with Quotes / Baskets top-tabs
  system-config/ Threshold form with audit log
  api-docs/     OpenAPI spec + Swagger UI
  lib/          Excel export utility
FORMULAS.md     Every calculation in the app, with maths + source pointers
FORMULAS.xlsx   Same content as a workbook (regenerate via scripts/export-formulas.mjs)
```

---

## Stack

- **Next.js 16** (App Router, Turbopack)
- **React 19**
- **Tailwind CSS 4**
- **TypeScript** (strict)
- **lucide-react** for icons
- **xlsx** (SheetJS) for the basket Excel export

No database, no API integrations, no auth. Everything is in-memory plus one `localStorage` key (`fuse:threshold`).
