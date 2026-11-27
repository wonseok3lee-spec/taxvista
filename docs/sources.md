# Sources, return-line maps and sample conventions

Checked 27 November 2026 (handoff research, incorporated into the project). Sources are IRS forms,
instructions and publications, and W3C guidance. Tax-year-specific documents govern the historical
samples; a newer year's document must not silently replace them.

## Return forms behind the line map

The machine-readable map is `tests/fixtures/form-line-map.json` (with source-PDF SHA-256 fingerprints);
`src/data/returnLineMap.js` is generated from it and `tests/regression.js` keeps them equal.

| Tax year | Form 1040 | Form 1040-NR |
| --- | --- | --- |
| 2021 | https://www.irs.gov/pub/irs-prior/f1040--2021.pdf | https://www.irs.gov/pub/irs-prior/f1040nr--2021.pdf |
| 2022 | https://www.irs.gov/pub/irs-prior/f1040--2022.pdf | https://www.irs.gov/pub/irs-prior/f1040nr--2022.pdf |
| 2023 | https://www.irs.gov/pub/irs-prior/f1040--2023.pdf | https://www.irs.gov/pub/irs-prior/f1040nr--2023.pdf |
| 2024 | https://www.irs.gov/pub/irs-prior/f1040--2024.pdf | https://www.irs.gov/pub/irs-prior/f1040nr--2024.pdf |
| 2025 | https://www.irs.gov/pub/irs-pdf/f1040.pdf (2025 copy at review) | https://www.irs.gov/pub/irs-pdf/f1040nr.pdf (2025 copy at review) |

The `/irs-pdf/` URLs advance to newer years; the reviewed files were headed 2025.

| Item | 1040 2021 | 1040 2022–24 | 1040 2025 | NR 2021 | NR 2022 | NR 2023–24 | NR 2025 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Wages / earned income | 1 | 1z | 1z | 1a (+ scholarships 1b) | 1z | 1z | 1z |
| Capital gain/loss | 7 | 7 | 7a | 7 | 7 | 7 | 7a |
| Total income | 9 | 9 | 9 | 9 (ECI) | 9 (ECI) | 9 (ECI) | 9 (ECI) |
| Adjustments | 10 | 10 | 10 | 10d | 10d | 10 | 10 |
| AGI | 11 | 11 | 11a (11b repeats) | 11 | 11 | 11 | 11a (11b repeats) |
| Standard/itemized amount | 12a | 12 | 12e | 12a | 12 | 12 | 12 |
| 2021 charitable deduction | 12b | — | — | 12b | — | — | — |
| QBI deduction | 13 | 13 | 13a | 13a | 13a | 13a | 13a |
| Schedule 1-A | — | — | 13b | — | — | — | 13c |
| Total deductions | 14 | 14 | 14 | 14 | 14 | 14 | 14 |
| Taxable income / total tax | 15 / 24 | 15 / 24 | 15 / 24 | 15 / 24 | 15 / 24 | 15 / 24 | 15 / 24 |
| Treaty-exempt (context) | — | — | — | 1c | 1k | 1k | 1k |
| NEC tax (context, inside 24) | — | — | — | 23a | 23a | 23a | 23a |

All years: taxable interest 2b, ordinary dividends 3b (qualified 3a is a subset), taxable IRA 4b,
taxable pensions 5b, additional income 8. Taxable Social Security 6b is a Form 1040 line-9 component
only. Gross amounts (4a, 5a, 6a) never substitute for taxable amounts. Line 1a and 1z are never added
together.

## Calculation sources (samples only)

| Topic | Source |
| --- | --- |
| Tax Tables | 2021–2024: https://www.irs.gov/pub/irs-prior/i1040tt--20YY.pdf; 2025: https://www.irs.gov/pub/irs-pdf/p1040.pdf. Rows used, with PDF pages: `tests/fixtures/irs-tax-table-rows.json`. |
| Tax computation, qualified dividends / capital gains worksheet, rounding | 2025 Form 1040 instructions, https://www.irs.gov/instructions/i1040gi |
| Brackets and thresholds | Rev. Proc. 2020-45, 2021-45, 2022-38, 2023-34, 2024-40 (https://www.irs.gov/pub/irs-drop/rp-20-45.pdf …). The 2024-40 standard deduction predates the 2025 law change. |
| 2025 standard deduction | Single $15,750; Head of Household $23,625; unmarried age-65 addition $2,000 (2025 Form 1040 instructions). |
| Social Security | Publication 915 (2025), https://www.irs.gov/pub/irs-prior/p915--2025.pdf |
| Enhanced senior deduction | 2025 Schedule 1-A, https://www.irs.gov/pub/irs-pdf/f1040s1a.pdf |
| Self-employment tax | Schedule SE (2025), https://www.irs.gov/pub/irs-prior/f1040sse--2025.pdf; Topic 554 |
| QBI | Form 8995 (2021–2025) and instructions, https://www.irs.gov/instructions/i8995 |
| Rental losses | Publication 925, https://www.irs.gov/publications/p925 |
| NIIT | Topic 559, https://www.irs.gov/taxtopics/tc559 |
| Capital losses | Topic 409; Schedule D instructions |
| Nonresident scope | Form 1040-NR instructions, https://www.irs.gov/instructions/i1040nr |
| 2021 child credit | 2021 Schedule 8812 and instructions |

Accessibility: W3C WCAG 2.2 — contrast minimum, keyboard, labels or instructions. The 44 px target,
spacing, colors, layouts and newest-first Insights are product decisions, not IRS requirements.

## Sample conventions

- Inputs are whole dollars; worksheet precision is kept, transferred amounts are rounded half up.
- Ordinary taxable amounts under $100,000 use the printed Tax Table (including the ordinary portion
  inside the qualified-dividend/capital-gain worksheet); $100,000 or more use the tax computation method.
  The worksheet result is the smaller of the preferential and all-ordinary branches.
- No AMT, unmentioned taxes, credits or itemizing. Schedule 1-A only for the 2025 retiree; QBI only for
  the freelancer; the rental case carries a QBI loss forward. No dependent-taxpayer or blindness rules.
- Each case's assumptions are in `src/data/demoCases.js` and shown in the app. `tests/review.js`
  recomputes every line 24 from them with `tests/reference-tax.js`.
- The app does not apply this logic to entered returns.
