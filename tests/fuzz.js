#!/usr/bin/env node
// tests/fuzz.js — deterministic, seeded robustness test of the production pipeline:
//   raw strings → parseMoney / validateEntries → calculateMetrics → deriveReport → sentences.
//
//   node tests/fuzz.js                 # default seed, 5,000 households + hand-written edge cases
//   node tests/fuzz.js --seed 42 --n 500
//
// Exit code 1 if any assertion fails. Expected values are recomputed from the generated input with
// the formulas in CLAUDE.md (Section 2), never read back from the code under test.
//
// Assertions
//   F1  no exception anywhere in the pipeline
//   F2  every number in the report is finite or null; no NaN / Infinity / undefined in any string
//   F3  each ratio is null exactly outside its domain (I > 0, Y > 0, A > 0, T ≥ 0)
//   F4  each ratio and difference equals the formula recomputed from the input
//   F5  composition: shares of entered nonnegative parts sum to 1 when positiveTotal > 0; losses and
//       missing parts have no share; componentSum = positiveTotal − lossTotal; difference = I − componentSum
//   F6  ordering: cards newest first, chart rows oldest first; input never mutated; shuffled input → same report
//   F7  annualized change uses elapsed calendar years; a selection with the same endpoints keeps it
//   F8  every comparison names the previous SELECTED year and the interval; never "prior year" / "YoY"
//   F9  no percentage change from a zero or negative starting amount
//   F10 wording rules (tests/wording.js) on every generated sentence and caption
//   F11 parser: valid formatted amounts round-trip exactly; malformed variants are rejected
//   F12 validation: negative amounts in nonnegative fields block analysis; signed fields allow losses

import { parseMoney } from "../src/utils/parseMoney.js";
import { validateEntries } from "../src/utils/validateReturn.js";
import { deriveReport } from "../src/utils/deriveReport.js";
import { lineMapFor, SUPPORTED_TAX_YEARS } from "../src/data/returnLineMap.js";
import { ALL_FIELD_KEYS, isSigned, fieldFor } from "../src/data/fields.js";
import { wordingProblems } from "./wording.js";

export const DEFAULT_SEED = 20261127;
export const DEFAULT_N = 5000;

const arg = (name, dflt) => { const i = process.argv.indexOf(name); return i > 0 ? Number(process.argv[i + 1]) : dflt; };

export function makeRng(seed) {
  let a = seed >>> 0;
  const next = () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    uniform: (lo, hi) => lo + next() * (hi - lo),
    chance: (p) => next() < p,
    pick: (arr) => arr[Math.floor(next() * arr.length)],
  };
}

export const PROFILES = ["zero-income", "low-wage", "middle-wage", "high-wage", "very-high", "investor", "capital-loss",
  "self-employed", "business-loss", "nr-only", "nr-transition", "retiree", "volatile", "flat", "sparse-details", "income-collapse"];

/** One generated household: { profile, records: [{ year, formType, values }] } (ascending). */
export function generateHousehold(rng) {
  const profile = rng.pick(PROFILES);
  const nYears = rng.int(1, 5);
  const pool = [...SUPPORTED_TAX_YEARS];
  const years = [];
  while (years.length < nYears) years.push(pool.splice(rng.int(0, pool.length - 1), 1)[0]);
  years.sort((a, b) => a - b);
  const cents = rng.chance(0.08);
  const money = (v) => (cents ? Math.round(v * 100) / 100 : Math.round(v));
  let level = { "zero-income": 0, "low-wage": rng.uniform(500, 30000), "very-high": rng.uniform(400000, 4000000), "high-wage": rng.uniform(120000, 400000) }[profile] ?? rng.uniform(8000, 220000);
  const records = years.map((year, i) => {
    if (i > 0) level *= profile === "volatile" ? rng.uniform(0.3, 2.5) : profile === "flat" ? rng.uniform(0.99, 1.01) : profile === "income-collapse" ? rng.uniform(0.2, 0.7) : rng.uniform(0.85, 1.3);
    if (profile === "zero-income" && rng.chance(0.6)) level = 0;
    const formType = profile === "nr-only" ? "1040-NR" : profile === "nr-transition" ? (i < nYears / 2 ? "1040-NR" : "1040") : rng.chance(0.07) ? "1040-NR" : "1040";
    const map = lineMapFor(year, formType);
    const v = Object.fromEntries(ALL_FIELD_KEYS.map((k) => [k, null]));
    // Components (only those on this year's form); some left blank.
    const comps = map.line9Components;
    const shares = {
      wagesTotal: profile === "self-employed" || profile === "retiree" ? rng.uniform(0, 0.3) : rng.uniform(0.5, 1),
      interest: rng.uniform(0, 0.03), dividends: rng.uniform(0, profile === "investor" ? 0.4 : 0.03),
      iraTaxable: profile === "retiree" ? rng.uniform(0, 0.3) : 0, pensionTaxable: profile === "retiree" ? rng.uniform(0, 0.5) : 0,
      socialSecurityTaxable: profile === "retiree" ? rng.uniform(0, 0.3) : 0, taxableScholarships: rng.uniform(0, 0.2),
      capitalGains: profile === "capital-loss" ? -rng.uniform(0, 0.05) : rng.uniform(0, profile === "investor" ? 0.6 : 0.05),
      otherIncome: profile === "business-loss" ? -rng.uniform(0.2, 1.6) : profile === "self-employed" ? rng.uniform(0.4, 1) : rng.uniform(-0.05, 0.1),
    };
    let sum = 0;
    const detailed = profile !== "sparse-details" || rng.chance(0.3);
    for (const k of comps) {
      if (!detailed || rng.chance(0.12)) continue;
      v[k] = money(Math.max(shares[k] > 0 || isSigned(k) ? shares[k] * level : 0, isSigned(k) ? -Infinity : 0));
      if (!isSigned(k)) v[k] = Math.max(0, v[k]);
      sum += v[k];
    }
    const I = detailed && rng.chance(0.85) ? money(sum) : money(level * rng.uniform(0.6, 1.2) * (profile === "business-loss" && rng.chance(0.5) ? -1 : 1));
    v.totalIncome = I;
    const adj = rng.chance(0.6) ? money(Math.max(0, I) * rng.uniform(0, 0.08)) : null;
    v.adjustments = adj;
    v.agi = money(I - (adj ?? (rng.chance(0.5) ? 0 : Math.max(0, I) * 0.02)));
    const ded = money(rng.pick([0, 12550, 12950, 13850, 14600, 15750, 23625, rng.uniform(0, 60000)]));
    if (rng.chance(0.6)) v.reportedDeduction = ded;
    if (fieldFor("qbiDeduction", year, formType) && rng.chance(0.2)) v.qbiDeduction = money(Math.max(0, v.agi) * rng.uniform(0, 0.1));
    if (fieldFor("additionalDeductions", year, formType) && rng.chance(0.2)) v.additionalDeductions = money(rng.uniform(0, 6000));
    const td = money(ded + (v.qbiDeduction ?? 0) + (v.additionalDeductions ?? 0));
    if (rng.chance(0.5)) v.totalDeductions = td;
    v.taxableIncome = money(Math.max(0, v.agi - td));
    const rate = rng.uniform(0, 0.3);
    v.totalTax = rng.chance(0.15) ? 0 : money(Math.max(0, v.taxableIncome) * rate + (profile === "self-employed" && rng.chance(0.5) ? Math.max(0, level) * 0.1 : 0));
    if (formType === "1040-NR") { v.treatyExempt = rng.chance(0.4) ? money(rng.uniform(0, 20000)) : null; v.necTax = rng.chance(0.3) ? money(rng.uniform(0, 3000)) : null; }
    for (const k of ALL_FIELD_KEYS) if (!fieldFor(k, year, formType)) v[k] = null;
    return { year, formType, values: v };
  });
  return { profile, records };
}

// Hand-written edge cases (each one a household).
const R = (year, values, formType = "1040") => ({ year, formType, values: { ...Object.fromEntries(ALL_FIELD_KEYS.map((k) => [k, null])), ...values } });
export const EDGE_CASES = [
  [R(2025, { totalIncome: 0, agi: 0, taxableIncome: 0, totalTax: 0 })],
  [R(2025, { totalIncome: 0, agi: 0, taxableIncome: 0, totalTax: 1000 })],
  [R(2025, { totalIncome: -28000, agi: -28000, taxableIncome: 0, totalTax: 0, wagesTotal: 12000, otherIncome: -40000 })],
  [R(2025, { totalIncome: 10000, agi: 10000, taxableIncome: 0, totalTax: 1400 })],
  [R(2021, { totalIncome: 50000, agi: 50000, taxableIncome: 40000, totalTax: 5000 }), R(2025, { totalIncome: 100000, agi: 100000, taxableIncome: 80000, totalTax: 10000 })],
  [R(2021, { totalIncome: 0, agi: 0, taxableIncome: 0, totalTax: 0 }), R(2025, { totalIncome: 50000, agi: 50000, taxableIncome: 35000, totalTax: 4000 })],
  [R(2021, { totalIncome: -10000, agi: -10000, taxableIncome: 0, totalTax: 0 }), R(2025, { totalIncome: 20000, agi: 20000, taxableIncome: 5000, totalTax: 500 })],
  [R(2021, { totalIncome: 50000, agi: 50000, taxableIncome: 35000, totalTax: 4000 }), R(2025, { totalIncome: 0, agi: 0, taxableIncome: 0, totalTax: 0 })],
  [R(2021, { totalIncome: 5000, agi: 5000, taxableIncome: 0, totalTax: 0 }), R(2025, { totalIncome: 10000, agi: 10000, taxableIncome: 0, totalTax: 0 })],
  [R(2024, { totalIncome: 65420, agi: 65420, taxableIncome: 50820, totalTax: 6235 }), R(2025, { totalIncome: 70480, agi: 70480, taxableIncome: 54730, totalTax: 6954 })],
  [R(2024, { totalIncome: 50000, agi: 50000, taxableIncome: 40000, totalTax: 5000 }), R(2025, { totalIncome: 50000, agi: 50000, taxableIncome: 40000, totalTax: 5000 })],
  [R(2024, { totalIncome: 100000, agi: 100000, taxableIncome: 80000, totalTax: 10000 }), R(2025, { totalIncome: 100001, agi: 100001, taxableIncome: 80000, totalTax: 10000 })],
  [R(2023, { totalIncome: 30000, agi: 30000, taxableIncome: 10000, totalTax: 0 }), R(2024, { totalIncome: 32000, agi: 32000, taxableIncome: 11000, totalTax: 0 })],
  [R(2025, { totalIncome: 10000, agi: 10000, taxableIncome: 2000, totalTax: 25000 })],
  [R(2025, { totalIncome: 45000, agi: 45000, taxableIncome: 30000, totalTax: 3000, wagesTotal: 60000, otherIncome: -15000 })],
  [R(2025, { totalIncome: 10000, agi: 10000, taxableIncome: 0, totalTax: 0, wagesTotal: 9996, interest: 4 })],
  [R(2025, { totalIncome: 12000, adjustments: 2000, agi: 10000, reportedDeduction: 15000, totalDeductions: 15000, taxableIncome: 0, totalTax: 1000 })],
  [R(2024, { totalIncome: 50000, agi: 50000, taxableIncome: 40000, totalTax: 7000, treatyExempt: 10000, necTax: 1000 }, "1040-NR")],
  [R(2023, { totalIncome: 62000, agi: 62000, taxableIncome: 62000, totalTax: 8953 }, "1040-NR"), R(2024, { totalIncome: 78350, agi: 78350, taxableIncome: 63750, totalTax: 9074 })],
  [R(2021, { totalIncome: 4000, agi: 4000, taxableIncome: 4000, totalTax: 403, wagesTotal: 4000, taxableScholarships: 0 }, "1040-NR")],
  [R(2025, { totalIncome: 9e12, agi: 9e12, taxableIncome: 9e12, totalTax: 3e12 })],
  [R(2025, { totalIncome: 0.01, agi: 0.01, taxableIncome: 0.01, totalTax: 0 })],
  [R(2025, { totalIncome: 1234.56, agi: 1234.56, taxableIncome: 0, totalTax: 0.01 })],
  [R(2021, { totalIncome: 80000, agi: 80000, taxableIncome: 60000, totalTax: 9000 }), R(2023, { totalIncome: 40000, agi: 40000, taxableIncome: 25000, totalTax: 2500 }), R(2025, { totalIncome: 80000, agi: 80000, taxableIncome: 60000, totalTax: 9000 })],
  [R(2022, { totalIncome: -5000, agi: -5000, taxableIncome: 0, totalTax: 100 }), R(2023, { totalIncome: -1000, agi: -1000, taxableIncome: 0, totalTax: 0 })],
  [R(2025, { totalIncome: 50000, agi: 48000, taxableIncome: 33000, totalTax: 4000 })],
  [R(2025, { totalIncome: 50000, adjustments: 0, agi: 48000, taxableIncome: 33000, totalTax: 4000 })],
  [R(2025, { totalIncome: 40000, agi: 40000, taxableIncome: 25000, totalTax: 2500, capitalGains: -5000, wagesTotal: 45000 })],
  [R(2025, { totalIncome: 5000, agi: 5000, taxableIncome: 6000, totalTax: 100 })],
  [R(2025, { totalIncome: 150000, agi: 150000, taxableIncome: 130000, totalTax: 25000, wagesTotal: 0, interest: 0, dividends: 0, iraTaxable: 0, pensionTaxable: 0, socialSecurityTaxable: 0, capitalGains: 0, otherIncome: 0 })],
];

// ── Assertions ────────────────────────────────────────────────────────────

const near = (a, b) => (a === null || b === null ? a === b : typeof a === "number" && Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b)));
const isNum = (v) => typeof v === "number" && Number.isFinite(v);

function scan(obj, path, out, seen = new Set()) {
  if (obj == null) return;
  if (typeof obj === "number") { if (!Number.isFinite(obj)) out.push(`${path} = ${obj}`); return; }
  if (typeof obj === "string") { if (/NaN|Infinity|undefined/.test(obj)) out.push(`${path}: "${obj.slice(0, 80)}"`); return; }
  if (typeof obj !== "object" || seen.has(obj)) return;
  seen.add(obj);
  for (const [k, v] of Object.entries(obj)) if (k !== "previous") scan(v, `${path}.${k}`, out, seen);
}

const sentencesOf = (r) => [r.trend.summary, ...r.cards.flatMap((c) => [c.caption, ...c.sentences, c.basisNote])].filter(Boolean);

function checkHousehold(records, F, rng) {
  const frozen = JSON.stringify(records);
  const r = deriveReport(records);
  if (JSON.stringify(records) !== frozen) F("F6-mutation", "input records were mutated");

  const bad = []; scan(r, "report", bad);
  for (const b of bad) F("F2-finite", b);

  for (const rec of r.all) {
    const { totalIncome: I, agi: A, taxableIncome: Y, totalTax: T } = rec.values;
    const m = rec.metrics;
    const exp = {
      incomeAfterTotalTax: I - T,
      taxToIncome: I > 0 && T >= 0 ? T / I : null,
      taxToTaxable: Y > 0 && T >= 0 ? T / Y : null,
      incomeAfterTotalTaxRatio: I > 0 ? (I - T) / I : null,
      agiMinusTaxable: A - Y,
      agiMinusTaxableRatio: I > 0 ? (A - Y) / I : null,
      taxableToAgi: A > 0 && Y >= 0 ? Y / A : null,
    };
    for (const [k, e] of Object.entries(exp)) if (!near(m[k], e)) F(e === null ? "F3-domain" : "F4-formula", `${rec.year} ${k}: ${m[k]} vs ${e}`);

    const c = m.composition;
    const keys = lineMapFor(rec.year, rec.formType).line9Components;
    const entered = keys.filter((k) => isNum(rec.values[k]));
    const pos = entered.reduce((s, k) => s + Math.max(0, rec.values[k]), 0);
    const loss = entered.reduce((s, k) => s + Math.max(0, -rec.values[k]), 0);
    if (!near(c.positiveTotal, pos) || !near(c.lossTotal, loss) || !near(c.componentSum, pos - loss)) F("F5-composition", `${rec.year}: totals ${c.positiveTotal}/${c.lossTotal}`);
    if (entered.length && !near(c.difference, I - (pos - loss))) F("F5-composition", `${rec.year}: difference ${c.difference}`);
    if (pos > 0) {
      const sum = c.parts.reduce((s, p) => s + (p.share ?? 0), 0);
      if (Math.abs(sum - 1) > 1e-9) F("F5-composition", `${rec.year}: shares sum to ${sum}`);
    }
    for (const p of c.parts) if ((!p.entered || p.isLoss) && p.share !== null) F("F5-composition", `${rec.year} ${p.key}: missing or loss has share ${p.share}`);
  }

  const yearsDesc = [...r.selectedYears].sort((a, b) => b - a);
  if (JSON.stringify(r.cards.map((c) => c.year)) !== JSON.stringify(yearsDesc)) F("F6-order", "cards are not newest first");
  if (JSON.stringify(r.chartRows.map((c) => c.year)) !== JSON.stringify([...yearsDesc].reverse())) F("F6-order", "chart rows are not oldest first");
  const shuffled = [...records].sort(() => rng.next() - 0.5);
  const r2 = deriveReport(shuffled);
  if (JSON.stringify(sentencesOf(r2)) !== JSON.stringify(sentencesOf(r)) || !near(r2.trend.incomeCagr, r.trend.incomeCagr)) F("F6-order", "shuffled input changed the report");

  const t = r.trend;
  if (t.multi) {
    const n = t.last.year - t.first.year;
    const I0 = t.first.values.totalIncome, I1 = t.last.values.totalIncome;
    const exp = I0 > 0 && I1 > 0 ? (I1 / I0) ** (1 / n) - 1 : null;
    if (t.elapsedYears !== n || !near(t.incomeCagr, exp)) F("F7-cagr", `CAGR ${t.incomeCagr} vs ${exp} over ${n} years`);
    if (records.length > 2) {
      const ends = deriveReport(records, { selectedYears: [t.first.year, t.last.year] });
      if (!near(ends.trend.incomeCagr, t.incomeCagr)) F("F7-cagr", "endpoint-only selection changed CAGR");
    }
  } else if (t.incomeCagr !== null) F("F7-cagr", "single year has a CAGR");

  for (let i = 0; i < r.cards.length; i++) {
    const card = r.cards[i];
    const prevSelected = r.cards[i + 1]?.year;
    if (prevSelected == null) continue;
    const gap = card.year - prevSelected;
    const want = gap === 1 ? `Compared with ${prevSelected}` : `Compared with ${prevSelected} · ${gap}-year interval`;
    if (card.caption !== want) F("F8-comparison", `${card.year}: "${card.caption}" vs "${want}"`);
    const prevI = r.selected.find((x) => x.year === prevSelected).values.totalIncome;
    const s0 = card.sentences.find((s) => s.startsWith("Total income"));
    if (s0 && !(prevI > 0) && /\(\d[\d,.]*%\)/.test(s0)) F("F9-base", `${card.year}: % from non-positive base: ${s0}`);
  }
  if (t.multi && !(t.first.values.totalIncome > 0) && t.summary && /\d%/.test(t.summary)) F("F9-base", `summary % from non-positive base: ${t.summary}`);

  for (const s of sentencesOf(r)) {
    for (const p of wordingProblems(s)) F("F10-wording", p);
    if (/prior year|\bYoY\b/i.test(s)) F("F8-comparison", `"${s}"`);
  }
}

const FORMATS = [
  (v) => String(v),
  (v) => (v < 0 ? "-" : "") + Math.abs(v).toLocaleString("en-US", { maximumFractionDigits: 2 }),
  (v) => (v < 0 ? "-$" : "$") + Math.abs(v).toLocaleString("en-US", { maximumFractionDigits: 2 }),
  (v) => (v < 0 ? `(${Math.abs(v).toLocaleString("en-US", { maximumFractionDigits: 2 })})` : `  ${v}  `),
  (v) => (v < 0 ? "−" + Math.abs(v) : "+" + v),
];
const MALFORM = [(s) => s + "abc", (s) => s + ".1.2", (s) => (s.length > 1 ? s[0] + " " + s.slice(1) : s + " 5"), (s) => "--" + s, (s) => "(" + s, (s) => s + "e3", () => "1,2,3", () => "Infinity"];

function checkInput(records, F, rng) {
  // F11: every value formats and parses back exactly; a malformed variant is rejected.
  const data = {};
  const forms = {};
  for (const rec of records) {
    forms[rec.year] = rec.formType;
    data[rec.year] = {};
    for (const [k, v] of Object.entries(rec.values)) {
      if (v == null || !fieldFor(k, rec.year, rec.formType)) continue;
      const text = rng.pick(FORMATS)(v);
      const p = parseMoney(text);
      if (p.status !== "valid" || Math.abs(p.value - v) > 1e-9) F("F11-parser", `"${text}" → ${JSON.stringify(p)} (expected ${v})`);
      data[rec.year][k] = text;
      if (rng.chance(0.05)) {
        const bad = rng.pick(MALFORM)(String(Math.abs(Math.round(v))));
        if (parseMoney(bad).status !== "invalid") F("F11-parser", `malformed "${bad}" accepted`);
      }
    }
  }
  // F12: validation agrees with the sign rules.
  const v = validateEntries({ years: records.map((x) => x.year), forms, data });
  const hasBadNegative = records.some((rec) => Object.entries(rec.values).some(([k, val]) => val != null && val < 0 && !isSigned(k) && fieldFor(k, rec.year, rec.formType)));
  if (v.canAnalyze === hasBadNegative) F("F12-validation", `canAnalyze=${v.canAnalyze} but negative nonnegative field=${hasBadNegative}: ${v.errors.map((e) => e.message).join(" | ")}`);
  if (v.canAnalyze) {
    for (const rec of records) {
      const got = v.records.find((x) => x.year === rec.year);
      for (const [k, val] of Object.entries(rec.values)) if (val != null && fieldFor(k, rec.year, rec.formType) && Math.abs(got.values[k] - val) > 1e-9) F("F11-parser", `${rec.year} ${k}: ${got.values[k]} vs ${val}`);
    }
  }
}

const isMain = process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, "/").split("/").pop());
if (isMain) {
  const seed = arg("--seed", DEFAULT_SEED);
  const n = arg("--n", DEFAULT_N);
  const rng = makeRng(seed);
  const failures = [];
  const byProfile = {};
  const t0 = Date.now();
  const run = (records, label) => {
    const F = (id, msg) => failures.push({ label, id, msg });
    try { checkHousehold(records, F, rng); checkInput(records, F, rng); }
    catch (e) { F("F1-exception", e.stack ?? String(e)); }
  };
  for (let i = 0; i < n; i++) {
    const h = generateHousehold(rng);
    byProfile[h.profile] = (byProfile[h.profile] ?? 0) + 1;
    run(h.records, `#${i} ${h.profile}`);
  }
  EDGE_CASES.forEach((records, i) => run(records, `edge ${i + 1}`));
  const byId = {};
  for (const f of failures) byId[f.id] = (byId[f.id] ?? 0) + 1;
  console.log(`fuzz: seed ${seed}, ${n} generated households + ${EDGE_CASES.length} edge cases`);
  console.log(`by profile: ${JSON.stringify(byProfile)}`);
  if (failures.length) {
    console.log(`FAILURES (${failures.length}) by assertion: ${JSON.stringify(byId)}`);
    for (const f of failures.slice(0, 25)) console.log(`  ✗ ${f.label} ${f.id}: ${f.msg}`);
  } else console.log("all assertions passed");
  console.log(`Done in ${Date.now() - t0} ms. Exit code ${failures.length ? 1 : 0}.`);
  process.exit(failures.length ? 1 : 0);
}
