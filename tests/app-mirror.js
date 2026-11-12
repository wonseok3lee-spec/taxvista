// tests/app-mirror.js
// Node-side mirror of the multi-year / narrative logic that lives inside the React component
// src/TaxVista_Step1.jsx. The component cannot be imported in plain Node (JSX + React state), so
// the pure parts are ported here VERBATIM. calculateMetrics itself is imported from src/ — only the
// orchestration around it is mirrored. If TaxVista_Step1.jsx changes, re-sync this file.
// (tests/focused.js additionally renders the real component, so drift between this mirror and the
// app shows up there.)
//
// DEMO_CASES are NOT copied: they are extracted from the JSX source text at runtime so the
// review always sees the landing-page data as it actually is.

import { readFileSync } from "node:fs";
import { calculateMetrics } from "../src/utils/calculateMetrics.js";

const JSX_URL = new URL("../src/TaxVista_Step1.jsx", import.meta.url);

// ── Year window for the WIZARD's year buttons (JSX "YEAR RANGE LOGIC") ──────
// Demo cases no longer depend on it: every demo row carries an explicit tax year.
export function mostRecentTaxYear(today = new Date()) {
  const curYear = today.getFullYear();
  const march1 = new Date(curYear, 2, 1);
  return today >= march1 ? curYear - 1 : curYear - 2;
}
export const MOST_RECENT_TAX_YEAR = mostRecentTaxYear();
export const YEAR_OPTIONS = Array.from({ length: 5 }, (_, i) => MOST_RECENT_TAX_YEAR - i);

// ── parseNum (JSX) ──────────────────────────────────────────────────────────
export function parseNum(v) {
  if (v == null || v === "") return null;
  const n = parseFloat(String(v).replace(/[$,\s]/g, ""));
  return isNaN(n) ? null : n;
}

// ── Shared text helpers (JSX "SHARED TEXT HELPERS") ─────────────────────────
export const fmtDollars = (v) => v == null ? "—" : (v < 0 ? "-$" : "$") + Math.round(Math.abs(v)).toLocaleString();
export const pctChange = (from, to) => from > 0 && to != null ? (to - from) / from : null;
export const changeText = (c) => {
  if (c == null) return "change n/a";
  if (c === 0) return "unchanged";
  const p = Math.abs(c * 100);
  return `${c > 0 ? "up" : "down"} ${p >= 10 ? p.toFixed(0) : p.toFixed(1)}%`;
};
export const sharePct = (frac, digits = 1) => {
  if (frac == null) return "n/a";
  let s = (frac * 100).toFixed(digits);
  if (frac < 1 - 1e-9 && Number(s) >= 100) {
    if (digits === 0) return sharePct(frac, 1);
    s = (100 - Math.pow(10, -digits)).toFixed(digits);
  }
  return s + "%";
};
const pf = (v) => v != null ? (v * 100).toFixed(1) + "%" : "n/a";

// Lines shown next to every income-composition chart or table (same wording everywhere):
//   • each negative component with its dollar amount, and
//   • how the entered total income relates to the components entered — a reconciliation when they add up,
//     the plain difference when they do not. Nothing is adjusted to make them agree.
export const compositionLines = (c, where = "chart") => {
  if (!c) return [];
  const out = [];
  const not = where === "chart" ? "not shown in the chart" : "not included in the shares";
  for (const l of c.losses) out.push(`${l.label}: −$${Math.round(Math.abs(l.amount)).toLocaleString()} (${not})`);
  if (c.enteredTotal != null && c.parts.some(p => p.entered)) {
    const breakdown = `positive sources ${fmtDollars(c.positiveTotal)} − losses ${fmtDollars(c.lossTotal)}`;
    if (Math.abs(c.unreconciled) <= 1) { if (c.lossTotal > 0) out.push(`Entered total income ${fmtDollars(c.enteredTotal)} = ${breakdown}`); }
    else out.push(`Entered total income ${fmtDollars(c.enteredTotal)}; the income sources entered add up to ${fmtDollars(c.componentSum)}${c.lossTotal > 0 ? ` (${breakdown})` : ""}, a difference of ${fmtDollars(c.unreconciled)}`);
  }
  return out;
};

// ── DEMO_CASES extraction (JSX "DEMO CASES") ────────────────────────────────
function buildDemoCase(id, label, summary, entries, note = null) {
  const forms = {};
  const data = {};
  entries.forEach(({ year, form, fields }) => {
    forms[year] = form;
    data[year] = fields;
  });
  const years = entries.map(e => e.year).sort((a, b) => a - b);
  return { id, label, summary, note, years, forms, data };
}

export function loadDemoCases() {
  const src = readFileSync(JSX_URL, "utf8");
  const start = src.indexOf("const DEMO_CASES = [");
  const end = src.indexOf("// ─── MAIN COMPONENT", start);
  if (start < 0 || end < 0) throw new Error("DEMO_CASES block not found in TaxVista_Step1.jsx — update app-mirror.js");
  let literal = src.slice(start + "const DEMO_CASES = ".length, end).trim();
  if (literal.endsWith(";")) literal = literal.slice(0, -1);
  // The literal is project source (not user input); it only references buildDemoCase.
  return new Function("buildDemoCase", `"use strict"; return (${literal});`)(buildDemoCase);
}

// ── Wizard cross-validation (JSX runValidation) ─────────────────────────────
export function runValidation(years, forms, data) {
  const warns = [];
  for (const y of years) {
    const d = data[y];
    if (!d) continue;
    const ti = parseNum(d.totalIncome);
    const adj = parseNum(d.adjustments) ?? 0;
    const agi = parseNum(d.agi);
    if (ti != null && agi != null && Math.abs(ti - adj - agi) > 1) warns.push(`${y}: Total Income - Adjustments ≠ AGI`);
    const taxableIncome = parseNum(d.taxableIncome);
    if (agi != null && taxableIncome != null && taxableIncome > Math.max(0, agi)) warns.push(`${y}: Taxable Income > AGI`);
    const totalTax = parseNum(d.totalTax);
    if (totalTax != null && totalTax < 0) warns.push(`${y}: Total Tax negative`);
    for (const [key, label] of [["wages", "W-2 Wages"], ["interest", "Taxable Interest"], ["dividends", "Ordinary Dividends"]]) {
      const v = parseNum(d[key]);
      if (v != null && v < 0) warns.push(`${y}: ${label} (${v}) can't be negative`);
    }
  }
  return warns;
}

// ── runAnalysis: wizard strings → collected objects (JSX runAnalysis) ───────
export function collectYears(years, forms, data) {
  const collected = years.map(y => {
    const d = data[y] ?? {};
    const isNR = forms[y] === "1040-NR";
    return {
      year: y,
      isNR,
      income: {
        wages:            parseNum(d.wages),
        interest:         parseNum(d.interest),
        dividends:        parseNum(d.dividends),
        socialSecurity:   parseNum(d.socialSec),
        capitalGains:     parseNum(d.capitalGains),
        additionalIncome: parseNum(d.otherIncome),
      },
      adjustments: { totalAdjustments: parseNum(d.adjustments) },
      deductions:  { itemized: parseNum(d.deductions) },
      summary: {
        totalIncome:          parseNum(d.totalIncome),
        adjustedGrossIncome:  parseNum(d.agi),
        taxableIncome:        parseNum(d.taxableIncome),
        totalTax:             parseNum(d.totalTax),
      },
    };
  });
  collected.sort((a, b) => a.year - b.year);
  return collected;
}

// ── Metrics loop with cross-year compare (JSX runAnalysis) ──────────────────
export function runMetrics(collected) {
  const computedMetrics = [];
  for (let i = 0; i < collected.length; i++) {
    const compare = {};
    if (i > 0 && computedMetrics[i - 1]) {
      compare.priorETR    = computedMetrics[i - 1].effectiveTaxRate;
      compare.priorDE     = computedMetrics[i - 1].deductionEfficiency;
      compare.priorATM    = computedMetrics[i - 1].afterTaxMargin;
      compare.priorIncome   = collected[i - 1].summary?.totalIncome ?? null;
      compare.priorCapGains = collected[i - 1].income?.capitalGains ?? null;
    }
    const prev = computedMetrics.slice(0, i);
    if (prev.length > 0) {
      const etrVals = prev.map(m => m.effectiveTaxRate).filter(v => v != null);
      const deVals  = prev.map(m => m.deductionEfficiency).filter(v => v != null);
      if (etrVals.length > 0) compare.avgETR = etrVals.reduce((s, v) => s + v, 0) / etrVals.length;
      if (deVals.length > 0)  compare.avgDE  = deVals.reduce((s, v) => s + v, 0) / deVals.length;
    }
    computedMetrics.push(calculateMetrics(collected[i], Object.keys(compare).length > 0 ? compare : undefined));
  }
  return computedMetrics;
}

// ── Full dashboard pipeline (mirrors derived state computed after runAnalysis) ──
export function runPipeline(collectedIn) {
  const results = [...collectedIn].sort((a, b) => a.year - b.year);
  const metrics = runMetrics(results);
  const metricMap = Object.fromEntries(results.map((r, i) => [r.year, metrics[i]]));

  // trendData (JSX)
  const trendData = metrics.map((m, i) => ({
    year:            results[i]?.year,
    wagesPct:        m.incomeBreakdown?.wagesPct ?? 0,
    capitalGainsPct: m.incomeBreakdown?.capitalGainsPct ?? 0,
    otherPct:        m.incomeBreakdown?.otherPct ?? 0,
    totalIncome:     results[i]?.summary?.totalIncome ?? null,
    totalTax:        results[i]?.summary?.totalTax ?? null,
    afterTaxIncome:  m.afterTaxIncome ?? null,
  })).sort((a, b) => a.year - b.year);

  // trendInsights (JSX)
  const trendInsights = (() => {
    if (trendData.length < 2) return [];
    const first = trendData[0];
    const last  = trendData[trendData.length - 1];
    const items = [];

    if (first.totalIncome != null && last.totalIncome != null) {
      let text = `Total income was ${fmtDollars(first.totalIncome)} in ${first.year} and ${fmtDollars(last.totalIncome)} in ${last.year}`;
      if (!(first.totalIncome > 0)) text += " (no percentage change: the starting value is not positive).";
      else if (first.totalIncome < 10000) text += " (no percentage change shown: the starting value is under $10,000).";
      else text += `, ${changeText(pctChange(first.totalIncome, last.totalIncome))}.`;
      items.push({ text, metric: "income", type: "income_growth" });
    }

    if (first.totalTax != null && last.totalTax != null) {
      let text;
      if (trendData.every(t => t.totalTax === 0)) text = "Total tax was $0 in every year entered.";
      else {
        text = `Total tax was ${fmtDollars(first.totalTax)} in ${first.year} and ${fmtDollars(last.totalTax)} in ${last.year}`;
        if (first.totalTax > 0) text += `, ${changeText(pctChange(first.totalTax, last.totalTax))}.`;
        else text += ` (no percentage change: the starting value is ${first.totalTax === 0 ? "$0" : "not positive"}).`;
      }
      items.push({ text, metric: "tax", type: "tax_efficiency" });
    }

    if (first.afterTaxIncome != null && last.afterTaxIncome != null) {
      let text = `Income after total tax was ${fmtDollars(first.afterTaxIncome)} in ${first.year} and ${fmtDollars(last.afterTaxIncome)} in ${last.year}`;
      if (first.afterTaxIncome > 0 && first.totalIncome >= 10000) text += `, ${changeText(pctChange(first.afterTaxIncome, last.afterTaxIncome))}.`;
      else text += ".";
      items.push({ text, metric: "afterTax", type: "after_tax" });
    }

    const wagesDelta = last.wagesPct - first.wagesPct;
    const gainsDelta = last.capitalGainsPct - first.capitalGainsPct;
    if (Math.abs(wagesDelta) > 0.05 || Math.abs(gainsDelta) > 0.05) {
      items.push({ text: `Of the positive income sources entered, W-2 wages were ${sharePct(first.wagesPct)} in ${first.year} and ${sharePct(last.wagesPct)} in ${last.year}; capital gain was ${sharePct(first.capitalGainsPct)} and ${sharePct(last.capitalGainsPct)}.`, metric: "income", type: "income_mix" });
    }

    return items;
  })();
  const overriddenInsights = trendInsights;

  // CAGR & tax delta (JSX)
  const _td0 = trendData[0];
  const _tdN = trendData[trendData.length - 1];
  const _tdYrs = trendData.length - 1;
  const safeCagr = (first, last, yrs) => {
    if (!(yrs > 0) || !(first > 0) || !(last > 0)) return null;
    const result = Math.pow(last / first, 1 / yrs) - 1;
    return Number.isFinite(result) ? result : null;
  };
  const incomeCagr = safeCagr(_td0?.totalIncome, _tdN?.totalIncome, _tdYrs);
  const afterTaxCagr = safeCagr(_td0?.afterTaxIncome, _tdN?.afterTaxIncome, _tdYrs);
  const _m0 = _td0 ? metricMap[_td0.year] : null;
  const _mN = _tdN ? metricMap[_tdN.year] : null;
  const taxRateDelta = _m0?.effectiveTaxRate != null && _mN?.effectiveTaxRate != null
    ? _mN.effectiveTaxRate - _m0.effectiveTaxRate : null;
  const _lowBase = _td0?.totalIncome != null && _td0.totalIncome < 10000;

  // Income trend descriptor (JSX strategyPhase) — ported verbatim
  const strategyPhase = (() => {
    const cagr = incomeCagr ?? afterTaxCagr;
    if (cagr == null || trendData.length < 2) return null;
    const years = trendData.length;
    const lowBase = trendData[0]?.totalIncome != null && trendData[0].totalIncome < 10000;
    const latestDE = _mN?.deductionEfficiency;
    const basis = incomeCagr != null ? "total income" : "income after total tax";

    let phase;
    if (lowBase && cagr > 0.12) phase = "Rising income (first year under $10,000)";
    else if (cagr > 0.12)       phase = "Rapidly rising income";
    else if (cagr > 0.04)       phase = "Rising income";
    else if (cagr >= 0.02)      phase = "Slowly rising income";
    else if (cagr >= 0)         phase = "Steady income";
    else                        phase = "Declining income";

    // Peak fact (same condition as before: CAGR > 12%, not low base, latest year > 15% below the peak)
    let peakLine = null;
    if (!lowBase && cagr > 0.12) {
      const peakIncome = Math.max(...trendData.map(t => t.totalIncome ?? 0));
      const peakYear = trendData.find(t => t.totalIncome === peakIncome)?.year;
      const latestIncome = _tdN?.totalIncome ?? 0;
      if (peakYear && peakYear !== _tdN?.year && latestIncome < peakIncome * 0.85) {
        peakLine = `Total income peaked at ${fmtDollars(peakIncome)} in ${peakYear}; ${_tdN?.year} is ${((1 - latestIncome / peakIncome) * 100).toFixed(1)}% below that peak`;
      }
    }
    // Capital gain share fact(s)
    const gainLines = results
      .map(r => ({ year: r.year, share: metricMap[r.year]?.capitalGainShare }))
      .filter(x => x.share != null)
      .map(x => `Capital gains were ${(x.share * 100).toFixed(1)}% of total income in ${x.year}`);

    const zeroTaxYears = trendData.filter(t => t.totalTax === 0).length;
    const zeroTaxLine = zeroTaxYears > 0 ? `Total tax (Line 24) was $0 in ${zeroTaxYears} of ${years} years` : null;
    const rateLine = taxRateDelta != null
      ? `Effective tax rate: ${pf(_m0.effectiveTaxRate)} (${_td0.year}) → ${pf(_mN.effectiveTaxRate)} (${_tdN.year})`
      : `Effective tax rate change: n/a (no effective tax rate in ${_td0?.year} or ${_tdN?.year})`;
    const characteristics = [
      lowBase
        ? `Total income started below $10,000 (${fmtDollars(_td0?.totalIncome)} in ${_td0?.year}), so the annualized rate is not shown`
        : `${(cagr * 100).toFixed(1)}% average yearly change in ${basis} (${_td0?.year}–${_tdN?.year})`,
      peakLine,
      ...gainLines,
      rateLine,
      latestDE != null ? `AGI − taxable income: ${pf(latestDE)} of total income in ${_tdN?.year}` : null,
      zeroTaxLine,
    ].filter(Boolean);
    const facts = [peakLine, ...gainLines].filter(Boolean);
    const note = facts.length ? facts.join(". ") + "." : zeroTaxLine ? `${zeroTaxLine}.` : taxRateDelta != null ? `${rateLine}.` : "";

    return { years, cagr, phase, note, characteristics, basis };
  })();

  // Summary-bar income-trend sentence (JSX "Static — multi-year income trend")
  const overviewSentence = strategyPhase
    ? `Income trend over ${strategyPhase.years} years: ${strategyPhase.phase}${_lowBase ? "" : ` (${(strategyPhase.cagr * 100).toFixed(1)}% a year on average in ${strategyPhase.basis})`}. ${strategyPhase.note}`.trim()
    : `Income trend: n/a (${trendData.length < 2 ? "only one tax year was entered" : "the first or last year's total income is not positive"})`;

  // Year line of the summary bar (JSX yearInsight + its markup) — text only
  const yearInsight = (year) => {
    const r = results.find(res => res.year === year);
    const m = metricMap[year];
    if (!r || !m) return null;
    const etr = m.effectiveTaxRate;
    const de  = m.deductionEfficiency;
    const tax = r.summary?.totalTax ?? null;
    const taxSegment = tax === 0 ? "Total tax: $0"
      : m.taxToIncome != null ? `Total tax: ${strategyPhase ? "" : `${fmtDollars(tax)} — `}${pf(m.taxToIncome)} of total income (${etr != null ? `${pf(etr)} of taxable income` : "n/a of taxable income: taxable income is $0"})`
      : `Total tax: ${fmtDollars(tax)} (rate n/a: total income is not positive)`;
    const deSegment = de != null ? `AGI − taxable income: ${pf(de)} of total income` : "AGI − taxable income: n/a (total income is not positive)";
    return { year, etr, de, ati: m.afterTaxIncome, tti: m.taxToIncome, tax, taxSegment, deSegment };
  };

  // Year-over-year facts (JSX whyBullets)
  const whyBullets = (year) => {
    const r = results.find(res => res.year === year);
    const m = metricMap[year];
    if (!r || !m) return [];
    const rPrior   = results.filter(res => res.year < year).sort((a, b) => b.year - a.year)[0] ?? null;
    const mPrior   = rPrior ? metricMap[rPrior.year] : null;
    const ti       = r.summary?.totalIncome;
    const tiPrior  = rPrior?.summary?.totalIncome;
    const etr      = m.effectiveTaxRate;
    const etrPrior = mPrior?.effectiveTaxRate;
    const wagesPct = m.incomeBreakdown?.wagesPct;
    const bullets = [];
    if (rPrior && ti != null && tiPrior != null) {
      bullets.push(tiPrior > 0
        ? `total income ${changeText(pctChange(tiPrior, ti))} from ${rPrior.year} (${fmtDollars(tiPrior)} to ${fmtDollars(ti)})`
        : `total income was ${fmtDollars(tiPrior)} in ${rPrior.year} and ${fmtDollars(ti)} in ${r.year} (no percentage change: the prior value is not positive)`);
    }
    const taxNow = r.summary?.totalTax, taxPrior = rPrior?.summary?.totalTax;
    if (rPrior && (taxNow === 0 || taxPrior === 0) && taxNow != null && taxPrior != null) {
      // $0 total tax in either year: give the dollar figures instead of a 0.0% rate
      bullets.push(`total tax was ${fmtDollars(taxPrior)} in ${rPrior.year} and ${fmtDollars(taxNow)} in ${r.year}`);
    } else if (rPrior && etr != null && etrPrior != null) {
      bullets.push(`effective tax rate was ${pf(etrPrior)} in ${rPrior.year} and ${pf(etr)} in ${r.year}`);
    }
    if (wagesPct != null) bullets.push(`W-2 wages are ${sharePct(wagesPct)} of the positive income sources entered`);
    return bullets.slice(0, 3);
  };

  // Peak year (JSX peakRiskYear / peakYearText)
  const peakRiskYear = (() => {
    if (results.length < 3) return null;
    const peakIncYear = results.reduce((a, b) => (b.summary?.totalIncome ?? 0) > (a.summary?.totalIncome ?? 0) ? b : a).year;
    const etrVals = results.map(r => ({ y: r.year, e: metricMap[r.year]?.effectiveTaxRate })).filter(v => v.e != null);
    const deVals  = results.map(r => ({ y: r.year, d: metricMap[r.year]?.deductionEfficiency })).filter(v => v.d != null);
    if (etrVals.length < 2 || deVals.length < 2) return null;
    const highETRYear = etrVals.reduce((a, b) => b.e > a.e ? b : a).y;
    const lowDEYear   = deVals.reduce((a, b) => b.d < a.d ? b : a).y;
    if (peakIncYear === highETRYear && highETRYear === lowDEYear) return peakIncYear;
    return null;
  })();
  const peakRiskText = peakRiskYear
    ? `${peakRiskYear} has the highest total income, the highest effective tax rate and the lowest AGI − taxable income as a share of total income, of the years entered.`
    : null;

  // 1040-NR → 1040 (JSX nrTransitionYear / nrTransitionText)
  const nrTransitionYear = (() => {
    if (results.length < 2) return null;
    const sorted = [...results].sort((a, b) => a.year - b.year);
    for (let i = 1; i < sorted.length; i++) {
      if (sorted[i - 1].isNR && !sorted[i].isNR) return sorted[i].year;
    }
    return null;
  })();
  const nrTransitionText = nrTransitionYear
    ? `The form entered changes from 1040-NR to 1040 in ${nrTransitionYear}.`
    : null;

  // Print report sentences (JSX "Print Report" pre-compute)
  const strategyTab = (() => {
    if (results.length === 0) return null;
    const _sorted = [...results].sort((a, b) => a.year - b.year);
    const _multi = _sorted.length > 1;
    const _first = _sorted[0];
    const _last  = _sorted[_sorted.length - 1];
    const _mFirst = metricMap[_first.year];
    const _mLast  = metricMap[_last.year];
    const _fmtD = fmtDollars;
    const _fmtP = (v) => v != null ? (v * 100).toFixed(1) + "%" : "n/a";
    const _signedD = (v) => (v >= 0 ? "+" : "−") + "$" + Math.round(Math.abs(v)).toLocaleString();
    const _lb = _first.summary?.totalIncome != null && _first.summary.totalIncome < 10000;
    const _span = `${_first.year}–${_last.year}`;

    const _latestM = _tdN ? metricMap[_tdN.year] : null;
    const _latestR = _tdN ? results.find(r => r.year === _tdN.year) : null;
    const _explain = "Summary of the income and tax figures you entered.";

    const _proseParts = [];
    const _zeroTaxLatest = _latestR?.summary?.totalTax === 0;
    if (_latestR && _latestM) {
      const _ti = _fmtD(_latestR.summary?.totalIncome);
      if (_zeroTaxLatest) {
        _proseParts.push(`In ${_latestR.year}, you reported ${_ti} in total income and $0 in total tax (Line 24).`);
      } else {
        const _rateParts = [
          _latestM.effectiveTaxRate != null ? `${_fmtP(_latestM.effectiveTaxRate)} of taxable income` : "effective tax rate n/a because taxable income is $0",
          _latestM.taxToIncome != null ? `${_fmtP(_latestM.taxToIncome)} of total income` : null,
        ].filter(Boolean).join(" and ");
        _proseParts.push(`In ${_latestR.year}, you reported ${_ti} in total income and ${_fmtD(_latestR.summary?.totalTax)} in total tax (Line 24): ${_rateParts}.`);
      }
      if (_multi && taxRateDelta != null && Math.abs(taxRateDelta) > 0.01) {
        _proseParts.push(`Over ${_span}, the effective tax rate went from ${_fmtP(_mFirst?.effectiveTaxRate)} to ${_fmtP(_mLast?.effectiveTaxRate)} (${taxRateDelta > 0 ? "+" : "−"}${Math.abs(taxRateDelta * 100).toFixed(1)} percentage points).`);
      }
    }

    const _incomeBullets = [], _taxBullets = [], _changeBullets = [], _afterTaxBullets = [], _compBullets = [], _dedBullets = [], _noteBullets = [];

    if (_multi) {
      const fi = _first.summary?.totalIncome, li = _last.summary?.totalIncome;
      if (fi != null && li != null) {
        const tail = !(fi > 0) ? " — no percentage change (the starting value is not positive)"
          : _lb ? " — percentage change not shown (the starting value is under $10,000)"
          : ` — ${((li - fi) / fi * 100).toFixed(0)}% total change`;
        _incomeBullets.push(`Total income: ${_fmtD(fi)} (${_first.year}) → ${_fmtD(li)} (${_last.year})${tail}.`);
      }
      if (incomeCagr != null && !_lb) _incomeBullets.push(`Annualized growth rate: ${(incomeCagr * 100).toFixed(1)}%.`);
      const incs = _sorted.map(r => r.summary?.totalIncome).filter(v => v != null);
      if (incs.length >= 3) { const yoy = incs.slice(1).map((v, i) => `${_sorted[i].year}→${_sorted[i+1].year}: ${incs[i] > 0 ? ((v - incs[i]) / incs[i] * 100).toFixed(0) + "%" : "n/a"}`).join("; "); _incomeBullets.push(`Year-over-year: ${yoy}.`); }
    } else if (_first.summary?.totalIncome != null) _incomeBullets.push(`Total income: ${_fmtD(_first.summary.totalIncome)}.`);

    if (_multi) {
      const etrVals = _sorted.map(r => ({ y: r.year, e: metricMap[r.year]?.effectiveTaxRate })).filter(x => x.e != null);
      if (etrVals.length >= 2) _taxBullets.push(`Effective tax rate: ${_fmtP(etrVals[0].e)} (${etrVals[0].y}) → ${_fmtP(etrVals[etrVals.length-1].e)} (${etrVals[etrVals.length-1].y}).`);
      const ft = _first.summary?.totalTax, lt = _last.summary?.totalTax;
      if (ft != null && lt != null) _taxBullets.push(`Total tax: ${_fmtD(ft)} (${_first.year}) → ${_fmtD(lt)} (${_last.year})${ft > 0 ? `, ${changeText(pctChange(ft, lt))}` : ""}.`);
    } else if (_first.summary?.totalTax === 0) _taxBullets.push("Total tax: $0."); // single year, $0 tax: dollars instead of a 0.0% rate
    else if (_mFirst?.effectiveTaxRate != null) _taxBullets.push(`Effective tax rate: ${_fmtP(_mFirst.effectiveTaxRate)}.`);
    else _taxBullets.push("Effective tax rate: n/a (taxable income is $0).");

    if (_multi) {
      const fi = _first.summary?.totalIncome, li = _last.summary?.totalIncome, ft = _first.summary?.totalTax, lt = _last.summary?.totalTax;
      if (fi != null && li != null && ft != null && lt != null) {
        _changeBullets.push(`Over ${_span}: total income ${_signedD(li - fi)}, total tax ${_signedD(lt - ft)}, income after total tax ${_signedD((li - lt) - (fi - ft))}.`);
      }
      if (_mFirst?.afterTaxMargin != null && _mLast?.afterTaxMargin != null) _changeBullets.push(`Income after total tax ÷ total income: ${_fmtP(_mFirst.afterTaxMargin)} (${_first.year}) → ${_fmtP(_mLast.afterTaxMargin)} (${_last.year}).`);
    }

    if (_multi) {
      if (_mFirst?.afterTaxIncome != null && _mLast?.afterTaxIncome != null) _afterTaxBullets.push(`Income after total tax: ${_fmtD(_mFirst.afterTaxIncome)} (${_first.year}) → ${_fmtD(_mLast.afterTaxIncome)} (${_last.year}).`);
      if (_mLast?.afterTaxMargin != null) _afterTaxBullets.push(`${_last.year}: income after total tax is ${_fmtP(_mLast.afterTaxMargin)} of total income.`);
    } else if (_mFirst?.afterTaxIncome != null) _afterTaxBullets.push(`Income after total tax: ${_fmtD(_mFirst.afterTaxIncome)}, which is ${_fmtP(_mFirst.afterTaxMargin)} of total income.`);

    {
      const wL = _mLast?.incomeBreakdown?.wagesPct;
      const wF = _mFirst?.incomeBreakdown?.wagesPct;
      if (wL != null) _compBullets.push(`${_last.year}: ${sharePct(wL)} of the positive income sources entered are W-2 wages.`);
      if (_multi && wF != null && wL != null && Math.abs(wL - wF) > 0.05) _compBullets.push(`W-2 wage share of the positive income sources entered: ${sharePct(wF)} (${_first.year}) → ${sharePct(wL)} (${_last.year}).`);
      for (const t of compositionLines(_mLast?.composition, "print")) _compBullets.push(`${_last.year} — ${t}.`);
    }

    if (_mLast?.deductionEfficiency != null) _dedBullets.push(`${_last.year}: AGI − taxable income is ${_fmtP(_mLast.deductionEfficiency)} of total income.`);
    if (_multi && _mFirst?.deductionEfficiency != null && _mLast?.deductionEfficiency != null && Math.abs(_mLast.deductionEfficiency - _mFirst.deductionEfficiency) > 0.03) _dedBullets.push(`AGI − taxable income (% of total income): ${_fmtP(_mFirst.deductionEfficiency)} (${_first.year}) → ${_fmtP(_mLast.deductionEfficiency)} (${_last.year}).`);

    {
      const _zeroYrs = _sorted.filter(r => r.summary?.totalTax === 0).length;
      if (_zeroYrs > 0) _noteBullets.push(`Total tax (Line 24) was $0 in ${_zeroYrs} of ${_sorted.length} year${_sorted.length !== 1 ? "s" : ""}.`);
      _noteBullets.push("Line 24 can include taxes other than income tax, such as self-employment tax. It does not include refundable credits or tax withheld; those are reported as payments.");
    }

    return {
      explain: _explain, prose: _proseParts,
      incomeBullets: _incomeBullets, taxBullets: _taxBullets, changeBullets: _changeBullets, afterTaxBullets: _afterTaxBullets,
      compBullets: _compBullets, dedBullets: _dedBullets, noteBullets: _noteBullets,
    };
  })();

  // Vertical tab "Analysis Insight Engine" (JSX vInsights) — sentence parts joined to plain text.
  const verticalInsights = (year) => {
    const vResult = results.find(r => r.year === year);
    const vMetric = metricMap[year];
    if (!vMetric) return [];
    const ins = [];
    const s = vResult?.summary ?? {};
    const cgRaw = vResult?.income?.capitalGains;
    const vCapLoss = cgRaw != null && cgRaw < 0 ? Math.abs(cgRaw) : null;
    if (s.totalTax === 0) {
      ins.push(`Total tax: $0${s.taxableIncome > 0 ? ` on ${fmtDollars(s.taxableIncome)} of taxable income` : "; taxable income is $0"}`);
    } else if (vMetric.effectiveTaxRate != null) {
      const validRates = metrics.filter(m => m?.effectiveTaxRate != null);
      const avgETR = validRates.length > 1 ? validRates.reduce((sum, m) => sum + m.effectiveTaxRate, 0) / validRates.length : null;
      ins.push(`Effective tax rate: ${pf(vMetric.effectiveTaxRate)} — total tax ÷ taxable income${avgETR != null ? `; the ${validRates.length}-year average is ${pf(avgETR)}` : ""}`);
    } else {
      ins.push(`Effective tax rate: n/a — taxable income is $0${s.totalTax != null ? `; total tax is ${fmtDollars(s.totalTax)}` : ""}`);
    }
    const b = vMetric.incomeBreakdown;
    if (b && b.wagesPct != null) {
      const inv = (b.capitalGainsPct ?? 0) + (b.interestPct ?? 0) + (b.dividendsPct ?? 0);
      ins.push(`Investment income: ${sharePct(inv)} of the positive income sources entered (interest, dividends and capital gain)${vCapLoss != null ? `; a capital loss of ${fmtDollars(vCapLoss)} is not part of these shares` : ""}`);
    } else {
      ins.push("Investment income: n/a — no positive income component was entered");
    }
    if (vMetric.deductionEfficiency != null) ins.push(`AGI − taxable income: ${pf(vMetric.deductionEfficiency)} of total income`);
    else ins.push("AGI − taxable income (% of total income): n/a — total income is not positive");
    return ins;
  };

  return {
    results, metrics, metricMap, trendData,
    verticalInsights: Object.fromEntries(results.map(r => [r.year, verticalInsights(r.year)])),
    trendInsights, overriddenInsights,
    incomeCagr, afterTaxCagr, taxRateDelta, lowBase: _lowBase,
    strategyPhase, overviewSentence,
    yearInsights: results.map(r => yearInsight(r.year)),
    whyBullets: Object.fromEntries(results.map(r => [r.year, whyBullets(r.year)])),
    peakRiskYear, nrTransitionYear, nrTransitionText, peakRiskText,
    strategyTab,
  };
}

// Collect every narrative string the app would render for a pipeline result, tagged by surface.
export function collectNarrative(p) {
  const out = [];
  p.metrics.forEach((m, i) => {
    const y = p.results[i].year;
    for (const [k, s] of Object.entries(m.insights?.signals ?? {})) if (s) out.push({ surface: `signal.${k}`, year: y, text: s.label });
    (m.insights?.summary ?? []).forEach(s => out.push({ surface: "insights.summary", year: y, text: s.text }));
    (m.observations ?? []).forEach(o => out.push({ surface: "observation", year: y, text: o.text }));
    compositionLines(m.composition, "chart").forEach(t => out.push({ surface: "composition", year: y, text: t }));
  });
  p.overriddenInsights.forEach(t => out.push({ surface: "trendInsights", year: null, text: t.text }));
  if (p.strategyPhase) {
    out.push({ surface: "strategyPhase.phase", year: null, text: p.strategyPhase.phase });
    p.strategyPhase.characteristics.forEach(c => out.push({ surface: "strategyPhase.characteristic", year: null, text: c }));
  }
  if (p.overviewSentence) out.push({ surface: "overview", year: null, text: p.overviewSentence });
  p.yearInsights.forEach(yi => {
    if (!yi) return;
    out.push({ surface: "yearInsight.tax", year: yi.year, text: yi.taxSegment });
    out.push({ surface: "yearInsight.de", year: yi.year, text: yi.deSegment });
  });
  for (const [y, bs] of Object.entries(p.whyBullets)) bs.forEach(b => out.push({ surface: "why", year: Number(y), text: b }));
  for (const [y, list] of Object.entries(p.verticalInsights ?? {})) list.forEach(t => out.push({ surface: "vertical.insight", year: Number(y), text: t }));
  if (p.nrTransitionText) out.push({ surface: "nrTransition", year: p.nrTransitionYear, text: p.nrTransitionText });
  if (p.peakRiskText) out.push({ surface: "peakYear", year: p.peakRiskYear, text: p.peakRiskText });
  const st = p.strategyTab;
  if (st) {
    out.push({ surface: "strategy.explain", year: null, text: st.explain });
    st.prose.forEach(t => out.push({ surface: "strategy.prose", year: null, text: t }));
    for (const k of ["incomeBullets", "taxBullets", "changeBullets", "afterTaxBullets", "compBullets", "dedBullets", "noteBullets"]) st[k].forEach(t => out.push({ surface: `strategy.${k}`, year: null, text: t }));
  }
  return out;
}

// Kept as an alias: every surface is now part of collectNarrative().
export const collectAllText = collectNarrative;
