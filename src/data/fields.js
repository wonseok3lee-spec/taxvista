// Field definitions for one entered return year. Line numbers come from returnLineMap.js; this
// file holds the wording, grouping and sign rules only.
//
// Groups:
//   required   — the four figures every year needs (lines 9, 11, 15, 24)
//   income     — optional line-9 addends, plus NR treaty context
//   deductions — optional adjustments, deductions and the NR NEC-tax context
//
// signed: true  → a negative amount is valid data (a loss year, a capital or business loss)
// signed: false → a negative amount is a hard error
//
// Missing optional values stay missing (null). Nothing here is inferred from another field.

import { lineFor, lineMapFor } from "./returnLineMap.js";

export const REQUIRED_FIELDS = ["totalIncome", "agi", "taxableIncome", "totalTax"];

export const INCOME_COMPONENT_KEYS = [
  "wagesTotal", "taxableScholarships", "interest", "dividends", "iraTaxable",
  "pensionTaxable", "socialSecurityTaxable", "capitalGains", "otherIncome",
];

export const DEDUCTION_KEYS = [
  "adjustments", "reportedDeduction", "charitableDeduction2021", "qbiDeduction",
  "additionalDeductions", "totalDeductions",
];

export const NR_CONTEXT_KEYS = ["treatyExempt", "necTax"];

export const ALL_FIELD_KEYS = [...REQUIRED_FIELDS, ...INCOME_COMPONENT_KEYS, ...DEDUCTION_KEYS, ...NR_CONTEXT_KEYS];

const DEFS = {
  // ── Required ──
  totalIncome: {
    group: "required", signed: true,
    label: (y, f) => (f === "1040-NR" ? "Total effectively connected income" : "Total income"),
    help: (y, f) => (f === "1040-NR"
      ? "Line 9 of Form 1040-NR. Do not add treaty-exempt income to it."
      : "Line 9, before adjustments to income."),
  },
  agi: {
    group: "required", signed: true,
    label: () => "Adjusted gross income",
    help: (y, f) => (lineMapFor(y, f)?.agiPage2Duplicate
      ? `Line ${lineFor(y, f, "agi")}. Line ${lineMapFor(y, f).agiPage2Duplicate} repeats the same amount; enter it once.`
      : "Total income minus adjustments to income."),
  },
  taxableIncome: {
    group: "required", signed: false,
    label: () => "Taxable income",
    help: () => "Line 15. The return shows zero when the result would be below zero.",
  },
  totalTax: {
    group: "required", signed: false,
    label: () => "Total tax",
    help: () => "Line 24. This is not your tax payments, refund or balance due.",
  },

  // ── Income details (line-9 addends) ──
  wagesTotal: {
    group: "income", signed: false, component: true,
    label: (y, f) => (f === "1040-NR" && y === 2021 ? "Wages" : "Wages and other earned income"),
    help: (y, f) => {
      const line = lineFor(y, f, "wagesTotal");
      if (line === "1z") return "Line 1z, the total of lines 1a–1h. It can include more than W-2 box 1. Do not also add line 1a.";
      if (f === "1040-NR") return "Line 1a. Taxable scholarships on line 1b are entered separately.";
      return "Line 1: wages, salaries and tips.";
    },
  },
  taxableScholarships: {
    group: "income", signed: false, component: true,
    label: () => "Taxable scholarship and fellowship grants",
    help: () => "Line 1b of the 2021 Form 1040-NR.",
  },
  interest: {
    group: "income", signed: false, component: true,
    label: () => "Taxable interest",
    help: () => "Line 2b. Tax-exempt interest on line 2a is not part of line 9.",
  },
  dividends: {
    group: "income", signed: false, component: true,
    label: () => "Ordinary dividends",
    help: () => "Line 3b. Qualified dividends on line 3a are already included; do not add them.",
  },
  iraTaxable: {
    group: "income", signed: false, component: true,
    label: () => "IRA distributions, taxable amount",
    help: () => "Line 4b, not the gross distribution on line 4a.",
  },
  pensionTaxable: {
    group: "income", signed: false, component: true,
    label: () => "Pensions and annuities, taxable amount",
    help: () => "Line 5b, not the gross amount on line 5a.",
  },
  socialSecurityTaxable: {
    group: "income", signed: false, component: true,
    label: () => "Social Security benefits, taxable amount",
    help: () => "Line 6b, not the gross benefits on line 6a.",
  },
  capitalGains: {
    group: "income", signed: true, component: true,
    label: () => "Capital gain or loss",
    help: () => "The amount on the return's capital gain/loss line, after any loss limit. A loss is negative.",
  },
  otherIncome: {
    group: "income", signed: true, component: true,
    label: () => "Additional income from Schedule 1",
    help: () => "Line 8: business, rental and other income or allowed losses, carried from Schedule 1.",
  },
  treatyExempt: {
    group: "income", signed: false, nrContext: true,
    label: () => "Income exempt by a tax treaty",
    help: () => "Shown for context only. It is not part of line 9 and is never added to it.",
  },

  // ── Deduction and tax details ──
  adjustments: {
    group: "deductions", signed: false,
    label: () => "Adjustments to income",
    help: (y, f) => `Line ${lineFor(y, f, "adjustments")}. Leave blank if you do not have it; blank is not treated as zero.`,
  },
  reportedDeduction: {
    group: "deductions", signed: false,
    label: (y, f) => lineMapFor(y, f)?.reportedDeductionLabel ?? "Deduction reported on return",
    help: (y, f) => lineMapFor(y, f)?.reportedDeductionHelp ?? "",
  },
  charitableDeduction2021: {
    group: "deductions", signed: false,
    label: () => "Charitable contributions deduction",
    help: (y, f) => (f === "1040-NR" ? "Line 12b of the 2021 Form 1040-NR, for qualifying residents of India." : "Line 12b of the 2021 Form 1040, for filers who did not itemize."),
  },
  qbiDeduction: {
    group: "deductions", signed: false,
    label: () => "Qualified business income deduction",
    help: () => "Copy the amount from the return, if any.",
  },
  additionalDeductions: {
    group: "deductions", signed: false,
    label: () => "Additional deductions from Schedule 1-A",
    help: () => "2025 only: deductions such as the enhanced senior deduction, copied from the return.",
  },
  totalDeductions: {
    group: "deductions", signed: false,
    label: () => "Total deductions",
    help: () => "Line 14.",
  },
  necTax: {
    group: "deductions", signed: false, nrContext: true,
    label: () => "Tax on income not effectively connected",
    help: () => "Line 23a. It is already included in line 24 and is never added again.",
  },
};

/** Field definition (label, help, sign rule) with the line number for this year/form, or null if not applicable. */
export function fieldFor(key, year, formType) {
  const def = DEFS[key];
  if (!def) return null;
  const line = lineFor(year, formType, key);
  if (line == null) return null;
  return {
    key, line, group: def.group, signed: def.signed,
    component: !!def.component, nrContext: !!def.nrContext,
    required: def.group === "required",
    label: def.label(year, formType),
    help: def.help(year, formType),
  };
}

/** Fields shown for a year/form in one group, ordered by return line. */
export function fieldsFor(year, formType, group) {
  const keys = ALL_FIELD_KEYS.filter((k) => DEFS[k].group === group);
  return keys
    .map((k) => fieldFor(k, year, formType))
    .filter(Boolean)
    .sort((a, b) => compareLines(a.line, b.line));
}

/** Short label for a field, independent of year (tables, warnings). */
export function shortLabel(key, formType = "1040", year = 2025) {
  return fieldFor(key, year, formType)?.label ?? DEFS[key]?.label(year, formType) ?? key;
}

export function isSigned(key) {
  return !!DEFS[key]?.signed;
}

// "1z" < "2b" < "9" < "10d" < "11a" < "12e" < "13b" — numeric part first, then the letter.
export function compareLines(a, b) {
  const pa = /^(\d+)([a-z]*)$/.exec(String(a)) ?? [null, "0", ""];
  const pb = /^(\d+)([a-z]*)$/.exec(String(b)) ?? [null, "0", ""];
  return Number(pa[1]) - Number(pb[1]) || pa[2].localeCompare(pb[2]);
}
