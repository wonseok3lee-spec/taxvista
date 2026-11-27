#!/usr/bin/env node
// tests/run_synthetic_tests.js — eight synthetic multi-year scenarios (tests/synthetic_scenarios.json)
// run through the production calculation and report modules.
//
//   node tests/run_synthetic_tests.js      exit code 1 if any check fails
//
// Expected values are computed here from each scenario's own figures with the formulas in CLAUDE.md
// (Section 2), never from the code under test. Each scenario is also run with only its first, middle
// and last years, so annualized change is checked over elapsed calendar years.

import { readFileSync } from "node:fs";
import { deriveReport } from "../src/utils/deriveReport.js";
import { pct, money, percentagePoints } from "../src/utils/format.js";

const scenarios = JSON.parse(readFileSync(new URL("./synthetic_scenarios.json", import.meta.url), "utf-8")).scenarios;

let pass = 0, fail = 0;
const ok = (cond, label, detail = "") => {
  if (cond) { pass++; console.log(`  ✓ ${label}`); }
  else { fail++; console.log(`  ✗ ${label}${detail ? ` — ${detail}` : ""}`); }
};
const near = (a, b, tol = 1e-12) => (a === null || b === null ? a === b : Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)));

function toRecords(s, years = s.years) {
  return years.map((y) => ({
    year: y.year,
    formType: s.formType,
    values: {
      totalIncome: y.income, agi: y.agi, taxableIncome: y.taxable, totalTax: y.tax,
      wagesTotal: y.wages ?? null, interest: y.interest ?? null, dividends: y.dividends ?? null,
      capitalGains: y.capitalGains ?? null, otherIncome: y.scheduleC ?? null,
      treatyExempt: s.formType === "1040-NR" ? (y.treatyExempt ?? null) : null,
      necTax: s.formType === "1040-NR" ? (y.necTax ?? null) : null,
    },
  }));
}

const cagr = (a, b, n) => (a > 0 && b > 0 && n > 0 ? (b / a) ** (1 / n) - 1 : null);

function checkReport(s, years, label) {
  const sorted = [...years].sort((a, b) => a.year - b.year);
  const input = toRecords(s, [...years].reverse()); // deliberately out of order
  const frozen = JSON.stringify(input);
  const r = deriveReport(input);
  const first = sorted[0], last = sorted[sorted.length - 1];
  const n = last.year - first.year;

  ok(JSON.stringify(input) === frozen, `${label}: input not mutated`);
  ok(JSON.stringify(r.cards.map((c) => c.year)) === JSON.stringify(sorted.map((y) => y.year).reverse()), `${label}: cards newest first`);
  ok(JSON.stringify(r.chartRows.map((c) => c.year)) === JSON.stringify(sorted.map((y) => y.year)), `${label}: chart rows oldest first`);
  ok(r.trend.elapsedYears === n, `${label}: ${n} elapsed calendar years`, r.trend.elapsedYears);
  ok(near(r.trend.incomeCagr, cagr(first.income, last.income, n)), `${label}: income CAGR over elapsed years`, `${r.trend.incomeCagr} vs ${cagr(first.income, last.income, n)}`);
  ok(near(r.trend.afterTaxCagr, cagr(first.income - first.tax, last.income - last.tax, n)), `${label}: after-total-tax CAGR`);
  const tti = (y) => (y.income > 0 ? y.tax / y.income : null);
  const expDelta = tti(first) != null && tti(last) != null ? (tti(last) - tti(first)) * 100 : null;
  ok(near(r.trend.taxToIncomeDeltaPoints, expDelta), `${label}: change in tax / total income, percentage points`);

  for (const y of sorted) {
    const m = r.all.find((x) => x.year === y.year).metrics;
    ok(near(m.taxToIncome, y.income > 0 ? y.tax / y.income : null)
      && near(m.taxToTaxable, y.taxable > 0 ? y.tax / y.taxable : null)
      && m.incomeAfterTotalTax === y.income - y.tax
      && near(m.agiMinusTaxableRatio, y.income > 0 ? (y.agi - y.taxable) / y.income : null),
    `${label} ${y.year}: ratios from their own denominators`);
  }

  // Card sentences restate the figures of the two years compared.
  for (let i = 1; i < sorted.length; i++) {
    const prev = sorted[i - 1], cur = sorted[i];
    const card = r.cards.find((c) => c.year === cur.year);
    const gap = cur.year - prev.year;
    ok(card.caption === (gap === 1 ? `Compared with ${prev.year}` : `Compared with ${prev.year} · ${gap}-year interval`), `${label} ${cur.year}: caption names ${prev.year}`, card.caption);
    const d = cur.income - prev.income;
    const income = card.sentences[0];
    if (prev.income > 0 && d !== 0) {
      ok(income === `Total income ${d > 0 ? "increased" : "decreased"} ${money(Math.abs(d))} (${pct(Math.abs(d) / prev.income)}) from ${prev.year}.`, `${label} ${cur.year}: income sentence`, income);
    }
    if (prev.income > 0 && cur.income > 0 && !(prev.tax === 0 && cur.tax === 0)) {
      const dp = (cur.tax / cur.income - prev.tax / prev.income) * 100;
      const expected = dp === 0
        ? `Total tax was ${pct(cur.tax / cur.income, 2)} of total income, unchanged from ${prev.year}.`
        : `Total tax was ${pct(cur.tax / cur.income, 2)} of total income, compared with ${pct(prev.tax / prev.income, 2)} in ${prev.year}; the change was ${percentagePoints(dp)}.`;
      ok(card.sentences[1] === expected, `${label} ${cur.year}: tax-ratio sentence`, card.sentences[1]);
    }
    ok(card.sentences.length <= 2, `${label} ${cur.year}: at most two comparison sentences`);
  }
  ok(r.cards[r.cards.length - 1].caption === "No earlier selected year to compare.", `${label}: earliest card has no comparison`);
  ok(r.hasNR === (s.formType === "1040-NR"), `${label}: Form 1040-NR context flagged`);
  return r;
}

for (const s of scenarios) {
  console.log(`\n${"═".repeat(60)}\nSCENARIO ${s.id}: ${s.name} (${s.formType})\n${"─".repeat(60)}`);
  checkReport(s, s.years, `${s.id}`);
  const ys = [...s.years].sort((a, b) => a.year - b.year);
  checkReport(s, [ys[0], ys[Math.floor(ys.length / 2)], ys[ys.length - 1]], `${s.id} (gap)`);
}

console.log(`\n${"═".repeat(60)}\nRESULTS: ${pass} passed, ${fail} failed\n${"═".repeat(60)}`);
process.exit(fail ? 1 : 0);
