# TaxToBook

A browser-only report that compares figures copied from Form 1040 or 1040-NR across tax years
2021–2025: total income (line 9), AGI, taxable income (line 15) and total tax (line 24), with optional
income and deduction details. It restates the entered figures and ratios of them. It does not prepare
a return, determine residency, calculate a liability or give advice. Entered figures stay in the
browser tab's memory; nothing is uploaded or stored.

Live site: https://www.taxtobook.com

## Commands

```
npm install
npm run dev        # local development server
npm run build      # production build (dist/)
npm run lint
npm test           # regression, synthetic, sample review, fuzz and rendered-app suites
```

Run `node tests/focused.js` and `node tests/render-demos.js` from PowerShell on Windows (from Git Bash
React can load twice). Real-browser checks (layout at 1440/1024/768/390/320 px, contrast, keyboard,
Letter and A4 PDFs) use a local Playwright install outside the project:

```
npm run build && npx vite preview --port 4173
PW_DIR=<folder containing node_modules/playwright> node tests/browser-check.mjs http://localhost:4173/ <outDir>
```

## Where things are

- `CLAUDE.md` — the reference for formulas, labels, data handling, wording rules and checks.
- `docs/sources.md` — IRS sources, year/form line maps and the sample conventions.
- `docs/implementation-review-2026-11-27.md` — the v3.0 changes and their verification results.
- `src/utils/` — parser, validation, per-year metrics, the shared report model, formatting.
- `src/data/` — verified line map, field definitions, fictional sample cases.
- `src/components/` — entry flow, dashboard shell, pages, charts, print report.
- `tests/fixtures/` — the supplied regression cases, line map, sample records and IRS Tax Table rows.

Stack: React 19, Vite 8, Recharts 3. The report pages load on demand, so the landing page and entry
flow do not download the chart library.
