// tests/render-harness.js
// Renders the REAL app (src/TaxVista_Step1.jsx, including the lazily loaded dashboard) headlessly with
// jsdom + React + Vite's SSR module loader, and drives it the way a visitor would: open a sample, or
// type figures into the entry flow. Returns the visible text of each page and of the print report.
//
// Used by tests/focused.js (assertions) and tests/render-demos.js (text snapshots for diffing).
// jsdom does not lay out the page: layout, contrast and print pagination are checked in a real
// browser by tests/browser-check.mjs. Run from PowerShell on Windows (see CLAUDE.md, Section 9).
//
// boot({ date }) → app. `date` (optional) freezes "today" before the app module is evaluated.

import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const projectDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(path.join(projectDir, "package.json"));
const RealDate = Date;

const BLOCK = new Set(["DIV", "P", "TR", "TABLE", "H1", "H2", "H3", "H4", "BR", "LI", "UL", "SECTION", "ARTICLE", "HEADER", "FOOTER", "OPTION", "SELECT", "BUTTON", "LABEL", "THEAD", "TBODY", "DT", "DD", "SUMMARY", "FIGURE", "LEGEND", "svg", "text", "g", "INPUT"]);

/** Visible text of a DOM subtree: one line per block, table cells separated by " | ". Hidden nodes are skipped. */
export function textOf(root, { includeHidden = false } = {}) {
  if (!root) return "";
  const out = [];
  let cur = "";
  const flush = () => { const t = cur.replace(/\s+/g, " ").trim(); if (t) out.push(t); cur = ""; };
  const walk = (n) => {
    if (n.nodeType === 3) { cur += n.nodeValue; return; }
    if (n.nodeType !== 1) return;
    const tag = n.tagName;
    if (tag === "STYLE" || tag === "SCRIPT" || tag === "defs" || tag === "clipPath") return;
    if (!includeHidden && n.hasAttribute?.("hidden")) return;
    // Closed <details>: only the summary is visible.
    const closedDetails = tag === "DETAILS" && !n.open && !includeHidden;
    const block = BLOCK.has(tag) || tag === "DETAILS";
    if (block) flush();
    if (tag === "INPUT" && n.type !== "checkbox" && n.type !== "radio") cur += `[input=${n.value}]`;
    if (tag === "INPUT" && (n.type === "checkbox" || n.type === "radio")) cur += n.checked ? "[x] " : "[ ] ";
    if (tag === "SELECT") cur += `[select=${n.value}] `;
    let prevEl = false;
    for (const c of n.childNodes) {
      if (closedDetails && !(c.nodeType === 1 && c.tagName === "SUMMARY")) continue;
      if (c.nodeType === 1 && prevEl) cur += " ";
      prevEl = c.nodeType === 1;
      walk(c);
      if (c.nodeType === 1 && (c.tagName === "TD" || c.tagName === "TH")) cur += " | ";
    }
    if (block) flush();
  };
  walk(root);
  return out.join("\n") + "\n";
}

// Primary navigation names (trends and snapshot also carry a secondary descriptor in the same button).
export const PAGE_LABELS = { overview: "Overview", trends: "Horizontal Analysis", snapshot: "Vertical Analysis", insights: "Insights", glossary: "Glossary", about: "About this report" };

export async function boot({ date = null } = {}) {
  if (date) {
    const fixed = new RealDate(date).getTime();
    globalThis.Date = class extends RealDate {
      constructor(...args) { if (args.length === 0) super(fixed); else super(...args); }
      static now() { return fixed; }
    };
  } else {
    globalThis.Date = RealDate;
  }

  const { JSDOM } = require("jsdom");
  const dom = new JSDOM(`<!doctype html><html lang="en" data-theme="light"><head></head><body><div id="root"></div></body></html>`, { url: "http://localhost/", pretendToBeVisual: true });
  const { window } = dom;

  // Record anything that would touch the network or browser storage.
  const netLog = [];
  const storageWrites = [];
  window.fetch = (...a) => { netLog.push("fetch " + a[0]); return Promise.reject(new Error("blocked")); };
  window.navigator.sendBeacon = (...a) => { netLog.push("sendBeacon " + a[0]); return true; };
  const XHR = window.XMLHttpRequest;
  window.XMLHttpRequest = class extends XHR { open(m, u, ...r) { netLog.push(`xhr ${m} ${u}`); return super.open(m, u, ...r); } };
  const _set = window.Storage.prototype.setItem;
  window.Storage.prototype.setItem = function (k, v) { storageWrites.push(`${k}=${v}`); return _set.call(this, k, v); };
  const historyUrls = [];
  const _push = window.history.pushState.bind(window.history);
  const _replace = window.history.replaceState.bind(window.history);
  window.history.pushState = (s, t, u) => { historyUrls.push(String(u ?? "")); return _push(s, t, u); };
  window.history.replaceState = (s, t, u) => { historyUrls.push(String(u ?? "")); return _replace(s, t, u); };

  class RO { constructor(cb) { this.cb = cb; } observe(el) { this.cb([{ target: el, contentRect: { width: 800, height: 300 } }], this); } unobserve() {} disconnect() {} }
  window.ResizeObserver = RO;
  window.HTMLElement.prototype.scrollIntoView = () => {};
  window.scrollTo = () => {};
  let printCalls = 0;
  window.print = () => { printCalls++; };
  window.matchMedia = window.matchMedia ?? ((q) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }));
  window.HTMLElement.prototype.getBoundingClientRect = function () {
    if (this.id === "recharts_measurement_span") { const w = (this.textContent || "").length * 7; return { width: w, height: 14, top: 0, left: 0, right: w, bottom: 14, x: 0, y: 0 }; }
    return { width: 800, height: 300, top: 0, left: 0, right: 800, bottom: 300, x: 0, y: 0 };
  };
  for (const k of ["offsetWidth", "clientWidth"]) Object.defineProperty(window.HTMLElement.prototype, k, { configurable: true, get() { return 800; } });
  for (const k of ["offsetHeight", "clientHeight"]) Object.defineProperty(window.HTMLElement.prototype, k, { configurable: true, get() { return 300; } });
  for (const k of ["window", "document", "navigator", "HTMLElement", "Element", "Node", "SVGElement", "getComputedStyle", "requestAnimationFrame", "cancelAnimationFrame", "localStorage", "ResizeObserver", "MutationObserver", "Event", "MouseEvent", "KeyboardEvent", "CustomEvent", "matchMedia"]) {
    try { Object.defineProperty(globalThis, k, { configurable: true, writable: true, value: window[k] }); } catch { /* read-only global on this Node version */ }
  }
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;

  const consoleNoise = [];
  const orig = { error: console.error, warn: console.warn, log: console.log };
  console.error = (...a) => consoleNoise.push("error: " + String(a[0]).slice(0, 300));
  console.warn = (...a) => consoleNoise.push("warn: " + String(a[0]).slice(0, 300));

  const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
  const server = await createServer({
    root: projectDir, configFile: path.join(projectDir, "vite.config.js"),
    cacheDir: path.join(projectDir, "node_modules", ".vite-render-tests"),
    server: { middlewareMode: true, hmr: false, ws: false }, appType: "custom", logLevel: "silent",
    optimizeDeps: { noDiscovery: true, include: [] },
  });
  const App = (await server.ssrLoadModule("/src/TaxVista_Step1.jsx")).default;
  // Load the lazy chunk once up front so the first report does not race the module loader.
  await server.ssrLoadModule("/src/components/Dashboard.jsx");
  const React = require("react");
  const { createRoot } = require("react-dom/client");
  const act = React.act;

  const doc = window.document;
  const q = (s) => doc.querySelector(s);
  const qa = (s) => [...doc.querySelectorAll(s)];
  const wait = (ms) => act(async () => { await new Promise((r) => setTimeout(r, ms)); });
  const click = async (el) => {
    if (!el) throw new Error("click: element not found");
    await act(async () => { el.dispatchEvent(new window.MouseEvent("click", { bubbles: true })); });
    await wait(20);
  };
  const label = (b) => (b.querySelector(".tt-long")?.textContent ?? b.textContent).replace(/\s+/g, " ").trim();
  const button = (name, root = doc) => [...root.querySelectorAll("button")].find((b) => label(b) === name)
    ?? [...root.querySelectorAll("button")].find((b) => b.getAttribute("aria-label") === name);
  const setSelect = async (sel, value) => {
    const setter = Object.getOwnPropertyDescriptor(window.HTMLSelectElement.prototype, "value").set;
    await act(async () => { setter.call(sel, String(value)); sel.dispatchEvent(new window.Event("change", { bubbles: true })); });
    await wait(10);
  };
  const typeInto = async (input, value) => {
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
    await act(async () => { setter.call(input, String(value)); input.dispatchEvent(new window.Event("input", { bubbles: true })); });
    await act(async () => { input.dispatchEvent(new window.FocusEvent("focusout", { bubbles: true })); });
  };
  const key = async (el, k) => {
    await act(async () => { el.dispatchEvent(new window.KeyboardEvent("keydown", { key: k, bubbles: true })); });
    await wait(10);
  };
  const waitFor = async (sel, ms = 8000) => {
    const t0 = RealDate.now();
    while (!q(sel)) {
      if (RealDate.now() - t0 > ms) throw new Error(`timed out waiting for ${sel}`);
      await wait(25);
    }
    return q(sel);
  };

  let root = null;
  const mount = async () => {
    if (root) { await act(async () => { root.unmount(); }); }
    window.history.replaceState(null, "", "/");
    root = createRoot(doc.getElementById("root"));
    await act(async () => { root.render(React.createElement(App)); });
  };

  const main = () => q("main#main");
  const pageText = () => textOf(main());
  const goPage = async (id) => { await click([...q(".tt-nav").querySelectorAll("button")].find((b) => (b.querySelector(".tt-nav-primary")?.textContent ?? b.textContent).trim() === PAGE_LABELS[id])); await waitFor("#tt-page-title"); };

  const capturePages = async () => {
    const out = { snapshot: {} };
    for (const id of Object.keys(PAGE_LABELS)) {
      await goPage(id);
      if (id === "snapshot") {
        const sel = q("#tt-snapshot-year");
        const years = [...sel.options].map((o) => o.value);
        for (const y of years) { await setSelect(q("#tt-snapshot-year"), y); out.snapshot[y] = pageText(); }
        await setSelect(q("#tt-snapshot-year"), years[0]);
      } else out[id] = pageText();
    }
    out.print = textOf(q(".tt-report"));
    out.toolbar = textOf(q(".tt-toolbar"));
    return out;
  };

  const app = {
    window, doc, q, qa, click, button, setSelect, typeInto, key, wait, waitFor, textOf, mount, pageText, goPage, capturePages,
    netLog, storageWrites, consoleNoise, historyUrls,
    get printCalls() { return printCalls; },

    sampleOptions: async () => {
      await mount();
      return [...q("#tt-sample-select").options].map((o) => ({ id: o.value, label: o.textContent }));
    },

    /** Open a sample exactly as the landing page does. */
    openSample: async (id) => {
      await mount();
      const landing = textOf(q("#root"), { includeHidden: false });
      await click(button("Try a sample"));
      await setSelect(q("#tt-sample-select"), id);
      const chooser = textOf(q("#tt-samples"));
      await click(button("Open sample"));
      await waitFor("#tt-page-title");
      return { landing, chooser };
    },

    /** Type a case into the entry flow. entries = [{ year, form?: "1040" | "1040-NR", fields: { key: "…" } }]. */
    enter: async (entries, { analyze = true } = {}) => {
      await mount();
      await click(button("Start with my figures"));
      const yearsOffered = qa(".tt-year-choices input").map((i) => Number(i.parentElement.textContent.trim()));
      for (const e of entries) {
        const box = qa(".tt-year-choices label").find((l) => l.textContent.trim() === String(e.year))?.querySelector("input");
        if (!box) throw new Error(`year ${e.year} is not offered (offered: ${yearsOffered.join(", ")})`);
        await click(box);
      }
      await click(button("Next: choose forms"));
      for (const e of entries) {
        if ((e.form ?? "1040") === "1040") continue;
        await click(q(`input[name="form-${e.year}"][value="${e.form}"]`));
      }
      await click(button("Next: enter figures"));
      for (const e of entries) {
        await click(qa(".tt-year-tab").find((b) => b.textContent.trim().startsWith(String(e.year))));
        for (const d of qa("details")) d.open = true;
        for (const [k, v] of Object.entries(e.fields)) {
          const input = q(`input[data-field="${k}"]`);
          if (!input) throw new Error(`${e.year} ${e.form ?? "1040"}: no input for ${k}`);
          await typeInto(input, v);
        }
      }
      const analyzeBtn = button("Analyze");
      const state = {
        yearsOffered,
        canAnalyze: !analyzeBtn.disabled,
        warnings: qa(".tt-warnings .tt-msg-item span").map((s) => s.textContent.trim()),
        fieldErrors: qa(".tt-error-text").map((s) => s.textContent.trim()),
        wizardText: textOf(q("main#main")),
      };
      if (analyze) {
        if (analyzeBtn.disabled) throw new Error("Analyze is disabled: " + textOf(q("#tt-analyze-note")));
        await click(analyzeBtn);
        await waitFor("#tt-page-title");
      }
      return state;
    },

    close: async () => {
      if (root) await act(async () => { root.unmount(); });
      await server.close();
      console.error = orig.error; console.warn = orig.warn; console.log = orig.log;
      globalThis.Date = RealDate;
    },
  };
  return app;
}
