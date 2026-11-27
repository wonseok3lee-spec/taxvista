// Fictional sample cases. Generated from tests/fixtures/demo-corrections.json (handoff of 2026-11-27);
// tests/regression.js fails if any of the 35 year records here differ from that fixture.
//
// Every record is pinned to its tax year: samples never move with the calendar. The figures were
// constructed under the assumptions listed with each case (shown in the app under "Sample
// assumptions"). The app does NOT apply this sample tax logic to entered returns; it only summarizes
// the figures a user copies from a filed return.
//
// sampleMetadata (filing status, deduction type, qualified dividends, credits, other taxes, gross
// Social Security) documents how a sample was built. It is never added to any return total.
//
// Rounding convention for these samples: Keep precision in tax worksheets, then round transferred tax/deduction amounts to whole dollars (half up). Inputs and each reported income/AGI/taxable-income line are whole dollars. IRS printed Tax Table rows are authoritative. This convention is fixture-specific; minor differences can arise under other consistent rounding conventions.

export const DEMO_CASES = [
  {
    "id": "w2-employee",
    "label": "W-2 Employee",
    "summary": "Single W-2 earner with small amounts of interest and dividends, 2021–2025.",
    "note": "Single filer, standard deduction, nonqualified dividends, no credits or other taxes. Tax figures use the IRS Tax Table for each year.",
    "assumptions": [
      "Filing status single every year; under 65; standard deduction.",
      "Wages are ordinary base compensation. Dividends are nonqualified. No capital gains.",
      "No credits, no other taxes and no Schedule 1-A deductions.",
      "Total tax is the Single column of the IRS Tax Table for each year's taxable income."
    ],
    "years": [
      {
        "year": 2021,
        "formType": "1040",
        "fields": {
          "interest": 100,
          "dividends": 200,
          "capitalGains": 0,
          "otherIncome": 0,
          "totalIncome": 55300,
          "adjustments": 0,
          "agi": 55300,
          "taxableIncome": 42750,
          "totalTax": 5159,
          "wagesTotal": 55000,
          "reportedDeduction": 12550,
          "iraTaxable": 0,
          "pensionTaxable": 0,
          "socialSecurityTaxable": 0,
          "qbiDeduction": 0,
          "additionalDeductions": null,
          "charitableDeduction2021": 0,
          "totalDeductions": 12550,
          "taxableScholarships": null
        },
        "sampleMetadata": {
          "filingStatus": "single",
          "deductionType": "standard",
          "qualifiedDividends": 0,
          "netLongTermCapitalGain": 0,
          "nonrefundableCredits": 0,
          "otherTaxes": 0,
          "socialSecurityGross": 0,
          "taxBeforeCredits": 5159
        }
      },
      {
        "year": 2022,
        "formType": "1040",
        "fields": {
          "interest": 120,
          "dividends": 220,
          "capitalGains": 0,
          "otherIncome": 0,
          "totalIncome": 58340,
          "adjustments": 0,
          "agi": 58340,
          "taxableIncome": 45390,
          "totalTax": 5600,
          "wagesTotal": 58000,
          "reportedDeduction": 12950,
          "iraTaxable": 0,
          "pensionTaxable": 0,
          "socialSecurityTaxable": 0,
          "qbiDeduction": 0,
          "additionalDeductions": null,
          "charitableDeduction2021": null,
          "totalDeductions": 12950,
          "taxableScholarships": null
        },
        "sampleMetadata": {
          "filingStatus": "single",
          "deductionType": "standard",
          "qualifiedDividends": 0,
          "netLongTermCapitalGain": 0,
          "nonrefundableCredits": 0,
          "otherTaxes": 0,
          "socialSecurityGross": 0,
          "taxBeforeCredits": 5600
        }
      },
      {
        "year": 2023,
        "formType": "1040",
        "fields": {
          "interest": 140,
          "dividends": 240,
          "capitalGains": 0,
          "otherIncome": 0,
          "totalIncome": 61380,
          "adjustments": 0,
          "agi": 61380,
          "taxableIncome": 47530,
          "totalTax": 5763,
          "wagesTotal": 61000,
          "reportedDeduction": 13850,
          "iraTaxable": 0,
          "pensionTaxable": 0,
          "socialSecurityTaxable": 0,
          "qbiDeduction": 0,
          "additionalDeductions": null,
          "charitableDeduction2021": null,
          "totalDeductions": 13850,
          "taxableScholarships": null
        },
        "sampleMetadata": {
          "filingStatus": "single",
          "deductionType": "standard",
          "qualifiedDividends": 0,
          "netLongTermCapitalGain": 0,
          "nonrefundableCredits": 0,
          "otherTaxes": 0,
          "socialSecurityGross": 0,
          "taxBeforeCredits": 5763
        }
      },
      {
        "year": 2024,
        "formType": "1040",
        "fields": {
          "interest": 160,
          "dividends": 260,
          "capitalGains": 0,
          "otherIncome": 0,
          "totalIncome": 65420,
          "adjustments": 0,
          "agi": 65420,
          "taxableIncome": 50820,
          "totalTax": 6235,
          "wagesTotal": 65000,
          "reportedDeduction": 14600,
          "iraTaxable": 0,
          "pensionTaxable": 0,
          "socialSecurityTaxable": 0,
          "qbiDeduction": 0,
          "additionalDeductions": null,
          "charitableDeduction2021": null,
          "totalDeductions": 14600,
          "taxableScholarships": null
        },
        "sampleMetadata": {
          "filingStatus": "single",
          "deductionType": "standard",
          "qualifiedDividends": 0,
          "netLongTermCapitalGain": 0,
          "nonrefundableCredits": 0,
          "otherTaxes": 0,
          "socialSecurityGross": 0,
          "taxBeforeCredits": 6235
        }
      },
      {
        "year": 2025,
        "formType": "1040",
        "fields": {
          "interest": 180,
          "dividends": 300,
          "capitalGains": 0,
          "otherIncome": 0,
          "totalIncome": 70480,
          "adjustments": 0,
          "agi": 70480,
          "taxableIncome": 54730,
          "totalTax": 6954,
          "wagesTotal": 70000,
          "reportedDeduction": 15750,
          "iraTaxable": 0,
          "pensionTaxable": 0,
          "socialSecurityTaxable": 0,
          "qbiDeduction": 0,
          "additionalDeductions": 0,
          "charitableDeduction2021": null,
          "totalDeductions": 15750,
          "taxableScholarships": null
        },
        "sampleMetadata": {
          "filingStatus": "single",
          "deductionType": "standard",
          "qualifiedDividends": 0,
          "netLongTermCapitalGain": 0,
          "nonrefundableCredits": 0,
          "otherTaxes": 0,
          "socialSecurityGross": 0,
          "taxBeforeCredits": 6954
        }
      }
    ]
  },
  {
    "id": "working-family",
    "label": "Working Family (Head of Household)",
    "summary": "Head of Household parent with three children and wages of $28,000–$36,000.",
    "note": "Head of Household with three qualifying children. Under the specified 2021 refundable-credit rules, total tax is $923; from 2022 onward the nonrefundable Child Tax Credit offsets the income tax. Refundable credits and payments are separate.",
    "assumptions": [
      "Head of Household every year; three qualifying children aged 4, 8 and 11 at the end of 2021, with valid identification; standard deduction.",
      "2021: main home in the United States for more than half the year, so the child tax credit is claimed in the refundable (payments) section and line 24 is the Tax Table amount, $923.",
      "2022–2025: the nonrefundable Child Tax Credit offsets the income tax, so line 24 is $0.",
      "No Schedule 2 taxes and no repayment of excess advance child tax credit payments. The earned income credit, refundable credits, withholding and refunds are not part of total tax and are not calculated."
    ],
    "years": [
      {
        "year": 2021,
        "formType": "1040",
        "fields": {
          "interest": 20,
          "dividends": 0,
          "capitalGains": 0,
          "otherIncome": 0,
          "totalIncome": 28020,
          "adjustments": 0,
          "agi": 28020,
          "taxableIncome": 9220,
          "totalTax": 923,
          "wagesTotal": 28000,
          "reportedDeduction": 18800,
          "iraTaxable": 0,
          "pensionTaxable": 0,
          "socialSecurityTaxable": 0,
          "qbiDeduction": 0,
          "additionalDeductions": null,
          "charitableDeduction2021": 0,
          "totalDeductions": 18800,
          "taxableScholarships": null
        },
        "sampleMetadata": {
          "filingStatus": "hoh",
          "deductionType": "standard",
          "qualifiedDividends": 0,
          "netLongTermCapitalGain": 0,
          "nonrefundableCredits": 0,
          "otherTaxes": 0,
          "socialSecurityGross": 0,
          "taxBeforeCredits": 923
        }
      },
      {
        "year": 2022,
        "formType": "1040",
        "fields": {
          "interest": 25,
          "dividends": 0,
          "capitalGains": 0,
          "otherIncome": 0,
          "totalIncome": 30025,
          "adjustments": 0,
          "agi": 30025,
          "taxableIncome": 10625,
          "totalTax": 0,
          "wagesTotal": 30000,
          "reportedDeduction": 19400,
          "iraTaxable": 0,
          "pensionTaxable": 0,
          "socialSecurityTaxable": 0,
          "qbiDeduction": 0,
          "additionalDeductions": null,
          "charitableDeduction2021": null,
          "totalDeductions": 19400,
          "taxableScholarships": null
        },
        "sampleMetadata": {
          "filingStatus": "hoh",
          "deductionType": "standard",
          "qualifiedDividends": 0,
          "netLongTermCapitalGain": 0,
          "nonrefundableCredits": 1063,
          "otherTaxes": 0,
          "socialSecurityGross": 0,
          "taxBeforeCredits": 1063
        }
      },
      {
        "year": 2023,
        "formType": "1040",
        "fields": {
          "interest": 80,
          "dividends": 0,
          "capitalGains": 0,
          "otherIncome": 0,
          "totalIncome": 32580,
          "adjustments": 0,
          "agi": 32580,
          "taxableIncome": 11780,
          "totalTax": 0,
          "wagesTotal": 32500,
          "reportedDeduction": 20800,
          "iraTaxable": 0,
          "pensionTaxable": 0,
          "socialSecurityTaxable": 0,
          "qbiDeduction": 0,
          "additionalDeductions": null,
          "charitableDeduction2021": null,
          "totalDeductions": 20800,
          "taxableScholarships": null
        },
        "sampleMetadata": {
          "filingStatus": "hoh",
          "deductionType": "standard",
          "qualifiedDividends": 0,
          "netLongTermCapitalGain": 0,
          "nonrefundableCredits": 1178,
          "otherTaxes": 0,
          "socialSecurityGross": 0,
          "taxBeforeCredits": 1178
        }
      },
      {
        "year": 2024,
        "formType": "1040",
        "fields": {
          "interest": 140,
          "dividends": 0,
          "capitalGains": 0,
          "otherIncome": 0,
          "totalIncome": 34140,
          "adjustments": 0,
          "agi": 34140,
          "taxableIncome": 12240,
          "totalTax": 0,
          "wagesTotal": 34000,
          "reportedDeduction": 21900,
          "iraTaxable": 0,
          "pensionTaxable": 0,
          "socialSecurityTaxable": 0,
          "qbiDeduction": 0,
          "additionalDeductions": null,
          "charitableDeduction2021": null,
          "totalDeductions": 21900,
          "taxableScholarships": null
        },
        "sampleMetadata": {
          "filingStatus": "hoh",
          "deductionType": "standard",
          "qualifiedDividends": 0,
          "netLongTermCapitalGain": 0,
          "nonrefundableCredits": 1223,
          "otherTaxes": 0,
          "socialSecurityGross": 0,
          "taxBeforeCredits": 1223
        }
      },
      {
        "year": 2025,
        "formType": "1040",
        "fields": {
          "interest": 150,
          "dividends": 0,
          "capitalGains": 0,
          "otherIncome": 0,
          "totalIncome": 36150,
          "adjustments": 0,
          "agi": 36150,
          "taxableIncome": 12525,
          "totalTax": 0,
          "wagesTotal": 36000,
          "reportedDeduction": 23625,
          "iraTaxable": 0,
          "pensionTaxable": 0,
          "socialSecurityTaxable": 0,
          "qbiDeduction": 0,
          "additionalDeductions": 0,
          "charitableDeduction2021": null,
          "totalDeductions": 23625,
          "taxableScholarships": null
        },
        "sampleMetadata": {
          "filingStatus": "hoh",
          "deductionType": "standard",
          "qualifiedDividends": 0,
          "netLongTermCapitalGain": 0,
          "nonrefundableCredits": 1253,
          "otherTaxes": 0,
          "socialSecurityGross": 0,
          "taxBeforeCredits": 1253
        }
      }
    ]
  },
  {
    "id": "intl-student",
    "label": "Nonresident to resident — assumed filing transition",
    "summary": "Form 1040-NR for 2021–2023 and Form 1040 for 2024–2025, under an assumed filing status.",
    "note": "Filing status is assumed: Form 1040-NR in 2021–2023 and Form 1040 in 2024–2025. The NR years contain taxable wages only, with no treaty benefit, deduction or NEC tax. Residency is not determined by this tool.",
    "assumptions": [
      "Assumed: single nonresident individual for all of 2021–2023, then a full-year resident for 2024–2025. These are stipulated facts; they are not inferred from immigration status.",
      "1040-NR years contain wages only ($4,000, $28,000 and $62,000), with no treaty benefit, deduction, NEC tax, credits or other taxes. Taxable income equals wages and uses the Single column of the Tax Table.",
      "1040 years: single, standard deduction. Dividends are qualified and the 2025 capital gain is long-term; the preferential-rate worksheet uses the Tax Table for the ordinary portion."
    ],
    "years": [
      {
        "year": 2021,
        "formType": "1040-NR",
        "fields": {
          "treatyExempt": 0,
          "interest": 0,
          "dividends": 0,
          "capitalGains": 0,
          "otherIncome": 0,
          "totalIncome": 4000,
          "adjustments": 0,
          "agi": 4000,
          "taxableIncome": 4000,
          "necTax": 0,
          "totalTax": 403,
          "wagesTotal": 4000,
          "reportedDeduction": 0,
          "iraTaxable": 0,
          "pensionTaxable": 0,
          "socialSecurityTaxable": null,
          "qbiDeduction": 0,
          "additionalDeductions": null,
          "charitableDeduction2021": 0,
          "totalDeductions": 0,
          "taxableScholarships": 0
        },
        "sampleMetadata": {
          "filingStatus": "single",
          "deductionType": "none",
          "qualifiedDividends": 0,
          "netLongTermCapitalGain": 0,
          "nonrefundableCredits": 0,
          "otherTaxes": 0,
          "socialSecurityGross": 0,
          "taxBeforeCredits": 403
        }
      },
      {
        "year": 2022,
        "formType": "1040-NR",
        "fields": {
          "treatyExempt": 0,
          "interest": 0,
          "dividends": 0,
          "capitalGains": 0,
          "otherIncome": 0,
          "totalIncome": 28000,
          "adjustments": 0,
          "agi": 28000,
          "taxableIncome": 28000,
          "necTax": 0,
          "totalTax": 3158,
          "wagesTotal": 28000,
          "reportedDeduction": 0,
          "iraTaxable": 0,
          "pensionTaxable": 0,
          "socialSecurityTaxable": null,
          "qbiDeduction": 0,
          "additionalDeductions": null,
          "charitableDeduction2021": null,
          "totalDeductions": 0,
          "taxableScholarships": null
        },
        "sampleMetadata": {
          "filingStatus": "single",
          "deductionType": "none",
          "qualifiedDividends": 0,
          "netLongTermCapitalGain": 0,
          "nonrefundableCredits": 0,
          "otherTaxes": 0,
          "socialSecurityGross": 0,
          "taxBeforeCredits": 3158
        }
      },
      {
        "year": 2023,
        "formType": "1040-NR",
        "fields": {
          "treatyExempt": 0,
          "interest": 0,
          "dividends": 0,
          "capitalGains": 0,
          "otherIncome": 0,
          "totalIncome": 62000,
          "adjustments": 0,
          "agi": 62000,
          "taxableIncome": 62000,
          "necTax": 0,
          "totalTax": 8953,
          "wagesTotal": 62000,
          "reportedDeduction": 0,
          "iraTaxable": 0,
          "pensionTaxable": 0,
          "socialSecurityTaxable": null,
          "qbiDeduction": 0,
          "additionalDeductions": null,
          "charitableDeduction2021": null,
          "totalDeductions": 0,
          "taxableScholarships": null
        },
        "sampleMetadata": {
          "filingStatus": "single",
          "deductionType": "none",
          "qualifiedDividends": 0,
          "netLongTermCapitalGain": 0,
          "nonrefundableCredits": 0,
          "otherTaxes": 0,
          "socialSecurityGross": 0,
          "taxBeforeCredits": 8953
        }
      },
      {
        "year": 2024,
        "formType": "1040",
        "fields": {
          "interest": 200,
          "dividends": 150,
          "capitalGains": 0,
          "otherIncome": 0,
          "totalIncome": 78350,
          "adjustments": 0,
          "agi": 78350,
          "taxableIncome": 63750,
          "totalTax": 9074,
          "wagesTotal": 78000,
          "reportedDeduction": 14600,
          "iraTaxable": 0,
          "pensionTaxable": 0,
          "socialSecurityTaxable": 0,
          "qbiDeduction": 0,
          "additionalDeductions": null,
          "charitableDeduction2021": null,
          "totalDeductions": 14600,
          "taxableScholarships": null
        },
        "sampleMetadata": {
          "filingStatus": "single",
          "deductionType": "standard",
          "qualifiedDividends": 150,
          "netLongTermCapitalGain": 0,
          "nonrefundableCredits": 0,
          "otherTaxes": 0,
          "socialSecurityGross": 0,
          "taxBeforeCredits": 9074
        }
      },
      {
        "year": 2025,
        "formType": "1040",
        "fields": {
          "interest": 300,
          "dividends": 200,
          "capitalGains": 500,
          "otherIncome": 0,
          "totalIncome": 93000,
          "adjustments": 0,
          "agi": 93000,
          "taxableIncome": 77250,
          "totalTax": 11866,
          "wagesTotal": 92000,
          "reportedDeduction": 15750,
          "iraTaxable": 0,
          "pensionTaxable": 0,
          "socialSecurityTaxable": 0,
          "qbiDeduction": 0,
          "additionalDeductions": 0,
          "charitableDeduction2021": null,
          "totalDeductions": 15750,
          "taxableScholarships": null
        },
        "sampleMetadata": {
          "filingStatus": "single",
          "deductionType": "standard",
          "qualifiedDividends": 200,
          "netLongTermCapitalGain": 500,
          "nonrefundableCredits": 0,
          "otherTaxes": 0,
          "socialSecurityGross": 0,
          "taxBeforeCredits": 11866
        }
      }
    ]
  },
  {
    "id": "retiree",
    "label": "Retiree (Year 3 Transition)",
    "summary": "Wages through 2023, then a pension and Social Security, with dividends and gains.",
    "note": "Single filer, age 65 beginning in 2023. Pension income is fully taxable; only the calculated taxable portion of Social Security is included. The 2025 example also assumes eligibility for the full enhanced senior deduction.",
    "assumptions": [
      "Single; turns 65 in 2023; standard deduction with the age addition from 2023.",
      "Pension distributions are fully taxable and are entered on line 5b. Gross Social Security benefits were $6,000 (2023), $22,000 (2024) and $23,000 (2025); only the taxable portion on line 6b ($5,100, $8,835 and $9,813) is part of total income.",
      "All dividends are qualified and gains are long-term. No credits or other taxes.",
      "2025: eligible for the full $6,000 enhanced senior deduction on Schedule 1-A (line 13b), in addition to the standard deduction with the age addition. This is a fictional assumption, not a finding that any real taxpayer qualifies."
    ],
    "years": [
      {
        "year": 2021,
        "formType": "1040",
        "fields": {
          "interest": 500,
          "dividends": 1200,
          "capitalGains": 0,
          "otherIncome": 0,
          "totalIncome": 86700,
          "adjustments": 0,
          "agi": 86700,
          "taxableIncome": 74150,
          "totalTax": 11983,
          "wagesTotal": 85000,
          "reportedDeduction": 12550,
          "iraTaxable": 0,
          "pensionTaxable": 0,
          "socialSecurityTaxable": 0,
          "qbiDeduction": 0,
          "additionalDeductions": null,
          "charitableDeduction2021": 0,
          "totalDeductions": 12550,
          "taxableScholarships": null
        },
        "sampleMetadata": {
          "filingStatus": "single",
          "deductionType": "standard",
          "qualifiedDividends": 1200,
          "netLongTermCapitalGain": 0,
          "nonrefundableCredits": 0,
          "otherTaxes": 0,
          "socialSecurityGross": 0,
          "taxBeforeCredits": 11983
        }
      },
      {
        "year": 2022,
        "formType": "1040",
        "fields": {
          "interest": 550,
          "dividends": 1300,
          "capitalGains": 0,
          "otherIncome": 0,
          "totalIncome": 89850,
          "adjustments": 0,
          "agi": 89850,
          "taxableIncome": 76900,
          "totalTax": 12450,
          "wagesTotal": 88000,
          "reportedDeduction": 12950,
          "iraTaxable": 0,
          "pensionTaxable": 0,
          "socialSecurityTaxable": 0,
          "qbiDeduction": 0,
          "additionalDeductions": null,
          "charitableDeduction2021": null,
          "totalDeductions": 12950,
          "taxableScholarships": null
        },
        "sampleMetadata": {
          "filingStatus": "single",
          "deductionType": "standard",
          "qualifiedDividends": 1300,
          "netLongTermCapitalGain": 0,
          "nonrefundableCredits": 0,
          "otherTaxes": 0,
          "socialSecurityGross": 0,
          "taxBeforeCredits": 12450
        }
      },
      {
        "year": 2023,
        "formType": "1040",
        "fields": {
          "interest": 700,
          "dividends": 1800,
          "capitalGains": 2000,
          "otherIncome": 0,
          "totalIncome": 57600,
          "adjustments": 0,
          "agi": 57600,
          "taxableIncome": 41900,
          "totalTax": 4355,
          "wagesTotal": 40000,
          "reportedDeduction": 15700,
          "iraTaxable": 0,
          "pensionTaxable": 8000,
          "socialSecurityTaxable": 5100,
          "qbiDeduction": 0,
          "additionalDeductions": null,
          "charitableDeduction2021": null,
          "totalDeductions": 15700,
          "taxableScholarships": null
        },
        "sampleMetadata": {
          "filingStatus": "single",
          "deductionType": "standard",
          "qualifiedDividends": 1800,
          "netLongTermCapitalGain": 2000,
          "nonrefundableCredits": 0,
          "otherTaxes": 0,
          "socialSecurityGross": 6000,
          "taxBeforeCredits": 4355
        }
      },
      {
        "year": 2024,
        "formType": "1040",
        "fields": {
          "interest": 900,
          "dividends": 2200,
          "capitalGains": 1000,
          "otherIncome": 0,
          "totalIncome": 36935,
          "adjustments": 0,
          "agi": 36935,
          "taxableIncome": 20385,
          "totalTax": 1829,
          "wagesTotal": 0,
          "reportedDeduction": 16550,
          "iraTaxable": 0,
          "pensionTaxable": 24000,
          "socialSecurityTaxable": 8835,
          "qbiDeduction": 0,
          "additionalDeductions": null,
          "charitableDeduction2021": null,
          "totalDeductions": 16550,
          "taxableScholarships": null
        },
        "sampleMetadata": {
          "filingStatus": "single",
          "deductionType": "standard",
          "qualifiedDividends": 2200,
          "netLongTermCapitalGain": 1000,
          "nonrefundableCredits": 0,
          "otherTaxes": 0,
          "socialSecurityGross": 22000,
          "taxBeforeCredits": 1829
        }
      },
      {
        "year": 2025,
        "formType": "1040",
        "fields": {
          "interest": 950,
          "dividends": 2300,
          "capitalGains": 500,
          "otherIncome": 0,
          "totalIncome": 38563,
          "adjustments": 0,
          "agi": 38563,
          "taxableIncome": 14813,
          "totalTax": 1205,
          "wagesTotal": 0,
          "reportedDeduction": 17750,
          "iraTaxable": 0,
          "pensionTaxable": 25000,
          "socialSecurityTaxable": 9813,
          "qbiDeduction": 0,
          "additionalDeductions": 6000,
          "charitableDeduction2021": null,
          "totalDeductions": 23750,
          "taxableScholarships": null
        },
        "sampleMetadata": {
          "filingStatus": "single",
          "deductionType": "standard",
          "qualifiedDividends": 2300,
          "netLongTermCapitalGain": 500,
          "nonrefundableCredits": 0,
          "otherTaxes": 0,
          "socialSecurityGross": 23000,
          "taxBeforeCredits": 1205
        }
      }
    ]
  },
  {
    "id": "freelancer",
    "label": "Freelancer / 1099",
    "summary": "Wages and a growing sole-proprietor business, then self-employment only.",
    "note": "Eligible sole-proprietor business with no prior QBI loss. The example includes self-employment tax, the deductible half of that tax, and the QBI deduction under the stated assumptions. Total tax therefore includes more than income tax.",
    "assumptions": [
      "Single, under 65, no dependents, standard deduction. Schedule C net profit is the line-8 amount.",
      "Self-employment tax on 92.35% of profit; the deductible half is the only adjustment to income.",
      "All business profit qualifies for the QBI deduction under the simplified computation, with no prior QBI loss. This is a fictional assumption, not a finding about real taxpayers.",
      "Wages plus net earnings stay below the Social Security wage base; no Additional Medicare Tax."
    ],
    "years": [
      {
        "year": 2021,
        "formType": "1040",
        "fields": {
          "interest": 50,
          "dividends": 0,
          "capitalGains": 0,
          "otherIncome": 8000,
          "totalIncome": 53050,
          "adjustments": 565,
          "agi": 52485,
          "taxableIncome": 38448,
          "totalTax": 5542,
          "wagesTotal": 45000,
          "reportedDeduction": 12550,
          "iraTaxable": 0,
          "pensionTaxable": 0,
          "socialSecurityTaxable": 0,
          "qbiDeduction": 1487,
          "additionalDeductions": null,
          "charitableDeduction2021": 0,
          "totalDeductions": 14037,
          "taxableScholarships": null
        },
        "sampleMetadata": {
          "filingStatus": "single",
          "deductionType": "standard",
          "qualifiedDividends": 0,
          "netLongTermCapitalGain": 0,
          "nonrefundableCredits": 0,
          "otherTaxes": 1130,
          "socialSecurityGross": 0,
          "taxBeforeCredits": 4412
        }
      },
      {
        "year": 2022,
        "formType": "1040",
        "fields": {
          "interest": 60,
          "dividends": 0,
          "capitalGains": 0,
          "otherIncome": 32000,
          "totalIncome": 42060,
          "adjustments": 2261,
          "agi": 39799,
          "taxableIncome": 21479,
          "totalTax": 6893,
          "wagesTotal": 10000,
          "reportedDeduction": 12950,
          "iraTaxable": 0,
          "pensionTaxable": 0,
          "socialSecurityTaxable": 0,
          "qbiDeduction": 5370,
          "additionalDeductions": null,
          "charitableDeduction2021": null,
          "totalDeductions": 18320,
          "taxableScholarships": null
        },
        "sampleMetadata": {
          "filingStatus": "single",
          "deductionType": "standard",
          "qualifiedDividends": 0,
          "netLongTermCapitalGain": 0,
          "nonrefundableCredits": 0,
          "otherTaxes": 4521,
          "socialSecurityGross": 0,
          "taxBeforeCredits": 2372
        }
      },
      {
        "year": 2023,
        "formType": "1040",
        "fields": {
          "interest": 40,
          "dividends": 0,
          "capitalGains": 0,
          "otherIncome": 38000,
          "totalIncome": 38040,
          "adjustments": 2685,
          "agi": 35355,
          "taxableIncome": 17204,
          "totalTax": 7216,
          "wagesTotal": 0,
          "reportedDeduction": 13850,
          "iraTaxable": 0,
          "pensionTaxable": 0,
          "socialSecurityTaxable": 0,
          "qbiDeduction": 4301,
          "additionalDeductions": null,
          "charitableDeduction2021": null,
          "totalDeductions": 18151,
          "taxableScholarships": null
        },
        "sampleMetadata": {
          "filingStatus": "single",
          "deductionType": "standard",
          "qualifiedDividends": 0,
          "netLongTermCapitalGain": 0,
          "nonrefundableCredits": 0,
          "otherTaxes": 5369,
          "socialSecurityGross": 0,
          "taxBeforeCredits": 1847
        }
      },
      {
        "year": 2024,
        "formType": "1040",
        "fields": {
          "interest": 80,
          "dividends": 0,
          "capitalGains": 0,
          "otherIncome": 62000,
          "totalIncome": 62080,
          "adjustments": 4380,
          "agi": 57700,
          "taxableIncome": 34480,
          "totalTax": 12665,
          "wagesTotal": 0,
          "reportedDeduction": 14600,
          "iraTaxable": 0,
          "pensionTaxable": 0,
          "socialSecurityTaxable": 0,
          "qbiDeduction": 8620,
          "additionalDeductions": null,
          "charitableDeduction2021": null,
          "totalDeductions": 23220,
          "taxableScholarships": null
        },
        "sampleMetadata": {
          "filingStatus": "single",
          "deductionType": "standard",
          "qualifiedDividends": 0,
          "netLongTermCapitalGain": 0,
          "nonrefundableCredits": 0,
          "otherTaxes": 8760,
          "socialSecurityGross": 0,
          "taxBeforeCredits": 3905
        }
      },
      {
        "year": 2025,
        "formType": "1040",
        "fields": {
          "interest": 120,
          "dividends": 0,
          "capitalGains": 0,
          "otherIncome": 85000,
          "totalIncome": 85120,
          "adjustments": 6005,
          "agi": 79115,
          "taxableIncome": 50692,
          "totalTax": 18073,
          "wagesTotal": 0,
          "reportedDeduction": 15750,
          "iraTaxable": 0,
          "pensionTaxable": 0,
          "socialSecurityTaxable": 0,
          "qbiDeduction": 12673,
          "additionalDeductions": 0,
          "charitableDeduction2021": null,
          "totalDeductions": 28423,
          "taxableScholarships": null
        },
        "sampleMetadata": {
          "filingStatus": "single",
          "deductionType": "standard",
          "qualifiedDividends": 0,
          "netLongTermCapitalGain": 0,
          "nonrefundableCredits": 0,
          "otherTaxes": 12010,
          "socialSecurityGross": 0,
          "taxBeforeCredits": 6063
        }
      }
    ]
  },
  {
    "id": "equity-comp",
    "label": "Tech Employee — Stock Sale Year",
    "summary": "Wages with a large long-term capital gain in 2023.",
    "note": "Single filer with qualified dividends and long-term gains. Wages include employment compensation; gains use adjusted basis. The 2023 total tax includes $794 of Net Investment Income Tax.",
    "assumptions": [
      "Single, standard deduction. Wages already include taxable employment compensation; stock-sale gains use adjusted basis, so compensation is not counted twice.",
      "All dividends are qualified and all gains are long-term. No other deductions or credits.",
      "2023: Net Investment Income Tax of 3.8% of the lesser of $85,900 investment income and $20,900 MAGI above $200,000 = $794, included in line 24 ($35,397 income tax + $794)."
    ],
    "years": [
      {
        "year": 2021,
        "formType": "1040",
        "fields": {
          "interest": 300,
          "dividends": 400,
          "capitalGains": 3000,
          "otherIncome": 0,
          "totalIncome": 123700,
          "adjustments": 0,
          "agi": 123700,
          "taxableIncome": 111150,
          "totalTax": 20391,
          "wagesTotal": 120000,
          "reportedDeduction": 12550,
          "iraTaxable": 0,
          "pensionTaxable": 0,
          "socialSecurityTaxable": 0,
          "qbiDeduction": 0,
          "additionalDeductions": null,
          "charitableDeduction2021": 0,
          "totalDeductions": 12550,
          "taxableScholarships": null
        },
        "sampleMetadata": {
          "filingStatus": "single",
          "deductionType": "standard",
          "qualifiedDividends": 400,
          "netLongTermCapitalGain": 3000,
          "nonrefundableCredits": 0,
          "otherTaxes": 0,
          "socialSecurityGross": 0,
          "taxBeforeCredits": 20391
        }
      },
      {
        "year": 2022,
        "formType": "1040",
        "fields": {
          "interest": 350,
          "dividends": 450,
          "capitalGains": 4000,
          "otherIncome": 0,
          "totalIncome": 132800,
          "adjustments": 0,
          "agi": 132800,
          "taxableIncome": 119850,
          "totalTax": 22199,
          "wagesTotal": 128000,
          "reportedDeduction": 12950,
          "iraTaxable": 0,
          "pensionTaxable": 0,
          "socialSecurityTaxable": 0,
          "qbiDeduction": 0,
          "additionalDeductions": null,
          "charitableDeduction2021": null,
          "totalDeductions": 12950,
          "taxableScholarships": null
        },
        "sampleMetadata": {
          "filingStatus": "single",
          "deductionType": "standard",
          "qualifiedDividends": 450,
          "netLongTermCapitalGain": 4000,
          "nonrefundableCredits": 0,
          "otherTaxes": 0,
          "socialSecurityGross": 0,
          "taxBeforeCredits": 22199
        }
      },
      {
        "year": 2023,
        "formType": "1040",
        "fields": {
          "interest": 400,
          "dividends": 500,
          "capitalGains": 85000,
          "otherIncome": 0,
          "totalIncome": 220900,
          "adjustments": 0,
          "agi": 220900,
          "taxableIncome": 207050,
          "totalTax": 36191,
          "wagesTotal": 135000,
          "reportedDeduction": 13850,
          "iraTaxable": 0,
          "pensionTaxable": 0,
          "socialSecurityTaxable": 0,
          "qbiDeduction": 0,
          "additionalDeductions": null,
          "charitableDeduction2021": null,
          "totalDeductions": 13850,
          "taxableScholarships": null
        },
        "sampleMetadata": {
          "filingStatus": "single",
          "deductionType": "standard",
          "qualifiedDividends": 500,
          "netLongTermCapitalGain": 85000,
          "nonrefundableCredits": 0,
          "otherTaxes": 794,
          "socialSecurityGross": 0,
          "taxBeforeCredits": 35397
        }
      },
      {
        "year": 2024,
        "formType": "1040",
        "fields": {
          "interest": 450,
          "dividends": 600,
          "capitalGains": 6000,
          "otherIncome": 0,
          "totalIncome": 147050,
          "adjustments": 0,
          "agi": 147050,
          "taxableIncome": 132450,
          "totalTax": 24237,
          "wagesTotal": 140000,
          "reportedDeduction": 14600,
          "iraTaxable": 0,
          "pensionTaxable": 0,
          "socialSecurityTaxable": 0,
          "qbiDeduction": 0,
          "additionalDeductions": null,
          "charitableDeduction2021": null,
          "totalDeductions": 14600,
          "taxableScholarships": null
        },
        "sampleMetadata": {
          "filingStatus": "single",
          "deductionType": "standard",
          "qualifiedDividends": 600,
          "netLongTermCapitalGain": 6000,
          "nonrefundableCredits": 0,
          "otherTaxes": 0,
          "socialSecurityGross": 0,
          "taxBeforeCredits": 24237
        }
      },
      {
        "year": 2025,
        "formType": "1040",
        "fields": {
          "interest": 500,
          "dividends": 700,
          "capitalGains": 5000,
          "otherIncome": 0,
          "totalIncome": 154200,
          "adjustments": 0,
          "agi": 154200,
          "taxableIncome": 138450,
          "totalTax": 25562,
          "wagesTotal": 148000,
          "reportedDeduction": 15750,
          "iraTaxable": 0,
          "pensionTaxable": 0,
          "socialSecurityTaxable": 0,
          "qbiDeduction": 0,
          "additionalDeductions": 0,
          "charitableDeduction2021": null,
          "totalDeductions": 15750,
          "taxableScholarships": null
        },
        "sampleMetadata": {
          "filingStatus": "single",
          "deductionType": "standard",
          "qualifiedDividends": 700,
          "netLongTermCapitalGain": 5000,
          "nonrefundableCredits": 0,
          "otherTaxes": 0,
          "socialSecurityGross": 0,
          "taxBeforeCredits": 25562
        }
      }
    ]
  },
  {
    "id": "re-investor",
    "label": "W-2 income and rental activity",
    "summary": "Wages with reported rental losses in 2022–2024 and a rental profit in 2025.",
    "note": "Reported rental losses are assumed allowable under the special rental-loss rules. QBI loss carryforwards prevent a current QBI deduction. Positive rental income in 2025 does not establish positive cash flow.",
    "assumptions": [
      "Single, standard deduction, qualified dividends. Rental amounts are allowed reported profit or loss after expenses, not gross rent or cash flow.",
      "Active participation and eligibility for the special rental-loss allowance; the allowance ceilings ($25,000, $24,150 and $22,600) exceed the losses ($8,000, $15,000 and $6,000).",
      "The rental qualifies for section 199A. QBI losses carried forward reach $29,000; the $5,000 profit in 2025 reduces the carryforward to $24,000, so there is no current QBI deduction.",
      "No sale, recapture or Net Investment Income Tax."
    ],
    "years": [
      {
        "year": 2021,
        "formType": "1040",
        "fields": {
          "interest": 300,
          "dividends": 200,
          "capitalGains": 0,
          "otherIncome": 0,
          "totalIncome": 95500,
          "adjustments": 0,
          "agi": 95500,
          "taxableIncome": 82950,
          "totalTax": 13989,
          "wagesTotal": 95000,
          "reportedDeduction": 12550,
          "iraTaxable": 0,
          "pensionTaxable": 0,
          "socialSecurityTaxable": 0,
          "qbiDeduction": 0,
          "additionalDeductions": null,
          "charitableDeduction2021": 0,
          "totalDeductions": 12550,
          "taxableScholarships": null
        },
        "sampleMetadata": {
          "filingStatus": "single",
          "deductionType": "standard",
          "qualifiedDividends": 200,
          "netLongTermCapitalGain": 0,
          "nonrefundableCredits": 0,
          "otherTaxes": 0,
          "socialSecurityGross": 0,
          "taxBeforeCredits": 13989
        }
      },
      {
        "year": 2022,
        "formType": "1040",
        "fields": {
          "interest": 350,
          "dividends": 250,
          "capitalGains": 0,
          "otherIncome": -8000,
          "totalIncome": 90600,
          "adjustments": 0,
          "agi": 90600,
          "taxableIncome": 77650,
          "totalTax": 12689,
          "wagesTotal": 98000,
          "reportedDeduction": 12950,
          "iraTaxable": 0,
          "pensionTaxable": 0,
          "socialSecurityTaxable": 0,
          "qbiDeduction": 0,
          "additionalDeductions": null,
          "charitableDeduction2021": null,
          "totalDeductions": 12950,
          "taxableScholarships": null
        },
        "sampleMetadata": {
          "filingStatus": "single",
          "deductionType": "standard",
          "qualifiedDividends": 250,
          "netLongTermCapitalGain": 0,
          "nonrefundableCredits": 0,
          "otherTaxes": 0,
          "socialSecurityGross": 0,
          "taxBeforeCredits": 12689
        }
      },
      {
        "year": 2023,
        "formType": "1040",
        "fields": {
          "interest": 400,
          "dividends": 300,
          "capitalGains": 0,
          "otherIncome": -15000,
          "totalIncome": 86700,
          "adjustments": 0,
          "agi": 86700,
          "taxableIncome": 72850,
          "totalTax": 11319,
          "wagesTotal": 101000,
          "reportedDeduction": 13850,
          "iraTaxable": 0,
          "pensionTaxable": 0,
          "socialSecurityTaxable": 0,
          "qbiDeduction": 0,
          "additionalDeductions": null,
          "charitableDeduction2021": null,
          "totalDeductions": 13850,
          "taxableScholarships": null
        },
        "sampleMetadata": {
          "filingStatus": "single",
          "deductionType": "standard",
          "qualifiedDividends": 300,
          "netLongTermCapitalGain": 0,
          "nonrefundableCredits": 0,
          "otherTaxes": 0,
          "socialSecurityGross": 0,
          "taxBeforeCredits": 11319
        }
      },
      {
        "year": 2024,
        "formType": "1040",
        "fields": {
          "interest": 450,
          "dividends": 350,
          "capitalGains": 0,
          "otherIncome": -6000,
          "totalIncome": 98800,
          "adjustments": 0,
          "agi": 98800,
          "taxableIncome": 84200,
          "totalTax": 13559,
          "wagesTotal": 104000,
          "reportedDeduction": 14600,
          "iraTaxable": 0,
          "pensionTaxable": 0,
          "socialSecurityTaxable": 0,
          "qbiDeduction": 0,
          "additionalDeductions": null,
          "charitableDeduction2021": null,
          "totalDeductions": 14600,
          "taxableScholarships": null
        },
        "sampleMetadata": {
          "filingStatus": "single",
          "deductionType": "standard",
          "qualifiedDividends": 350,
          "netLongTermCapitalGain": 0,
          "nonrefundableCredits": 0,
          "otherTaxes": 0,
          "socialSecurityGross": 0,
          "taxBeforeCredits": 13559
        }
      },
      {
        "year": 2025,
        "formType": "1040",
        "fields": {
          "interest": 500,
          "dividends": 400,
          "capitalGains": 0,
          "otherIncome": 5000,
          "totalIncome": 112900,
          "adjustments": 0,
          "agi": 112900,
          "taxableIncome": 97150,
          "totalTax": 16265,
          "wagesTotal": 107000,
          "reportedDeduction": 15750,
          "iraTaxable": 0,
          "pensionTaxable": 0,
          "socialSecurityTaxable": 0,
          "qbiDeduction": 0,
          "additionalDeductions": 0,
          "charitableDeduction2021": null,
          "totalDeductions": 15750,
          "taxableScholarships": null
        },
        "sampleMetadata": {
          "filingStatus": "single",
          "deductionType": "standard",
          "qualifiedDividends": 400,
          "netLongTermCapitalGain": 0,
          "nonrefundableCredits": 0,
          "otherTaxes": 0,
          "socialSecurityGross": 0,
          "taxBeforeCredits": 16265
        }
      }
    ]
  }
];

export function demoCase(id) {
  return DEMO_CASES.find((c) => c.id === id) ?? null;
}

/** Wizard entries ({ years, forms, data }) for a sample. Blank (null) fields stay blank. */
export function demoEntries(id) {
  const c = demoCase(id);
  if (!c) return null;
  const years = c.years.map((y) => y.year).sort((a, b) => b - a);
  const forms = {};
  const data = {};
  for (const y of c.years) {
    forms[y.year] = y.formType;
    data[y.year] = Object.fromEntries(Object.entries(y.fields).map(([k, v]) => [k, v == null ? "" : Number(v).toLocaleString("en-US")]));
  }
  return { years, forms, data };
}
