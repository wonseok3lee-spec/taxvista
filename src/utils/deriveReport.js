// deriveReport — the single view model behind Overview, Trends, Year Snapshot, Insights, Glossary
// examples and the printed report.
//
// Order of work (never changed by display order):
//   1. records are copied and sorted ascending by year;
//   2. the selected years are taken from that ascending list (at least one is always kept);
//   3. trend endpoints and year-to-year comparisons are computed from the ascending selected list;
//   4. newest-first display lists are built from a COPY of the computed list.
// The input array is never mutated and never reversed in place.
//
// Comparisons always name the actual earlier year and the elapsed calendar years. "Prior year" and
// "YoY" are reserved for a one-year interval. Annualized change uses elapsed calendar years
// (lastYear − firstYear), not the number of entered records.

import { calculateMetrics } from "./calculateMetrics.js";
import { warningsFor } from "./validateReturn.js";
import { money, pct, percentagePoints, yearSpan, plural } from "./format.js";
import { REPORT_COPY } from "../content/reportCopy.js";

const isNum = (v) => typeof v === "number" && Number.isFinite(v);

export const SMALL_BASE_THRESHOLD = 10000; // display note only; not a mathematical rule

/** Dollar and percentage change between two amounts. Percentage only from a positive start. */
export function change(from, to) {
  if (!isNum(from) || !isNum(to)) return { from: from ?? null, to: to ?? null, dollarChange: null, percentChange: null };
  return { from, to, dollarChange: to - from, percentChange: from > 0 ? (to - from) / from : null };
}

/** Constant annual rate linking a positive first amount to a positive last amount over elapsed years. */
export function annualizedChange(first, last, elapsedYears) {
  if (!isNum(first) || !isNum(last) || !(first > 0) || !(last > 0) || !(elapsedYears > 0)) return null;
  const r = Math.pow(last / first, 1 / elapsedYears) - 1;
  return Number.isFinite(r) ? r : null;
}

/** Change in a ratio, in percentage points (not a relative percent change). */
export function pointsChange(fromRatio, toRatio) {
  return isNum(fromRatio) && isNum(toRatio) ? (toRatio - fromRatio) * 100 : null;
}

function enrich(record) {
  return { ...record, values: { ...record.values }, metrics: calculateMetrics(record), warnings: warningsFor(record) };
}

/** Comparison between an earlier and a later enriched record. */
export function compareRecords(prev, cur) {
  const elapsedYears = cur.year - prev.year;
  const isAdjacent = elapsedYears === 1;
  const basisChange = prev.formType !== cur.formType;
  return {
    previousYear: prev.year,
    currentYear: cur.year,
    elapsedYears,
    isAdjacent,
    previousForm: prev.formType,
    currentForm: cur.formType,
    basisChange,
    caption: isAdjacent ? `Compared with ${prev.year}` : `Compared with ${prev.year} · ${elapsedYears}-year interval`,
    income: change(prev.values.totalIncome, cur.values.totalIncome),
    tax: change(prev.values.totalTax, cur.values.totalTax),
    afterTax: change(prev.metrics.incomeAfterTotalTax, cur.metrics.incomeAfterTotalTax),
    taxToIncome: {
      previous: prev.metrics.taxToIncome,
      current: cur.metrics.taxToIncome,
      deltaPoints: pointsChange(prev.metrics.taxToIncome, cur.metrics.taxToIncome),
    },
    taxToTaxable: {
      previous: prev.metrics.taxToTaxable,
      current: cur.metrics.taxToTaxable,
      deltaPoints: pointsChange(prev.metrics.taxToTaxable, cur.metrics.taxToTaxable),
    },
    previous: prev,
  };
}

// ── Sentences ───────────────────────────────────────────────────────────────

export function incomeChangeSentence(c) {
  const { from, to, dollarChange, percentChange } = c.income;
  if (!isNum(from) || !isNum(to)) return null;
  if (dollarChange === 0) return `Total income was ${money(to)} in both ${c.previousYear} and ${c.currentYear}.`;
  if (percentChange == null) {
    return `Total income changed from ${money(from)} in ${c.previousYear} to ${money(to)} in ${c.currentYear}. A percentage change is not shown because the starting amount was zero or negative.`;
  }
  return `Total income ${dollarChange > 0 ? "increased" : "decreased"} ${money(Math.abs(dollarChange))} (${pct(Math.abs(percentChange))}) from ${c.previousYear}.`;
}

export function taxRatioSentence(c) {
  const { previous, current, deltaPoints } = c.taxToIncome;
  const prevTax = c.tax.from, curTax = c.tax.to;
  if (isNum(previous) && isNum(current)) {
    if (prevTax === 0 && curTax === 0) return `Total tax was $0 in both ${c.previousYear} and ${c.currentYear}.`;
    if (deltaPoints === 0) return `Total tax was ${pct(current, 2)} of total income, unchanged from ${c.previousYear}.`;
    return `Total tax was ${pct(current, 2)} of total income, compared with ${pct(previous, 2)} in ${c.previousYear}; the change was ${percentagePoints(deltaPoints)}.`;
  }
  if (!isNum(prevTax) || !isNum(curTax)) return null;
  const missing = [!isNum(previous) ? c.previousYear : null, !isNum(current) ? c.currentYear : null].filter(Boolean);
  return `Total tax was ${money(curTax)}, compared with ${money(prevTax)} in ${c.previousYear}; tax / total income is not available for ${missing.join(" and ")} because total income is zero or negative.`;
}

export function basisChangeSentence(c) {
  if (!c?.basisChange) return null;
  return `Form ${c.previousForm} in ${c.previousYear} and Form ${c.currentForm} in ${c.currentYear}: the income covered by those forms can differ, so this change may reflect a change in reporting scope as well as a change in income.`;
}

function yearCard(rec, comparison, { onlyOne }) {
  const sentences = comparison
    ? [incomeChangeSentence(comparison), taxRatioSentence(comparison)].filter(Boolean)
    : [];
  return {
    year: rec.year,
    formType: rec.formType,
    record: rec,
    comparison,
    caption: comparison ? comparison.caption : onlyOne ? REPORT_COPY.selectAnother : REPORT_COPY.noEarlier,
    sentences: sentences.slice(0, 2),
    basisNote: basisChangeSentence(comparison),
    warnings: rec.warnings,
  };
}

function summarySentence(trend) {
  if (!trend.multi) return null;
  const { first, last, income, elapsedYears, incomeCagr } = trend;
  if (!isNum(income.from) || !isNum(income.to)) return null;
  if (income.percentChange == null) {
    return `Reported total income changed from ${money(income.from)} in ${first.year} to ${money(income.to)} in ${last.year}. A percentage change is not shown because the starting amount was zero or negative.`;
  }
  if (income.dollarChange === 0) return `Reported total income was ${money(income.to)} in both ${first.year} and ${last.year}.`;
  const dir = income.dollarChange > 0 ? "increased" : "decreased";
  const base = `Reported total income ${dir} ${pct(Math.abs(income.percentChange))} between ${first.year} and ${last.year}`;
  if (incomeCagr == null) return base + ".";
  return `${base}, equivalent to ${pct(incomeCagr)} per year over ${plural(elapsedYears, "year")}.`;
}

/**
 * Build the report view model.
 *   records       normalized records ({ year, formType, values }) in any order
 *   selectedYears years used by Overview, Trends, Insights and the default print scope
 *   snapshotYear  year shown by Year Snapshot and used for Glossary examples
 */
export function deriveReport(records = [], { selectedYears = null, snapshotYear = null } = {}) {
  const all = [...records].map(enrich).sort((a, b) => a.year - b.year);
  const enteredYears = all.map((r) => r.year);
  const latest = all[all.length - 1] ?? null;

  const wanted = new Set(Array.isArray(selectedYears) ? selectedYears.map(Number) : enteredYears);
  let selected = all.filter((r) => wanted.has(r.year));
  if (selected.length === 0 && latest) selected = [latest];
  const selectedYearsOut = selected.map((r) => r.year);

  // Comparisons inside the selected (ascending) list.
  const comparisons = selected.map((r, i) => (i > 0 ? compareRecords(selected[i - 1], r) : null));
  const onlyOne = selected.length === 1;
  const cardsAscending = selected.map((r, i) => yearCard(r, comparisons[i], { onlyOne }));
  const cards = [...cardsAscending].reverse(); // display copy, newest first

  const first = selected[0] ?? null;
  const last = selected[selected.length - 1] ?? null;
  const multi = selected.length > 1;
  const elapsedYears = multi ? last.year - first.year : 0;
  const trend = {
    multi,
    first, last, elapsedYears,
    income: multi ? change(first.values.totalIncome, last.values.totalIncome) : change(null, null),
    tax: multi ? change(first.values.totalTax, last.values.totalTax) : change(null, null),
    afterTax: multi ? change(first.metrics.incomeAfterTotalTax, last.metrics.incomeAfterTotalTax) : change(null, null),
    incomeCagr: multi ? annualizedChange(first.values.totalIncome, last.values.totalIncome, elapsedYears) : null,
    afterTaxCagr: multi ? annualizedChange(first.metrics.incomeAfterTotalTax, last.metrics.incomeAfterTotalTax, elapsedYears) : null,
    taxToIncomeDeltaPoints: multi ? pointsChange(first.metrics.taxToIncome, last.metrics.taxToIncome) : null,
    taxToTaxableDeltaPoints: multi ? pointsChange(first.metrics.taxToTaxable, last.metrics.taxToTaxable) : null,
    smallBase: multi && isNum(first.values.totalIncome) && first.values.totalIncome > 0 && first.values.totalIncome < SMALL_BASE_THRESHOLD,
    missingYears: multi
      ? Array.from({ length: elapsedYears - 1 }, (_, i) => first.year + 1 + i).filter((y) => !selectedYearsOut.includes(y))
      : [],
  };
  trend.summary = summarySentence(trend);

  // Snapshot: any entered year, compared with the nearest earlier ENTERED year (independent of selection).
  const snap = all.find((r) => r.year === Number(snapshotYear)) ?? latest;
  const snapIndex = snap ? all.indexOf(snap) : -1;
  const snapshot = snap
    ? { record: snap, comparison: snapIndex > 0 ? compareRecords(all[snapIndex - 1], snap) : null }
    : null;

  const selectedForms = new Set(selected.map((r) => r.formType));
  return {
    all,
    enteredYears,
    selected,
    selectedYears: selectedYearsOut,
    selectedSpan: yearSpan(selectedYearsOut),
    newest: last,
    newestComparison: comparisons[comparisons.length - 1] ?? null,
    comparisons,
    cards,                 // newest first (display)
    cardsAscending,        // chronological (calculation order)
    chartRows: selected.map((r) => ({
      year: r.year,
      formType: r.formType,
      totalIncome: r.values.totalIncome,
      incomeAfterTotalTax: r.metrics.incomeAfterTotalTax,
      taxToIncomePct: isNum(r.metrics.taxToIncome) ? r.metrics.taxToIncome * 100 : null,
      taxToTaxablePct: isNum(r.metrics.taxToTaxable) ? r.metrics.taxToTaxable * 100 : null,
    })),
    trend,
    snapshot,
    hasNR: selected.some((r) => r.formType === "1040-NR"),
    mixedForms: selectedForms.size > 1,
    warnings: selected.flatMap((r) => r.warnings),
  };
}
