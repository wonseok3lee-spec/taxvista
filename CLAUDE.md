# TaxVista (TaxToBook) Master Reference
**Version 3.4 — 7 December 2026**

> Read this file before changing TaxToBook code. It is the reference for formulas, labels, data
> handling and wording. The product restates figures a user copies from a filed Form 1040 or 1040-NR
> and ratios of those figures. It gives **no score, no rating, no advice and no explanation of causes**,
> it does not prepare a return, determine residency or calculate a liability.
>
> Supporting documents: `docs/sources.md` (IRS sources, form-line maps, sample conventions) and
> `docs/implementation-review-2026-11-27.md` (what changed in v3.0 and how it was verified).

---

## 1. Architecture (one computed model)

| Module | Responsibility |
|---|---|
| `src/data/returnLineMap.js` | Verified line map for each supported year/form (2021–2025, 1040 and 1040-NR). Generated from `tests/fixtures/form-line-map.json`. No year is enabled from the calendar. |
| `src/data/fields.js` | Field labels, help text, groups and sign rules. Line numbers always come from the line map. |
| `src/utils/parseMoney.js` | Strict full-string amount parser and on-blur formatting. Never `parseFloat`. |
| `src/utils/validateReturn.js` | Entries → normalized records; hard errors (block analysis) and warnings (persist on screen and in print). |
| `src/utils/calculateMetrics.js` | Pure per-year metrics and income composition. |
| `src/utils/deriveReport.js` | The single view model: selected scope, comparisons, trend, cards, chart rows, snapshot. |
| `src/utils/format.js` | All money / percent / point formatting. |
| `src/utils/chartLabels.js` | Pure layout of the income chart's final-value labels: gutter width from the formatted amounts, collision-free vertical placement (≥ 6px between label boxes). |
| `src/utils/chartAxis.js` | Pure money axis of the income chart: range ≥ max(10% of the largest amount, $1,000), never below $0 for nonnegative data, 1/2/5 steps, labels exact and distinct. |
| `src/content/reportCopy.js`, `glossary.js`, `pages.js` | Fixed wording, glossary definitions, page list. |
| `src/data/demoCases.js` | The 35 fictional sample records with visible assumptions. Generated from `tests/fixtures/demo-corrections.json`. |
| `src/components/*` | Entry flow, dashboard shell, pages, charts, print report. No component computes its own version of a figure. |
| `src/styles/taxToBook.css` | The only active stylesheet (imported by `src/main.jsx`). `src/App.css` and `src/index.css` are not imported. |

Order of work in `deriveReport` — never changed by display order:
1. copy and sort records ascending by year;
2. take the selected years from that list (at least one year always stays selected);
3. compute trend endpoints and year-to-year comparisons from the ascending selected list;
4. build newest-first display lists from a **copy**. Never `reverse()` a shared array in place.

Scopes: Overview, Trends, Insights and the default print scope use the **selected years**. Year Snapshot
uses `snapshotYear` among **all entered years** and compares it with the nearest earlier entered year.
Glossary examples follow `snapshotYear`. Print has its own explicit scope (selected or all entered
years) and uses its newest included year for examples. Hovering a chart changes nothing.

---

## 2. Data contract and formulas

One record = one entered return year: `{ year, formType: "1040" | "1040-NR", values }`. Every value is a
finite number or `null` (not entered). **Blank is never zero.** Figures are kept in memory only — never in
storage, URLs, logs, analytics or a server. Only the theme preference is stored.

Required: `totalIncome` (line 9), `agi` (11 / 11a), `taxableIncome` (15), `totalTax` (24).
Optional line-9 components: `wagesTotal` (1 in 2021 resident; 1a NR 2021; 1z otherwise),
`taxableScholarships` (NR 2021 line 1b), `interest` (2b), `dividends` (3b), `iraTaxable` (4b),
`pensionTaxable` (5b), `socialSecurityTaxable` (6b, Form 1040 only), `capitalGains` (7 / 7a), `otherIncome` (8).
Optional deductions: `adjustments`, `reportedDeduction` (standard-or-itemized line; never classified),
`charitableDeduction2021` (12b), `qbiDeduction`, `additionalDeductions` (2025 Schedule 1-A: 13b / NR 13c),
`totalDeductions` (14). NR context: `treatyExempt`, `necTax` — **never added to line 9, NEC tax never added
to line 24 again.**

Let I = line 9, A = AGI, Y = line 15, T = line 24.

| Code | Formula | Domain | Label |
|---|---|---|---|
| `incomeAfterTotalTax` | I − T | always; may be negative | Income after total tax |
| `taxToIncome` | T ÷ I | I > 0, T ≥ 0 | Total tax / total income (primary ratio) |
| `taxToTaxable` | T ÷ Y | Y > 0, T ≥ 0 | Total tax / taxable income |
| `incomeAfterTotalTaxRatio` | (I − T) ÷ I | I > 0 | Income after total tax / total income |
| `agiMinusTaxable` | A − Y | always | AGI − taxable income |
| `agiMinusTaxableRatio` | (A − Y) ÷ I | I > 0 | AGI − taxable income, % of total income |
| `taxableToAgi` | Y ÷ A | A > 0, Y ≥ 0 | Taxable income / AGI (detail only) |
| dollar change | last − first | both finite | — |
| percentage change | (last − first) ÷ first | first > 0 | — |
| `incomeCagr`, `afterTaxCagr` | (last ÷ first)^(1 ÷ elapsedYears) − 1 | first > 0, last > 0, elapsedYears = lastYear − firstYear > 0 | Annualized change |
| `taxToIncomeDeltaPoints` | (lastRatio − firstRatio) × 100 | both defined | Change in tax / total income (percentage points) |

Outside its domain a ratio is `null`, shown as "—" with a short reason ("Taxable income is $0.").
Never clamp a ratio to 0–100%. Never print NaN, Infinity or undefined.

Corrections to earlier versions of this file:
- "Effective tax rate" (T ÷ Y) is no longer a label. T includes other taxes, so the ratio is shown as
  "Total tax / taxable income"; the search alias "effective tax rate" finds it in the Glossary.
- Annualized change uses **elapsed calendar years**, not the number of records (v2 used n − 1 records,
  so 2021 → 2025 with nothing between was annualized over one year).
- T ÷ Y ≥ T ÷ I holds only when T ≥ 0 and 0 < Y ≤ I. It is not an unconditional rule.
- "Tax / income + income after total tax / income = 100%" holds only for the same denominator (I > 0).
- There is no $10,000 suppression of growth rates. When the first amount is under $10,000 the note
  "Percentage growth is sensitive to a small starting amount." is shown (display context, not math).
- The income-trend labels ("Rapidly rising income" …), capital-gain and peak sentences are removed.

### Income composition

From entered components only: `positiveTotal = Σ max(v, 0)`, `lossTotal = Σ |v|` for v < 0,
`componentSum = positiveTotal − lossTotal`, `difference = I − componentSum`. A share is
`v ÷ positiveTotal` for an entered v ≥ 0 when positiveTotal > 0. A loss has no share ("Not included"),
a missing component has no share ("Not entered"). No details: "Income details were not entered."
Details but nothing positive: "No positive income sources to chart." Shares may be compared across
years only when every component was entered and reconciles with line 9 (`comparable`); Insights
therefore compare core totals only. A share below 1 never prints as 100% ("≈100.0%", "<0.1%").

### Validation

Hard errors (Analyze disabled, explanation beside it): missing or malformed required amount; malformed
optional amount; negative taxable income, total tax, adjustments, deductions, NEC tax, treaty-exempt
income, taxable distributions/benefits, interest, dividends, wages or scholarships; unsupported
year/form; duplicate year. Signed (losses allowed): total income, AGI, capital gain/loss, other income.

Warnings (analysis allowed; shown on the dashboard, in Insights/Snapshot and in print; amounts unchanged):
entered adjustments that do not reconcile (I − adj vs A, ±$1); AGI above I when adjustments are blank;
Y > max(A, 0) + $1; entered line 14 that does not give Y = max(0, A − line 14); entered deduction pieces
that do not sum to line 14; income details that do not add up to line 9 (information only); a capital
loss beyond −$3,000 ("Check that this is the amount on your return's capital gain/loss line, after any
applicable loss limit."). The old rule "Schedule D line 16 = Form 1040 line 7" is withdrawn: an allowed
net loss on line 7 can differ from Schedule D.

---

## 3. Pages and labels

Navigation order: **Overview, Horizontal Analysis (Trends), Vertical Analysis (Year Snapshot), Insights,
Glossary, About this report**. Overview is the default page; initial selection is all entered years; initial
snapshot is the newest year. The user's accounting names are primary; the plain-English descriptor is
secondary (`src/content/pages.js`): a second 13px line in the sidebar button, "Name (Descriptor)" in the
phone menu and cross-links, and the first part of the page subtitle ("Trends · Comparing 2021–2025 · 5
selected years", "Year Snapshot · 2025 · Form 1040 · Compared with 2024"). Route IDs stay `trends` and
`snapshot`. "Horizontal/vertical" are analysis terms, not chart orientation.

- Overview: four cards for the newest selected year (Total income, Total tax, Income after total tax,
  Tax / total income) with the comparison year; "Income over time" chart; "By year" table newest first,
  exact dollars; "View insights".
- "Income over time" (one shared `IncomeChart` for Overview, Horizontal Analysis and print): the newest
  selected year's two values are labelled in a gutter to the right of the plot, sized from the formatted
  amounts plus padding, so labels never touch lines, markers, gridlines or chart edges. Close or identical
  values keep both labels ≥ 6px apart (`placeEndLabels`); a displaced label gets a 1px connector to its
  point. Data positions and the axis scale are never moved. On screen, when the gutter would leave the
  plot under 320px, the labels become two rows below the plot ("Total income (solid line) · 2025 ·
  $85,120"). Print always uses the gutter. One selected year always uses the rows (no gutter, no connector;
  print draws no chart for one year). The Y axis comes from `moneyAxis()`: every tick label distinct and
  exact ("$1.05M", never a rounded repeat such as "$30K ×5"). No sample-specific coordinates.
- Trends: Annualized income change, Annualized change in income after total tax, Change in tax / total
  income (points); income line chart on a numeric year axis (solid green total income, dashed blue income
  after total tax, straight segments, gap note); tax ratios bar chart from zero (a true 0% draws a 2px
  baseline bar labelled "0%", a positive ratio under 0.05% is labelled "<0.1%", an unavailable ratio
  draws no bar and is named in the note; `barPctLabel()`); 100% stacked
  income-source bars, each with only its year and "$X positive sources"; caption "Shares use positive
  income sources entered." (+ " Losses are shown separately below." when a selected year has a loss);
  "How losses affect total income" (Year · Positive sources · Losses (−lossTotal) · Total income = entered
  line 9; only years with negative components, ascending; a table ≥640px, stacked cards below);
  "View source details" table with every source's name, signed amount and exact share; "Percentages are
  rounded and may not total 100%." Missing-component and mismatch notes stay visible next to their year.
  Data comes from `compositionSummary()` in `src/utils/compositionText.js` (structured metrics, never
  parsed sentences).
- Year Snapshot: year select in the header; four cards; "Income sources entered" bar list (entered zero,
  losses and "Not entered" shown) with the shares caption once and a one-year loss summary; "Return figures"
  with line numbers (values 20px at ≥768px, 18px below, bold tabular right-aligned; labels 16px;
  references/notes 14px; scoped to `.tt-return-figures`; AGI − taxable income is "May differ from
  deductions claimed"); the two panels keep their natural heights (`.tt-snapshot-cols`);
  "Explain these calculations".
- "Rates are rounded; changes use unrounded values." appears once on Overview, Horizontal Analysis,
  Vertical Analysis, Insights and in print. Changes are never computed from rounded strings.
- Every button, link, form control and disclosure control is at least 44×44px (checkbox/radio: its
  clickable label). Do not put text-link buttons inline inside a sentence; give them their own line.
- Insights: multi-year summary; year cards **newest first**, newest expanded, others collapsed; at most
  two comparison sentences plus a form-basis note; "How this was calculated"; "Expand all / Collapse older years".
- Glossary: labelled search, category links, "Examples for [year]" bound to the snapshot year.
- About this report: what the figures show / leave out; disclosures for sample assumptions, how it is
  checked, privacy, who it may help, who built it (author text unchanged).
- Toolbar: Edit data (opens populated Step 3), Print / Save PDF (scope dialog with "For a clean PDF, choose
  Save as PDF in your browser's print dialog and turn off Headers and footers."), Dark theme toggle.
  Below 1024px: Page select and "Years · N selected" disclosure; the header is not sticky.

Brand and polish:
- Palette: light brand green #246B45; dark mint #8BD4A8, page #101815, cards/header #17221D, selected/hover
  #213029, borders #3A5143. Chart blue and amber stay distinct from the brand greens.
- Wordmark: serif "TAX to BOOK", forest green (light) / mint (dark). In dark mode only, one static mint halo
  sits behind it (`.tt-wordmark::before`: wordmark width + 24px, 40px tall, rgba(139, 212, 168, 0.15),
  blur 16px, pointer-events none, z-index −1 inside an isolated wordmark); never in print.
- Favicon `public/favicon.svg`: black rounded square, Georgia "TB" in #8BD4A8; the link in `index.html`
  carries a version query (`?v=…`) — change it whenever the icon changes.
- Browser-tab title: "TaxToBook | Financial Story Report" (print temporarily uses the PDF file name).
- Hover on secondary buttons and navigation uses --surface-2 (#EEF4F0 / #213029) with a 130ms colour
  transition; no movement or scaling; reduced motion removes transitions.
- Visible copy uses no punctuation em dashes (colons, commas, middle dots or parentheses instead). The "—"
  that marks an unavailable value next to its reason is not punctuation and stays. Minus signs, year ranges
  (2021–2025) and form names are unchanged.

Comparison wording (exact templates in `src/utils/deriveReport.js`):
- `Total income increased/decreased {$} ({%}) from {year}.` — no percentage from a zero/negative start.
- `Total tax was {x.xx}% of total income, compared with {y.yy}% in {year}; the change was {±p.pp} percentage points.`
- Caption `Compared with {year}`; across a gap `Compared with {year} · {n}-year interval`.
  Earliest card: `No earlier selected year to compare.` One year: `Select another year to compare changes.`
- **Never** "prior year" or "YoY".

Number policy: main values in full dollars; KPI ratios and amount changes one decimal; rates in
comparison sentences two decimals; point changes two decimals; calculation details four decimals.
All changes are computed from unrounded values. Chart axes may abbreviate ($65K); nothing else does.

---

## 4. Print / Save PDF

Dialog "Print or save your report": Selected years (default) or All entered years; browser-neutral help;
"Open print dialog". One report model for the chosen scope: summary, chronological chart and table,
newest-first yearly analyses with every detail expanded, definitions (newest included year), warnings,
limitations and sample assumptions. 12 mm margins, no forced paper size (Letter and A4 both work),
white background in both themes, repeated table headers, year blocks kept together. The document is
titled `TaxToBook_Financial_Story_<years>` (e.g. `2021-2025`, `2021_2023-2025`) during printing and
restored afterwards. Saving is done by the browser; nothing is downloaded automatically.

Print details: per-year calculation lines show ratios to two decimals (screen details keep four); a
year with losses prints one "Losses:" line (positive sources · signed losses with each source · total
income line 9) plus any missing-data or mismatch note. Section headings travel with their first block
(Year by year, Definitions); Limitations and the sample-assumptions block are each kept on one page.
Browser-native Save as PDF (Chromium "Skia/PDF") gives selectable, searchable text; a PDF printed through
"Microsoft Print To PDF" was observed to contain outlined lettering only (no text). Recommend Save as PDF
with Headers and footers off. `tests/browser-check.mjs` extracts and searches the PDF text.

---

## 5. Samples

Seven fictional cases × 2021–2025 (35 records), pinned to their tax years, from the 2026-11-27 fixture.
Their figures follow the assumptions shown in the app ("Sample assumptions") and in `docs/sources.md`.
`tests/review.js` recomputes every line 24 independently. **The app never applies sample tax logic to a
user's figures.** Do not describe sample changes as errors in real returns, and do not claim that all
samples omit the QBI deduction (the freelancer sample takes it).

---

## 6. Wording rules

Enforced by `tests/wording.js` (used by `tests/focused.js`, `tests/fuzz.js`, `tests/review.js`).

1. Line 9 − line 24 is "income after total tax" / "total income minus total tax". Never take-home, kept or
   retained; the only permitted phrase is "not take-home pay". Line 24 can include non-income taxes.
2. Line 9 is "Total income" (NR: "Total effectively connected income"), never "gross income".
3. No advice, planning, optimization or strategy. Glossary definitions may name account types (IRA, HSA)
   without year-specific limits.
4. State what changed, never why. No bracket, career or liquidity explanations.
5. No score, rating, badge, band word or income-phase label.
6. AGI − taxable income is a difference between two lines, not "deductions claimed".
7. The standard deduction is never presented as an identified itemized deduction.
8. No residency, visa or treaty conclusion. The form is whatever the user filed.
9. Numbers only: no name, SSN or document upload. Do not add one.
10. No test-count marketing. The validation statement in `REPORT_COPY.validationStatement` is the claim.

Disclosures (exact text in `src/content/reportCopy.js`): browser-only calculation; Vercel page-view
analytics and Google Fonts; educational tool, not a return; accuracy depends on entries; copies are the
user's; payments note; scope note; NR and mixed-form notes; investments caveat.

---

## 7. Verification checklist

Run after any change (from PowerShell on Windows for the two render-based suites — from Git Bash the
drive-letter case differs and React loads twice):

```
node tests/regression.js          # supplied regression fixtures, form map, 35 samples, IRS rows
node tests/run_synthetic_tests.js # 8 scenarios, plus gap variants
node tests/review.js              # independent recomputation of every sample line 24
node tests/fuzz.js                # 5,000 seeded households + edge cases through the production pipeline
node tests/focused.js             # the real app rendered in jsdom
npm run lint
npm run build
```
`npm test` runs the five suites. Real-browser layout, contrast, keyboard and PDF checks:
`npm run build && npx vite preview --port 4173`, then
`PW_DIR=<folder with node_modules/playwright> node tests/browser-check.mjs http://localhost:4173/ <outDir>`.
Real 200% zoom uses installed Chrome (profile default zoom, not `deviceScaleFactor`); set `PDFJS_DIR` to a
`pdfjs-dist/build` folder to render and check every PDF page.
`node tests/render-demos.js <dir>` writes every sample's visible text for `diff -r`.

When the line map or a sample changes, update the fixture first, regenerate the module, and keep both in step.

---

## 8. Change log

| Version | Date | Change |
|---|---|---|
| v1.0 | March 2026 | Initial master reference |
| v2.0 | March 2026 | `taxRateDelta` used the effective-rate delta; tooltip and PDF consistency rules. |
| v2.1 | November 2026 | Wording rules; "Income After Total Tax"; demos pinned to 2021–2025. |
| v2.2 | November 2026 | Scores, badges, flags and band words removed; loss-aware composition; disclosures. |
| v2.2.1–v2.3.1 | November 2026 | Footer, mobile layout, renamed labels, About section, "How it is checked" wording. |
| v3.0 | 27 November 2026 | Handoff of 2026-11-27 implemented. Elapsed-year CAGR; one selected-year view model for all trend output and print; Insights newest first; strict parser and validation with persistent warnings; positive-denominator guards; neutral deduction label; full line-9 components (IRA, pensions, taxable Social Security, scholarships) from a verified year/form map; NR treaty/NEC context carried through; 35 corrected fictional samples with visible assumptions; redesigned responsive UI (Overview, Trends, Year Snapshot, Insights, Glossary, About this report); print scope dialog; lazy-loaded report chunk; tests rebuilt on production modules. "Effective Tax Rate" label, income-trend labels and test-count claims removed. |
| v3.1 | 27 November 2026 | Presentation polish: Horizontal Analysis (Trends) and Vertical Analysis (Year Snapshot) as primary names with plain-English descriptors; compact "How losses affect total income" summary and "View source details" in place of repeated per-year loss prose; natural-height Snapshot panels; "May differ from deductions claimed"; rounding note; print: two-decimal calculation details, headings kept with their first block, Limitations kept together, clean-PDF help; PDF text extraction checked. No calculation or sample value changed. |
| v3.2 | 27 November 2026 | Design polish: mint TB favicon (versioned URL), dark-mode mint halo behind the wordmark, 130ms hover colour transitions, title "TaxToBook \| Financial Story Report", visible em-dash punctuation replaced, AGI − taxable income explanation aligned with the glossary. No figures or calculations changed. |
| v3.3 | 27 November 2026 | Income chart end labels: shared right-hand gutter with collision-free placement and connectors; two compact rows below the plot on narrow screens; regression, jsdom and browser collision checks. No figures or calculations changed. |
| **v3.4** | **7 December 2026** | Fixes for the five-case audit of 2026-12-07 (F-1 to F-3): one selected year shows its latest values in rows below the income chart (no long connectors); income-chart Y axis from `moneyAxis()` with distinct, exact labels (axis steps on samples change, e.g. $50K/$65K instead of $54K/$66K); tax-ratio bars show true 0% ("0%" on a 2px baseline bar) and tiny ratios ("<0.1%"); printed one-year summary says "Select another year to compare changes.". Regression, jsdom and browser checks for each defect. No figures or calculations changed. |
