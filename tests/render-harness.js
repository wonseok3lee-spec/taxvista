// tests/render-harness.js
// Renders the REAL app component (src/TaxVista_Step1.jsx) headlessly — jsdom + React + Vite's SSR
// module loader — and drives it the way a visitor would (pick a demo, or type figures into the
// wizard), returning the visible text of every tab and of the print report.
//
// Used by tests/render-demos.js (baseline capture) and tests/focused.js (assertions on rendered output).
// Charts: recharts renders axis ticks and legends here but not value labels; chart values are checked
// through the tables and sentences instead.
//
// boot({ date }) → app. `date` (optional) freezes "today" BEFORE the component module is evaluated,
// so date-dependent module constants (the wizard's year window) see that date.

import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const projectDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(path.join(projectDir, "package.json"));
const RealDate = Date;

const BLOCK = new Set(["DIV", "P", "TR", "TABLE", "H1", "H2", "H3", "H4", "BR", "LI", "UL", "SECTION", "OPTION", "SELECT", "BUTTON", "LABEL", "THEAD", "TBODY", "svg", "text", "g", "INPUT"]);

// Visible text of a DOM subtree: one line per block element, table cells separated by " | ".
export function textOf(root) {
  if (!root) return "";
  const out = [];
  let cur = "";
  const flush = () => { const t = cur.replace(/\s+/g, " ").trim(); if (t) out.push(t); cur = ""; };
  const walk = (n) => {
    if (n.nodeType === 3) { cur += n.nodeValue; return; }
    if (n.nodeType !== 1) return;
    const tag = n.tagName;
    if (tag === "STYLE" || tag === "SCRIPT" || tag === "defs" || tag === "clipPath") return;
    const block = BLOCK.has(tag);
    if (block) flush();
    if (tag === "INPUT") cur += `[input ${n.getAttribute("placeholder") ?? ""}=${n.value}]`;
    if (tag === "SELECT") cur += `[select=${n.value}] `;
    let prevEl = false;
    for (const c of n.childNodes) {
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

const FIELD_KEY_BY_LABEL = {
  "W-2 Wages": "wages", "Treaty Exempt Income": "treatyExempt", "Taxable Interest": "interest", "Ordinary Dividends": "dividends",
  "Capital Gain/Loss": "capitalGains", "Other Income": "otherIncome", "Total Income": "totalIncome", "Total ECI Income": "totalIncome",
  "Adjustments to Income": "adjustments", "Adjusted Gross Income": "agi", "Standard/Itemized Deductions": "deductions",
  "Itemized Deductions": "deductions", "Taxable Income": "taxableIncome", "NEC Tax": "necTax", "Total Tax": "totalTax",
};

export async function boot({ date = null } = {}) {
  // Freeze "today" if asked (only the no-argument constructor and Date.now are affected).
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
  const _set = window.Storage.prototype.setItem;
  window.Storage.prototype.setItem = function (k, v) { storageWrites.push(`${k}=${v}`); return _set.call(this, k, v); };

  class RO { constructor(cb) { this.cb = cb; } observe(el) { this.cb([{ target: el, contentRect: { width: 800, height: 300 } }], this); } unobserve() {} disconnect() {} }
  window.ResizeObserver = RO;
  window.HTMLElement.prototype.scrollIntoView = () => {};
  window.scrollTo = () => {};
  window.print = () => {};
  window.prompt = () => "Test User";
  window.HTMLElement.prototype.getBoundingClientRect = function () {
    if (this.id === "recharts_measurement_span") { const w = (this.textContent || "").length * 7; return { width: w, height: 14, top: 0, left: 0, right: w, bottom: 14, x: 0, y: 0 }; }
    return { width: 800, height: 300, top: 0, left: 0, right: 800, bottom: 300, x: 0, y: 0 };
  };
  for (const k of ["offsetWidth", "clientWidth"]) Object.defineProperty(window.HTMLElement.prototype, k, { configurable: true, get() { return 800; } });
  for (const k of ["offsetHeight", "clientHeight"]) Object.defineProperty(window.HTMLElement.prototype, k, { configurable: true, get() { return 300; } });
  for (const k of ["window", "document", "navigator", "HTMLElement", "Element", "Node", "SVGElement", "getComputedStyle", "requestAnimationFrame", "cancelAnimationFrame", "localStorage", "ResizeObserver", "MutationObserver", "Event", "MouseEvent", "CustomEvent"]) {
    try { Object.defineProperty(globalThis, k, { configurable: true, writable: true, value: window[k] }); } catch { /* read-only global on this Node version */ }
  }
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;

  // Silence the app's own console.log and collect warnings/errors for the caller.
  const consoleNoise = [];
  const orig = { error: console.error, warn: console.warn, log: console.log };
  console.error = (...a) => consoleNoise.push("error: " + String(a[0]).slice(0, 200));
  console.warn = (...a) => consoleNoise.push("warn: " + String(a[0]).slice(0, 200));
  console.log = (...a) => { if (String(a[0]).startsWith("[TaxToBook]")) return; orig.log(...a); };

  const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
  const server = await createServer({
    root: projectDir, configFile: path.join(projectDir, "vite.config.js"),
    cacheDir: path.join(projectDir, "node_modules", ".vite-render-tests"),
    server: { middlewareMode: true, hmr: false, ws: false }, appType: "custom", logLevel: "silent",
    optimizeDeps: { noDiscovery: true, include: [] },
  });
  const App = (await server.ssrLoadModule("/src/TaxVista_Step1.jsx")).default;
  const React = require("react");
  const { createRoot } = require("react-dom/client");
  const act = React.act;

  const q = (s) => window.document.querySelector(s);
  const qa = (s) => [...window.document.querySelectorAll(s)];
  const wait = (ms) => act(async () => { await new Promise(r => setTimeout(r, ms)); });
  const click = async (el) => { await act(async () => { el.dispatchEvent(new window.MouseEvent("click", { bubbles: true })); }); await wait(70); };
  const setSelect = async (sel, value) => {
    const setter = Object.getOwnPropertyDescriptor(window.HTMLSelectElement.prototype, "value").set;
    await act(async () => { setter.call(sel, String(value)); sel.dispatchEvent(new window.Event("change", { bubbles: true })); });
  };
  const typeInto = async (input, value) => {
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
    await act(async () => { setter.call(input, String(value)); input.dispatchEvent(new window.Event("input", { bubbles: true })); });
    await act(async () => { input.dispatchEvent(new window.FocusEvent("focusout", { bubbles: true })); });
  };

  let root = null;
  const mount = async () => {
    if (root) { await act(async () => { root.unmount(); }); window.history.replaceState(null, "", "/"); }
    root = createRoot(window.document.getElementById("root"));
    await act(async () => { root.render(React.createElement(App)); });
  };

  // Text of every dashboard tab + print report for whatever analysis is currently on screen.
  const captureDashboard = async () => {
    if (!q(".tv-dashboard")) throw new Error("dashboard is not on screen");
    const navBtn = (label) => qa(".tv-nav-btn").find(b => b.textContent.includes(label));
    const out = { vertical: {} };
    for (const tab of ["Overview", "Horizontal", "Vertical", "Insights", "Glossary", "Caveats"]) {
      await click(navBtn(tab));
      if (tab === "Vertical") {
        const years = [...q(".tv-vpicker").options].map(o => o.value);
        for (const y of years) { await setSelect(q(".tv-vpicker"), y); out.vertical[y] = textOf(q(".tv-dashboard")); }
        await setSelect(q(".tv-vpicker"), years[0]);
      } else out[tab.toLowerCase()] = textOf(q(".tv-dashboard"));
    }
    out.print = textOf(q(".tv-print-report"));
    return out;
  };

  // Wizard Step 3 as shown after "← Edit Data": per-year field values and the validator's warnings.
  const captureWizard = async () => {
    await act(async () => { window.history.back(); await new Promise(r => setTimeout(r, 60)); });
    const step1 = textOf(q(".tv-wiz"));
    for (let k = 0; k < 2; k++) { const nx = q(".tv-wiz-next"); if (nx && !q(".tv-wiz-year-tab")) await click(nx); }
    const years = {};
    const texts = [];
    for (const tabBtn of qa(".tv-wiz-year-tab")) {
      await click(tabBtn);
      const first = q(".tv-wiz-input");
      if (first) await act(async () => { first.dispatchEvent(new window.FocusEvent("focusout", { bubbles: true })); });
      const year = Number(tabBtn.textContent.trim().slice(0, 4));
      const fields = {};
      for (const row of qa(".tv-wiz-field")) {
        const label = row.querySelector(".tv-wiz-field-name")?.textContent.trim();
        const key = FIELD_KEY_BY_LABEL[label];
        if (key) fields[key] = row.querySelector("input").value;
      }
      years[year] = fields;
      texts.push(textOf(q(".tv-wiz")));
    }
    const warnings = qa(".tv-wiz-warn > div").map(d => d.textContent.trim());
    return { step1, years, warnings, text: texts.join("\n=====\n") };
  };

  const app = {
    window, netLog, storageWrites, consoleNoise,
    demoOptions: async () => { await mount(); return [...q("#tv-demo-select").options].map(o => ({ id: o.value, label: o.textContent })); },

    // Load a landing-page demo exactly as the "Preview →" button does.
    renderDemo: async (id) => {
      await mount();
      await setSelect(q("#tv-demo-select"), id);
      const landing = textOf(q(".tv-header")) + "---\n" + textOf(q(".tv-privacy"));
      await click(q(".tv-demo-case-btn"));
      const dash = await captureDashboard();
      const wizard = await captureWizard();
      return { landing, ...dash, wizard };
    },

    // Type a case into the wizard: entries = [{ year, form?: "1040" | "1040-NR", fields: { wages: "…", … } }]
    renderCustom: async (entries) => {
      await mount();
      for (const e of entries) {
        const btn = qa(".tv-wiz-year-btn").find(b => b.textContent.trim() === String(e.year));
        if (!btn) throw new Error(`year ${e.year} is not offered by the wizard (offered: ${qa(".tv-wiz-year-btn").map(b => b.textContent.trim()).join(", ")})`);
        await click(btn);
      }
      await click(q(".tv-wiz-next"));
      for (const e of entries) {
        if ((e.form ?? "1040") === "1040") continue;
        const row = qa(".tv-wiz-form-row").find(r => r.querySelector(".tv-wiz-form-year").textContent.trim() === String(e.year));
        await click([...row.querySelectorAll("button")].find(b => b.textContent.trim() === e.form));
      }
      await click(q(".tv-wiz-next"));
      for (const e of entries) {
        await click(qa(".tv-wiz-year-tab").find(b => b.textContent.trim().startsWith(String(e.year))));
        for (const row of qa(".tv-wiz-field")) {
          const key = FIELD_KEY_BY_LABEL[row.querySelector(".tv-wiz-field-name")?.textContent.trim()];
          if (key && e.fields[key] != null) await typeInto(row.querySelector("input"), e.fields[key]);
        }
      }
      const warnings = qa(".tv-wiz-warn > div").map(d => d.textContent.trim());
      const analyze = qa(".tv-wiz-next").find(b => b.textContent.includes("Analyze"));
      if (analyze.disabled) throw new Error("Analyze button is disabled — a required field is missing");
      await click(analyze);
      const dash = await captureDashboard();
      return { warnings, ...dash };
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
