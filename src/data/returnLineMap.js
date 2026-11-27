// Return-line map for every supported tax year and form, copied from the verified map
// tests/fixtures/form-line-map.json (checked against the IRS PDFs listed in docs/sources.md on 2026-11-27).
// tests/regression.js fails if this module and the fixture disagree.
//
// A null line means the item does not exist on that year/form: the wizard renders no input for it.
// line9Components lists the addends of line 9 for that year/form, in line order.
// Only the years listed here are supported. Nothing is enabled from the calendar.

export const SUPPORTED_TAX_YEARS = Object.freeze([2021,2022,2023,2024,2025]);
export const FORM_TYPES = Object.freeze(["1040", "1040-NR"]);
export const MAP_VERIFIED_ON = "2026-11-27";
export const MAP_SCOPE = "Individual 1040 and 1040-NR returns. Not estates/trusts or a residency determination. Null line means not applicable; do not render an input for it.";

export const RETURN_LINE_MAPS = Object.freeze([
  {
    "year": 2021,
    "formType": "1040",
    "source": "https://www.irs.gov/pub/irs-prior/f1040--2021.pdf",
    "sourceSha256": "41026e1bab58b13c69819a7fb5c836798cbfedf7c99452b2ddd242a28d061a04",
    "lines": {
      "wagesTotal": "1",
      "taxableScholarships": null,
      "interest": "2b",
      "dividends": "3b",
      "iraTaxable": "4b",
      "pensionTaxable": "5b",
      "socialSecurityTaxable": "6b",
      "capitalGains": "7",
      "otherIncome": "8",
      "totalIncome": "9",
      "adjustments": "10",
      "agi": "11",
      "reportedDeduction": "12a",
      "charitableDeduction2021": "12b",
      "qbiDeduction": "13",
      "additionalDeductions": null,
      "totalDeductions": "14",
      "taxableIncome": "15",
      "totalTax": "24",
      "treatyExempt": null,
      "necTax": null
    },
    "line9Components": [
      "wagesTotal",
      "interest",
      "dividends",
      "iraTaxable",
      "pensionTaxable",
      "socialSecurityTaxable",
      "capitalGains",
      "otherIncome"
    ],
    "totalIncomeLabel": "Total income",
    "reportedDeductionLabel": "Deduction reported on return",
    "reportedDeductionHelp": "Copy the standard-or-itemized deduction line. Do not include QBI or other additional deductions in this field.",
    "agiPage2Duplicate": null
  },
  {
    "year": 2021,
    "formType": "1040-NR",
    "source": "https://www.irs.gov/pub/irs-prior/f1040nr--2021.pdf",
    "sourceSha256": "7e1b18973063617dd30f07d6717f1b7b03c45ccbac1b2c44b656a90d90122977",
    "lines": {
      "wagesTotal": "1a",
      "taxableScholarships": "1b",
      "interest": "2b",
      "dividends": "3b",
      "iraTaxable": "4b",
      "pensionTaxable": "5b",
      "socialSecurityTaxable": null,
      "capitalGains": "7",
      "otherIncome": "8",
      "totalIncome": "9",
      "adjustments": "10d",
      "agi": "11",
      "reportedDeduction": "12a",
      "charitableDeduction2021": "12b",
      "qbiDeduction": "13a",
      "additionalDeductions": null,
      "totalDeductions": "14",
      "taxableIncome": "15",
      "totalTax": "24",
      "treatyExempt": "1c",
      "necTax": "23a"
    },
    "line9Components": [
      "wagesTotal",
      "taxableScholarships",
      "interest",
      "dividends",
      "iraTaxable",
      "pensionTaxable",
      "capitalGains",
      "otherIncome"
    ],
    "totalIncomeLabel": "Total effectively connected income",
    "reportedDeductionLabel": "Deduction reported on return",
    "reportedDeductionHelp": "Copy the amount on the return. Generally itemized deductions; certain eligible residents of India can claim a standard deduction.",
    "agiPage2Duplicate": null
  },
  {
    "year": 2022,
    "formType": "1040",
    "source": "https://www.irs.gov/pub/irs-prior/f1040--2022.pdf",
    "sourceSha256": "7f7933e17b2701e8555164f18bd9d93e8891c7bc0d6e45d8df6d84a2cf78b48f",
    "lines": {
      "wagesTotal": "1z",
      "taxableScholarships": null,
      "interest": "2b",
      "dividends": "3b",
      "iraTaxable": "4b",
      "pensionTaxable": "5b",
      "socialSecurityTaxable": "6b",
      "capitalGains": "7",
      "otherIncome": "8",
      "totalIncome": "9",
      "adjustments": "10",
      "agi": "11",
      "reportedDeduction": "12",
      "charitableDeduction2021": null,
      "qbiDeduction": "13",
      "additionalDeductions": null,
      "totalDeductions": "14",
      "taxableIncome": "15",
      "totalTax": "24",
      "treatyExempt": null,
      "necTax": null
    },
    "line9Components": [
      "wagesTotal",
      "interest",
      "dividends",
      "iraTaxable",
      "pensionTaxable",
      "socialSecurityTaxable",
      "capitalGains",
      "otherIncome"
    ],
    "totalIncomeLabel": "Total income",
    "reportedDeductionLabel": "Deduction reported on return",
    "reportedDeductionHelp": "Copy the standard-or-itemized deduction line. Do not include QBI or other additional deductions in this field.",
    "agiPage2Duplicate": null
  },
  {
    "year": 2022,
    "formType": "1040-NR",
    "source": "https://www.irs.gov/pub/irs-prior/f1040nr--2022.pdf",
    "sourceSha256": "ba3d7a205296043544ac90389b93aaccc8aee1227792f2d68f9905f3db01565a",
    "lines": {
      "wagesTotal": "1z",
      "taxableScholarships": null,
      "interest": "2b",
      "dividends": "3b",
      "iraTaxable": "4b",
      "pensionTaxable": "5b",
      "socialSecurityTaxable": null,
      "capitalGains": "7",
      "otherIncome": "8",
      "totalIncome": "9",
      "adjustments": "10d",
      "agi": "11",
      "reportedDeduction": "12",
      "charitableDeduction2021": null,
      "qbiDeduction": "13a",
      "additionalDeductions": null,
      "totalDeductions": "14",
      "taxableIncome": "15",
      "totalTax": "24",
      "treatyExempt": "1k",
      "necTax": "23a"
    },
    "line9Components": [
      "wagesTotal",
      "interest",
      "dividends",
      "iraTaxable",
      "pensionTaxable",
      "capitalGains",
      "otherIncome"
    ],
    "totalIncomeLabel": "Total effectively connected income",
    "reportedDeductionLabel": "Deduction reported on return",
    "reportedDeductionHelp": "Copy the amount on the return. Generally itemized deductions; certain eligible residents of India can claim a standard deduction.",
    "agiPage2Duplicate": null
  },
  {
    "year": 2023,
    "formType": "1040",
    "source": "https://www.irs.gov/pub/irs-prior/f1040--2023.pdf",
    "sourceSha256": "a410ce39e1f9b75ab3ddd8c314b9e7dce022ed6e3aebde5418a58b88f1e0213c",
    "lines": {
      "wagesTotal": "1z",
      "taxableScholarships": null,
      "interest": "2b",
      "dividends": "3b",
      "iraTaxable": "4b",
      "pensionTaxable": "5b",
      "socialSecurityTaxable": "6b",
      "capitalGains": "7",
      "otherIncome": "8",
      "totalIncome": "9",
      "adjustments": "10",
      "agi": "11",
      "reportedDeduction": "12",
      "charitableDeduction2021": null,
      "qbiDeduction": "13",
      "additionalDeductions": null,
      "totalDeductions": "14",
      "taxableIncome": "15",
      "totalTax": "24",
      "treatyExempt": null,
      "necTax": null
    },
    "line9Components": [
      "wagesTotal",
      "interest",
      "dividends",
      "iraTaxable",
      "pensionTaxable",
      "socialSecurityTaxable",
      "capitalGains",
      "otherIncome"
    ],
    "totalIncomeLabel": "Total income",
    "reportedDeductionLabel": "Deduction reported on return",
    "reportedDeductionHelp": "Copy the standard-or-itemized deduction line. Do not include QBI or other additional deductions in this field.",
    "agiPage2Duplicate": null
  },
  {
    "year": 2023,
    "formType": "1040-NR",
    "source": "https://www.irs.gov/pub/irs-prior/f1040nr--2023.pdf",
    "sourceSha256": "db1aca7b95d090b566b94cf1aaf593724dda74f94a5fe7834f911571e83f5fe6",
    "lines": {
      "wagesTotal": "1z",
      "taxableScholarships": null,
      "interest": "2b",
      "dividends": "3b",
      "iraTaxable": "4b",
      "pensionTaxable": "5b",
      "socialSecurityTaxable": null,
      "capitalGains": "7",
      "otherIncome": "8",
      "totalIncome": "9",
      "adjustments": "10",
      "agi": "11",
      "reportedDeduction": "12",
      "charitableDeduction2021": null,
      "qbiDeduction": "13a",
      "additionalDeductions": null,
      "totalDeductions": "14",
      "taxableIncome": "15",
      "totalTax": "24",
      "treatyExempt": "1k",
      "necTax": "23a"
    },
    "line9Components": [
      "wagesTotal",
      "interest",
      "dividends",
      "iraTaxable",
      "pensionTaxable",
      "capitalGains",
      "otherIncome"
    ],
    "totalIncomeLabel": "Total effectively connected income",
    "reportedDeductionLabel": "Deduction reported on return",
    "reportedDeductionHelp": "Copy the amount on the return. Generally itemized deductions; certain eligible residents of India can claim a standard deduction.",
    "agiPage2Duplicate": null
  },
  {
    "year": 2024,
    "formType": "1040",
    "source": "https://www.irs.gov/pub/irs-prior/f1040--2024.pdf",
    "sourceSha256": "0a7a54354283044cb41373c6faabfa50955d44bdf91b4b76fa1ca2bf13f6d718",
    "lines": {
      "wagesTotal": "1z",
      "taxableScholarships": null,
      "interest": "2b",
      "dividends": "3b",
      "iraTaxable": "4b",
      "pensionTaxable": "5b",
      "socialSecurityTaxable": "6b",
      "capitalGains": "7",
      "otherIncome": "8",
      "totalIncome": "9",
      "adjustments": "10",
      "agi": "11",
      "reportedDeduction": "12",
      "charitableDeduction2021": null,
      "qbiDeduction": "13",
      "additionalDeductions": null,
      "totalDeductions": "14",
      "taxableIncome": "15",
      "totalTax": "24",
      "treatyExempt": null,
      "necTax": null
    },
    "line9Components": [
      "wagesTotal",
      "interest",
      "dividends",
      "iraTaxable",
      "pensionTaxable",
      "socialSecurityTaxable",
      "capitalGains",
      "otherIncome"
    ],
    "totalIncomeLabel": "Total income",
    "reportedDeductionLabel": "Deduction reported on return",
    "reportedDeductionHelp": "Copy the standard-or-itemized deduction line. Do not include QBI or other additional deductions in this field.",
    "agiPage2Duplicate": null
  },
  {
    "year": 2024,
    "formType": "1040-NR",
    "source": "https://www.irs.gov/pub/irs-prior/f1040nr--2024.pdf",
    "sourceSha256": "bf5dd48f7faadf630a7d2af7a20747a95c726c585930d02dd34a9be02350d8b9",
    "lines": {
      "wagesTotal": "1z",
      "taxableScholarships": null,
      "interest": "2b",
      "dividends": "3b",
      "iraTaxable": "4b",
      "pensionTaxable": "5b",
      "socialSecurityTaxable": null,
      "capitalGains": "7",
      "otherIncome": "8",
      "totalIncome": "9",
      "adjustments": "10",
      "agi": "11",
      "reportedDeduction": "12",
      "charitableDeduction2021": null,
      "qbiDeduction": "13a",
      "additionalDeductions": null,
      "totalDeductions": "14",
      "taxableIncome": "15",
      "totalTax": "24",
      "treatyExempt": "1k",
      "necTax": "23a"
    },
    "line9Components": [
      "wagesTotal",
      "interest",
      "dividends",
      "iraTaxable",
      "pensionTaxable",
      "capitalGains",
      "otherIncome"
    ],
    "totalIncomeLabel": "Total effectively connected income",
    "reportedDeductionLabel": "Deduction reported on return",
    "reportedDeductionHelp": "Copy the amount on the return. Generally itemized deductions; certain eligible residents of India can claim a standard deduction.",
    "agiPage2Duplicate": null
  },
  {
    "year": 2025,
    "formType": "1040",
    "source": "https://www.irs.gov/pub/irs-pdf/f1040.pdf",
    "sourceSha256": "3d31c226df0d189ced80e039d01cf0f8820c1019681a0f0ca6264de277b7e982",
    "lines": {
      "wagesTotal": "1z",
      "taxableScholarships": null,
      "interest": "2b",
      "dividends": "3b",
      "iraTaxable": "4b",
      "pensionTaxable": "5b",
      "socialSecurityTaxable": "6b",
      "capitalGains": "7a",
      "otherIncome": "8",
      "totalIncome": "9",
      "adjustments": "10",
      "agi": "11a",
      "reportedDeduction": "12e",
      "charitableDeduction2021": null,
      "qbiDeduction": "13a",
      "additionalDeductions": "13b",
      "totalDeductions": "14",
      "taxableIncome": "15",
      "totalTax": "24",
      "treatyExempt": null,
      "necTax": null
    },
    "line9Components": [
      "wagesTotal",
      "interest",
      "dividends",
      "iraTaxable",
      "pensionTaxable",
      "socialSecurityTaxable",
      "capitalGains",
      "otherIncome"
    ],
    "totalIncomeLabel": "Total income",
    "reportedDeductionLabel": "Deduction reported on return",
    "reportedDeductionHelp": "Copy the standard-or-itemized deduction line. Do not include QBI or other additional deductions in this field.",
    "agiPage2Duplicate": "11b"
  },
  {
    "year": 2025,
    "formType": "1040-NR",
    "source": "https://www.irs.gov/pub/irs-pdf/f1040nr.pdf",
    "sourceSha256": "aa1c0523595ad630e097e41d42a35cbc7fa04685633a842d9ff4a7aa7b478c7a",
    "lines": {
      "wagesTotal": "1z",
      "taxableScholarships": null,
      "interest": "2b",
      "dividends": "3b",
      "iraTaxable": "4b",
      "pensionTaxable": "5b",
      "socialSecurityTaxable": null,
      "capitalGains": "7a",
      "otherIncome": "8",
      "totalIncome": "9",
      "adjustments": "10",
      "agi": "11a",
      "reportedDeduction": "12",
      "charitableDeduction2021": null,
      "qbiDeduction": "13a",
      "additionalDeductions": "13c",
      "totalDeductions": "14",
      "taxableIncome": "15",
      "totalTax": "24",
      "treatyExempt": "1k",
      "necTax": "23a"
    },
    "line9Components": [
      "wagesTotal",
      "interest",
      "dividends",
      "iraTaxable",
      "pensionTaxable",
      "capitalGains",
      "otherIncome"
    ],
    "totalIncomeLabel": "Total effectively connected income",
    "reportedDeductionLabel": "Deduction reported on return",
    "reportedDeductionHelp": "Copy the amount on the return. Generally itemized deductions; certain eligible residents of India can claim a standard deduction.",
    "agiPage2Duplicate": "11b"
  }
]);

const BY_KEY = new Map(RETURN_LINE_MAPS.map((entry) => [entry.year + "|" + entry.formType, entry]));

/** The map for one year and form, or null when that combination is not supported. */
export function lineMapFor(year, formType) {
  return BY_KEY.get(Number(year) + "|" + formType) ?? null;
}

/** Line number for a field on a year/form ("1z", "11a", …), or null when the field does not apply. */
export function lineFor(year, formType, field) {
  return lineMapFor(year, formType)?.lines?.[field] ?? null;
}

export function isSupported(year, formType) {
  return lineMapFor(year, formType) != null;
}
