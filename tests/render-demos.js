#!/usr/bin/env node
// tests/render-demos.js — write the visible text of every landing-page demo to a folder, one file
// per surface, so two versions of the app can be compared with a plain `diff -r`.
//
//   node tests/render-demos.js <outDir> [demoId ...]
//
// Files per demo: 00-landing, 01-overview, 02-horizontal, 03-vertical-<year>, 04-insights,
// 05-print-report, 06-glossary, 07-caveats, 08-edit-data-wizard, 09-mirror-all-years
// (09 = every sentence for every year from tests/app-mirror.js, plus the chart value labels, which
// the headless renderer cannot draw).

/* global process */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { boot } from "./render-harness.js";
import { loadDemoCases, collectYears, runPipeline, collectNarrative, runValidation } from "./app-mirror.js";

const [outDir, ...only] = process.argv.slice(2);
if (!outDir) { console.error("usage: node tests/render-demos.js <outDir> [demoId ...]"); process.exit(2); }

const save = (dir, name, text) => { mkdirSync(dir, { recursive: true }); writeFileSync(path.join(dir, name), text, "utf8"); };
const kfmt = (v) => "$" + Math.round(v / 1000) + "K";

const app = await boot();
const demos = loadDemoCases().filter(d => only.length === 0 || only.includes(d.id));
for (const demo of demos) {
  const dir = path.join(outDir, demo.id);
  const r = await app.renderDemo(demo.id);
  save(dir, "00-landing.txt", r.landing);
  save(dir, "01-overview.txt", r.overview);
  save(dir, "02-horizontal.txt", r.horizontal);
  for (const [y, t] of Object.entries(r.vertical)) save(dir, `03-vertical-${y}.txt`, t);
  save(dir, "04-insights.txt", r.insights);
  save(dir, "05-print-report.txt", r.print);
  save(dir, "06-glossary.txt", r.glossary);
  save(dir, "07-caveats.txt", r.caveats);
  save(dir, "08-edit-data-wizard.txt", r.wizard.text);
  const p = runPipeline(collectYears(demo.years, demo.forms, demo.data));
  const warns = runValidation(demo.years, demo.forms, demo.data);
  const chart = p.results.map((res, i) => { const m = p.metrics[i]; return `${res.year} | chart labels | Total Income ${kfmt(res.summary.totalIncome)} · Income After Total Tax ${kfmt(m.afterTaxIncome ?? 0)} · Tax / Income bar ${m.taxToIncome != null ? (m.taxToIncome * 100).toFixed(1) + "%" : "(no bar)"} · Effective Tax Rate bar ${m.effectiveTaxRate != null ? (m.effectiveTaxRate * 100).toFixed(1) + "%" : "(no bar)"}`; }).join("\n");
  const narr = collectNarrative(p).map(n => `${n.year ?? "all"} | ${n.surface} | ${n.text}`).join("\n");
  save(dir, "09-mirror-all-years.txt", `validation warnings: ${warns.length ? warns.join(" ; ") : "(none)"}\n${chart}\n${narr}\n`);
  console.log(`${demo.id}: written to ${dir}`);
}
console.log("network calls attempted during render:", app.netLog.length ? app.netLog.join(" | ") : "(none)");
console.log("storage writes:", [...new Set(app.storageWrites)].join(" | ") || "(none)");
const noise = [...new Set(app.consoleNoise)];
console.log(`console warnings/errors: ${noise.length}`); for (const n of noise.slice(0, 10)) console.log("  " + n);
await app.close();
process.exit(0);
