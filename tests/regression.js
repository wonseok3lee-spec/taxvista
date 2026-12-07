#!/usr/bin/env node
// tests/regression.js — targeted regression checks against the PRODUCTION modules in src/.
//
//   node tests/regression.js        exit code 1 if any check fails
//
// Fixtures (kept in tests/fixtures/, supplied with the 2026-11-27 handoff):
//   regression-cases.json   20 calculation scenarios and 21 parser cases
//   form-line-map.json      the verified return-line map for 2021–2025, Form 1040 and 1040-NR
//   demo-corrections.json   the 35 corrected fictional sample records
//   irs-tax-table-rows.json the IRS Tax Table rows used by the samples, with PDF page numbers
//
// Expected values come from the fixtures, never from the code under test. Ratios are compared with
// a tolerance of 1e-10; money and displayed strings exactly.

import { readFileSync } from "node:fs";
import { parseMoney, formatMoneyInput } from "../src/utils/parseMoney.js";
import { calculateMetrics, incomeComposition } from "../src/utils/calculateMetrics.js";
import { validateEntries, warningsFor } from "../src/utils/validateReturn.js";
import { deriveReport, change, annualizedChange, compareRecords } from "../src/utils/deriveReport.js";
import { percentagePoints, sharePct, sharePctExact, enteredMoney, money, barPctLabel } from "../src/utils/format.js";
import { moneyAxis } from "../src/utils/chartAxis.js";
import { RETURN_LINE_MAPS, SUPPORTED_TAX_YEARS } from "../src/data/returnLineMap.js";
import { DEMO_CASES, demoEntries } from "../src/data/demoCases.js";
import { compositionSummary, compositionPrintLine } from "../src/utils/compositionText.js";
import { fieldsFor, INCOME_COMPONENT_KEYS } from "../src/data/fields.js";
import { taxTableTax } from "./reference-tax.js";
import { END_LABEL, gutterWidth, placeEndLabels, textWidth } from "../src/utils/chartLabels.js";

const fixture = (name) => JSON.parse(readFileSync(new URL(`./fixtures/${name}`, import.meta.url), "utf8"));
const CASES = fixture("regression-cases.json");
const MAP = fixture("form-line-map.json");
const DEMOS = fixture("demo-corrections.json");
const ROWS = fixture("irs-tax-table-rows.json");

let pass = 0, fail = 0;
const ok = (cond, label, detail = "") => {
  if (cond) { pass++; console.log(`  ✓ ${label}`); }
  else { fail++; console.log(`  ✗ ${label}${detail ? ` — ${detail}` : ""}`); }
};
const section = (t) => console.log(`\n${t}`);
const near = (a, b, tol = 1e-10) => (a === null || b === null ? a === b : typeof a === "number" && Math.abs(a - b) <= tol);
const show = (v) => JSON.stringify(v);

// A record in the production shape. Missing optional fields are null (not zero).
const rec = (year, values, formType = "1040") => {
  const v = { ...values };
  if (v.agi === undefined) v.agi = v.totalIncome;
  if (v.taxableIncome === undefined) v.taxableIncome = v.totalIncome;
  return { year, formType, values: v };
};
const entries = (year, formType, values) => ({
  years: [year], forms: { [year]: formType },
  data: { [year]: Object.fromEntries(Object.entries(values).filter(([k]) => k !== "formType").map(([k, v]) => [k, v == null ? "" : String(v)])) },
});
const allReportText = (r) => [
  r.trend.summary, ...r.cards.flatMap((c) => [c.caption, ...c.sentences, c.basisNote]),
].filter(Boolean).join("\n");

// ─────────────────────────────── PARSER ───────────────────────────────
section(`PARSER — ${CASES.parserCases.length} supplied cases (parseMoney)`);
for (const c of CASES.parserCases) {
  const r = parseMoney(c.input);
  ok(r.status === c.status && Object.is(r.value === 0 ? 0 : r.value, c.value), `${show(c.input)} → ${c.status}${c.value != null ? " " + c.value : ""}`, `got ${show(r)}`);
}
section("PARSER — formatting on blur never turns an invalid entry into a valid-looking number");
for (const bad of ["123abc", "1,2,3", "12.3.4", "1e309", "(3000"]) ok(formatMoneyInput(bad) === bad, `${show(bad)} is left as typed`, formatMoneyInput(bad));
ok(formatMoneyInput("1234.5") === "1,234.5" && formatMoneyInput("(3,000)") === "-3,000" && formatMoneyInput("1234.50") === "1,234.50", "valid amounts are re-grouped, keeping typed decimals", [formatMoneyInput("1234.5"), formatMoneyInput("(3,000)"), formatMoneyInput("1234.50")].join(" | "));

// ─────────────────────────────── CALCULATIONS ───────────────────────────────
section(`CALCULATIONS — ${CASES.calculationCases.length} supplied scenarios`);
const byId = Object.fromEntries(CASES.calculationCases.map((c) => [c.id, c]));
ok(CASES.calculationCases.length === 20, "fixture has 20 calculation scenarios");

// gap-cagr
{
  const c = byId["gap-cagr"]; const e = c.expected;
  const input = c.years.map((y, i) => rec(y, { totalIncome: c.income[i], totalTax: c.tax[i] }));
  const frozen = JSON.stringify(input);
  const r = deriveReport(input);
  ok(r.trend.elapsedYears === e.elapsedYears, `gap-cagr: ${e.elapsedYears} elapsed years`, r.trend.elapsedYears);
  ok(near(r.trend.income.percentChange, e.cumulativeIncomeChange), "gap-cagr: cumulative change 100%", r.trend.income.percentChange);
  ok(near(r.trend.incomeCagr, e.incomeCagr), "gap-cagr: income CAGR 18.92% (not 100%)", r.trend.incomeCagr);
  ok(near(r.trend.afterTaxCagr, e.afterTaxCagr), "gap-cagr: after-total-tax CAGR 18.92%", r.trend.afterTaxCagr);
  ok(show(r.cards.map((x) => x.year)) === show(e.insightYearOrder), "gap-cagr: Insights newest first", show(r.cards.map((x) => x.year)));
  ok(show(r.chartRows.map((x) => x.year)) === show(e.chartYearOrder), "gap-cagr: chart rows oldest first", show(r.chartRows.map((x) => x.year)));
  ok(r.cards[0].caption === e.comparisonCaption, `gap-cagr: caption "${e.comparisonCaption}"`, r.cards[0].caption);
  ok(!new RegExp(e.neverSay, "i").test(allReportText(r)), `gap-cagr: never says "${e.neverSay}"`, allReportText(r));
  ok(JSON.stringify(input) === frozen, "gap-cagr: input records are not mutated");
  ok(/18\.9% per year over 4 years/.test(r.trend.summary), "gap-cagr: summary states 18.9% per year over 4 years", r.trend.summary);
  // Adding an intermediate year leaves the endpoint CAGR unchanged; reordering input changes nothing.
  const withMiddle = deriveReport([...input, rec(2023, { totalIncome: 20000, totalTax: 1000 })]);
  ok(near(withMiddle.trend.incomeCagr, e.incomeCagr), "gap-cagr: an added intermediate year does not change endpoint CAGR", withMiddle.trend.incomeCagr);
  const reversed = deriveReport([...input].reverse());
  ok(show(reversed.trend) === show(r.trend) && show(reversed.cards.map((x) => x.sentences)) === show(r.cards.map((x) => x.sentences)), "gap-cagr: reordering the input records changes no value");
}
// filter-to-one-year
{
  const c = byId["filter-to-one-year"]; const e = c.expected;
  const input = c.inputYears.map((y, i) => rec(y, { totalIncome: 50000 * (i + 1), totalTax: 5000 * (i + 1) }));
  const r = deriveReport(input, { selectedYears: c.selectedYears });
  ok(r.selected.length === e.trendYearCount && r.trend.first.year === e.firstYear && r.trend.last.year === e.lastYear, "filter-to-one-year: one selected year (2025)");
  ok(r.trend.incomeCagr === e.incomeCagr, "filter-to-one-year: no CAGR");
  ok(r.cards[0].comparison === e.priorSelectedYear, "filter-to-one-year: no prior-selected-year comparison");
  ok(show(r.cards.map((x) => x.year)) === show(e.insightYearOrder), "filter-to-one-year: Insights shows 2025 only");
  ok(show(r.selectedYears) === show(e.reportYearsDefault), "filter-to-one-year: default report scope is [2025]");
  ok(!allReportText(r).includes(String(e.noNarrativeMentionOfExcludedYear)), "filter-to-one-year: no narrative mentions 2021", allReportText(r));
  ok(r.cards[0].caption === "Select another year to compare changes.", "filter-to-one-year: single-year caption", r.cards[0].caption);
  const none = deriveReport(input, { selectedYears: [] });
  ok(show(none.selectedYears) === "[2025]", "an empty selection keeps the newest year selected", show(none.selectedYears));
}
// single-record metric cases
for (const id of ["different-denominators", "taxable-zero-other-tax", "zero-total-income", "negative-total-income", "nr-not-double-counted"]) {
  const c = byId[id]; const e = c.expected;
  const m = calculateMetrics(rec(2025, c.record, c.record.formType ?? "1040"));
  for (const k of ["taxToIncome", "taxToTaxable", "incomeAfterTotalTax", "incomeAfterTotalTaxRatio", "agiMinusTaxableRatio"]) {
    if (k in e) ok(near(m[k], e[k]), `${id}: ${k} = ${e[k]}`, `got ${m[k]}`);
  }
  if ("hardError" in e) {
    const v = validateEntries(entries(2025, c.record.formType ?? "1040", c.record));
    ok(v.canAnalyze === !e.hardError, `${id}: ${e.hardError ? "blocks" : "allows"} analysis`, v.errors.map((x) => x.message).join(" | "));
  }
}
{
  const c = byId["nr-not-double-counted"];
  const v = validateEntries(entries(2024, "1040-NR", c.record));
  const r = deriveReport(v.records);
  const record = r.all[0];
  ok(record.values.treatyExempt === 10000 && record.values.necTax === 1000, "nr-not-double-counted: treaty-exempt income and NEC tax are carried through");
  ok(record.values.totalIncome === 50000 && record.values.totalTax === 7000, "nr-not-double-counted: line 9 and line 24 unchanged (nothing added twice)");
  ok(r.hasNR === c.expected.nrContextVisible, "nr-not-double-counted: NR context flagged for display");
}
for (const id of ["negative-taxable-block", "negative-tax-block"]) {
  const c = byId[id];
  const v = validateEntries(entries(2025, "1040", c.record));
  ok(v.canAnalyze === false && v.errors.length > 0, `${id}: hard error blocks analysis`, v.errors.map((x) => x.message).join(" | "));
  if ("pureFunctionTaxToTaxable" in c.expected) {
    const m = calculateMetrics(rec(2025, c.record));
    ok(m.taxToTaxable === null, `${id}: pure function returns no ratio for a nonpositive denominator`, m.taxToTaxable);
  }
}
// two-endpoint change cases
for (const id of ["zero-start", "negative-start", "zero-end", "small-positive-base"]) {
  const c = byId[id]; const e = c.expected;
  const ch = change(c.income[0], c.income[1]);
  const cagr = annualizedChange(c.income[0], c.income[1], c.years[1] - c.years[0]);
  if ("dollarChange" in e) ok(ch.dollarChange === e.dollarChange, `${id}: dollar change ${e.dollarChange}`, ch.dollarChange);
  if ("percentageChange" in e) ok(near(ch.percentChange, e.percentageChange), `${id}: percentage change ${e.percentageChange}`, ch.percentChange);
  ok(near(cagr, e.incomeCagr), `${id}: CAGR ${e.incomeCagr}`, cagr);
  const r = deriveReport(c.years.map((y, i) => rec(y, { totalIncome: c.income[i], agi: c.income[i], taxableIncome: Math.max(0, c.income[i]), totalTax: 0 })));
  if ("smallBaseContext" in e) ok(r.trend.smallBase === e.smallBaseContext, `${id}: small-base context note shown`);
  if (e.percentageChange === null) ok(/A percentage change is not shown because the starting amount was zero or negative\./.test(r.trend.summary), `${id}: summary explains the missing percentage`, r.trend.summary);
}
// deduction floor
{
  const c = byId["deduction-floor"]; const e = c.expected;
  const r = rec(2025, c.record);
  const m = calculateMetrics(r);
  ok(m.agiMinusTaxable === e.agiMinusTaxable, "deduction-floor: AGI − taxable income = $10,000", m.agiMinusTaxable);
  ok(near(m.agiMinusTaxableRatio, e.agiMinusTaxableRatio), "deduction-floor: as share of total income 83.33%", m.agiMinusTaxableRatio);
  ok(!warningsFor(r).some((w) => w.fields.includes("totalDeductions")), "deduction-floor: no deduction mismatch warning (zero floor)", warningsFor(r).map((w) => w.message).join(" | "));
  ok(m.agiMinusTaxable !== c.record.reportedDeduction, "deduction-floor: the difference is not equated with the reported deduction");
}
// adjustments
{
  const missing = byId["missing-adjustments"], zero = byId["entered-zero-adjustments"];
  const w1 = warningsFor(rec(2025, missing.record));
  ok(!w1.some((w) => w.fields.includes("adjustments")) === !missing.expected.adjustmentReconciliationWarning, "missing-adjustments: blank adjustments are not treated as $0 (no warning)", w1.map((w) => w.message).join(" | "));
  ok(enteredMoney(missing.record.adjustments) === missing.expected.adjustmentsDisplay, `missing-adjustments: displayed as "${missing.expected.adjustmentsDisplay}"`);
  const w2 = warningsFor(rec(2025, zero.record));
  ok(w2.some((w) => w.fields.includes("adjustments")) === zero.expected.adjustmentReconciliationWarning, "entered-zero-adjustments: an entered $0 is reconciled (warning)", w2.map((w) => w.message).join(" | "));
  ok(w2.every((w) => w.year === 2025 && /^2025: /.test(w.message)), "warnings name the affected year");
}
// composition
{
  const c = byId["loss-composition"]; const e = c.expected;
  const comp = incomeComposition(c.record.components, c.record.totalIncome);
  ok(comp.positiveTotal === e.positiveTotal && comp.lossTotal === e.lossTotal && comp.componentSum === e.componentSum && comp.difference === e.difference, "loss-composition: positive $60,000 − losses $15,000 = $45,000, difference 0");
  const share = Object.fromEntries(comp.parts.map((p) => [p.key, p.share]));
  ok(share.wagesTotal === e.wagesShare && share.interest === e.interestShare && share.otherIncome === e.otherShare, "loss-composition: wages 100% of positive sources; missing interest and the loss have no share", show(share));
  ok(comp.complete === e.complete && comp.comparable === false, "loss-composition: incomplete details are not comparable across years");
  const none = incomeComposition(byId["missing-all-composition"].record.components, 50000);
  ok(none.positiveTotal === 0 && none.compositionAvailable === false && none.message === byId["missing-all-composition"].expected.message, "missing-all-composition: “Income details were not entered.”", none.message);
  const lossOnly = incomeComposition({ otherIncome: -5000, wagesTotal: 0 }, -5000);
  ok(lossOnly.message === "No positive income sources to chart." && lossOnly.parts.find((p) => p.key === "wagesTotal").share === null, "loss-only details: “No positive income sources to chart.”");
}
// rounding
{
  const c = byId["rounding-rate-change"]; const e = c.expected;
  const [a, b] = c.records.map((x) => {
    const r = rec(x.year, { totalIncome: x.totalIncome, totalTax: x.totalTax });
    return { ...r, metrics: calculateMetrics(r) };
  });
  const cmp = compareRecords(a, b);
  ok(near(cmp.taxToIncome.previous, e.priorRatio) && near(cmp.taxToIncome.current, e.currentRatio), "rounding-rate-change: unrounded ratios");
  ok(near(cmp.taxToIncome.deltaPoints, e.deltaPercentagePoints), "rounding-rate-change: delta from unrounded ratios (0.3359 points)", cmp.taxToIncome.deltaPoints);
  ok(percentagePoints(cmp.taxToIncome.deltaPoints) === e.deltaDisplay, `rounding-rate-change: displayed "${e.deltaDisplay}"`, percentagePoints(cmp.taxToIncome.deltaPoints));
}
{
  const c = byId["rounding-share"]; const e = c.expected;
  const comp = incomeComposition({ wagesTotal: c.positiveAmounts[0], interest: c.positiveAmounts[1] }, 10000);
  const shares = comp.parts.filter((p) => p.share != null).map((p) => p.share);
  ok(near(shares[0], e.exactShares[0]) && near(shares[1], e.exactShares[1]), "rounding-share: exact shares 0.9996 / 0.0004");
  ok(sharePct(shares[0]) !== "100%" && sharePct(shares[0]) !== "100.0%", "rounding-share: no false 100% sole-source display", sharePct(shares[0]));
  ok(sharePct(shares[0]) !== "99.9%", "rounding-share: not truncated to 99.9%", sharePct(shares[0]));
  ok(sharePctExact(shares[0]) === "99.96%" && sharePct(shares[1]) === "<0.1%", "rounding-share: exact view 99.96%, tiny share “<0.1%”", `${sharePctExact(shares[0])} | ${sharePct(shares[1])}`);
}

// ─────────────────────────────── FORM MAP ───────────────────────────────
section("FORM MAP — src/data/returnLineMap.js equals the verified fixture");
ok(show(SUPPORTED_TAX_YEARS) === show(MAP.supportedTaxYears), "supported tax years are exactly 2021–2025", show(SUPPORTED_TAX_YEARS));
ok(RETURN_LINE_MAPS.length === 10 && MAP.maps.length === 10, "10 year/form maps");
for (const m of MAP.maps) {
  const mine = RETURN_LINE_MAPS.find((x) => x.year === m.year && x.formType === m.formType);
  ok(mine && show(mine.lines) === show(m.lines) && show(mine.line9Components) === show(m.line9Components), `${m.year} ${m.formType}: lines and line-9 components match`);
}
{
  const src = readFileSync(new URL("../src/data/returnLineMap.js", import.meta.url), "utf8");
  ok(!/new Date|Date\.now|getFullYear/.test(src), "the supported-year registry does not read the clock");
  const f21 = fieldsFor(2021, "1040", "income").map((f) => `${f.key}:${f.line}`);
  const f22 = fieldsFor(2022, "1040", "income").map((f) => `${f.key}:${f.line}`);
  const nr21 = fieldsFor(2021, "1040-NR", "income").map((f) => `${f.key}:${f.line}`);
  ok(f21.includes("wagesTotal:1") && f22.includes("wagesTotal:1z") && !f22.some((x) => x.endsWith(":1a")), "resident 2021 wages on line 1; 2022 on 1z; line 1a is never a separate input", `${f21.join(" ")} / ${f22.join(" ")}`);
  ok(nr21.includes("wagesTotal:1a") && nr21.includes("taxableScholarships:1b") && nr21.includes("treatyExempt:1c"), "NR 2021: wages 1a, scholarships 1b, treaty-exempt 1c", nr21.join(" "));
  ok(!fieldsFor(2024, "1040-NR", "income").some((f) => f.key === "socialSecurityTaxable"), "taxable Social Security is not an NR line-9 component");
  const d25 = fieldsFor(2025, "1040", "deductions").map((f) => `${f.key}:${f.line}`);
  const dnr25 = fieldsFor(2025, "1040-NR", "deductions").map((f) => `${f.key}:${f.line}`);
  ok(d25.includes("reportedDeduction:12e") && d25.includes("qbiDeduction:13a") && d25.includes("additionalDeductions:13b"), "2025 resident: 12e, 13a, 13b", d25.join(" "));
  ok(dnr25.includes("reportedDeduction:12") && dnr25.includes("qbiDeduction:13a") && dnr25.includes("additionalDeductions:13c"), "2025 NR: 12, 13a, 13c", dnr25.join(" "));
  ok(fieldsFor(2025, "1040", "required").find((f) => f.key === "agi").line === "11a", "2025 AGI is line 11a");
  ok(/11b repeats the same amount/.test(fieldsFor(2025, "1040", "required").find((f) => f.key === "agi").help), "2025 AGI help recognizes line 11b as the repeated figure");
}

// ─────────────────────────────── SAMPLE DATA ───────────────────────────────
section("SAMPLES — all 35 records equal demo-corrections.json and reconcile");
{
  let n = 0;
  for (const c of DEMOS.cases) {
    const mine = DEMO_CASES.find((d) => d.id === c.id);
    // Display labels use a colon where the supplied fixture has an em dash (punctuation only).
    const displayLabel = c.label.replace(" — ", ": ");
    ok(!!mine && mine.label === displayLabel, `${c.id}: present, label "${displayLabel}"`);
    for (const y of c.years) {
      n++;
      const my = mine?.years.find((x) => x.year === y.year);
      ok(my && my.formType === y.formType && show(my.fields) === show(y.fields), `${c.id} ${y.year} ${y.formType}: fields match the fixture`);
      const f = y.fields;
      const keys = RETURN_LINE_MAPS.find((m) => m.year === y.year && m.formType === y.formType).line9Components;
      const sum = keys.reduce((s, k) => s + (f[k] ?? 0), 0);
      const pieces = ["reportedDeduction", "charitableDeduction2021", "qbiDeduction", "additionalDeductions"].reduce((s, k) => s + (f[k] ?? 0), 0);
      const recon = sum === f.totalIncome && f.totalIncome - f.adjustments === f.agi && pieces === f.totalDeductions && Math.max(0, f.agi - f.totalDeductions) === f.taxableIncome;
      ok(recon, `${c.id} ${y.year}: line-9 components, AGI, line 14 and line 15 reconcile`, show({ sum, ti: f.totalIncome, pieces, td: f.totalDeductions }));
    }
    const v = validateEntries(demoEntries(c.id));
    ok(v.canAnalyze && v.warnings.length === 0, `${c.id}: wizard entries validate with no warnings`, [...v.errors, ...v.warnings].map((x) => x.message).join(" | "));
    ok(!JSON.stringify(mine?.assumptions ?? []).match(/no qualified business income deduction in every case/i) && mine.note.length > 20, `${c.id}: visible sample note present`);
  }
  ok(n === 35, "35 year records checked", n);
  const r = DEMO_CASES.find((d) => d.id === "retiree").years.find((y) => y.year === 2025).fields;
  ok(r.socialSecurityTaxable === 9813 && r.agi === 38563 && r.reportedDeduction === 17750 && r.additionalDeductions === 6000 && r.taxableIncome === 14813 && r.totalTax === 1205, "retiree 2025: 6b $9,813, AGI $38,563, deduction $17,750, Schedule 1-A $6,000, taxable $14,813, tax $1,205");
  const fr = DEMO_CASES.find((d) => d.id === "freelancer").years.find((y) => y.year === 2025);
  ok(fr.fields.adjustments === 6005 && fr.fields.qbiDeduction === 12673 && fr.fields.taxableIncome === 50692 && fr.fields.totalTax === 18073 && fr.sampleMetadata.otherTaxes === 12010, "freelancer 2025: SE tax $12,010, adjustment $6,005, QBI $12,673, taxable $50,692, line 24 $18,073");
  const unchanged = { "w2-employee": [5159, 5600, 5763, 6235, 6954], "working-family": [923, 0, 0, 0, 0], "equity-comp": [20391, 22199, 36191, 24237, 25562] };
  for (const [id, taxes] of Object.entries(unchanged)) {
    ok(show(DEMO_CASES.find((d) => d.id === id).years.map((y) => y.fields.totalTax)) === show(taxes), `${id}: original line 24 amounts kept`);
  }
  ok(DEMO_CASES.every((c) => c.years.every((y) => y.year >= 2021 && y.year <= 2025)) && DEMO_CASES.every((c) => show(c.years.map((y) => y.year)) === "[2021,2022,2023,2024,2025]"), "every sample is pinned to tax years 2021–2025");
}

section("SAMPLES — supplied IRS Tax Table rows");
{
  for (const row of ROWS) {
    const ok1 = ["single", "hoh"].every((st) => taxTableTax(row.lower_inclusive, row.year, st) === row[st] && taxTableTax(row.upper_exclusive - 1, row.year, st) === row[st]);
    ok(ok1, `${row.year} $${row.lower_inclusive.toLocaleString()}–$${row.upper_exclusive.toLocaleString()} (p. ${row.pdf_page}): Single ${row.single}, HoH ${row.hoh}`);
  }
  // Every Tax Table lookup recorded in the fixture's calculation audit uses one of these rows.
  let used = 0, missing = [];
  for (const c of DEMOS.cases) for (const y of c.years) {
    const walk = (o) => {
      if (!o || typeof o !== "object") return;
      if (o.method === "IRS Tax Table") {
        used++;
        const row = ROWS.find((r) => r.year === y.year && r.lower_inclusive === o.lower_inclusive);
        if (!row || row[o.column] !== o.tax || !(o.input >= row.lower_inclusive && o.input < row.upper_exclusive)) missing.push(`${c.id} ${y.year} ${o.input}`);
      }
      for (const v of Object.values(o)) walk(v);
    };
    walk(y.calculationAudit);
  }
  ok(used > 0 && missing.length === 0, `${used} Tax Table lookups in the sample audit match a supplied IRS row`, missing.join(", "));
}

section("COMPOSITION SUMMARY — loss table data comes from structured metrics");
{
  const rental = deriveReport(validateEntries(demoEntries("re-investor")).records);
  const rows = rental.selected.map(compositionSummary).filter((s) => s.hasLoss).map((s) => [s.year, s.positiveTotal, s.signedLoss, s.enteredTotal]);
  ok(show(rows) === show([[2022, 98600, -8000, 90600], [2023, 101700, -15000, 86700], [2024, 104800, -6000, 98800]]), "rental: exact loss rows (positive, −loss, entered line 9)", show(rows));
  const w2 = deriveReport(validateEntries(demoEntries("w2-employee")).records);
  ok(w2.selected.every((r) => !compositionSummary(r).hasLoss), "W-2: no year has a loss row");
  const mixed = compositionSummary({ year: 2025, formType: "1040", metrics: calculateMetrics(rec(2025, { totalIncome: 47000, wagesTotal: 50000, capitalGains: -2000, otherIncome: -1000 })) });
  ok(mixed.signedLoss === -3000 && mixed.losses.length === 2 && mixed.losses.map((l) => l.amount).join() === "-2000,-1000", "mixed losses: −$3,000 total, both sources kept with their own amounts");
  ok(mixed.statusNotes.some((n) => /^Not entered: /.test(n)) && mixed.reconciles, "missing components stay in the status notes; reconciled totals add no difference note");
  const off = compositionSummary({ year: 2025, formType: "1040", metrics: calculateMetrics(rec(2025, { totalIncome: 60000, wagesTotal: 50000, otherIncome: -5000 })) });
  ok(off.enteredTotal === 60000 && off.componentSum === 45000 && off.statusNotes.some((n) => /a difference of \$15,000/.test(n)), "mismatch: entered line 9 kept ($60,000), component sum $45,000, difference stated");
  ok(compositionPrintLine(off) === "Positive sources $50,000 · losses −$5,000 (Additional income from Schedule 1 −$5,000) · total income (line 9) $60,000.", "print line uses entered line 9, never the component sum", compositionPrintLine(off));
  const negOnly = compositionSummary({ year: 2025, formType: "1040", metrics: calculateMetrics(rec(2025, { totalIncome: -5000, wagesTotal: 0, otherIncome: -5000 })) });
  ok(!negOnly.compositionAvailable && negOnly.hasLoss && negOnly.positiveTotal === 0, "negative-only: no chartable shares, loss still reported");
  const none = compositionSummary({ year: 2025, formType: "1040", metrics: calculateMetrics(rec(2025, { totalIncome: 50000 })) });
  ok(!none.anyEntered && none.statusNotes.length === 0 && compositionPrintLine(none) === null, "no details entered: no loss line and no invented notes");
}

section("BRAND — title, favicon and visible punctuation");
{
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const svg = readFileSync(new URL("../public/favicon.svg", import.meta.url), "utf8");
  ok(/<title>TaxToBook \| Financial Story Report<\/title>/.test(html), "browser-tab title “TaxToBook | Financial Story Report”");
  ok(/href="\/favicon\.svg\?v=[\w-]+"/.test(html), "favicon URL is versioned");
  ok(/fill="#8BD4A8"[^>]*>TB</.test(svg) && /fill="#0a0c0f"/.test(svg) && !/#c8f135/i.test(svg), "favicon: same black square and TB letterforms, letters mint #8BD4A8");
  const sources = ["components/charts.jsx", "components/Pages.jsx", "components/ReportPrint.jsx", "components/Dashboard.jsx", "components/Entry.jsx", "content/reportCopy.js", "content/glossary.js", "data/demoCases.js", "utils/deriveReport.js", "utils/compositionText.js"]
    .map((f) => readFileSync(new URL(`../src/${f}`, import.meta.url), "utf8").split("\n").filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join("\n"));
  const stray = sources.flatMap((s) => s.match(/[^\n]{0,40}\S —(?! \()[^\n]{0,30}/g) ?? []);
  ok(stray.length === 0, "no punctuation em dashes in visible copy (the “—” marker for unavailable values is kept)", stray.slice(0, 3).join(" || "));
}

section("CHART LABELS — final-value labels never collide (shared IncomeChart layout)");
{
  const step = END_LABEL.boxHeight + END_LABEL.gap;
  const gapOk = (placed) => {
    const ys = placed.map((p) => p.labelY).sort((a, b) => a - b);
    return ys.every((y, i) => i === 0 || y - ys[i - 1] >= step - 1e-9);
  };
  const same = placeEndLabels([{ key: "a", y: 120 }, { key: "b", y: 120 }], { top: 10, bottom: 230 });
  ok(gapOk(same) && same.every((p) => p.displaced), "identical endpoints (e.g. $0 total tax): both labels kept, ≥ 6px apart, both marked displaced (connector)", JSON.stringify(same));
  ok(Math.abs((same[0].labelY + same[1].labelY) / 2 - 120) < 1e-9, "identical endpoints: labels spread evenly around the shared point");
  const close = placeEndLabels([{ key: "a", y: 100 }, { key: "b", y: 107 }], { top: 10, bottom: 230 });
  ok(gapOk(close) && close[0].labelY < close[1].labelY, "close endpoints: separated and kept in data order (higher point, higher label)", JSON.stringify(close));
  const far = placeEndLabels([{ key: "a", y: 40 }, { key: "b", y: 150 }], { top: 10, bottom: 230 });
  ok(far.every((p) => !p.displaced && p.labelY === p.y), "distant endpoints: each label stays level with its point, no connector");
  const atTop = placeEndLabels([{ key: "a", y: 2 }, { key: "b", y: 4 }], { top: 10, bottom: 230 });
  ok(gapOk(atTop) && atTop.every((p) => p.labelY >= 10), "endpoints at the top edge: labels stay inside the chart");
  const atBottom = placeEndLabels([{ key: "a", y: 229 }, { key: "b", y: 230 }], { top: 10, bottom: 230 });
  ok(gapOk(atBottom) && atBottom.every((p) => p.labelY <= 230), "endpoints at the bottom edge: labels stay above the axis");
  let worst = Infinity, outside = 0;
  let seed = 20261127;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  for (let n = 0; n < 5000; n++) {
    const items = [{ key: "a", y: 10 + rnd() * 220 }, { key: "b", y: 10 + rnd() * 220 }];
    if (n % 4 === 0) items[1].y = items[0].y; // identical values
    const p = placeEndLabels(items, { top: 10, bottom: 230 });
    worst = Math.min(worst, Math.abs(p[0].labelY - p[1].labelY) - END_LABEL.boxHeight);
    outside += p.filter((q) => q.labelY < 10 - 1e-9 || q.labelY > 230 + 1e-9).length;
  }
  ok(worst >= END_LABEL.gap - 1e-9 && outside === 0, `5,000 seeded endpoint pairs: smallest space between label boxes ${worst.toFixed(2)}px (≥ 6px), none outside the chart`);
  const texts = ["$85,120", "$67,047", "$9,876,543,210.55", "−$12,345,678.90"];
  ok(texts.every((t) => gutterWidth([t]) >= textWidth(t) + END_LABEL.pointGap + END_LABEL.edgePadding), "label gutter is sized from the formatted amounts plus padding");
  ok(gutterWidth(["$9,876,543,210.55"]) > gutterWidth(["$85,120"]), "large amounts widen the gutter");
  ok(END_LABEL.fontSize >= 13 && END_LABEL.gap >= 6, "label font stays at least 13px; minimum box gap 6px");
}

section("CHART AXIS and BAR LABELS — audit 2026-12-07 F-1 / F-2");
{
  // F-1: one year (or flat lines) gave a near-zero axis range whose "$30K" labels repeated.
  const axisProblems = (values) => {
    const a = moneyAxis(values);
    const labels = a.ticks.map(a.format);
    const vs = values.filter((v) => v != null);
    const p = [];
    if (new Set(labels).size !== labels.length) p.push(`repeated labels ${labels.join(" ")}`);
    if (a.ticks.length < 3) p.push(`${a.ticks.length} ticks`);
    if (Math.min(...vs) < a.domain[0] || Math.max(...vs) > a.domain[1]) p.push(`domain ${a.domain} misses a value`);
    if (Math.min(...vs) >= 0 && a.domain[0] < 0) p.push("negative range for nonnegative values");
    if (a.domain[0] !== a.ticks[0] || a.domain[1] !== a.ticks.at(-1)) p.push("ticks do not span the domain");
    return p;
  };
  for (const v of [[30000, 30000], [40000, 40000], [40000, 39999], [0, 0], [-500, -500], [1e6, 1e6], [9876543210.55, 9876543210.55], [30000, 30000, 40000, 39999], [85120, 76779, 65000, 52000]]) {
    ok(axisProblems(v).length === 0, `money axis ${show(v)}: distinct labels, covers every value`, axisProblems(v).join("; "));
  }
  const one = moneyAxis([30000, 30000]);
  ok(show(one.ticks.map(one.format)) === show(["$28K", "$29K", "$30K", "$31K", "$32K"]), "one year at $30,000: $28K … $32K", one.ticks.map(one.format).join(" "));
  const m = moneyAxis([1e6, 1e6]);
  ok(m.ticks.map(m.format).every((t, i) => Math.abs(Number(t.replace(/[^\d.]/g, "")) * (t.endsWith("M") ? 1e6 : 1e3) - m.ticks[i]) < 1e-6), "axis labels state their tick value exactly ($1.05M, not $1.1M)", m.ticks.map(m.format).join(" "));
  let bad = 0, seed = 7;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  for (let i = 0; i < 3000; i++) {
    const base = (rnd() - 0.2) * 10 ** (1 + Math.floor(rnd() * 8));
    const vals = Array.from({ length: 2 + Math.floor(rnd() * 8) }, () => Math.round(base + (rnd() - 0.5) * Math.abs(base) * (rnd() < 0.5 ? 0.001 : 0.5)));
    if (axisProblems(vals).length) bad++;
  }
  ok(bad === 0, "3,000 seeded value sets (flat, nearly flat, spread, negative): distinct axis labels covering every value", `${bad} failed`);
  for (const id of DEMO_CASES.map((c) => c.id)) {
    const recs = validateEntries(demoEntries(id)).records;
    const rows = deriveReport(recs, { selectedYears: recs.map((r) => r.year) }).chartRows;
    const singles = rows.map((r) => [r.totalIncome, r.incomeAfterTotalTax]);
    const probs = [axisProblems(rows.flatMap((r) => [r.totalIncome, r.incomeAfterTotalTax])), ...singles.map(axisProblems)].flat();
    ok(probs.length === 0, `sample ${id}: all years and each single year give distinct axis labels`, probs.join("; "));
  }
  // F-2: a true 0% bar had no label (looked unavailable) while a tiny ratio was labelled "0.0%".
  ok(barPctLabel(0) === "0%" && barPctLabel(0.0025) === "<0.1%" && barPctLabel(0.005) === "<0.1%" && barPctLabel(0.05) === "0.1%" && barPctLabel(9.87) === "9.9%" && barPctLabel(null) === null, "bar labels: 0 → 0%, 0.0025 → <0.1%, 9.87 → 9.9%, unavailable → no label");
  let zeroish = 0;
  for (let i = 1; i <= 2000; i++) if (barPctLabel(i / 40000) === "0.0%" || barPctLabel(i / 40000) === "0%") zeroish++;
  ok(zeroish === 0, "no positive ratio is ever labelled as zero");
}

section("INPUT — signed and nonnegative fields");
{
  const base = { totalIncome: "-10,000", agi: "-10,000", taxableIncome: "0", totalTax: "500", otherIncome: "-12,000", wagesTotal: "2,000" };
  ok(validateEntries(entries(2025, "1040", base)).canAnalyze, "a genuine loss year (negative line 9, AGI and other income) is valid");
  for (const [k, v] of [["interest", "-5"], ["dividends", "-5"], ["adjustments", "-5"], ["reportedDeduction", "-1"], ["pensionTaxable", "-1"], ["wagesTotal", "-1"]]) {
    ok(!validateEntries(entries(2025, "1040", { ...base, [k]: v })).canAnalyze, `negative ${k} blocks analysis`);
  }
  ok(!validateEntries(entries(2025, "1040", { ...base, interest: "12abc" })).canAnalyze, "a malformed optional amount blocks analysis (not silently ignored)");
  ok(!validateEntries({ years: [2026], forms: { 2026: "1040" }, data: { 2026: base } }).canAnalyze, "an unsupported year (2026) is rejected");
  ok(!validateEntries({ years: [2025, 2025], forms: { 2025: "1040" }, data: { 2025: base } }).canAnalyze, "a duplicate year is rejected");
  const capLoss = warningsFor(rec(2025, { totalIncome: 40000, capitalGains: -5000 }));
  ok(capLoss.some((w) => /after any applicable loss limit/.test(w.message)), "a capital loss over $3,000 asks to check the return line (not capped)");
  ok(money(-15000) === "−$15,000" && money(1234.5) === "$1,234.50", "money format: minus sign and cents only when entered");
  ok(INCOME_COMPONENT_KEYS.length === 9, "nine possible line-9 components");
}

console.log(`\n${"═".repeat(60)}\nREGRESSION RESULTS: ${pass} passed, ${fail} failed\n${"═".repeat(60)}`);
process.exit(fail ? 1 : 0);
