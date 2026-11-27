# Implementation review — 27 November 2026

Implementation of the TaxToBook handoff of 27 November 2026 (reviewed snapshot `3f67020`). The local
checkout was byte-identical to that snapshot before work began (SHA-256 of `package.json`, `CLAUDE.md`,
`src/TaxVista_Step1.jsx`, `src/utils/calculateMetrics.js`, `tests/app-mirror.js`, `tests/reference-tax.js`
matched `review-baseline.json`). Nothing was committed, pushed or deployed.

## Baseline before changes

| Command | Result |
| --- | --- |
| `node tests/fuzz.js` | exit 0 |
| `node tests/review.js` | exit 0 (exact checks for W-2 and family samples only) |
| `node tests/run_synthetic_tests.js` | 45 passed |
| `node tests/focused.js` | 307 passed |
| `npm run build` | exit 0, one ~720 kB chunk with the >500 kB warning |
| `npm run lint` | exit 1, 16 errors in three test files |

These match the handoff's observations.

## What changed

### Calculations and data (audit M01–M05, T01–T05, D01–D05)
- **M01** Annualized change uses elapsed calendar years: $50,000 (2021) → $100,000 (2025) is 18.9%/year
  over 4 years, not 100%. Same rule for income after total tax, labels, glossary, screen and print.
- **M02** One view model (`src/utils/deriveReport.js`) serves Overview, Trends, Insights and print;
  deselected years disappear from every narrative, card, chart, table and the default report.
- **M03** Negative taxable income and negative total tax are hard errors; every ratio requires a
  positive denominator in the pure functions as well.
- **M04** Comparisons name the actual earlier year and interval ("Compared with 2021 · 4-year interval");
  "prior year" / "YoY" are never used.
- **M05** Exact-dollar summaries; changes computed from unrounded values; rates in sentences to two
  decimals; calculation details to four.
- **T01–T03** The 35 corrected fictional records replace the samples (`src/data/demoCases.js`, generated
  from `tests/fixtures/demo-corrections.json`), with visible assumptions on screen and in print.
- **T04** The standard-or-itemized line is the neutral "Deduction reported on return".
- **T05** Supported years are an explicit registry (2021–2025); the calendar enables nothing.
- **D01** Full line-9 components: wages/earned income (1, 1a or 1z), NR 2021 scholarships 1b, IRA 4b,
  pensions 5b, taxable Social Security 6b, with year/form line numbers from the verified map.
- **D02** NR treaty-exempt income and NEC tax are carried through entry, analysis, Snapshot and print, never
  added to line 9 or line 24.
- **D03** Strict parser (`src/utils/parseMoney.js`): commas, `$`, parentheses, Unicode minus, up to two
  decimals; rejects trailing text, bad grouping, scientific notation, Infinity/NaN, unsafe magnitudes.
  Malformed text is kept as typed and blocks analysis.
- **D04** Blank adjustments are not zero; warnings name the year and fields and persist on the dashboard,
  in Insights/Snapshot and in print.
- **D05** Missing components show "Not entered" and have no share; losses are listed separately;
  composition is not compared across years unless complete and reconciled.

### Presentation and interaction (U01–U06, P2)
- New pages and labels: Overview, Trends, Year Snapshot, Insights, Glossary, About this report.
- Insights newest first (2025 → 2021), newest expanded, others collapsed, "Expand all / Collapse older
  years"; print expands everything.
- Sidebar ≥1024px with real year checkboxes ("All years", "Clear to latest", at least one stays selected);
  below 1024px a Page select and "Years · N selected" disclosure.
- Glossary examples follow the Snapshot year (U02); labelled search with the alias "effective tax rate".
- Native buttons, checkboxes, radios and labelled inputs; skip link; focus moved to the page title on
  navigation; click/keyboard disclosures with `aria-expanded`; accessible print dialog with focus trap,
  Escape and focus return (U03).
- "Edit data" opens populated Step 3 after a sample or a manual analysis; browser back/forward move
  between in-memory views; URLs carry view names only (U04).
- Tokens, typography and layouts from the design specification; distinct line styles; 100% stacked
  source bars; "View data" tables for every chart (U05).
- "Print / Save PDF" with a scope dialog and browser-neutral guidance; `TaxToBook_Financial_Story_<years>`
  title while printing, restored afterwards (U06).
- Styles moved from an embedded template string to `src/styles/taxToBook.css`.

### Quality (Q01)
- Lint: Node globals scoped to `tests/**` and config files; no rule disabled globally. 0 errors.
- Bundle: the report pages and Recharts load on demand (`React.lazy`). Entry chunk 265.3 kB
  (gzip 78.8 kB), report chunk 422.1 kB (gzip 120.8 kB). The >500 kB warning no longer appears.
- `tests/app-mirror.js` (a copy of production logic, including the wrong CAGR) is removed; every suite
  imports production modules and uses independent expected values.

## Verification performed (final run)

| Command | Result |
| --- | --- |
| `node tests/regression.js` | 281 passed, 0 failed — all 21 parser cases, all 20 calculation scenarios, 10 form maps, 35 sample records (fields and reconciliation), 42 supplied IRS Tax Table rows |
| `node tests/run_synthetic_tests.js` | 399 passed, 0 failed — 8 scenarios plus gap variants |
| `node tests/review.js` | 232 passed, 0 failed — line 24 of all 35 samples recomputed independently and matched exactly |
| `node tests/fuzz.js` | all assertions passed — 5,000 seeded households + 30 edge cases (also seed 7, 2,000 households) |
| `node tests/focused.js` (PowerShell) | 116 passed, 0 failed — real app in jsdom, including a 2030 clock |
| `npm run lint` | exit 0 |
| `npm run build` | exit 0, no chunk-size warning |
| `tests/browser-check.mjs` against `vite preview` | all checks passed (details below) |

### Real-browser checks (Playwright, headless Chromium)
- 1440, 1024, 768, 390 and 320 px in light and dark themes, every page: no page-level horizontal
  overflow; sidebar only at ≥1024 px. *Corrected in the follow-up below:* the target check at this stage
  only failed targets under 44 px in both dimensions, and it missed three undersized targets.
- 640 px at device scale 2 with reduced motion: no overflow. *This was not a browser-zoom check; real
  200% zoom is recorded in the follow-up below.*
- Text contrast measured on about 50–140 rendered text elements per page at 1440 and 390 px: minimum
  5.52:1 in light, 7.36:1 in dark; none below 4.5:1.
- Keyboard: first Tab stop is the skip link, which moves focus to the page title; the print dialog keeps
  focus inside, closes on Escape and returns focus to the Print button; a focused field is not hidden
  under the sticky toolbar.
- Print: PDFs generated in Letter and A4 for light and dark themes (4 pages each). Only the light Letter
  PDF was inspected page by page at this stage. *Corrected in the follow-up below:* the dark-theme PDFs
  printed dark page margins when background graphics were on, and two page breaks were poor.
- Network: requests went only to the local server and Google Fonts; no request, storage entry or URL
  contained an entered figure. The only console error is the 404 for `/_vercel/insights/script.js`, which
  exists only on the deployed site.
- Screens inspected visually: landing, all three entry steps (with errors), every dashboard page for the
  W-2, NR → resident and rental samples, mobile and dark variants, and the print rendering.

## Follow-up — readability and verification (27 November 2026, second batch)

### Changes
- **Year Snapshot → Return figures** has its own classes (`tt-return-figures`, `tt-rf-*` in
  `src/components/Pages.jsx` and `src/styles/taxToBook.css`). Values: 20 px at ≥768 px, 18 px below,
  weight 700, tabular numerals, right aligned, main text color. Labels 16 px; form references and notes
  14 px. Rows wrap: a long label or value moves the value under its label instead of squeezing it; only an
  amount wider than the whole card may break. Calculation details and print typography are unchanged.
- **Target-size check corrected** (`tests/browser-check.mjs`): buttons, links, form controls and
  disclosure controls now fail when either dimension is under 44 px; a checkbox or radio is measured by
  its clickable label. The landing page, sample chooser and all three entry steps are measured too. The
  corrected check found three undersized targets, all fixed: the inline "Sample assumptions" link in the
  sample banner (153×23) and the inline "Definition" link on Overview (66×21) now sit on their own line
  as 44 px targets (the latter reads "Definition of income after total tax"); the year buttons in the
  By-year table went from 36 to 44 px high. **No intentional exceptions remain.**
- **Print fixes found by inspecting every PDF page:** the dark theme's `color-scheme: dark` painted the
  page margins dark in PDFs printed with background graphics (print now forces a light color scheme);
  the last bullet of the sample assumptions was orphaned on its own A4 page, and the note under the
  figures table was separated from the table in the dark Letter PDF (both blocks are now kept on one page).
- `browser-check.mjs` also checks the Return figures panel, real browser zoom and white PDF margins, and
  renders every PDF page when `PDFJS_DIR` is set.

### Results (final run)
| Check | Result |
| --- | --- |
| `regression.js` / `run_synthetic_tests.js` / `review.js` | 281 / 399 / 232 passed, 0 failed |
| `fuzz.js` | all assertions passed (5,000 households + 30 edge cases) |
| `focused.js` (PowerShell) | 116 passed, 0 failed |
| `npm run lint` / `npm run build` | exit 0 / exit 0, no chunk-size warning |
| `browser-check.mjs` | all checks passed: 100 layout runs (1440, 1024, 768, 390, 320 px × light/dark × landing, sample chooser, entry steps and six pages); 0 undersized targets; 0 overflow; contrast unchanged (no text below its minimum) |
| Return figures panel | 32 runs: 1440, 768, 390, 320 px × light/dark × a sample (2025 Form 1040, 2023 Form 1040-NR) and a synthetic long case (2025: $9,876,543,210.55 amounts, blank optional fields, taxable income $0 so the ratio shows "—" with "Taxable income is $0."; 2024 Form 1040-NR: −$12,345,678.90 with treaty and NEC amounts). Every value 20 px (1440, 768) or 18 px (390, 320), weight 700, tabular, right aligned, never clipped, wrapped or overlapping its label; labels 16 px, references and notes 14 px |
| Real 200% zoom | Installed Chrome (new headless) with the profile's default page zoom set to 200% — the browser's own zoom, not `deviceScaleFactor`. 1280×900 window → devicePixelRatio 2, 629 CSS px. Landing and all six pages for the W-2 sample and the long case: 0 overflow, 0 undersized targets, mobile navigation shown, panel values 18 px |
| PDFs | Letter and A4 × light (W-2 sample) and dark (NR → resident sample): 4 pages each; all 16 pages rendered with pdf.js and inspected visually; white margins on every page; no clipping or missing content; year blocks, the figures table with its note, and the sample assumptions each kept on one page |

Screenshots of Year Snapshot and Insights (desktop, phone, dark, 200% zoom, long-amount panels) are in
`docs/screenshots/2026-11-27/`. Playwright's own full-page capture crops pages under browser zoom, so the
zoom screenshots use a DevTools-protocol capture.

### Still not performed
- No screen-reader session; no Safari or Firefox; the deployed site was not exercised.
- Real zoom was checked in Chrome only, at one window size (1280×900).
- Observation, not changed in this batch: a 1040-NR entry with NEC tax larger than total tax is
  accepted without a warning, although NEC tax is part of line 24.

## Presentation and report polish (27 November 2026, third batch)

Scope from the chart-polish handoff: terminology, income-source and loss presentation, Snapshot panel
heights, one helper text, a rounding note, print page flow and PDF export verification. No calculation,
sample amount, route, chart order or Insights order changed.

### Changes
- **Names:** `trends` is **Horizontal Analysis** with the descriptor **Trends**; `snapshot` is **Vertical
  Analysis** with **Year Snapshot**. Sidebar buttons show both lines (secondary 13px, accessible name "Horizontal
  Analysis Trends"); the phone menu reads "Horizontal Analysis (Trends)"; page subtitles start with the
  descriptor; cross-links and helper text use the new names. `tests/wording.js` no longer lists these names
  as removed terms.
- **Income sources (Horizontal Analysis):** one caption ("Shares use positive income sources entered." plus
  "Losses are shown separately below." when needed); each bar shows only its year and "$X positive sources";
  the per-year percentage and loss sentences are gone; **How losses affect total income** lists the years with
  negative components (rental sample: 2022 $98,600 / −$8,000 / $90,600; 2023 $101,700 / −$15,000 / $86,700;
  2024 $104,800 / −$6,000 / $98,800) as a table ≥640px and cards below; **View source details** keeps every
  source's name, signed amount and exact share; "Percentages are rounded and may not total 100%." The data
  comes from `compositionSummary()` (structured metrics). Missing-component and mismatch notes stay visible
  next to their year, and total income is always the entered line 9.
- **Vertical Analysis:** the same caption once, a one-year loss summary instead of the loss/equality prose, the
  two panels at natural height (`.tt-snapshot-cols`), and "May differ from deductions claimed".
- **Rounding note** "Rates are rounded; changes use unrounded values." on Overview, Horizontal Analysis,
  Vertical Analysis, Insights and once in print.
- **Print:** calculation details at two decimals; a "Losses:" line per loss year instead of repeated prose;
  the "Year by year" and "Definitions" headings travel with their first block (a stranded "Year by year"
  heading at the bottom of page 1 was found on A4 and fixed); Limitations and sample assumptions each kept on
  one page, the sample block with its own heading; one less duplicated growth clause. Print dialog adds "For a
  clean PDF, choose Save as PDF in your browser's print dialog and turn off Headers and footers."
- **Phone menu:** below 640px the page menu gets its own full-width row (the longer names were cut off at
  390px); at 320px its horizontal padding is a few pixels smaller.

### PDF export finding
- The supplied `Tech-Employee-current-report.pdf` (producer "Microsoft: Print To PDF", 4 pages) has **0
  extractable characters** on every page (pdf.js text extraction): its lettering is outlined.
- Chromium's own print-to-PDF of the same sample (producer "Skia/PDF m153", the engine behind Chrome's Save
  as PDF destination; Letter, backgrounds on, no browser headers/footers) has **1,462–2,448 characters per
  page** and every searched phrase is found. The app's export path is therefore kept; the recommended path is
  Save as PDF with Headers and footers off. The Microsoft printer was not driven in this check, so the outlined
  text is recorded as an observation of that file, not a proven cause.

### Checks (local build, before deployment)
| Check | Result |
| --- | --- |
| `regression.js` | 289 passed (adds structured composition-summary cases: rental rows, mixed losses, mismatch, missing, negative-only, no details) |
| `focused.js` (PowerShell) | 146 passed (adds names, captions, exact loss rows, deselecting 2023, independence of Vertical Analysis, mixed losses, mismatch on screen and print, negative-only, two-decimal print, rounding note, dialog help) |
| `browser-check.mjs` | all passed: 100 layout runs, 56 panel/loss runs, real 200% zoom (13 pages), 5 PDFs (rental Letter/A4 × light/dark, Tech Employee Letter) — 4 pages each, white margins, ≥1,599 extractable characters per page, required phrases found; loss table at ≥640px and cards below, 16px values, no clipping; Snapshot panels not stretched; phone page menu text fits at 390 and 320px |
| PDF pages | all 20 pages rendered and inspected: no clipping, aligned tables, no stranded headings, legible text, white pages in both themes |

### Release and live verification
Commit `317513409b57fbedde6bc41a692c2b6480c082c3` on `main` (tag `taxtobook-2026-11-27b`), pushed to
`origin`; Vercel served the new build (`assets/index-DrS-sxDG.js`, `assets/index-q23tN5nq.css`) about 30 s
later. Live check in fresh headless Chromium sessions — 65 of 65 checks passed, no console or HTTP errors:

- `https://taxtobook.com/` redirects to `https://www.taxtobook.com/`; both fresh sessions load the deployed
  build and the landing page.
- On both domains: navigation Overview · Horizontal Analysis (Trends) · Vertical Analysis (Year Snapshot) ·
  Insights · Glossary · About this report, accessible names with both labels; Horizontal Analysis subtitle
  "Trends · Comparing 2021–2025 · 5 selected years"; caption with the losses clause; the three exact loss
  rows; "$X positive sources" bar labels; "View source details" with each source's signed amount; rounding
  notes; deselecting 2023 removes its row; Vertical Analysis subtitle and one-year loss summary for 2023;
  "May differ from deductions claimed"; Return figures 20px/700; panels at natural height (645 / 894 px);
  Insights 2025 → 2021 with the newest expanded; print dialog with the clean-PDF help and the browser print
  dialog opening; all seven samples open; W-2 sample without a loss table.
- 390px dark: full-width phone menu with both names, loss summary as cards, values 18px, no overflow.
- PDFs saved from the live site (Chromium print-to-PDF): rental Letter and A4, Tech Employee Letter — 4 pages
  each, 1,599–2,807 extractable characters per page, all searched phrases (including the rental "Losses:"
  line and the Tech Employee NIIT note) found; the rental Letter pages were rendered and inspected.

Screenshots: `docs/screenshots/2026-11-27-polish/`. Not checked: Safari, Firefox, a screen reader, and
the operating-system print dialog itself (the PDFs were produced by Chromium's print-to-PDF engine).

## Design polish (27 November 2026, fourth batch)

### Changes
- Favicon: same black square and Georgia "TB"; letters changed from lime #c8f135 to mint #8BD4A8;
  `index.html` links `/favicon.svg?v=20261127-mint` so browsers fetch the new icon. The project has only this
  SVG favicon (no .ico/.png sizes exist); it was rendered at 16×16 and 32×32 and TB stays recognizable.
- Dark-mode halo behind the "TAX to BOOK" wordmark on the landing page, entry steps and report header: a
  `::before` layer, wordmark width + 24px × 40px, mint, blurred, static, behind the text, pointer events off,
  no layout change. Started at rgba(139, 212, 168, 0.12) / 18px; after screenshots it was nudged to 0.15 /
  16px so it stays visible on the #17221D report header while remaining quieter than the primary button and
  page heading. Not shown in light mode or in print.
- Interaction: 130ms background/colour/border transitions on buttons, navigation, links and disclosures;
  hover colours unchanged (#EEF4F0 / #213029); active navigation keeps its green left border and bold text;
  focus rings unchanged; reduced motion removes the transitions.
- Title "TaxToBook | Financial Story Report". Visible em dashes replaced: "Tech Employee: Stock Sale Year",
  "Nonresident to resident: assumed filing transition", "Sample assumptions: …", "2025 · Form 1040 · Compared
  with 2024" (print), "(left bar)" / "(right bar)", and ", not part of line 9" / ", already included in line 24".
  The "—" marker for unavailable values is kept. The supplied fixture keeps its original labels; the
  regression test compares them with the dash normalized.
- The "Explain these calculations" note on AGI − taxable income now matches the glossary/PDF definition and
  the helper "May differ from deductions claimed".
- Print wordmark uses the brand green #246B45.

### Checks (local build)
regression 293, synthetic 399, sample review 232 (35 records unchanged), fuzz all passed, focused 146; lint
and build clean; `browser-check.mjs` all passed (layout at five widths × two themes, targets, contrast
5.52:1 light / 7.36:1 dark minimum, panels, real 200% zoom, five PDFs with white margins and searchable text).
Halo geometry measured: 1440px 203×40 for a 179px wordmark, 390px 176×40 for 152px; pointer events none;
toolbar buttons still receive clicks at their centres; hover changes colour only (button rectangle
unchanged). Print in dark theme: no halo, wordmark #246B45, figures unchanged.

### Release and live verification
Commit `a7433a1da5a60b1e8778739a89a47efdb1307dd4` (tag `taxtobook-2026-11-27c`) was served by https://www.taxtobook.com about 20 s after the push. Fresh headless sessions on https://taxtobook.com/ (redirects to www) and https://www.taxtobook.com/, dark and light: 24 of 24 checks passed, no console or HTTP errors. Covered: title, versioned favicon fetched with mint TB on black, dark halo on landing and report header (203×40px, static, pointer events none), toolbar buttons not covered, light mode without halo, nav hover #213029 with 130ms transition, "(left bar)"/"(right bar)", "Tech Employee: Stock Sale Year", unchanged figures, print without halo and with the new punctuation. A real (headed) Chrome window opened at the bare domain showed the mint TB favicon and the new title in its tab. Screenshots: `docs/screenshots/2026-11-27-design/`.

## Income chart end-label collision (27 November 2026, fifth batch)

### Reproduction
Freelancer / 1099 sample, all five years: the blue "$67,047" label was drawn 6px left of and 20px below
the 2025 marker, directly on the rising dashed line (Overview at 1440px and 390px, and the print chart
on PDF page 1). The supplied `report(3).pdf` was not on this machine; the collision was reproduced from
the production build with Chromium Save as PDF (Letter and A4). Before images:
`docs/screenshots/2026-11-27-chart-labels/before-*`.

### Change
- One shared `IncomeChart` (Overview, Horizontal Analysis, printed report). The final values now sit in a
  gutter to the right of the plot, sized from the formatted amounts (canvas text measurement with the
  page font, repeated after web fonts load) + 10px before + 8px after. The plot, its gridlines, line
  segments and markers end before the gutter, so labels cannot touch them.
- `src/utils/chartLabels.js` `placeEndLabels()`: labels stay level with their points unless their 18px
  boxes would be closer than 6px; then the group is spread evenly around the points and kept inside the
  chart. A displaced label gets a 1px connector in its series colour. Data positions and the y-axis scale
  are unchanged (the x-axis right padding went from 24px to 16px in the gutter layout).
- On screen, when the gutter would leave the plot under 320px, the labels become two rows below the plot
  ("Total income (solid line) · 2025 · $85,120"); these rows replace the legend, so the solid/dashed key
  is still shown. Print always uses the gutter (fixed 660px).
- Unchanged: printed reports draw the chart only for two or more years (existing rule).

### Checks
- `tests/regression.js` (CHART LABELS): identical, close, distant and edge-of-chart endpoints; 5,000
  seeded pairs (a quarter identical): smallest space between label boxes 6.00px, none outside the
  chart; gutter grows with the amount.
- `tests/focused.js`: Freelancer and Working Family render both labels with the newest year's exact
  values on Overview and Horizontal Analysis; identical endpoints have two connectors.
- `tests/browser-check.mjs`: every sample at 1440px (light and dark), Freelancer and Working Family at
  1024, 768, 390 and 320px in both themes, Overview and Horizontal Analysis; a single selected year;
  amounts of $9,876,543,210.55; real 200% browser zoom; print layout of every PDF run. Each label must
  start ≥ 4px right of the gridlines, line segments and markers, stay inside the SVG and above the x-axis,
  be ≥ 13px, sit ≥ 6px from the other label box, and have a connector whenever it is moved from its
  point. Compact rows must show the series, newest year and amount inside the figure. Letter and A4 PDFs
  are rendered page by page; the end-label amounts are found in the page-1 text.
- Results (local build): regression 303, synthetic 399, sample review 232, fuzz all passed, focused 154;
  lint and build clean; `browser-check.mjs` all passed with 87 chart checks (63 gutter, 20 compact rows,
  4 single-year print), smallest space between two label boxes 7px (Working Family, identical $36,150).
  The only console messages were the local preview's 404 for `/_vercel/insights/script.js` (served on Vercel only).

### Release and live verification
Commit `bb619d2` (tag `taxtobook-2026-11-27d`) was served by https://www.taxtobook.com about 10 s after the
push (bundle `index-D9-NvkKe.js`). Fresh browser contexts on https://taxtobook.com/ (redirects to www) and
https://www.taxtobook.com/: 13 of 13 checks passed. Freelancer at 1440px light and dark (Overview, Horizontal
Analysis, print layout): $85,120 and $67,047 in the gutter, clear of the plot; at 390px light and dark: two
compact rows with 2025 and both amounts; Working Family at 1440px: both $36,150 labels 7px apart with
connectors on screen and in print. Live Letter and A4 PDFs rendered: page 1 chart labels clear of the lines.
Screenshots: `docs/screenshots/2026-11-27-chart-labels/live-*`.

## Sample data versus independent recomputation

No discrepancy was found. `tests/review.js` recomputes, from the stated assumptions with
`tests/reference-tax.js` (IRS tables and parameters): standard deductions (including the age-65
addition), taxable Social Security (2023 $5,100; 2024 $8,835; 2025 $9,813), SE tax, its deductible half and
the QBI deduction for the freelancer, the 2023 NIIT of $794, the child tax credit on line 19, and the Tax
Table / rate-schedule / preferential-worksheet tax. All 35 line-24 amounts match the fixture exactly.
Twenty line-24 amounts differ from the previous samples; most reflect the Tax Table method, and some
reflect the revised fictional scenarios (NR simplification, retiree, freelancer QBI). They are not
findings about real returns.

## Decisions and deviations to note

1. **Tax-rate change uses line 24 ÷ line 9.** The old rule (v2.0: change in total tax ÷ taxable income)
   is superseded by the handoff's choice of line 24 ÷ line 9 as the primary ratio, with the label
   changed to "Change in tax / total income". The taxable-income ratio remains in tables and details.
2. **Mobile header is not sticky below 1024 px.** With the Page select and Years control it is 155–284 px
   tall; sticky, it would cover up to a third of a phone screen. At ≥1024 px it is sticky (69–72 px).
3. **Both years $0 tax.** Instead of "0.00% … the change was 0.00 percentage points" the sentence reads
   "Total tax was $0 in both 2022 and 2023." An exact non-zero tie reads "… unchanged from 2022."
4. **Insights compare core totals only.** No composition sentence is generated, which satisfies the rule
   that shares are compared only when complete and reconciled.
5. **Glossary adds "Percentage points".** It is an extra educational term, not personalized.
6. **Print chart** uses the same Recharts component at a fixed width so it renders without a measured
   container.
7. **Removed:** income-trend labels ("Rapidly rising income" …), peak and capital-gain-share sentences,
   year-over-year observation sentences, tag rows, the "Effective Tax Rate" label, the $10,000 growth
   suppression, and the test-count statement in About.

## Remaining limitations

- No screen-reader session (NVDA, VoiceOver) was run; accessibility was checked through semantics,
  keyboard paths and measured contrast.
- Real 200% browser zoom was checked in Chrome only (see the follow-up).
- Only Chromium was used; Safari and Firefox layouts and their print engines were not checked.
- The deployed site and Vercel analytics were not exercised; what the analytics script sends was not
  observed (unchanged from the earlier evidence).
- Recharts tooltips are supplemental; every value is also in the "View data" tables.

## Files

Changed: `CLAUDE.md`, `README.md`, `eslint.config.js`, `index.html`, `package.json`, `src/main.jsx`,
`src/TaxVista_Step1.jsx`, `src/utils/calculateMetrics.js`, `tests/focused.js`, `tests/fuzz.js`,
`tests/render-demos.js`, `tests/render-harness.js`, `tests/review.js`, `tests/run_synthetic_tests.js`,
`tests/review-report.md` (marked historical). Removed: `tests/app-mirror.js`.

Added: `src/components/` (Entry, Dashboard, Pages, charts, common, ReportPrint), `src/content/`
(reportCopy, glossary, pages), `src/data/` (returnLineMap, fields, demoCases), `src/styles/taxToBook.css`,
`src/utils/` (parseMoney, validateReturn, deriveReport, format, palette, compositionText),
`tests/fixtures/` (regression-cases, form-line-map, demo-corrections, irs-tax-table-rows,
demo-before-after.csv), `tests/regression.js`, `tests/wording.js`, `tests/browser-check.mjs`,
`docs/sources.md`, `docs/screenshots/2026-11-27/` (follow-up screenshots), `docs/design-references/` (the three supplied SVG layouts and their README; the
PNG copies were not kept), this file.

Untouched: `src/App.jsx`, `src/App.css`, `src/index.css` (not imported), `src/assets/`, `public/`,
`test-data/`, `tests/reference-tax.js`, `tests/synthetic_scenarios.json`, and the untracked
`tests/baseline-*`, `tests/evidence-2026-11-12/`, `tests/astra-packet.md`, `taxtobook-evidence-2026-11-12.zip`.
