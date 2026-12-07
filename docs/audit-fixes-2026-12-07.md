# Five-case audit fixes: 7 December 2026 (v3.4)

The independent five-case audit of 2026-12-07 ran against commit `47b3864` (v3.3). All arithmetic,
selection, validation and insight text passed in all 22 runs. It found three presentation defects, all in
its sparse, zero-tax case. This change fixes them. No figure, formula, validation rule or sample record
changed. The audit's fixtures are not part of this repository or of the public sample menu.

## Findings and fixes

| ID | Baseline defect (audit) | Fix |
|---|---|---|
| F-1 | One selected year: the income-chart Y axis repeated one rounded tick ("$30K" ×5), and two diagonal connectors (≈612px) ran from the single point to the right-hand gutter, which looked like diverging trends. | `src/utils/chartAxis.js` `moneyAxis()` sets the Y range and ticks. The range is at least max(10% of the largest amount, $1,000) and never below $0 for nonnegative data; steps are 1/2/5 × 10ⁿ; labels are exact and therefore distinct ("$1.05M", not "$1.1M"). One selected year always shows its latest values in the rows below the plot, with no gutter and no connector. |
| F-2 | Tax-ratio bars: a true 0% drew nothing and had no label, so it looked the same as an unavailable ratio. A positive ratio of 0.0025% was labelled "0.0%". | A finite ratio gets at least a 2px bar on the baseline (`minPointSize`). Labels come from `barPctLabel()`: "0%" for a true zero, "<0.1%" for a positive ratio that would round to 0.0. An unavailable ratio still draws no bar and is named in the note. |
| F-3 | The printed summary for one year said "No earlier selected year to compare." | It now says "Select another year to compare changes.", matching the screen and CLAUDE.md §3. |

Side effect: the income-chart axis steps for every chart now come from `moneyAxis()`. Recharts' automatic
ticks used to give, for example, $54K / $66K / $78K; the same chart now shows $50K / $55K … $75K or $20K … $100K.
Data positions are unchanged.

## Regression checks added

- `tests/regression.js`, "CHART AXIS and BAR LABELS" (21 checks):
  - single, flat, nearly equal, zero, negative and very large values;
  - 3,000 seeded value sets;
  - every sample, for all years and for each single year;
  - zero and near-zero bar labels.
- `tests/focused.js` (2 checks): the printed one-year summary wording, and the one-year chart using rows with no connector. Against the pre-fix source both checks fail (154 passed, 2 failed).
- `tests/browser-check.mjs`:
  - on every income chart: distinct Y labels, connectors no more than 40px wide, and one year always in rows;
  - a synthetic zero-tax case (2023 to 2025: true zeros, an unavailable ratio, and $1 of tax) at 1440 and 390px in both themes, checking the bar heights and labels, one selected year, and the print wording.

  Against the pre-fix build it reports 26 failures, all of them F-1, F-2 or F-3. Against the fixed build every check passes.

## Verification (local build, before deployment)

- `node tests/regression.js`: 324 passed (303 before plus 21 new).
- `node tests/run_synthetic_tests.js`: 399 passed.
- `node tests/review.js`: 232 passed.
- `node tests/fuzz.js`: all passed.
- `node tests/focused.js`: 156 passed.
- `npm run lint` and `npm run build`: clean.
- `tests/browser-check.mjs` against the fixed build: all checks passed. Coverage:
  - widths 1440, 1024, 768, 390 and 320, in both themes;
  - 200% zoom;
  - Letter and A4 PDFs;
  - contrast, keyboard and network.
- The audit packet's 22 runs, re-run with the audit's own scripts against the fixed source and build:
  - numeric comparison: 6,359 of 6,362 (unchanged; the 3 misses are the fixture's ASCII "-" against the app's U+2212, D-1);
  - display, insight, print and semantic checks: 1,415 of 1,415;
  - audit browser pass: 462 of 482 (unchanged; the 20 failures are the audit harness's known false positive on the intentionally clipped screen-reader caption);
  - charts with repeated Y labels: 8 before, 0 after;
  - zero-tax bars: none drawn before, 2px bars with labels after;
  - 15 PDFs rendered.
- Rendered-text diff of the 22 runs against the baseline. The only changes are:
  - axis tick labels;
  - one-year values in rows;
  - "0%" and "<0.1%" bar labels;
  - the printed one-year wording.

## Live verification (www.taxtobook.com)

The release `ab877c5` (tag `taxtobook-2026-12-07`) was pushed to `main`, and Vercel's Git integration deployed it. The live `Dashboard` chunk is byte-identical to the local build.

- `tests/browser-check.mjs https://www.taxtobook.com/`: every check passed, including the new audit checks:
  - the synthetic zero-tax case at 1440 and 390px in both themes;
  - one selected year;
  - print wording.

  It contacted only www.taxtobook.com and Google Fonts, and logged no console errors.
- Live PDFs (Chromium, Letter) of the synthetic zero-tax case:
  - all years: 3 pages, with "No earlier selected year to compare." only on the earliest year's block;
  - one year (2023): 2 pages, with "Select another year to compare changes." and no "No earlier" wording.
- Screenshots: `docs/screenshots/2026-12-07-audit-fixes/`.
