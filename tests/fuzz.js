#!/usr/bin/env node
// tests/fuzz.js — deterministic, seeded robustness fuzz for calculateMetrics() and the
// multi-year pipeline that wraps it (mirrored in tests/app-mirror.js).
//
//   node tests/fuzz.js                 # default seed, 5,000 households
//   node tests/fuzz.js --seed 42       # different seed
//   node tests/fuzz.js --n 500         # fewer households
//   node tests/fuzz.js --show-skips    # print skip reasons per case
//
// Exit code: 1 if ANY valid-tier assertion fails, else 0. Warned-tier and malformed-tier
// results are reported but never affect the exit code. Nothing is fixed here.
//
// ───────────────────────────── INPUT CONTRACT (as observed) ─────────────────────────────
// calculateMetrics(data, compare?) is called by TaxVista_Step1.jsx runAnalysis() with:
//   data = {
//     year: number, isNR: boolean,
//     income: { wages, interest, dividends, socialSecurity, capitalGains, additionalIncome },  // number | null
//     adjustments: { totalAdjustments }, deductions: { itemized },                            // number | null (unused by engine)
//     summary: { totalIncome, adjustedGrossIncome, taxableIncome, totalTax },                 // number (required by wizard)
//   }
//   compare = undefined for the first year, else { priorETR, priorDE, priorATM, priorIncome, priorCapGains, avgETR?, avgDE? }
// Every field is produced by parseNum(): a finite number or null (blank). The wizard requires
// totalIncome / agi / taxableIncome / totalTax to be non-null (canAnalyze) and only WARNS about
// taxable > AGI, negative tax, and negative wages/interest/dividends/otherIncome — it still runs
// the analysis. Negative otherIncome is used by the shipped "re-investor" demo, so it is treated
// as VALID here despite the warning. Capital loss on Line 7 is at most −$3,000 (IRS Topic 409).
//
// Tiers:
//   valid     — contract-conforming inputs (generator invariants enforced + hand-written edges)
//   warned    — reachable through the UI but trigger a validation warning
//   malformed — not reachable through the UI (wrong types, missing objects, NaN)
//
// ───────────────────────────── ASSERTIONS AND WHEN THEY APPLY ────────────────────────────
// A1  No exception from calculateMetrics / pipeline.            valid: always. warned: always.
//                                                               malformed: recorded, not failed.
// A2  Every numeric leaf of the output is finite; no string     valid + warned: always.
//     contains "NaN"/"undefined"/"Infinity".
// A3  Required output keys present with the right type; null    valid: always. Null rules
//     ONLY where the contract allows: ratio X/Y is null iff Y    derived from the engine's
//     is 0/null (totalIncome, agi, taxableIncome respectively);  documented guards and
//     incomeBreakdown.* null iff the clipped-parts sum is 0.     CLAUDE.md §1.1 formulas.
// A4  Composition percentages sum to 100%. The documented        valid: only when the clipped
//     denominator is the sum of the five components each         parts sum > 0; otherwise
//     clipped at 0 (calculateMetrics.js:9-30) — NOT              SKIPPED (all pcts are null by
//     summary.totalIncome — so the identity holds exactly        contract). Tolerance 1e-9:
//     whenever that sum is positive, regardless of losses.       the engine does no rounding
//                                                               (UI rounds to 0.1% later).
// A5  0 <= taxableIncome <= max(0, AGI). Line 15 is "-0- if      The engine does not emit
//     zero or less", so taxable is non-negative on the form.     taxableIncome; it passes it
//     Checked (a) on generated inputs (generator invariant) and  through. So A5 is checked on
//     (b) on the derived outputs that encode it: taxableRatio    the derived ratios, valid tier
//     <= 1 when AGI > 0 and deductionEfficiency >= 0 when        only, skipped when AGI <= 0
//     totalIncome > 0 and AGI >= 0.                              or totalIncome <= 0.
// A6  totalTax >= 0: Line 24 is a non-negative liability (the    Checked on derived outputs:
//     wizard warns on negatives). Derived: afterTaxIncome <=     valid tier always; sign checks
//     totalIncome; taxToIncome >= 0 if totalIncome > 0;          skipped when the denominator
//     effectiveTaxRate >= 0 if taxableIncome > 0.                is <= 0.
// A7  Formula conformance to CLAUDE.md §1.1, recomputed from     valid: always (expected values
//     INPUT (never from engine output), rel. tol 1e-12.          come from the spec + input).
// A8  Structural invariants: the removed outputs (health score,  valid: always.
//     named flags) are absent; observations are {key, text}
//     sentences with a figure and nothing else; every tag equals
//     the value and denominator recomputed from the input, has no
//     band word and no colour level; summary items {text, metric}.
// A9  Multi-year pipeline (mirror): incomeCagr/afterTaxCagr/     valid: always (single-year
//     taxRateDelta finite-or-null; every narrative string clean. households exercise the
//                                                               null paths).
// A10 Wording, ALL cases: no sentence, tag or label on any       valid: always.
//     surface may contain advice, take-home wording or causal /
//     planning claims (FORBIDDEN_WORDING below); no
//     TRUE_OPTIMIZATION flag; no Priority Actions; "100%" is
//     printed for a wage share only when it is exactly 100%.
// A11 Data-based display rules: no percentage change computed   valid: always (each check
//     from a zero or negative base (income, total tax, income    applies only when its
//     after total tax, year-over-year); a $0 total tax is        condition holds).
//     stated as $0, not as a 0.0% rate, in sentences; an
//     undefined effective tax rate is shown as n/a with a reason.

import { fileURLToPath } from "node:url";
import path from "node:path";
import { calculateMetrics } from "../src/utils/calculateMetrics.js";
import { YEAR_OPTIONS, runPipeline, collectNarrative, collectAllText, sharePct } from "./app-mirror.js";

// Wording that must never appear for ANY case:
//   advice (pre-tax contributions, 401(k), HSA, Roth / Backdoor, IRA, W-4, withholding, itemizing, shifting
//   income, retroactive review, "should", "consider", "what to do"), take-home wording for total income minus
//   Line 24 (take-home, kept, keep, retain, retention, after all taxes), "gross income" for Line 9, causal or
//   planning claims (optimization, tax-efficient, sheltered, favorable, driven by, due to, leakage, tax drag,
//   Strategy Detected/Confirmed, financial phase), and the old description of AGI minus taxable income.
export const FORBIDDEN_WORDING = /401\s*\(?k\)?|pre-tax|\bRoth\b|Backdoor|\bIRA\b|\bHSA\b|W-4|withholding|tax-advantaged|itemizing|\bshift(ing)? (toward|income|future)|retroactive|optimiz|(?<!not )take-home|\bkept\b|\bkeep\b|retain|retention|after all taxes|after federal income tax|(?<!adjusted )gross income|shelter|favorable|well-managed|tax drag|leakage|efficien|Strategy (Detected|Confirmed)|TRUE_OPTIMIZATION|financial phase|driven by|due to|because of|standard\/itemized deduction|\bshould\b|\bconsider\b|recommend|what to do|priority/i;

export const DEFAULT_SEED = 20261018;
export const DEFAULT_N = 5000;

// ── Seeded RNG (mulberry32) ─────────────────────────────────────────────────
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

// ── Generator ───────────────────────────────────────────────────────────────
export const PROFILES = [
  "zero-income", "low-wage", "middle-wage", "high-wage", "very-high", "investor",
  "capital-loss", "self-employed", "business-loss", "nr-student", "nr-transition",
  "retiree-like", "volatile", "flat", "sparse-optional", "cap-gain-spike", "income-collapse",
];
const STD_LIKE_DEDUCTIONS = [12550, 12950, 13850, 14600, 15000, 15750]; // amounts a user might type; year-agnostic on purpose

const r2 = (v) => Math.round(v * 100) / 100;

function pickYears(rng, n) {
  const opts = [...YEAR_OPTIONS].sort((a, b) => a - b);
  if (rng.chance(0.7)) { const start = rng.int(0, opts.length - n); return opts.slice(start, start + n); }
  const pool = [...opts]; const out = [];
  while (out.length < n) out.push(pool.splice(rng.int(0, pool.length - 1), 1)[0]);
  return out.sort((a, b) => a - b);
}

// Generator-random (NOT reference-derived) tax: a plausible-looking fraction of taxable income.
function randomTax(rng, taxable) {
  if (taxable <= 0) return 0;
  const rate = taxable < 12000 ? rng.uniform(0.08, 0.11)
    : taxable < 50000 ? rng.uniform(0.09, 0.14)
    : taxable < 100000 ? rng.uniform(0.12, 0.19)
    : taxable < 200000 ? rng.uniform(0.16, 0.24)
    : rng.uniform(0.22, 0.34);
  return Math.round(taxable * rate);
}

export function generateHousehold(rng, idx) {
  const profile = rng.pick(PROFILES);
  const nYears = rng.int(1, 5);
  const years = pickYears(rng, nYears);
  const useCents = rng.chance(0.08);
  const money = (v) => (useCents ? r2(v) : Math.round(v));

  // Form per year
  let forms;
  if (profile === "nr-student") forms = years.map(() => "1040-NR");
  else if (profile === "nr-transition") { const k = rng.int(1, Math.max(1, nYears - 1)); forms = years.map((_, i) => (i < k ? "1040-NR" : "1040")); }
  else forms = years.map(() => (rng.chance(0.08) ? "1040-NR" : "1040"));

  // Base income trajectory
  let base;
  switch (profile) {
    case "zero-income": base = 0; break;
    case "low-wage": base = rng.uniform(1000, 35000); break;
    case "middle-wage": base = rng.uniform(35000, 120000); break;
    case "high-wage": base = rng.uniform(120000, 400000); break;
    case "very-high": base = rng.uniform(400000, 5000000); break;
    case "nr-student": base = rng.uniform(0, 40000); break;
    case "nr-transition": base = rng.uniform(3000, 30000); break;
    case "retiree-like": base = rng.uniform(20000, 90000); break;
    case "income-collapse": base = rng.uniform(60000, 300000); break;
    default: base = rng.uniform(5000, 250000);
  }
  const growth = () => {
    switch (profile) {
      case "volatile": return rng.uniform(0.4, 2.5);
      case "nr-transition": return rng.uniform(1.2, 2.5);
      case "flat": return rng.uniform(0.98, 1.02);
      case "income-collapse": return rng.uniform(0.3, 0.6);
      default: return rng.uniform(0.85, 1.35);
    }
  };
  const spikeYear = profile === "cap-gain-spike" && nYears > 1 ? rng.int(1, nYears - 1) : -1;
  const lossYear = profile === "capital-loss" || profile === "business-loss" ? rng.int(0, nYears - 1) : -1;

  const features = new Set();
  const yearsData = [];
  let level = base;
  for (let i = 0; i < years.length; i++) {
    const year = years[i];
    const isNR = forms[i] === "1040-NR";
    if (i > 0) level = level * growth();
    if (profile === "zero-income" && rng.chance(0.7)) level = 0;
    if (profile === "retiree-like" && i >= 1 && rng.chance(0.6)) level = level * 0.5;

    let wages, interest, dividends, capitalGains, other;
    const invest = profile === "investor" ? rng.uniform(0.3, 0.9) : rng.uniform(0, 0.08);
    wages = profile === "self-employed" || profile === "business-loss" ? level * rng.uniform(0, 0.5)
      : profile === "retiree-like" && i >= 1 ? 0
      : level * (1 - invest);
    interest = level * invest * rng.uniform(0, 0.3);
    dividends = level * invest * rng.uniform(0, 0.5);
    capitalGains = level * invest * rng.uniform(0, 0.5);
    other = profile === "self-employed" ? level * rng.uniform(0.5, 1.0)
      : profile === "retiree-like" && i >= 1 ? level * rng.uniform(0.3, 0.9)
      : level * rng.uniform(0, 0.05);
    if (i === spikeYear) { capitalGains = level * rng.uniform(0.6, 2.0); features.add("cap-gain-spike"); }
    if (i === lossYear && profile === "capital-loss") { capitalGains = -rng.uniform(1, 3000); features.add("capital-loss"); }
    if (i === lossYear && profile === "business-loss") { other = -rng.uniform(2000, Math.max(2001, level * 1.5)); features.add("negative-other"); }
    if (profile === "zero-income" && level === 0) { wages = interest = dividends = capitalGains = other = 0; features.add("zero-income"); }
    if (profile === "sparse-optional" || rng.chance(0.15)) {
      // Nothing to do here — sparse handling below sets fields to null.
    }
    wages = money(wages); interest = money(interest); dividends = money(dividends); capitalGains = money(capitalGains); other = money(other);
    if (capitalGains < -3000) capitalGains = -3000;

    // Reported totals are computed from the TRUE components (a user who skips an optional field
    // still reports the form's Line 9).
    const totalIncome = money(wages + interest + dividends + capitalGains + other);
    const adjustments = rng.chance(0.6) ? 0 : money(rng.uniform(0, Math.min(8000, Math.max(0, totalIncome * 0.1))));
    const agi = money(totalIncome - adjustments);
    const deductions = isNR ? (rng.chance(0.7) ? 0 : money(rng.uniform(0, 5000)))
      : rng.chance(0.8) ? rng.pick(STD_LIKE_DEDUCTIONS) : money(rng.uniform(15000, 40000));
    const taxableIncome = Math.max(0, money(agi - deductions));
    let totalTax = randomTax(rng, taxableIncome);
    if (profile === "self-employed" && other > 0) totalTax += Math.round(other * rng.uniform(0.10, 0.15));
    if (isNR && rng.chance(0.3)) { totalTax += Math.round(rng.uniform(0, 3000)); features.add("nec-tax"); }
    if (useCents) totalTax = r2(totalTax + rng.uniform(0, 0.99));

    if (totalIncome === 0) features.add("zero-income");
    if (totalIncome < 0) features.add("negative-total-income");
    if (totalIncome > 250000) features.add("high-income");
    if (other < 0) features.add("negative-other");
    if (capitalGains < 0) features.add("capital-loss");
    if (isNR) features.add("1040-NR");

    // Optional-field omission (parseNum("") → null). Required fields are never null in this tier.
    const sparse = profile === "sparse-optional" ? 0.6 : 0.12;
    const maybe = (v) => (rng.chance(sparse) ? null : v);
    const income = {
      wages: maybe(wages), interest: maybe(interest), dividends: maybe(dividends),
      socialSecurity: null, capitalGains: maybe(capitalGains), additionalIncome: maybe(other),
    };
    if (["wages", "interest", "dividends", "capitalGains", "additionalIncome"].some(k => income[k] === null)) features.add("missing-optional");

    yearsData.push({
      year, isNR, income,
      adjustments: { totalAdjustments: maybe(adjustments) },
      deductions: { itemized: maybe(deductions) },
      summary: { totalIncome, adjustedGrossIncome: agi, taxableIncome, totalTax },
      _true: { wages, interest, dividends, capitalGains, other, adjustments, deductions }, // generator truth (not passed to the engine)
    });
  }

  return { id: `H${idx}`, index: idx, tier: "valid", profile, forms, years: yearsData, features: [...features] };
}

// Generator invariants for the valid tier (A5/A6 on inputs + wizard-accepted shapes).
export function generatorInvariantViolations(h) {
  const v = [];
  for (const y of h.years) {
    const s = y.summary;
    for (const k of ["totalIncome", "adjustedGrossIncome", "taxableIncome", "totalTax"]) if (typeof s[k] !== "number" || !Number.isFinite(s[k])) v.push(`${y.year}: ${k} not a finite number`);
    if (s.taxableIncome < 0 || s.taxableIncome > Math.max(0, s.adjustedGrossIncome) + 0.005) v.push(`${y.year}: taxable outside [0, max(0,AGI)]`);
    if (s.totalTax < 0) v.push(`${y.year}: negative tax`);
    const adj = y._true?.adjustments ?? y.adjustments?.totalAdjustments ?? 0;
    if (Math.abs(s.totalIncome - adj - s.adjustedGrossIncome) > 1) v.push(`${y.year}: AGI ≠ total − adjustments`);
    for (const k of ["wages", "interest", "dividends"]) if (y.income[k] != null && y.income[k] < 0) v.push(`${y.year}: negative ${k}`);
    if (y.income.capitalGains != null && y.income.capitalGains < -3000) v.push(`${y.year}: capital loss beyond Line 7 limit`);
  }
  return v;
}

// Strip generator-only fields before handing to the engine (exactly what runAnalysis would pass).
export function toCollected(h) {
  return h.years.map(({ _true, ...rest }) => structuredClone(rest));
}

// ── Hand-written VALID edge cases ───────────────────────────────────────────
const Y = (year, isNR, inc, sum, extra = {}) => ({
  year, isNR,
  income: { wages: null, interest: null, dividends: null, socialSecurity: null, capitalGains: null, additionalIncome: null, ...inc },
  adjustments: { totalAdjustments: extra.adjustments ?? null },
  deductions: { itemized: extra.deductions ?? null },
  summary: { totalIncome: sum[0], adjustedGrossIncome: sum[1], taxableIncome: sum[2], totalTax: sum[3] },
});
const [Y0, Y1, Y2, Y3, Y4] = [...YEAR_OPTIONS].sort((a, b) => a - b); // oldest → newest

export const EDGE_CASES = [
  { id: "E01-all-zero-single", years: [Y(Y4, false, { wages: 0, interest: 0, dividends: 0, capitalGains: 0, additionalIncome: 0 }, [0, 0, 0, 0])] },
  { id: "E02-zero-eci-with-nec-tax-NR", years: [Y(Y4, true, { wages: 0 }, [0, 0, 0, 450])] },
  { id: "E03-negative-total-income-schC-loss", years: [Y(Y4, false, { wages: 12000, additionalIncome: -40000 }, [-28000, -28000, 0, 0])] },
  { id: "E04-negative-prior-then-positive", years: [Y(Y3, false, { wages: 5000, additionalIncome: -30000 }, [-25000, -25000, 0, 0]), Y(Y4, false, { wages: 90000 }, [90000, 90000, 75400, 11800])] },
  { id: "E05-taxable-zero-positive-tax", years: [Y(Y4, true, { wages: 2000 }, [2000, 2000, 0, 600])] },
  { id: "E06-max-capital-loss-tiny-income", years: [Y(Y3, false, { wages: 20000, capitalGains: -1000 }, [19000, 19000, 4400, 440]), Y(Y4, false, { wages: 8000, capitalGains: -3000 }, [5000, 5000, 0, 0])] },
  { id: "E07-very-high-income", years: [Y(Y3, false, { wages: 3000000, dividends: 500000, capitalGains: 1500000 }, [5000000, 5000000, 4985400, 1650000]), Y(Y4, false, { wages: 3200000, dividends: 600000, capitalGains: 100000 }, [3900000, 3900000, 3884250, 1300000])] },
  { id: "E08-all-optional-null", years: [Y(Y4, false, {}, [60000, 60000, 45400, 5200])] },
  { id: "E09-identical-years", years: [Y(Y2, false, { wages: 50000 }, [50000, 50000, 36150, 4100]), Y(Y3, false, { wages: 50000 }, [50000, 50000, 36150, 4100]), Y(Y4, false, { wages: 50000 }, [50000, 50000, 36150, 4100])] },
  { id: "E10-five-year-all-NR", years: [Y0, Y1, Y2, Y3, Y4].map((y, i) => Y(y, true, { wages: 10000 + i * 15000 }, [10000 + i * 15000, 10000 + i * 15000, 10000 + i * 15000, Math.round((10000 + i * 15000) * 0.12)])) },
  { id: "E11-lowbase-boundary-9999-vs-10000", years: [Y(Y3, false, { wages: 9999 }, [9999, 9999, 0, 0]), Y(Y4, false, { wages: 10000 }, [10000, 10000, 0, 0])] },
  { id: "E12-high-income-threshold-250000", years: [Y(Y3, false, { wages: 250000 }, [250000, 250000, 235400, 52000]), Y(Y4, false, { wages: 250001 }, [250001, 250001, 235401, 52001])] },
  { id: "E13-cap-gain-spike-then-normal", years: [Y(Y2, false, { wages: 90000, capitalGains: 2000 }, [92000, 92000, 77400, 12000]), Y(Y3, false, { wages: 92000, capitalGains: 70000 }, [162000, 162000, 147400, 28000]), Y(Y4, false, { wages: 95000, capitalGains: 1500 }, [96500, 96500, 81900, 12900])] },
  { id: "E14-prior-income-zero-then-positive", years: [Y(Y3, false, { wages: 0 }, [0, 0, 0, 0]), Y(Y4, false, { wages: 48000 }, [48000, 48000, 33400, 3700])] },
  { id: "E15-cents", years: [Y(Y3, false, { wages: 51234.56, interest: 12.34 }, [51246.90, 51246.90, 36646.90, 4123.45]), Y(Y4, false, { wages: 53210.99, interest: 15.01 }, [53226.00, 53226.00, 38626.00, 4388.12])] },
  { id: "E16-NR-no-deductions-taxable-equals-agi", years: [Y(Y4, true, { wages: 45000, interest: 300 }, [45300, 45300, 45300, 5600])] },
  { id: "E17-negative-after-tax-first-year-NR", years: [Y(Y3, true, { wages: 1000 }, [1000, 1000, 1000, 4000]), Y(Y4, true, { wages: 40000 }, [40000, 40000, 40000, 4800])] },
  { id: "E18-non-consecutive-years", years: [Y(Y0, false, { wages: 40000 }, [40000, 40000, 27450, 3050]), Y(Y4, false, { wages: 70000 }, [70000, 70000, 54250, 7100])] },
  { id: "E19-rental-loss-like-demo", years: [Y(Y3, false, { wages: 98000, interest: 350, dividends: 250, capitalGains: 0, additionalIncome: -8000 }, [90600, 90600, 76000, 11800]), Y(Y4, false, { wages: 107000, interest: 500, dividends: 400, capitalGains: 0, additionalIncome: 5000 }, [112900, 112900, 98300, 16700])] },
  { id: "E20-income-collapse-70pct", years: [Y(Y3, false, { wages: 200000 }, [200000, 200000, 185400, 40000]), Y(Y4, false, { wages: 50000 }, [50000, 50000, 35400, 4000])] },
  { id: "E21-tax-equals-taxable", years: [Y(Y4, false, { wages: 30000 }, [30000, 30000, 15400, 15400])] },
  { id: "E22-adjustments-exceed-income", years: [Y(Y4, false, { wages: 5000 }, [5000, -2000, 0, 0], { adjustments: 7000 })] },
  { id: "E23-only-social-security-field", years: [Y(Y4, false, { wages: 0, socialSecurity: 22000, additionalIncome: 24000 }, [46000, 46000, 30300, 3300])] },
  { id: "E24-single-year-NR-then-1040-same-income", years: [Y(Y3, true, { wages: 60000 }, [60000, 60000, 60000, 8500]), Y(Y4, false, { wages: 60000 }, [60000, 60000, 45400, 5200])] },
  // Low taxable income and $0-tax shapes (the "Working Family" demo numbers, then variations)
  { id: "E25-working-family-923-then-zero-tax", years: [
    Y(Y0, false, { wages: 28000, interest: 20, dividends: 0, capitalGains: 0, additionalIncome: 0 }, [28020, 28020, 9220, 923], { adjustments: 0, deductions: 18800 }),
    Y(Y1, false, { wages: 30000, interest: 25, dividends: 0, capitalGains: 0, additionalIncome: 0 }, [30025, 30025, 10625, 0], { adjustments: 0, deductions: 19400 }),
    Y(Y2, false, { wages: 32500, interest: 80, dividends: 0, capitalGains: 0, additionalIncome: 0 }, [32580, 32580, 11780, 0], { adjustments: 0, deductions: 20800 }),
    Y(Y3, false, { wages: 34000, interest: 140, dividends: 0, capitalGains: 0, additionalIncome: 0 }, [34140, 34140, 12240, 0], { adjustments: 0, deductions: 21900 }),
    Y(Y4, false, { wages: 36000, interest: 150, dividends: 0, capitalGains: 0, additionalIncome: 0 }, [36150, 36150, 12525, 0], { adjustments: 0, deductions: 23625 })] },
  { id: "E26-zero-tax-every-year-positive-taxable", years: [Y(Y3, false, { wages: 30000 }, [30000, 30000, 10600, 0]), Y(Y4, false, { wages: 33000 }, [33000, 33000, 11100, 0])] },
  { id: "E27-zero-tax-then-tax-returns", years: [Y(Y3, false, { wages: 31000 }, [31000, 31000, 9100, 0]), Y(Y4, false, { wages: 36000 }, [36000, 36000, 13000, 1300])] },
  { id: "E28-low-income-single-year-zero-tax", years: [Y(Y4, false, { wages: 29000 }, [29000, 29000, 7100, 0])] },
  { id: "E29-low-income-low-base-income-fall", years: [Y(Y3, false, { wages: 9000 }, [9000, 9000, 0, 0]), Y(Y4, false, { wages: 6000 }, [6000, 6000, 0, 0])] },
  { id: "E30-gate-boundary-23850-at-10pct", years: [Y(Y3, false, { wages: 40000 }, [40000, 40000, 23850, 2390]), Y(Y4, false, { wages: 40000 }, [40000, 40000, 23851, 2385])] },
].map((c, i) => ({ ...c, index: `E${i + 1}`, tier: "valid", profile: "edge", forms: c.years.map(y => (y.isNR ? "1040-NR" : "1040")), features: ["edge"] }));

// ── WARNED tier: reachable through the UI with a validation warning ────────
export const WARNED_CASES = [
  { id: "W01-taxable-exceeds-agi", years: [Y(Y4, false, { wages: 60000 }, [60000, 60000, 65000, 7000])] },
  { id: "W02-negative-tax-refundable-credits", years: [Y(Y4, false, { wages: 25000 }, [25000, 25000, 10400, -1200])] },
  { id: "W03-negative-wages", years: [Y(Y4, false, { wages: -5000, additionalIncome: 20000 }, [15000, 15000, 400, 40])] },
  { id: "W04-agi-mismatch", years: [Y(Y4, false, { wages: 80000 }, [80000, 50000, 35400, 4000], { adjustments: 0 })] },
  { id: "W05-capital-loss-beyond-3000", years: [Y(Y4, false, { wages: 40000, capitalGains: -50000 }, [-10000, -10000, 0, 0])] },
  { id: "W06-negative-interest-and-dividends", years: [Y(Y4, false, { wages: 40000, interest: -300, dividends: -200 }, [39500, 39500, 24900, 2700])] },
  { id: "W07-negative-tax-and-negative-income-two-years", years: [Y(Y3, false, { wages: 0, additionalIncome: -5000 }, [-5000, -5000, 0, -800]), Y(Y4, false, { wages: 30000 }, [30000, 30000, 15400, -300])] },
  { id: "W08-taxable-exceeds-agi-negative-DE", years: [Y(Y3, false, { wages: 50000 }, [50000, 50000, 35400, 4000]), Y(Y4, false, { wages: 52000 }, [52000, 52000, 60000, 9000])] },
].map((c, i) => ({ ...c, index: `W${i + 1}`, tier: "warned", profile: "warned", forms: c.years.map(y => (y.isNR ? "1040-NR" : "1040")), features: ["warned"] }));

// ── MALFORMED tier: not reachable through the UI ────────────────────────────
export const MALFORMED_CASES = [
  { id: "M01-missing-summary", data: { year: Y4, isNR: false, income: { wages: 1 } } },
  { id: "M02-missing-income", data: { year: Y4, isNR: false, summary: { totalIncome: 1, adjustedGrossIncome: 1, taxableIncome: 1, totalTax: 0 } } },
  { id: "M03-empty-object", data: {} },
  { id: "M04-null-data", data: null },
  { id: "M05-string-numbers", data: { year: Y4, isNR: false, income: { wages: "50000", interest: "100" }, summary: { totalIncome: "50100", adjustedGrossIncome: "50100", taxableIncome: "35500", totalTax: "4000" } } },
  { id: "M06-NaN-required", data: { year: Y4, isNR: false, income: { wages: 1000 }, summary: { totalIncome: NaN, adjustedGrossIncome: 1000, taxableIncome: 0, totalTax: 0 } } },
  { id: "M07-undefined-required", data: { year: Y4, isNR: false, income: { wages: 1000 }, summary: { totalIncome: undefined, adjustedGrossIncome: undefined, taxableIncome: undefined, totalTax: undefined } } },
  { id: "M08-infinity", data: { year: Y4, isNR: false, income: { wages: Infinity }, summary: { totalIncome: Infinity, adjustedGrossIncome: Infinity, taxableIncome: Infinity, totalTax: 1 } } },
  { id: "M09-huge-overflow", data: { year: Y4, isNR: false, income: { wages: 1e308, additionalIncome: 1e308 }, summary: { totalIncome: 1e308, adjustedGrossIncome: 1e308, taxableIncome: 1e308, totalTax: 1e307 } } },
  { id: "M10-booleans", data: { year: Y4, isNR: false, income: { wages: true }, summary: { totalIncome: true, adjustedGrossIncome: true, taxableIncome: true, totalTax: false } } },
  { id: "M11-NaN-capital-gains", data: { year: Y4, isNR: false, income: { wages: 1000, capitalGains: NaN }, summary: { totalIncome: 1000, adjustedGrossIncome: 1000, taxableIncome: 0, totalTax: 0 } } },
  { id: "M12-compare-NaN", data: { year: Y4, isNR: false, income: { wages: 50000 }, summary: { totalIncome: 50000, adjustedGrossIncome: 50000, taxableIncome: 35400, totalTax: 4000 } }, compare: { priorETR: NaN, priorDE: NaN, priorIncome: NaN, priorCapGains: NaN } },
  { id: "M13-compare-strings", data: { year: Y4, isNR: false, income: { wages: 50000 }, summary: { totalIncome: 50000, adjustedGrossIncome: 50000, taxableIncome: 35400, totalTax: 4000 } }, compare: { priorETR: "0.1", priorDE: "0.2", priorIncome: "40000", priorCapGains: "0" } },
  { id: "M14-negative-zero", data: { year: Y4, isNR: false, income: { wages: -0 }, summary: { totalIncome: -0, adjustedGrossIncome: -0, taxableIncome: -0, totalTax: -0 } } },
  { id: "M15-array-income", data: { year: Y4, isNR: false, income: [], summary: { totalIncome: 1000, adjustedGrossIncome: 1000, taxableIncome: 0, totalTax: 0 } } },
];

// ── Assertion machinery ─────────────────────────────────────────────────────
// Internal keys of the year-over-year observation sentences (never shown to the user).
const KNOWN_OBSERVATIONS = new Set(["incomeDrop", "rateAndIncomeDown", "capitalLoss", "differenceShareUp", "capitalGainShare"]);
// Qualitative band words that no tag or short label may contain.
export const BAND_WORDS = /\b(strong|average|moderate|high|low|few|favorable|elevated|healthy|stable)\b/i;
// Removed features, labels and flag names — must never appear on any surface for any case.
export const REMOVED_TERMS = /(?<!financial )health|\b(Strong|Stable|Moderate|At Risk|Critical)\b|FALSE[ _]EFFICIENCY|DEDUCTION[ _]ILLUSION|LOSS[ _]DISTORTION|INCOME[ _]COLLAPSE|ONE[ _]TIME[ _]EVENT|TRUE[ _]OPTIMIZATION|Signal (Distorted|Mixed|Quality|Summary)|Income Alert|Event Detected|Primary flag|Strong deductions|Average deductions|Low deductions|tax burden|Tax: (moderate|under)|After-tax margin (above|under) |After-tax margin \d+–|income adjustments|Well-structured|deductions below AGI|Below-AGI|Low base|Volatile income|Deduction Ratio|Ded\. Ratio|After-Tax Margin|P&L|Financial Intelligence/i;
const BAD_TEXT = /NaN|undefined|Infinity/;

function walkNumbers(obj, pathStr, out) {
  if (obj == null) return;
  if (typeof obj === "number") { if (!Number.isFinite(obj)) out.push(`${pathStr} = ${obj}`); return; }
  if (typeof obj === "string") { if (BAD_TEXT.test(obj)) out.push(`${pathStr} contains bad token: "${obj.slice(0, 80)}"`); return; }
  if (Array.isArray(obj)) { obj.forEach((v, i) => walkNumbers(v, `${pathStr}[${i}]`, out)); return; }
  if (typeof obj === "object") for (const [k, v] of Object.entries(obj)) walkNumbers(v, `${pathStr}.${k}`, out);
}

const approxEq = (a, b, rel = 1e-12) => Math.abs(a - b) <= rel * Math.max(1, Math.abs(a), Math.abs(b));

export function checkYear(d, m, tier) {
  const fails = []; const skips = [];
  const F = (a, msg) => fails.push({ assertion: a, message: msg });
  const S = (a, why) => skips.push({ assertion: a, reason: why });

  // A2
  const bad = []; walkNumbers(m, "out", bad);
  for (const b of bad) F("A2-finite", b);
  if (tier !== "valid") return { fails, skips };

  const { totalIncome, adjustedGrossIncome: agi, taxableIncome, totalTax } = d.summary;
  const inc = d.income;
  const clip = (v) => Math.max(v ?? 0, 0);
  const partsSum = clip(inc.wages) + clip(inc.capitalGains) + clip(inc.interest) + clip(inc.dividends) + clip(inc.additionalIncome);

  // A3 — shape and null rules
  const requiredKeys = ["incomeBreakdown", "composition", "taxRate", "afterTaxIncome", "agiRatio", "taxableRatio", "effectiveTaxRate", "taxToIncome", "deductionEfficiency", "afterTaxMargin", "observations", "insights"];
  for (const k of requiredKeys) if (!(k in m)) F("A3-shape", `missing output key ${k}`);
  const nullIff = (name, value, denomIsZero) => {
    if (denomIsZero) { if (value !== null) F("A3-null", `${name} should be null (denominator 0) but is ${value}`); }
    else if (typeof value !== "number") F("A3-null", `${name} should be a number but is ${JSON.stringify(value)}`);
  };
  // Contract (since the loss-year fix): ratios over total income are null unless totalIncome > 0.
  nullIff("agiRatio", m.agiRatio, !(totalIncome > 0));
  nullIff("taxableRatio", m.taxableRatio, !(agi > 0));
  nullIff("effectiveTaxRate", m.effectiveTaxRate, !taxableIncome);
  nullIff("taxToIncome", m.taxToIncome, !(totalIncome > 0));
  nullIff("deductionEfficiency", m.deductionEfficiency, !(totalIncome > 0));
  nullIff("afterTaxMargin", m.afterTaxMargin, !(totalIncome > 0));
  if (typeof m.afterTaxIncome !== "number") F("A3-null", `afterTaxIncome should be a number (inputs non-null) but is ${m.afterTaxIncome}`);
  if (!Object.is(m.taxRate, m.taxToIncome)) F("A3-shape", `taxRate (${m.taxRate}) !== taxToIncome (${m.taxToIncome})`);
  for (const k of ["wagesPct", "capitalGainsPct", "interestPct", "dividendsPct", "otherPct"]) nullIff(`incomeBreakdown.${k}`, m.incomeBreakdown?.[k], partsSum === 0);

  // A4 — composition
  if (partsSum > 0) {
    const b = m.incomeBreakdown;
    const sum = (b.wagesPct ?? 0) + (b.capitalGainsPct ?? 0) + (b.interestPct ?? 0) + (b.dividendsPct ?? 0) + (b.otherPct ?? 0);
    if (Math.abs(sum - 1) > 1e-9) F("A4-composition", `composition sums to ${sum} (parts sum ${partsSum})`);
    for (const [k, v] of Object.entries(b)) if (typeof v === "number" && (v < 0 || v > 1 + 1e-12)) F("A4-composition", `${k} out of [0,1]: ${v}`);
  } else S("A4-composition", "all clipped income components are 0 → percentages are null by contract");

  // A5 — taxable within [0, max(0, AGI)] via derived ratios
  if (agi > 0 && typeof m.taxableRatio === "number") {
    if (m.taxableRatio < 0 || m.taxableRatio > 1 + 1e-12) F("A5-taxable-range", `taxableRatio ${m.taxableRatio} implies taxable outside [0, AGI]`);
  } else S("A5-taxable-range", agi > 0 ? "taxableRatio null" : "AGI <= 0 → ratio sign is not meaningful");
  if (totalIncome > 0 && agi >= 0 && typeof m.deductionEfficiency === "number") {
    if (m.deductionEfficiency < -1e-12) F("A5-taxable-range", `deductionEfficiency ${m.deductionEfficiency} < 0 implies taxable > AGI`);
  } else S("A5-deduction-sign", "totalIncome <= 0 or AGI < 0 → sign not meaningful");

  // A6 — non-negative liability, derived
  if (typeof m.afterTaxIncome === "number" && m.afterTaxIncome > totalIncome + 1e-9) F("A6-tax-nonneg", `afterTaxIncome ${m.afterTaxIncome} > totalIncome ${totalIncome}`);
  if (totalIncome > 0) { if (m.taxToIncome < 0) F("A6-tax-nonneg", `taxToIncome negative: ${m.taxToIncome}`); } else S("A6-taxToIncome-sign", "totalIncome <= 0");
  if (taxableIncome > 0) { if (m.effectiveTaxRate < 0) F("A6-tax-nonneg", `effectiveTaxRate negative: ${m.effectiveTaxRate}`); } else S("A6-etr-sign", "taxableIncome = 0 → ETR null by contract");

  // A7 — formula conformance (expected from INPUT + CLAUDE.md §1.1)
  const exp = {
    afterTaxIncome: totalIncome - totalTax,
    effectiveTaxRate: taxableIncome ? totalTax / taxableIncome : null,
    taxToIncome: totalIncome > 0 ? totalTax / totalIncome : null,
    afterTaxMargin: totalIncome > 0 ? (totalIncome - totalTax) / totalIncome : null,
    agiRatio: totalIncome > 0 ? agi / totalIncome : null,
    taxableRatio: agi > 0 ? taxableIncome / agi : null,
    deductionEfficiency: totalIncome > 0 ? (agi - taxableIncome) / totalIncome : null,
  };
  for (const [k, e] of Object.entries(exp)) {
    const a = m[k];
    if (e === null) continue; // null rule already covered by A3
    if (typeof a !== "number" || !approxEq(a, e)) F("A7-formula", `${k}: engine ${a} vs spec ${e}`);
  }
  if (partsSum > 0) {
    const b = m.incomeBreakdown;
    const expB = { wagesPct: clip(inc.wages) / partsSum, capitalGainsPct: clip(inc.capitalGains) / partsSum, interestPct: clip(inc.interest) / partsSum, dividendsPct: clip(inc.dividends) / partsSum, otherPct: clip(inc.additionalIncome) / partsSum };
    for (const [k, e] of Object.entries(expB)) if (!approxEq(b[k], e, 1e-9)) F("A7-formula", `incomeBreakdown.${k}: engine ${b[k]} vs spec ${e}`);
  }

  // A8 — structure
  // Removed outputs must be gone: no score, no named flags.
  for (const k of ["healthScore", "healthLabel", "healthColor", "falseSignals", "primarySignal"]) if (k in m) F("A8-structure", `removed output "${k}" is still present`);
  if (!Array.isArray(m.observations)) F("A8-structure", "observations not an array");
  else for (const o of m.observations) {
    if (!KNOWN_OBSERVATIONS.has(o.key)) F("A8-structure", `unknown observation key ${o.key}`);
    if (typeof o.text !== "string" || !/\d/.test(o.text)) F("A8-structure", `observation ${o.key} has no sentence with a figure`);
    if (Object.keys(o).some(k => k !== "key" && k !== "text")) F("A8-structure", `observation ${o.key} carries extra fields (${Object.keys(o).join(",")}) — no name, rank or severity allowed`);
  }
  // Tags: each is exactly a value with its denominator, recomputed here from the INPUT.
  const sig = m.insights?.signals;
  const p1 = (v) => (v * 100).toFixed(1);
  const usd = (v) => (v < 0 ? "-$" : "$") + Math.round(Math.abs(v)).toLocaleString();
  const adj = d.adjustments?.totalAdjustments;
  const expTags = {
    agi: typeof adj === "number" ? `Adjustments: ${usd(adj)}` : null,
    tax: totalTax === 0 && totalIncome !== 0 ? "Total tax: $0"
      : taxableIncome ? `Total tax ÷ taxable income: ${p1(totalTax / taxableIncome)}%`
      : totalIncome > 0 ? `Total tax ÷ total income: ${p1(totalTax / totalIncome)}%` : null,
    deduction: totalIncome > 0 ? `AGI − taxable income: ${p1((agi - taxableIncome) / totalIncome)}% of total income` : null,
    margin: totalIncome > 0 ? `Income after total tax: ${p1((totalIncome - totalTax) / totalIncome)}% of total income` : null,
  };
  if (!sig || typeof sig !== "object") F("A8-structure", "insights.signals missing");
  else for (const k of ["agi", "tax", "deduction", "margin"]) {
    if (!(k in sig)) { F("A8-structure", `signals.${k} missing`); continue; }
    const s = sig[k];
    if ((s?.label ?? null) !== expTags[k]) F("A8-structure", `signals.${k} is "${s?.label ?? null}" but the value and denominator from the input give "${expTags[k]}"`);
    if (s === null) continue;
    if ("level" in s) F("A8-structure", `signals.${k} still carries a colour level`);
    if (BAND_WORDS.test(s.label)) F("A8-structure", `signals.${k} contains a band word: "${s.label}"`);
    if (k !== "agi" && s.label !== "Total tax: $0" && !/(÷ (taxable|total) income|of total income)/.test(s.label)) F("A8-structure", `signals.${k} does not name its denominator: "${s.label}"`);
  }
  const sum = m.insights?.summary;
  if (sum !== null && !Array.isArray(sum)) F("A8-structure", "insights.summary must be null or array");
  if (Array.isArray(sum)) {
    if (sum.length === 0) F("A8-structure", "insights.summary is an empty array (contract: null when empty)");
    for (const it of sum) if (typeof it?.text !== "string" || !it.text || typeof it.metric !== "string") F("A8-structure", `bad summary item ${JSON.stringify(it)}`);
  }
  return { fails, skips };
}

export function checkPipeline(p) {
  const fails = [];
  const F = (a, msg) => fails.push({ assertion: a, message: msg });
  for (const k of ["incomeCagr", "afterTaxCagr", "taxRateDelta"]) {
    const v = p[k];
    if (v !== null && (typeof v !== "number" || !Number.isFinite(v))) F("A9-pipeline", `${k} = ${v}`);
  }
  const bad = [];
  walkNumbers({ strategyPhase: p.strategyPhase, trend: p.overriddenInsights, strategyTab: p.strategyTab, yearInsights: p.yearInsights, why: p.whyBullets, overview: p.overviewSentence }, "pipeline", bad);
  for (const b of bad) F("A9-pipeline", b);
  for (const n of collectNarrative(p)) if (typeof n.text !== "string" || !n.text.trim()) F("A9-pipeline", `empty narrative at ${n.surface}`);

  // A10 — wording, ALL cases: no advice, no take-home wording, no causal or planning claims
  for (const n of collectAllText(p)) {
    if (typeof n.text !== "string" || !n.text.trim()) { F("A10-wording", `empty text at ${n.surface}`); continue; }
    const hit = n.text.match(FORBIDDEN_WORDING);
    const gone = n.text.match(REMOVED_TERMS);
    if (gone) F("A10-wording", `removed term "${gone[0]}" at ${n.year ?? "all"} ${n.surface}: "${n.text.slice(0, 100)}"`);
    if (hit) F("A10-wording", `${n.year ?? "all"} ${n.surface}: "${hit[0]}" in "${n.text.slice(0, 100)}"`);
    if (BAD_TEXT.test(n.text)) F("A10-wording", `bad token at ${n.surface}: "${n.text.slice(0, 80)}"`);
  }
  p.metrics.forEach((m, i) => {
    // Composition shares: "100%" / "100.0%" may only be printed for a share that is exactly 100%
    for (const [k, v] of Object.entries(m.incomeBreakdown ?? {})) {
      if (v == null || v >= 1) continue;
      for (const digits of [0, 1]) if (/^100(\.0)?%$/.test(sharePct(v, digits))) F("A10-wording", `${p.results[i].year}: ${k} = ${v} would print as ${sharePct(v, digits)}`);
    }
    const yr = p.results[i].year;
    const wageLine = (p.whyBullets[yr] ?? []).find(b => b.startsWith("W-2 wages are "));
    if (wageLine && /are 100(\.0)?% of/.test(wageLine) && m.incomeBreakdown?.wagesPct !== 1) F("A10-wording", `${yr}: "${wageLine}" although the wage share is ${m.incomeBreakdown?.wagesPct}`);
  });
  for (const m of p.metrics) {
    if ("lowIncomeProfile" in m) F("A10-wording", "engine still reports lowIncomeProfile (the gate was removed)");
  }
  if (p.strategyTab?.actions?.length) F("A10-wording", "Priority Actions listed");

  // A11 — no percentage change from a zero or negative base; $0 total tax stated once
  if (p.results.length > 1) {
    const f0 = p.results[0].summary;
    const PCT_CHANGE = /\b(up|down) \d+(\.\d+)?%|— -?\d+% total change/;
    for (const t of p.trendInsights) {
      if (t.type === "income_growth" && !(f0.totalIncome > 0) && PCT_CHANGE.test(t.text)) F("A11-base", `income % change from a non-positive base: "${t.text.slice(0, 100)}"`);
      if (t.type === "tax_efficiency" && !(f0.totalTax > 0) && PCT_CHANGE.test(t.text)) F("A11-base", `tax % change from a zero/negative base: "${t.text.slice(0, 100)}"`);
      if (t.type === "after_tax" && !(f0.totalIncome - f0.totalTax > 0) && PCT_CHANGE.test(t.text)) F("A11-base", `after-total-tax % change from a non-positive base: "${t.text.slice(0, 100)}"`);
    }
    for (const b of p.strategyTab?.incomeBullets ?? []) if (!(f0.totalIncome > 0) && PCT_CHANGE.test(b)) F("A11-base", `print income % change from a non-positive base: "${b.slice(0, 100)}"`);
    for (const b of p.strategyTab?.taxBullets ?? []) if (b.startsWith("Total tax:") && !(f0.totalTax > 0) && PCT_CHANGE.test(b)) F("A11-base", `print tax % change from a zero/negative base: "${b.slice(0, 100)}"`);
    p.results.forEach((r, i) => {
      if (i === 0) return;
      const prior = p.results[i - 1].summary.totalIncome;
      for (const b of p.whyBullets[r.year] ?? []) if (b.startsWith("total income") && !(prior > 0) && PCT_CHANGE.test(b)) F("A11-base", `${r.year}: year-over-year % from a non-positive prior year: "${b.slice(0, 100)}"`);
    });
  }
  p.results.forEach((r, i) => {
    const m = p.metrics[i];
    const texts = [...(m.insights?.summary ?? []).map(s => s.text), ...(p.verticalInsights?.[r.year] ?? []), p.yearInsights[i]?.taxSegment ?? ""];
    if (r.summary.totalTax === 0) {
      for (const t of texts) if (/(^|[^0-9])0\.0%/.test(t) && /tax/i.test(t) && !/AGI − taxable income/.test(t)) F("A11-base", `${r.year}: 0.0% rate quoted in a sentence although total tax is $0: "${t.slice(0, 100)}"`);
    }
    // Undefined ratios are reported as n/a with a reason, never as a number
    if (m.effectiveTaxRate == null && r.summary.totalTax !== 0) {
      const v = (p.verticalInsights?.[r.year] ?? []).find(t => t.startsWith("Effective tax rate"));
      if (!v || !/n\/a — taxable income is \$0/.test(v)) F("A11-base", `${r.year}: undefined effective tax rate not shown as n/a with its reason`);
    }
  });
  return fails;
}

// Run one household end to end. Returns { exception, yearResults, pipelineFails, metrics }.
export function runHousehold(h) {
  const collected = toCollected(h);
  try {
    const p = runPipeline(collected);
    const yearResults = p.results.map((d, i) => ({ year: d.year, ...checkYear(d, p.metrics[i], h.tier) }));
    const pipelineFails = h.tier === "valid" ? checkPipeline(p) : [];
    return { exception: null, yearResults, pipelineFails, metrics: p.metrics, pipeline: p };
  } catch (e) {
    return { exception: e, yearResults: [], pipelineFails: [], metrics: null, pipeline: null };
  }
}

export function generatePopulation(seed, n) {
  const rng = makeRng(seed);
  const out = [];
  for (let i = 0; i < n; i++) out.push(generateHousehold(rng, i));
  return out;
}

// ── Main ────────────────────────────────────────────────────────────────────
function parseArgs(argv) {
  const o = { seed: DEFAULT_SEED, n: DEFAULT_N, showSkips: false };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--seed") o.seed = Number(argv[++i]);
    else if (argv[i] === "--n") o.n = Number(argv[++i]);
    else if (argv[i] === "--show-skips") o.showSkips = true;
    else if (/^\d+$/.test(argv[i])) o.seed = Number(argv[i]);
  }
  if (!Number.isInteger(o.seed)) throw new Error("seed must be an integer");
  return o;
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  const t0 = Date.now();
  console.log(`TaxVista fuzz — seed ${opts.seed}, ${opts.n} generated households + ${EDGE_CASES.length} edge + ${WARNED_CASES.length} warned + ${MALFORMED_CASES.length} malformed`);
  console.log(`Year window (MOST_RECENT_TAX_YEAR logic): ${[...YEAR_OPTIONS].sort().join(", ")}`);

  const population = generatePopulation(opts.seed, opts.n);
  const counts = { generated: 0, passed: 0, failed: 0, skippedAssertions: {}, invariantRejected: 0 };
  const coverage = { byFormMix: {}, byYears: {}, byProfile: {}, byFeature: {} };
  const bump = (o, k) => { o[k] = (o[k] ?? 0) + 1; };
  const validFailures = [];

  const runValidTier = (h, label) => {
    counts.generated++;
    const inv = generatorInvariantViolations(h);
    if (inv.length) { counts.invariantRejected++; validFailures.push({ h, label, generatorInvariant: inv }); return; }
    const mix = h.forms.every(f => f === "1040") ? "all-1040" : h.forms.every(f => f === "1040-NR") ? "all-1040-NR" : "mixed";
    bump(coverage.byFormMix, mix); bump(coverage.byYears, h.years.length); bump(coverage.byProfile, h.profile);
    for (const f of h.features) bump(coverage.byFeature, f);
    const res = runHousehold(h);
    const fails = [];
    if (res.exception) fails.push({ year: null, assertion: "A1-exception", message: String(res.exception?.stack ?? res.exception) });
    for (const yr of res.yearResults) {
      for (const f of yr.fails) fails.push({ year: yr.year, ...f });
      for (const s of yr.skips) bump(counts.skippedAssertions, `${s.assertion}: ${s.reason}`);
    }
    for (const f of res.pipelineFails) fails.push({ year: null, ...f });
    if (fails.length) { counts.failed++; validFailures.push({ h, label, fails, metrics: res.metrics }); }
    else counts.passed++;
  };

  population.forEach(h => runValidTier(h, "generated"));
  EDGE_CASES.forEach(h => runValidTier(h, "edge"));

  // Warned tier
  const warnedResults = [];
  for (const h of WARNED_CASES) {
    const res = runHousehold(h);
    const issues = [];
    if (res.exception) issues.push(`A1-exception: ${res.exception.message}`);
    for (const yr of res.yearResults) for (const f of yr.fails) issues.push(`${yr.year} ${f.assertion}: ${f.message}`);
    warnedResults.push({ h, issues, metrics: res.metrics });
  }

  // Malformed tier
  const malformedResults = [];
  for (const c of MALFORMED_CASES) {
    let outcome, detail = "";
    try {
      const m = calculateMetrics(c.data, c.compare);
      const bad = []; walkNumbers(m, "out", bad);
      outcome = bad.length ? "accepted-with-NaN/Infinity" : "accepted-clean";
      detail = bad.slice(0, 6).join("; ");
    } catch (e) { outcome = "throws"; detail = `${e.constructor.name}: ${e.message}`; }
    malformedResults.push({ id: c.id, outcome, detail });
  }

  // ── Report ──
  console.log("\n══════════════ VALID-TIER FAILURES ══════════════");
  if (validFailures.length === 0) console.log("(none)");
  for (const vf of validFailures) {
    console.log(`\n--- seed=${opts.seed} case=${vf.h.id} (${vf.label}, profile=${vf.h.profile}, years=${vf.h.years.map(y => y.year).join("/")}, forms=${vf.h.forms.join("/")})`);
    if (vf.generatorInvariant) { console.log(`  GENERATOR INVARIANT VIOLATED (case excluded): ${vf.generatorInvariant.join("; ")}`); continue; }
    for (const f of vf.fails) console.log(`  [${f.assertion}]${f.year ? ` year ${f.year}` : ""}: ${f.message}`);
    console.log("  INPUT:  " + JSON.stringify(toCollected(vf.h)));
    console.log("  OUTPUT: " + JSON.stringify(vf.metrics));
  }

  console.log("\n══════════════ WARNED-TIER RESULTS (UI warns but still analyzes; informational) ══════════════");
  for (const w of warnedResults) {
    console.log(`${w.h.id}: ${w.issues.length ? w.issues.join(" | ") : "no finiteness issues"}`);
  }

  console.log("\n══════════════ MALFORMED-TIER RESULTS (not reachable from UI; informational) ══════════════");
  for (const m of malformedResults) console.log(`${m.id}: ${m.outcome}${m.detail ? " — " + m.detail : ""}`);

  console.log("\n══════════════ COUNTS ══════════════");
  console.log(`generated (incl. edge): ${counts.generated}`);
  console.log(`passed:                 ${counts.passed}`);
  console.log(`failed:                 ${counts.failed}`);
  console.log(`generator-rejected:     ${counts.invariantRejected}`);
  console.log(`warned tier:            ${warnedResults.length} cases, ${warnedResults.filter(w => w.issues.length).length} with finiteness/exception issues`);
  console.log(`malformed tier:         ${malformedResults.length} cases — ${["throws", "accepted-clean", "accepted-with-NaN/Infinity"].map(k => `${k}: ${malformedResults.filter(m => m.outcome === k).length}`).join(", ")}`);
  console.log("skipped assertions by reason (per year-case):");
  for (const [k, v] of Object.entries(counts.skippedAssertions).sort()) console.log(`  ${String(v).padStart(6)}  ${k}`);

  console.log("\n══════════════ COVERAGE ══════════════");
  console.log("by form mix:   " + JSON.stringify(coverage.byFormMix));
  console.log("by # of years: " + JSON.stringify(Object.fromEntries(Object.entries(coverage.byYears).sort())));
  console.log("by profile:    " + JSON.stringify(coverage.byProfile));
  console.log("by feature:    " + JSON.stringify(coverage.byFeature));
  console.log(`\nDone in ${Date.now() - t0} ms. Exit code ${counts.failed ? 1 : 0}.`);
  process.exit(counts.failed ? 1 : 0);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
