#!/usr/bin/env node
// tests/browser-check.mjs — real-browser checks (Playwright + headless Chromium) of a running build.
//
//   npm run build && npx vite preview --port 4173
//   PW_DIR=<folder containing node_modules/playwright> node tests/browser-check.mjs http://localhost:4173/ <outDir>
//
// Playwright is not a project dependency; PW_DIR points at any local install of it. Only fictional
// samples and synthetic figures are used.
//
// Checks, written to <outDir>/results.json, with screenshots and PDFs beside it:
//   • widths 1440, 1024, 768, 390, 320 in light and dark: landing, sample chooser, the three entry steps
//     and every report page render, no page-level horizontal overflow, sidebar only at ≥1024px, and
//     every button, link, form control and disclosure control is at least 44px wide AND 44px high
//     (checkboxes and radios are measured by their clickable label)
//   • Year Snapshot → Return figures at 1440, 768, 390 and 320 in both themes, for a sample, a case with
//     very long amounts and an unavailable ratio, and a Form 1040-NR loss year: value 20px (≥768px) or
//     18px, weight 700, tabular numerals, right aligned, main text color, never clipped, wrapped or
//     overlapping its label; labels 16px, form references and notes 14px
//   • real 200% browser zoom (installed Chrome, profile default zoom level, 1280px window) with reduced
//     motion; skipped and reported when Chrome is not installed
//   • every PDF page rendered to PNG when PDFJS_DIR points at a pdfjs-dist build folder
//   • text contrast measured on rendered elements (normal text ≥ 4.5:1, large text ≥ 3:1)
//   • keyboard: skip link first; print dialog opens, traps focus, closes on Escape and restores focus
//   • print: PDFs in Letter and A4 (page counts), print-media screenshots in both themes
//   • network: no request carries an entered figure; requests other than the page's own files listed
//   • "Income over time" final-value labels on every sample (Overview, Horizontal Analysis, print), at
//     1440–320px in both themes, a single selected year, very large amounts and 200% zoom: labels right
//     of the plot, inside the chart, ≥ 6px apart, connector when displaced; compact rows on narrow screens
//   • audit 2026-12-07 F-1/F-2: distinct y-axis labels; connectors ≤ 40px wide; one selected year always
//     in compact rows (no connector); tax-ratio bars: a true 0% has a visible baseline bar and a "0%"
//     label, a tiny ratio "<0.1%", an unavailable ratio no bar (synthetic zero-tax case)

import { createRequire } from "node:module";
import { mkdirSync, writeFileSync, readFileSync, rmSync } from "node:fs";
import path from "node:path";

const [base, outDir] = process.argv.slice(2);
if (!base || !outDir || !process.env.PW_DIR) {
  console.error("usage: PW_DIR=<playwright install> node tests/browser-check.mjs <baseUrl> <outDir>");
  process.exit(2);
}
const require = createRequire(path.join(process.env.PW_DIR, "package.json"));
const { chromium } = require("playwright");
mkdirSync(outDir, { recursive: true });

// Accessible names of the navigation buttons (two pages carry a secondary descriptor).
const PAGES = { overview: "Overview", trends: "Horizontal Analysis Trends", snapshot: "Vertical Analysis Year Snapshot", insights: "Insights", glossary: "Glossary", about: "About this report" };
const results = { base, startedAt: new Date().toISOString(), layout: [], contrast: [], keyboard: [], print: [], network: [], consoleErrors: [], failures: [] };
const failIf = (cond, msg) => { if (cond) results.failures.push(msg); };

const browser = await chromium.launch();

async function newPage({ width, height = 900, theme = "light", scale = 1, reducedMotion = "no-preference" }) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, reducedMotion });
  const page = await ctx.newPage();
  await page.addInitScript((t) => { try { localStorage.setItem("taxtobook-theme", t); } catch { /* ignore */ } }, theme);
  await page.addInitScript(() => { window.print = () => { window.__printed = (window.__printed ?? 0) + 1; }; });
  page.on("console", (m) => { if (m.type() === "error") results.consoleErrors.push(`${width}px ${theme}: ${m.text()}`); });
  page.on("pageerror", (e) => results.consoleErrors.push(`${width}px ${theme}: pageerror ${e.message}`));
  page.on("request", (r) => results.network.push({ url: r.url(), method: r.method(), post: r.postData() ?? null }));
  return { ctx, page };
}

async function openSample(page, id = "w2-employee") {
  await page.goto(base);
  await page.getByRole("button", { name: "Try a sample" }).click();
  await page.locator("#tt-sample-select").selectOption(id);
  await page.getByRole("button", { name: "Open sample" }).click();
  await page.waitForSelector("#tt-page-title");
}

async function goPage(page, id, width) {
  if (width < 1024) await page.locator("#tt-page-select").selectOption(id);
  else await page.locator(".tt-nav").getByRole("button", { name: PAGES[id], exact: true }).click();
  await page.waitForTimeout(150);
}

async function enterCase(page, entries) {
  await page.goto(base);
  await page.getByRole("button", { name: "Start with my figures" }).click();
  for (const e of entries) await page.locator(".tt-year-choices label", { hasText: String(e.year) }).click();
  await page.getByRole("button", { name: "Next: choose forms" }).click();
  for (const e of entries) if (e.form) await page.locator(`input[name="form-${e.year}"][value="${e.form}"]`).check();
  await page.getByRole("button", { name: "Next: enter figures" }).click();
  for (const e of entries) {
    await page.locator(".tt-year-tab", { hasText: String(e.year) }).click();
    { const closed = page.locator("details:not([open]) > summary"); while (await closed.count()) await closed.first().click(); }
    for (const [k, v] of Object.entries(e.fields)) { const i = page.locator(`input[data-field="${k}"]`); await i.fill(v); await i.blur(); }
  }
  await page.getByRole("button", { name: "Analyze", exact: true }).click();
  await page.waitForSelector("#tt-page-title");
}

// Synthetic cases for the Return figures panel (fictional figures only).
const LONG_CASE = [
  { year: 2025, fields: { totalIncome: "9,876,543,210.55", agi: "9,876,543,210.55", reportedDeduction: "9,876,543,210.55", totalDeductions: "9,876,543,210.55", taxableIncome: "0", totalTax: "1,234,567,890.12" } },
  { year: 2024, form: "1040-NR", fields: { totalIncome: "-12,345,678.90", agi: "-12,345,678.90", taxableIncome: "0", totalTax: "0", treatyExempt: "123,456,789", necTax: "98,765.43" } },
];

const panel = (page) => page.evaluate(() => {
  const card = document.querySelector(".tt-return-figures");
  if (!card) return null;
  const cr = card.getBoundingClientRect();
  const cs = (e) => (e ? getComputedStyle(e) : null);
  const textColor = getComputedStyle(document.body).color;
  return [...card.querySelectorAll(".tt-rf-row")].map((row) => {
    const dt = row.querySelector("dt"), dd = row.querySelector("dd");
    const v = row.querySelector(".tt-rf-value"), l = row.querySelector(".tt-rf-label"), ref = row.querySelector(".tt-rf-ref"), n = row.querySelector(".tt-rf-note");
    const vr = v.getBoundingClientRect(), tr = dt.getBoundingClientRect(), dr = dd.getBoundingClientRect();
    return {
      label: l.textContent, value: v.textContent, note: n?.textContent ?? null,
      valueSize: parseFloat(cs(v).fontSize), weight: cs(v).fontWeight, numerals: cs(v).fontVariantNumeric, align: cs(v).textAlign,
      valueColorIsText: cs(v).color === textColor,
      labelSize: parseFloat(cs(l).fontSize), refSize: parseFloat(cs(ref).fontSize), noteSize: n ? parseFloat(cs(n).fontSize) : null,
      clipped: v.scrollWidth > v.clientWidth + 1 || vr.right > cr.right + 0.5 || vr.left < cr.left - 0.5,
      overlap: !(dr.left >= tr.right - 0.5 || dr.top >= tr.bottom - 0.5 || tr.top >= dr.bottom - 0.5),
      valueLines: Math.round(vr.height / parseFloat(cs(v).lineHeight)),
    };
  });
});

function checkPanel(rows, label, width) {
  if (!rows) { results.failures.push(`${label}: Return figures panel not found`); return; }
  const want = width >= 768 ? 20 : 18;
  for (const r of rows) {
    const id = `${label} "${r.label}" = ${r.value}`;
    failIf(r.valueSize !== want, `${id}: value ${r.valueSize}px, expected ${want}px`);
    failIf(r.weight !== "700" || !/tabular-nums/.test(r.numerals) || r.align !== "right", `${id}: value weight/numerals/alignment ${r.weight} ${r.numerals} ${r.align}`);
    failIf(!r.valueColorIsText, `${id}: value is not the main text color`);
    failIf(r.labelSize !== 16 || r.refSize !== 14 || (r.noteSize != null && r.noteSize !== 14), `${id}: label ${r.labelSize}px, reference ${r.refSize}px, note ${r.noteSize}px`);
    failIf(r.clipped, `${id}: value clipped`);
    failIf(r.overlap, `${id}: value overlaps its label`);
    failIf(r.valueLines > 1, `${id}: value wraps onto ${r.valueLines} lines`);
  }
}

async function measureEntry(page, width, theme) {
  await page.goto(base);
  await page.getByRole("button", { name: "Start with my figures" }).click();
  const step = async (name) => {
    const m = await measure(page);
    results.layout.push({ width, theme, page: name, ...m });
    failIf(m.overflow > 0, `${width}px ${theme} ${name} overflows by ${m.overflow}px`);
    failIf(m.smallTargets.length > 0, `${width}px ${theme} ${name}: targets under 44px: ${m.smallTargets.slice(0, 4).join("; ")}`);
  };
  await step("entry-years");
  await page.locator(".tt-year-choices label", { hasText: "2025" }).click();
  await page.locator(".tt-year-choices label", { hasText: "2021" }).click();
  await page.getByRole("button", { name: "Next: choose forms" }).click();
  await step("entry-forms");
  await page.locator(`input[name="form-2021"][value="1040-NR"]`).check();
  await page.getByRole("button", { name: "Next: enter figures" }).click();
  { const closed = page.locator("details:not([open]) > summary"); while (await closed.count()) await closed.first().click(); }
  await step("entry-figures");
}

const measure = (page) => page.evaluate(() => {
  const de = document.documentElement;
  const visible = (el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none"; };
  // Target size: buttons, links, form controls and disclosure controls fail when EITHER dimension is
  // under 44px. A checkbox or radio is measured by its clickable label (the <label> that contains it or
  // names it with for=), since that whole area toggles the control. No exceptions are configured.
  const targetOf = (el) => {
    if (el.tagName === "INPUT" && (el.type === "checkbox" || el.type === "radio")) {
      return el.closest("label") ?? (el.id ? document.querySelector(`label[for="${CSS.escape(el.id)}"]`) : null) ?? el;
    }
    return el;
  };
  const small = [...document.querySelectorAll("button, a[href], input, select, textarea, summary, [role='button']")]
    .filter(visible)
    .map((el) => { const t = targetOf(el); return { el, t, r: t.getBoundingClientRect() }; })
    .filter(({ r }) => r.height < 44 || r.width < 44)
    .map(({ el, t, r }) => `${t === el ? el.tagName.toLowerCase() : `label for ${el.type}`} "${(t.textContent || el.getAttribute("aria-label") || "").trim().slice(0, 30)}" ${Math.round(r.width)}×${Math.round(r.height)}`);
  const wideEls = [...document.querySelectorAll("body *")].filter(visible).filter((el) => el.getBoundingClientRect().right > de.clientWidth + 1 && !el.closest(".tt-table-wrap") && !el.closest(".tt-dialog-backdrop"))
    .slice(0, 5).map((el) => `${el.tagName.toLowerCase()}.${el.className}`.slice(0, 60));
  return {
    overflow: de.scrollWidth - de.clientWidth,
    wideEls,
    sidebar: visible(document.querySelector(".tt-sidebar") ?? document.body) && !!document.querySelector(".tt-sidebar"),
    toolbarHeight: Math.round(document.querySelector(".tt-toolbar")?.getBoundingClientRect().height ?? 0),
    smallTargets: small,
  };
});

// Contrast of every visible text node's element against its effective background.
const contrast = (page) => page.evaluate(() => {
  const parse = (c) => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p[3] ?? 1 }; };
  const lum = ({ r, g, b }) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const bgOf = (el) => {
    const layers = [];
    for (let n = el; n; n = n.parentElement) { const c = parse(getComputedStyle(n).backgroundColor); if (c && c.a > 0) { layers.push(c); if (c.a >= 1) break; } }
    let out = { r: 255, g: 255, b: 255 };
    for (const c of layers.reverse()) out = { r: c.r * c.a + out.r * (1 - c.a), g: c.g * c.a + out.g * (1 - c.a), b: c.b * c.a + out.b * (1 - c.a) };
    return out;
  };
  const seen = new Set(); const out = [];
  const walker = document.createTreeWalker(document.querySelector(".tt-screen") ?? document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const t = walker.currentNode; if (!t.nodeValue.trim()) continue;
    const el = t.parentElement; if (seen.has(el)) continue; seen.add(el);
    const r = el.getBoundingClientRect(); const s = getComputedStyle(el);
    if (!r.width || !r.height || s.visibility === "hidden" || el.closest("svg") || el.closest("[hidden]")) continue;
    const fg = parse(s.color); if (!fg) continue;
    const bg = bgOf(el);
    const L1 = lum(fg), L2 = lum(bg);
    const ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
    const size = parseFloat(s.fontSize), bold = Number(s.fontWeight) >= 700;
    const large = size >= 24 || (bold && size >= 18.66);
    out.push({ text: t.nodeValue.trim().slice(0, 40), ratio: Math.round(ratio * 100) / 100, need: large ? 3 : 4.5 });
  }
  return out;
});

// ── Layout at every width, both themes ──
for (const theme of ["light", "dark"]) {
  for (const width of [1440, 1024, 768, 390, 320]) {
    const { ctx, page } = await newPage({ width, theme });
    await page.goto(base);
    const landing = await measure(page);
    await page.screenshot({ path: path.join(outDir, `${width}-${theme}-landing.png`), fullPage: true });
    results.layout.push({ width, theme, page: "landing", ...landing });
    failIf(landing.overflow > 0, `${width}px ${theme} landing overflows by ${landing.overflow}px`);
    failIf(landing.smallTargets.length > 0, `${width}px ${theme} landing: targets under 44px: ${landing.smallTargets.slice(0, 4).join("; ")}`);
    await page.getByRole("button", { name: "Try a sample" }).click();
    const chooser = await measure(page);
    failIf(chooser.smallTargets.length > 0, `${width}px ${theme} sample chooser: targets under 44px: ${chooser.smallTargets.slice(0, 4).join("; ")}`);
    await measureEntry(page, width, theme);
    await openSample(page, width === 390 ? "intl-student" : width === 320 ? "re-investor" : "w2-employee");
    for (const id of Object.keys(PAGES)) {
      await goPage(page, id, width);
      if (id === "insights") await page.getByRole("button", { name: "Expand all" }).click().catch(() => {});
      const m = await measure(page);
      results.layout.push({ width, theme, page: id, ...m });
      failIf(m.overflow > 0, `${width}px ${theme} ${id} overflows by ${m.overflow}px (${m.wideEls.join(", ")})`);
      failIf((width >= 1024) !== m.sidebar, `${width}px ${id}: sidebar ${m.sidebar ? "shown" : "hidden"}`);
      if (width < 1024) {
        const fit = await page.evaluate(() => {
          const sel = document.querySelector("#tt-page-select"); const cs = getComputedStyle(sel);
          const c = document.createElement("canvas").getContext("2d"); c.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
          const text = sel.options[sel.selectedIndex].text;
          return { text, need: Math.ceil(c.measureText(text).width) + parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight), have: sel.clientWidth };
        });
        failIf(fit.need > fit.have, `${width}px ${theme} ${id}: page menu text "${fit.text}" is cut off (${fit.need}px needed, ${fit.have}px available)`);
      }
      failIf(m.smallTargets.length > 0, `${width}px ${theme} ${id}: targets under 44px: ${m.smallTargets.slice(0, 4).join("; ")}`);
      if (width === 1440 || width === 390) {
        const c = await contrast(page);
        const low = c.filter((x) => x.ratio < x.need);
        results.contrast.push({ width, theme, page: id, checked: c.length, min: Math.min(...c.map((x) => x.ratio)), failures: low.slice(0, 10) });
        failIf(low.length > 0, `${width}px ${theme} ${id}: ${low.length} text elements below contrast minimum, e.g. ${JSON.stringify(low[0])}`);
      }
      await page.screenshot({ path: path.join(outDir, `${width}-${theme}-${id}.png`), fullPage: true });
    }
    await ctx.close();
  }
}

// ── Year Snapshot → Return figures panel ──
results.panel = [];
for (const theme of ["light", "dark"]) {
  for (const width of [1440, 768, 390, 320]) {
    const { ctx, page } = await newPage({ width, theme });
    const cases = [
      ["sample", () => openSample(page, "intl-student"), ["2025", "2023"]],
      ["long", () => enterCase(page, LONG_CASE), ["2025", "2024"]],
      ["rental", () => openSample(page, "re-investor"), ["2023", "2025"]],
    ];
    for (const [name, open, years] of cases) {
      await open();
      if (name === "rental") {
        await goPage(page, "trends", width);
        const tr = await page.evaluate(() => {
          const s = document.querySelector("main .tt-loss-summary");
          const vis = (e) => !!e && getComputedStyle(e).display !== "none";
          const rows = [...(s?.querySelectorAll(".tt-loss-table tbody tr") ?? [])].map((r) => [...r.children].map((c) => c.textContent.trim()).join(" | "));
          const valueSizes = [...(s?.querySelectorAll(vis(s?.querySelector(".tt-loss-table-wrap")) ? ".tt-loss-table td" : ".tt-loss-card dd") ?? [])].map((e) => getComputedStyle(e).fontSize);
          const clipped = [...(s?.querySelectorAll("td, dd") ?? [])].filter((e) => vis(e) && e.scrollWidth > e.clientWidth + 1).length;
          return { rows, table: vis(s?.querySelector(".tt-loss-table-wrap")), cards: vis(s?.querySelector(".tt-loss-cards")), valueSizes: [...new Set(valueSizes)], clipped };
        });
        results.panel.push({ width, theme, case: "rental-trends-losses", ...tr });
        failIf(JSON.stringify(tr.rows) !== JSON.stringify(["2022 | $98,600 | −$8,000 | $90,600", "2023 | $101,700 | −$15,000 | $86,700", "2024 | $104,800 | −$6,000 | $98,800"]), `${width}px ${theme}: loss rows ${JSON.stringify(tr.rows)}`);
        failIf(width < 640 ? !(tr.cards && !tr.table) : !(tr.table && !tr.cards), `${width}px ${theme}: Trends loss layout (table ${tr.table}, cards ${tr.cards})`);
        failIf(JSON.stringify(tr.valueSizes) !== JSON.stringify(["16px"]) || tr.clipped > 0, `${width}px ${theme}: loss values ${tr.valueSizes} clipped ${tr.clipped}`);
        await page.locator("main .tt-loss-summary").screenshot({ path: path.join(outDir, `losses-${width}-${theme}.png`) });
      }
      await goPage(page, "snapshot", width);
      for (const y of years) {
        await page.locator("#tt-snapshot-year").selectOption(y);
        await page.waitForTimeout(100);
        const rows = await panel(page);
        checkPanel(rows, `${width}px ${theme} ${name} ${y}`, width);
        const geo = await page.evaluate(() => {
          const [a, b] = [...document.querySelectorAll(".tt-snapshot-cols > section")].map((e) => e.getBoundingClientRect());
          const sw = document.querySelector(".tt-snapshot-cols > section");
          const sumTable = sw.querySelector(".tt-loss-table-wrap"), sumCards = sw.querySelector(".tt-loss-cards");
          const vis = (e) => !!e && getComputedStyle(e).display !== "none";
          return { sideBySide: Math.abs(a.top - b.top) < 1 && a.left !== b.left, natural: Math.abs(a.height - b.height) > 1 || a.height < 400, aTop: a.top, bTop: b.top, lossTable: vis(sumTable), lossCards: vis(sumCards), hasLoss: !!sumTable };
        });
        if (geo.sideBySide) failIf(!geo.natural, `${width}px ${theme} ${name} ${y}: Snapshot panels are stretched to equal height`);
        if (geo.hasLoss) failIf(width < 640 ? !(geo.lossCards && !geo.lossTable) : !(geo.lossTable && !geo.lossCards), `${width}px ${theme} ${name} ${y}: loss summary layout (table ${geo.lossTable}, cards ${geo.lossCards})`);
        results.panel.push({ width, theme, case: name, year: y, rows: rows?.length ?? 0, valueSize: rows?.[0]?.valueSize, firstRows: rows?.slice(0, 2) });
        await page.locator(".tt-return-figures").screenshot({ path: path.join(outDir, `panel-${width}-${theme}-${name}-${y}.png`) });
      }
      const m = await measure(page);
      failIf(m.overflow > 0, `${width}px ${theme} ${name} snapshot overflows by ${m.overflow}px`);
      failIf(m.smallTargets.length > 0, `${width}px ${theme} ${name} snapshot: targets under 44px: ${m.smallTargets.slice(0, 4).join("; ")}`);
    }
    await ctx.close();
  }
}

// ── "Income over time" final-value labels (shared IncomeChart: Overview, Horizontal Analysis, print) ──
// Gutter layout: every label lies to the right of the plot (clear of gridlines, line segments and
// markers), inside the SVG, ≥ 6px from the other label box, level with its point or joined to it by a
// connector. Compact layout (narrow screens): no in-chart labels; two rows below the plot with series,
// newest selected year and amount, inside the figure.
async function incomeCharts(page, sel) {
  return page.evaluate((sel) => [...document.querySelectorAll(sel)].map((fig) => {
    const R = (el) => { const r = el.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; };
    const svg = fig.querySelector("svg.recharts-surface");
    const grid = fig.querySelector(".recharts-cartesian-grid");
    const ticks = [...fig.querySelectorAll(".recharts-xAxis-tick-labels text")].map((t) => t.textContent.trim()).filter((t) => /^\d{4}$/.test(t));
    return {
      compact: fig.classList.contains("is-compact"),
      fig: R(fig), svg: svg ? R(svg) : null, grid: grid ? R(grid) : null, newestYear: ticks[ticks.length - 1] ?? null,
      yTicks: [...fig.querySelectorAll(".recharts-yAxis-tick-labels text")].map((t) => t.textContent.trim()),
      connectors: [...fig.querySelectorAll(".tt-end-connector")].map((p) => +p.getBoundingClientRect().width.toFixed(1)),
      labels: [...fig.querySelectorAll(".tt-end-label")].map((t) => ({ text: t.textContent, series: t.closest("[data-series]").dataset.series, fontSize: parseFloat(getComputedStyle(t).fontSize), connector: !!t.parentNode.querySelector(".tt-end-connector"), ...R(t) })),
      dots: [...fig.querySelectorAll(".recharts-line-dots")].map((d) => { const c = [...d.querySelectorAll("circle")]; return { all: c.map(R), last: c.length ? R(c[c.length - 1]) : null }; }),
      lines: [...fig.querySelectorAll(".recharts-line-curve")].map((l) => ({ ...R(l), dash: l.getAttribute("stroke-dasharray") })),
      rows: [...fig.querySelectorAll(".tt-end-row")].map((r) => ({ text: r.textContent, fontSize: parseFloat(getComputedStyle(r).fontSize), ...R(r) })),
    };
  }), sel);
}
function checkIncomeCharts(charts, label, expectCompact) {
  failIf(charts.length === 0, `${label}: no income chart found`);
  const out = [];
  for (const c of charts) {
    const where = `${label} income chart`;
    const issues = [];
    if (!c.svg || !c.grid) { failIf(true, `${where}: chart did not render`); continue; }
    if (expectCompact != null && c.compact !== expectCompact) issues.push(`layout is ${c.compact ? "compact rows" : "gutter labels"}, expected ${expectCompact ? "compact rows" : "gutter labels"}`);
    const multi = c.dots.some((d) => d.all.length > 1);
    if (multi && (!c.lines.some((l) => !l.dash) || !c.lines.some((l) => l.dash))) issues.push("solid/dashed distinction missing");
    if (!multi && c.dots.some((d) => d.all.length !== 1)) issues.push("single year: one marker per series expected");
    // Audit F-1: repeated axis labels, a long connector, or a single year labelled in the gutter.
    if (new Set(c.yTicks).size !== c.yTicks.length) issues.push(`repeated y-axis labels: ${c.yTicks.join(" ")}`);
    if (c.connectors.some((w) => w > 40)) issues.push(`connector ${Math.max(...c.connectors)}px wide (over 40px)`);
    if (!multi && !c.compact) issues.push("single year drawn with gutter labels (expected rows below the plot)");
    if (c.compact) {
      if (c.labels.length) issues.push("in-chart labels drawn in compact layout");
      if (c.rows.length !== 2) issues.push(`${c.rows.length} compact rows`);
      for (const r of c.rows) {
        if (!r.text.includes(c.newestYear) || !/\$[\d,]+/.test(r.text)) issues.push(`row lacks newest year/amount: ${r.text}`);
        if (r.r > c.fig.r + 0.5 || r.l < c.fig.l - 0.5) issues.push(`row overflows the figure: ${r.text}`);
        if (r.fontSize < 14) issues.push(`row font ${r.fontSize}px`);
      }
    } else {
      if (c.labels.length !== 2) issues.push(`${c.labels.length} end labels`);
      const rightmost = Math.max(c.grid.r, ...c.lines.map((l) => l.r), ...c.dots.flatMap((d) => d.all.map((x) => x.r)));
      for (const t of c.labels) {
        if (t.l < rightmost + 4) issues.push(`${t.text} starts ${(t.l - rightmost).toFixed(1)}px from the plot/lines/markers`);
        if (t.r > c.svg.r - 2 || t.t < c.svg.t || t.b > c.grid.b + 1) issues.push(`${t.text} outside the chart area`);
        if (t.fontSize < 13) issues.push(`${t.text} font ${t.fontSize}px`);
        const dot = c.dots[t.series === "totalIncome" ? 0 : 1]?.last;
        if (dot) {
          const off = Math.abs((t.t + t.b) / 2 - (dot.t + dot.b) / 2);
          if (off > 1.5 && !t.connector) issues.push(`${t.text} is ${off.toFixed(1)}px from its point without a connector`);
        }
      }
      const s = [...c.labels].sort((a, b) => a.t - b.t);
      for (let i = 1; i < s.length; i++) if (s[i].t - s[i - 1].b < 5.5) issues.push(`labels ${s[i - 1].text} / ${s[i].text} only ${(s[i].t - s[i - 1].b).toFixed(1)}px apart`);
    }
    failIf(issues.length > 0, `${where}: ${issues.join("; ")}`);
    out.push({ label, compact: c.compact, yTicks: c.yTicks, connectors: c.connectors, labels: c.labels.map((t) => `${t.text}${t.connector ? " (connector)" : ""}`), rows: c.rows.map((r) => r.text), minLabelGap: c.labels.length === 2 ? Math.round(Math.abs(c.labels[1].t - c.labels[0].t) - c.labels[0].h) : null, issues });
  }
  (results.chartLabels ??= []).push(...out);
}
async function clearToLatest(page, width) {
  if (width < 1024) await page.getByRole("button", { name: /^Years · / }).click();
  await page.getByRole("button", { name: "Clear to latest" }).filter({ visible: true }).first().click();
  if (width < 1024) await page.getByRole("button", { name: /^Years · / }).click();
  await page.waitForTimeout(150);
}
{
  const SAMPLE_IDS = ["w2-employee", "working-family", "intl-student", "retiree", "freelancer", "equity-comp", "re-investor"];
  const runs = [
    ...SAMPLE_IDS.flatMap((s) => [[s, 1440, "light"], [s, 1440, "dark"]]),
    ...["freelancer", "working-family"].flatMap((s) => [1024, 768, 390, 320].flatMap((w) => [[s, w, "light"], [s, w, "dark"]])),
  ];
  for (const [sample, width, theme] of runs) {
    const { ctx, page } = await newPage({ width, theme });
    await openSample(page, sample);
    const expect = width >= 768 ? false : width <= 390 ? true : null;
    checkIncomeCharts(await incomeCharts(page, "main figure.tt-income-chart"), `${width}px ${theme} ${sample} overview`, expect);
    await page.mouse.move(0, 0);
    if (theme === "light" && (width === 1440 || width === 390)) await page.locator("main figure.tt-income-chart").first().screenshot({ path: path.join(outDir, `chart-${sample}-${width}-${theme}.png`) });
    await goPage(page, "trends", width);
    checkIncomeCharts(await incomeCharts(page, "main figure.tt-income-chart"), `${width}px ${theme} ${sample} horizontal analysis`, expect);
    await ctx.close();
  }
  // A single selected year and very large amounts, on screen and in the print layout.
  for (const width of [1440, 390]) {
    for (const theme of ["light", "dark"]) {
      const { ctx, page } = await newPage({ width, theme });
      await openSample(page, "freelancer");
      await clearToLatest(page, width);
      checkIncomeCharts(await incomeCharts(page, "main figure.tt-income-chart"), `${width}px ${theme} freelancer single year`, true);
      await page.mouse.move(0, 0);
      if (theme === "light") await page.locator("main figure.tt-income-chart").first().screenshot({ path: path.join(outDir, `chart-single-year-${width}.png`) });
      await page.emulateMedia({ media: "print" });
      // The printed report draws the chart only for two or more years (its table carries the single year).
      const printCharts = (await incomeCharts(page, ".tt-report figure.tt-income-chart")).length;
      (results.chartLabels ??= []).push({ label: `print ${theme} freelancer single year`, printCharts });
      failIf(printCharts !== 0, `print ${theme} single year: ${printCharts} income charts (none expected)`);
      await page.emulateMedia({ media: "screen" });
      await enterCase(page, LONG_CASE);
      checkIncomeCharts(await incomeCharts(page, "main figure.tt-income-chart"), `${width}px ${theme} long amounts`, width <= 390);
      await page.mouse.move(0, 0);
      if (theme === "light") await page.locator("main figure.tt-income-chart").first().screenshot({ path: path.join(outDir, `chart-long-${width}.png`) });
      await page.emulateMedia({ media: "print" });
      checkIncomeCharts(await incomeCharts(page, ".tt-report figure.tt-income-chart"), `print ${theme} long amounts`, false);
      await ctx.close();
    }
  }
}

// ── Audit 2026-12-07 F-1 / F-2: zero and near-zero total tax (synthetic figures) ──
// 2023: both ratios 0%. 2024: total tax / total income 0%, taxable income $0 (ratio unavailable).
// 2025: $1 of tax: 0.0025% and 0.004%, both labelled "<0.1%". Total income equals income after total tax
// in 2023 and 2024, so the two lines coincide; one selected year (2023) is checked too.
const ZERO_TAX_CASE = [
  { year: 2023, fields: { totalIncome: "30,000", agi: "30,000", taxableIncome: "15,000", totalTax: "0" } },
  { year: 2024, fields: { totalIncome: "35,000", agi: "35,000", taxableIncome: "0", totalTax: "0" } },
  { year: 2025, fields: { totalIncome: "40,000", agi: "40,000", taxableIncome: "25,000", totalTax: "1" } },
];
const taxBars = (page) => page.evaluate(() => {
  const fig = [...document.querySelectorAll("main figure.tt-chart")].find((f) => /^Tax ratios/.test(f.getAttribute("aria-label") ?? ""));
  if (!fig) return null;
  // Value labels are drawn in their own layer; each is matched to its series by colour (legend swatch).
  const colours = [...fig.querySelectorAll(".tt-legend .tt-swatch")].map((s) => getComputedStyle(s).backgroundColor);
  const texts = [...fig.querySelectorAll("svg text")].filter((t) => !t.closest(".recharts-cartesian-axis"))
    .sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left);
  return [...fig.querySelectorAll(".recharts-bar")].map((b, i) => ({
    heights: [...b.querySelectorAll(".recharts-bar-rectangle path")].map((p) => +p.getBoundingClientRect().height.toFixed(1)),
    labels: texts.filter((t) => getComputedStyle(t).fill === colours[i]).map((t) => t.textContent.trim()),
  }));
});
{
  const want = [{ labels: ["0%", "0%", "<0.1%"], bars: 3 }, { labels: ["0%", "<0.1%"], bars: 2 }];
  for (const width of [1440, 390]) {
    for (const theme of ["light", "dark"]) {
      const { ctx, page } = await newPage({ width, theme });
      await enterCase(page, ZERO_TAX_CASE);
      checkIncomeCharts(await incomeCharts(page, "main figure.tt-income-chart"), `${width}px ${theme} zero tax overview`, width <= 390);
      await goPage(page, "trends", width);
      const bars = await taxBars(page);
      (results.taxBars ??= []).push({ label: `${width}px ${theme} zero tax`, bars });
      if (!bars) failIf(true, `${width}px ${theme} zero tax: tax-ratio chart not found`);
      else want.forEach((w, i) => {
        const visible = (bars[i]?.heights ?? []).filter((h) => h >= 1.5).length;
        failIf(JSON.stringify(bars[i]?.labels) !== JSON.stringify(w.labels), `${width}px ${theme} zero tax: series ${i} bar labels ${JSON.stringify(bars[i]?.labels)}, expected ${JSON.stringify(w.labels)}`);
        failIf(visible !== w.bars, `${width}px ${theme} zero tax: series ${i} has ${visible} visible bars (heights ${JSON.stringify(bars[i]?.heights)}), expected ${w.bars}`);
      });
      await page.mouse.move(0, 0);
      const ratioFig = page.locator('main figure.tt-chart[aria-label^="Tax ratios"]');
      if (await ratioFig.count()) await ratioFig.first().screenshot({ path: path.join(outDir, `taxbars-zero-${width}-${theme}.png`) });
      // One selected year, identical lines.
      await goPage(page, "overview", width);
      if (width < 1024) await page.getByRole("button", { name: /^Years · / }).click();
      for (const y of [2024, 2025]) await page.locator("label.tt-year-check", { hasText: String(y) }).filter({ visible: true }).first().click();
      if (width < 1024) await page.getByRole("button", { name: /^Years · / }).click();
      await page.waitForTimeout(150);
      checkIncomeCharts(await incomeCharts(page, "main figure.tt-income-chart"), `${width}px ${theme} zero tax one year (2023)`, true);
      await page.mouse.move(0, 0);
      await page.locator("main figure.tt-income-chart").first().screenshot({ path: path.join(outDir, `chart-zero-one-year-${width}-${theme}.png`) });
      await page.emulateMedia({ media: "print" });
      const printText = await page.locator(".tt-report").innerText();
      failIf(!printText.includes("Select another year to compare changes.") || printText.includes("No earlier selected year to compare."), `print ${width}px ${theme} one year: summary wording (audit F-3)`);
      await ctx.close();
    }
  }
}

// Full-page capture under browser zoom. Playwright crops zoomed pages (it clips in CSS pixels while the
// page renders at 2x), so the DevTools protocol is used with a clip in unzoomed units.
async function zoomShot(page, file) {
  const cdp = await page.context().newCDPSession(page);
  const m = await cdp.send("Page.getLayoutMetrics");
  const z = await page.evaluate(() => devicePixelRatio);
  const { data } = await cdp.send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: { x: 0, y: 0, width: m.cssContentSize.width * z, height: m.cssContentSize.height * z, scale: 1 } });
  writeFileSync(file, Buffer.from(data, "base64"));
  await cdp.detach();
}

// ── Real 200% browser zoom (not device scale): Chrome profile with default zoom level log1.2(2) ──
{
  const profile = path.join(outDir, "chrome-zoom-profile");
  rmSync(profile, { recursive: true, force: true });
  mkdirSync(path.join(profile, "Default"), { recursive: true });
  writeFileSync(path.join(profile, "Default", "Preferences"), JSON.stringify({ partition: { default_zoom_level: { x: Math.log(2) / Math.log(1.2) } } }));
  let zctx = null;
  try {
    zctx = await chromium.launchPersistentContext(profile, { channel: "chrome", headless: true, viewport: null, reducedMotion: "reduce", args: ["--window-size=1280,900"] });
  } catch (e) {
    results.zoom = { performed: false, reason: `Chrome could not be launched: ${e.message.split("\n")[0]}` };
  }
  if (zctx) {
    const page = zctx.pages()[0] ?? await zctx.newPage();
    page.on("console", (m) => { if (m.type() === "error") results.consoleErrors.push(`zoom 200%: ${m.text()}`); });
    await page.goto(base);
    const env = await page.evaluate(() => ({ devicePixelRatio, innerWidth, outerWidth }));
    results.zoom = { performed: true, method: "Chrome default page zoom 200% from the profile (the same zoom as Ctrl +), window 1280x900, reduced motion", ...env, pages: [] };
    failIf(env.devicePixelRatio !== 2, `zoom: devicePixelRatio is ${env.devicePixelRatio}; browser zoom was not applied`);
    const w = env.innerWidth;
    const landing = await measure(page);
    results.zoom.pages.push({ page: "landing", overflow: landing.overflow, smallTargets: landing.smallTargets.length });
    failIf(landing.overflow > 0 || landing.smallTargets.length > 0, `zoom 200% landing: overflow ${landing.overflow}, small targets ${landing.smallTargets.join("; ")}`);
    for (const [name, open] of [["w2-employee", () => openSample(page, "w2-employee")], ["freelancer", () => openSample(page, "freelancer")], ["long", () => enterCase(page, LONG_CASE)]]) {
      await open();
      for (const id of Object.keys(PAGES)) {
        await goPage(page, id, w);
        if (id === "insights") await page.getByRole("button", { name: "Expand all" }).click().catch(() => {});
        const m = await measure(page);
        results.zoom.pages.push({ case: name, page: id, overflow: m.overflow, smallTargets: m.smallTargets.length, sidebar: m.sidebar });
        failIf(m.overflow > 0, `zoom 200% ${name} ${id} overflows by ${m.overflow}px (${m.wideEls.join(", ")})`);
        failIf(m.smallTargets.length > 0, `zoom 200% ${name} ${id}: targets under 44px: ${m.smallTargets.slice(0, 4).join("; ")}`);
        if (id === "snapshot") {
          checkPanel(await panel(page), `zoom 200% ${name}`, w);
        }
        if (id === "overview" || id === "trends") checkIncomeCharts(await incomeCharts(page, "main figure.tt-income-chart"), `zoom 200% ${name} ${id}`, null);
        if (id === "overview" && name === "freelancer") await zoomShot(page, path.join(outDir, `zoom200-freelancer-overview.png`));
        if (id === "insights" || id === "snapshot") await zoomShot(page, path.join(outDir, `zoom200-${name}-${id}.png`));
      }
    }
    await zctx.close();
  }
}

// ── Keyboard and dialog ──
{
  const { ctx, page } = await newPage({ width: 1280 });
  await openSample(page);
  await page.keyboard.press("Tab");
  const first = await page.evaluate(() => document.activeElement?.textContent?.trim());
  results.keyboard.push({ check: "first Tab stop", value: first });
  failIf(first !== "Skip to main content", `first Tab stop is "${first}"`);
  await page.keyboard.press("Enter");
  const afterSkip = await page.evaluate(() => document.activeElement?.id);
  results.keyboard.push({ check: "skip link moves focus to page title", value: afterSkip });
  failIf(afterSkip !== "tt-page-title", "skip link did not move focus to the page title");
  const printBtn = page.getByRole("button", { name: "Print / Save PDF" });
  await printBtn.focus();
  await page.keyboard.press("Enter");
  await page.waitForSelector('[role="dialog"]');
  const inDialog = [];
  for (let i = 0; i < 6; i++) { await page.keyboard.press("Tab"); inDialog.push(await page.evaluate(() => !!document.activeElement?.closest('[role="dialog"]'))); }
  results.keyboard.push({ check: "Tab stays inside the dialog", value: inDialog.every(Boolean) });
  failIf(!inDialog.every(Boolean), "focus left the print dialog");
  await page.keyboard.press("Escape");
  const restored = await page.evaluate(() => document.activeElement?.textContent?.trim());
  results.keyboard.push({ check: "Escape closes and restores focus", value: restored });
  failIf(!(await page.$('[role="dialog"]')) === false || !/Print/.test(restored ?? ""), `after Escape focus is on "${restored}"`);
  // Focused control is not hidden under the sticky toolbar.
  await page.locator(".tt-nav").getByRole("button", { name: "Glossary" }).click();
  await page.locator("#tt-gl-search").focus();
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.keyboard.press("Shift+Tab"); await page.keyboard.press("Tab");
  const hidden = await page.evaluate(() => { const r = document.activeElement.getBoundingClientRect(); const t = document.querySelector(".tt-toolbar").getBoundingClientRect(); return r.top < t.bottom; });
  results.keyboard.push({ check: "focused field not under sticky toolbar", value: !hidden });
  failIf(hidden, "focused control is hidden under the sticky toolbar");
  await ctx.close();
}

// ── Print: PDFs and print-media screenshots ──
// Chromium's print-to-PDF (the engine behind Chrome's "Save as PDF" destination), with backgrounds on,
// for the rental sample in both themes and paper sizes, and the Tech Employee sample on Letter.
const PDF_RUNS = [
  { theme: "light", sample: "re-investor", formats: ["Letter", "A4"] },
  { theme: "dark", sample: "re-investor", formats: ["Letter", "A4"] },
  { theme: "light", sample: "equity-comp", formats: ["Letter"] },
  { theme: "light", sample: "freelancer", formats: ["Letter", "A4"], chartText: ["$85,120", "$67,047"] },
  { theme: "dark", sample: "working-family", formats: ["Letter"], chartText: ["$36,150"] },
];
const PDF_MUST_CONTAIN = ["Financial Story Report", "Figures by year", "Year by year, newest first", "Rates are rounded; changes use unrounded values.", "Limitations", "Sample assumptions"];
for (const run of PDF_RUNS) {
  const { ctx, page } = await newPage({ width: 1280, theme: run.theme });
  await openSample(page, run.sample);
  await page.emulateMedia({ media: "print" });
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  await page.screenshot({ path: path.join(outDir, `print-media-${run.sample}-${run.theme}.png`), fullPage: true });
  failIf(!/rgb\(255, 255, 255\)/.test(bg), `${run.theme} print background is ${bg}`);
  checkIncomeCharts(await incomeCharts(page, ".tt-report figure.tt-income-chart"), `print ${run.sample} ${run.theme}`, false);
  await page.locator(".tt-report .pr-chart").first().screenshot({ path: path.join(outDir, `print-chart-${run.sample}-${run.theme}.png`) });
  for (const format of run.formats) {
    const name = `report-${run.sample}-${run.theme}-${format}`;
    const file = path.join(outDir, `${name}.pdf`);
    const buf = await page.pdf({ path: file, format, printBackground: true });
    const pages = (buf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) ?? []).length;
    const entry = { sample: run.sample, theme: run.theme, format, pages, bodyBackground: bg, file: path.basename(file), producer: (buf.toString("latin1").match(/\/Producer\s*\(([^)]*)\)/) ?? [])[1] ?? null };
    results.print.push(entry);
    if (process.env.PDFJS_DIR) {
      const { ink, margins, text } = await renderPdfPages(file, path.join(outDir, `pdf-${name}`));
      const all = text.join("\n");
      const missing = PDF_MUST_CONTAIN.filter((t) => !all.replace(/\s+/g, " ").includes(t));
      Object.assign(entry, { renderedPages: ink.length, inkPerPage: ink, whiteMargins: margins, textCharsPerPage: text.map((t) => t.length), missingText: missing });
      failIf(margins.some((m) => !m), `${name}: page margins are not white (${margins.join(", ")})`);
      failIf(ink.some((x) => x < 0.002), `${name}: a PDF page is (nearly) empty: ${ink.join(", ")}`);
      failIf(text.some((t) => t.length < 200), `${name}: a page has little or no extractable text: ${text.map((t) => t.length).join(", ")}`);
      failIf(missing.length > 0, `${name}: text not found in the PDF: ${missing.join(" | ")}`);
      if (run.chartText) {
        const p1 = text[0].replace(/\s+/g, " ");
        const absent = run.chartText.filter((t) => !p1.includes(t));
        entry.chartLabelsOnPage1 = run.chartText;
        failIf(absent.length > 0, `${name}: chart end labels not found on PDF page 1: ${absent.join(" | ")}`);
      }
      if (run.sample === "re-investor") {
        const need = ["Losses: Positive sources $101,700 · losses −$15,000", "total income (line 9) $86,700"];
        const lost = need.filter((t) => !all.replace(/\s+/g, " ").includes(t));
        failIf(lost.length > 0, `${name}: loss summary not found in PDF text: ${lost.join(" | ")}`);
      }
    } else entry.note = "PDFJS_DIR not set: PDF pages were not rendered";
  }
  await page.emulateMedia({ media: "screen" });
  await ctx.close();
}

// Render every page of a PDF to PNG with pdf.js inside Chromium; returns the share of non-white pixels per page.
async function renderPdfPages(pdfFile, prefix) {
  const dir = process.env.PDFJS_DIR;
  const html = `<!doctype html><body style="margin:0;background:#888"><script type="module">
import * as pdfjs from "/pdf.mjs"; pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.mjs";
const doc = await pdfjs.getDocument("/doc.pdf").promise; const ink = []; const margins = []; const text = [];
for (let i = 1; i <= doc.numPages; i++) { const pg = await doc.getPage(i); const vp = pg.getViewport({ scale: 1.25 });
  const c = document.createElement("canvas"); c.id = "p" + i; c.width = vp.width; c.height = vp.height; c.style.display = "block"; c.style.marginBottom = "8px";
  document.body.appendChild(c); const ctx = c.getContext("2d"); await pg.render({ canvasContext: ctx, viewport: vp }).promise;
  const d = ctx.getImageData(0, 0, c.width, c.height).data; let n = 0; for (let k = 0; k < d.length; k += 4) if (d[k] < 245 || d[k + 1] < 245 || d[k + 2] < 245) n++;
  ink.push(Math.round(n / (c.width * c.height) * 10000) / 10000);
  const px = (x, y) => { const q = (y * c.width + x) * 4; return Math.min(d[q], d[q + 1], d[q + 2]); };
  margins.push(Math.min(px(4, 4), px(c.width - 5, 4), px(4, c.height - 5), px(c.width - 5, c.height - 5)) >= 245);
  const tc = await pg.getTextContent(); text.push(tc.items.map((it) => it.str).join(" ")); }
window.__margins = margins; window.__text = text; window.__ink = ink;</script></body>`;
  const p = await browser.newPage({ viewport: { width: 1100, height: 1400 } });
  await p.route("http://pdf.local/**", (r) => {
    const u = new URL(r.request().url()).pathname;
    if (u === "/view.html") return r.fulfill({ body: html, contentType: "text/html" });
    if (u === "/doc.pdf") return r.fulfill({ body: readFileSync(pdfFile), contentType: "application/pdf" });
    return r.fulfill({ body: readFileSync(path.join(dir, u)), contentType: "text/javascript" });
  });
  await p.goto("http://pdf.local/view.html");
  await p.waitForFunction(() => window.__ink, null, { timeout: 60000 });
  const ink = await p.evaluate(() => window.__ink);
  const margins = await p.evaluate(() => window.__margins);
  const text = await p.evaluate(() => window.__text);
  for (let i = 1; i <= ink.length; i++) await p.locator("#p" + i).screenshot({ path: `${prefix}-p${i}.png` });
  await p.close();
  return { ink, margins, text };
}

// ── Network: no request contains an entered figure ──
{
  const { ctx, page } = await newPage({ width: 1280 });
  await page.goto(base);
  await page.getByRole("button", { name: "Start with my figures" }).click();
  await page.locator(".tt-year-choices label", { hasText: "2025" }).click();
  await page.getByRole("button", { name: "Next: choose forms" }).click();
  await page.getByRole("button", { name: "Next: enter figures" }).click();
  const figs = { totalIncome: "87975", agi: "87975", taxableIncome: "72225", totalTax: "10987" };
  for (const [k, v] of Object.entries(figs)) { await page.locator(`input[data-field="${k}"]`).fill(v); await page.locator(`input[data-field="${k}"]`).blur(); }
  await page.getByRole("button", { name: "Analyze" }).click();
  await page.waitForSelector("#tt-page-title");
  await page.waitForTimeout(500);
  const storage = await page.evaluate(() => JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage }) + location.href);
  const needles = Object.values(figs).flatMap((v) => [v, Number(v).toLocaleString("en-US")]);
  const leaks = results.network.filter((r) => needles.some((n) => r.url.includes(n) || (r.post ?? "").includes(n)));
  failIf(leaks.length > 0, `a request carried an entered figure: ${leaks.map((l) => l.url).join(" ")}`);
  failIf(needles.some((n) => storage.includes(n)), "an entered figure is in storage or the URL");
  results.privacy = { leaks: leaks.length, storageOrUrlLeak: needles.some((n) => storage.includes(n)) };
  await ctx.close();
}

const hosts = [...new Set(results.network.map((r) => new URL(r.url).host))];
results.networkHosts = hosts;
results.network = results.network.filter((r) => !r.url.startsWith(base)).slice(0, 50);
results.finishedAt = new Date().toISOString();
writeFileSync(path.join(outDir, "results.json"), JSON.stringify(results, null, 2));
await browser.close();
console.log(`layout checks: ${results.layout.length}; contrast pages: ${results.contrast.length}; print files: ${results.print.length}`);
console.log(`hosts contacted: ${hosts.join(", ")}`);
console.log(`console errors: ${results.consoleErrors.length ? [...new Set(results.consoleErrors)].slice(0, 5).join(" | ") : "none"}`);
console.log(results.failures.length ? `FAILURES (${results.failures.length}):\n  ` + results.failures.slice(0, 40).join("\n  ") : "all browser checks passed");
process.exit(results.failures.length ? 1 : 0);
