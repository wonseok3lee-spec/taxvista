import { useState, useRef, useEffect } from "react";
import { calculateMetrics } from "./utils/calculateMetrics";
import {
  LineChart, Line, BarChart, Bar,
  AreaChart, Area,
  PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, LabelList,
  ResponsiveContainer,
} from "recharts";

const cssVar = (name) =>
  typeof window !== "undefined"
    ? getComputedStyle(document.documentElement).getPropertyValue(name).trim()
    : "";

const getPieColors = () => [
  cssVar("--chart-income"),
  cssVar("--chart-after-tax"),
  cssVar("--chart-pie-3"),
  cssVar("--chart-pie-4"),
  cssVar("--chart-pie-5"),
];

// ─── STYLES ──────────────────────────────────────────────────────────────────
const styles = `
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  :root {
    /* Theme-independent tokens */
    --accent2: var(--success);
    --black-rgb: 0, 0, 0;
    --white-rgb: 255, 255, 255;
    --mono: 'Space Mono', monospace;
    --sans: 'DM Sans', sans-serif;
  }

  [data-theme="dark"] {
    --bg: #0a0c0f;
    --panel: #111418;
    --border: #1e2328;
    --accent: #c8f135;
    --text: #e8eaed;
    --muted: #6b7280;
    --danger: #f87171;
    --success: #3bf0a0;
    --card-hover-border: #2e3440;
    --accent-hover: #d4f54a;
    --surface-tooltip: #0e1117;
    --surface-tip: #1c2128;
    --chart-after-tax: #45c986;
    --chart-income: #b8c43a;
    --chart-tax-ratio: #b85c5c;
    --chart-effective-rate: #c47a3a;
    --chart-pie-3: #5b9bd4;
    --chart-pie-4: #c96888;
    --chart-pie-5: #8878c8;
    --bg-rgb: 10, 12, 15;
    --text-rgb: 232, 234, 237;
    --accent-rgb: 200, 241, 53;
    --accent2-rgb: 59, 240, 160;
    --danger-rgb: 248, 113, 113;
  }

  [data-theme="light"] {
    --bg: #FFFFFF;
    --panel: #F5F5F5;
    --border: #E2E8F0;
    --accent: #2D7A3E;
    --text: #0F1419;
    --muted: #4A5568;
    --danger: #DC2626;
    --success: #059669;
    --card-hover-border: #CBD5E0;
    --accent-hover: #1F5C2C;
    --surface-tooltip: #FFFFFF;
    --surface-tip: #F9FAFB;
    --chart-after-tax: #16a34a;
    --chart-income: #65a30d;
    --chart-tax-ratio: #b91c1c;
    --chart-effective-rate: #d97706;
    --chart-pie-3: #2563eb;
    --chart-pie-4: #db2777;
    --chart-pie-5: #7c3aed;
    --bg-rgb: 255, 255, 255;
    --text-rgb: 15, 20, 25;
    --accent-rgb: 45, 122, 62;
    --accent2-rgb: 5, 150, 105;
    --danger-rgb: 220, 38, 38;
    --white-rgb: 15, 20, 25;
  }

  [data-theme="light"] .tv-logo { text-shadow: none; }

  * { user-select: none; -webkit-user-select: none; cursor: default; }
  input, button, select, textarea { cursor: pointer; }
  input, textarea { user-select: text; -webkit-user-select: text; cursor: text; }

  /* ── Content selection: allow copy/paste on analysis screens ── */
  .tv-dashboard, .tv-dashboard *,
  .tv-strategy-bar, .tv-strategy-bar *,
  .tv-print-report, .tv-print-report * {
    user-select: text;
    -webkit-user-select: text;
    -moz-user-select: text;
    cursor: text;
  }

  /* Re-apply none + default cursor on interactive controls inside dashboard */
  .tv-dashboard button,
  .tv-dashboard .tv-nav-btn,
  .tv-dashboard .tv-year-pill,
  .tv-dashboard .tv-export-btn,
  .tv-dashboard .tv-vpicker,
  .tv-dashboard .tv-vpicker *,
  .tv-strategy-bar button,
  .tv-strategy-bar .tv-strategy-badge {
    user-select: none;
    -webkit-user-select: none;
    cursor: pointer;
  }

  /* Charts should use default cursor (not text I-beam) on SVG/canvas areas */
  .tv-dashboard svg, .tv-dashboard canvas,
  .tv-dashboard .recharts-wrapper, .tv-dashboard .recharts-wrapper * {
    cursor: default;
  }

  html, body, #root {
    margin: 0 !important;
    padding: 0 !important;
    width: 100% !important;
    max-width: 100% !important;
    border: none !important;
    background: var(--bg) !important;
    min-height: 100vh;
    text-align: left !important;
    display: block !important;
  }

  body { color: var(--text); font-family: var(--sans); }

  .tv-root {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 24px 24px 16px;
    background:
      radial-gradient(ellipse 60% 40% at 20% 10%, rgba(var(--accent-rgb),0.05) 0%, transparent 70%),
      radial-gradient(ellipse 50% 50% at 80% 90%, rgba(var(--accent2-rgb),0.04) 0%, transparent 70%),
      var(--bg);
  }

  /* ── Header ── */
  .tv-header { text-align: center; margin-bottom: 56px; }
  .tv-logo {
    font-family: 'Georgia', serif;
    font-size: 34px;
    font-weight: 700;
    letter-spacing: 0.25em;
    color: var(--accent);
    text-transform: uppercase;
    text-shadow: 0 0 30px rgba(180, 255, 0, 0.6), 0 0 60px rgba(180, 255, 0, 0.2);
    margin-bottom: 24px;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 12px;
  }
  .tv-logo::before, .tv-logo::after {
    content: '';
    height: 1px;
    width: 60px;
    background: linear-gradient(to right, transparent, var(--accent));
    opacity: 0.8;
  }
  .tv-logo::after {
    background: linear-gradient(to left, transparent, var(--accent));
  }
  .tv-logo-mid {
    text-transform: lowercase;
    font-weight: 400;
    opacity: 0.85;
    letter-spacing: 0.05em;
    margin: 0 0.2em;
  }
  .tv-header h1 {
    font-family: var(--mono);
    font-size: clamp(38px, 6vw, 56px);
    font-weight: 700;
    letter-spacing: -0.02em;
    color: var(--text);
    line-height: 1.15;
    margin: 0;
  }
  .tv-header h1 span { color: var(--accent); }
  .tv-header h1 .tv-h1-line { display: block; color: var(--text); }
  .tv-header h1 .tv-h1-accent { display: block; color: var(--accent); }
  .tv-subtitle {
    margin-top: 14px;
    color: var(--muted);
    font-size: 22px;
    font-weight: 300;
    letter-spacing: 0.01em;
    line-height: 1.55;
  }

  /* ── Demo case picker ── */
  .tv-demo-case {
    margin-top: 18px;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: 10px;
  }
  .tv-demo-case label {
    font-family: var(--mono);
    font-size: 14px;
    font-weight: 700;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: var(--accent);
    text-shadow: 0 0 10px rgba(var(--accent-rgb), 0.3);
  }
  .tv-demo-case select {
    font-family: var(--mono);
    font-size: 14px;
    background: var(--bg);
    border: 1px solid var(--border);
    color: var(--accent);
    padding: 8px 12px;
    border-radius: 6px;
    cursor: pointer;
    outline: none;
  }
  .tv-demo-case select:focus { border-color: var(--accent); }
  .tv-demo-case-btn {
    font-family: var(--mono);
    font-size: 11px;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    font-weight: 700;
    padding: 9px 20px;
    border-radius: 7px;
    border: none;
    cursor: pointer;
    background: var(--accent);
    color: var(--bg);
    transition: background 0.15s;
  }
  .tv-demo-case-btn:hover { background: var(--accent-hover); }
  .tv-demo-case-summary {
    width: 100%;
    font-family: var(--mono);
    font-size: 12px;
    color: var(--muted);
    margin-top: 2px;
  }

  /* ── Tooltips ── */
  .tv-tip {
    display: inline;
    position: relative;
    cursor: default;
    border-bottom: 1px dotted rgba(var(--white-rgb),0.35);
    vertical-align: baseline;
  }
  .tv-tip-box {
    position: fixed;
    background: var(--surface-tip);
    color: rgba(var(--white-rgb),0.88);
    font-family: var(--sans);
    font-size: 11px;
    font-weight: 400;
    letter-spacing: 0;
    text-transform: none;
    line-height: 1.55;
    padding: 7px 11px;
    border-radius: 6px;
    max-width: 240px;
    white-space: normal;
    pointer-events: none;
    box-shadow: 0 4px 14px rgba(var(--black-rgb),0.5);
    border: 1px solid rgba(var(--white-rgb),0.08);
    z-index: 9999;
    will-change: transform;
    transform: translate(-50%, -100%) translateZ(0);
    opacity: 1;
  }

  /* ── Privacy notice ── */
  .tv-privacy {
    margin-top: 14px;
    font-family: var(--mono);
    font-size: 13px;
    color: rgba(var(--white-rgb),0.75);
    line-height: 1.65;
    letter-spacing: 0.01em;
    padding: 12px 14px;
    border-left: 2px solid rgba(var(--accent-rgb),0.5);
    background: rgba(var(--accent-rgb),0.03);
    border-radius: 0 6px 6px 0;
  }
  .tv-privacy-footer {
    border-top: 1px solid var(--border);
    padding: 10px 28px;
    font-family: var(--mono);
    font-size: 12px;
    color: rgba(var(--white-rgb),0.45);
    letter-spacing: 0.02em;
  }

  /* ── File list ── */
  .tv-file-list {
    margin-top: 16px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .tv-file-item {
    background: var(--panel);
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: 13px 16px;
    display: flex;
    align-items: center;
    gap: 12px;
    animation: tvSlideIn 0.2s ease;
    transition: border-color 0.2s;
  }
  .tv-file-item:hover { border-color: var(--card-hover-border); }
  @keyframes tvSlideIn {
    from { opacity: 0; transform: translateY(-8px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  .tv-file-icon {
    flex-shrink: 0;
    width: 36px; height: 36px;
    background: rgba(var(--accent-rgb),0.07);
    border-radius: 8px;
    display: flex; align-items: center; justify-content: center;
    font-size: 18px;
  }
  .tv-file-icon.img { background: rgba(var(--accent2-rgb),0.07); }
  .tv-file-info { flex: 1; min-width: 0; }
  .tv-file-name {
    font-family: var(--mono);
    font-size: 13px;
    color: var(--text);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .tv-file-meta {
    margin-top: 4px;
    font-size: 12px;
    color: rgba(var(--white-rgb),0.5);
    display: flex;
    gap: 8px;
    align-items: center;
    flex-wrap: wrap;
  }
  .tv-year-select {
    background: var(--panel);
    border: 1px solid var(--border);
    border-radius: 5px;
    color: var(--accent);
    font-family: var(--mono);
    font-size: 12px;
    padding: 3px 7px;
    cursor: pointer;
    outline: none;
    transition: border-color 0.15s;
  }
  .tv-year-select:focus { border-color: var(--accent); }
  /* ── Results ── */
  .tv-results {
    margin-top: 32px;
    width: 100%;
    max-width: 840px;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .tv-results-title {
    font-family: var(--mono);
    font-size: 10px;
    letter-spacing: 0.2em;
    text-transform: uppercase;
    color: var(--muted);
    margin-bottom: 4px;
  }
  .tv-result-card {
    background: var(--panel);
    border: 1px solid var(--border);
    border-radius: 12px;
    padding: 20px 22px;
    display: grid;
    grid-template-columns: 80px 1fr 1fr;
    align-items: center;
    gap: 16px;
    transition: border-color 0.2s;
  }
  .tv-result-card:hover { border-color: var(--card-hover-border); }
  .tv-result-year {
    font-family: var(--mono);
    font-size: 22px;
    font-weight: 700;
    color: var(--accent);
    line-height: 1;
  }
  .tv-tab-panel {
    width: 100%;
    max-width: 840px;
  }
  .tv-tab-placeholder {
    margin-top: 24px;
    padding: 40px;
    border: 1px dashed var(--border);
    border-radius: 12px;
    text-align: center;
    font-family: var(--mono);
    font-size: 11px;
    letter-spacing: 0.1em;
    color: var(--muted);
  }

  /* ── Insights ── */
  .tv-insights {
    margin-top: 24px;
    width: 100%;
    max-width: 840px;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .tv-insight-card {
    background: var(--panel);
    border: 1px solid var(--border);
    border-radius: 12px;
    padding: 20px 22px;
    display: grid;
    grid-template-columns: 80px 1fr 1fr 1fr;
    align-items: center;
    gap: 16px;
    transition: border-color 0.2s;
  }
  .tv-insight-card:hover { border-color: var(--card-hover-border); }
  .tv-insight-field { display: flex; flex-direction: column; gap: 4px; }
  .tv-insight-label {
    font-family: var(--mono);
    font-size: 10px;
    font-weight: 500;
    letter-spacing: 0.07em;
    text-transform: uppercase;
    color: rgba(var(--white-rgb),0.55);
  }
  .tv-insight-value {
    font-family: var(--mono);
    font-size: 15px;
    font-weight: 700;
    color: var(--accent2);
  }
  .tv-insight-value.null { color: var(--muted); font-weight: 400; }

  /* ── Analysis section under each insights card ── */
  .tv-analysis {
    margin-top: 10px;
    padding: 14px 16px;
    background: rgba(var(--white-rgb),0.02);
    border-top: 1px solid var(--border);
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .tv-analysis-title {
    font-family: var(--mono);
    font-size: 10px;
    font-weight: 600;
    letter-spacing: 0.07em;
    text-transform: uppercase;
    color: rgba(var(--white-rgb),0.6);
  }
  .tv-analysis-summary {
    font-size: 13px;
    color: rgba(var(--white-rgb),0.82);
    line-height: 1.7;
  }
  .tv-analysis-signals {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-top: 4px;
  }
  .tv-signal {
    font-family: var(--mono);
    font-size: 11px;
    padding: 3px 8px;
    border-radius: 4px;
    letter-spacing: 0.04em;
  }
  .tv-comp-note { font-family: var(--mono); font-size: 12px; color: var(--muted); text-align: center; margin-top: 8px; line-height: 1.5; }
  .tv-comp-line { font-family: var(--mono); font-size: 12px; color: rgba(var(--white-rgb),0.75); text-align: center; line-height: 1.6; }
  .tv-metric-note { font-family: var(--mono); font-size: 11px; color: var(--muted); letter-spacing: 0.01em; line-height: 1.45; }
  .tv-signal.info { color: var(--text); background: rgba(var(--white-rgb),0.05); border: 1px solid var(--border); }
  .tv-signal.high { color: var(--success); background: rgba(var(--accent2-rgb),0.08); }
  .tv-signal.mid  { color: var(--accent);  background: rgba(var(--accent-rgb),0.08); }
  .tv-signal.low  { color: var(--danger);  background: rgba(var(--danger-rgb),0.08); }

  /* ── Trend tab ── */
  .tv-trend-table {
    width: 100%;
    border-collapse: collapse;
    font-family: var(--mono);
    font-size: 12px;
  }
  .tv-trend-table th {
    text-align: left;
    font-size: 10px;
    font-weight: 600;
    letter-spacing: 0.07em;
    text-transform: uppercase;
    color: rgba(var(--white-rgb),0.6);
    padding: 10px 14px;
    border-bottom: 1px solid var(--border);
  }
  .tv-trend-table td {
    padding: 12px 14px;
    border-bottom: 1px solid var(--border);
    color: var(--text);
    vertical-align: middle;
  }
  .tv-trend-table tr:last-child td { border-bottom: none; }
  .tv-trend-bar-cell { width: 180px; }
  .tv-mix-bar {
    display: flex;
    height: 8px;
    border-radius: 99px;
    overflow: hidden;
    gap: 1px;
  }
  .tv-mix-seg { height: 100%; transition: width 0.3s; }
  .tv-mix-seg.wages       { background: var(--accent); }
  .tv-mix-seg.gains       { background: var(--accent2); }
  .tv-mix-seg.other       { background: #4a5568; }
  .tv-insight-box {
    margin-top: 16px;
    padding: 16px 18px;
    background: rgba(var(--accent-rgb),0.04);
    border: 1px solid rgba(var(--accent-rgb),0.12);
    border-radius: 10px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .tv-insight-line {
    font-size: 13px;
    color: rgba(var(--white-rgb),0.82);
    line-height: 1.7;
  }
  .tv-insight-line::before { content: "→ "; color: var(--accent); }

  /* ── Info cards ── */
  .tv-info-row {
    margin-top: 44px;
    width: 100%;
    max-width: 840px;
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 12px;
  }
  @media (max-width: 600px) {
    .tv-info-row { grid-template-columns: 1fr; }
  }
  .tv-info-card {
    background: var(--panel);
    border: 1px solid var(--border);
    border-radius: 11px;
    padding: 20px 16px;
    display: flex;
    flex-direction: column;
    gap: 7px;
    transition: border-color 0.2s;
  }
  .tv-info-card:hover { border-color: var(--card-hover-border); }
  .tv-info-label {
    font-family: var(--mono);
    font-size: 10px;
    font-weight: 500;
    letter-spacing: 0.07em;
    text-transform: uppercase;
    color: rgba(var(--white-rgb),0.55);
  }
  .tv-info-value {
    font-family: var(--mono);
    font-size: 22px;
    font-weight: 700;
    color: var(--accent);
    line-height: 1;
  }
  .tv-info-desc { font-size: 12px; color: rgba(var(--white-rgb),0.55); line-height: 1.6; }

  /* ── Dashboard shell ── */
  .tv-dashboard {
    display: flex;
    flex-direction: column;
    width: 100%;
    max-width: 1480px;
    margin-top: 0;
    border: 1px solid var(--border);
    border-radius: 14px;
    overflow: clip;
    background: var(--panel);
    position: relative;
  }
  /* ── Strategy bar ── */
  .tv-strategy-bar {
    border-bottom: 1px solid var(--border);
    padding: 12px 190px 12px 24px; /* right padding clears the fixed "Edit Data" button */
    height: 200px;
    overflow-y: auto;
    background: linear-gradient(90deg, rgba(var(--accent-rgb),0.05) 0%, transparent 60%);
    display: flex;
    align-items: center;
    gap: 18px;
    flex-wrap: wrap;
  }
  .tv-strategy-badge {
    font-family: var(--mono);
    font-size: 14px;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: var(--bg);
    background: var(--accent);
    padding: 6px 14px;
    border-radius: 5px;
    white-space: nowrap;
    font-weight: 700;
    flex-shrink: 0;
  }
  .tv-strategy-text {
    font-size: 17px;
    color: var(--text);
    line-height: 1.55;
  }
  .tv-strategy-text strong {
    color: var(--accent);
    font-family: var(--mono);
    font-weight: 700;
  }
  /* ── Dashboard body (sidebar + canvas) ── */
  .tv-dashboard-body {
    display: flex;
    align-items: flex-start;
  }
  .tv-sidebar {
    position: sticky;
    top: 16px;
    width: 220px;
    flex-shrink: 0;
    align-self: flex-start;
    max-height: calc(100vh - 32px);
    border-right: 1px solid var(--border);
    display: flex;
    flex-direction: column;
    padding: 18px 0;
    gap: 0;
    overflow-y: auto;
    scrollbar-width: none;
  }
  .tv-sidebar::-webkit-scrollbar { display: none; }
  .tv-sidebar-section {
    padding: 0 16px 14px;
    border-bottom: 1px solid var(--border);
    margin-bottom: 2px;
  }
  .tv-sidebar-label {
    font-family: var(--mono);
    font-size: 15px;
    font-weight: 700;
    letter-spacing: 0.07em;
    text-transform: uppercase;
    color: rgba(var(--white-rgb),0.82);
    margin-bottom: 4px;
  }
  .tv-sidebar-sub {
    font-family: var(--mono);
    font-size: 14px;
    font-weight: 400;
    color: rgba(var(--white-rgb),0.45);
    margin-bottom: 10px;
    letter-spacing: 0.02em;
  }
  .tv-year-pill {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 7px 10px;
    border-radius: 7px;
    cursor: pointer;
    transition: background 0.15s;
    user-select: none;
  }
  .tv-year-pill > * { pointer-events: none; }
  .tv-year-pill:hover { background: rgba(var(--white-rgb),0.04); }
  .tv-year-dot {
    width: 11px; height: 11px;
    border-radius: 50%;
    border: 1.5px solid var(--muted);
    flex-shrink: 0;
    transition: background 0.15s, border-color 0.15s;
  }
  .tv-year-pill.on .tv-year-dot { background: var(--accent); border-color: var(--accent); }
  .tv-year-pill-text {
    font-family: var(--mono);
    font-size: 17px;
    color: var(--text);
  }
  .tv-nav-section { padding: 8px 10px 0; }
  .tv-nav-btn {
    display: flex;
    align-items: center;
    width: 100%;
    padding: 10px 12px;
    border: none;
    background: none;
    color: rgba(var(--white-rgb),0.7);
    font-family: var(--mono);
    font-size: 15px;
    font-weight: 500;
    letter-spacing: 0.05em;
    text-transform: uppercase;
    cursor: pointer;
    border-radius: 7px;
    text-align: left;
    transition: color 0.15s, background 0.15s;
    gap: 10px;
  }
  .tv-nav-btn:hover { color: var(--text); background: rgba(var(--white-rgb),0.04); }
  .tv-nav-btn.active { color: var(--accent); background: rgba(var(--accent-rgb),0.08); }
  .tv-nav-icon { font-size: 14px; }
  .tv-canvas {
    flex: 1;
    padding: 16px 28px 6px;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 0;
  }
  .tv-canvas-title {
    font-family: var(--mono);
    font-size: 14px;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: rgba(var(--white-rgb),0.92);
    padding-bottom: 12px;
    margin-bottom: 18px;
    border-bottom: 1px solid var(--border);
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  /* ── Metric grid (Overview) ── */
  .tv-metric-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
    gap: 10px;
    margin-bottom: 20px;
  }
  .tv-metric-card {
    background: var(--bg);
    border: 1px solid var(--border);
    border-left: 4px solid var(--accent);
    border-radius: 10px;
    padding: 12px 14px 12px 10px;
    display: flex;
    flex-direction: column;
    gap: 3px;
  }
  .tv-metric-label {
    font-family: var(--mono);
    font-size: 14px;
    font-weight: 500;
    letter-spacing: 0.07em;
    text-transform: uppercase;
    color: rgba(var(--white-rgb),0.65);
  }
  .tv-metric-value {
    font-family: var(--mono);
    font-size: 26px;
    font-weight: 700;
    color: var(--accent);
    line-height: 1;
    margin-top: 2px;
  }
  .tv-metric-delta {
    font-family: var(--mono);
    font-size: 11px;
    margin-top: 4px;
  }
  .tv-metric-delta.up   { color: var(--success); }
  .tv-metric-delta.down { color: var(--danger); }
  .tv-metric-delta.flat { color: var(--muted); }
  /* ── Chart blocks ── */
  .tv-chart-block { margin-bottom: 18px; }
  .tv-chart-label {
    font-family: var(--mono);
    font-size: 17px;
    font-weight: 600;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: rgba(var(--white-rgb),0.82);
    margin-bottom: 10px;
    margin-top: 4px;
  }
  .tv-chart-box {
    background: var(--bg);
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: 10px 14px;
  }
  /* ── Ratio table ── */
  .tv-ratio-table { width: 100%; border-collapse: collapse; }
  .tv-ratio-table td {
    padding: 10px 12px;
    border-bottom: 1px solid var(--border);
    font-size: 12px;
  }
  .tv-ratio-table tr:last-child td { border-bottom: none; }
  .tv-ratio-table td:first-child {
    font-family: var(--mono);
    font-size: 10px;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: var(--muted);
  }
  .tv-ratio-table td:last-child {
    font-family: var(--mono);
    font-weight: 700;
    color: var(--accent2);
    text-align: right;
  }
  /* ── Composition bar ── */
  .tv-comp-bar {
    display: flex;
    height: 24px;
    border-radius: 6px;
    overflow: hidden;
    gap: 2px;
    margin-bottom: 10px;
  }
  .tv-comp-seg {
    display: flex;
    align-items: center;
    justify-content: center;
    font-family: var(--mono);
    font-size: 10px;
    font-weight: 700;
    color: var(--bg);
    overflow: hidden;
    white-space: nowrap;
    transition: width 0.3s;
  }
  /* ── Insights panel ── */
  .tv-insights-panel { display: flex; flex-direction: column; gap: 12px; }
  .tv-iblock {
    padding: 14px;
    background: var(--bg);
    border: 1px solid var(--border);
    border-radius: 10px;
    transition: border-color 0.18s, background 0.18s, box-shadow 0.18s;
  }
  .tv-iblock:hover {
    border-color: var(--accent);
    background: rgba(var(--accent-rgb),0.04);
    box-shadow: 0 0 12px rgba(var(--accent-rgb),0.08);
  }
  .tv-iblock-title {
    font-family: var(--mono);
    font-size: 17px;
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: rgba(var(--white-rgb),0.82);
    margin-bottom: 10px;
    padding-left: 12px;
    border-left: 4px solid var(--accent);
  }
  .tv-iblock p {
    font-size: 18px;
    color: var(--text);
    line-height: 1.7;
    margin: 0 0 8px;
    cursor: text;
  }
  .tv-iblock p > * { pointer-events: none; }
  .tv-iblock p:last-child { margin-bottom: 0; }
  .tv-iblock p.tv-insight-active {
    color: var(--accent);
    opacity: 1 !important;
  }
  .tv-iblock p.tv-insight-dim {
    opacity: 0.4;
  }
  .tv-signal-row { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 12px; }
  /* ── Analysis Insight Engine ── */
  .tv-insight-row {
    margin-top: 14px;
    padding: 14px 18px;
    background: rgba(var(--accent-rgb),0.03);
    border: 1px solid rgba(var(--accent-rgb),0.1);
    border-radius: 10px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .tv-insight-row-title {
    font-family: var(--mono);
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--accent);
    margin-bottom: 6px;
    padding-left: 10px;
    border-left: 2px solid var(--accent);
  }
  .tv-insight-sentence {
    display: flex;
    align-items: baseline;
    gap: 10px;
    font-size: 13px;
    color: var(--text);
    line-height: 1.7;
  }
  .tv-insight-bullet {
    color: var(--accent);
    font-family: var(--mono);
    font-size: 12px;
    flex-shrink: 0;
    margin-top: 1px;
  }
  .tv-insight-num {
    color: var(--accent);
    font-family: var(--mono);
    font-weight: 700;
  }

  /* ── Vertical two-column layout ── */
  .tv-v-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 14px;
    align-items: start;
  }
  @media (max-width: 700px) {
    .tv-v-grid { grid-template-columns: 1fr; }
    .tv-wiz-field { grid-template-columns: 70px 1fr; gap: 8px; }
    .tv-wiz-field .tv-wiz-input { grid-column: 1 / -1; width: 100%; }
    .tv-wiz-field-label { flex-direction: column; gap: 2px; align-items: flex-start; }
    .tv-wiz-field-hint { font-size: 13px; }
  }

  /* ── Year insight fade ── */
  @keyframes tvYearIn { from { opacity: 0; } to { opacity: 1; } }
  .tv-year-insight { animation: tvYearIn 0.18s ease; }

  /* ── Vertical year picker ── */
  .tv-vpicker {
    font-family: var(--mono);
    font-size: 14px;
    background: var(--bg);
    border: 1px solid var(--border);
    color: var(--accent);
    padding: 6px 12px;
    border-radius: 6px;
    cursor: pointer;
    outline: none;
  }

  /* ── Export button ── */
  .tv-export-btn {
    font-family: var(--mono);
    font-size: 10px;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    padding: 7px 14px;
    background: none;
    border: 1px solid rgba(var(--accent-rgb),0.3);
    color: var(--accent);
    border-radius: 6px;
    cursor: pointer;
    transition: background 0.15s, border-color 0.15s;
    white-space: nowrap;
    flex-shrink: 0;
  }
  .tv-export-btn:hover {
    background: rgba(var(--accent-rgb),0.06);
    border-color: var(--accent);
  }

  /* ── Edit Data button (analysis screens, top-right of dashboard) ── */
  /* position:fixed at a screen-relative offset — same containing block as the theme
     toggle (top:16/right:16/36px wide) — instead of position:absolute relative to
     .tv-dashboard. .tv-dashboard's rendered width (and therefore an absolute child's
     right edge) shifts slightly per tab depending on page height / scrollbar presence,
     which caused this button to drift into the toggle on some tabs (e.g. Glossary) even
     though it cleared it on others. Anchoring both to the viewport removes that variable
     entirely instead of re-tuning the right-offset number. */
  .tv-edit-data-btn {
    position: fixed;
    top: 16px;
    right: 64px;
    z-index: 5;
    font-family: var(--mono);
    font-size: 12px;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    font-weight: 600;
    padding: 9px 18px;
    background: var(--bg);
    border: 1px solid var(--accent);
    color: var(--accent);
    border-radius: 6px;
    cursor: pointer;
    white-space: nowrap;
    transition: background 0.15s, box-shadow 0.15s;
  }
  .tv-edit-data-btn:hover {
    background: rgba(var(--accent-rgb),0.1);
    box-shadow: 0 0 12px rgba(var(--accent-rgb),0.25);
  }

  /* ── Glossary ── */
  .tv-glossary-search {
    width: 100%; padding: 12px 16px; margin-bottom: 24px;
    font-family: var(--mono); font-size: 15px;
    background: var(--bg); border: 1px solid var(--border); color: var(--text);
    border-radius: 8px; outline: none;
    transition: border-color 0.15s;
  }
  .tv-glossary-search:focus { border-color: var(--accent); }
  .tv-glossary-section { margin-bottom: 32px; }
  .tv-glossary-cat-header {
    font-family: var(--mono); font-size: 13px; font-weight: 700;
    letter-spacing: 0.12em; text-transform: uppercase;
    color: var(--accent); margin-bottom: 12px;
    padding-bottom: 6px; border-bottom: 1px solid var(--border);
  }
  .tv-glossary-grid {
    display: grid; gap: 16px;
    grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  }
  .tv-glossary-card {
    border: 1px solid var(--border); border-radius: 10px;
    padding: 18px; background: var(--bg);
    display: flex; flex-direction: column; gap: 10px;
    transition: border-color 0.15s;
  }
  .tv-glossary-card:hover { border-color: var(--accent); }
  .tv-glossary-card-wide { grid-column: span 2; }
  .tv-glossary-term {
    font-family: var(--mono); font-size: 15px; font-weight: 700;
    color: var(--accent); letter-spacing: 0.02em;
  }
  .tv-glossary-def { font-size: 14px; color: var(--text); line-height: 1.6; }
  .tv-glossary-formula {
    font-family: var(--mono); font-size: 13px;
    color: var(--accent2); padding: 6px 10px;
    background: rgba(var(--accent-rgb),0.05); border-radius: 5px;
    overflow-x: auto;
  }
  .tv-glossary-meta { display: flex; gap: 12px; flex-wrap: wrap; }
  .tv-glossary-line {
    font-family: var(--mono); font-size: 11px;
    color: var(--muted); letter-spacing: 0.05em;
  }
  .tv-glossary-bands { display: flex; flex-direction: column; gap: 6px; margin-top: 4px; }
  .tv-glossary-band {
    display: grid; grid-template-columns: 1fr auto 2fr; gap: 12px;
    align-items: baseline;
    font-size: 13px; padding: 4px 0;
    border-bottom: 1px dashed rgba(var(--white-rgb),0.06);
  }
  .tv-glossary-band:last-child { border-bottom: none; }
  .tv-glossary-band-name { font-family: var(--mono); font-weight: 700; color: var(--text); }
  .tv-glossary-band-range { font-family: var(--mono); color: var(--muted); font-size: 12px; }
  .tv-glossary-band-desc { color: var(--text); opacity: 0.75; }
  .tv-glossary-example {
    font-family: var(--mono); font-size: 13px; font-weight: 700;
    color: var(--accent); padding-top: 8px;
    border-top: 1px dashed rgba(var(--accent-rgb),0.25);
  }

  /* ── Wizard ── */
  .tv-wiz { width: 100%; max-width: 840px; }
  .tv-wiz-progress {
    display: flex; gap: 14px; margin-bottom: 28px; justify-content: center;
  }
  .tv-wiz-dot {
    width: 14px; height: 14px; border-radius: 50%;
    background: var(--border); transition: background 0.2s, box-shadow 0.2s;
  }
  .tv-wiz-dot.active {
    background: var(--accent);
    box-shadow: 0 0 0 4px rgba(var(--accent-rgb),0.18);
  }
  .tv-wiz-dot.done   { background: var(--accent2); }
  .tv-wiz-step-title {
    font-family: var(--mono); font-size: 14px; font-weight: 700;
    letter-spacing: 0.1em; text-transform: uppercase;
    color: var(--accent); margin-bottom: 6px;
  }
  .tv-wiz-step-sub {
    font-size: 17px; color: var(--muted); margin-bottom: 20px; line-height: 1.6;
  }
  .tv-wiz-year-grid {
    display: flex; gap: 10px; flex-wrap: wrap; justify-content: center; margin-bottom: 20px;
  }
  .tv-wiz-year-btn {
    font-family: var(--mono); font-size: 17px; font-weight: 700;
    padding: 12px 22px; border-radius: 8px; cursor: pointer;
    border: 1.5px solid var(--border); background: var(--panel); color: var(--text);
    transition: all 0.15s; user-select: none;
  }
  .tv-wiz-year-btn:hover { border-color: var(--accent); background: rgba(var(--accent-rgb),0.04); }
  .tv-wiz-year-btn.on {
    border-color: var(--accent); background: rgba(var(--accent-rgb),0.1); color: var(--accent);
  }
  .tv-wiz-form-row {
    display: flex; align-items: center; gap: 14px;
    padding: 10px 0; border-bottom: 1px solid var(--border);
  }
  .tv-wiz-form-year {
    font-family: var(--mono); font-size: 15px; font-weight: 700; color: var(--accent);
    width: 60px; flex-shrink: 0;
  }
  .tv-wiz-form-pick {
    display: flex; gap: 8px;
  }
  .tv-wiz-form-pick button {
    font-family: var(--mono); font-size: 11px; padding: 6px 14px;
    border-radius: 5px; border: 1px solid var(--border); background: none;
    color: var(--muted); cursor: pointer; transition: all 0.15s;
  }
  .tv-wiz-form-pick button.on {
    border-color: var(--accent); color: var(--accent); background: rgba(var(--accent-rgb),0.06);
  }
  .tv-wiz-fields { display: flex; flex-direction: column; gap: 0; }
  .tv-wiz-field-group {
    font-family: var(--mono); font-size: 14px; font-weight: 700;
    letter-spacing: 0.1em; text-transform: uppercase; color: var(--accent);
    padding: 16px 0 8px; border-bottom: 1px solid rgba(var(--accent-rgb),0.1);
  }
  .tv-wiz-field {
    display: grid; grid-template-columns: 80px 1fr 170px;
    align-items: center; gap: 12px; padding: 10px 0;
    border-bottom: 1px solid var(--border);
  }
  .tv-wiz-line-badge {
    font-family: var(--mono); font-size: 14px; font-weight: 700;
    color: var(--accent); background: rgba(var(--accent-rgb),0.08);
    padding: 4px 9px; border-radius: 4px; text-align: center; white-space: nowrap;
  }
  .tv-wiz-field-label {
    display: flex; flex-direction: row; gap: 8px; align-items: baseline; flex-wrap: wrap;
  }
  .tv-wiz-field-name {
    font-family: var(--mono); font-size: 18px; color: var(--text);
  }
  .tv-wiz-field-hint {
    font-size: 15px; color: var(--muted); font-weight: 400;
  }
  .tv-wiz-field-req::after {
    content: " *"; color: var(--danger); font-size: 14px;
  }
  .tv-wiz-input {
    font-family: var(--mono); font-size: 18px; font-weight: 700;
    background: var(--bg); border: 1px solid var(--border); color: var(--text);
    padding: 12px 14px; border-radius: 6px; text-align: right;
    outline: none; transition: border-color 0.15s;
  }
  .tv-wiz-input:focus { border-color: var(--accent); }
  .tv-wiz-nav {
    display: flex; gap: 10px; margin-top: 24px; justify-content: center;
  }
  .tv-wiz-nav button {
    font-family: var(--mono); font-size: 11px; letter-spacing: 0.1em;
    text-transform: uppercase; padding: 11px 28px; border-radius: 7px;
    cursor: pointer; font-weight: 700; transition: all 0.15s; border: none;
  }
  .tv-wiz-back {
    background: none; border: 1px solid var(--border) !important;
    color: var(--muted);
  }
  .tv-wiz-back:hover { border-color: var(--text) !important; color: var(--text); }
  .tv-wiz-next {
    background: var(--accent); color: var(--bg);
  }
  .tv-wiz-next:hover { background: var(--accent-hover); }
  .tv-wiz-next:disabled { opacity: 0.3; cursor: not-allowed; }
  .tv-wiz-warn {
    font-family: var(--mono); font-size: 11px; color: var(--danger);
    background: rgba(var(--danger-rgb),0.06); border: 1px solid rgba(var(--danger-rgb),0.15);
    border-radius: 6px; padding: 8px 12px; margin-top: 12px;
  }
  .tv-wiz-year-tab-bar {
    display: flex; gap: 0; border-bottom: 1px solid var(--border); margin-bottom: 16px;
  }
  .tv-wiz-year-tab {
    font-family: var(--mono); font-size: 16px; font-weight: 700;
    padding: 12px 22px; border: none; background: none;
    color: var(--muted); cursor: pointer; border-bottom: 2px solid transparent;
    transition: all 0.15s;
  }
  .tv-wiz-year-tab.active { color: var(--accent); border-bottom-color: var(--accent); }

  /* ── Print modal ── */
  .tv-print-modal-overlay {
    position: fixed; inset: 0; background: rgba(var(--black-rgb),0.7);
    display: flex; align-items: center; justify-content: center;
    z-index: 10000;
  }
  .tv-print-modal {
    background: var(--panel); border: 1px solid var(--border);
    border-radius: 12px; padding: 28px 32px; max-width: 420px;
    text-align: center;
  }
  .tv-print-modal h3 {
    font-family: var(--mono); font-size: 13px; font-weight: 700;
    letter-spacing: 0.06em; color: var(--accent); margin-bottom: 14px;
  }
  .tv-print-modal p {
    font-size: 13px; color: var(--text); line-height: 1.7; margin-bottom: 20px;
  }
  .tv-print-modal-actions { display: flex; gap: 10px; justify-content: center; }

  /* Above 768px the button is anchored to the dashboard's top-right corner instead of the window, so it
     scrolls away with the page and never floats over text. It sits in the summary bar's right gutter
     (same place as before at the top of the page); on tabs without a summary bar the first row of the
     content area starts below it. */
  @media (min-width: 769px) {
    .tv-edit-data-btn { position: absolute; top: 15px; right: 39px; }
    .tv-canvas-top.tv-below-edit-btn { margin-top: 44px; }
  }

  /* ── Phone and small-tablet layout (up to 768px). Nothing above 768px is affected. ── */
  @media screen and (max-width: 768px) {
    /* The top strip holds the theme button; both buttons scroll away with the page instead of floating over it. */
    .tv-root { padding: 60px 12px 16px; }
    .tv-theme-toggle { position: absolute !important; }
    .tv-edit-data-btn { position: static; align-self: flex-end; margin: 10px 12px 0; }
    .tv-dashboard { max-width: 100%; min-width: 0; }

    .tv-strategy-bar { height: auto; overflow-y: visible; padding: 12px; gap: 10px; align-items: flex-start; }
    .tv-strategy-badge { font-size: 12px; padding: 5px 10px; }
    .tv-strategy-text { font-size: 15px; overflow-wrap: anywhere; }

    /* Sidebar becomes a top bar: a horizontally scrollable row of tabs, then the year controls. */
    .tv-dashboard-body { flex-direction: column; align-items: stretch; }
    .tv-sidebar {
      position: static; width: auto; min-width: 0; align-self: stretch; max-height: none; overflow: visible;
      border-right: none; border-bottom: 1px solid var(--border); padding: 0;
    }
    .tv-nav-section {
      order: -1; display: flex; gap: 4px; padding: 8px 10px;
      overflow-x: auto; border-bottom: 1px solid var(--border);
      -webkit-overflow-scrolling: touch;
    }
    .tv-nav-btn { width: auto; flex: 0 0 auto; white-space: nowrap; padding: 8px 10px; font-size: 13px; gap: 6px; }
    .tv-sidebar-section {
      display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px;
      padding: 8px 12px; margin-bottom: 0;
    }
    .tv-sidebar-section:last-of-type { border-bottom: none; }
    .tv-sidebar-label { font-size: 13px; margin-bottom: 0; }
    .tv-sidebar-sub { font-size: 12px; margin-bottom: 0; flex: 1 1 100%; }
    .tv-year-pill { padding: 6px 8px; gap: 6px; }
    .tv-year-pill-text { font-size: 15px; }
    .tv-sidebar .tv-vpicker { width: auto !important; margin-top: 0 !important; flex: 1 1 auto; }

    .tv-canvas { padding: 12px 12px 6px; }
    .tv-canvas-title { flex-wrap: wrap; gap: 4px 10px; }
    .tv-metric-grid { grid-template-columns: 1fr; }
    .tv-v-grid { grid-template-columns: 1fr; }
    .tv-v-grid > * { min-width: 0; }
    .tv-glossary-grid { grid-template-columns: 1fr; }
    .tv-glossary-card-wide { grid-column: auto; }
    .tv-chart-label { font-size: 14px; overflow-wrap: anywhere; }
    .tv-chart-box { padding-left: 8px; padding-right: 8px; min-width: 0; }
    .tv-src-cols { flex-wrap: wrap; justify-content: center !important; gap: 18px 14px !important; overflow-x: visible !important; }
    .tv-chart-tips { flex-direction: column; align-items: center; gap: 4px !important; font-size: 12px !important; }
    .tv-ratio-table td { padding: 9px 8px; overflow-wrap: anywhere; }
    .tv-iblock p { font-size: 16px; overflow-wrap: anywhere; }
    .tv-iblock-title { font-size: 15px; }
    .tv-signal-row .tv-signal { white-space: normal; }
    .tv-privacy-footer { padding: 10px 12px; }

    /* Landing page and wizard: nothing wider than the screen. */
    .tv-header { max-width: 100%; margin-bottom: 32px; }
    .tv-header h1 { font-size: clamp(22px, 7vw, 38px); }
    .tv-subtitle { font-size: 17px; }
    .tv-wiz { min-width: 0; }
    .tv-wiz-input { box-sizing: border-box; min-width: 0; max-width: 100%; }
    .tv-wiz-year-tab-bar { overflow-x: auto; }
    .tv-wiz-year-tab { flex: 0 0 auto; padding: 10px 12px; }
  }
  @media screen and (max-width: 700px) {
    .tv-wiz-field { grid-template-columns: 70px minmax(0, 1fr); }
  }

  /* ── Print report (hidden on screen, shown exclusively in @media print) ── */
  .tv-print-report { display: none; }

  @media print {
    @page { margin: 18mm 16mm; size: A4 portrait; }

    .tv-root > *:not(.tv-print-report) { display: none !important; }
    .tv-print-modal-overlay { display: none !important; }
    .tv-theme-toggle { display: none !important; }
    body { background: white !important; margin: 0 !important; padding: 0 !important; }

    .tv-print-report {
      display: block !important;
      background: white;
      color: #111;
      font-size: 10.5pt;
      line-height: 1.65;
      max-width: 100%;
    }

    .tv-pr-header {
      text-align: center;
      padding-bottom: 18pt;
      border-bottom: 1.5pt solid #111;
      margin-bottom: 22pt;
    }
    .tv-pr-logo {
      font-size: 10pt; font-weight: 700; letter-spacing: 0.18em;
      text-transform: uppercase; color: #555;
    }
    .tv-pr-logo-mid {
      text-transform: lowercase;
      font-weight: 400;
      opacity: 0.85;
      letter-spacing: 0.04em;
      margin: 0 0.15em;
    }
    .tv-pr-title {
      font-size: 21pt; font-weight: 700; font-family: Georgia, serif;
      color: #111; margin: 6pt 0 4pt;
    }
    .tv-pr-subtitle { font-size: 9pt; color: #666; letter-spacing: 0.02em; }

    .tv-pr-section {
      margin-bottom: 22pt;
      break-inside: avoid; page-break-inside: avoid;
    }
    .tv-pr-section-title {
      font-size: 8pt; font-weight: 700; letter-spacing: 0.18em;
      text-transform: uppercase; color: #555;
      border-bottom: 1pt solid #ccc; padding-bottom: 4pt;
      margin-bottom: 10pt; font-family: 'Courier New', monospace;
    }

    /* KPI grid — 2x2 on page 1 */
    .tv-pr-kpi-grid {
      display: grid; grid-template-columns: 1fr 1fr; gap: 12pt;
      margin-bottom: 16pt;
    }
    .tv-pr-kpi-box {
      border: 1pt solid #ccc; border-radius: 4pt;
      padding: 10pt 14pt;
    }
    .tv-pr-kpi-label {
      font-size: 7.5pt; letter-spacing: 0.12em; text-transform: uppercase;
      color: #777; margin-bottom: 3pt; font-family: 'Courier New', monospace;
    }
    .tv-pr-kpi-value {
      font-size: 20pt; font-weight: 700; font-family: 'Courier New', monospace;
      color: #111; line-height: 1;
    }

    /* Phase badge */
    .tv-pr-phase-badge {
      display: inline-block; font-family: 'Courier New', monospace;
      font-size: 11pt; font-weight: 700; letter-spacing: 0.1em;
      text-transform: uppercase; color: #111;
      border: 1.5pt solid #111; border-radius: 4pt;
      padding: 5pt 14pt; margin: 12pt 0 8pt;
    }

    /* Position hero */
    .tv-pr-position {
      margin-bottom: 20pt; break-inside: avoid; page-break-inside: avoid;
    }
    .tv-pr-position-headline {
      font-size: 18pt; font-weight: 700; font-family: 'Courier New', monospace;
      letter-spacing: 0.06em; text-transform: uppercase; color: #111;
      margin-bottom: 10pt;
    }
    .tv-pr-position-explain {
      font-size: 10.5pt; color: #333; line-height: 1.6; margin-bottom: 3pt;
    }
    .tv-pr-position-impact {
      font-size: 10pt; color: #7a1a1a; font-weight: 600; margin-bottom: 6pt;
    }
    .tv-pr-position-action {
      font-size: 10pt; color: #1a5c35; font-weight: 600;
    }
    .tv-pr-tag-row { display: flex; gap: 6pt; flex-wrap: wrap; margin-top: 10pt; }
    .tv-pr-tag {
      font-size: 7.5pt; font-weight: 700; font-family: 'Courier New', monospace;
      letter-spacing: 0.08em; text-transform: uppercase;
      padding: 3pt 8pt; border: 1.2pt solid #111; border-radius: 3pt; color: #111;
    }
    .tv-pr-tag.pos  { color: #1a5c35; border-color: #1a5c35; }
    .tv-pr-tag.neg  { color: #7a1a1a; border-color: #7a1a1a; }
    .tv-pr-tag.warn { color: #5a3e00; border-color: #5a3e00; }

    /* Priority actions — large numbers */
    .tv-pr-action-num {
      font-size: 16pt; font-weight: 700; color: #111;
      font-family: 'Courier New', monospace; margin-right: 6pt;
      float: left; line-height: 1.4;
    }

    /* Prose summary */
    .tv-pr-prose {
      font-size: 10.5pt; color: #333; line-height: 1.7;
      margin-bottom: 14pt;
    }

    /* Page break */
    .tv-pr-page-break { display: none; }

    /* Table with alternate row shading */
    .tv-pr-table {
      width: 100%; border-collapse: collapse;
      font-family: 'Courier New', monospace; font-size: 9.5pt;
    }
    .tv-pr-table th {
      text-align: left; font-size: 7.5pt; letter-spacing: 0.1em;
      text-transform: uppercase; color: #444; font-weight: 700;
      padding: 5pt 8pt; border-bottom: 1pt solid #bbb;
    }
    .tv-pr-table td {
      padding: 6pt 8pt; border-bottom: 1pt solid #ebebeb; color: #222;
    }
    .tv-pr-table tr:nth-child(even) td { background: #f9f9f9; }
    .tv-pr-table td:first-child { font-weight: 700; }
    .tv-pr-table td.pr-pos { color: #1a5c35; font-weight: 700; }
    .tv-pr-table td.pr-neg { color: #7a1a1a; font-weight: 700; }

    .tv-pr-trend-row { display: flex; gap: 20pt; flex-wrap: wrap; margin-top: 12pt; }
    .tv-pr-trend-kpi { min-width: 80pt; }
    .tv-pr-trend-label {
      font-size: 7.5pt; letter-spacing: 0.1em; text-transform: uppercase;
      color: #666; font-family: 'Courier New', monospace;
    }
    .tv-pr-trend-value {
      font-size: 14pt; font-weight: 700; font-family: 'Courier New', monospace; color: #111;
    }

    /* Labeled trend bullet */
    .tv-pr-trend-bullet {
      font-size: 10pt; color: #222; line-height: 1.7; margin-bottom: 6pt;
    }
    .tv-pr-trend-bullet-label {
      font-weight: 700; font-family: 'Courier New', monospace;
      font-size: 8pt; letter-spacing: 0.08em; text-transform: uppercase;
      color: #555; margin-right: 4pt;
    }

    /* Year deep-dive (vertical) */
    .tv-pr-year-block {
      padding: 14pt 0; border-bottom: 1pt solid #ddd;
      break-inside: avoid; page-break-inside: avoid;
    }
    .tv-pr-year-block:last-child { border-bottom: none; }
    .tv-pr-year-header {
      font-size: 18pt; font-weight: 700; color: #111;
      font-family: 'Courier New', monospace; margin-bottom: 10pt;
    }
    .tv-pr-year-cols {
      display: grid; grid-template-columns: 1fr 1fr; gap: 16pt;
      margin-bottom: 10pt;
    }
    .tv-pr-year-col-title {
      font-size: 7.5pt; font-weight: 700; letter-spacing: 0.1em;
      text-transform: uppercase; color: #555; margin-bottom: 6pt;
      font-family: 'Courier New', monospace;
    }
    .tv-pr-year-row {
      display: flex; justify-content: space-between; padding: 3pt 0;
      font-size: 9.5pt; font-family: 'Courier New', monospace;
    }
    .tv-pr-year-row-label { color: #555; }
    .tv-pr-year-row-val { font-weight: 700; color: #111; }

    /* Callout insight between sections */
    .tv-pr-callout {
      font-size: 10pt; color: #333; font-style: italic;
      border-left: 2pt solid #ccc; padding-left: 8pt;
      margin: 8pt 0; line-height: 1.6;
    }

    .tv-pr-insight-text { font-size: 10pt; color: #222; line-height: 1.65; }

    .tv-pr-signal {
      display: inline-block; font-size: 7.5pt; padding: 2pt 6pt;
      border: 1pt solid; border-radius: 3pt; margin-right: 5pt;
      margin-top: 5pt; font-family: 'Courier New', monospace;
      letter-spacing: 0.04em;
    }
    .tv-pr-signal.info { color: #222; border-color: #999; }
    .tv-pr-signal.high { color: #1a5c35; border-color: #1a5c35; }
    .tv-pr-signal.mid  { color: #5a3e00; border-color: #5a3e00; }
    .tv-pr-signal.low  { color: #7a1a1a; border-color: #7a1a1a; }

    .tv-pr-bullet {
      font-size: 10pt; color: #222; line-height: 1.7;
      padding-left: 14pt; text-indent: -14pt;
    }
    .tv-pr-bullet::before { content: "→ "; color: #555; }

    .tv-pr-footer {
      margin-top: 30pt; padding-top: 9pt; border-top: 1pt solid #ccc;
      font-size: 7.5pt; color: #aaa; text-align: center; letter-spacing: 0.04em;
    }
  }
`;


// ─── YEAR RANGE LOGIC ─────────────────────────────────────────────────────────
const _today = new Date();
const _curYear = _today.getFullYear();
const _march1 = new Date(_curYear, 2, 1);
const MOST_RECENT_TAX_YEAR = _today >= _march1 ? _curYear - 1 : _curYear - 2;
const YEAR_OPTIONS = Array.from({ length: 5 }, (_, i) => MOST_RECENT_TAX_YEAR - i);

// ─── WIZARD FIELD DEFINITIONS ────────────────────────────────────────────────
// Fields in IRS line-number order. Only lines that feed calculateMetrics().

// 1040 core fields (line-number order)
const FIELDS_1040 = [
  { key: "wages",        label: "W-2 Wages",                    hint: "Wages, salaries, tips",                lineCode: (y) => y === 2021 ? "1" : "1a" },
  { key: "interest",     label: "Taxable Interest",             hint: "From savings, CDs, bonds",             lineCode: () => "2b"  },
  { key: "dividends",    label: "Ordinary Dividends",           hint: "From stocks, mutual funds",            lineCode: () => "3b"  },
  { key: "capitalGains", label: "Capital Gain/Loss",            hint: "From selling assets",                  lineCode: (y) => y >= 2025 ? "7a" : "7" },
  { key: "otherIncome",  label: "Other Income",                 hint: "Schedule 1, business, etc.",           lineCode: () => "8"   },
  { key: "totalIncome",  label: "Total Income",                 hint: "All income before adjustments",        lineCode: () => "9",    required: true },
  { key: "adjustments",  label: "Adjustments to Income",        hint: "IRA, student loan, etc.",              lineCode: () => "10" },
  { key: "agi",          label: "Adjusted Gross Income",        hint: "Total income minus adjustments",        lineCode: (y) => y >= 2025 ? "11a" : "11", required: true },
  { key: "deductions",   label: "Standard/Itemized Deductions", hint: "Standard or itemized amount",         lineCode: (y) => y === 2025 ? "12e" : y === 2021 ? "12a" : "12" },
  { key: "taxableIncome",label: "Taxable Income",               hint: "Income subject to tax",                lineCode: () => "15",   required: true },
  { key: "totalTax",     label: "Total Tax",                    hint: "Your total federal tax",               lineCode: () => "24",   required: true },
];

// 1040-NR core fields (line-number order, includes NR-specific lines inline)
const FIELDS_1040NR = [
  { key: "wages",        label: "W-2 Wages",                    hint: "Wages, salaries, tips",                lineCode: () => "1a" },
  { key: "treatyExempt", label: "Treaty Exempt Income",         hint: "Tax treaty scholarship/wage exemption",lineCode: (y) => y === 2021 ? "1c" : "1k", glossaryTip: "How tax treaty exemptions apply — wages or scholarship income exempted under bilateral agreements with your home country" },
  { key: "interest",     label: "Taxable Interest",             hint: "From savings, CDs, bonds",             lineCode: () => "2b"  },
  { key: "dividends",    label: "Ordinary Dividends",           hint: "From stocks, mutual funds",            lineCode: () => "3b"  },
  { key: "capitalGains", label: "Capital Gain/Loss",            hint: "From selling assets",                  lineCode: (y) => y >= 2025 ? "7a" : "7" },
  { key: "otherIncome",  label: "Other Income",                 hint: "Schedule 1, business, etc.",           lineCode: () => "8"   },
  { key: "totalIncome",  label: "Total ECI Income",             hint: "Effectively connected income",         lineCode: () => "9",    required: true, glossaryTip: "How effectively connected income (ECI) is taxed — income tied to U.S. trade or business at graduated rates, vs NEC at flat 30%" },
  { key: "adjustments",  label: "Adjustments to Income",        hint: "IRA, student loan, etc.",              lineCode: (y) => y <= 2022 ? "10d" : "10" },
  { key: "agi",          label: "Adjusted Gross Income",        hint: "Total income minus adjustments",        lineCode: (y) => y >= 2025 ? "11a" : "11", required: true },
  { key: "deductions",   label: "Itemized Deductions",          hint: "From Schedule A (1040-NR)",            lineCode: (y) => y === 2021 ? "12a" : "12" },
  { key: "taxableIncome",label: "Taxable Income",               hint: "Income subject to tax",                lineCode: () => "15",   required: true },
  { key: "necTax",       label: "NEC Tax",                      hint: "Tax on non-effectively connected income", lineCode: () => "23a", glossaryTip: "How non-effectively-connected income is taxed — flat 30% rate (or treaty rate) on U.S.-source passive income" },
  { key: "totalTax",     label: "Total Tax",                    hint: "Your total federal tax",               lineCode: () => "24",   required: true },
];

// Helper: get the right field list for a form type
function getFieldsForForm(formType) {
  return formType === "1040-NR" ? FIELDS_1040NR : FIELDS_1040;
}

function emptyYearData() {
  const d = {};
  FIELDS_1040.forEach(f => { d[f.key] = ""; });
  FIELDS_1040NR.forEach(f => { if (!(f.key in d)) d[f.key] = ""; });
  return d;
}

function parseNum(v) {
  if (v == null || v === "") return null;
  const n = parseFloat(String(v).replace(/[$,\s]/g, ""));
  return isNaN(n) ? null : n;
}

function fmtInput(v) {
  const n = parseNum(v);
  if (n == null) return v;
  return n.toLocaleString("en-US");
}

// ─── SHARED TEXT HELPERS ─────────────────────────────────────────────────────
// Dollars with sign; "—" when the figure was not entered.
const fmtDollars = (v) => v == null ? "—" : (v < 0 ? "-$" : "$") + Math.round(Math.abs(v)).toLocaleString();
// Percentage change — only from a positive base (a zero or negative base has no meaningful % change).
const pctChange = (from, to) => from > 0 && to != null ? (to - from) / from : null;
// "up 27%", "down 3.4%", "unchanged" for a pctChange() result.
const changeText = (c) => {
  if (c == null) return "change n/a";
  if (c === 0) return "unchanged";
  const p = Math.abs(c * 100);
  return `${c > 0 ? "up" : "down"} ${p >= 10 ? p.toFixed(0) : p.toFixed(1)}%`;
};
// Share of a whole, from a 0–1 fraction. Never prints "100%" for a share that is not exactly 100%
// (99.96% prints as 99.9%, not 100.0%).
const sharePct = (frac, digits = 1) => {
  if (frac == null) return "n/a";
  let s = (frac * 100).toFixed(digits);
  if (frac < 1 - 1e-9 && Number(s) >= 100) {
    if (digits === 0) return sharePct(frac, 1); // 99.6% shows as "99.6%", not "100%"
    s = (100 - Math.pow(10, -digits)).toFixed(digits);
  }
  return s + "%";
};

// Lines shown next to every income-composition chart or table (same wording everywhere):
//   • each negative component with its dollar amount, and
//   • how the entered total income relates to the components entered — a reconciliation when they add up,
//     the plain difference when they do not. Nothing is adjusted to make them agree.
const compositionLines = (c, where = "chart") => {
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

// ─── DISCLOSURES ─────────────────────────────────────────────────────────────
// One wording for each statement; shown once near the relevant output and in full on the Caveats tab / print.
const NOTE_AFTER_TAX = "Total income minus total tax (Line 24). Not take-home pay.";
const DISCLOSURES = {
  tool:     "TaxToBook is an educational and analytical tool. It does not prepare a tax return or verify tax liability.",
  accuracy: "Results depend on the accuracy of the figures you enter.",
  afterTax: "Income after total tax is total income minus Line 24. It is not take-home pay and does not account for payroll, state or local taxes, benefits, other pay deductions or household expenses.",
  line24:   "Line 24 can include taxes other than income tax, such as self-employment tax.",
  netWorth: "A tax return does not establish net worth or overall financial health.",
  privacy1: "Tax calculations run in your browser. The app does not send the tax figures you enter to a server.",
  privacy2: "The site uses Vercel's page-view analytics and loads fonts from Google Fonts.",
  copy:     "Saving or printing a report creates a copy that you control.",
  footer:   "Tax calculations run in your browser.",
};
// Caveats tab and print report share these two lists.
const CAVEAT_ITEMS = [
  { title: "Investments you didn't sell", text: "If your investments went up or down but you didn't sell them, it won't show here. Your real financial situation could be better — or worse — than this report suggests." },
  { title: "Changes in your overall wealth", text: "Things like your home increasing in value or your business growing are not included. Your net worth may have changed without showing up on your tax return." },
  { title: "Income you haven't received yet", text: "Future bonuses, stock vesting, or deferred pay aren't included. Next year could look very different." },
  { title: "One-time events", text: "A big gain, job change, or unusual income can make one year look very different. It may not reflect your normal situation." },
];
// "About this tool" — who it may help, who built it, how it is checked, and what the sample cases are.
// The counts in `checked` describe the test suite as it stands (tests/fuzz.js: 5,000 generated households
// plus 30 hand-written edge cases; tests/run_synthetic_tests.js: 45 checks; tests/review.js: Line 24 of the
// sample cases against the year's IRS Tax Table or rate schedule). tests/focused.js fails if they drift.
const ABOUT = {
  audience: "TaxToBook may be useful to individual taxpayers, VITA volunteers, financial literacy educators and accounting students who want to read their Form 1040 figures across several years.",
  author:   "Created by Won (Wonseok) Lee, CPA (Virginia) and IRS Enrolled Agent, as an independent project. It is not affiliated with or endorsed by the IRS, any employer or any university.",
  checked:  "The calculations are covered by automated software tests using 5,000 randomly generated household scenarios, 30 hand-written edge cases, and 45 scripted scenario checks. The sample tax figures have also been checked against published IRS tables and rates for 2021-2025, using the assumptions described for each case; some of these comparisons are automated and others were performed separately. Input checks flag inconsistent entries, such as total income less adjustments not matching AGI, taxable income above AGI, or a negative total tax. These are software tests and calculation checks, not an independent audit, and they cannot confirm that your return is correct.",
  samples:  "The sample cases are fictional. Their tax figures were computed from IRS tables for each year, using simplified assumptions. In every case there is no alternative minimum tax, no qualified business income deduction and no itemizing, and the remaining assumptions, which differ by case, are noted in each demo's source.",
  // Short forms for the print report's closing notes.
  audienceShort: "TaxToBook may be useful to individual taxpayers, VITA volunteers, financial literacy educators and accounting students.",
  samplesShort:  "The sample cases are fictional. Their tax figures were computed from IRS tables for each year, using simplified assumptions.",
};
const ABOUT_ITEMS = [
  { title: "What this tool is", text: DISCLOSURES.tool },
  { title: "Who it may help", text: ABOUT.audience, printText: ABOUT.audienceShort },
  { title: "Who built it", text: ABOUT.author, screenOnly: true },
  { title: "How it is checked", text: ABOUT.checked, screenOnly: true },
  { title: "Sample cases", text: ABOUT.samples, printText: ABOUT.samplesShort },
  { title: "Accuracy", text: DISCLOSURES.accuracy },
  { title: "Income after total tax", text: DISCLOSURES.afterTax },
  { title: "Total tax (Line 24)", text: DISCLOSURES.line24 + " Refundable credits and tax withheld are reported separately as payments and are not part of it." },
  { title: "Privacy", text: DISCLOSURES.privacy1 + " " + DISCLOSURES.privacy2 },
  { title: "Saved and printed reports", text: DISCLOSURES.copy },
];

// ─── PHASE C GLOSSARY DATA ───────────────────────────────────────────────────
// Source-of-truth definitions for the Glossary view. Wording mirrors Phase A/B
// tooltips; the Glossary expands with formulas, line refs, bands, and personalized values.
// value: (r, m, sp) => extracts personalized value from latest result/metric/strategyPhase
// fmt:   "currency" | "percent" | "raw" | null  — null hides personalized line
const GLOSSARY_TERMS = [
  // ── INCOME (5) ──
  { category: "INCOME", term: "Total Income", line: "1040 Line 9",
    def: "All income reported before any adjustments or deductions — wages, interest, dividends, capital gains, and other sources combined",
    formula: null, value: (r) => r?.summary?.totalIncome, fmt: "currency" },
  { category: "INCOME", term: "Wages", line: "1040 Line 1a (or 1z for total)",
    def: "Salary, tips, bonuses, and other compensation reported on W-2 forms",
    formula: null, value: (r) => r?.income?.wages, fmt: "currency" },
  { category: "INCOME", term: "Schedule C", line: "Schedule 1 Line 3",
    def: "Profit or loss from self-employment, sole proprietorship, or single-member LLC business activity",
    formula: null, value: null, fmt: null },
  { category: "INCOME", term: "Capital Gain/Loss", line: "1040 Line 7 (7a in 2025)",
    def: "Profit (gain) or loss from selling investments — stocks, bonds, real estate, crypto, or other capital assets",
    formula: null, value: (r) => r?.income?.capitalGains, fmt: "currency" },
  { category: "INCOME", term: "Adjusted Gross Income (AGI)", line: "1040 Line 11 (11a in 2025)",
    def: "Total income minus adjustments to income such as IRA contributions and student loan interest",
    formula: "Total Income − Adjustments", value: (r) => r?.summary?.adjustedGrossIncome, fmt: "currency" },

  // ── TAX (6) ──
  { category: "TAX", term: "Total Tax", line: "1040 Line 24",
    def: "The total tax line of the return — income tax after nonrefundable credits, plus other taxes such as self-employment tax. Refundable credits and tax withheld are reported separately as payments and are not part of it",
    formula: null, value: (r) => r?.summary?.totalTax, fmt: "currency" },
  { category: "TAX", term: "Effective Tax Rate", line: "Line 24 ÷ Line 15",
    def: "Total tax as a share of taxable income. Undefined (n/a) when taxable income is $0",
    formula: "Total Tax ÷ Taxable Income", value: (r, m) => m?.effectiveTaxRate, fmt: "percent" },
  { category: "TAX", term: "Tax / Income", line: "Line 24 ÷ Line 9",
    def: "Total tax as a share of total income (before adjustments and deductions). Undefined (n/a) when total income is not positive",
    formula: "Total Tax ÷ Total Income", value: (r, m) => m?.taxToIncome, fmt: "percent" },
  { category: "TAX", term: "Marginal Tax Rate", line: null,
    def: "The tax rate on your next dollar of income — based on your top tax bracket, not your overall rate",
    formula: null, value: null, fmt: null },
  { category: "TAX", term: "Income After Total Tax", line: "Line 9 − Line 24",
    def: "Total income minus total tax (Line 24). Line 24 can include taxes other than income tax, such as self-employment tax. This figure does not account for payroll taxes withheld from wages or for state and local taxes",
    formula: "Total Income − Total Tax", value: (r, m) => m?.afterTaxIncome, fmt: "currency" },
  { category: "TAX", term: "Income After Total Tax ÷ Total Income", line: null,
    def: "Income after total tax as a share of total income. Undefined (n/a) when total income is not positive",
    formula: "(Total Income − Total Tax) ÷ Total Income", value: (r, m) => m?.afterTaxMargin, fmt: "percent" },

  // ── DEDUCTION (5) ──
  { category: "DEDUCTION", term: "Standard Deduction", line: null,
    def: "The flat-amount deduction available without itemizing — set by Congress, varies by filing status",
    formula: null, value: null, fmt: null },
  { category: "DEDUCTION", term: "Itemized Deductions", line: "Schedule A",
    def: "Detailed list of allowable expenses (mortgage interest, SALT, charitable contributions, medical) — used when total exceeds the standard deduction",
    formula: null, value: (r) => r?.deductions?.itemized, fmt: "currency" },
  { category: "DEDUCTION", term: "Above-the-line Deductions", line: "Schedule 1 Line 26",
    def: "Adjustments that reduce total income to AGI — IRA contributions, student loan interest, HSA contributions, self-employment tax",
    formula: null, value: (r) => r?.adjustments?.totalAdjustments, fmt: "currency" },
  { category: "DEDUCTION", term: "Pre-tax Contributions", line: null,
    def: "Money contributed to qualified accounts (401k, traditional IRA, HSA, FSA) that reduces taxable income in the contribution year. Contribution limits are set by law and change from year to year",
    formula: null, value: null, fmt: null },
  { category: "DEDUCTION", term: "AGI − Taxable Income (% of total income)", line: "(Line 11 − Line 15) ÷ Line 9",
    def: "The difference between AGI and taxable income, as a share of total income. That difference can include the standard or itemized deduction and other deductions taken after AGI, such as the qualified business income deduction. Taxable income cannot go below zero, so the difference is never more than AGI. Adjustments to income (IRA, HSA, student loan interest) are subtracted before AGI and are not part of it",
    formula: "(AGI − Taxable Income) ÷ Total Income", value: (r, m) => m?.deductionEfficiency, fmt: "percent" },

  // ── GROWTH (4) ──
  { category: "GROWTH", term: "CAGR (Income Growth Rate)", line: null,
    def: "Your average yearly change in total income over a multi-year period, with compounding. Not shown when the first or last value is not positive, or when the first year is under $10,000",
    formula: "(Last ÷ First)^(1/(n−1)) − 1", value: null, fmt: null },
  { category: "GROWTH", term: "Growth in Income After Total Tax", line: null,
    def: "The same average yearly change, measured on income after total tax (total income minus Line 24) instead of total income",
    formula: "(Last ÷ First)^(1/(n−1)) − 1, where each value = Total Income − Total Tax", value: null, fmt: null },
  { category: "GROWTH", term: "Cumulative Growth", line: null,
    def: "The total percentage change from your first year to the latest year — does not account for time, just shows total change. Only computed from a positive starting value",
    formula: "(Last − First) ÷ First", value: null, fmt: null },
  { category: "GROWTH", term: "Year-over-Year (YoY) Change", line: null,
    def: "The change between consecutive years — measures one-year delta, not multi-year trend. Only computed from a positive prior-year value",
    formula: "(This Year − Last Year) ÷ Last Year", value: null, fmt: null },

  // ── APP-SPECIFIC (5) ──
  { category: "APP-SPECIFIC", term: "Income Trend", line: null, wide: true,
    def: "A descriptor of the multi-year change in total income. Each label is set only by the annualized growth rate (CAGR) threshold shown, plus, for one label, a first year under $10,000",
    bands: [
      ["Rapidly rising income",               ">12%/yr",                      "Annualized growth above 12%"],
      ["Rising income (first year under $10,000)",   "first year <$10K, >12%/yr",    "Above 12% from a first year under $10,000"],
      ["Rising income",                       "4-12%/yr",                     "Annualized growth between 4% and 12%"],
      ["Slowly rising income",                "2-4%/yr",                      "Annualized growth between 2% and 4%"],
      ["Steady income",                       "0-2%/yr",                      "Annualized growth between 0% and 2%"],
      ["Declining income",                    "<0%/yr",                       "Annualized growth below 0%"],
    ],
    value: (r, m, sp) => sp?.phase ?? null, fmt: "raw" },
  { category: "APP-SPECIFIC", term: "ETR vs Tax / Income", line: null,
    def: "Two related but different rates: the effective tax rate divides total tax by taxable income; Tax / Income divides it by total income. Whenever taxable income is no more than total income, the effective tax rate is the higher (or equal) of the two",
    formula: "ETR ≥ Tax / Income when Taxable Income ≤ Total Income", value: null, fmt: null },
];

// ─── TOOLTIP ─────────────────────────────────────────────────────────────────
function Tip({ children, tip }) {
  const [coords, setCoords] = useState(null);
  const ref = useRef(null);
  const rafRef = useRef(null);

  const show = () => {
    if (rafRef.current) return; // already scheduled
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      if (!ref.current) return;
      const r = ref.current.getBoundingClientRect();
      const x = Math.min(Math.max(r.left + r.width / 2, 124), window.innerWidth - 124);
      setCoords({ x, y: r.top - 10 });
    });
  };

  const hide = () => {
    if (rafRef.current) { cancelAnimationFrame(rafRef.current); rafRef.current = null; }
    setCoords(null);
  };

  return (
    <span className="tv-tip" ref={ref} onMouseEnter={show} onMouseLeave={hide}>
      {children}
      {coords && (
        <span
          className="tv-tip-box"
          style={{ left: coords.x, top: coords.y }}
        >
          {tip}
        </span>
      )}
    </span>
  );
}

// ─── DEMO CASES ───────────────────────────────────────────────────────────────
// Every demo row carries an explicit tax year (2021–2025). The figures are tied to that year's
// IRS amounts (standard deduction, Tax Table), so they must NOT move with today's date. Before this
// was pinned, rows were stored as offsets from MOST_RECENT_TAX_YEAR and would have been relabelled
// 2022–2026 from 1 March 2027 with the same dollar amounts.
// `note` (optional) is one extra plain sentence shown under the summary on the case card.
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

const DEMO_CASES = [
  // ── W-2 EMPLOYEE — single filer, tax years 2021–2025 ──
  // Line 24 is reproducible from the figures on screen: taxable income (Line 15) looked up in the
  // IRS Tax Table, "Single" column (taxable income under $100,000 → the amount printed for its $50 row,
  // which is the tax on the row's midpoint). ALL income is treated as ordinary: the app has no
  // qualified-dividend field, so the $200–$300 of dividends is NOT run through the Qualified Dividends
  // and Capital Gain Tax Worksheet. No credits, no other taxes.
  //
  //   Year  Wages   Int  Div   AGI     Std ded  Taxable  Tax Table row      Line 24
  //   2021  55,000  100  200   55,300  12,550   42,750   42,750–42,800      5,159
  //   2022  58,000  120  220   58,340  12,950   45,390   45,350–45,400      5,600
  //   2023  61,000  140  240   61,380  13,850   47,530   47,500–47,550      5,763
  //   2024  65,000  160  260   65,420  14,600   50,820   50,800–50,850      6,235
  //   2025  70,000  180  300   70,480  15,750   54,730   54,700–54,750      6,954
  //
  // Sources — Tax Table: https://www.irs.gov/pub/irs-prior/i1040tt--2021.pdf, …--2022.pdf, …--2023.pdf,
  //   …--2024.pdf, and https://www.irs.gov/pub/irs-pdf/i1040tt.pdf (2025). Standard deduction (single):
  //   Rev. Proc. 2020-45, 2021-45, 2022-38, 2023-34 (https://www.irs.gov/pub/irs-drop/rp-20-45.pdf etc.);
  //   2025 $15,750 per the 2025 Instructions for Form 1040 (https://www.irs.gov/instructions/i1040gi).
  buildDemoCase(
    "w2-employee",
    "W-2 Employee",
    "Steady single-income W-2 earner, 5-year growth",
    [
      { year: 2021, form: "1040", fields: { wages: "55000", interest: "100", dividends: "200", capitalGains: "0", otherIncome: "0", totalIncome: "55300", adjustments: "0", agi: "55300", deductions: "12550", taxableIncome: "42750", totalTax: "5159" } },
      { year: 2022, form: "1040", fields: { wages: "58000", interest: "120", dividends: "220", capitalGains: "0", otherIncome: "0", totalIncome: "58340", adjustments: "0", agi: "58340", deductions: "12950", taxableIncome: "45390", totalTax: "5600" } },
      { year: 2023, form: "1040", fields: { wages: "61000", interest: "140", dividends: "240", capitalGains: "0", otherIncome: "0", totalIncome: "61380", adjustments: "0", agi: "61380", deductions: "13850", taxableIncome: "47530", totalTax: "5763" } },
      { year: 2024, form: "1040", fields: { wages: "65000", interest: "160", dividends: "260", capitalGains: "0", otherIncome: "0", totalIncome: "65420", adjustments: "0", agi: "65420", deductions: "14600", taxableIncome: "50820", totalTax: "6235" } },
      { year: 2025, form: "1040", fields: { wages: "70000", interest: "180", dividends: "300", capitalGains: "0", otherIncome: "0", totalIncome: "70480", adjustments: "0", agi: "70480", deductions: "15750", taxableIncome: "54730", totalTax: "6954" } },
    ]
  ),
  // ── WORKING FAMILY — Head of Household, three qualifying children, tax years 2021–2025 ──
  // Single parent, one W-2 job, a little bank interest, no other income, no adjustments (AGI = total
  // income). Children are ages 4, 8 and 11 at the end of 2021, so all three are under 17 in every year.
  // The app has no filing-status field: Head of Household appears only in this label, summary and comment.
  //
  // ASSUMPTIONS behind the figures:
  //   • The filer qualifies as Head of Household in every year.
  //   • All three children are qualifying children with valid identification (the required SSN) each year.
  //   • For 2021 the refundable child tax credit is claimed under the rules for filers whose main home was
  //     in the United States for more than half the year, and is reconciled on Schedule 8812 with the
  //     advance payments received during 2021.
  //   • No other taxes (Schedule 2) in any year, and no repayment of excess advance child tax credit payments.
  //
  //   Year  Wages   Interest  AGI     HoH std ded  Taxable  Tax Table (HoH)  Child Tax Credit applied   Line 24
  //                                   (Line 12)    (L15)    (Line 16)        against tax (Line 19)
  //   2021  28,000    20      28,020  18,800        9,220     923                0  (see note)            923
  //   2022  30,000    25      30,025  19,400       10,625   1,063            1,063  of 6,000                0
  //   2023  32,500    80      32,580  20,800       11,780   1,178            1,178  of 6,000                0
  //   2024  34,000   140      34,140  21,900       12,240   1,223            1,223  of 6,000                0
  //   2025  36,000   150      36,150  23,625       12,525   1,253            1,253  of 6,600                0
  //
  // Tax Table = "Head of a household" column, the amount printed for the $50 row containing taxable income.
  // Child Tax Credit amounts: 2021 $3,600 (child under 6) + 2 × $3,000 = $9,600; 2022–2024 3 × $2,000;
  // 2025 3 × $2,200. The credit applied on Line 19 is limited to the tax (Credit Limit Worksheet A).
  //
  // WHY 2021 DIFFERS: for 2021 a filer whose main home was in the United States for more than half the
  // year checks box A on Schedule 8812 line 13 and completes Part I-B. There, only the credit for other
  // dependents goes to Form 1040 Line 19 (line 14h); the WHOLE child tax credit is the "refundable child
  // tax credit" entered on Line 28 (line 14i), less any advance payments received during 2021. With no
  // other dependents, Line 19 is $0, so Line 22 = Line 24 = the tax, $923. From 2022 on, the credit is
  // nonrefundable up to the tax (Line 19), which brings Line 24 to $0; any excess is the Additional Child
  // Tax Credit on Line 28. Source: 2021 Instructions for Schedule 8812, "Simplified refundable child tax
  // credit" and Part I-B (https://www.irs.gov/pub/irs-prior/i1040s8--2021.pdf); 2021 Schedule 8812
  // lines 13–14i (https://www.irs.gov/pub/irs-prior/f1040s8--2021.pdf); 2021 Form 1040 lines 19, 24, 28.
  //
  // NOT in Line 24, by design: the Earned Income Credit (Line 27 / 27a) and the refundable or Additional
  // Child Tax Credit (Line 28). Those are payments, not tax.
  //
  // Sources by year —
  //   2021: std ded + HoH brackets Rev. Proc. 2020-45 (https://www.irs.gov/pub/irs-drop/rp-20-45.pdf);
  //         Tax Table https://www.irs.gov/pub/irs-prior/i1040tt--2021.pdf;
  //         credit https://www.irs.gov/pub/irs-prior/i1040s8--2021.pdf
  //   2022: Rev. Proc. 2021-45 (https://www.irs.gov/pub/irs-drop/rp-21-45.pdf);
  //         https://www.irs.gov/pub/irs-prior/i1040tt--2022.pdf; https://www.irs.gov/pub/irs-prior/i1040s8--2022.pdf
  //   2023: Rev. Proc. 2022-38 (https://www.irs.gov/pub/irs-drop/rp-22-38.pdf);
  //         https://www.irs.gov/pub/irs-prior/i1040tt--2023.pdf; https://www.irs.gov/pub/irs-prior/i1040s8--2023.pdf
  //   2024: Rev. Proc. 2023-34 (https://www.irs.gov/pub/irs-drop/rp-23-34.pdf);
  //         https://www.irs.gov/pub/irs-prior/i1040tt--2024.pdf; https://www.irs.gov/pub/irs-prior/i1040s8--2024.pdf
  //   2025: std ded $23,625 per the 2025 Instructions for Form 1040 (https://www.irs.gov/pub/irs-prior/i1040gi--2025.pdf;
  //         Rev. Proc. 2024-40 listed $22,500 before the 2025 law change); HoH brackets Rev. Proc. 2024-40
  //         (https://www.irs.gov/pub/irs-drop/rp-24-40.pdf); Tax Table https://www.irs.gov/pub/irs-pdf/i1040tt.pdf;
  //         credit $2,200 https://www.irs.gov/pub/irs-prior/i1040s8--2025.pdf
  buildDemoCase(
    "working-family",
    "Working Family (Head of Household)",
    "Single parent, three children, $28K-$36K wages. The Child Tax Credit offsets the income tax from 2022 on, so total tax is $0 in four of five years.",
    [
      { year: 2021, form: "1040", fields: { wages: "28000", interest: "20",  dividends: "0", capitalGains: "0", otherIncome: "0", totalIncome: "28020", adjustments: "0", agi: "28020", deductions: "18800", taxableIncome: "9220",  totalTax: "923" } },
      { year: 2022, form: "1040", fields: { wages: "30000", interest: "25",  dividends: "0", capitalGains: "0", otherIncome: "0", totalIncome: "30025", adjustments: "0", agi: "30025", deductions: "19400", taxableIncome: "10625", totalTax: "0" } },
      { year: 2023, form: "1040", fields: { wages: "32500", interest: "80",  dividends: "0", capitalGains: "0", otherIncome: "0", totalIncome: "32580", adjustments: "0", agi: "32580", deductions: "20800", taxableIncome: "11780", totalTax: "0" } },
      { year: 2024, form: "1040", fields: { wages: "34000", interest: "140", dividends: "0", capitalGains: "0", otherIncome: "0", totalIncome: "34140", adjustments: "0", agi: "34140", deductions: "21900", taxableIncome: "12240", totalTax: "0" } },
      { year: 2025, form: "1040", fields: { wages: "36000", interest: "150", dividends: "0", capitalGains: "0", otherIncome: "0", totalIncome: "36150", adjustments: "0", agi: "36150", deductions: "23625", taxableIncome: "12525", totalTax: "0" } },
    ],
    "Refundable credits (the Earned Income Tax Credit and the refundable Child Tax Credit) are reported as payments and do not reduce total tax."
  ),
  // ── INTERNATIONAL STUDENT → US JOB — single, Form 1040-NR 2021–2023, Form 1040 2024–2025 ──
  // ASSUMPTIONS behind the figures (each Line 24 below is reproduced by tests/reference-tax.js):
  //   • 1040-NR years: treaty-exempt wages are left out of total income; no standard or itemized
  //     deduction; bank interest and dividends are included in total income; no NEC tax.
  //   • 1040 years: single filer, standard deduction ($14,600 for 2024, $15,750 for 2025).
  //   • Line 24 is the tax from the year's rate schedule (Tax Computation method, not the Tax Table row),
  //     with dividends and capital gain taxed at the qualified-dividend / long-term capital gain rates.
  //   • No credits, no other taxes, no alternative minimum tax.
  buildDemoCase(
    "intl-student",
    "International Student → US Job",
    "F-1 grad school → OPT → H-1B/resident, 1040-NR to 1040 transition",
    [
      { year: 2021, form: "1040-NR", fields: { wages: "4000", treatyExempt: "10000", interest: "50", dividends: "0", capitalGains: "0", otherIncome: "0", totalIncome: "4050", adjustments: "0", agi: "4050", deductions: "0", taxableIncome: "4050", necTax: "0", totalTax: "405" } },
      { year: 2022, form: "1040-NR", fields: { wages: "28000", treatyExempt: "3000", interest: "80", dividends: "0", capitalGains: "0", otherIncome: "0", totalIncome: "28080", adjustments: "0", agi: "28080", deductions: "0", taxableIncome: "28080", necTax: "0", totalTax: "3164" } },
      { year: 2023, form: "1040-NR", fields: { wages: "62000", treatyExempt: "0", interest: "150", dividends: "100", capitalGains: "0", otherIncome: "0", totalIncome: "62250", adjustments: "0", agi: "62250", deductions: "0", taxableIncome: "62250", necTax: "0", totalTax: "8996" } },
      { year: 2024, form: "1040", fields: { wages: "78000", interest: "200", dividends: "150", capitalGains: "0", otherIncome: "0", totalIncome: "78350", adjustments: "0", agi: "78350", deductions: "14600", taxableIncome: "63750", totalTax: "9068" } },
      { year: 2025, form: "1040", fields: { wages: "92000", interest: "300", dividends: "200", capitalGains: "500", otherIncome: "0", totalIncome: "93000", adjustments: "0", agi: "93000", deductions: "15750", taxableIncome: "77250", totalTax: "11860" } },
    ]
  ),
  // ── RETIREE — single, age 65 from 2023, tax years 2021–2025 ──
  // ASSUMPTIONS behind the figures (each Line 24 below is reproduced by tests/reference-tax.js):
  //   • Standard deduction; from 2023 it includes the additional amount for age 65 or older
  //     ($13,850 + $1,850, $14,600 + $1,950, $15,750 + $2,000). The 2025 enhanced senior deduction
  //     (Schedule 1-A) is not applied.
  //   • Social Security benefits are counted in total income in full (the taxable-benefits worksheet,
  //     which taxes at most 85%, is not applied). Pension income is entered as Other Income.
  //   • Line 24 is the tax from the year's rate schedule, with dividends and capital gain taxed at the
  //     qualified-dividend / long-term capital gain rates.
  //   • No credits, no other taxes, no alternative minimum tax.
  buildDemoCase(
    "retiree",
    "Retiree (Year 3 Transition)",
    "Working years 1-2, retires in year 3, pension + Social Security after",
    [
      { year: 2021, form: "1040", fields: { wages: "85000", interest: "500", dividends: "1200", capitalGains: "0", otherIncome: "0", totalIncome: "86700", adjustments: "0", agi: "86700", deductions: "12550", taxableIncome: "74150", totalTax: "11978" } },
      { year: 2022, form: "1040", fields: { wages: "88000", interest: "550", dividends: "1300", capitalGains: "0", otherIncome: "0", totalIncome: "89850", adjustments: "0", agi: "89850", deductions: "12950", taxableIncome: "76900", totalTax: "12444" } },
      { year: 2023, form: "1040", fields: { wages: "40000", interest: "700", dividends: "1800", capitalGains: "2000", otherIncome: "8000", socialSec: "6000", totalIncome: "58500", adjustments: "0", agi: "58500", deductions: "15700", taxableIncome: "42800", totalTax: "4460" } },
      { year: 2024, form: "1040", fields: { wages: "0", interest: "900", dividends: "2200", capitalGains: "1000", otherIncome: "24000", socialSec: "22000", totalIncome: "50100", adjustments: "0", agi: "50100", deductions: "16550", taxableIncome: "33550", totalTax: "3410" } },
      { year: 2025, form: "1040", fields: { wages: "0", interest: "950", dividends: "2300", capitalGains: "500", otherIncome: "25000", socialSec: "23000", totalIncome: "51750", adjustments: "0", agi: "51750", deductions: "17750", taxableIncome: "34000", totalTax: "3506" } },
    ]
  ),
  // ── FREELANCER / 1099 — single, tax years 2021–2025 ──
  // ASSUMPTIONS behind the figures (each Line 24 below is reproduced by tests/reference-tax.js):
  //   • Other Income is net self-employment profit. Self-employment tax = 15.3% of 92.35% of it; the
  //     adjustment to income is one half of that tax and nothing else.
  //   • Standard deduction. NO qualified business income deduction is taken.
  //   • Line 24 = income tax from the year's rate schedule (all income ordinary) + self-employment tax.
  //   • No credits, no additional Medicare tax, no alternative minimum tax.
  buildDemoCase(
    "freelancer",
    "Freelancer / 1099",
    "Side hustle to full-time self-employment over 5 years",
    [
      { year: 2021, form: "1040", fields: { wages: "45000", interest: "50", dividends: "0", capitalGains: "0", otherIncome: "8000", totalIncome: "53050", adjustments: "565", agi: "52485", deductions: "12550", taxableIncome: "39935", totalTax: "5724" } },
      { year: 2022, form: "1040", fields: { wages: "10000", interest: "60", dividends: "0", capitalGains: "0", otherIncome: "32000", totalIncome: "42060", adjustments: "2261", agi: "39799", deductions: "12950", taxableIncome: "26849", totalTax: "7538" } },
      { year: 2023, form: "1040", fields: { wages: "0", interest: "40", dividends: "0", capitalGains: "0", otherIncome: "38000", totalIncome: "38040", adjustments: "2685", agi: "35355", deductions: "13850", taxableIncome: "21505", totalTax: "7730" } },
      { year: 2024, form: "1040", fields: { wages: "0", interest: "80", dividends: "0", capitalGains: "0", otherIncome: "62000", totalIncome: "62080", adjustments: "4380", agi: "57700", deductions: "14600", taxableIncome: "43100", totalTax: "13700" } },
      { year: 2025, form: "1040", fields: { wages: "0", interest: "120", dividends: "0", capitalGains: "0", otherIncome: "85000", totalIncome: "85120", adjustments: "6005", agi: "79115", deductions: "15750", taxableIncome: "63365", totalTax: "20864" } },
    ]
  ),
  // ── TECH EMPLOYEE — single, tax years 2021–2025 ──
  // ASSUMPTIONS behind the figures (each Line 24 below is reproduced by tests/reference-tax.js):
  //   • Vested RSUs are part of W-2 wages. Standard deduction.
  //   • Line 24 is the tax from the year's rate schedule, with dividends and capital gain taxed at the
  //     qualified-dividend / long-term capital gain rates (all gain treated as long-term).
  //   • 2023 adds the 3.8% net investment income tax on AGI above $200,000 ($794).
  //   • No credits, no additional Medicare tax on wages, no alternative minimum tax.
  buildDemoCase(
    "equity-comp",
    "Tech Employee — Stock Sale Year",
    "W-2 + RSUs, with one large one-time capital-gains spike",
    [
      { year: 2021, form: "1040", fields: { wages: "120000", interest: "300", dividends: "400", capitalGains: "3000", otherIncome: "0", totalIncome: "123700", adjustments: "0", agi: "123700", deductions: "12550", taxableIncome: "111150", totalTax: "20391" } },
      { year: 2022, form: "1040", fields: { wages: "128000", interest: "350", dividends: "450", capitalGains: "4000", otherIncome: "0", totalIncome: "132800", adjustments: "0", agi: "132800", deductions: "12950", taxableIncome: "119850", totalTax: "22199" } },
      { year: 2023, form: "1040", fields: { wages: "135000", interest: "400", dividends: "500", capitalGains: "85000", otherIncome: "0", totalIncome: "220900", adjustments: "0", agi: "220900", deductions: "13850", taxableIncome: "207050", totalTax: "36191" } },
      { year: 2024, form: "1040", fields: { wages: "140000", interest: "450", dividends: "600", capitalGains: "6000", otherIncome: "0", totalIncome: "147050", adjustments: "0", agi: "147050", deductions: "14600", taxableIncome: "132450", totalTax: "24237" } },
      { year: 2025, form: "1040", fields: { wages: "148000", interest: "500", dividends: "700", capitalGains: "5000", otherIncome: "0", totalIncome: "154200", adjustments: "0", agi: "154200", deductions: "15750", taxableIncome: "138450", totalTax: "25562" } },
    ]
  ),
  // ── W-2 + REAL ESTATE INVESTOR — single, tax years 2021–2025 ──
  // ASSUMPTIONS behind the figures (each Line 24 below is reproduced by tests/reference-tax.js):
  //   • Net rental income or loss is entered as Other Income; each year's loss is deducted in full
  //     (no passive-loss limitation is applied). Standard deduction.
  //   • No qualified business income deduction on the 2025 rental profit.
  //   • Line 24 is the tax from the year's rate schedule, with dividends taxed at the qualified-dividend rate.
  //   • No credits, no other taxes, no alternative minimum tax.
  buildDemoCase(
    "re-investor",
    "W-2 + Real Estate Investor",
    "W-2 earner adds rental properties over 5 years — depreciation losses, then cash flow turns positive",
    [
      { year: 2021, form: "1040", fields: { wages: "95000", interest: "300", dividends: "200", capitalGains: "0", otherIncome: "0", totalIncome: "95500", adjustments: "0", agi: "95500", deductions: "12550", taxableIncome: "82950", totalTax: "13984" } },
      { year: 2022, form: "1040", fields: { wages: "98000", interest: "350", dividends: "250", capitalGains: "0", otherIncome: "-8000", totalIncome: "90600", adjustments: "0", agi: "90600", deductions: "12950", taxableIncome: "77650", totalTax: "12683" } },
      { year: 2023, form: "1040", fields: { wages: "101000", interest: "400", dividends: "300", capitalGains: "0", otherIncome: "-15000", totalIncome: "86700", adjustments: "0", agi: "86700", deductions: "13850", taxableIncome: "72850", totalTax: "11314" } },
      { year: 2024, form: "1040", fields: { wages: "104000", interest: "450", dividends: "350", capitalGains: "0", otherIncome: "-6000", totalIncome: "98800", adjustments: "0", agi: "98800", deductions: "14600", taxableIncome: "84200", totalTax: "13553" } },
      { year: 2025, form: "1040", fields: { wages: "107000", interest: "500", dividends: "400", capitalGains: "0", otherIncome: "5000", totalIncome: "112900", adjustments: "0", agi: "112900", deductions: "15750", taxableIncome: "97150", totalTax: "16259" } },
    ]
  ),
];

// ─── MAIN COMPONENT ──────────────────────────────────────────────────────────

export default function TaxToBook() {
  // ── Wizard state ──
  const [wizStep, setWizStep] = useState(1);
  const [wizYears, setWizYears] = useState([]);
  const [wizForms, setWizForms] = useState({});   // { 2025: "1040", 2024: "1040-NR" }
  const [wizData, setWizData]   = useState({});    // { 2025: { totalIncome: "80000", ... } }
  const [wizActiveYear, setWizActiveYear] = useState(null);
  const [wizWarnings, setWizWarnings] = useState([]);
  const [selectedDemoCase, setSelectedDemoCase] = useState(DEMO_CASES[0]?.id ?? "");
  const activeDemoCase = DEMO_CASES.find(c => c.id === selectedDemoCase);

  // ── Dashboard state ──
  const [results, setResults] = useState([]);
  const [activeTab, setActiveTab] = useState("overview");
  const [metrics, setMetrics] = useState([]);
  const [selectedYears, setSelectedYears] = useState([]);
  const [verticalYear, setVerticalYear] = useState(null);
  const [activeYear, setActiveYear] = useState(null);
  const [barHoverYear, setBarHoverYear] = useState(null);
  const [activeMetric, setActiveMetric] = useState(null);
  const [glossarySearch, setGlossarySearch] = useState("");
  // Phone / small-tablet width (same 768px limit as the CSS). Only used to give the two charts tighter
  // margins and shorter value labels there; false wherever matchMedia is unavailable.
  const NARROW_QUERY = "(max-width: 768px)";
  const [narrow, setNarrow] = useState(() =>
    typeof window !== "undefined" && typeof window.matchMedia === "function" ? window.matchMedia(NARROW_QUERY).matches : false);
  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return undefined;
    const mq = window.matchMedia(NARROW_QUERY);
    const onChange = () => setNarrow(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  const [theme, setTheme] = useState(() =>
    typeof window !== "undefined"
      ? document.documentElement.getAttribute("data-theme") || "light"
      : "light"
  );
  const toggleTheme = () => setTheme(t => t === "light" ? "dark" : "light");

  const onChartMove  = (e) => { if (e?.activeLabel) setActiveYear(Number(e.activeLabel)); };
  const onChartLeave = ()  => setActiveYear(null);
  const onBarMove    = (e) => { if (e?.activeLabel) { const y = Number(e.activeLabel); setActiveYear(y); setBarHoverYear(y); } };
  const onBarLeave   = ()  => { setActiveYear(null); setBarHoverYear(null); };

  const metricOpacity = (metric) => activeMetric == null ? 1 : activeMetric === metric ? 1 : 0.4;
  const metricStroke  = (metric, base) => activeMetric === metric ? base + 1 : base;

  useEffect(() => {
    const existing = document.querySelector('link[data-taxtobook-font]');
    if (existing) return;
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href =
      "https://fonts.googleapis.com/css2?family=Space+Mono:wght@400;700&family=DM+Sans:wght@300;400;500&display=swap";
    link.setAttribute("data-taxtobook-font", "1");
    document.head.appendChild(link);
  }, []);

  // Theme persistence — sync data-theme attribute + localStorage on change
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("taxtobook-theme", theme);
  }, [theme]);

  // Browser back/forward navigation between wizard steps + analysis
  // (empty deps array — runs ONCE on mount, do not re-register listener)
  useEffect(() => {
    window.history.replaceState({ step: "1" }, "", "#step-1");
    const handlePop = (e) => {
      const s = e.state?.step;
      if (s === "1")        { setWizStep(1); setResults([]); setMetrics([]); }
      else if (s === "2")   { setWizStep(2); setResults([]); setMetrics([]); }
      else if (s === "3")   { setWizStep(3); setResults([]); setMetrics([]); }
      else if (s === "analysis") { /* analysis already loaded — no-op */ }
      else                  { setWizStep(1); setResults([]); setMetrics([]); }
    };
    window.addEventListener("popstate", handlePop);
    return () => window.removeEventListener("popstate", handlePop);
  }, []);

  // ── Wizard helpers ──
  const toggleYear = (y) => {
    setWizYears(prev => {
      const next = prev.includes(y) ? prev.filter(x => x !== y) : [...prev, y].sort((a, b) => a - b);
      // Initialize form type and data for new years
      if (!prev.includes(y)) {
        setWizForms(f => ({ ...f, [y]: f[y] ?? "1040" }));
        setWizData(d => ({ ...d, [y]: d[y] ?? emptyYearData() }));
      }
      return next;
    });
  };

  const setFieldVal = (year, key, val) => {
    setWizData(prev => ({
      ...prev,
      [year]: { ...prev[year], [key]: val },
    }));
  };

  const handleBlur = (year, key, val) => {
    const formatted = fmtInput(val);
    if (formatted !== val) setFieldVal(year, key, formatted);
    runValidation();
  };

  // ── Cross-validation ──
  const runValidation = () => {
    const warns = [];
    for (const y of wizYears) {
      const d = wizData[y];
      if (!d) continue;
      // AGI ≈ totalIncome - adjustments
      const ti = parseNum(d.totalIncome);
      const adj = parseNum(d.adjustments) ?? 0;
      const agi = parseNum(d.agi);
      if (ti != null && agi != null && Math.abs(ti - adj - agi) > 1) {
        warns.push(`${y}: Total Income ($${ti?.toLocaleString()}) - Adjustments ($${adj.toLocaleString()}) ≠ AGI ($${agi?.toLocaleString()}). Check your entries.`);
      }

      // Taxable Income can never exceed AGI. Line 15 is "-0- if zero or less", so with a negative AGI
      // a taxable income of $0 is correct: compare against max(0, AGI).
      const taxableIncome = parseNum(d.taxableIncome);
      if (agi != null && taxableIncome != null && taxableIncome > Math.max(0, agi)) {
        warns.push(`${y}: Taxable Income ($${taxableIncome.toLocaleString()}) is greater than AGI ($${agi.toLocaleString()}) — taxable income can never exceed AGI. Check your entries.`);
      }

      // Total Tax can never be negative
      const totalTax = parseNum(d.totalTax);
      if (totalTax != null && totalTax < 0) {
        warns.push(`${y}: Total Tax ($${totalTax.toLocaleString()}) is negative. Check your entries.`);
      }

      // These income fields can't legitimately be negative. Capital Gain/Loss and Other Income can:
      // Other Income (Line 8 / Schedule 1) carries rental, partnership, and business losses.
      const nonNegativeFields = [
        ["wages", "W-2 Wages"],
        ["interest", "Taxable Interest"],
        ["dividends", "Ordinary Dividends"],
      ];
      for (const [key, label] of nonNegativeFields) {
        const v = parseNum(d[key]);
        if (v != null && v < 0) {
          warns.push(`${y}: ${label} ($${v.toLocaleString()}) can't be negative. Check your entries.`);
        }
      }
    }
    setWizWarnings(warns);
    return warns;
  };

  // ── Analyze (shared core: builds collected/computedMetrics from years/forms/data and updates dashboard state) ──
  const runAnalysis = (years, forms, data) => {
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
        adjustments: {
          totalAdjustments: parseNum(d.adjustments),
        },
        deductions: {
          itemized: parseNum(d.deductions),
        },
        summary: {
          totalIncome:          parseNum(d.totalIncome),
          adjustedGrossIncome:  parseNum(d.agi),
          taxableIncome:        parseNum(d.taxableIncome),
          totalTax:             parseNum(d.totalTax),
        },
      };
    });
    collected.sort((a, b) => a.year - b.year);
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
    setResults(collected);
    setMetrics(computedMetrics);
    const resultYears = collected.map(r => r.year);
    setSelectedYears(resultYears);
    setVerticalYear(resultYears.length > 0 ? Math.max(...resultYears) : null);
    setActiveTab("overview");
    window.history.pushState({ step: "analysis" }, "", "#analysis");
    setTimeout(() => {
      document.querySelector(".tv-dashboard")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 50);
  };

  // ── Analyze (from wizard data) ──
  const handleAnalyze = () => {
    runValidation();
    runAnalysis(wizYears, wizForms, wizData);
  };

  // ── Analyze (from a demo case) ──
  const loadDemoCase = (caseId) => {
    const demoCase = DEMO_CASES.find(c => c.id === caseId);
    if (!demoCase) return;
    setWizYears(demoCase.years);
    setWizForms(demoCase.forms);
    setWizData(demoCase.data);
    runAnalysis(demoCase.years, demoCase.forms, demoCase.data);
  };

  // Check if required fields are filled for all years
  const canAnalyze = wizYears.length > 0 && wizYears.every(y => {
    const d = wizData[y];
    if (!d) return false;
    const fields = getFieldsForForm(wizForms[y] ?? "1040");
    return fields.filter(f => f.required).every(f => parseNum(d[f.key]) != null);
  });

  const trendData = metrics.map((m, i) => ({
    year:            results[i]?.year,
    wagesPct:        m.incomeBreakdown?.wagesPct ?? 0,
    capitalGainsPct: m.incomeBreakdown?.capitalGainsPct ?? 0,
    otherPct:        m.incomeBreakdown?.otherPct ?? 0,
    totalIncome:     results[i]?.summary?.totalIncome ?? null,
    totalTax:        results[i]?.summary?.totalTax ?? null,
    afterTaxIncome:  m.afterTaxIncome ?? null,
  })).sort((a, b) => a.year - b.year);

  // ── Multi-year trend sentences: first year vs latest year ──
  // Each sentence states the two figures and, when the starting value is positive (and, for income,
  // at least $10,000), the percentage change. No causes, no advice.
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

    // Income mix: reported only when the wage or capital-gain share moved by more than 5 points
    const wagesDelta = last.wagesPct - first.wagesPct;
    const gainsDelta = last.capitalGainsPct - first.capitalGainsPct;
    if (Math.abs(wagesDelta) > 0.05 || Math.abs(gainsDelta) > 0.05) {
      items.push({ text: `Of the positive income sources entered, W-2 wages were ${sharePct(first.wagesPct)} in ${first.year} and ${sharePct(last.wagesPct)} in ${last.year}; capital gain was ${sharePct(first.capitalGainsPct)} and ${sharePct(last.capitalGainsPct)}.`, metric: "income", type: "income_mix" });
    }

    return items;
  })();

  // (The former "signal override layer" replaced these sentences with interpretation; it is removed.)
  const overriddenInsights = trendInsights;

  // ── Dashboard derived state ──
  const metricMap = Object.fromEntries(results.map((r, i) => [r.year, metrics[i]]));
  const latestR = results.length > 0 ? [...results].sort((a, b) => b.year - a.year)[0] : null;
  const latestM = latestR ? metricMap[latestR.year] : null;
  const latestYear = latestR?.year ?? null;
  const filteredResults = results
    .filter(r => selectedYears.includes(r.year))
    .sort((a, b) => a.year - b.year);
  const filteredMetrics = filteredResults.map(r => metricMap[r.year]).filter(Boolean);
  // Resolves to latest filtered year when not hovering, hovered year during hover
  const latestFilteredYear  = filteredResults[filteredResults.length - 1]?.year ?? null;
  const resolvedActiveYear  = activeYear ?? latestFilteredYear;
  const vResult = results.find(r => r.year === verticalYear) ?? results[0];
  const vMetric = vResult ? metricMap[vResult.year] : null;
  const $v = (v) => v != null
    ? (Math.abs(v) >= 1_000_000 ? "$" + (v / 1_000_000).toFixed(1) + "M"
     : Math.abs(v) >= 1000      ? "$" + (v / 1000).toFixed(0) + "K"
     : "$" + Math.round(v).toLocaleString())
    : "—";
  // Ratio as a percentage; "n/a" when the ratio is undefined (zero or non-positive denominator).
  const pf = (v) => v != null ? (v * 100).toFixed(1) + "%" : "n/a";
  // Short reason shown next to an "n/a" ratio.
  const NA_REASON = {
    totalIncome: "total income is not positive",
    agi: "AGI is not positive",
    taxable: "taxable income is $0",
  };
  const pfWhy = (v, reasonKey) => v != null ? pf(v) : `n/a (${NA_REASON[reasonKey]})`;

  // ── Glossary card renderer ──
  const renderGlossaryCard = (t) => {
    const raw = t.value ? t.value(latestR, latestM, strategyPhase) : null;
    let formatted = null;
    if (raw != null && raw !== "") {
      if (t.fmt === "currency")    formatted = $v(raw);
      else if (t.fmt === "percent") formatted = pf(raw);
      else if (t.fmt === "raw")     formatted = String(raw);
    }
    return (
      <div key={t.term} className={`tv-glossary-card${t.wide ? " tv-glossary-card-wide" : ""}`}>
        <div className="tv-glossary-term">{t.term}</div>
        <div className="tv-glossary-def">{t.def}</div>
        {t.formula && <div className="tv-glossary-formula">{t.formula}</div>}
        {t.line && <div className="tv-glossary-meta"><span className="tv-glossary-line">{t.line}</span></div>}
        {t.bands && (
          <div className="tv-glossary-bands">
            {t.bands.map(([name, range, desc]) => (
              <div key={name} className="tv-glossary-band">
                <span className="tv-glossary-band-name">{name}</span>
                <span className="tv-glossary-band-range">{range}</span>
                <span className="tv-glossary-band-desc">{desc}</span>
              </div>
            ))}
          </div>
        )}
        {formatted && latestYear && (
          <div className="tv-glossary-example">Your {latestYear}: {formatted}</div>
        )}
      </div>
    );
  };

  // ── Chart data ──
  const hChartData = filteredResults.map((r, i) => {
    const m = filteredMetrics[i];
    return {
      year: String(r.year),
      totalIncome: r.summary?.totalIncome ?? 0,
      afterTax: m?.afterTaxIncome ?? 0,
      // null (not 0) when the ratio is undefined (loss / zero-income year) so no "0.0%" bar is drawn
      taxRate: m?.taxToIncome != null ? m.taxToIncome * 100 : null,
      effectiveTaxRate: m?.effectiveTaxRate != null ? m.effectiveTaxRate * 100 : null,
    };
  });

  // CAGR & tax delta (over all parsed years, not just filtered)
  const _td0 = trendData[0];
  const _tdN = trendData[trendData.length - 1];
  const _tdYrs = trendData.length - 1;
  // Both endpoints must be positive — a negative base (or endpoint) makes the ratio
  // negative, and Math.pow(negative, fractional exponent) is NaN in JS. Number.isFinite
  // guards the result too, in case of some other non-finite edge case.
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

  // Vertical pie data — built from user-entered income components
  // Negative components (capital losses) are treated as 0 for the donut; noted separately.
  const vPieData = (() => {
    if (!vResult) return [];
    const inc = vResult.income ?? {};
    const w  = Math.max(inc.wages ?? 0, 0);
    const cg = Math.max(inc.capitalGains ?? 0, 0);
    const dv = Math.max(inc.dividends ?? 0, 0);
    const it = Math.max(inc.interest ?? 0, 0);
    const ot = Math.max(inc.additionalIncome ?? 0, 0);
    const total = w + cg + dv + it + ot;
    if (total <= 0) return [];
    const pct = (amt) => +((amt / total) * 100).toFixed(1);
    return [
      { name: "Wages",     value: pct(w), share: w / total },
      { name: "Cap Gains", value: pct(cg), share: cg / total },
      { name: "Dividends", value: pct(dv), share: dv / total },
      { name: "Interest",  value: pct(it), share: it / total },
      { name: "Other",     value: pct(ot), share: ot / total },
    ];
  })();
  // Capital loss note for display below the donut
  const vCapLoss = vResult?.income?.capitalGains != null && vResult.income.capitalGains < 0
    ? Math.abs(vResult.income.capitalGains) : null;

  // ── Vertical insight sentences: the selected year's figures, stated plainly ──
  const vInsights = (() => {
    if (!vMetric) return [];
    const ins = [];
    const s = vResult?.summary ?? {};

    // 1. Total tax against taxable income
    if (s.totalTax === 0) {
      // $0 total tax: one statement instead of two 0.0% rates (or an n/a rate when taxable income is also $0)
      ins.push([{ text: "Total tax: " }, { text: "$0", accent: true }, { text: s.taxableIncome > 0 ? ` on ${fmtDollars(s.taxableIncome)} of taxable income` : "; taxable income is $0" }]);
    } else if (vMetric.effectiveTaxRate != null) {
      const validRates = metrics.filter(m => m?.effectiveTaxRate != null);
      const avgETR = validRates.length > 1 ? validRates.reduce((sum, m) => sum + m.effectiveTaxRate, 0) / validRates.length : null;
      ins.push([
        { text: "Effective tax rate: " },
        { text: pf(vMetric.effectiveTaxRate), accent: true },
        { text: " — total tax ÷ taxable income" + (avgETR != null ? `; the ${validRates.length}-year average is ${pf(avgETR)}` : "") },
      ]);
    } else {
      ins.push([{ text: "Effective tax rate: " }, { text: "n/a", accent: true }, { text: ` — taxable income is $0${s.totalTax != null ? `; total tax is ${fmtDollars(s.totalTax)}` : ""}` }]);
    }

    // 2. Investment income share (of the positive income components entered)
    const b = vMetric.incomeBreakdown;
    if (b && b.wagesPct != null) {
      const inv = (b.capitalGainsPct ?? 0) + (b.interestPct ?? 0) + (b.dividendsPct ?? 0);
      ins.push([
        { text: "Investment income: " },
        { text: sharePct(inv), accent: true },
        { text: " of the positive income sources entered (interest, dividends and capital gain)" + (vCapLoss != null ? `; a capital loss of ${fmtDollars(vCapLoss)} is not part of these shares` : "") },
      ]);
    } else {
      ins.push([{ text: "Investment income: " }, { text: "n/a", accent: true }, { text: " — no positive income component was entered" }]);
    }

    // 3. AGI minus taxable income, as a share of total income
    if (vMetric.deductionEfficiency != null) {
      ins.push([
        { text: "AGI − taxable income: " },
        { text: pf(vMetric.deductionEfficiency), accent: true },
        { text: " of total income" },
      ]);
    } else {
      ins.push([{ text: "AGI − taxable income (% of total income): " }, { text: "n/a", accent: true }, { text: " — total income is not positive" }]);
    }

    return ins;
  })();

  // ── Income trend descriptor ──
  // Set ONLY by the annualized change in total income (CAGR) and, for one label, a first year under
  // $10,000. Each label is a stated threshold (shown in the Glossary):
  //   Rising income (first year under $10,000)  first year < $10,000 and CAGR > 12%
  //   Rapidly rising income              CAGR > 12%
  //   Rising income                      4% < CAGR ≤ 12%
  //   Slowly rising income               2% ≤ CAGR ≤ 4%
  //   Steady income                      0% ≤ CAGR < 2%
  //   Declining income                   CAGR < 0%
  // Two further facts are stated as plain sentences, not as labels:
  //   • peak: the latest year is more than 15% below the highest year (only checked when CAGR > 12%)
  //   • capital gain share: any year where capital gain is above 35% of total income and over 3× the prior year's gain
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

  // Why there is no income trend (shown as "n/a (reason)" in the summary bar when strategyPhase is null).
  const noTrendReason = trendData.length < 2
    ? "only one tax year was entered"
    : "the first or last year's total income is not positive";

  const [showPrintModal, setShowPrintModal] = useState(false);

  // ── PDF export with dynamic filename via document.title ──
  // No name (or anything else) is asked for: the report contains only the figures entered.
  const handleExport = () => setShowPrintModal(true);

  const handleConfirmPrint = () => {
    setShowPrintModal(false);
    setTimeout(() => {
    // The same neutral file name for every case.
    const descriptor = "Financial_Story";

    const years    = results.map(r => r.year);
    const minYear  = Math.min(...years);
    const maxYear  = Math.max(...years);
    const yearRange = minYear === maxYear ? String(minYear) : `${minYear}-${maxYear}`;

    const printTitle   = `TaxToBook_${descriptor}_${yearRange}`;
    const originalTitle = document.title;
    document.title = printTitle;

    const restore = () => {
      document.title = originalTitle;
      window.removeEventListener("afterprint", restore);
    };
    window.addEventListener("afterprint", restore);

    window.print();
    }, 0);
  };

  // ── Year line in the summary bar (updates with resolvedActiveYear) — figures only, no colour bands ──
  const yearInsight = (() => {
    if (!resolvedActiveYear) return null;
    const r = results.find(res => res.year === resolvedActiveYear);
    const m = metricMap[resolvedActiveYear];
    if (!r || !m) return null;
    return {
      year: resolvedActiveYear,
      ti: r.summary?.totalIncome,
      ati: m.afterTaxIncome,
      etr: m.effectiveTaxRate,
      de: m.deductionEfficiency,
      tti: m.taxToIncome,
      tax: r.summary?.totalTax ?? null,
    };
  })();

  // ── Year-over-year facts under the year line (formerly the "Why engine", which assigned causes) ──
  const whyBullets = (() => {
    if (!resolvedActiveYear || !yearInsight) return [];
    const r = results.find(res => res.year === resolvedActiveYear);
    const m = metricMap[resolvedActiveYear];
    if (!r || !m) return [];

    const rPrior   = results.filter(res => res.year < resolvedActiveYear).sort((a, b) => b.year - a.year)[0] ?? null;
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
  })();

  // Year that has the highest total income, the highest effective tax rate AND the lowest (AGI − taxable income) ÷ total income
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
  const peakYearText = peakRiskYear
    ? `${peakRiskYear} has the highest total income, the highest effective tax rate and the lowest AGI − taxable income as a share of total income, of the years entered.`
    : null;

  // 1040-NR → 1040 change of form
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

  return (
    <>
      <style>{styles}</style>

      {/* Theme toggle */}
      <button
        onClick={toggleTheme}
        aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
        title={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
        className="tv-theme-toggle"
        style={{
          position: "fixed",
          top: "16px",
          right: "16px",
          zIndex: 9999,
          width: 36,
          height: 36,
          border: "1px solid var(--border)",
          borderRadius: "50%",
          background: "transparent",
          color: "var(--text)",
          fontSize: 16,
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          transition: "background 0.15s, border-color 0.15s",
        }}
        onMouseEnter={(e) => { e.currentTarget.style.background = "var(--card-hover-border)"; }}
        onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
      >
        {theme === "light" ? "🌙" : "☀️"}
      </button>

      {/* Print instruction modal */}
      {showPrintModal && (
        <div className="tv-print-modal-overlay" onClick={() => setShowPrintModal(false)}>
          <div className="tv-print-modal" onClick={e => e.stopPropagation()}>
            <h3>Before Printing</h3>
            <p>
              In the print dialog, set <strong>Headers and Footers</strong> to <strong>None</strong> (or Off) for a clean report without the URL and timestamp on every page.
            </p>
            <div className="tv-print-modal-actions">
              <button className="tv-wiz-back" onClick={() => setShowPrintModal(false)}>Cancel</button>
              <button className="tv-wiz-next" onClick={handleConfirmPrint}>Got it, Print</button>
            </div>
          </div>
        </div>
      )}

      <div className="tv-root">

        {/* ── Header (wizard only) ── */}
        {results.length === 0 && (
          <div className="tv-header">
            <div className="tv-logo"><span className="tv-logo-name">TAX<span className="tv-logo-mid">to</span>BOOK</span></div>
            <h1>
              <span className="tv-h1-line">Your Tax Return is</span>
              <span className="tv-h1-accent">Your Financial Story.</span>
            </h1>
            <p className="tv-subtitle">
              Free. No account. Numbers only.
              <br />
              Enter figures from your Form 1040 — no uploads, no SSN.
              <br />
              In under 5 minutes, get a bird's-eye view of your financial story.
            </p>
            <p style={{
              fontFamily: "var(--mono)", fontWeight: 700, fontSize: 15,
              color: "var(--accent)", marginTop: 10, letterSpacing: "0.02em",
              textShadow: "0 0 18px rgba(var(--accent-rgb),0.35)",
              textDecoration: "underline", textUnderlineOffset: 4, textDecorationColor: "rgba(var(--accent-rgb),0.35)",
            }}>
              Download your Financial Story Report.
            </p>

            <div className="tv-demo-case">
              <label htmlFor="tv-demo-select">Try a sample case ▾</label>
              <select
                id="tv-demo-select"
                value={selectedDemoCase}
                onChange={(e) => setSelectedDemoCase(e.target.value)}
              >
                {DEMO_CASES.map(c => (
                  <option key={c.id} value={c.id}>{c.label}</option>
                ))}
              </select>
              <button className="tv-demo-case-btn" onClick={() => loadDemoCase(selectedDemoCase)}>
                Preview &rarr;
              </button>
              {activeDemoCase && (
                <div className="tv-demo-case-summary">{activeDemoCase.summary}</div>
              )}
              {activeDemoCase?.note && (
                <div className="tv-demo-case-summary">{activeDemoCase.note}</div>
              )}
            </div>
          </div>
        )}

        {/* ── Data Entry Wizard ── */}
        {results.length === 0 && (
          <div className="tv-wiz">

            {/* Progress dots */}
            <div className="tv-wiz-progress">
              {[1, 2, 3].map(s => (
                <div key={s} className={`tv-wiz-dot${s === wizStep ? " active" : s < wizStep ? " done" : ""}`} />
              ))}
            </div>

            {/* Step 1 — Year selection */}
            {wizStep === 1 && (
              <>
                <div className="tv-wiz-step-title">Step 1 — Select Tax Years</div>
                <div className="tv-wiz-step-sub">Which years do you want to analyze? Select up to 5.</div>
                <div className="tv-wiz-year-grid">
                  {/* The five most recent tax years, plus any already-selected year outside that window
                      (a loaded demo keeps its pinned 2021–2025 years after the window moves on). */}
                  {[...new Set([...YEAR_OPTIONS, ...wizYears])].sort((a, b) => b - a).map(y => (
                    <button
                      key={y}
                      className={`tv-wiz-year-btn${wizYears.includes(y) ? " on" : ""}`}
                      onClick={() => toggleYear(y)}
                      disabled={!wizYears.includes(y) && wizYears.length >= 5}
                    >
                      {y}
                    </button>
                  ))}
                </div>
                <div className="tv-wiz-nav">
                  <button className="tv-wiz-next" disabled={wizYears.length === 0} onClick={() => { setWizStep(2); setWizActiveYear(wizYears[wizYears.length - 1]); window.history.pushState({ step: "2" }, "", "#step-2"); }}>
                    Next &rarr;
                  </button>
                </div>              </>
            )}

            {/* Step 2 — Form type per year */}
            {wizStep === 2 && (
              <>
                <div className="tv-wiz-step-title">Step 2 — Form Type</div>
                <div className="tv-wiz-step-sub">For each year, which form did you file?</div>
                {[...wizYears].sort((a, b) => b - a).map(y => (
                  <div key={y} className="tv-wiz-form-row">
                    <div className="tv-wiz-form-year">{y}</div>
                    <div className="tv-wiz-form-pick">
                      {["1040", "1040-NR"].map(ft => (
                        <button key={ft} className={(wizForms[y] ?? "1040") === ft ? "on" : ""}
                          onClick={() => setWizForms(prev => ({ ...prev, [y]: ft }))}
                        >
                          {ft}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
                <div className="tv-wiz-nav">
                  <button className="tv-wiz-back" onClick={() => window.history.back()}>&larr; Back</button>
                  <button className="tv-wiz-next" onClick={() => { setWizStep(3); window.history.pushState({ step: "3" }, "", "#step-3"); }}>Next &rarr;</button>
                </div>
              </>
            )}

            {/* Step 3 — Core field entry */}
            {wizStep === 3 && (() => {
              const y = wizActiveYear ?? wizYears[wizYears.length - 1];
              const formType = wizForms[y] ?? "1040";
              const d = wizData[y] ?? emptyYearData();
              const fields = getFieldsForForm(formType);
              return (
                <>
                  <div className="tv-wiz-step-title">Step 3 — Enter Your Numbers</div>
                  <div className="tv-wiz-step-sub">Type the dollar amounts from your {formType}. Fields marked * are required. {DISCLOSURES.accuracy}</div>

                  {/* Year tabs */}
                  <div className="tv-wiz-year-tab-bar">
                    {[...wizYears].sort((a, b) => b - a).map(yr => (
                      <button key={yr} className={`tv-wiz-year-tab${yr === y ? " active" : ""}`}
                        onClick={() => setWizActiveYear(yr)}>
                        {yr} <span style={{ fontSize: 13, color: "var(--muted)", marginLeft: 4 }}>{wizForms[yr] ?? "1040"}</span>
                      </button>
                    ))}
                  </div>

                  <div className="tv-wiz-fields">
                    <div className="tv-wiz-field-group">{formType} — {y}</div>
                    {fields.map(f => (
                      <div key={f.key} className="tv-wiz-field">
                        <div className="tv-wiz-line-badge">Line {f.lineCode(y)}</div>
                        <div className="tv-wiz-field-label">
                          <span className={`tv-wiz-field-name${f.required ? " tv-wiz-field-req" : ""}`}>{f.glossaryTip ? <Tip tip={f.glossaryTip}>{f.label}</Tip> : f.label}</span>
                          {(typeof f.hint === "function" ? f.hint(y) : f.hint) && (
                            <span className="tv-wiz-field-hint">· {typeof f.hint === "function" ? f.hint(y) : f.hint}</span>
                          )}
                        </div>
                        <input
                          className="tv-wiz-input"
                          type="text"
                          inputMode="decimal"
                          placeholder="0"
                          value={d[f.key] ?? ""}
                          onChange={e => setFieldVal(y, f.key, e.target.value)}
                          onBlur={e => handleBlur(y, f.key, e.target.value)}
                        />
                      </div>
                    ))}
                  </div>

                  {/* Cross-validation warnings */}
                  {wizWarnings.length > 0 && (
                    <div className="tv-wiz-warn">
                      {wizWarnings.map((w, i) => <div key={i}>{w}</div>)}
                    </div>
                  )}

                  <div className="tv-wiz-nav">
                    <button className="tv-wiz-back" onClick={() => window.history.back()}>&larr; Back</button>
                    <button className="tv-wiz-next" disabled={!canAnalyze} onClick={() => { runValidation(); handleAnalyze(); }}>
                      Analyze My Returns &rarr;
                    </button>
                  </div>
                </>
              );
            })()}

            <div className="tv-privacy" style={{ marginTop: 20 }}>
              🔒 {DISCLOSURES.privacy1} {DISCLOSURES.privacy2}
              <div style={{ marginTop: 8 }}>{DISCLOSURES.tool}</div>
            </div>
          </div>
        )}

        {/* ── Dashboard ── */}
        {results.length > 0 && (
          <div className="tv-dashboard">

            <button
              className="tv-edit-data-btn"
              onClick={() => window.history.back()}
            >
              ← Edit Data
            </button>

            {/* ── Year summary bar ── */}
            {["overview", "horizontal", "vertical"].includes(activeTab) && (
              <div className="tv-strategy-bar">
                <Tip tip="How this year's entered figures read at a glance">
                  <span className="tv-strategy-badge">Year Summary</span>
                </Tip>
                <div style={{ display: "flex", flexDirection: "column", gap: 6, flex: 1, minWidth: 0 }}>

                  {/* Dynamic — updates on chart hover. Figures only. */}
                  {yearInsight && (
                    <span key={yearInsight.year} className="tv-strategy-text tv-year-insight">
                      <strong>{yearInsight.year}</strong>
                      {" — "}
                      <Tip tip="How much income the return reports before adjustments and deductions — Total Income (1040 Line 9)">Total income</Tip>:{" "}
                      <strong>{$v(yearInsight.ti)}</strong>
                      {" · "}<Tip tip="How total income compares with total tax — Total Income − Total Tax (Line 24). Not take-home pay">Income after total tax</Tip>:{" "}
                      <strong>{$v(yearInsight.ati)}</strong>
                      {" · "}<Tip tip="How much tax the return shows in total — Total Tax (1040 Line 24)">Total tax</Tip>:{" "}
                      {yearInsight.tax === 0 ? (
                        // $0 total tax: one figure instead of two 0.0% rates
                        <strong>$0</strong>
                      ) : yearInsight.tti != null ? (
                        <>
                          {/* No growth rate available: the bar carries the year's dollar figures, so total tax is given in dollars too. */}
                          {!strategyPhase && <><strong>{fmtDollars(yearInsight.tax)}</strong>{" — "}</>}
                          <strong>{pf(yearInsight.tti)}</strong>
                          <span style={{ color: "var(--muted)", fontSize: 11 }}> of total income</span>
                          <span style={{ color: "var(--muted)" }}> ({yearInsight.etr != null ? `${pf(yearInsight.etr)} of taxable income` : "n/a of taxable income: taxable income is $0"})</span>
                        </>
                      ) : (
                        <>
                          <strong>{$v(yearInsight.tax)}</strong>
                          <span style={{ color: "var(--muted)" }}> (rate n/a: total income is not positive)</span>
                        </>
                      )}
                      {" · "}<Tip tip="How AGI compares with taxable income — (AGI − Taxable Income) ÷ Total Income">AGI − taxable income</Tip>:{" "}
                      {yearInsight.de != null
                        ? <><strong>{pf(yearInsight.de)}</strong><span style={{ color: "var(--muted)", fontSize: 11 }}> of total income</span></>
                        : <span style={{ color: "var(--muted)" }}>n/a (total income is not positive)</span>}
                    </span>
                  )}

                  {/* Year-over-year facts, keyed to animate on year change */}
                  {whyBullets.length > 0 && (
                    <div key={"why-" + resolvedActiveYear} className="tv-year-insight"
                      style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                      {whyBullets.map((b, i) => (
                        <span key={i} style={{ fontSize: 14, color: "rgba(var(--white-rgb),0.48)", lineHeight: 1.55 }}>
                          <span style={{ color: "var(--muted)", fontFamily: "var(--mono)", fontSize: 10, marginRight: 5 }}>→</span>
                          {b}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Static — multi-year income trend */}
                  {strategyPhase ? (
                  <span className="tv-strategy-text" style={{ color: "rgba(var(--white-rgb),0.5)", fontSize: 15 }}>
                    <Tip tip="How the multi-year change in total income is described — set only by the annualized growth rate">Income trend</Tip> over{" "}
                    <strong style={{ color: "rgba(var(--white-rgb),0.65)" }}>{strategyPhase.years} years</strong>:{" "}
                    <strong style={{ color: "rgba(var(--white-rgb),0.65)" }}>{strategyPhase.phase}</strong>
                    {_lowBase ? "" : <>{" "}({(strategyPhase.cagr * 100).toFixed(1)}% a year on average in {strategyPhase.basis})</>}.{" "}
                    {strategyPhase.note}
                  </span>
                  ) : (
                  // No growth rate can be computed: the year's figures above stay, and only the trend is n/a, with the reason.
                  <span className="tv-strategy-text" style={{ color: "rgba(var(--white-rgb),0.5)", fontSize: 15 }}>
                    <Tip tip="How the multi-year change in total income is described — set only by the annualized growth rate">Income trend</Tip>:{" "}
                    <strong style={{ color: "rgba(var(--white-rgb),0.65)" }}>n/a</strong> ({noTrendReason})
                  </span>
                  )}

                </div>
              </div>
            )}

            <div className="tv-dashboard-body">

            {/* Sidebar */}
            <div className="tv-sidebar">
              <div className="tv-sidebar-section">
                <div className="tv-sidebar-label">Trend Analysis</div>
                <div className="tv-sidebar-sub">select years to compare</div>
                {[...results].sort((a, b) => b.year - a.year).map(r => (
                  <div
                    key={r.year}
                    className={`tv-year-pill${selectedYears.includes(r.year) ? " on" : ""}`}
                    onClick={() => setSelectedYears(prev =>
                      prev.includes(r.year) ? prev.filter(y => y !== r.year) : [...prev, r.year]
                    )}
                  >
                    <div className="tv-year-dot" />
                    <span className="tv-year-pill-text">{r.year}</span>
                  </div>
                ))}
              </div>
              <div className="tv-sidebar-section">
                <div className="tv-sidebar-label">Year Snapshot</div>
                <div className="tv-sidebar-sub">select year to inspect</div>
                <select
                  className="tv-vpicker"
                  style={{ width: "100%", marginTop: 4 }}
                  value={verticalYear ?? ""}
                  onChange={e => setVerticalYear(Number(e.target.value))}
                >
                  {[...results].sort((a, b) => b.year - a.year).map(r => <option key={r.year} value={r.year}>{r.year}</option>)}
                </select>
              </div>
              <div className="tv-nav-section">
                {[
                  { id: "glossary",   icon: "❡", label: "Glossary"   },
                  { id: "overview",   icon: "◈", label: "Overview"   },
                  { id: "horizontal", icon: "↔", label: "Horizontal" },
                  { id: "vertical",   icon: "↕", label: "Vertical"   },
                  { id: "insights",   icon: "◉", label: "Insights"   },
                  { id: "caveats",    icon: "⚠", label: "Caveats"    },
                ].map(t => (
                  <button
                    key={t.id}
                    className={`tv-nav-btn${activeTab === t.id ? " active" : ""}`}
                    onClick={() => setActiveTab(t.id)}
                  >
                    <span className="tv-nav-icon">{t.icon}</span>
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Canvas */}
            <div className="tv-canvas">

              {/* Export */}
              <div className={`tv-canvas-top${["overview", "horizontal", "vertical"].includes(activeTab) ? "" : " tv-below-edit-btn"}`} style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 12, marginBottom: 4, flexWrap: "wrap" }}>
                <span style={{ fontFamily: "var(--mono)", fontSize: 12, color: "var(--muted)", letterSpacing: "0.02em" }}>
                  {DISCLOSURES.copy} Tip: In print dialog → Headers and Footers → set to None
                </span>
                <button className="tv-export-btn" onClick={handleExport}>
                  ↓ Download Full Report
                </button>
              </div>

              {/* Overview */}
              {activeTab === "overview" && (
                <>
                  <div className="tv-canvas-title">
                    Overview
                    <span style={{ color: "var(--muted)", fontSize: 13 }}>
                      {filteredResults.length} year{filteredResults.length !== 1 ? "s" : ""} selected
                    </span>
                  </div>
                  {filteredResults.length === 0 ? (
                    <div style={{ color: "var(--muted)", fontFamily: "var(--mono)", fontSize: 16, padding: 32, textAlign: "center" }}>
                      Select at least one year from the sidebar.
                    </div>
                  ) : (
                    <>
                    <div className="tv-metric-grid">
                      {filteredResults.map((r) => {
                        const m = metricMap[r.year];
                        return (
                          <div className="tv-metric-card" key={r.year}>
                            <div className="tv-metric-label">{r.year}</div>
                            <div className="tv-metric-value">{$v(r.summary?.totalIncome)}</div>
                            <div style={{ fontSize: 12, color: "var(--muted)", fontFamily: "var(--mono)", letterSpacing: "0.1em", marginTop: 2 }}>TOTAL INCOME</div>
                            <div style={{ marginTop: 12, display: "flex", flexDirection: "column", gap: 6 }}>
                              {[
                                { label: "Adjusted Gross Income",  val: $v(r.summary?.adjustedGrossIncome), color: "var(--text)" },
                                { label: "TOTAL TAX",  val: $v(r.summary?.totalTax),            color: "var(--danger)" },
                                { label: "AFTER TOTAL TAX", val: $v(m?.afterTaxIncome),         color: "var(--success)" },
                                { label: "TAX / INCOME", val: pf(m?.taxToIncome),               color: "var(--accent)" },
                              ].map(row => (
                                <div key={row.label} style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                  <span style={{ color: "var(--muted)", fontFamily: "var(--mono)", fontSize: 12, letterSpacing: "0.12em" }}>{row.label}</span>
                                  <span style={{ fontFamily: "var(--mono)", fontSize: 14, fontWeight: 700, color: row.color }}>{row.val}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    <div className="tv-metric-note" style={{ marginTop: 10 }}>AFTER TOTAL TAX = income after total tax: {NOTE_AFTER_TAX}</div>
                    </>
                  )}
                </>
              )}

              {/* Horizontal Analysis */}
              {activeTab === "horizontal" && (
                <>
                  <div className="tv-canvas-title">
                    Horizontal Analysis
                    <span style={{ color: "var(--muted)", fontSize: 13 }}>multi-year comparison</span>
                  </div>
                  {filteredResults.length < 2 ? (
                    <div style={{ color: "var(--muted)", fontFamily: "var(--mono)", fontSize: 16, padding: 32, textAlign: "center" }}>
                      Select 2 or more years from the sidebar to enable horizontal analysis.
                    </div>
                  ) : (
                    <>
                      {/* Income Sources — custom multi-year column layout (pure derived JSX, no recharts) */}
                      <div className="tv-chart-block">
                        <div className="tv-chart-label"><Tip tip="How each positive income source compares with the sum of the positive sources entered — losses are listed under the chart">Share of positive income sources entered</Tip></div>
                        <div className="tv-chart-box" style={{ padding: "16px 16px 12px" }}>
                          {(() => {
                            const MAX_BAR_PX = 200;
                            const _legend = [
                              { key: "wages",     name: "Wages",     color: cssVar("--chart-income") },
                              { key: "capGains",  name: "Cap Gains", color: cssVar("--chart-after-tax") },
                              { key: "dividends", name: "Dividends", color: cssVar("--chart-pie-3") },
                              { key: "interest",  name: "Interest",  color: cssVar("--chart-pie-4") },
                              { key: "other",     name: "Other",     color: cssVar("--chart-pie-5") },
                            ];
                            const _yearsData = filteredResults.map(r => {
                              const inc = r.income ?? {};
                              const rawAmts = [
                                { key: "wages",     amt: inc.wages ?? 0,            color: cssVar("--chart-income") },
                                { key: "capGains",  amt: inc.capitalGains ?? 0,     color: cssVar("--chart-after-tax") },
                                { key: "dividends", amt: inc.dividends ?? 0,        color: cssVar("--chart-pie-3") },
                                { key: "interest",  amt: inc.interest ?? 0,         color: cssVar("--chart-pie-4") },
                                { key: "other",     amt: inc.additionalIncome ?? 0, color: cssVar("--chart-pie-5") },
                              ];
                              const segs = rawAmts.map(s => ({ ...s, amt: Math.max(s.amt, 0) }));
                              const total = segs.reduce((s, x) => s + x.amt, 0);
                              // Negative components (e.g. a rental loss) are clipped to 0 above so the
                              // bar/composition % stay sane — but that means this bar's own total can
                              // silently diverge from the year's real reported total income. Surface
                              // that reconciliation instead of hiding it.
                              const lossTotal = rawAmts.reduce((s, x) => s + Math.max(-x.amt, 0), 0);
                              const reportedTotal = r.summary?.totalIncome ?? (total - lossTotal);
                              return { year: r.year, segs, total, lossTotal, reportedTotal };
                            });
                            const _maxTotal = Math.max(..._yearsData.map(d => d.total), 1);
                            return (
                              <>
                                <div className="tv-src-cols" style={{ display: "flex", justifyContent: "space-around", alignItems: "flex-end", gap: 24, paddingBottom: 8, overflowX: "auto" }}>
                                  {_yearsData.map(d => {
                                    const barHeight = (d.total / _maxTotal) * MAX_BAR_PX;
                                    const visibleText = d.segs.filter(s => s.amt >= 1000).sort((a, b) => b.amt - a.amt);
                                    return (
                                      <div key={d.year} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
                                        <div style={{ display: "flex", gap: 12, alignItems: "flex-end", height: MAX_BAR_PX }}>
                                          <div style={{ width: 40, height: MAX_BAR_PX, display: "flex", flexDirection: "column", justifyContent: "flex-end", alignItems: "center" }}>
                                            <div style={{ fontFamily: "var(--mono)", fontSize: 13, fontWeight: 600, color: "var(--text)", marginBottom: 4, whiteSpace: "nowrap" }}>
                                              ${Math.round(d.total/1000)}K <span style={{ color: "var(--muted)" }}>(100%)</span>
                                            </div>
                                            <div style={{ width: 40, height: barHeight, display: "flex", flexDirection: "column-reverse", borderRadius: 4, overflow: "hidden" }}>
                                              {d.segs.map(s => {
                                                const segH = d.total > 0 ? (s.amt / d.total) * barHeight : 0;
                                                return s.amt > 0 ? <div key={s.key} style={{ height: segH, background: s.color }} /> : null;
                                              })}
                                            </div>
                                          </div>
                                          <div style={{ display: "flex", flexDirection: "column", justifyContent: "flex-end", gap: 4 }}>
                                            {visibleText.map(s => {
                                              const share = d.total > 0 ? s.amt / d.total : 0;
                                              return (
                                                <div key={s.key} style={{ color: s.color, fontFamily: "var(--mono)", fontSize: 13, fontWeight: 600, whiteSpace: "nowrap" }}>
                                                  ${Math.round(s.amt/1000)}K ({sharePct(share, 0)})
                                                </div>
                                              );
                                            })}
                                          </div>
                                        </div>
                                        <div style={{ fontFamily: "var(--mono)", fontSize: 14, color: "var(--muted)" }}>{d.year}</div>
                                        <div style={{ fontFamily: "var(--mono)", fontSize: 10, color: "var(--muted)", whiteSpace: "nowrap" }}>
                                          entered total {$v(d.reportedTotal)}
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                                <div style={{ display: "flex", justifyContent: "center", gap: 20, fontFamily: "var(--mono)", fontSize: 13, marginTop: 12, flexWrap: "wrap" }}>
                                  {_legend.map(c => (
                                    <span key={c.key} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                                      <span style={{ width: 10, height: 10, background: c.color, display: "inline-block", borderRadius: 2 }} />
                                      <span style={{ color: c.color }}>{c.name}</span>
                                    </span>
                                  ))}
                                </div>
                                <div className="tv-comp-note">Bars show each positive source as a share of the positive sources entered. Losses are not included in these percentages.</div>
                                {filteredResults.flatMap(r => compositionLines(metricMap[r.year]?.composition, "chart").map(t => `${r.year} — ${t}`)).map((t, i) => (
                                  <div key={i} className="tv-comp-line">{t}</div>
                                ))}
                              </>
                            );
                          })()}
                        </div>
                      </div>

                      {/* KPI callout row */}
                      <div className="tv-metric-grid" style={{ marginBottom: 18 }}>
                        <div className="tv-metric-card">
                          <div className="tv-metric-label"><Tip tip={_lowBase ? "How a base year below $10K can distort growth percentages — rate suppressed for accuracy" : "How your total income changes over time from your first to latest year — (Last ÷ First)^(1/(n−1)) − 1"}>Income Growth Rate</Tip></div>
                          <div className="tv-metric-value" style={{ fontSize: 20, color: _lowBase || incomeCagr == null ? "var(--muted)" : incomeCagr >= 0 ? "var(--success)" : "var(--danger)" }}>
                            {_lowBase ? "n/a" : incomeCagr != null ? (incomeCagr >= 0 ? "+" : "") + pf(incomeCagr) : "n/a"}
                          </div>
                          <div style={{ fontSize: 13, color: "var(--muted)", fontFamily: "var(--mono)", marginTop: 4 }}>
                            {trendData[0]?.year} → {trendData[trendData.length - 1]?.year}
                          </div>
                          {(_lowBase || incomeCagr == null) && (
                            <div style={{ fontSize: 12, color: "var(--muted)", fontFamily: "var(--mono)", marginTop: 3, lineHeight: 1.4 }}>
                              {_lowBase ? "first year's total income is under $10,000" : "first or last year's total income is not positive"}
                            </div>
                          )}
                          {(() => {
                            if (!_lowBase || trendData.length < 3) return null;
                            const peakTd = trendData.reduce((a, b) => (b.totalIncome ?? 0) > (a.totalIncome ?? 0) ? b : a);
                            const lastTd = trendData[trendData.length - 1];
                            if (peakTd.year !== lastTd.year && (peakTd.totalIncome ?? 0) > (lastTd.totalIncome ?? 0) * 1.15) {
                              return <div style={{ fontSize: 12, color: "var(--muted)", fontFamily: "var(--mono)", marginTop: 3, lineHeight: 1.4 }}>
                                Highest total income in {peakTd.year}; lower in {lastTd.year}.
                              </div>;
                            }
                            return null;
                          })()}
                        </div>
                        <div className="tv-metric-card">
                          <div className="tv-metric-label"><Tip tip={_lowBase ? "How a base year below $10K can distort growth percentages — rate suppressed for accuracy" : "How your income after total tax (total income minus Line 24) changes from your first to latest year — (Last ÷ First)^(1/(n−1)) − 1"}>Growth in Income After Total Tax</Tip></div>
                          <div className="tv-metric-value" style={{ fontSize: 20, color: _lowBase || afterTaxCagr == null ? "var(--muted)" : afterTaxCagr >= 0 ? "var(--success)" : "var(--danger)" }}>
                            {_lowBase ? "n/a" : afterTaxCagr != null ? (afterTaxCagr >= 0 ? "+" : "") + pf(afterTaxCagr) : "n/a"}
                          </div>
                          <div style={{ fontSize: 13, color: "var(--muted)", fontFamily: "var(--mono)", marginTop: 4 }}>
                            {trendData[0]?.year} → {trendData[trendData.length - 1]?.year}
                          </div>
                          {(_lowBase || afterTaxCagr == null) && (
                            <div style={{ fontSize: 12, color: "var(--muted)", fontFamily: "var(--mono)", marginTop: 3, lineHeight: 1.4 }}>
                              {_lowBase ? "first year's total income is under $10,000" : "first or last year's income after total tax is not positive"}
                            </div>
                          )}
                        </div>
                        <div className="tv-metric-card">
                          <div className="tv-metric-label"><Tip tip="How your effective tax rate shifted from your first to most recent year — change in (Total Tax ÷ Taxable Income)">Effective Tax Rate Change</Tip></div>
                          <div className="tv-metric-value" style={{ fontSize: 20, color: taxRateDelta == null ? "var(--muted)" : "var(--text)" }}>
                            {taxRateDelta != null ? (taxRateDelta > 0 ? "+" : "") + (taxRateDelta * 100).toFixed(1) + " percentage points" : "n/a"}
                          </div>
                          <div style={{ fontSize: 13, color: "var(--muted)", fontFamily: "var(--mono)", marginTop: 4 }}>{taxRateDelta != null ? "first vs last year" : "taxable income is $0 in the first or last year"}</div>
                        </div>
                      </div>

                      {/* Total Income vs Income After Total Tax (line) */}
                      <div className="tv-chart-block">
                        <div className="tv-chart-label"><Tip tip="How total income compares with total income minus total tax (Line 24) each year">Total Income vs Income After Total Tax</Tip></div>
                        <div className="tv-metric-note" style={{ marginBottom: 6 }}>Income after total tax: {NOTE_AFTER_TAX}</div>
                        <div className="tv-chart-box" style={{ padding: "12px 4px 6px" }}>
                          <ResponsiveContainer width="100%" height={290}>
                            <LineChart data={hChartData} margin={narrow ? { top: 24, right: 22, bottom: 16, left: 0 } : { top: 24, right: 28, bottom: 16, left: 50 }} onMouseMove={onChartMove} onMouseLeave={onChartLeave}>
                              <CartesianGrid strokeDasharray="2 6" stroke={cssVar("--border")} strokeOpacity={0.7} vertical={false} />
                              <XAxis dataKey="year" axisLine={false} tickLine={false} tick={{ fill: "var(--muted)", fontFamily: "Space Mono, monospace", fontSize: 14 }} />
                              <YAxis axisLine={false} tickLine={false}
                                domain={[(dataMin) => Math.max(0, dataMin * 0.9), 'auto']}
                                tickFormatter={v => "$" + (Math.abs(v) >= 1_000_000 ? (v/1_000_000).toFixed(1)+"M" : (v/1000).toFixed(0)+"K")}
                                tick={{ fill: "var(--muted)", fontFamily: "Space Mono, monospace", fontSize: 14 }}
                                width={56}
                              />
                              <Legend iconType="plainline" wrapperStyle={{ fontFamily: "Space Mono, monospace", fontSize: 14, paddingTop: 10, color: "var(--muted)" }} />
                              <Line type="monotone" dataKey="totalIncome" stroke={cssVar("--chart-income")} strokeWidth={metricStroke("income", 2)}
                                dot={{ r: 3, fill: cssVar("--chart-income"), strokeWidth: 0 }} activeDot={{ r: 5, strokeWidth: 0 }} name="Total Income"
                                strokeOpacity={metricOpacity("income")} isAnimationActive={false}>
                                <LabelList dataKey="totalIncome" position="top" offset={8}
                                  formatter={(v) => "$" + (Math.abs(v) >= 1_000_000 ? (v/1_000_000).toFixed(1)+"M" : Math.round(v/1000)+"K")}
                                  fill={cssVar("--chart-income")} fontSize={11} fontFamily="Space Mono, monospace" isAnimationActive={false} />
                              </Line>
                              <Line type="monotone" dataKey="afterTax" stroke={cssVar("--chart-after-tax")} strokeWidth={metricStroke("afterTax", 2)}
                                dot={{ r: 3, fill: cssVar("--chart-after-tax"), strokeWidth: 0 }} activeDot={{ r: 5, strokeWidth: 0 }} name="Income After Total Tax"
                                strokeOpacity={metricOpacity("afterTax")} isAnimationActive={false}>
                                <LabelList dataKey="afterTax" position="bottom" offset={8}
                                  formatter={(v) => "$" + (Math.abs(v) >= 1_000_000 ? (v/1_000_000).toFixed(1)+"M" : Math.round(v/1000)+"K")}
                                  fill={cssVar("--chart-after-tax")} fontSize={11} fontFamily="Space Mono, monospace" isAnimationActive={false} />
                              </Line>
                            </LineChart>
                          </ResponsiveContainer>
                        </div>
                      </div>

                      {/* Tax Rate by Year (bar) */}
                      <div className="tv-chart-block">
                        <div className="tv-chart-label"><Tip tip="How total tax compares with total income and with taxable income each year">Tax Rate by Year</Tip></div>
                        <div className="tv-chart-box" style={{ padding: "12px 4px 6px" }}>
                          <ResponsiveContainer width="100%" height={180}>
                            <BarChart data={hChartData} margin={narrow ? { top: 24, right: 6, bottom: 4, left: 0 } : { top: 24, right: 28, bottom: 4, left: 8 }} barGap={narrow ? 2 : 16} barCategoryGap={narrow ? "12%" : "32%"} onMouseMove={onBarMove} onMouseLeave={onBarLeave}>
                              <CartesianGrid strokeDasharray="2 6" stroke={cssVar("--border")} strokeOpacity={0.7} vertical={false} />
                              <XAxis dataKey="year" axisLine={false} tickLine={false} tick={{ fill: "var(--muted)", fontFamily: "Space Mono, monospace", fontSize: 14 }} />
                              <YAxis axisLine={false} tickLine={false}
                                tickFormatter={v => v.toFixed(0) + "%"}
                                tick={{ fill: "var(--muted)", fontFamily: "Space Mono, monospace", fontSize: 14 }}
                                width={38}
                              />
                              <Legend iconType="square" wrapperStyle={{ fontFamily: "Space Mono, monospace", fontSize: 14, paddingTop: 10, color: "var(--muted)" }} />
                              <Bar dataKey="taxRate"          fill={cssVar("--chart-tax-ratio")} name="Tax / Income (total income)"      radius={[3,3,0,0]} isAnimationActive={false}>
                                {hChartData.map((entry) => (
                                  <Cell key={entry.year} fill={cssVar("--chart-tax-ratio")} fillOpacity={
                                    (barHoverYear && entry.year !== String(barHoverYear) ? 0.3 : 1) * metricOpacity("tax")
                                  } />
                                ))}
                                <LabelList dataKey="taxRate" position="top" offset={4}
                                  formatter={(v) => v == null ? "" : v.toFixed(1) + (narrow ? "" : "%")}
                                  fill={cssVar("--text")} fontSize={narrow ? 8 : 11} fontFamily="Space Mono, monospace" />
                              </Bar>
                              <Bar dataKey="effectiveTaxRate" fill={cssVar("--chart-effective-rate")} name="Effective Tax Rate (taxable income)" radius={[3,3,0,0]} isAnimationActive={false}>
                                {hChartData.map((entry) => (
                                  <Cell key={entry.year} fill={cssVar("--chart-effective-rate")} fillOpacity={
                                    (barHoverYear && entry.year !== String(barHoverYear) ? 0.3 : 1) * metricOpacity("etr")
                                  } />
                                ))}
                                <LabelList dataKey="effectiveTaxRate" position="top" offset={4}
                                  formatter={(v) => v == null ? "" : v.toFixed(1) + (narrow ? "" : "%")}
                                  fill={cssVar("--text")} fontSize={narrow ? 8 : 11} fontFamily="Space Mono, monospace" />
                              </Bar>
                            </BarChart>
                          </ResponsiveContainer>
                          <div className="tv-chart-tips" style={{ display: "flex", gap: 16, fontFamily: "var(--mono)", fontSize: 14, color: "var(--muted)", marginTop: 8, justifyContent: "center" }}>
                            <Tip tip="How total tax compares with taxable income — Total Tax ÷ Taxable Income">Effective Tax Rate (taxable income) ?</Tip>
                            <Tip tip="How total tax compares with total income — Total Tax ÷ Total Income (before deductions)">Tax / Income (total income) ?</Tip>
                          </div>
                        </div>
                      </div>

                      {/* Trend narrative */}
                      {overriddenInsights.length > 0 && (
                        <div className="tv-iblock">
                          <div className="tv-iblock-title">Trend Narrative</div>
                          {overriddenInsights.map((t, i) => (
                            <p key={i}
                              className={activeMetric ? (t.metric === activeMetric ? "tv-insight-active" : "tv-insight-dim") : ""}
                              onMouseEnter={() => setActiveMetric(t.metric)}
                              onMouseLeave={() => setActiveMetric(null)}
                            >{t.text}</p>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </>
              )}

              {/* Vertical Analysis */}
              {activeTab === "vertical" && (
                <>
                  <div className="tv-canvas-title">
                    Vertical Analysis — {verticalYear ?? "—"}
                    <span style={{ color: "var(--muted)", fontSize: 13 }}>income and tax structure</span>
                  </div>
                  {vResult && vMetric ? (
                    <>
                      {/* Two-column: pie + ratios */}
                      <div className="tv-v-grid">
                        {/* Income Composition Donut */}
                        <div>
                          <div className="tv-chart-block" style={{ marginBottom: 0 }}>
                            <div className="tv-chart-label"><Tip tip="How each positive income source compares with the sum of the positive sources entered — losses are listed under the chart">Share of positive income sources entered</Tip></div>
                            <div className="tv-chart-box" style={{ padding: "10px 6px 6px" }}>
                              {vPieData.length > 0 ? (
                                <>
                                  <ResponsiveContainer width="100%" height={200}>
                                    <PieChart>
                                      <Pie
                                        data={vPieData}
                                        cx="50%"
                                        cy="50%"
                                        innerRadius={52}
                                        outerRadius={82}
                                        paddingAngle={2}
                                        dataKey="value"
                                      >
                                        {vPieData.map((entry, idx) => (
                                          <Cell key={entry.name} fill={getPieColors()[idx % 5]} />
                                        ))}
                                      </Pie>
                                      <Tooltip
                                        contentStyle={{ background: "var(--surface-tooltip)", border: "1px solid var(--border)", borderRadius: 6, fontFamily: "Space Mono, monospace", fontSize: 14, padding: "8px 12px" }}
                                        formatter={(v, name) => [v == null ? "—" : v.toFixed(1) + "%", name]}
                                        labelStyle={{ display: "none" }}
                                        itemStyle={{ color: "var(--muted)" }}
                                      />
                                    </PieChart>
                                  </ResponsiveContainer>
                                  <div style={{ display: "flex", flexWrap: "wrap", gap: "6px 14px", justifyContent: "center", marginTop: 6 }}>
                                    {vPieData.map((d, idx) => (
                                      <span key={d.name} style={{ fontFamily: "Space Mono, monospace", fontSize: 14, color: d.value > 0 ? getPieColors()[idx % 5] : "#3a4250" }}>
                                        ■ {d.name} {d.name === "Cap Gains" && vCapLoss ? "net loss" : sharePct(d.share)}
                                      </span>
                                    ))}
                                  </div>
                                  <div className="tv-comp-note">Losses are not included in these percentages.</div>
                                  {compositionLines(vMetric.composition, "chart").map((t, i) => (
                                    <div key={i} className="tv-comp-line">{t}</div>
                                  ))}
                                </>
                              ) : (
                                <div style={{ color: "var(--muted)", fontFamily: "var(--mono)", fontSize: 16, textAlign: "center", padding: 24 }}>
                                  No income breakdown data
                                </div>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Income and tax summary table */}
                        <div>
                          <div className="tv-chart-block" style={{ marginBottom: 0 }}>
                            <div className="tv-chart-label"><Tip tip="How your income flows from what you earn to what gets taxed to what you keep">Income & Tax Summary</Tip></div>
                            <div className="tv-chart-box" style={{ padding: 0 }}>
                              <table className="tv-ratio-table" style={{ width: "100%" }}>
                                <tbody>
                                  {[
                                    { label: "Total Income",         val: $v(vResult.summary?.totalIncome),           accent: false, tip: null },
                                    { label: "Adjusted Gross Income", val: $v(vResult.summary?.adjustedGrossIncome),   accent: false, tip: "How total income is reduced by adjustments to income — Total Income − Adjustments" },
                                    { label: "Taxable Income",       val: $v(vResult.summary?.taxableIncome),         accent: false, tip: "How much income is subject to tax — AGI − Deductions, not below zero" },
                                    { label: "Total Tax",            val: $v(vResult.summary?.totalTax),              accent: false, tip: null },
                                    { label: "Income After Total Tax", val: $v(vMetric.afterTaxIncome),               accent: true,  tip: "How total income compares with total tax — Total Income − Total Tax (Line 24)" },
                                    { label: "Adjusted Gross / Total", val: pfWhy(vMetric.agiRatio, "totalIncome"),   accent: false, tip: "How AGI compares with total income — AGI ÷ Total Income" },
                                    { label: "Taxable / Adjusted Gross", val: pfWhy(vMetric.taxableRatio, "agi"),     accent: false, tip: "How taxable income compares with AGI — Taxable Income ÷ AGI" },
                                    { label: "Effective Tax Rate",   val: pfWhy(vMetric.effectiveTaxRate, "taxable"), accent: false, tip: "How total tax compares with taxable income — Total Tax ÷ Taxable Income" },
                                    { label: "Income After Total Tax ÷ Total Income", val: pfWhy(vMetric.afterTaxMargin, "totalIncome"), accent: true, tip: "How income after total tax compares with total income — (Total Income − Total Tax) ÷ Total Income" },
                                    { label: "AGI − Taxable Income (% of total income)", val: pfWhy(vMetric.deductionEfficiency, "totalIncome"), accent: false, tip: "How AGI compares with taxable income — (AGI − Taxable Income) ÷ Total Income. Adjustments to income such as IRA or HSA contributions are subtracted before AGI and are not part of it" },
                                  ].map(row => (
                                    <tr key={row.label}>
                                      <td>{row.tip ? <Tip tip={row.tip}>{row.label}</Tip> : row.label}</td>
                                      <td style={{ color: row.accent ? "var(--success)" : "var(--accent2)" }}>{row.val}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                              <div className="tv-metric-note" style={{ padding: "8px 12px" }}>Income after total tax: {NOTE_AFTER_TAX} {DISCLOSURES.line24}</div>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Insight signals */}
                      {vMetric.insights && (
                        <div className="tv-iblock" style={{ marginTop: 20 }}>
                          <div className="tv-iblock-title">{vResult.year} Summary</div>
                          {vMetric.insights.summary?.map((s, i) => (
                            <p key={i}
                              className={activeMetric ? (s.metric === activeMetric ? "tv-insight-active" : "tv-insight-dim") : ""}
                              onMouseEnter={() => s.metric && setActiveMetric(s.metric)}
                              onMouseLeave={() => setActiveMetric(null)}
                            >{s.text}</p>
                          ))}
                          <div className="tv-signal-row">
                            {Object.entries(vMetric.insights.signals).map(([key, sig]) =>
                              sig ? <span key={key} className="tv-signal info">{sig.label}</span> : null
                            )}
                          </div>
                        </div>
                      )}

                      {/* Analysis Insight Engine */}
                      {vInsights.length > 0 && (
                        <div className="tv-insight-row">
                          <div className="tv-insight-row-title">Analysis Insight Engine</div>
                          {vInsights.map((parts, i) => (
                            <div key={i} className="tv-insight-sentence">
                              <span className="tv-insight-bullet">→</span>
                              <span>
                                {parts.map((p, j) =>
                                  p.accent
                                    ? <span key={j} className="tv-insight-num">{p.text}</span>
                                    : <span key={j}>{p.text}</span>
                                )}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  ) : (
                    <div style={{ color: "var(--muted)", fontFamily: "var(--mono)", fontSize: 16, padding: 32, textAlign: "center" }}>
                      No data available for selected year.
                    </div>
                  )}
                </>
              )}

              {/* Insights */}
              {activeTab === "insights" && (
                <>
                  <div className="tv-canvas-title">
                    Insights
                    <span style={{ color: "var(--muted)", fontSize: 13 }}>observations from the figures you entered</span>
                  </div>
                  <div className="tv-insights-panel">
                    {overriddenInsights.length > 0 && (
                      <div className="tv-iblock">
                        <div className="tv-iblock-title">Multi-Year Trend</div>
                        {overriddenInsights.map((t, i) => (
                          <p key={i}
                            className={activeMetric ? (t.metric === activeMetric ? "tv-insight-active" : "tv-insight-dim") : ""}
                            onMouseEnter={() => setActiveMetric(t.metric)}
                            onMouseLeave={() => setActiveMetric(null)}
                          >{t.text}</p>
                        ))}
                        {nrTransitionYear && (
                          <p style={{ color: "var(--accent)" }}>
                            {nrTransitionText}
                          </p>
                        )}
                      </div>
                    )}
                    {filteredResults.length === 0 ? (
                      <div style={{ color: "var(--muted)", fontFamily: "var(--mono)", fontSize: 16, padding: 32, textAlign: "center" }}>
                        Select years from the sidebar to view insights.
                      </div>
                    ) : filteredResults.map((r) => {
                      const m = metricMap[r.year];
                      if (!m?.insights) return null;
                      return (
                        <div
                          className="tv-iblock"
                          key={r.year}
                        >
                          <div className="tv-iblock-title">{r.year} Analysis</div>
                          {m.insights.summary?.map((s, i) => (
                            <p key={i}
                              className={activeMetric ? (s.metric === activeMetric ? "tv-insight-active" : "tv-insight-dim") : ""}
                              onMouseEnter={() => s.metric && setActiveMetric(s.metric)}
                              onMouseLeave={() => setActiveMetric(null)}
                            >{s.text}</p>
                          ))}
                          {peakRiskYear === r.year && (
                            <p style={{ color: "var(--danger)", fontSize: 15 }}>
                              {peakYearText}
                            </p>
                          )}
                          {nrTransitionYear === r.year && (
                            <p style={{ color: "var(--accent)", fontSize: 15 }}>
                              {nrTransitionText}
                            </p>
                          )}
                          <div className="tv-signal-row">
                            {Object.entries(m.insights.signals).map(([key, sig]) =>
                              sig ? <span key={key} className="tv-signal info">{sig.label}</span> : null
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}

              {/* Glossary */}
              {activeTab === "glossary" && (
                <>
                  <div className="tv-canvas-title">
                    Glossary
                    <span style={{ color: "var(--muted)", fontSize: 13 }}>plain-English definitions for every term</span>
                  </div>
                  <input
                    className="tv-glossary-search"
                    type="text"
                    placeholder="Search terms…"
                    value={glossarySearch}
                    onChange={e => setGlossarySearch(e.target.value)}
                  />
                  {["INCOME", "TAX", "DEDUCTION", "GROWTH", "APP-SPECIFIC"].map(cat => {
                    const items = GLOSSARY_TERMS.filter(t =>
                      t.category === cat &&
                      (!glossarySearch || t.term.toLowerCase().includes(glossarySearch.toLowerCase()))
                    );
                    if (items.length === 0) return null;
                    return (
                      <div key={cat} className="tv-glossary-section">
                        <div className="tv-glossary-cat-header">{cat}</div>
                        <div className="tv-glossary-grid">
                          {items.map(renderGlossaryCard)}
                        </div>
                      </div>
                    );
                  })}
                </>
              )}

              {/* Caveats */}
              {activeTab === "caveats" && (
                <>
                  <div className="tv-canvas-title">
                    Caveats
                    <span style={{ color: "var(--muted)", fontSize: 13 }}>what this report does not capture</span>
                  </div>
                  <div className="tv-iblock" style={{ borderColor: "var(--border)" }}>
                    <div className="tv-iblock-title">Caveats</div>
                    <p style={{ color: "var(--muted)", fontSize: 15, marginBottom: 14, lineHeight: 1.7 }}>
                      Your tax return (Form 1040) shows what was taxed — not your full financial picture. {DISCLOSURES.netWorth} Here are a few things it doesn't fully capture:
                    </p>
                    {CAVEAT_ITEMS.map((item, i) => (
                      <div key={i} style={{ marginBottom: 10 }}>
                        <p style={{ fontWeight: 700, fontSize: 15, color: "var(--text)", marginBottom: 2 }}>{i + 1}. {item.title}</p>
                        <p style={{ fontSize: 15, color: "rgba(var(--white-rgb),0.6)", lineHeight: 1.65, paddingLeft: 16 }}>{item.text}</p>
                      </div>
                    ))}
                    <div className="tv-iblock-title" style={{ marginTop: 18 }}>About this tool</div>
                    {ABOUT_ITEMS.map((item, i) => (
                      <div key={i} style={{ marginBottom: 10 }}>
                        <p style={{ fontWeight: 700, fontSize: 15, color: "var(--text)", marginBottom: 2 }}>{item.title}</p>
                        <p style={{ fontSize: 15, color: "rgba(var(--white-rgb),0.6)", lineHeight: 1.65, paddingLeft: 16 }}>{item.text}</p>
                      </div>
                    ))}
                    <p style={{ color: "var(--accent)", fontSize: 17, textAlign: "center", marginTop: 16, fontFamily: "var(--mono)", fontWeight: 500 }}>
                      Think of this as a snapshot — not the full story of your finances.
                    </p>
                    <p style={{ fontSize: 13, color: "var(--muted)", textAlign: "center", marginTop: 10, borderTop: "1px solid var(--border)", paddingTop: 10, lineHeight: 1.6 }}>
                      Based on the figures you entered.<br />It is not financial or tax advice.
                    </p>
                  </div>
                </>
              )}

            </div>
            </div>{/* tv-dashboard-body */}
            <div className="tv-privacy-footer">
              🔒 {DISCLOSURES.footer}
            </div>
          </div>
        )}

        {/* ── Print Report — 4-page restructured layout ── */}
        {results.length > 0 && (() => {
          // Pre-compute the report's sentences. Every sentence restates entered figures or a ratio of
          // them; none gives a cause or a recommendation. Values come from metricMap (no recalculation).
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

          // Prose summary for page 1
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

          // Income trend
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
            // A prior-year income <= 0 has no meaningful % change — that step prints "n/a".
            if (incs.length >= 3) { const yoy = incs.slice(1).map((v, i) => `${_sorted[i].year}→${_sorted[i+1].year}: ${incs[i] > 0 ? ((v - incs[i]) / incs[i] * 100).toFixed(0) + "%" : "n/a"}`).join("; "); _incomeBullets.push(`Year-over-year: ${yoy}.`); }
          } else if (_first.summary?.totalIncome != null) _incomeBullets.push(`Total income: ${_fmtD(_first.summary.totalIncome)}.`);

          // Total tax and effective tax rate
          if (_multi) {
            const etrVals = _sorted.map(r => ({ y: r.year, e: metricMap[r.year]?.effectiveTaxRate })).filter(x => x.e != null);
            if (etrVals.length >= 2) _taxBullets.push(`Effective tax rate: ${_fmtP(etrVals[0].e)} (${etrVals[0].y}) → ${_fmtP(etrVals[etrVals.length-1].e)} (${etrVals[etrVals.length-1].y}).`);
            const ft = _first.summary?.totalTax, lt = _last.summary?.totalTax;
            if (ft != null && lt != null) _taxBullets.push(`Total tax: ${_fmtD(ft)} (${_first.year}) → ${_fmtD(lt)} (${_last.year})${ft > 0 ? `, ${changeText(pctChange(ft, lt))}` : ""}.`);
          } else if (_first.summary?.totalTax === 0) _taxBullets.push("Total tax: $0."); // single year, $0 tax: dollars instead of a 0.0% rate
          else if (_mFirst?.effectiveTaxRate != null) _taxBullets.push(`Effective tax rate: ${_fmtP(_mFirst.effectiveTaxRate)}.`);
          else _taxBullets.push("Effective tax rate: n/a (taxable income is $0).");

          // Change in income, total tax and income after total tax (dollars, first → last year)
          if (_multi) {
            const fi = _first.summary?.totalIncome, li = _last.summary?.totalIncome, ft = _first.summary?.totalTax, lt = _last.summary?.totalTax;
            if (fi != null && li != null && ft != null && lt != null) {
              _changeBullets.push(`Over ${_span}: total income ${_signedD(li - fi)}, total tax ${_signedD(lt - ft)}, income after total tax ${_signedD((li - lt) - (fi - ft))}.`);
            }
            if (_mFirst?.afterTaxMargin != null && _mLast?.afterTaxMargin != null) _changeBullets.push(`Income after total tax ÷ total income: ${_fmtP(_mFirst.afterTaxMargin)} (${_first.year}) → ${_fmtP(_mLast.afterTaxMargin)} (${_last.year}).`);
          }

          // Income after total tax
          if (_multi) {
            if (_mFirst?.afterTaxIncome != null && _mLast?.afterTaxIncome != null) _afterTaxBullets.push(`Income after total tax: ${_fmtD(_mFirst.afterTaxIncome)} (${_first.year}) → ${_fmtD(_mLast.afterTaxIncome)} (${_last.year}).`);
            if (_mLast?.afterTaxMargin != null) _afterTaxBullets.push(`${_last.year}: income after total tax is ${_fmtP(_mLast.afterTaxMargin)} of total income.`);
          } else if (_mFirst?.afterTaxIncome != null) _afterTaxBullets.push(`Income after total tax: ${_fmtD(_mFirst.afterTaxIncome)}, which is ${_fmtP(_mFirst.afterTaxMargin)} of total income.`);

          // Income sources (shares of the positive components entered — same figures as the charts)
          {
            const wL = _mLast?.incomeBreakdown?.wagesPct;
            const wF = _mFirst?.incomeBreakdown?.wagesPct;
            if (wL != null) _compBullets.push(`${_last.year}: ${sharePct(wL)} of the positive income sources entered are W-2 wages.`);
            if (_multi && wF != null && wL != null && Math.abs(wL - wF) > 0.05) _compBullets.push(`W-2 wage share of the positive income sources entered: ${sharePct(wF)} (${_first.year}) → ${sharePct(wL)} (${_last.year}).`);
            for (const t of compositionLines(_mLast?.composition, "print")) _compBullets.push(`${_last.year} — ${t}.`);
          }

          // AGI minus taxable income
          if (_mLast?.deductionEfficiency != null) _dedBullets.push(`${_last.year}: AGI − taxable income is ${_fmtP(_mLast.deductionEfficiency)} of total income.`);
          if (_multi && _mFirst?.deductionEfficiency != null && _mLast?.deductionEfficiency != null && Math.abs(_mLast.deductionEfficiency - _mFirst.deductionEfficiency) > 0.03) _dedBullets.push(`AGI − taxable income (% of total income): ${_fmtP(_mFirst.deductionEfficiency)} (${_first.year}) → ${_fmtP(_mLast.deductionEfficiency)} (${_last.year}).`);

          // About total tax
          {
            const _zeroYrs = _sorted.filter(r => r.summary?.totalTax === 0).length;
            if (_zeroYrs > 0) _noteBullets.push(`Total tax (Line 24) was $0 in ${_zeroYrs} of ${_sorted.length} year${_sorted.length !== 1 ? "s" : ""}.`);
            _noteBullets.push(DISCLOSURES.line24 + " It does not include refundable credits or tax withheld; those are reported as payments.");
          }

          const _deepSections = [
            { title: "Total Income by Year", items: _incomeBullets },
            { title: "Total Tax and Effective Tax Rate", items: _taxBullets },
            { title: "Change in Income and Total Tax", items: _changeBullets },
            { title: "Income After Total Tax", items: _afterTaxBullets },
            { title: "Share of Positive Income Sources Entered", items: _compBullets },
            { title: "AGI − Taxable Income (% of total income)", items: _dedBullets },
            { title: "About Total Tax (Line 24)", items: _noteBullets },
          ].filter(s => s.items.length > 0);

          return (
          <div className="tv-print-report">

            {/* ════════════ PAGE 1 — EXECUTIVE SUMMARY ════════════ */}
            <div className="tv-pr-header">
              <div className="tv-pr-logo">TAX<span className="tv-pr-logo-mid">to</span>BOOK</div>
              <div className="tv-pr-title">Financial Story Report</div>
              <div className="tv-pr-subtitle">
                {trendData.length > 0 && `Tax years ${trendData[0].year}–${trendData[trendData.length - 1].year}`}
                {" · "}Generated {new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}
              </div>
            </div>

            {/* One-line description of the report (no headline, no tags) */}
            <div className="tv-pr-position">
              <div className="tv-pr-position-explain">{_explain}</div>
            </div>

            {/* 2x2 KPI grid */}
            {_latestR && _latestM && (
              <div className="tv-pr-section">
                <div className="tv-pr-kpi-grid">
                  {[
                    { label: "Total Income", value: $v(_latestR.summary?.totalIncome) },
                    { label: "Income After Total Tax", value: $v(_latestM.afterTaxIncome) },
                    _zeroTaxLatest
                      ? { label: "Total Tax", value: "$0" }
                      : { label: "Effective Tax Rate", value: pf(_latestM.effectiveTaxRate) },
                    { label: "Income After Total Tax ÷ Total Income", value: pf(_latestM.afterTaxMargin) },
                  ].map(k => (
                    <div className="tv-pr-kpi-box" key={k.label}>
                      <div className="tv-pr-kpi-label">{k.label}</div>
                      <div className="tv-pr-kpi-value">{k.value}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="tv-pr-insight-text" style={{ fontSize: "9pt", color: "#555", marginBottom: "6pt", lineHeight: 1.6 }}>
              Income after total tax: {NOTE_AFTER_TAX}
            </div>

            {/* Dual tax rate clarification */}
            {_zeroTaxLatest && (
              <div className="tv-pr-insight-text" style={{ fontSize: "9pt", color: "#555", marginBottom: "10pt", lineHeight: 1.6 }}>
                Total tax (Line 24) is $0 for {_latestR.year}, so total tax is 0% of both taxable income and total income.
              </div>
            )}
            {!_zeroTaxLatest && _latestM?.effectiveTaxRate != null && _latestM?.taxToIncome != null && (
              <div className="tv-pr-insight-text" style={{ fontSize: "9pt", color: "#555", marginBottom: "10pt", lineHeight: 1.6 }}>
                Effective Tax Rate ({(_latestM.effectiveTaxRate * 100).toFixed(1)}%) is total tax divided by taxable income.
                Tax / Total Income ({(_latestM.taxToIncome * 100).toFixed(1)}%) is total tax divided by total income.
              </div>
            )}
            {!_zeroTaxLatest && _latestM && _latestM.effectiveTaxRate == null && (
              <div className="tv-pr-insight-text" style={{ fontSize: "9pt", color: "#555", marginBottom: "10pt", lineHeight: 1.6 }}>
                Effective Tax Rate is n/a for {_latestR?.year}: taxable income is $0, so total tax cannot be divided by it.
              </div>
            )}

            {/* Income trend badge */}
            {strategyPhase && <div className="tv-pr-phase-badge">{strategyPhase.phase}</div>}

            {/* Prose summary */}
            {_proseParts.length > 0 && <div className="tv-pr-prose">{_proseParts.join(" ")}</div>}

            {_lb && <div style={{ fontSize: "8pt", color: "#888", paddingTop: "6pt", borderTop: "1pt solid #ddd", lineHeight: 1.5, marginBottom: "8pt" }}>* {trendData[0]?.year} total income ${Math.round(trendData[0]?.totalIncome ?? 0).toLocaleString()} is below $10,000, so percentage growth rates are not shown.</div>}

            {/* ════════════ HORIZONTAL ANALYSIS (continues on same page) ════════════ */}
            <div className="tv-pr-section-title" style={{ fontSize: "10pt", marginBottom: "16pt" }}>How Your Numbers Have Changed Over Time</div>

            {/* Multi-Year Table */}
            {_multi && (
              <div className="tv-pr-section">
                <div className="tv-pr-section-title">Multi-Year Summary</div>
                <table className="tv-pr-table">
                  <thead><tr>{["Year", "Total Income", "After Total Tax", "Tax / Income", "Eff. Tax Rate", "AGI − Taxable (% of total income)"].map(h => <th key={h}>{h}</th>)}</tr></thead>
                  <tbody>
                    {[...results].sort((a, b) => b.year - a.year).map(r => { const m = metricMap[r.year]; return (
                      <tr key={r.year}>
                        <td>{r.year}</td>
                        <td>{$v(r.summary?.totalIncome)}</td>
                        <td>{$v(m?.afterTaxIncome)}</td>
                        <td>{pf(m?.taxToIncome)}</td>
                        <td>{pf(m?.effectiveTaxRate)}</td>
                        <td>{pf(m?.deductionEfficiency)}</td>
                      </tr>); })}
                  </tbody>
                </table>
                {(incomeCagr != null || afterTaxCagr != null || taxRateDelta != null) && (
                  <div className="tv-pr-trend-row">
                    {incomeCagr != null && <div className="tv-pr-trend-kpi"><div className="tv-pr-trend-label">Income Growth (annualized)</div><div className="tv-pr-trend-value">{_lowBase ? "n/a*" : (incomeCagr >= 0 ? "+" : "") + pf(incomeCagr)}</div></div>}
                    {afterTaxCagr != null && <div className="tv-pr-trend-kpi"><div className="tv-pr-trend-label">Growth in Income After Total Tax (annualized)</div><div className="tv-pr-trend-value">{_lowBase ? "n/a*" : (afterTaxCagr >= 0 ? "+" : "") + pf(afterTaxCagr)}</div></div>}
                    {taxRateDelta != null && <div className="tv-pr-trend-kpi"><div className="tv-pr-trend-label">Tax Rate Shift (first→last)</div><div className="tv-pr-trend-value">{taxRateDelta > 0 ? "+" : ""}{(taxRateDelta * 100).toFixed(1)}pp</div></div>}
                  </div>
                )}
              </div>
            )}

            {/* Labeled trend narrative */}
            {overriddenInsights.length > 0 && (
              <div className="tv-pr-section">
                <div className="tv-pr-section-title">Trend Narrative</div>
                {overriddenInsights.map((t, i) => {
                  const labelMap = { income: "Income:", afterTax: "After Total Tax:", tax: "Total Tax:" };
                  return (
                    <div className="tv-pr-trend-bullet" key={i}>
                      <span className="tv-pr-trend-bullet-label">{labelMap[t.metric] ?? "Insight:"}</span>
                      {t.text}
                    </div>
                  );
                })}
                {nrTransitionYear && (
                  <div className="tv-pr-trend-bullet">
                    <span className="tv-pr-trend-bullet-label">Form:</span>
                    {nrTransitionText}
                  </div>
                )}
              </div>
            )}

            {/* ════════════ PAGE 3 — VERTICAL ANALYSIS ════════════ */}
            <div className="tv-pr-section-title" style={{ fontSize: "10pt", marginBottom: "16pt" }}>Year-by-Year Deep Dive</div>

            {[...results].sort((a, b) => b.year - a.year).map(r => {
              const m = metricMap[r.year];
              if (!m) return null;
              const comp = m.composition;

              return (
                <div className="tv-pr-year-block" key={r.year}>
                  <div className="tv-pr-year-header">{r.year}</div>
                  <div className="tv-pr-year-cols">
                    {/* Left: Income composition */}
                    <div>
                      <div className="tv-pr-year-col-title">Share of positive income sources entered</div>
                      {(comp?.parts ?? []).map(p => (
                        <div className="tv-pr-year-row" key={p.key}>
                          <span className="tv-pr-year-row-label">{p.label}</span>
                          <span className="tv-pr-year-row-val">{p.amount < 0 ? "loss (listed below)" : sharePct(p.share)}</span>
                        </div>
                      ))}
                      {compositionLines(comp, "print").map((t, i) => (
                        <div key={i} style={{ fontSize: "8pt", color: "#444", lineHeight: 1.5, marginTop: "2pt" }}>{t}</div>
                      ))}
                    </div>
                    {/* Right: Key ratios */}
                    <div>
                      <div className="tv-pr-year-col-title">Key Ratios</div>
                      {[
                        { l: "AGI / Total Income", v: pf(m.agiRatio) },
                        { l: "Taxable / AGI", v: pf(m.taxableRatio) },
                        { l: "Eff. Tax Rate", v: pf(m.effectiveTaxRate) },
                        { l: "Income After Total Tax ÷ Total Income", v: pf(m.afterTaxMargin) },
                        { l: "AGI − Taxable (% of total income)", v: pf(m.deductionEfficiency) },
                      ].map(row => (
                        <div className="tv-pr-year-row" key={row.l}>
                          <span className="tv-pr-year-row-label">{row.l}</span>
                          <span className="tv-pr-year-row-val">{row.v}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  {/* Insights for this year */}
                  {m.insights?.summary?.map((s, i) => (
                    <div className="tv-pr-callout" key={i}>{s.text}</div>
                  ))}
                  {m.insights && (
                    <div style={{ marginTop: "6pt" }}>
                      {Object.entries(m.insights.signals).map(([key, sig]) =>
                        sig ? <span key={key} className="tv-pr-signal info">{sig.label}</span> : null
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            {/* ════════════ PAGE 4 — STRATEGIC ASSESSMENT + DEEP ANALYSIS ════════════ */}
            {/* Strategic Assessment */}
            {strategyPhase && (
              <div className="tv-pr-section">
                <div className="tv-pr-section-title">Income Trend</div>
                <div className="tv-pr-trend-row" style={{ marginTop: 0, marginBottom: "10pt" }}>
                  <div className="tv-pr-trend-kpi"><div className="tv-pr-trend-label">Descriptor</div><div className="tv-pr-trend-value">{strategyPhase.phase}</div></div>
                  <div className="tv-pr-trend-kpi"><div className="tv-pr-trend-label">Growth Rate (annualized)</div><div className="tv-pr-trend-value">{_lowBase ? "n/a*" : (strategyPhase.cagr * 100).toFixed(1) + "%"}</div></div>
                </div>
                {strategyPhase.characteristics && strategyPhase.characteristics.map((c, i) => <div className="tv-pr-bullet" key={i}>{c}</div>)}
              </div>
            )}

            {/* Deep analysis sections */}
            {_deepSections.map(s => (
              <div className="tv-pr-section" key={s.title}>
                <div className="tv-pr-section-title">{s.title}</div>
                {s.items.map((b, i) => <div className="tv-pr-bullet" key={i}>{b}</div>)}
              </div>
            ))}

            {/* Caveats */}
            <div className="tv-pr-section" style={{ marginTop: "28pt" }}>
              <div className="tv-pr-section-title">Caveats</div>
              <div className="tv-pr-insight-text" style={{ marginBottom: "10pt" }}>
                Your tax return (Form 1040) shows what was taxed — not your full financial picture. {DISCLOSURES.netWorth} Here are a few things it doesn't fully capture:
              </div>
              {CAVEAT_ITEMS.map((item, i) => (
                <div key={i} style={{ marginBottom: "8pt" }}>
                  <div className="tv-pr-insight-text" style={{ fontWeight: 700 }}>{i + 1}. {item.title}</div>
                  <div className="tv-pr-insight-text" style={{ paddingLeft: "14pt", color: "#444" }}>{item.text}</div>
                </div>
              ))}
              <div className="tv-pr-section-title" style={{ marginTop: "12pt" }}>About this tool</div>
              {ABOUT_ITEMS.filter(item => !item.screenOnly).map((item, i) => (
                <div key={i} style={{ marginBottom: "8pt" }}>
                  <div className="tv-pr-insight-text" style={{ fontWeight: 700 }}>{item.title}</div>
                  <div className="tv-pr-insight-text" style={{ paddingLeft: "14pt", color: "#444" }}>{item.printText ?? item.text}</div>
                </div>
              ))}
              <div className="tv-pr-insight-text" style={{ textAlign: "center", fontWeight: 600, fontStyle: "italic", marginTop: "14pt" }}>
                Think of this as a snapshot — not the full story of your finances.
              </div>
              <div style={{ borderTop: "1pt solid #ccc", marginTop: "10pt", paddingTop: "10pt", fontSize: "8pt", color: "#999", textAlign: "center", lineHeight: 1.6 }}>
                Based on the figures you entered.<br />It is not financial or tax advice.
              </div>
            </div>

            <div className="tv-pr-footer">
              TaxToBook Financial Story Report
              {" · "}Generated in your browser from the numbers you entered. {DISCLOSURES.footer}
              {" · "}{new Date().getFullYear()}
            </div>

          </div>
          );
        })()}

      </div>
    </>
  );
}
