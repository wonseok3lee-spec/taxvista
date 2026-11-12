# TaxVista Master Reference Document
**Version 2.3.1 — November 2026**
**For Claude Code Use Only**

> ⚠️ Read this entire file before making any changes to TaxVista code.
> This is the single source of truth for all formulas, labels, and metric definitions.
> The product shows figures and ratios of figures. It gives **no score, no rating, no advice and no
> explanation of causes** — see Section 11 before writing any user-facing text.

---

## SECTION 1 — CANONICAL METRIC DEFINITIONS

These are the **only** definitions used in the entire codebase.
No component may define its own version of these formulas.

### 1.1 Core Financial Metrics

| Code Variable | Formula | Label in UI | Label in PDF |
|---|---|---|---|
| `effectiveTaxRate` | `totalTax / taxableIncome` (null when taxable income is 0) | `Effective Tax Rate` | `Eff. Tax Rate` |
| `taxToIncome` | `totalTax / totalIncome` (null unless total income > 0) | `Tax / Income` | `Tax / Income` |
| `afterTaxIncome` | `totalIncome - totalTax` | `Income After Total Tax` | `Income After Total Tax` |
| `afterTaxMargin` | `afterTaxIncome / totalIncome` (null unless total income > 0) | `Income After Total Tax ÷ Total Income` | `Income After Total Tax ÷ Total Income` |
| `agiRatio` | `agi / totalIncome` (null unless total income > 0) | `Adjusted Gross / Total` | `AGI / Total Income` |
| `taxableRatio` | `taxableIncome / agi` (null unless AGI > 0) | `Taxable / Adjusted Gross` | `Taxable / AGI` |
| `deductionEfficiency` | `(agi - taxableIncome) / totalIncome` (null unless total income > 0) | `AGI − Taxable Income (% of total income)` | `AGI − Taxable (% of total income)` |

`deductionEfficiency` is a historical variable name only. It is described to users as "the difference
between AGI and taxable income" as a share of total income — never as a deduction "ratio", "efficiency"
or quality. The difference may include the standard or itemized deduction and other deductions;
taxable income cannot go below zero.

### 1.2 Multi-Year Trend Metrics

| Code Variable | Formula | Label in UI | Label in PDF |
|---|---|---|---|
| `incomeCagr` | `(lastIncome / firstIncome)^(1/(n-1)) - 1` | `Income Growth Rate` | `Income Growth (annualized)` |
| `afterTaxCagr` | `(lastAfterTax / firstAfterTax)^(1/(n-1)) - 1` | `Growth in Income After Total Tax` | `Growth in Income After Total Tax (annualized)` |
| `taxRateDelta` | `lastEffectiveTaxRate - firstEffectiveTaxRate` | `Effective Tax Rate Change` | `Tax Rate Shift` |

Both growth rates are null unless the first and last values are positive, and are shown as `n/a` with
the reason when the first year's total income is under $10,000.

> ⚠️ **CRITICAL — taxRateDelta (v2.0):**
> `taxRateDelta` MUST be calculated using `effectiveTaxRate` (Tax / Taxable Income), never `taxToIncome`.
>
> ```javascript
> // ✅ CORRECT
> const taxRateDelta = _mN.effectiveTaxRate - _m0.effectiveTaxRate;
> ```

### 1.3 Source Fields (IRS Line Numbers)

| Variable | Definition | IRS Source |
|---|---|---|
| `totalIncome` | All income before adjustments | 1040 Line 9 / 1040-NR Line 9 |
| `agi` | After adjustments to income | 1040 Line 11/11a / 1040-NR Line 11/11a |
| `taxableIncome` | Income subject to tax | 1040 Line 15 |
| `totalTax` | Total tax — can include taxes other than income tax (e.g. self-employment tax) | 1040 Line 24 |
| `afterTaxIncome` | Derived: `totalIncome - totalTax`. Not take-home pay. | — |

### 1.4 Income Composition (one definition for every chart, table and sentence)

Implemented in `incomeComposition()` in `src/utils/calculateMetrics.js`; the Horizontal chart, the
Vertical chart and the print report all use it.

```
components     = wages, capital gain/loss, dividends, interest, other income   (as entered)
positiveTotal  = sum of the components that are > 0
share(c)       = c ÷ positiveTotal        for a component > 0   ("share of positive income sources entered")
               = 0, not drawn             for a component ≤ 0
losses         = every component < 0, listed with its dollar amount
lossTotal      = sum of |c| over the losses
componentSum   = positiveTotal − lossTotal
unreconciled   = entered total income − componentSum
```

Display rules:
- Every pie, donut or stacked bar is titled **"Share of positive income sources entered"** with the note
  "Losses are not included in these percentages."
- Each loss is listed separately, e.g. `Other income: −$15,000 (not shown in the chart)`.
- Entered total income stays visible, with `Entered total income $86,700 = positive sources $101,700 − losses $15,000`.
- If `unreconciled` is not 0, show the plain difference
  (`Entered total income $51,750; the income sources entered add up to $28,750, a difference of $23,000`).
  Never erase a loss, change an entered figure, or invent a category to close the gap.
- Nothing is currently shown as a percentage of total income. If that is ever added, keep mathematically
  valid negative values and values above 100%, and label the denominator "% of total income".
- Never print "100%" for a share that is not exactly 100% (`sharePct`).

Worked example — Real Estate Investor demo, 2023: wages $101,000, interest $400, dividends $300,
capital gain $0, other income −$15,000, entered total income $86,700.
`positiveTotal = 101,700`; `lossTotal = 15,000`; `componentSum = 86,700`; `unreconciled = 0`.
Shares: wages 101,000 ÷ 101,700 = 99.3%, interest 0.4%, dividends 0.3%. Loss line:
"Other income: −$15,000 (not shown in the chart)". (Against total income the wage figure would be
101,000 ÷ 86,700 = 116.5%; that figure is not displayed.)

---

## SECTION 2 — LABEL STANDARDS

### 2.1 Exact Labels to Use Everywhere

| Metric | ✅ Use This | ❌ Never Use |
|---|---|---|
| `effectiveTaxRate` | `Effective Tax Rate` | `ETR`, "true tax rate" |
| `taxToIncome` | `Tax / Income` | `Effective Tax Rate` |
| `taxRateDelta` | `Effective Tax Rate Change` | — (PDF may use `Tax Rate Shift`) |
| `incomeCagr` | `Income Growth Rate` | `Income CAGR` |
| `afterTaxCagr` | `Growth in Income After Total Tax` | `Take-Home Growth Rate`, `After-Tax CAGR` |
| `afterTaxIncome` | `Income After Total Tax` | `Take-Home`, `After-Tax Income`, anything with "kept" / "retained" |
| `totalIncome` | `Total Income` | `Gross Income` |
| `afterTaxMargin` | `Income After Total Tax ÷ Total Income` (in a sentence: "income after total tax is 90.1% of total income") | `After-Tax Margin`, "margin" |
| Vertical tab sub-heading | `income and tax structure` | `personal P&L structure`, "P&L" |
| Insights tab sub-heading | `observations from the figures you entered` | `financial intelligence` |
| Print report title | `Financial Story Report` | `Financial Intelligence Report` |
| `deductionEfficiency` | `AGI − Taxable Income (% of total income)` | `Below-AGI Deduction Ratio`, `Deduction Efficiency`, "(deductions below AGI)" |

Wherever `Income After Total Tax` is shown prominently, a nearby line reads:
"Total income minus total tax (Line 24). Not take-home pay."

### 2.2 Chart Bar Labels

The "Tax Rate by Year" bar chart shows two bars:

| Bar | `dataKey` | `name` prop | Color |
|---|---|---|---|
| Bar 1 | `taxRate` (= `taxToIncome * 100`) | `Tax / Income (total income)` | `--chart-tax-ratio` |
| Bar 2 | `effectiveTaxRate` (= `effectiveTaxRate * 100`) | `Effective Tax Rate (taxable income)` | `--chart-effective-rate` |

> Bar 1 is never higher than Bar 2 when taxable income ≤ total income. A bar is omitted (not drawn at 0)
> when its ratio is undefined.

---

## SECTION 3 — TOOLTIP STANDARDS

### 3.1 Universal Tooltip Rules

- Start with **"How"**
- **No question marks**, **1 sentence**, **no punctuation** at the end
- Plain English; describe the calculation, not a judgment
- Section 11 applies to tooltips too

### 3.2 Canonical Tooltip Copy

| Field | Tooltip Text |
|---|---|
| Income Growth Rate | `How your total income changes over time from your first to latest year — (Last ÷ First)^(1/(n−1)) − 1` |
| Growth in Income After Total Tax | `How your income after total tax (total income minus Line 24) changes from your first to latest year — (Last ÷ First)^(1/(n−1)) − 1` |
| Effective Tax Rate Change | `How your effective tax rate shifted from your first to most recent year — change in (Total Tax ÷ Taxable Income)` |
| Effective Tax Rate | `How total tax compares with taxable income — Total Tax ÷ Taxable Income` |
| Tax / Income | `How total tax compares with total income — Total Tax ÷ Total Income (before deductions)` |
| Income After Total Tax | `How total income compares with total tax — Total Income − Total Tax (Line 24)` |
| Income After Total Tax ÷ Total Income | `How income after total tax compares with total income — (Total Income − Total Tax) ÷ Total Income` |
| AGI − Taxable Income (% of total income) | `How AGI compares with taxable income — (AGI − Taxable Income) ÷ Total Income` |
| Adjusted Gross / Total | `How AGI compares with total income — AGI ÷ Total Income` |
| Taxable / Adjusted Gross | `How taxable income compares with AGI — Taxable Income ÷ AGI` |
| Total Income vs Income After Total Tax | `How total income compares with total income minus total tax (Line 24) each year` |
| Tax Rate by Year | `How total tax compares with total income and with taxable income each year` |
| Share of positive income sources entered | `How each positive income source compares with the sum of the positive sources entered — losses are listed under the chart` |

---

## SECTION 4 — TAGS, OBSERVATIONS AND THE INCOME TREND

There is **no health score, no rating, no badge system and no named "flag" or "signal"**. Do not add one,
and do not add a neutral-sounding replacement number or band.

### 4.1 Tags (`insights.signals`)

A tag is a specific value and what it is divided by. No qualitative band word (strong, average,
moderate, high, low, few, favorable, elevated, healthy, stable), no colour level.

| Key | Text | Shown when |
|---|---|---|
| `agi` | `Adjustments: $0` | adjustments were entered |
| `tax` | `Total tax ÷ taxable income: 10.0%` | taxable income ≠ 0 and total tax ≠ 0 |
| `tax` | `Total tax: $0` | total tax is $0 |
| `tax` | `Total tax ÷ total income: 30.0%` | taxable income is $0 but total income > 0 |
| `deduction` | `AGI − taxable income: 65.4% of total income` | total income > 0 |
| `margin` | `Income after total tax: 90.1% of total income` | total income > 0 |

If no useful value exists, the tag is omitted.

### 4.2 Year-over-year observations (`observations`)

Plain sentences that restate figures when a fixed numeric condition holds against the prior year.
Each item is `{ key, text }`; `key` is internal and never shown; there is no name, rank or severity.

| Internal key | Condition | Sentence (example) |
|---|---|---|
| `incomeDrop` | total income down > 30% | `Total income fell 34.9% from the prior year ($89,850 to $58,500).` |
| `rateAndIncomeDown` | effective rate down > 2 points and income down > 10% | `Compared with the prior year, total tax ÷ taxable income fell 5.8 percentage points (16.2% to 10.4%) and total income fell 34.9% ($89,850 to $58,500).` |
| `capitalLoss` | capital loss > 10% of total income and the effective rate fell | states the loss in dollars and both rates |
| `differenceShareUp` | (AGI − taxable) ÷ total income up > 3 points and income down > 10% | states both shares and the income change |
| `capitalGainShare` | capital gain > 35% of total income and > 3× the prior year's gain | `Capital gain of $85,000 is 38.5% of total income this year, compared with $4,000 the prior year.` |

A percentage change is computed only from a positive prior-year value.

### 4.3 Income trend descriptor

Set ONLY by the annualized change in total income (CAGR), plus a first-year test for one label.

| Label | Rule |
|---|---|
| `Rising income (first year under $10,000)` | first year < $10,000 and CAGR > 12% |
| `Rapidly rising income` | CAGR > 12% |
| `Rising income` | 4% < CAGR ≤ 12% |
| `Slowly rising income` | 2% ≤ CAGR ≤ 4% |
| `Steady income` | 0% ≤ CAGR < 2% |
| `Declining income` | CAGR < 0% |

When no growth rate can be computed (one tax year entered, or a first or last year whose total income
is not positive) the summary bar is still shown with the year's figures; the trend reads
`Income trend: n/a (only one tax year was entered)` or
`Income trend: n/a (the first or last year's total income is not positive)`, and the year line gives
total tax in dollars as well as its rates.

Two further facts are stated as sentences next to the label, never as labels:
- `Total income peaked at $220,900 in 2023; 2025 is 30.2% below that peak.` (CAGR > 12% and the latest
  year more than 15% below the highest year)
- `Capital gains were 38.5% of total income in 2023.` (any year meeting the `capitalGainShare` condition)

---

## SECTION 5 — HOW SENTENCES ARE WRITTEN

- State what the figures are and how they changed. Never state why, and never what the user should do.
- A change sentence gives both dollar amounts and, when the starting value is positive, the percentage:
  `Total tax was $923 in 2021 and $0 in 2025, down 100%.` A fall to $0 from a positive amount keeps its
  percentage; a change FROM $0 or a negative amount has none
  (`… (no percentage change: the starting value is $0)`).
- When total tax is $0, sentences say `Total tax: $0 on $12,525 of taxable income` instead of quoting
  0.0% rates. A genuine 0.0% stays in tables.
- An undefined ratio is `n/a` with a short reason (`n/a (taxable income is $0)`).
- Metrics are arithmetically related (a larger AGI − taxable income difference means a smaller taxable
  income, hence a higher effective rate for the same tax). The app does not comment on that relationship.

---

## SECTION 6 — CONSISTENCY RULES FOR PDF

The PDF layer must use **the same computed values** from `metricMap` — no recalculation.

| PDF Field | Source Variable | ❌ Never recalculate as |
|---|---|---|
| `Eff. Tax Rate` | `m.effectiveTaxRate` | `totalTax / totalIncome` |
| `Tax / Income` | `m.taxToIncome` | `totalTax / taxableIncome` |
| `Tax Rate Shift` | `taxRateDelta` (= effectiveTaxRate delta) | `taxToIncome` delta |
| `Income After Total Tax ÷ Total Income` | `m.afterTaxMargin` | any inline calc |
| `AGI − Taxable (% of total income)` | `m.deductionEfficiency` | any inline calc |
| Share of positive income sources | `m.composition` | dividing by a net total that includes losses |

The print report has no headline built from labels, no tag row, no "Priority Actions", no "What This
Means", no "Prepared for" name line. Its title is "Financial Story Report" and its file name is always
`TaxToBook_Financial_Story_<years>`. Its closing "About this tool" notes carry the short forms of "Who it
may help" and "Sample cases" (`ABOUT.audienceShort`, `ABOUT.samplesShort`); "Who built it" and "How it is
checked" are on the Caveats tab only.

---

## SECTION 7 — IRS FORM FIELD MAPS (year-aware)

### 7.1 Form 1040 — Critical Year Changes

| Field | 2021 | 2022–2024 | 2025 |
|---|---|---|---|
| W-2 Wages | Line 1 | Line 1a | Line 1a |
| Total Wages | N/A | Line 1z | Line 1z |
| Capital Gain | Line 7 | Line 7 | Line 7a ⚠️ |
| AGI | Line 11 | Line 11 | Line 11a ⚠️ |
| Deductions | Line 12a | Line 12 | Line 12e ⚠️ |
| QBI Deduction | Line 13 | Line 13 | Line 13a ⚠️ |
| Schedule 1-A | N/A | N/A | Line 13b ⚠️ (NEW) |
| Taxable Income | Line 15 | Line 15 | Line 15 |
| Total Tax | Line 24 | Line 24 | Line 24 |

### 7.2 Form 1040-NR — Critical Year Changes

| Field | 2021 | 2022–2024 | 2025 |
|---|---|---|---|
| Treaty Exempt | Line 1c ⚠️ | Line 1k | Line 1k |
| Total Adjustments | Line 10d | Line 10d (2022) / Line 10 (2023+) | Line 10 |
| AGI | Line 11 | Line 11 | Line 11a ⚠️ |
| Itemized Ded. | Line 12a ⚠️ | Line 12 | Line 12 |
| Schedule 1-A | N/A | N/A | Line 13c ⚠️ (NEW) |
| NEC Tax | Line 23a | Line 23a | Line 23a |

### 7.3 SALT Cap

| Years | Cap | MFS Cap |
|---|---|---|
| 2021–2024 | $10,000 | $5,000 |
| 2025 | $40,000 ⚠️ | $20,000 ⚠️ |

### 7.4 2025 New Items

- **Schedule 1-A** (brand new): Tips deduction, Overtime deduction, Car loan interest, Enhanced senior deduction
  - 1040 → Line 13b
  - 1040-NR → Line 13c
- **Schedule D**: 1099-DA (digital assets) added alongside 1099-B. Box letters expanded A–L (G–L are new).

---

## SECTION 8 — CROSS-VALIDATION RULES

Before running analytics, verify internal consistency:

| Check | Rule |
|---|---|
| AGI formula | `totalIncome - adjustments ≈ agi` (within $1) |
| Interest | `1040 Line 2b == Schedule B Line 4` |
| Dividends | `1040 Line 3b == Schedule B Line 6` |
| Business income | `Schedule C Line 31 == Schedule 1 Line 3` |
| Capital gains | `Schedule D Line 16 == 1040 Line 7 (or 7a in 2025)` |
| Adjustments | `Schedule 1 Line 26 == 1040 Line 10` |
| Treaty (NR) | `Schedule OI L1e == 1040-NR Line 1k (2022+)` |
| NEC tax (NR) | `Schedule NEC Line 15 == 1040-NR Line 23a` |

---

## SECTION 9 — VERIFICATION CHECKLIST

After any change, run `node tests/fuzz.js`, `node tests/review.js`, `node tests/run_synthetic_tests.js`,
`node tests/focused.js` and `npm run build`, and confirm:

- [ ] Overview card `TAX / INCOME` → `taxToIncome`; `AFTER TOTAL TAX` → `afterTaxIncome`
- [ ] Chart Bar 1 (`taxRate`) → `taxToIncome * 100`; Bar 2 → `effectiveTaxRate * 100`
- [ ] KPI "Effective Tax Rate Change" and PDF "Tax Rate Shift" → `effectiveTaxRate` delta
- [ ] PDF "Eff. Tax Rate" column → `m.effectiveTaxRate` (no inline recalc)
- [ ] Every tag is a value with its denominator (Section 4.1); no band word anywhere
- [ ] No health score, rating, badge, flag name, advice or cause on any surface (Section 11)
- [ ] Composition charts are titled "Share of positive income sources entered"; losses and the
      reconciliation line are shown (Section 1.4)
- [ ] "Income After Total Tax" has its "Not take-home pay" line nearby
- [ ] Every demo still shows tax years 2021–2025 with its Line 24 unchanged (`tests/focused.js`)
- [ ] All tooltips: start with "How", no question mark, no trailing punctuation

`node tests/render-demos.js <folder>` writes the visible text of every demo so two versions can be
compared with `diff -r`.

---

## SECTION 11 — WORDING RULES

These apply to every string the app shows, for every user and every demo. `tests/fuzz.js`
(`FORBIDDEN_WORDING`, `REMOVED_TERMS`, `BAND_WORDS`; checks A8, A10, A11), `tests/review.js`
(N3, N14, N15) and `tests/focused.js` enforce them.

1. **Income after total tax.** `totalIncome − totalTax` is "income after total tax (Line 24)" or
   "total income minus total tax". Never "take-home", "kept", "retained", "after all taxes" or
   "after federal income tax" — Line 24 can include non-income taxes such as self-employment tax.
   The only permitted use of the phrase is the disclosure "Not take-home pay".
2. **Total income.** The Form 1040 Line 9 figure is "Total income", never "Gross income".
3. **No advice.** No recommendation of any kind (contributions to retirement or health accounts, Roth
   conversions, W-4, withholding, itemizing, shifting income, reviewing past years, "what to do next").
   Static Glossary definitions may name an account type; they state no year-specific dollar limit.
4. **No causes or planning claims.** State what changed, not why.
5. **No score, rating, badge, flag name or band word** (Section 4). No print headline built from labels.
6. **AGI minus taxable income** is "the difference between AGI and taxable income". No parenthetical
   about deductions "below AGI", and no claim about deduction quality.
7. **Undefined and zero values.** A percentage change is computed only from a positive base. An undefined
   ratio shows "n/a" with a short reason. When total tax is $0, sentences say "Total tax: $0".
8. **Shares.** Composition follows Section 1.4. Never print "100%" for a share that is not exactly 100%.
9. **Numbers only.** The app asks for figures only — no name, no SSN, no file. Do not add a name field.

### Disclosures (exact wording, defined once in `DISCLOSURES` in `TaxVista_Step1.jsx`)

| Statement | Shown |
|---|---|
| "Free. No account. Numbers only." | landing subtitle |
| "Tax calculations run in your browser. The app does not send the tax figures you enter to a server." | landing notice, Caveats |
| "The site uses Vercel's page-view analytics and loads fonts from Google Fonts." | landing notice, Caveats |
| "Results depend on the accuracy of the figures you enter." | wizard Step 3, Caveats |
| "TaxToBook is an educational and analytical tool. It does not prepare a tax return or verify tax liability." | landing notice, Caveats |
| "Income after total tax is total income minus Line 24. It is not take-home pay and does not account for payroll, state or local taxes, benefits, other pay deductions or household expenses." | Caveats (short form next to the figure) |
| "Line 24 can include taxes other than income tax, such as self-employment tax." | Vertical table note, print, Caveats |
| "A tax return does not establish net worth or overall financial health." | Caveats |
| "Saving or printing a report creates a copy that you control." | next to Download, Caveats |
| "Tax calculations run in your browser." | dashboard footer, print footer |

### About this tool (Caveats tab; exact wording in `ABOUT` in `TaxVista_Step1.jsx`)

Four subsections sit with the disclosures: **Who it may help**, **Who built it**, **How it is checked** and
**Sample cases**. The figures in "How it is checked" must match the test suite: 5,000 randomly generated
households and 30 hand-written edge cases (`tests/fuzz.js`), 45 scripted checks
(`tests/run_synthetic_tests.js`). The sample-case comparison with IRS tables and rates is described as
partly automated and partly performed separately, because that is what it is: `tests/review.js` checks W-2
Employee and Working Family exactly against the IRS Tax Table and reports whether all seven fall within the
range given by the year's rate schedule; the other five demos were also recomputed once by hand-run script.
`tests/focused.js` reads those counts from the test files and fails if the sentence drifts. Every demo has
an ASSUMPTIONS comment block above it in `DEMO_CASES`; "Sample cases" points to those blocks, so keep them
current when a demo changes.

The analytics sentence states only what was verified: the page loads Vercel's analytics script and
Google Fonts. What the analytics script sends has not been observed in an automated browser (see
`tests/evidence-2026-11-12/README.md`), so the sentence makes no claim about its payload. If analytics
or fonts change, update the sentence.

### Demo cases

Every demo row carries an explicit tax year (2021–2025) tied to that year's IRS amounts; demos must not
move with today's date. The wizard's own year buttons still follow the calendar (five most recent tax
years, rolling over on 1 March).

---

## SECTION 10 — CHANGE LOG

| Version | Date | Change |
|---|---|---|
| v1.0 | March 2026 | Initial master reference |
| v2.0 | March 2026 | **CRITICAL FIX:** `taxRateDelta` corrected to use `effectiveTaxRate` delta (was incorrectly using `taxToIncome` delta while labeled "Effective Tax Rate Change"). Tooltip standards added. PDF consistency rules added. |
| v2.1 | November 2026 | Wording rules added. `afterTaxIncome` label → `Income After Total Tax`; `afterTaxCagr` label → `Growth in Income After Total Tax`; "Gross Income" → "Total Income". Advice, causal and planning wording removed. Demo cases pinned to tax years 2021–2025. |
| v2.2 | November 2026 | **Scores and judgments removed.** The 0–100 score, its labels and colours, the summary badge system, named pattern flags and their severities, and all band-word tags are gone; tags are now a value with its denominator and observations are plain sentences (Section 4). `Below-AGI Deduction Ratio` → `AGI − Taxable Income (% of total income)`. One income-composition definition with separate loss lines and a reconciliation line (Section 1.4). Disclosures added (Section 11); the optional report-name prompt removed. Sections 4 and 5 rewritten to describe the current implementation. |
| v2.2.1 | November 2026 | Footer sentence → "Tax calculations run in your browser." Summary bar shown when no growth rate can be computed, with `Income trend: n/a (reason)` (Section 4.3). Phone layout at widths up to 768px (CSS only; nothing above 768px changed). |
| v2.3 | November 2026 | `After-Tax Margin` → `Income After Total Tax ÷ Total Income`; "personal P&L structure" → "income and tax structure"; "Financial Intelligence Report" → "Financial Story Report"; Insights sub-heading → "observations from the figures you entered". "About this tool" gains Who it may help / Who built it / How it is checked / Sample cases; ASSUMPTIONS comment blocks added above the five demos that had none (no figure changed). Desktop only: Edit Data button anchored to the dashboard instead of the window, wider gap between the two bars of a year in "Tax Rate by Year". |
| v2.3.1 | November 2026 | "How it is checked" reworded: the three test counts (5,000 generated households, 30 hand-written edge cases, 45 scripted checks) are stated separately from the sample-case comparison with IRS tables and rates, which is described as partly automated and partly performed separately. |

---

*TaxVista Master Reference v2.3.1 — November 2026*
*Single source of truth for all TaxVista metric definitions, labels, and formulas*
