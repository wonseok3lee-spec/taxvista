#!/usr/bin/env node
// tests/focused.js — checks against the REAL app rendered headlessly (tests/render-harness.js):
// samples are opened or figures are typed into the entry flow, then the visible text of every page and
// of the print report is checked against the acceptance criteria of the 2026-11-27 handoff.
//
//   node tests/focused.js        exit code 1 if any check fails
//
// Run from PowerShell on Windows: from Git Bash the drive-letter case differs and React loads twice.

import { boot } from "./render-harness.js";
import { wordingProblems } from "./wording.js";
import { DEMO_CASES } from "../src/data/demoCases.js";

let pass = 0, fail = 0;
const ok = (cond, label, detail = "") => {
  if (cond) { pass++; console.log(`  ✓ ${label}`); }
  else { fail++; console.log(`  ✗ ${label}${detail ? ` — ${String(detail).slice(0, 400)}` : ""}`); }
};
const section = (t) => console.log(`\n${t}`);
const has = (text, s) => text.includes(s);
const firstIndex = (text, list) => list.map((s) => text.indexOf(s));
const ascending = (arr) => arr.every((v, i) => v >= 0 && (i === 0 || v > arr[i - 1]));

const app = await boot();
const { q, qa, click, button, setSelect, typeInto, key, waitFor, textOf } = app;

// ───────────────────────── W-2 sample: every page ─────────────────────────
section("SAMPLE — W-2 Employee, all pages");
const { landing } = await app.openSample("w2-employee");
ok(has(landing, "See the story in your tax returns.") && has(landing, "Start with four figures per year.") && !/under 5 minutes/i.test(landing), "landing copy: new headline and four-figure line; no time promise", landing);
let pages = await app.capturePages();
ok(has(pages.overview, "Overview") && has(pages.overview, "Comparing 2021–2025 · 5 selected years"), "Overview is the default page and states its scope");
ok(has(pages.overview, "2025 · Form 1040") && has(pages.overview, "$70,480") && has(pages.overview, "+7.7% from 2024") && has(pages.overview, "+$719 from 2024") && has(pages.overview, "+$4,341 from 2024") && has(pages.overview, "+0.34 points from 2024"), "Overview KPI cards: exact dollars and comparison year", pages.overview);
ok(ascending(firstIndex(pages.overview, ["2025 · 1040", "2024 · 1040", "2023 · 1040", "2022 · 1040", "2021 · 1040"])), "By-year table is newest first");
ok(has(pages.overview, "It is not take-home pay."), "income after total tax is described as not take-home pay");
ok(has(pages.trends, "+6.3% / year") && has(pages.trends, "2021 → 2025 · 4 elapsed years") && has(pages.trends, "+0.54 percentage points"), "Trends cards: CAGR over 4 elapsed years and point change", pages.trends);
ok(has(pages.trends, "Total tax / total income (line 24 ÷ line 9)") && has(pages.trends, "Total tax / taxable income (line 24 ÷ line 15)"), "tax-ratio chart legend names both denominators");
ok(has(pages.trends, "Shares use positive income sources entered.") && !has(pages.trends, "Losses are shown separately below.") && !has(pages.trends, "How losses affect total income"), "W-2 sample: shares caption without the losses clause, and no loss table");
ok(has(pages.trends, "$70,480 positive sources") && !/Wages and other earned income 99\.\d%, Taxable interest/.test(pages.trends), "each bar has a short amount label; the long percentage sentence is gone");
ok(has(pages.trends, "View source details") && has(pages.trends, "Percentages are rounded and may not total 100%."), "source details disclosure and rounding note");
ok(has(pages.trends, "Horizontal Analysis") && has(pages.trends, "Trends · Comparing 2021–2025 · 5 selected years"), "Horizontal Analysis heading with the Trends descriptor in its subtitle");
ok(has(pages.snapshot["2025"], "Vertical Analysis") && has(pages.snapshot["2025"], "Year Snapshot · 2025 · Form 1040 · Compared with 2024"), "Vertical Analysis heading with the Year Snapshot descriptor in its subtitle");
ok(has(pages.snapshot["2025"], "May differ from deductions claimed") && !has(pages.snapshot["2025"], "Not the same as deductions claimed"), "Return figures helper: “May differ from deductions claimed”");
ok(["overview", "trends", "insights"].every((k) => has(pages[k], "Rates are rounded; changes use unrounded values.")) && has(pages.snapshot["2025"], "Rates are rounded; changes use unrounded values."), "rounding note on Overview, Horizontal Analysis, Vertical Analysis and Insights");
ok(has(pages.snapshot["2025"], "2025 · Form 1040 · Compared with 2024") && has(pages.snapshot["2025"], "Deduction reported on return") && has(pages.snapshot["2025"], "Line 12e"), "Snapshot: neutral deduction label with 2025 line 12e");
ok(!/Itemized deduction/i.test(pages.snapshot["2025"]), "the standard deduction is never labelled as itemized on Snapshot");
ok(has(pages.snapshot["2021"], "No earlier entered year to compare.") && has(pages.snapshot["2021"], "Line 1 ") , "Snapshot 2021: no earlier year; resident wages on line 1", pages.snapshot["2021"]);
const ins = pages.insights;
ok(ascending(firstIndex(ins, ["2025 Latest", "2024 Form 1040", "2023 Form 1040", "2022 Form 1040", "2021 Form 1040"])), "Insights cards are newest first (2025 → 2021)", ins);
ok(has(ins, "Total income increased $5,060 (7.7%) from 2024.") && has(ins, "Total tax was 9.87% of total income, compared with 9.53% in 2024; the change was +0.34 percentage points."), "2025 card sentences match the specified wording");
ok(!has(ins, "Total income increased $4,040 (6.6%) from 2023."), "older cards are collapsed (their sentences are hidden)");
ok(has(ins, "Reported total income increased 27.5% between 2021 and 2025, equivalent to 6.3% per year over 4 years."), "multi-year summary sentence");
ok(has(ins, "No earlier selected year to compare."), "earliest card says there is no earlier selected year");
ok(has(pages.glossary, "Examples for") && has(pages.glossary, "In 2025: $70,480"), "Glossary examples follow the snapshot year (2025)");
ok(has(pages.about, "What these figures show") && has(pages.about, "What they leave out") && has(pages.about, "W-2 Employee (the sample shown)"), "About this report: leads with what the figures show and leave out; sample assumptions open");
ok(has(pages.about, "How it is checked") && has(pages.print, "Automated checks test arithmetic, input handling and report consistency.") && !/5,000|45 scripted|30 hand-written/.test(pages.about + pages.print), "validation statement (About disclosure and print) without test-count marketing");
ok(has(pages.toolbar, "Print / Save PDF") && has(pages.toolbar, "Edit data"), "toolbar actions: Edit data, Print / Save PDF");
const navLabels = qa(".tt-nav button").map((b) => b.querySelector(".tt-nav-primary").textContent.trim());
const navSecondary = qa(".tt-nav button").map((b) => b.querySelector(".tt-nav-secondary")?.textContent.trim() ?? null);
ok(JSON.stringify(navLabels) === JSON.stringify(["Overview", "Horizontal Analysis", "Vertical Analysis", "Insights", "Glossary", "About this report"]), "navigation labels and order", navLabels.join(", "));
ok(navSecondary[1] === "Trends" && navSecondary[2] === "Year Snapshot" && navSecondary.filter(Boolean).length === 2, "secondary descriptors: Trends, Year Snapshot", navSecondary.join(", "));
ok(qa("#tt-page-select option").map((o) => o.textContent).join("|") === "Overview|Horizontal Analysis (Trends)|Vertical Analysis (Year Snapshot)|Insights|Glossary|About this report", "phone page menu names both labels");
ok(qa(".tt-nav button")[1].textContent.replace(/\s+/g, " ").includes("Horizontal Analysis") && qa(".tt-nav button")[1].textContent.includes("Trends"), "the navigation button's accessible name includes both labels");
ok(q('.tt-nav button[aria-current="page"]') != null, "active page is marked with aria-current");
const pr = pages.print;
ok(has(pr, "Financial Story Report") && has(pr, "Selected years: 2021, 2022, 2023, 2024, 2025"), "print report: title and scope");
ok(ascending(firstIndex(pr, ["2025 · Form 1040 · Compared", "2024 · Form 1040 · Compared", "2023 · Form 1040 · Compared", "2022 · Form 1040 · Compared", "2021 · Form 1040 · No earlier"])), "print yearly analyses newest first");
ok(has(pr, "Total income increased $4,040 (6.6%) from 2023."), "print includes collapsed years' sentences (collapse state has no effect)");
ok(has(pr, "Examples use 2025, the newest year in this report.") && has(pr, "Sample assumptions: W-2 Employee"), "print glossary example year and sample assumptions");

section("INSIGHTS — expand / collapse with keyboard-operable buttons");
{
  await app.goPage("insights");
  const toggles = qa(".tt-year-toggle");
  ok(toggles.length === 5 && toggles[0].getAttribute("aria-expanded") === "true" && toggles.slice(1).every((t) => t.getAttribute("aria-expanded") === "false"), "newest card expanded, others collapsed (aria-expanded)");
  await click(button("Expand all"));
  ok(qa(".tt-year-toggle").every((t) => t.getAttribute("aria-expanded") === "true") && has(app.pageText(), "Total income increased $3,040 (5.5%) from 2021."), "Expand all opens every card");
  await click(button("Collapse older years"));
  ok(qa(".tt-year-toggle").slice(1).every((t) => t.getAttribute("aria-expanded") === "false"), "Collapse older years returns to newest-only");
  await click(qa(".tt-year-toggle")[2]);
  ok(qa(".tt-year-toggle")[2].getAttribute("aria-expanded") === "true", "a single card toggles open");
}

section("YEAR SELECTION — filters every trend surface and the default report");
{
  await app.goPage("overview");
  const box2021 = q("#tt-year-2021");
  await click(box2021);
  const ov = app.pageText();
  ok(has(ov, "Comparing 2022–2025 · 4 selected years") && !has(ov, "2021"), "Overview no longer shows 2021", ov.match(/.*2021.*/g)?.join(" | "));
  await app.goPage("trends");
  ok(!has(app.pageText(), "2021") && has(app.pageText(), "3 elapsed years"), "Trends: endpoints 2022 → 2025, 3 elapsed years");
  await app.goPage("insights");
  ok(!has(app.pageText(), "2021"), "Insights: no 2021 card or sentence");
  ok(!has(textOf(q(".tt-report")), "2021 ·") && has(textOf(q(".tt-report")), "Selected years: 2022, 2023, 2024, 2025"), "default print scope follows the selection");
  await click(button("Clear to latest"));
  const one = app.pageText();
  ok(has(one, "Comparing 2025 · 1 selected year") && has(one, "Select another year to compare changes.") && !has(one, "Multi-year summary"), "one selected year: no comparison, no multi-year summary");
  // Audit 2026-12-07 F-3: the printed summary for one year used the "no earlier year" wording.
  const printOne = textOf(q(".tt-report"));
  ok(has(printOne, "Selected years: 2025") && has(printOne, "Select another year to compare changes.") && !has(printOne, "No earlier selected year to compare."), "print, one selected year: “Select another year to compare changes.” (never “No earlier selected year”)", printOne.slice(0, 600));
  await app.goPage("overview");
  const fig = q("main figure.tt-income-chart");
  ok(fig?.classList.contains("is-compact") && qa("main .tt-end-row").length === 2 && qa("main .tt-end-connector").length === 0, "one selected year: latest values in rows below the chart, no connector (audit F-1)");
  await click(q("#tt-year-2025"));
  ok(q("#tt-year-2025").checked === true, "the last selected year cannot be cleared");
  await click(button("All years"));
  ok(qa(".tt-sidebar input[type=checkbox]").every((c) => c.checked), "All years restores every year");
}

section("SNAPSHOT and GLOSSARY share the selected snapshot year");
{
  await app.goPage("snapshot");
  await setSelect(q("#tt-snapshot-year"), "2022");
  await app.goPage("glossary");
  const g = app.pageText();
  ok(q("#tt-gl-year").value === "2022" && has(g, "In 2022: $58,340") && has(g, "Line 1z of the 2022 Form 1040"), "Glossary uses 2022 after Snapshot changed to 2022", g.slice(0, 300));
  await typeInto(q("#tt-gl-search"), "effective tax rate");
  ok(has(app.pageText(), "Total tax / taxable income") && has(app.pageText(), "1 term shown."), "search alias “effective tax rate” finds Total tax / taxable income");
  await typeInto(q("#tt-gl-search"), "");
  await app.goPage("overview");
  ok(has(app.pageText(), "2025 · Form 1040"), "Overview still describes the newest selected year");
}

section("PRINT — dialog, scope and document title");
{
  const before = app.doc.title;
  await click(button("Print / Save PDF"));
  const dlg = q('[role="dialog"]');
  ok(dlg && dlg.getAttribute("aria-modal") === "true" && has(textOf(dlg), "Print or save your report") && has(textOf(dlg), "Save as PDF"), "dialog: title and browser-neutral guidance");
  ok(q('input[name="tt-print-scope"][value="selected"]').checked, "Selected years is the default scope");
  await key(dlg, "Escape");
  ok(!q('[role="dialog"]'), "Escape closes the dialog");
  await click(q("#tt-year-2021"));
  await click(button("Print / Save PDF"));
  await click(q('input[name="tt-print-scope"][value="all"]'));
  const calls = app.printCalls;
  await click(button("Open print dialog"));
  await app.wait(120);
  ok(app.printCalls === calls + 1, "Open print dialog calls the browser print dialog");
  ok(has(textOf(q(".tt-report")), "All entered years: 2021, 2022, 2023, 2024, 2025"), "“All entered years” prints every year even though 2021 is deselected");
  app.window.dispatchEvent(new app.window.Event("beforeprint"));
  ok(app.doc.title === "TaxToBook_Financial_Story_2021-2025", "document is named TaxToBook_Financial_Story_<years> while printing", app.doc.title);
  app.window.dispatchEvent(new app.window.Event("afterprint"));
  await app.wait(20);
  ok(app.doc.title === before, "title restored after printing");
  ok(has(textOf(q(".tt-report")), "Selected years: 2022, 2023, 2024, 2025"), "after printing, the report scope returns to the selected years");
  await click(q("#tt-year-2021"));
}

section("EDIT DATA — populated entries after a sample; back/forward");
{
  await click(button("Edit data"));
  await waitFor("#tt-step-title");
  ok(has(textOf(q("main#main")), "Step 3 of 3 · Enter figures"), "Edit data opens Step 3");
  ok(q('input[data-field="totalIncome"]').value === "70,480" && q('input[data-field="wagesTotal"]').value === "70,000", "entries are populated (2025: 70,480 / 70,000)");
  await act(() => app.window.history.back());
  await waitFor("#tt-page-title");
  ok(has(app.pageText(), "Overview") || has(app.pageText(), "Year Snapshot") || has(app.pageText(), "Glossary"), "browser Back returns to the report kept in memory");
  await act(() => app.window.history.forward());
  await waitFor("#tt-step-title");
  ok(q('input[data-field="totalIncome"]').value === "70,480", "browser Forward returns to the populated entries");
  ok(app.historyUrls.every((u) => !/\d{4,}/.test(u.replace(/20(21|22|23|24|25)/g, ""))) && app.historyUrls.every((u) => !/70480|70,480|5159/.test(u)), "no entered figure ever appears in a URL", app.historyUrls.join(" "));
}
async function act(fn) { await app.wait(0); fn(); await app.wait(80); }

// ───────────────────────── Typed cases ─────────────────────────
section("TYPED — gap CAGR (2021 $50,000 → 2025 $100,000)");
{
  await app.enter([
    { year: 2021, fields: { totalIncome: "50,000", agi: "50000", taxableIncome: "40000", totalTax: "5000" } },
    { year: 2025, fields: { totalIncome: "100000", agi: "100000", taxableIncome: "80000", totalTax: "10000" } },
  ]);
  await app.goPage("trends");
  const tr = app.pageText();
  ok(has(tr, "+18.9% / year") && has(tr, "4 elapsed years") && !has(tr, "+100.0% / year"), "annualized change is 18.9% over 4 elapsed years (not 100%)", tr.slice(0, 600));
  await app.goPage("insights");
  const i2 = app.pageText();
  ok(has(i2, "Compared with 2021 · 4-year interval") && has(i2, "+100.0%") && !/prior year/i.test(i2), "Insights: 4-year interval caption, 100.0% cumulative, never “prior year”");
  await app.goPage("overview");
  ok(has(app.pageText(), "Some years were not entered or are not selected (2022, 2023, 2024)"), "income chart notes the missing years");
  ok(has(app.pageText(), "from 2021 (4-year interval)"), "Overview KPI names the interval");
}

section("TYPED — invalid entries block analysis; malformed text is kept as typed");
{
  const s = await app.enter([{ year: 2025, fields: { totalIncome: "50000", agi: "50000", taxableIncome: "-1000", totalTax: "1000" } }], { analyze: false });
  ok(!s.canAnalyze && s.fieldErrors.some((e) => /Taxable income cannot be negative/.test(e)), "negative taxable income blocks Analyze with an inline error", s.fieldErrors.join(" | "));
  const s2 = await app.enter([{ year: 2025, fields: { totalIncome: "50000", agi: "50000", taxableIncome: "40000", totalTax: "4000", interest: "12abc" } }], { analyze: false });
  ok(!s2.canAnalyze && q('input[data-field="interest"]').value === "12abc", "malformed optional amount stays “12abc” after blur and blocks Analyze");
  await typeInto(q('input[data-field="interest"]'), "(3,000)");
  ok(q('input[data-field="interest"]').value === "-3,000" && button("Analyze").disabled, "(3,000) parses as −3,000; a negative interest amount still blocks Analyze");
  await typeInto(q('input[data-field="interest"]'), "");
  ok(!button("Analyze").disabled, "clearing the optional field allows analysis (blank is not zero)");
  const s3 = await app.enter([{ year: 2025, fields: { totalIncome: "50000", agi: "50000", taxableIncome: "40000", totalTax: "-100" } }], { analyze: false });
  ok(!s3.canAnalyze, "negative total tax blocks Analyze");
}

section("TYPED — warnings persist on the report and in print; amounts unchanged");
{
  const s = await app.enter([{ year: 2025, fields: { totalIncome: "50000", adjustments: "0", agi: "48000", taxableIncome: "33000", totalTax: "4000" } }]);
  ok(s.warnings.some((w) => /^2025: total income \$50,000 minus adjustments \$0/.test(w)), "entered $0 adjustments that do not reconcile → warning naming 2025", s.warnings.join(" | "));
  ok(has(app.pageText(), "2025: total income $50,000 minus adjustments $0 is $50,000, but AGI was entered as $48,000") && has(app.pageText(), "$48,000"), "the warning stays on the dashboard; AGI is shown as entered");
  ok(has(textOf(q(".tt-report")), "Entries to check") && has(textOf(q(".tt-report")), "but AGI was entered as $48,000"), "the warning is in the printed report");
  const s2 = await app.enter([{ year: 2025, fields: { totalIncome: "50000", agi: "48000", taxableIncome: "33000", totalTax: "4000" } }]);
  ok(s2.warnings.length === 0, "blank adjustments are not treated as $0 (no warning)");
  await app.goPage("snapshot");
  ok(has(app.pageText(), "Adjustments to income Line 10\nNot entered"), "Snapshot shows “Not entered” for blank adjustments", app.pageText().match(/Adjustments.*\n.*/)?.[0]);
}

section("TYPED — zero, negative and undefined values");
{
  await app.enter([{ year: 2025, fields: { totalIncome: "0", agi: "0", taxableIncome: "0", totalTax: "1000" } }]);
  const t = app.pageText();
  ok(has(t, "−$1,000") && has(t, "Total income is $0."), "zero total income: income after total tax −$1,000; ratio unavailable with its reason", t.slice(0, 500));
  await app.goPage("snapshot");
  ok(has(app.pageText(), "Taxable income is $0.") && !/NaN|Infinity|undefined/.test(app.pageText()), "taxable-income ratio unavailable with reason; no NaN/Infinity");
  await app.enter([{ year: 2025, fields: { totalIncome: "-10000", agi: "-10000", taxableIncome: "0", totalTax: "500", otherIncome: "-12000", wagesTotal: "2000" } }]);
  await app.goPage("snapshot");
  const n = app.pageText();
  ok(has(n, "Total income is negative.") && has(n, "−$10,500") && has(n, "loss, not included in shares") && has(n, "How losses affect total income in 2025"), "loss year: negative income allowed; loss listed separately", n.slice(0, 900));
  ok(has(n, "Positive sources\n$2,000") || has(n, "$2,000 | −$12,000 | −$10,000"), "loss year summary: positive $2,000, losses −$12,000, total income −$10,000", n.slice(0, 1200));
  await app.enter([{ year: 2025, fields: { totalIncome: "36150", agi: "36150", taxableIncome: "12525", totalTax: "0" } }]);
  ok(has(app.pageText(), "0.0%") && has(app.pageText(), "$36,150"), "zero tax shows a valid 0.0% ratio");
}

section("TYPED — Form 1040-NR context survives edit, analysis and print");
{
  await app.enter([{ year: 2024, form: "1040-NR", fields: { totalIncome: "50000", agi: "50000", taxableIncome: "40000", totalTax: "7000", treatyExempt: "10000", necTax: "1000" } }]);
  await app.goPage("snapshot");
  const sn = app.pageText();
  ok(has(sn, "Total effectively connected income") && has(sn, "Form 1040-NR line 9 reports effectively connected income."), "NR label and NR note on Snapshot");
  ok(has(sn, "Treaty-exempt income (line 1k): $10,000, not part of line 9") && has(sn, "$43,000") && has(sn, "14.0%"), "treaty and NEC amounts shown as context; line 9 − line 24 = $43,000; 14.0%", sn.slice(0, 800));
  ok(has(textOf(q(".tt-report")), "Treaty-exempt income (not part of line 9): $10,000") && has(textOf(q(".tt-report")), "(included in line 24): $1,000"), "NR context in print");
  await click(button("Edit data"));
  await waitFor("#tt-step-title");
  ok(q('input[data-field="treatyExempt"]').value === "10,000" && q('input[data-field="necTax"]').value === "1,000", "NR context fields keep their values after Edit data");
}

section("ENTRY — supported years and form lines do not follow the calendar");
{
  const s = await app.enter([{ year: 2025, fields: { totalIncome: "1", agi: "1", taxableIncome: "0", totalTax: "0" } }], { analyze: false });
  ok(JSON.stringify(s.yearsOffered) === "[2025,2024,2023,2022,2021]", "years offered: 2025–2021, newest first", JSON.stringify(s.yearsOffered));
  ok(has(s.wizardText, "Step 3 of 3 · Enter figures") && has(s.wizardText, "Income details (optional)") && has(s.wizardText, "Deduction and tax details (optional)"), "progress text and optional sections");
  ok(has(s.wizardText, "Line 1z") && has(s.wizardText, "Line 6b") && has(s.wizardText, "Line 13b") && !has(s.wizardText, "Line 1a "), "2025 Form 1040 lines: 1z, 6b, 13b; no separate line 1a input");
}

// ───────────────────────── Every sample ─────────────────────────
section("EVERY SAMPLE — wording, values and assumptions on every surface");
for (const c of DEMO_CASES) {
  await app.openSample(c.id);
  const p = await app.capturePages();
  const all = [p.overview, p.trends, ...Object.values(p.snapshot), p.insights, p.glossary, p.about, p.print, p.toolbar].join("\n");
  const problems = wordingProblems(all);
  ok(problems.length === 0, `${c.id}: no advice, cause, take-home, score, removed label or NaN on any surface`, problems.slice(0, 5).join(" || "));
  const latest = c.years.find((y) => y.year === 2025).fields;
  ok(has(p.overview, "$" + latest.totalIncome.toLocaleString("en-US")) && has(p.overview, "$" + latest.totalTax.toLocaleString("en-US")), `${c.id}: 2025 total income and line 24 rendered exactly`);
  ok(has(p.about, c.note) && has(p.print, c.note), `${c.id}: sample assumptions visible in About and print`);
  ok(c.years.every((y) => has(p.print, `${y.year} · Form ${y.formType} · `)), `${c.id}: print covers 2021–2025`);
}
{
  await app.openSample("intl-student");
  await app.goPage("insights");
  const t = app.pageText();
  ok(has(t, "The selected years include both Form 1040-NR and Form 1040.") , "mixed-form note on the NR → resident sample");
  await click(button("Expand all"));
  ok(has(app.pageText(), "Form 1040-NR in 2023 and Form 1040 in 2024: the income covered by those forms can differ"), "the 2024 card carries the reporting-basis note");
  await app.openSample("retiree");
  await app.goPage("snapshot");
  const r = app.pageText();
  ok(has(r, "Social Security benefits, taxable amount") && has(r, "$9,813") && has(r, "$6,000") && has(r, "Line 13b") && has(r, "$14,813") && has(r, "$1,205"), "retiree 2025 Snapshot: 6b $9,813, Schedule 1-A $6,000 (13b), taxable $14,813, tax $1,205");
  await app.openSample("re-investor");
  await app.goPage("snapshot");
  await setSelect(q("#tt-snapshot-year"), "2023");
  ok(has(app.pageText(), "2023 | $101,700 | −$15,000 | $86,700 |"), "rental 2023 Snapshot: one-year loss summary", app.pageText().slice(0, 600));
  await app.goPage("about");
  ok(has(app.pageText(), "does not establish positive cash flow"), "rental sample distinguishes taxable profit from cash flow");
}

section("INCOME CHART — final-value labels (shared by Overview, Horizontal Analysis and print)");
for (const id of ["freelancer", "working-family"]) {
  const c = DEMO_CASES.find((d) => d.id === id);
  const latest = c.years.find((y) => y.year === 2025).fields;
  const want = ["$" + latest.totalIncome.toLocaleString("en-US"), "$" + (latest.totalIncome - latest.totalTax).toLocaleString("en-US")];
  await app.openSample(id);
  for (const page of ["overview", "trends"]) {
    await app.goPage(page);
    const labels = qa("main .tt-income-chart .tt-end-label").map((t) => t.textContent);
    ok(labels.length === 2 && labels[0] === want[0] && labels[1] === want[1], `${id} ${page}: both final values labelled (${want.join(", ")})`, labels.join(" | "));
    if (id === "working-family") ok(qa("main .tt-income-chart .tt-end-connector").length === 2, `${id} ${page}: identical endpoints keep both labels, each joined to its point by a connector`);
    if (id === "freelancer") ok(qa("main .tt-income-chart .tt-end-connector").length === 0, `${id} ${page}: well-separated endpoints need no connector`);
  }
}

section("LOSSES — compact summary, selection scope and data-loss risks");
{
  await app.openSample("re-investor");
  await app.goPage("trends");
  let t = app.pageText();
  ok(has(t, "Shares use positive income sources entered. Losses are shown separately below."), "rental: shares caption with the losses clause");
  ok(has(t, "How losses affect total income") && has(t, "2022 | $98,600 | −$8,000 | $90,600 |") && has(t, "2023 | $101,700 | −$15,000 | $86,700 |") && has(t, "2024 | $104,800 | −$6,000 | $98,800 |"), "rental: the three exact loss rows", t.match(/How losses[\s\S]{0,400}/)?.[0]);
  ok(!has(t, "2021 | $95,500") && !has(t, "2025 | $112,900 | −"), "only years with negative components get a loss row");
  const lossTable = t.slice(t.indexOf("How losses affect total income"));
  ok(lossTable.indexOf("2022 |") < lossTable.indexOf("2023 |") && lossTable.indexOf("2023 |") < lossTable.indexOf("2024 |"), "loss rows ascending, like the chart");
  ok(!has(t, "a loss; not included in the shares") && !/= positive sources \$[\d,]+ − losses/.test(t), "the repeated per-year loss and equality sentences are gone");
  await click(button("View source details"));
  t = app.pageText();
  ok(has(t, "Additional income from Schedule 1 | −$15,000 | Not included (loss) |") && has(t, "Wages and other earned income | $101,000 | 99.31% |"), "source details keep each source's name, signed amount and exact share", t.match(/2023 \| Wages[\s\S]{0,120}/)?.[0]);
  await click(q("#tt-year-2023"));
  t = app.pageText();
  ok(!has(t, "2023 | $101,700") && has(t, "2022 | $98,600 | −$8,000 | $90,600 |") && has(t, "2024 | $104,800 | −$6,000 | $98,800 |"), "deselecting 2023 removes its loss row");
  ok(!has(textOf(q(".tt-report")), "2023 · Form 1040 · Compared") && has(textOf(q(".tt-report")), "Losses: Positive sources $98,600 · losses −$8,000 (Additional income from Schedule 1 −$8,000) · total income (line 9) $90,600."), "selected-scope print drops 2023 and keeps the compact loss summary");
  await app.goPage("snapshot");
  await setSelect(q("#tt-snapshot-year"), "2023");
  ok(has(app.pageText(), "Year Snapshot · 2023 · Form 1040") && has(app.pageText(), "2023 | $101,700 | −$15,000 | $86,700 |"), "Vertical Analysis stays independent of the selection (2023 still available)");
  await click(q("#tt-year-2023"));
  const pr = textOf(q(".tt-report"));
  ok(has(pr, "Rates are rounded; changes use unrounded values.") && pr.split("Rates are rounded; changes use unrounded values.").length === 2, "print carries the rounding note once");
  ok(has(pr, "Calculation: $16,265 ÷ $112,900 = 14.41% of total income; ÷ taxable income $97,150 = 16.74%") && !/= \d+\.\d{4}%/.test(pr), "print calculation details use two decimals");
  ok(pr.indexOf("Sample assumptions: W-2 income and rental activity") > pr.indexOf("Limitations"), "sample assumptions have their own heading inside Limitations");
  await click(button("Print / Save PDF"));
  ok(has(textOf(q('[role="dialog"]')), "For a clean PDF, choose Save as PDF in your browser's print dialog and turn off Headers and footers."), "print dialog: clean-PDF help");
  await key(q('[role="dialog"]'), "Escape");
}
{
  // Mixed losses in one year: both negatives aggregate; each stays named in the details.
  await app.enter([{ year: 2025, fields: { totalIncome: "47,000", agi: "47000", taxableIncome: "31250", totalTax: "3500", wagesTotal: "50000", capitalGains: "-2000", otherIncome: "-1000" } }]);
  await app.goPage("trends");
  let t = app.pageText();
  ok(has(t, "2025 | $50,000 | −$3,000 | $47,000 |"), "mixed losses aggregate to −$3,000", t.match(/How losses[\s\S]{0,200}/)?.[0]);
  ok(has(t, "Not entered: taxable interest, ordinary dividends"), "missing components stay visible next to the year");
  await click(button("View source details"));
  t = app.pageText();
  ok(has(t, "Capital gain or loss | −$2,000 | Not included (loss) |") && has(t, "Additional income from Schedule 1 | −$1,000 | Not included (loss) |") && has(t, "Taxable interest | Not entered | Not entered |"), "each loss keeps its own source label; missing sources read “Not entered”");
  // Mismatched total: the difference stays visible on screen and in print, and line 9 is not replaced.
  await app.enter([{ year: 2025, fields: { totalIncome: "60,000", agi: "60000", taxableIncome: "45000", totalTax: "5000", wagesTotal: "50000", otherIncome: "-5000" } }]);
  await app.goPage("trends");
  t = app.pageText();
  ok(has(t, "2025 | $50,000 | −$5,000 | $60,000 |") && has(t, "Entered total income $60,000; the income details entered add up to $45,000, a difference of $15,000."), "mismatch: entered line 9 shown as entered and the difference stated next to the year", t.match(/2025[\s\S]{0,300}/)?.[0]);
  await app.goPage("snapshot");
  ok(has(app.pageText(), "a difference of $15,000"), "mismatch note visible on Vertical Analysis");
  ok(has(textOf(q(".tt-report")), "a difference of $15,000") && has(textOf(q(".tt-report")), "the income details entered add up to $45,000"), "mismatch note in print");
  // Negative-only: no fabricated share bar.
  await app.enter([{ year: 2025, fields: { totalIncome: "-5,000", agi: "-5000", taxableIncome: "0", totalTax: "0", wagesTotal: "0", otherIncome: "-5000" } }]);
  await app.goPage("trends");
  t = app.pageText();
  ok(has(t, "No positive income sources to chart") && !has(t, "positive sources\n") && has(t, "2025 | $0 | −$5,000 | −$5,000 |"), "negative-only: no share bar; the loss is still shown factually", t.match(/Income sources entered[\s\S]{0,400}/)?.[0]);
}

section("PRIVACY — nothing sent, stored or put in a URL");
{
  ok(app.netLog.length === 0, "no fetch / XHR / beacon during any render", app.netLog.join(" | "));
  const keys = [...new Set(app.storageWrites.map((w) => w.split("=")[0]))];
  ok(keys.every((k) => k === "taxtobook-theme"), "only the theme preference is written to storage", keys.join(", "));
  ok(app.historyUrls.every((u) => /^(\/|#(years|forms|figures|report))?$/.test(u) || u === "/"), "history URLs name views only", [...new Set(app.historyUrls)].join(" "));
  const noise = [...new Set(app.consoleNoise)].filter((n) => !/act\(/.test(n));
  ok(noise.length === 0, "no React warnings or errors in the console", noise.slice(0, 3).join(" | "));
}

await app.close();

section("CLOCK — supported years with today set to 2030");
{
  const late = await boot({ date: "2030-06-01T12:00:00Z" });
  const s = await late.enter([{ year: 2025, fields: { totalIncome: "1", agi: "1", taxableIncome: "0", totalTax: "0" } }], { analyze: false });
  ok(JSON.stringify(s.yearsOffered) === "[2025,2024,2023,2022,2021]", "2030 clock: still 2021–2025, no 2026+ year", JSON.stringify(s.yearsOffered));
  await late.close();
}

console.log(`\n${"═".repeat(60)}\nFOCUSED RESULTS: ${pass} passed, ${fail} failed\n${"═".repeat(60)}`);
process.exit(fail ? 1 : 0);
