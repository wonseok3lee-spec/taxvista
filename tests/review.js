#!/usr/bin/env node
// tests/review.js — independent review of the 35 fictional sample records in src/data/demoCases.js.
//
//   node tests/review.js        exit code 1 if any sample figure differs from the independent result
//
// Every amount is recomputed here from the sample's stated assumptions with tests/reference-tax.js
// (IRS Tax Table rows, rate schedules and thresholds read from IRS publications), never from app code:
//   • standard deduction for the filing status, including the age-65 addition where stated;
//   • taxable Social Security from gross benefits (single-filer worksheet under the stated facts);
//   • self-employment tax, its deductible half, and the simplified QBI deduction (Form 8995);
//   • tax: Tax Table under $100,000, rate schedule at or above; the qualified-dividend / capital-gain
//     worksheet (ordinary portion from the Tax Table, smaller of the two branches);
//   • child tax credit applied on line 19 (2022 onward), Net Investment Income Tax;
//   • line 24 = tax − nonrefundable credits + other taxes, rounded half up.
// It also checks every sample report for the wording rules (tests/wording.js).
//
// Scope: these are checks of the fictional samples only. The app never applies tax logic to a
// user's figures; it summarizes what the user copies from a filed return.

import { DEMO_CASES } from "../src/data/demoCases.js";
import { validateEntries } from "../src/utils/validateReturn.js";
import { deriveReport } from "../src/utils/deriveReport.js";
import { demoEntries } from "../src/data/demoCases.js";
import { PARAMS, paramsFor, scheduleTax, taxTableTax, seTax, childTaxCredit } from "./reference-tax.js";
import { wordingProblems } from "./wording.js";

// Facts stated in the sample assumptions that the records themselves do not carry.
const AGE_65_FROM = { retiree: 2023 };
const CHILD_AGES_END_2021 = { "working-family": [4, 8, 11] };
const SCHEDULE_C = { freelancer: true }; // line 8 is Schedule C net profit
const NIIT_THRESHOLD_SINGLE = 200000; // IRS Topic 559
const SENIOR_DEDUCTION_2025 = 6000;   // Schedule 1-A, full amount under the stated eligibility

const halfUp = (x) => Math.floor(x + 0.5 + 1e-9);
const fmt = (v) => (v == null ? "—" : "$" + Math.round(v).toLocaleString("en-US"));

let pass = 0, fail = 0;
const ok = (cond, label, detail = "") => {
  if (cond) pass++;
  else { fail++; console.log(`  ✗ ${label}${detail ? ` — ${detail}` : ""}`); }
};

/** Tax on ordinary taxable income: Tax Table below $100,000, rate schedule at or above. */
function ordinaryTax(x, year, status) {
  if (x <= 0) return 0;
  return x < 100000 ? taxTableTax(x, year, status) : scheduleTax(x, year, status);
}

/** Qualified Dividends and Capital Gain Tax Worksheet (single filer thresholds). */
function worksheetTax(taxable, preferential, year, status) {
  const pref = Math.max(0, Math.min(preferential, taxable));
  const allOrdinary = ordinaryTax(taxable, year, status);
  if (pref <= 0) return { tax: allOrdinary, branch: "ordinary" };
  if (status !== "single") throw new Error(`preferential worksheet thresholds for ${status} are not in the reference`);
  const p = PARAMS[year];
  const ord = taxable - pref;
  const at0 = Math.max(0, Math.min(taxable, p.cgZeroRateMax) - ord);
  const at15 = Math.max(0, Math.min(taxable, p.cg15RateMax) - ord - at0);
  const at20 = pref - at0 - at15;
  const withRates = ordinaryTax(ord, year, status) + at15 * 0.15 + at20 * 0.2;
  return withRates < allOrdinary ? { tax: withRates, branch: "preferential" } : { tax: allOrdinary, branch: "ordinary" };
}

/** Taxable Social Security, single filer, under the simplified facts stated for the sample. */
function taxableSocialSecurity(gross, otherIncome) {
  const combined = otherIncome + 0.5 * gross;
  if (combined <= 25000) return 0;
  if (combined <= 34000) return Math.min(0.5 * gross, 0.5 * (combined - 25000));
  return Math.min(0.85 * gross, 0.85 * (combined - 34000) + Math.min(4500, 0.5 * gross));
}

const rows = [];
for (const c of DEMO_CASES) {
  for (const y of c.years) {
    const f = y.fields, md = y.sampleMetadata, year = y.year, status = md.filingStatus;
    const label = `${c.id} ${year}`;
    const nr = y.formType === "1040-NR";

    // Deduction
    if (md.deductionType === "standard") {
      const age = AGE_65_FROM[c.id] != null && year >= AGE_65_FROM[c.id] ? PARAMS[year].stdDeductionAgedUnmarriedAddl : 0;
      ok(f.reportedDeduction === paramsFor(year, status).stdDeduction + age, `${label}: standard deduction`, `${f.reportedDeduction} vs ${paramsFor(year, status).stdDeduction + age}`);
    } else ok(nr && f.reportedDeduction === 0, `${label}: no deduction on the NR wages-only return`);
    if (f.additionalDeductions) ok(year === 2025 && c.id === "retiree" && f.additionalDeductions === SENIOR_DEDUCTION_2025, `${label}: Schedule 1-A senior deduction`);

    // Taxable Social Security
    if (md.socialSecurityGross > 0) {
      const expected = halfUp(taxableSocialSecurity(md.socialSecurityGross, f.totalIncome - f.socialSecurityTaxable));
      ok(f.socialSecurityTaxable === expected, `${label}: taxable Social Security (line 6b)`, `${f.socialSecurityTaxable} vs ${expected}`);
    }

    // Self-employment tax, adjustment and QBI
    let otherTaxes = 0;
    if (SCHEDULE_C[c.id] && f.otherIncome > 0) {
      const se = seTax(f.otherIncome, f.wagesTotal, year);
      const seRounded = halfUp(se.total);
      ok(seRounded === md.otherTaxes, `${label}: self-employment tax`, `${seRounded} vs ${md.otherTaxes}`);
      ok(f.adjustments === halfUp(seRounded / 2), `${label}: deductible half of SE tax`, `${f.adjustments} vs ${halfUp(seRounded / 2)}`);
      const qbi = halfUp(Math.min(0.2 * (f.otherIncome - f.adjustments), 0.2 * (f.agi - f.reportedDeduction - Math.max(0, md.netLongTermCapitalGain) - md.qualifiedDividends)));
      ok(f.qbiDeduction === qbi, `${label}: QBI deduction`, `${f.qbiDeduction} vs ${qbi}`);
      otherTaxes += seRounded;
    } else ok((f.qbiDeduction ?? 0) === 0, `${label}: no QBI deduction under the stated facts`);

    // NIIT
    const nii = (f.interest ?? 0) + (f.dividends ?? 0) + Math.max(0, f.capitalGains ?? 0);
    if (f.agi > NIIT_THRESHOLD_SINGLE) {
      const niit = halfUp(0.038 * Math.min(nii, f.agi - NIIT_THRESHOLD_SINGLE));
      otherTaxes += niit;
      ok(c.id === "equity-comp" && year === 2023 && niit === 794, `${label}: Net Investment Income Tax $794`, niit);
    }
    ok(otherTaxes === md.otherTaxes, `${label}: other taxes in line 24`, `${otherTaxes} vs ${md.otherTaxes}`);

    // Income tax and credits
    const pref = (md.qualifiedDividends ?? 0) + Math.max(0, md.netLongTermCapitalGain ?? 0);
    const ws = worksheetTax(f.taxableIncome, pref, year, status);
    const taxBefore = halfUp(ws.tax);
    ok(taxBefore === md.taxBeforeCredits, `${label}: tax before credits (${ws.branch})`, `${taxBefore} vs ${md.taxBeforeCredits}`);
    let credits = 0;
    if (CHILD_AGES_END_2021[c.id]) {
      const ages = CHILD_AGES_END_2021[c.id].map((a) => a + (year - 2021));
      credits = childTaxCredit(year, ages, taxBefore).appliedOnLine19;
    }
    ok(credits === md.nonrefundableCredits, `${label}: nonrefundable credits on line 19`, `${credits} vs ${md.nonrefundableCredits}`);
    const line24 = Math.max(0, taxBefore - credits) + otherTaxes;
    ok(line24 === f.totalTax, `${label}: line 24 recomputed exactly`, `${line24} vs ${f.totalTax}`);
    rows.push({ label, form: y.formType, taxable: f.taxableIncome, branch: ws.branch, taxBefore, credits, otherTaxes, line24, entered: f.totalTax });
  }
  // Report wording for the whole sample.
  const r = deriveReport(validateEntries(demoEntries(c.id)).records);
  const text = [r.trend.summary, ...r.cards.flatMap((k) => [k.caption, ...k.sentences, k.basisNote]), c.note, ...c.assumptions].filter(Boolean).join("\n");
  const problems = wordingProblems(text);
  ok(problems.length === 0, `${c.id}: sentences and assumptions follow the wording rules`, problems.slice(0, 3).join(" || "));
}

console.log("Sample records — line 24 recomputed independently\n");
console.log("record                 form      taxable    method        before  credits  other   line 24  entered");
for (const r of rows) {
  console.log(`${r.label.padEnd(22)} ${r.form.padEnd(8)} ${fmt(r.taxable).padStart(9)}  ${r.branch.padEnd(12)} ${fmt(r.taxBefore).padStart(8)} ${fmt(r.credits).padStart(8)} ${fmt(r.otherTaxes).padStart(6)} ${fmt(r.line24).padStart(8)} ${fmt(r.entered).padStart(8)}${r.line24 === r.entered ? "" : "  ✗"}`);
}
console.log(`\n${"═".repeat(60)}\nSAMPLE REVIEW: ${pass} passed, ${fail} failed (${rows.length} records)\n${"═".repeat(60)}`);
process.exit(fail ? 1 : 0);
