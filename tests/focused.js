#!/usr/bin/env node
// tests/focused.js — focused checks against the PRODUCTION code:
//   • src/utils/calculateMetrics.js called directly, and
//   • the real component rendered headlessly (tests/render-harness.js): figures are typed into the
//     wizard or a demo is loaded, and the visible text of each tab and the print report is checked.
// tests/app-mirror.js is not used for any assertion here.
//
//   node tests/focused.js        exit code 1 if any check fails
//
// Cases: (1) positive income with $0 total tax, (2) negative AGI with zero taxable income,
// (3) zero taxable income with positive total tax, (4) wages plus small interest,
// (5) growth from a zero starting value, (6) demo years stable across future dates,
// (7) no advice / take-home / causal wording and no score, judgment label or flag name on any surface of any demo;
// every tag names its denominator; disclosures present; no name prompt, (8) validator still warns on real errors,
// (9) loss-year composition with its denominator and separate losses.

/* global process */
import { calculateMetrics, incomeComposition } from "../src/utils/calculateMetrics.js";
import { readFileSync } from "node:fs";
import { boot } from "./render-harness.js";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { FORBIDDEN_WORDING, REMOVED_TERMS, BAND_WORDS, DEFAULT_N, EDGE_CASES } from "./fuzz.js";

let pass = 0, fail = 0;
const ok = (cond, label, detail = "") => {
  if (cond) { pass++; console.log(`  ✓ ${label}`); }
  else { fail++; console.log(`  ✗ ${label}${detail ? ` — ${detail}` : ""}`); }
};
const section = (t) => console.log(`\n${t}`);
const year = (y, isNR, inc, [totalIncome, agi, taxable, tax]) => ({
  year: y, isNR,
  income: { wages: null, interest: null, dividends: null, socialSecurity: null, capitalGains: null, additionalIncome: null, ...inc },
  adjustments: { totalAdjustments: 0 }, deductions: { itemized: null },
  summary: { totalIncome, adjustedGrossIncome: agi, taxableIncome: taxable, totalTax: tax },
});
const allText = (r) => [r.overview, r.horizontal, ...Object.values(r.vertical), r.insights, r.print].join("\n");
const BAD = /NaN|Infinity|undefined/;
// Lines with advice / take-home / causal wording, or with a removed feature, label or flag name.
const forbiddenLines = (text) => text.split("\n").filter(l => FORBIDDEN_WORDING.test(l) || REMOVED_TERMS.test(l));
const REMOVED_OUTPUTS = ["healthScore", "healthLabel", "healthColor", "falseSignals", "primarySignal", "isLossDriven", "lowIncomeProfile"];
const tagLabels = (m) => Object.values(m.insights.signals).filter(Boolean).map(t => t.label);

// Line 24 of every demo row, as fixed in the data file (2021 … 2025).
const DEMO_LINE_24 = {
  "w2-employee":    [5159, 5600, 5763, 6235, 6954],
  "working-family": [923, 0, 0, 0, 0],
  "intl-student":   [405, 3164, 8996, 9068, 11860],
  "retiree":        [11978, 12444, 4460, 3410, 3506],
  "freelancer":     [5724, 7538, 7730, 13700, 20864],
  "equity-comp":    [20391, 22199, 36191, 24237, 25562],
  "re-investor":    [13984, 12683, 11314, 13553, 16259],
};
const DEMO_YEARS = [2021, 2022, 2023, 2024, 2025];
const num = (s) => Number(String(s).replace(/[$,\s]/g, ""));

// ─────────────────────────────── ENGINE (calculateMetrics.js) ───────────────────────────────
section("ENGINE 1 — positive income with $0 total tax");
{
  const m = calculateMetrics(year(2025, false, { wages: 30000 }, [30000, 30000, 10600, 0]));
  ok(m.effectiveTaxRate === 0 && m.taxToIncome === 0, "effective rate and tax / income are exactly 0");
  ok(m.afterTaxIncome === 30000 && m.afterTaxMargin === 1, "income after total tax = total income");
  const s = m.insights.summary.map(x => x.text);
  ok(s[0] === "Total tax: $0 on $10,600 of taxable income", "summary states total tax once in dollars", s[0]);
  ok(!s.some(t => /(^|[^0-9])0\.0%/.test(t)), "no 0.0% rate in any summary sentence", s.join(" | "));
  ok(JSON.stringify(tagLabels(m)) === JSON.stringify(["Adjustments: $0", "Total tax: $0", "AGI − taxable income: 64.7% of total income", "Income after total tax: 100.0% of total income"]), "tags are values with their denominators", tagLabels(m).join(" | "));
}
section("ENGINE 2 — negative AGI with zero taxable income");
{
  const m = calculateMetrics(year(2025, false, { wages: 12000, additionalIncome: -40000 }, [-28000, -28000, 0, 0]));
  ok(m.agiRatio === null && m.taxToIncome === null && m.deductionEfficiency === null && m.afterTaxMargin === null, "ratios over total income are null (not sign-flipped numbers)");
  ok(m.taxableRatio === null && m.effectiveTaxRate === null, "taxable / AGI and effective rate are null");
  const s = (m.insights.summary ?? []).map(x => x.text);
  ok(s.includes("Total tax: $0; taxable income is $0"), "summary: total tax $0, taxable income $0", s.join(" | "));
  ok(s.some(t => t.startsWith("AGI − taxable income (% of total income): n/a (total income is -$28,000, not positive)")), "AGI − taxable income share reported as n/a with its reason", s.join(" | "));
  ok(!BAD.test(JSON.stringify(m)), "no NaN / Infinity / undefined in the output");
}
section("ENGINE 3 — zero taxable income with positive total tax");
{
  const m = calculateMetrics(year(2025, true, { wages: 2000 }, [2000, 2000, 0, 600]));
  ok(m.effectiveTaxRate === null, "effective tax rate is null (taxable income is $0)");
  ok(Math.abs(m.taxToIncome - 0.3) < 1e-12 && m.afterTaxIncome === 1400, "tax / income 30%, income after total tax $1,400");
  const s = m.insights.summary.map(x => x.text);
  ok(s[0].startsWith("Effective tax rate: n/a (taxable income is $0); total tax is $600"), "summary says n/a with the reason and the dollar tax", s[0]);
  ok(m.insights.signals.tax.label === "Total tax ÷ total income: 30.0%", "tax tag falls back to the total-income denominator when taxable income is $0", m.insights.signals.tax.label);
}
section("ENGINE 4 — wages plus small interest");
{
  const m = calculateMetrics(year(2025, false, { wages: 36000, interest: 150, dividends: 0, capitalGains: 0, additionalIncome: 0 }, [36150, 36150, 12525, 0]));
  ok(Math.abs(m.incomeBreakdown.wagesPct - 36000 / 36150) < 1e-12, "wage share = 36,000 / 36,150 (99.585…%)");
  ok(m.incomeBreakdown.wagesPct < 1, "wage share is below 100%");
  const b = m.incomeBreakdown;
  ok(Math.abs(b.wagesPct + b.capitalGainsPct + b.interestPct + b.dividendsPct + b.otherPct - 1) < 1e-9, "shares sum to 100%");
}
section("ENGINE 5 — growth from a zero starting value");
{
  const prior = calculateMetrics(year(2024, false, { wages: 0 }, [0, 0, 0, 0]));
  const m = calculateMetrics(year(2025, false, { wages: 48000 }, [48000, 48000, 33400, 3700]), { priorETR: prior.effectiveTaxRate, priorDE: prior.deductionEfficiency, priorATM: prior.afterTaxMargin, priorIncome: 0, priorCapGains: 0 });
  ok(m.observations.length === 0, "no year-over-year observation from a zero prior year");
  ok(!BAD.test(JSON.stringify(m)), "no NaN / Infinity / undefined in the output");
  ok(prior.insights.summary === null, "all-zero year has no summary sentences");
}
section("ENGINE — income composition in a loss year (Real Estate Investor 2023 figures)");
{
  const income = { wages: 101000, interest: 400, dividends: 300, capitalGains: 0, additionalIncome: -15000 };
  const c = incomeComposition(income, 86700);
  ok(c.positiveTotal === 101700 && c.lossTotal === 15000 && c.componentSum === 86700 && c.unreconciled === 0, "positive sources $101,700 − losses $15,000 = entered total $86,700", JSON.stringify({ p: c.positiveTotal, l: c.lossTotal, s: c.componentSum, u: c.unreconciled }));
  ok(c.losses.length === 1 && c.losses[0].key === "additionalIncome" && c.losses[0].amount === -15000, "the loss is listed separately with its entered amount (−$15,000)");
  const share = Object.fromEntries(c.parts.map(p => [p.key, p.share]));
  ok(Math.abs(share.wages - 101000 / 101700) < 1e-12 && share.additionalIncome === 0, "wage share = 101,000 ÷ 101,700 of positive sources; the loss has no share");
  ok(Math.abs(c.parts.reduce((t, p) => t + p.share, 0) - 1) < 1e-9, "shares of positive sources sum to 100%");
  ok(income.additionalIncome === -15000 && c.enteredTotal === 86700, "entered figures are not changed");
  const m = calculateMetrics(year(2023, false, income, [86700, 86700, 72850, 11314]));
  ok(Math.abs(m.incomeBreakdown.wagesPct - share.wages) < 1e-12 && m.composition.lossTotal === 15000, "calculateMetrics reports the same shares and the same loss total");
  // Components that do not add up to the entered total: the difference is reported, nothing is adjusted.
  const gap = incomeComposition({ wages: 0, interest: 950, dividends: 2300, capitalGains: 500, additionalIncome: 25000 }, 51750);
  ok(gap.componentSum === 28750 && gap.unreconciled === 23000 && gap.losses.length === 0, "unreconciled difference reported as entered total − components ($23,000)");
}

section("ENGINE — no score, no flag names, tags name their denominator");
{
  const m = calculateMetrics(year(2025, false, { wages: 70000 }, [70000, 70000, 54250, 6954]));
  ok(REMOVED_OUTPUTS.every(k => !(k in m)), "health score, flag and gate outputs are gone", REMOVED_OUTPUTS.filter(k => k in m).join(", "));
  ok(JSON.stringify(tagLabels(m)) === JSON.stringify(["Adjustments: $0", "Total tax ÷ taxable income: 12.8%", "AGI − taxable income: 22.5% of total income", "Income after total tax: 90.1% of total income"]), "tags: value and denominator", tagLabels(m).join(" | "));
  ok(tagLabels(m).every(t => !BAND_WORDS.test(t)) && Object.values(m.insights.signals).every(t => !t || !("level" in t)), "no band word and no colour level in any tag");
  ok(forbiddenLines([...m.insights.summary.map(x => x.text), ...tagLabels(m)].join("\n")).length === 0, "summary sentences and tags contain no forbidden or removed wording");
  // Income down 34.9% with a lower rate: the sentences keep the figures and carry no name or rank.
  const drop = calculateMetrics(year(2023, false, { wages: 40000 }, [58500, 58500, 42800, 4460]), { priorETR: 12444 / 76900, priorDE: 12950 / 89850, priorATM: 0.86, priorIncome: 89850, priorCapGains: 0 });
  ok(drop.observations.some(o => o.text === "Total income fell 34.9% from the prior year ($89,850 to $58,500)."), "income-drop sentence keeps the percentage and both dollar amounts", drop.observations.map(o => o.text).join(" | "));
  ok(drop.observations.every(o => Object.keys(o).sort().join() === "key,text"), "observations carry only a sentence (no name, severity or score)");
  ok(forbiddenLines(drop.observations.map(o => o.text).join("\n")).length === 0, "observation sentences contain no flag name");
}

// ─────────────────────────────── RENDERED APP ───────────────────────────────
const app = await boot();
const wizardYears = (await app.demoOptions(), [...app.window.document.querySelectorAll(".tv-wiz-year-btn")].map(b => Number(b.textContent.trim())).sort((a, b) => a - b));
const [YA, YB] = wizardYears.slice(-2); // two most recent years the wizard offers today

section(`RENDER 1 — positive income with $0 total tax (typed into the wizard, ${YB})`);
{
  const r = await app.renderCustom([{ year: YB, fields: { wages: "30000", totalIncome: "30000", adjustments: "0", agi: "30000", deductions: "19400", taxableIncome: "10600", totalTax: "0" } }]);
  ok(r.warnings.length === 0, "validator raises no warning for $0 total tax with positive taxable income", r.warnings.join(" | "));
  const v = r.vertical[YB];
  ok(/Total Tax \| \$0 \|/.test(v) && /Effective Tax Rate \| 0\.0% \|/.test(v), "Vertical table shows Total Tax $0 and a genuine 0.0% effective rate");
  ok(/Total tax: \$0 on \$10,600 of taxable income/.test(v), "sentence states total tax once in dollars");
  // Table rows (contain "|") may show a genuine 0.0%; sentences about tax may not.
  // (Label–value rows such as "TAX / INCOME 0.0%" and "Eff. Tax Rate 0.0%" are table cells, not sentences.)
  const zeroRateLines = allText(r).split("\n").filter(l => !l.includes("|") && !/^(TAX \/ INCOME|Eff\. Tax Rate) [0-9.]+%$/.test(l) && /(tax rate|total tax|tax \/ income)[^\n]*[^0-9.]0\.0%/i.test(l));
  ok(zeroRateLines.length === 0, "no 0.0% tax rate inside a sentence", zeroRateLines.slice(0, 3).join(" ‖ "));
  ok(/Total Tax \$0/.test(r.print.replace(/\n/g, " ")), "print report KPI shows Total Tax $0 instead of a 0.0% rate");
  ok(!BAD.test(allText(r)), "no NaN / Infinity / undefined anywhere");
}
section(`RENDER 2 — negative AGI with zero taxable income (${YB})`);
{
  const r = await app.renderCustom([{ year: YB, fields: { wages: "12000", otherIncome: "-40000", totalIncome: "-28000", adjustments: "0", agi: "-28000", taxableIncome: "0", totalTax: "0" } }]);
  ok(!r.warnings.some(w => /greater than AGI/.test(w)), "validator: no 'taxable income greater than AGI' warning", r.warnings.join(" | "));
  ok(r.warnings.length === 0, "validator raises no warning at all", r.warnings.join(" | "));
  const v = r.vertical[YB];
  ok(/Adjusted Gross \/ Total \| n\/a \(total income is not positive\)/.test(v), "AGI / Total shows n/a with its reason");
  ok(/Taxable \/ Adjusted Gross \| n\/a \(AGI is not positive\)/.test(v), "Taxable / AGI shows n/a with its reason");
  ok(/Effective Tax Rate \| n\/a \(taxable income is \$0\)/.test(v), "Effective Tax Rate shows n/a with its reason");
  ok(/AGI − Taxable Income \(% of total income\) \| n\/a \(total income is not positive\)/.test(v), "AGI − Taxable Income (% of total income) shows n/a with its reason");
  ok(!BAD.test(allText(r)), "no NaN / Infinity / undefined anywhere");
}
section(`RENDER 3 — zero taxable income with positive total tax (1040-NR, ${YB})`);
{
  const r = await app.renderCustom([{ year: YB, form: "1040-NR", fields: { wages: "2000", totalIncome: "2000", adjustments: "0", agi: "2000", deductions: "0", taxableIncome: "0", necTax: "600", totalTax: "600" } }]);
  const v = r.vertical[YB];
  ok(/Effective Tax Rate \| n\/a \(taxable income is \$0\)/.test(v), "Effective Tax Rate shows n/a with its reason");
  ok(/Effective tax rate: n\/a \(taxable income is \$0\); total tax is \$600/.test(v), "sentence gives n/a, the reason and the dollar tax");
  ok(/Total Tax \| \$600 \|/.test(v) && /Income After Total Tax ÷ Total Income \| 70\.0% \|/.test(v), "Total Tax $600 and Income After Total Tax ÷ Total Income 70.0% are shown");
  ok(/Effective Tax Rate is n\/a for/.test(r.print), "print report explains the n/a rate");
  ok(!BAD.test(allText(r)), "no NaN / Infinity / undefined anywhere");
}
section(`RENDER 4 — wages plus small interest (${YA}–${YB})`);
{
  const r = await app.renderCustom([
    { year: YA, fields: { wages: "34000", interest: "140", totalIncome: "34140", adjustments: "0", agi: "34140", deductions: "21900", taxableIncome: "12240", totalTax: "0" } },
    { year: YB, fields: { wages: "36000", interest: "150", totalIncome: "36150", adjustments: "0", agi: "36150", deductions: "23625", taxableIncome: "12525", totalTax: "0" } },
  ]);
  ok(new RegExp(`${YB}: 99\\.6% of the positive income sources entered are W-2 wages\\.`).test(r.print), "print: 99.6% of the positive income sources entered are W-2 wages");
  ok(/W-2 wages are 99\.6% of the positive income sources entered/.test(r.overview), "summary bar: W-2 wages are 99.6%");
  ok(/\$36K \(99\.6%\)/.test(r.horizontal) && !/\$36K \(100%\)\n\$36K \(100%\)/.test(r.horizontal), "Income Sources chart label is 99.6%, not 100%");
  ok(/Wages 99\.6%/.test(r.vertical[YB]), "Vertical legend: Wages 99.6%");
  ok(!/100(\.0)?% of the (positive )?income sources/.test(allText(r)), "no '100% of the income sources' anywhere");
  ok(/Total tax was \$0 in every year entered\./.test(r.horizontal), "trend sentence: total tax was $0 in every year entered");
}
section(`RENDER 5 — growth from a zero starting value (${YA} = $0 → ${YB})`);
{
  const r = await app.renderCustom([
    { year: YA, fields: { wages: "0", totalIncome: "0", adjustments: "0", agi: "0", taxableIncome: "0", totalTax: "0" } },
    { year: YB, fields: { wages: "48000", totalIncome: "48000", adjustments: "0", agi: "48000", deductions: "14600", taxableIncome: "33400", totalTax: "3700" } },
  ]);
  const t = allText(r);
  ok(/no percentage change: the starting value is not positive/.test(r.horizontal), "income sentence says why there is no percentage change");
  ok(/Total tax was \$0 in \d{4} and \$3,700 in \d{4} \(no percentage change: the starting value is \$0\)/.test(r.horizontal), "tax sentence: no percentage from a $0 base");
  ok(!/\b(up|down) \d+(\.\d+)?%/.test(r.horizontal.split("Trend Narrative")[1] ?? ""), "no up/down percentage in the trend narrative");
  ok(new RegExp(`${YA}→${YB}`).test(r.print) === false || /: n\/a/.test(r.print), "print year-over-year step is n/a (only two years: no step list)");
  // A first year under $10,000 (here $0): no growth rate, with the reason.
  ok(/Income Growth Rate\nn\/a\n[^\n]*\nfirst year's total income is under \$10,000/.test(r.horizontal) && /Growth in Income After Total Tax\nn\/a\n[^\n]*\nfirst year's total income is under \$10,000/.test(r.horizontal), "both growth rates show n/a with the reason");
  ok(/Effective Tax Rate Change\nn\/a\ntaxable income is \$0 in the first or last year/.test(r.horizontal), "Effective Tax Rate Change shows n/a with its reason");
  ok(!BAD.test(t), "no NaN / Infinity / undefined anywhere");
  ok(!/[0-9]%.{0,20}total change/.test(r.print), "print: no '% total change' from a zero base");
}
section(`RENDER 10 — summary bar when no growth rate can be computed`);
{
  // (a) a single year entered
  const one = await app.renderCustom([{ year: YB, fields: { wages: "60000", totalIncome: "60000", adjustments: "0", agi: "60000", deductions: "14600", taxableIncome: "45400", totalTax: "6000" } }]);
  for (const [tab, t] of [["Overview", one.overview], ["Horizontal", one.horizontal], ["Vertical", one.vertical[YB]]]) {
    ok(/Year Summary/.test(t), `single year, ${tab}: the summary bar is shown`);
    ok(new RegExp(`${YB}\\s*—\\s*Total income\\s*:\\s*\\$60K\\s*·\\s*Income after total tax\\s*:\\s*\\$54K\\s*·\\s*Total tax\\s*:\\s*\\$6,000\\s*—\\s*10\\.0%\\s*of total income\\s*\\(13\\.2% of taxable income\\)\\s*·\\s*AGI − taxable income\\s*:\\s*24\\.3%\\s*of total income`).test(t),
      `single year, ${tab}: total income, income after total tax, total tax (dollars and both rates) and AGI − taxable income`, (t.match(new RegExp(`${YB}\\s*—\\s*Total income[^\\n]*`)) ?? [""])[0].slice(0, 220));
    ok(/Income trend\s*:\s*n\/a\s*\(only one tax year was entered\)/.test(t), `single year, ${tab}: income trend is n/a with its reason`);
  }
  ok(!/Income trend over/.test(allText(one)) && !/a year on average/.test(one.overview), "single year: no growth rate or trend label is shown");
  ok(!BAD.test(allText(one)), "single year: no NaN / Infinity / undefined anywhere");
  ok(forbiddenLines(allText(one)).length === 0, "single year: no advice / take-home / causal wording");

  // (b) two years, first year's total income is $0
  const zero = await app.renderCustom([
    { year: YA, fields: { wages: "0", totalIncome: "0", adjustments: "0", agi: "0", taxableIncome: "0", totalTax: "0" } },
    { year: YB, fields: { wages: "48000", totalIncome: "48000", adjustments: "0", agi: "48000", deductions: "14600", taxableIncome: "33400", totalTax: "3700" } },
  ]);
  ok(/Year Summary/.test(zero.overview) && new RegExp(`${YB}\\s*—\\s*Total income\\s*:\\s*\\$48K\\s*·\\s*Income after total tax\\s*:\\s*\\$44K\\s*·\\s*Total tax\\s*:\\s*\\$3,700\\s*—\\s*7\\.7%\\s*of total income`).test(zero.overview),
    "zero first year: the summary bar is shown with the latest year's figures", (zero.overview.match(new RegExp(`${YB}\\s*—\\s*Total income[^\\n]*`)) ?? [""])[0].slice(0, 200));
  ok(/Income trend\s*:\s*n\/a\s*\(the first or last year's total income is not positive\)/.test(zero.overview), "zero first year: income trend is n/a with its reason");

  // (c) two years, last year's total income is negative
  const neg = await app.renderCustom([
    { year: YA, fields: { wages: "50000", totalIncome: "50000", adjustments: "0", agi: "50000", deductions: "14600", taxableIncome: "35400", totalTax: "4000" } },
    { year: YB, fields: { wages: "10000", otherIncome: "-30000", totalIncome: "-20000", adjustments: "0", agi: "-20000", taxableIncome: "0", totalTax: "0" } },
  ]);
  ok(/Year Summary/.test(neg.overview) && new RegExp(`${YB}\\s*—\\s*Total income\\s*:\\s*\\$-20K`).test(neg.overview) && /Total tax\s*:\s*\$0/.test(neg.overview),
    "negative last year: the summary bar is shown with that year's figures", (neg.overview.match(new RegExp(`${YB}\\s*—\\s*Total income[^\\n]*`)) ?? [""])[0].slice(0, 200));
  ok(/Income trend\s*:\s*n\/a\s*\(the first or last year's total income is not positive\)/.test(neg.overview), "negative last year: income trend is n/a with its reason");
  ok(!BAD.test(allText(zero)) && !BAD.test(allText(neg)), "zero / negative endpoint: no NaN / Infinity / undefined anywhere");

  // (d) when a growth rate exists the bar is unchanged: trend label, and total tax as rates only
  const w2 = await app.renderDemo("w2-employee");
  ok(/Income trend\s*over\s*5 years\s*:/.test(w2.overview) && !/Income trend\s*:\s*n\/a/.test(w2.overview), "five-year demo: trend label still shown, no n/a");
  ok(/Total tax\s*:\s*[\d.]+%\s*of total income/.test(w2.overview), "five-year demo: total tax segment unchanged (rates)");
}
section("RENDER 12 — About this tool, renamed labels, old labels gone");
{
  const ABOUT_TEXT = {
    "Who it may help": "TaxToBook may be useful to individual taxpayers, VITA volunteers, financial literacy educators and accounting students who want to read their Form 1040 figures across several years.",
    "Who built it": "Created by Won (Wonseok) Lee, CPA (Virginia) and IRS Enrolled Agent, as an independent project. It is not affiliated with or endorsed by the IRS, any employer or any university.",
    "How it is checked": "The calculations are covered by automated software tests using 5,000 randomly generated household scenarios, 30 hand-written edge cases, and 45 scripted scenario checks. The sample tax figures have also been checked against published IRS tables and rates for 2021-2025, using the assumptions described for each case; some of these comparisons are automated and others were performed separately. Input checks flag inconsistent entries, such as total income less adjustments not matching AGI, taxable income above AGI, or a negative total tax. These are software tests and calculation checks, not an independent audit, and they cannot confirm that your return is correct.",
    "Sample cases": "The sample cases are fictional. Their tax figures were computed from IRS tables for each year, using simplified assumptions. In every case there is no alternative minimum tax, no qualified business income deduction and no itemizing, and the remaining assumptions, which differ by case, are noted in each demo's source.",
  };
  const OLD_LABELS = /After-Tax Margin|after-tax margin|P&L|Financial Intelligence|financial intelligence/;
  const NEW_LABEL = "Income After Total Tax ÷ Total Income";
  const src = readFileSync(new URL("../src/TaxVista_Step1.jsx", import.meta.url), "utf8");
  for (const id of ["w2-employee", "freelancer", "re-investor"]) {
    const r = await app.renderDemo(id);
    const cav = r.caveats.split("\n");
    // About this tool: each new subsection is a title line followed by its exact text, inside the existing section
    const aboutAt = cav.indexOf("About this tool");
    ok(aboutAt > 0, `${id}: Caveats tab has the "About this tool" section`);
    for (const [title, text] of Object.entries(ABOUT_TEXT)) {
      const i = cav.indexOf(title);
      ok(i > aboutAt && cav[i + 1] === text, `${id}: "${title}" is in About this tool with the agreed wording`, i < 0 ? "title not found" : (cav[i + 1] ?? "").slice(0, 140));
    }
    for (const t of ["What this tool is", "Accuracy", "Income after total tax", "Total tax (Line 24)", "Privacy", "Saved and printed reports"]) ok(cav.indexOf(t) > aboutAt, `${id}: existing disclosure "${t}" is still in About this tool`);
    // Print: short forms of two subsections only
    ok(/Who it may help\nTaxToBook may be useful to individual taxpayers, VITA volunteers, financial literacy educators and accounting students\.\n/.test(r.print), `${id}: print closing notes carry the short "Who it may help"`);
    ok(/Sample cases\nThe sample cases are fictional\. Their tax figures were computed from IRS tables for each year, using simplified assumptions\.\n/.test(r.print), `${id}: print closing notes carry the short "Sample cases"`);
    ok(!/Who built it|How it is checked|Created by Won/.test(r.print), `${id}: print does not carry "Who built it" or "How it is checked"`);
    // Renamed labels
    ok(new RegExp(`${NEW_LABEL} \\| [\\d.]+% \\|`).test(r.vertical[2025]), `${id}: Vertical table row reads "${NEW_LABEL}"`);
    ok(r.glossary.includes(NEW_LABEL), `${id}: Glossary term reads "${NEW_LABEL}"`);
    ok(r.print.includes(NEW_LABEL) && /Income after total tax ÷ total income: [\d.]+% \(2021\) → [\d.]+% \(2025\)\./.test(r.print) && /2025: income after total tax is [\d.]+% of total income\./.test(r.print), `${id}: print uses the new label in the KPI box, the table and both sentences`);
    ok(/Vertical Analysis — 2025\s*income and tax structure/.test(r.vertical[2025]), `${id}: Vertical sub-heading reads "income and tax structure"`);
    ok(/Insights\s*observations from the figures you entered/.test(r.insights), `${id}: Insights sub-heading reads "observations from the figures you entered"`);
    ok(/Financial Story Report\n/.test(r.print) && /TaxToBook Financial Story Report · Generated in your browser/.test(r.print), `${id}: print title and footer read "Financial Story Report"`);
    // Old labels gone from every surface
    const everything = [r.landing, allText(r), r.glossary, r.caveats, r.wizard.step1, r.wizard.text].join("\n");
    const old = everything.split("\n").filter(l => OLD_LABELS.test(l));
    ok(old.length === 0, `${id}: no "After-Tax Margin", "P&L" or "Financial Intelligence" on any surface`, old.slice(0, 3).join(" ‖ ").slice(0, 240));
  }
  // a single year: the print sentence without a first-to-last comparison
  const one = await app.renderCustom([{ year: YB, fields: { wages: "60000", totalIncome: "60000", adjustments: "0", agi: "60000", deductions: "14600", taxableIncome: "45400", totalTax: "6000" } }]);
  ok(/Income after total tax: \$54,000, which is 90\.0% of total income\./.test(one.print) && !OLD_LABELS.test(allText(one)), "single year: print sentence uses the new wording");
  ok(!/After-Tax Margin|After-tax margin|after-tax margin|P&amp;L|P&L|Financial Intelligence|>financial intelligence</.test(src), "component source: no old label left in any string or comment");
  ok(/descriptor = "Financial_Story"/.test(src), "print file name is still TaxToBook_Financial_Story_<years>");

  // "How it is checked" must describe the test suite as it actually is.
  ok(DEFAULT_N === 5000 && EDGE_CASES.length === 30, `fuzz.js generates 5,000 households and has 30 hand-written edge cases`, `${DEFAULT_N} / ${EDGE_CASES.length}`);
  const synth = execFileSync(process.execPath, [fileURLToPath(new URL("./run_synthetic_tests.js", import.meta.url))], { encoding: "utf8" });
  const m = synth.match(/RESULTS: (\d+) passed, (\d+) failed/);
  ok(m && m[1] === "45" && m[2] === "0", "run_synthetic_tests.js runs 45 scripted checks, all passing", m ? m[0] : "no result line");
  // Every demo has an ASSUMPTIONS note in the source, as "Sample cases" says.
  const demoSrc = src.slice(src.indexOf("const DEMO_CASES = ["), src.indexOf("// ─── MAIN COMPONENT"));
  const blocks = demoSrc.split(/\n {2}buildDemoCase\(\n/);
  const ids = ["w2-employee", "working-family", "intl-student", "retiree", "freelancer", "equity-comp", "re-investor"];
  ok(blocks.length === 8 && ids.every((id, i) => blocks[i + 1].trimStart().startsWith(`"${id}"`) && /ASSUMPTIONS|ALL income is treated as ordinary/.test(blocks[i].split("\n  ),\n").pop())), "every demo has its assumptions noted in a comment block above it");
  // The three simplifications named for every case hold in the demo figures: standard deduction amounts only.
  const STD = { 2021: [12550, 18800], 2022: [12950, 19400], 2023: [13850, 20800, 15700], 2024: [14600, 21900, 16550], 2025: [15750, 23625, 17750] };
  for (const id of ids) {
    const r = await app.renderDemo(id);
    const bad = Object.entries(r.wizard.years).filter(([y, f]) => { const d = num(f.deductions); return !(d === 0 || STD[y].includes(d)); });
    ok(bad.length === 0, `${id}: every year's deduction is a standard-deduction amount (no itemizing, no QBI deduction)`, bad.map(([y, f]) => `${y}: ${f.deductions}`).join(", "));
  }
}
section("RENDER 11 — footer wording");
{
  const FOOT = /🔒 Tax calculations run in your browser\.\n/;
  const OLD = /Nothing you enter leaves your browser/;
  for (const id of ["w2-employee", "working-family", "re-investor"]) {
    const r = await app.renderDemo(id);
    ok([r.overview, r.horizontal, r.vertical[2025], r.insights, r.glossary, r.caveats].every(t => FOOT.test(t)), `${id}: dashboard footer reads "Tax calculations run in your browser." on every tab`);
    ok(/Generated in your browser from the numbers you entered\. Tax calculations run in your browser\./.test(r.print), `${id}: print footer uses the new sentence`);
    ok(!OLD.test([r.landing, allText(r), r.glossary, r.caveats, r.wizard.text].join("\n")), `${id}: the old footer sentence appears nowhere`);
    ok(/Tax calculations run in your browser\. The app does not send the tax figures you enter to a server\. The site uses Vercel's page-view analytics and loads fonts from Google Fonts\./.test(r.caveats), `${id}: the longer privacy notice is unchanged`);
  }
  const src = readFileSync(new URL("../src/TaxVista_Step1.jsx", import.meta.url), "utf8") + readFileSync(new URL("../CLAUDE.md", import.meta.url), "utf8");
  ok(!OLD.test(src), "component source and CLAUDE.md: the old footer sentence is gone");
}
section(`RENDER 8 — validator still warns on real errors (${YB})`);
{
  const r = await app.renderCustom([{ year: YB, fields: { wages: "60000", totalIncome: "60000", adjustments: "0", agi: "60000", taxableIncome: "65000", totalTax: "-100" } }]);
  ok(r.warnings.some(w => /Taxable Income \(\$65,000\) is greater than AGI/.test(w)), "taxable income above a positive AGI still warns", r.warnings.join(" | "));
  ok(r.warnings.some(w => /Total Tax .* is negative/.test(w)), "negative total tax still warns", r.warnings.join(" | "));
  const r2 = await app.renderCustom([{ year: YB, fields: { wages: "5000", otherIncome: "-9000", totalIncome: "-4000", adjustments: "0", agi: "-4000", taxableIncome: "500", totalTax: "50" } }]);
  ok(r2.warnings.some(w => /greater than AGI/.test(w)), "positive taxable income with a negative AGI still warns", r2.warnings.join(" | "));
}

section("RENDER — disclosures and numbers-only");
{
  const r = await app.renderDemo("w2-employee");
  const has = (t, re, label) => ok(re.test(t), label);
  has(r.landing, /Free\. No account\. Numbers only\./, "landing subtitle: Free. No account. Numbers only.");
  has(r.landing, /Tax calculations run in your browser\. The app does not send the tax figures you enter to a server\./, "landing: browser-only statement");
  has(r.landing, /The site uses Vercel's page-view analytics and loads fonts from Google Fonts\./, "landing: analytics and fonts statement");
  has(r.landing, /TaxToBook is an educational and analytical tool\. It does not prepare a tax return or verify tax liability\./, "landing: educational tool statement");
  has(r.wizard.text, /Results depend on the accuracy of the figures you enter\./, "wizard Step 3: accuracy statement");
  has(r.overview, /Saving or printing a report creates a copy that you control\./, "next to Download: copy statement");
  for (const [label, re] of [
    ["educational tool", /TaxToBook is an educational and analytical tool\. It does not prepare a tax return or verify tax liability\./],
    ["accuracy", /Results depend on the accuracy of the figures you enter\./],
    ["income after total tax", /Income after total tax is total income minus Line 24\. It is not take-home pay and does not account for payroll, state or local taxes, benefits, other pay deductions or household expenses\./],
    ["Line 24", /Line 24 can include taxes other than income tax, such as self-employment tax\./],
    ["net worth", /A tax return does not establish net worth or overall financial health\./],
    ["privacy", /Tax calculations run in your browser\. The app does not send the tax figures you enter to a server\. The site uses Vercel's page-view analytics and loads fonts from Google Fonts./],
    ["copy", /Saving or printing a report creates a copy that you control\./],
  ]) ok(re.test(r.caveats) && re.test(r.print), `Caveats tab and print: ${label} statement`);
  ok(!/no names|no addresses|nothing is stored|Prepared for|your name/i.test([r.landing, r.caveats, r.print, r.wizard.text].join("\n")), "no text about names (numbers only)");
  // The Download button must not ask for a name (the old code called prompt() and kept the answer in state).
  const appSource = readFileSync(new URL("../src/TaxVista_Step1.jsx", import.meta.url), "utf8");
  ok(!/\bprompt\(/.test(appSource) && !/reportName|pendingPrintName/.test(appSource), "component source: no prompt() call and no report-name state");
}

section("RENDER 7 — every demo: wording, years and Line 24 as rendered today");
const demoIds = (await app.demoOptions()).map(o => o.id);
ok(JSON.stringify(demoIds) === JSON.stringify(Object.keys(DEMO_LINE_24)), "seven demos in the expected order", demoIds.join(", "));
for (const id of demoIds) {
  const r = await app.renderDemo(id);
  const bad = forbiddenLines(allText(r));
  ok(bad.length === 0, `${id}: no advice / take-home / causal wording on Overview, Horizontal, Vertical, Insights or print`, bad.slice(0, 3).join(" ‖ ").slice(0, 300));
  ok(!BAD.test(allText(r)), `${id}: no NaN / Infinity / undefined`);
  ok(r.wizard.warnings.length === 0, `${id}: validator raises no warning on the demo's own figures`, r.wizard.warnings.join(" | "));
  ok(/Based on the figures you entered\./.test(r.caveats) && /Based on the figures you entered\./.test(r.print), `${id}: "Based on the figures you entered." on the Caveats tab and in print`);
  // No score, judgment label or flag name on ANY surface (Glossary, Caveats, landing and wizard included).
  const everything = [r.landing, allText(r), r.glossary, r.caveats, r.wizard.step1, r.wizard.text].join("\n");
  const removed = everything.split("\n").filter(l => REMOVED_TERMS.test(l));
  ok(removed.length === 0, `${id}: no score, judgment label or flag name on any surface`, removed.slice(0, 3).join(" ‖ ").slice(0, 300));
  ok(!/\bHEALTH\b|Health Score|Signal Quality|Year Summary badge|Priority Actions|What This Means|Prepared for/.test(everything), `${id}: no score card, signal card, action list or name line`);
  // Tags: every tag line on the Insights tab is "value ÷ denominator" / "value % of total income" / a dollar figure.
  const TAG = /^(Adjustments: -?\$[\d,]+ )?(Total tax: \$0|Total tax ÷ (taxable|total) income: [\d.]+%)( AGI − taxable income: [\d.]+% of total income)?( Income after total tax: -?[\d.]+% of total income)?$/;
  const tagLines = r.insights.split("\n").filter(l => /^(Adjustments: |Total tax ÷|Total tax: \$0)/.test(l) && / (AGI − taxable income|Income after total tax): /.test(l));
  ok(tagLines.length === 5 && tagLines.every(l => TAG.test(l) && !BAND_WORDS.test(l)), `${id}: all five years' tags are values with their denominators and no band word`, tagLines.filter(l => !TAG.test(l) || BAND_WORDS.test(l)).slice(0, 2).join(" ‖ "));
  // "Income After Total Tax" carries its note on every tab that shows it, and in print.
  ok([r.overview, r.horizontal, r.vertical[2025], r.print].every(t => /Total income minus total tax \(Line 24\)\. Not take-home pay\./.test(t)), `${id}: "Not take-home pay" note on Overview, Horizontal, Vertical and print`);
  ok(!/deductions below AGI|Below-AGI|Deduction Ratio/i.test(everything) && /AGI − Taxable Income \(% of total income\)/.test(r.vertical[2025]), `${id}: AGI − taxable income is named by its two terms`);
}
section("RENDER 9 — loss-year composition (Real Estate Investor demo, 2023) on the Horizontal chart, the Vertical chart and in print");
{
  const r = await app.renderDemo("re-investor");
  const v = r.vertical[2023];
  const loss = /Other income: −\$15,000 \(not shown in the chart\)/;
  const recon = /Entered total income \$86,700 = positive sources \$101,700 − losses \$15,000/;
  ok(/Share of positive income sources entered/.test(r.horizontal) && /Losses are not included in these percentages\./.test(r.horizontal), "Horizontal: chart titled 'Share of positive income sources entered' with the losses note");
  ok(/2023 — Other income: −\$15,000 \(not shown in the chart\)/.test(r.horizontal) && /2023 — Entered total income \$86,700 = positive sources \$101,700 − losses \$15,000/.test(r.horizontal), "Horizontal: 2023 loss listed in dollars with the reconciliation line");
  ok(/entered total \$87K/.test(r.horizontal), "Horizontal: entered total income stays visible under the bar");
  ok(/Share of positive income sources entered/.test(v) && loss.test(v) && recon.test(v), "Vertical 2023: same title, loss line and reconciliation");
  ok(/Wages 99\.3%/.test(v), "Vertical 2023: Wages 99.3% of positive sources (101,000 ÷ 101,700)");
  ok(/Share of positive income sources entered/.test(r.print) && /Other income: −\$15,000 \(not included in the shares\)/.test(r.print) && recon.test(r.print), "Print: same title, loss line and reconciliation");
  ok(/Other income\nloss \(listed below\)|Other income loss \(listed below\)/.test(r.print), "Print: the negative component shows 'loss (listed below)' instead of a share");
  ok(!/Wages 1[0-9]{2}\.[0-9]%/.test(r.print) && !/Other(?: income)? -[0-9.]+%/.test(r.print), "Print: no share computed against a net total (no 116.5% / −17.3%)");
  const ret = await app.renderDemo("retiree");
  ok(/2025 — Entered total income \$51,750; the income sources entered add up to \$28,750, a difference of \$23,000/.test(ret.horizontal), "Retiree 2025: components that do not add up show the plain difference", (ret.horizontal.match(/2025 — Entered[^\n]*/) ?? [""])[0]);
}
await app.close();

// Demo years must not move with the calendar. (Before the fix, rows were offsets from the most recent
// tax year: unchanged on 2027-02-01, but relabelled 2022–2026 from 2027-03-01.)
for (const date of ["2027-02-01T12:00:00", "2027-03-02T12:00:00", "2030-06-15T12:00:00"]) {
  section(`RENDER 6 — demo years and Line 24 with today's date set to ${date.slice(0, 10)}`);
  const future = await boot({ date });
  for (const id of Object.keys(DEMO_LINE_24)) {
    const r = await future.renderDemo(id);
    const yearsShown = Object.keys(r.vertical).map(Number).sort((a, b) => a - b);
    const wizYears = Object.keys(r.wizard.years).map(Number).sort((a, b) => a - b);
    const line24 = DEMO_YEARS.map(y => num(r.wizard.years[y]?.totalTax));
    ok(JSON.stringify(yearsShown) === JSON.stringify(DEMO_YEARS) && JSON.stringify(wizYears) === JSON.stringify(DEMO_YEARS) && /Tax years 2021–2025/.test(r.print),
      `${id}: shows tax years 2021–2025`, `dashboard ${yearsShown.join(",")} / wizard ${wizYears.join(",")}`);
    ok(JSON.stringify(line24) === JSON.stringify(DEMO_LINE_24[id]), `${id}: Line 24 unchanged (${DEMO_LINE_24[id].join(" / ")})`, line24.join(" / "));
  }
  await future.close();
}

console.log(`\n${"═".repeat(60)}\nFOCUSED RESULTS: ${pass} passed, ${fail} failed\n${"═".repeat(60)}`);
process.exit(fail ? 1 : 0);
