// calculateMetrics — pure per-year figures for one entered return.
//
// Input: a normalized record { year, formType, values } where `values` holds finite numbers or null
// (null = not entered). Nothing here changes an entered amount.
//
// Formulas (I = total income line 9, A = AGI, Y = taxable income line 15, T = total tax line 24):
//   incomeAfterTotalTax       I − T                 always (can be negative; not take-home pay)
//   taxToIncome               T ÷ I                 only when I > 0 and T ≥ 0
//   taxToTaxable              T ÷ Y                 only when Y > 0 and T ≥ 0
//   incomeAfterTotalTaxRatio  (I − T) ÷ I           only when I > 0 (can be negative)
//   agiMinusTaxable           A − Y                 always (a factual difference, not "deductions")
//   agiMinusTaxableRatio      (A − Y) ÷ I           only when I > 0
//   taxableToAgi              Y ÷ A                 only when A > 0 and Y ≥ 0
//   agiToIncome               A ÷ I                 only when I > 0
// Every ratio is null outside its domain. No ratio is clamped to 0–100%.

import { lineMapFor } from "../data/returnLineMap.js";
import { INCOME_COMPONENT_KEYS } from "../data/fields.js";

const isNum = (v) => typeof v === "number" && Number.isFinite(v);

const ratio = (num, den, domainOk) => (isNum(num) && isNum(den) && domainOk ? num / den : null);

/**
 * Income composition from the components that were actually entered.
 *
 *   positiveTotal = Σ max(v, 0) over entered components
 *   lossTotal     = Σ |v| over entered components below zero
 *   componentSum  = positiveTotal − lossTotal
 *   difference    = I − componentSum (only when at least one component was entered)
 *   share         = v ÷ positiveTotal for an entered v ≥ 0 when positiveTotal > 0;
 *                   null for a loss ("Not included"), for a missing component ("Not entered"),
 *                   and for everything when positiveTotal is 0.
 *
 * `componentKeys` is the list of line-9 addends that apply to the year/form; a key not in the list
 * is ignored. Nothing is invented to make the components add up to I.
 */
export function incomeComposition(components = {}, totalIncome = null, componentKeys = INCOME_COMPONENT_KEYS) {
  const parts = componentKeys.map((key) => {
    const v = components?.[key];
    const entered = isNum(v);
    return { key, amount: entered ? v : null, entered, isLoss: entered && v < 0 };
  });
  const entered = parts.filter((p) => p.entered);
  const positiveTotal = entered.reduce((s, p) => s + Math.max(p.amount, 0), 0);
  const losses = entered.filter((p) => p.isLoss).map((p) => ({ key: p.key, amount: p.amount }));
  const lossTotal = losses.reduce((s, p) => s - p.amount, 0);
  const componentSum = positiveTotal - lossTotal;
  const anyEntered = entered.length > 0;
  const difference = anyEntered && isNum(totalIncome) ? totalIncome - componentSum : null;
  const complete = entered.length === parts.length;
  const reconciles = difference != null && Math.abs(difference) <= 1;
  const withShares = parts.map((p) => ({
    ...p,
    share: p.entered && !p.isLoss && positiveTotal > 0 ? p.amount / positiveTotal : null,
  }));
  let message = null;
  if (!anyEntered) message = "Income details were not entered.";
  else if (positiveTotal <= 0) message = "No positive income sources to chart.";
  return {
    parts: withShares,
    positiveTotal, losses, lossTotal, componentSum,
    enteredTotal: isNum(totalIncome) ? totalIncome : null,
    difference,
    anyEntered,
    complete,
    reconciles,
    // Shares can be charted only when there is something positive to divide by.
    compositionAvailable: anyEntered && positiveTotal > 0,
    // Component shares may be compared across years only when every component was entered and the
    // components reconcile with line 9.
    comparable: complete && reconciles,
    message,
  };
}

/** Line-9 addends that apply to this year/form (in line order). */
export function componentKeysFor(year, formType) {
  return lineMapFor(year, formType)?.line9Components ?? INCOME_COMPONENT_KEYS;
}

/** Per-year metrics for one normalized record. */
export function calculateMetrics(record) {
  const v = record?.values ?? {};
  const I = v.totalIncome, A = v.agi, Y = v.taxableIncome, T = v.totalTax;

  const incomeAfterTotalTax = isNum(I) && isNum(T) ? I - T : null;
  const agiMinusTaxable = isNum(A) && isNum(Y) ? A - Y : null;

  const metrics = {
    incomeAfterTotalTax,
    taxToIncome: ratio(T, I, I > 0 && T >= 0),
    taxToTaxable: ratio(T, Y, Y > 0 && T >= 0),
    incomeAfterTotalTaxRatio: ratio(incomeAfterTotalTax, I, I > 0),
    agiMinusTaxable,
    agiMinusTaxableRatio: ratio(agiMinusTaxable, I, I > 0),
    taxableToAgi: ratio(Y, A, A > 0 && Y >= 0),
    agiToIncome: ratio(A, I, I > 0),
  };

  const keys = componentKeysFor(record?.year, record?.formType);
  metrics.composition = incomeComposition(v, I, keys);
  return metrics;
}

/** Why a ratio is unavailable, in a few words ("Taxable income is $0."). Null when it is available. */
export function unavailableReason(metric, record) {
  const v = record?.values ?? {};
  switch (metric) {
    case "taxToIncome":
    case "incomeAfterTotalTaxRatio":
    case "agiMinusTaxableRatio":
    case "agiToIncome":
      if (!isNum(v.totalIncome)) return "Total income was not entered.";
      return v.totalIncome > 0 ? null : v.totalIncome === 0 ? "Total income is $0." : "Total income is negative.";
    case "taxToTaxable":
      if (!isNum(v.taxableIncome)) return "Taxable income was not entered.";
      return v.taxableIncome > 0 ? null : "Taxable income is $0.";
    case "taxableToAgi":
      if (!isNum(v.agi)) return "AGI was not entered.";
      return v.agi > 0 ? null : v.agi === 0 ? "AGI is $0." : "AGI is negative.";
    default:
      return null;
  }
}
