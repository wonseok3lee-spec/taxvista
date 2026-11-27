// validateReturn — turns wizard entries into normalized records, with hard errors (which block
// analysis) and warnings (which allow analysis and stay visible on every affected screen and in print).
//
// Entered amounts are never changed. Blank optional fields stay null; nothing blank is treated as 0.

import { parseMoney } from "./parseMoney.js";
import { lineMapFor, SUPPORTED_TAX_YEARS, FORM_TYPES } from "../data/returnLineMap.js";
import { ALL_FIELD_KEYS, REQUIRED_FIELDS, fieldFor, shortLabel } from "../data/fields.js";
import { money } from "./format.js";
import { incomeComposition, componentKeysFor } from "./calculateMetrics.js";

const TOLERANCE = 1; // dollars

const isNum = (v) => typeof v === "number" && Number.isFinite(v);

/**
 * Parse one year's raw entries (strings or numbers) for its year/form.
 * Returns { values, fieldErrors } — values holds a number or null for every field key; fields that do
 * not apply to the year/form are null and never read.
 */
export function normalizeYear(year, formType, raw = {}) {
  const values = {};
  const fieldErrors = {};
  for (const key of ALL_FIELD_KEYS) {
    const def = fieldFor(key, year, formType);
    if (!def) { values[key] = null; continue; }
    const r = parseMoney(raw?.[key]);
    if (r.status === "invalid") {
      fieldErrors[key] = "Enter an amount using digits, such as 12,345 or (3,000).";
      values[key] = null;
      continue;
    }
    values[key] = r.value;
    if (r.status === "blank") {
      if (def.required) fieldErrors[key] = "This figure is required.";
      continue;
    }
    if (!def.signed && r.value < 0) {
      fieldErrors[key] = key === "taxableIncome"
        ? "Taxable income cannot be negative. The return shows zero when the result would be below zero."
        : key === "totalTax"
          ? "Total tax cannot be negative. Credits beyond the tax are reported as payments, not on line 24."
          : "This amount cannot be negative.";
    }
  }
  return { values, fieldErrors };
}

/** Warnings for one normalized record. Each names its year and fields; amounts are not changed. */
export function warningsFor(record) {
  const { year, formType, values: v } = record;
  const out = [];
  const add = (fields, message) => out.push({ year, fields, message });
  const I = v.totalIncome, A = v.agi, Y = v.taxableIncome;

  if (isNum(v.adjustments) && isNum(I) && isNum(A) && Math.abs(I - v.adjustments - A) > TOLERANCE) {
    add(["totalIncome", "adjustments", "agi"],
      `${year}: total income ${money(I)} minus adjustments ${money(v.adjustments)} is ${money(I - v.adjustments)}, but AGI was entered as ${money(A)}. Check the copied lines.`);
  } else if (!isNum(v.adjustments) && isNum(I) && isNum(A) && A > I + TOLERANCE) {
    add(["totalIncome", "agi"], `${year}: AGI ${money(A)} is more than total income ${money(I)}. Check the copied lines.`);
  }

  if (isNum(Y) && isNum(A) && Y > Math.max(A, 0) + TOLERANCE) {
    add(["taxableIncome", "agi"], `${year}: taxable income ${money(Y)} is more than AGI ${money(A)}. Check the copied lines.`);
  }

  if (isNum(v.totalDeductions) && isNum(A) && isNum(Y) && Math.abs(Math.max(0, A - v.totalDeductions) - Y) > TOLERANCE) {
    add(["agi", "totalDeductions", "taxableIncome"],
      `${year}: AGI ${money(A)} minus total deductions ${money(v.totalDeductions)} gives ${money(Math.max(0, A - v.totalDeductions))}, but taxable income was entered as ${money(Y)}. Check the copied lines.`);
  }

  // Sum of the deduction pieces against line 14 — only when every piece that applies was entered.
  if (isNum(v.totalDeductions)) {
    const pieces = ["reportedDeduction", "charitableDeduction2021", "qbiDeduction", "additionalDeductions"]
      .filter((k) => fieldFor(k, year, formType));
    if (pieces.every((k) => isNum(v[k]))) {
      const sum = pieces.reduce((s, k) => s + v[k], 0);
      if (Math.abs(sum - v.totalDeductions) > TOLERANCE) {
        add([...pieces, "totalDeductions"],
          `${year}: the deduction amounts entered add up to ${money(sum)}, but total deductions were entered as ${money(v.totalDeductions)}. Check the copied lines.`);
      }
    }
  }

  // Income details against line 9 — an information warning, not proof the return is wrong.
  const comp = incomeComposition(v, I, componentKeysFor(year, formType));
  if (comp.anyEntered && comp.difference != null && Math.abs(comp.difference) > TOLERANCE) {
    add(["totalIncome"],
      `${year}: the income details entered add up to ${money(comp.componentSum)}; total income was entered as ${money(I)} (a difference of ${money(comp.difference)}). The details may be incomplete or different from the reported total.`);
  }

  if (isNum(v.capitalGains) && v.capitalGains < -3000) {
    add(["capitalGains"],
      `${year}: a capital loss of ${money(v.capitalGains)} was entered. Check that this is the amount on your return's capital gain/loss line, after any applicable loss limit.`);
  }
  return out;
}

/**
 * Validate every entered year.
 * entries: { years: number[], forms: { [year]: "1040" | "1040-NR" }, data: { [year]: { [field]: string | number } } }
 * Returns { records (ascending, only when there are no hard errors), errors, fieldErrors, warnings, canAnalyze }.
 */
export function validateEntries({ years = [], forms = {}, data = {} } = {}) {
  const errors = [];
  const fieldErrors = {};
  const records = [];
  const seen = new Set();

  for (const rawYear of years) {
    const year = Number(rawYear);
    const formType = forms[rawYear] ?? forms[year] ?? "1040";
    if (seen.has(year)) { errors.push({ year, field: null, message: `${year} was entered more than once.` }); continue; }
    seen.add(year);
    if (!SUPPORTED_TAX_YEARS.includes(year) || !FORM_TYPES.includes(formType) || !lineMapFor(year, formType)) {
      errors.push({ year, field: null, message: `${year} Form ${formType} is not a supported return. Supported tax years are ${SUPPORTED_TAX_YEARS[0]}–${SUPPORTED_TAX_YEARS[SUPPORTED_TAX_YEARS.length - 1]}.` });
      continue;
    }
    const { values, fieldErrors: fe } = normalizeYear(year, formType, data[rawYear] ?? data[year]);
    if (Object.keys(fe).length) {
      fieldErrors[year] = fe;
      for (const [field, message] of Object.entries(fe)) {
        errors.push({ year, field, message: `${year}, ${shortLabel(field, formType, year)}: ${message}` });
      }
    }
    records.push({ year, formType, values });
  }

  records.sort((a, b) => a.year - b.year);
  const warnings = records.flatMap(warningsFor);
  const canAnalyze = years.length > 0 && errors.length === 0;
  return { records: canAnalyze ? records : [], errors, fieldErrors, warnings, canAnalyze };
}

/** Required fields that are blank for a year (for the "complete these figures" note). */
export function missingRequired(fieldErrorsForYear = {}) {
  return REQUIRED_FIELDS.filter((k) => fieldErrorsForYear[k] === "This figure is required.");
}
