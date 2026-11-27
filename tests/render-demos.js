#!/usr/bin/env node
// tests/render-demos.js — write the visible text of every sample to a folder, one file per surface,
// so two versions of the app can be compared with a plain `diff -r`.
//
//   node tests/render-demos.js <outDir> [sampleId ...]
//
// Files per sample: 00-landing, 01-overview, 02-trends, 03-snapshot-<year>, 04-insights, 05-glossary,
// 06-about, 07-print-report. Run from PowerShell on Windows.

import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { boot } from "./render-harness.js";
import { DEMO_CASES } from "../src/data/demoCases.js";

const [outDir, ...only] = process.argv.slice(2);
if (!outDir) { console.error("usage: node tests/render-demos.js <outDir> [sampleId ...]"); process.exit(2); }

const save = (dir, name, text) => { mkdirSync(dir, { recursive: true }); writeFileSync(path.join(dir, name), text, "utf8"); };

const app = await boot();
for (const c of DEMO_CASES.filter((d) => only.length === 0 || only.includes(d.id))) {
  const dir = path.join(outDir, c.id);
  const { landing, chooser } = await app.openSample(c.id);
  const p = await app.capturePages();
  save(dir, "00-landing.txt", landing + "---\n" + chooser);
  save(dir, "01-overview.txt", p.overview);
  save(dir, "02-trends.txt", p.trends);
  for (const [y, t] of Object.entries(p.snapshot)) save(dir, `03-snapshot-${y}.txt`, t);
  save(dir, "04-insights.txt", p.insights);
  save(dir, "05-glossary.txt", p.glossary);
  save(dir, "06-about.txt", p.about);
  save(dir, "07-print-report.txt", p.print);
  console.log(`${c.id}: written to ${dir}`);
}
console.log("network calls attempted during render:", app.netLog.length ? app.netLog.join(" | ") : "(none)");
console.log("storage writes:", [...new Set(app.storageWrites)].join(" | ") || "(none)");
await app.close();
process.exit(0);
