import { useState, useRef, useEffect } from "react";
import { calculateMetrics, HIGH_INCOME_THRESHOLD, isLowIncomeProfile } from "./utils/calculateMetrics";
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
    padding: 12px 140px 12px 24px;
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
  { key: "agi",          label: "Adjusted Gross Income",        hint: "After pre-tax deductions",             lineCode: (y) => y >= 2025 ? "11a" : "11", required: true },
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
  { key: "agi",          label: "Adjusted Gross Income",        hint: "After pre-tax deductions",             lineCode: (y) => y >= 2025 ? "11a" : "11", required: true },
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

// ─── PHASE B TOOLTIP LOOKUPS ─────────────────────────────────────────────────
// Glossary-style definitions for dynamic Signal Quality / Strategy badge values.
const FLAG_TOOLTIPS = {
  FALSE_EFFICIENCY:    "How an apparently low tax rate is driven by income loss rather than active sheltering",
  LOSS_DISTORTION:     "How capital losses temporarily inflate the below-AGI deduction ratio reading",
  INCOME_COLLAPSE:     "How a sharp income drop reshapes the tax picture compared to prior years",
  DEDUCTION_ILLUSION:  "How a high below-AGI deduction ratio reflects shrunken income, not optimization",
  TRUE_OPTIMIZATION:   "How sustained efficiency confirms genuine tax planning across multiple years",
  ONE_TIME_EVENT:      "How a single non-recurring event (sale, bonus, windfall) skews this year's metrics",
};
const SEVERITY_TOOLTIPS = {
  POSITIVE: "How the signal confirms favorable position — reading reflects real strength",
  MEDIUM:   "How the signal shows mixed quality — interpret with surrounding context",
  HIGH:     "How the signal flags significant distortion — readings may not reflect underlying reality",
  CRITICAL: "How the signal flags severe distortion — major caveat applies to year's metrics",
};
const BADGE_TOOLTIPS = {
  "Strategy Detected":  "How TaxVista observed a clear pattern in your tax data",
  "Strategy Confirmed": "How sustained signals confirm genuine tax optimization",
  "Income Alert":       "How a critical income event distorts this year's tax metrics",
  "Signal Distorted":   "How a major event causes apparent metrics to mislead",
  "Event Detected":     "How a one-time event explains this year's unusual metrics",
  "Signal Mixed":       "How partial signals make this year's reading ambiguous",
  "Year Summary":       "How this year's entered figures read at a glance",
};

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
    def: "Your gross income after pre-tax adjustments like IRA contributions and student loan interest",
    formula: "Total Income − Adjustments", value: (r) => r?.summary?.adjustedGrossIncome, fmt: "currency" },

  // ── TAX (6) ──
  { category: "TAX", term: "Total Tax", line: "1040 Line 24",
    def: "All federal income tax owed for the year — what you actually paid (or owe)",
    formula: null, value: (r) => r?.summary?.totalTax, fmt: "currency" },
  { category: "TAX", term: "Effective Tax Rate", line: "Line 24 ÷ Line 15",
    def: "Your true tax rate on income subject to tax — what percentage of taxable income went to taxes",
    formula: "Total Tax ÷ Taxable Income", value: (r, m) => m?.effectiveTaxRate, fmt: "percent" },
  { category: "TAX", term: "Tax / Income", line: "Line 24 ÷ Line 9",
    def: "What percentage of your gross income (before deductions) went to taxes — always lower than Effective Tax Rate",
    formula: "Total Tax ÷ Total Income", value: (r, m) => m?.taxToIncome, fmt: "percent" },
  { category: "TAX", term: "Marginal Tax Rate", line: null,
    def: "The tax rate on your next dollar of income — based on your top tax bracket, not your overall rate",
    formula: null, value: null, fmt: null },
  { category: "TAX", term: "After-Tax Income", line: null,
    def: "What you actually kept after federal taxes were paid — your real take-home from a tax-return perspective",
    formula: "Total Income − Total Tax", value: (r, m) => m?.afterTaxIncome, fmt: "currency" },
  { category: "TAX", term: "After-Tax Margin", line: null,
    def: "The percentage of your total income that you actually keep after taxes",
    formula: "(Total Income − Total Tax) ÷ Total Income", value: (r, m) => m?.afterTaxMargin, fmt: "percent" },

  // ── DEDUCTION (5) ──
  { category: "DEDUCTION", term: "Standard Deduction", line: null,
    def: "The flat-amount deduction available without itemizing — set by Congress, varies by filing status",
    formula: null, value: null, fmt: null },
  { category: "DEDUCTION", term: "Itemized Deductions", line: "Schedule A",
    def: "Detailed list of allowable expenses (mortgage interest, SALT, charitable contributions, medical) — used when total exceeds the standard deduction",
    formula: null, value: (r) => r?.deductions?.itemized, fmt: "currency" },
  { category: "DEDUCTION", term: "Above-the-line Deductions", line: "Schedule 1 Line 26",
    def: "Adjustments that reduce gross income to AGI — IRA contributions, student loan interest, HSA contributions, self-employment tax",
    formula: null, value: (r) => r?.adjustments?.totalAdjustments, fmt: "currency" },
  { category: "DEDUCTION", term: "Pre-tax Contributions", line: null,
    def: "Money contributed to qualified accounts (401k, traditional IRA, HSA, FSA) that reduces taxable income in the contribution year — 2025 limits: 401k $23,500, IRA $7,000, HSA $4,300 single / $8,550 family",
    formula: null, value: null, fmt: null },
  { category: "DEDUCTION", term: "Below-AGI Deduction Ratio", line: null,
    def: "How much your standard or itemized deduction shelters your total income — this does not include above-the-line adjustments (IRA, HSA, student loan interest), which reduce AGI separately and don't move this ratio",
    formula: "(AGI − Taxable Income) ÷ Total Income", value: (r, m) => m?.deductionEfficiency, fmt: "percent" },

  // ── GROWTH (3) ──
  { category: "GROWTH", term: "CAGR (Income Growth Rate)", line: null,
    def: "Your average yearly income change over a multi-year period — accounts for compounding so it isn't distorted by one big year",
    formula: "(Last ÷ First)^(1/(n−1)) − 1", value: null, fmt: null },
  { category: "GROWTH", term: "Cumulative Growth", line: null,
    def: "The total percentage change from your first year to the latest year — does not account for time, just shows total change",
    formula: "(Last − First) ÷ First", value: null, fmt: null },
  { category: "GROWTH", term: "Year-over-Year (YoY) Change", line: null,
    def: "The change between consecutive years — measures one-year delta, not multi-year trend",
    formula: "(This Year − Last Year) ÷ Last Year", value: null, fmt: null },

  // ── APP-SPECIFIC (6) ──
  { category: "APP-SPECIFIC", term: "Health Score", line: null, wide: true,
    def: "A 0-100 composite score across income trajectory, tax efficiency, deduction structure, and signal quality",
    bands: [
      ["Strong",   "≥80",   "Solid across all dimensions"],
      ["Stable",   "60-79", "Generally healthy, minor flags"],
      ["Moderate", "40-59", "Mixed signals, opportunities exist"],
      ["At Risk",  "20-39", "Multiple weak dimensions"],
      ["Critical", "<20",   "Serious distortions or weaknesses"],
    ],
    value: (r, m) => m?.healthScore != null ? `${m.healthScore} — ${m.healthLabel}` : null, fmt: "raw" },
  { category: "APP-SPECIFIC", term: "Income Phase", line: null, wide: true,
    def: "How your multi-year income growth pattern is classified — phase reflects growth rate and stability",
    bands: [
      ["Accelerated Growth",       ">12%/yr",          "Sustained rapid expansion"],
      ["High Growth + Correction", ">12% w/ recent dip","Strong long-term growth, recent pullback"],
      ["Early Income Expansion",   "low base + >12%",  "Income transitioning into taxable territory"],
      ["Steady Accumulation",      "4-12%/yr",         "Moderate, above-inflation expansion"],
      ["Stable Growth",            "2-4%/yr",          "Consistent, positive trajectory"],
      ["Income Plateau",           "0-2%/yr",          "Effectively flat or below inflation"],
      ["Income Contraction",       "<0%/yr",           "Income declining year-over-year"],
    ],
    value: (r, m, sp) => sp?.phase ?? null, fmt: "raw" },
  { category: "APP-SPECIFIC", term: "Strategy Badges", line: null, wide: true,
    def: "Status indicator at the top of the dashboard summarizing how TaxVista interprets your year's signal pattern",
    bands: [
      ["Strategy Detected",  "—",                "Clear pattern observed in your tax data"],
      ["Strategy Confirmed", "POSITIVE",         "Sustained signals confirm genuine optimization"],
      ["Income Alert",       "CRITICAL",         "Critical income event distorts metrics"],
      ["Signal Distorted",   "HIGH",             "Major event causes apparent metrics to mislead"],
      ["Event Detected",     "MEDIUM (one-time)","Single non-recurring event explains unusual metrics"],
      ["Signal Mixed",       "MEDIUM",           "Partial signals make reading ambiguous"],
    ],
    value: null, fmt: null },
  { category: "APP-SPECIFIC", term: "Primary Signal Flags", line: null, wide: true,
    def: "Categorization of how this year's tax metrics should be interpreted — whether they reflect real optimization or hidden distortion",
    bands: [
      ["TRUE_OPTIMIZATION",  "Positive",  "Sustained efficiency confirms genuine planning"],
      ["FALSE_EFFICIENCY",   "Distorted", "Apparently low rate driven by income loss"],
      ["DEDUCTION_ILLUSION", "Distorted", "High efficiency reflects shrunken income"],
      ["LOSS_DISTORTION",    "Distorted", "Capital losses inflate readings"],
      ["INCOME_COLLAPSE",    "Critical",  "Sharp drop reshapes tax picture"],
      ["ONE_TIME_EVENT",     "Mixed",     "Non-recurring event skews metrics"],
    ],
    value: (r, m) => m?.primarySignal?.flag ? m.primarySignal.flag.replace(/_/g, " ") : null, fmt: "raw" },
  { category: "APP-SPECIFIC", term: "ETR vs Tax / Income", line: null,
    def: "Two related but different rates: ETR uses taxable income (post-deduction) as denominator; Tax/Income uses total income (pre-deduction). ETR is always higher because deductions shrink the denominator",
    formula: "ETR ≥ Tax/Income (always, since Taxable ≤ Total Income)", value: null, fmt: null },
  { category: "APP-SPECIFIC", term: "Peak-Risk Year", line: null,
    def: "The year identified as most tax-exposed in your history — peak income, highest effective tax rate, and lowest below-AGI deduction ratio. Highest leverage for retroactive optimization review",
    formula: null, value: null, fmt: null },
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
// offset 4 = oldest year (MOST_RECENT_TAX_YEAR - 4), offset 0 = newest (MOST_RECENT_TAX_YEAR)
// `note` (optional) is one extra plain sentence shown under the summary on the case card.
function buildDemoCase(id, label, summary, entries, note = null) {
  const forms = {};
  const data = {};
  entries.forEach(({ offset, form, fields }) => {
    const y = MOST_RECENT_TAX_YEAR - offset;
    forms[y] = form;
    data[y] = fields;
  });
  const years = entries.map(e => MOST_RECENT_TAX_YEAR - e.offset).sort((a, b) => a - b);
  return { id, label, summary, note, years, forms, data };
}

const DEMO_CASES = [
  // ── W-2 EMPLOYEE — single filer, tax years 2021–2025 (offset 4 = 2021 … offset 0 = 2025) ──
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
      { offset: 4, form: "1040", fields: { wages: "55000", interest: "100", dividends: "200", capitalGains: "0", otherIncome: "0", totalIncome: "55300", adjustments: "0", agi: "55300", deductions: "12550", taxableIncome: "42750", totalTax: "5159" } },
      { offset: 3, form: "1040", fields: { wages: "58000", interest: "120", dividends: "220", capitalGains: "0", otherIncome: "0", totalIncome: "58340", adjustments: "0", agi: "58340", deductions: "12950", taxableIncome: "45390", totalTax: "5600" } },
      { offset: 2, form: "1040", fields: { wages: "61000", interest: "140", dividends: "240", capitalGains: "0", otherIncome: "0", totalIncome: "61380", adjustments: "0", agi: "61380", deductions: "13850", taxableIncome: "47530", totalTax: "5763" } },
      { offset: 1, form: "1040", fields: { wages: "65000", interest: "160", dividends: "260", capitalGains: "0", otherIncome: "0", totalIncome: "65420", adjustments: "0", agi: "65420", deductions: "14600", taxableIncome: "50820", totalTax: "6235" } },
      { offset: 0, form: "1040", fields: { wages: "70000", interest: "180", dividends: "300", capitalGains: "0", otherIncome: "0", totalIncome: "70480", adjustments: "0", agi: "70480", deductions: "15750", taxableIncome: "54730", totalTax: "6954" } },
    ]
  ),
  // ── WORKING FAMILY — Head of Household, three qualifying children, tax years 2021–2025 ──
  // Single parent, one W-2 job, a little bank interest, no other income, no adjustments (AGI = total
  // income). Children are ages 4, 8 and 11 at the end of 2021, so all three are under 17 in every year.
  // The app has no filing-status field: Head of Household appears only in this label, summary and comment.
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
      { offset: 4, form: "1040", fields: { wages: "28000", interest: "20",  dividends: "0", capitalGains: "0", otherIncome: "0", totalIncome: "28020", adjustments: "0", agi: "28020", deductions: "18800", taxableIncome: "9220",  totalTax: "923" } },
      { offset: 3, form: "1040", fields: { wages: "30000", interest: "25",  dividends: "0", capitalGains: "0", otherIncome: "0", totalIncome: "30025", adjustments: "0", agi: "30025", deductions: "19400", taxableIncome: "10625", totalTax: "0" } },
      { offset: 2, form: "1040", fields: { wages: "32500", interest: "80",  dividends: "0", capitalGains: "0", otherIncome: "0", totalIncome: "32580", adjustments: "0", agi: "32580", deductions: "20800", taxableIncome: "11780", totalTax: "0" } },
      { offset: 1, form: "1040", fields: { wages: "34000", interest: "140", dividends: "0", capitalGains: "0", otherIncome: "0", totalIncome: "34140", adjustments: "0", agi: "34140", deductions: "21900", taxableIncome: "12240", totalTax: "0" } },
      { offset: 0, form: "1040", fields: { wages: "36000", interest: "150", dividends: "0", capitalGains: "0", otherIncome: "0", totalIncome: "36150", adjustments: "0", agi: "36150", deductions: "23625", taxableIncome: "12525", totalTax: "0" } },
    ],
    "Refundable credits (the Earned Income Tax Credit and, for this family in 2021, the whole Child Tax Credit) count as payments, not as a reduction of total tax."
  ),
  buildDemoCase(
    "intl-student",
    "International Student → US Job",
    "F-1 grad school → OPT → H-1B/resident, 1040-NR to 1040 transition",
    [
      { offset: 4, form: "1040-NR", fields: { wages: "4000", treatyExempt: "10000", interest: "50", dividends: "0", capitalGains: "0", otherIncome: "0", totalIncome: "4050", adjustments: "0", agi: "4050", deductions: "0", taxableIncome: "4050", necTax: "0", totalTax: "405" } },
      { offset: 3, form: "1040-NR", fields: { wages: "28000", treatyExempt: "3000", interest: "80", dividends: "0", capitalGains: "0", otherIncome: "0", totalIncome: "28080", adjustments: "0", agi: "28080", deductions: "0", taxableIncome: "28080", necTax: "0", totalTax: "3164" } },
      { offset: 2, form: "1040-NR", fields: { wages: "62000", treatyExempt: "0", interest: "150", dividends: "100", capitalGains: "0", otherIncome: "0", totalIncome: "62250", adjustments: "0", agi: "62250", deductions: "0", taxableIncome: "62250", necTax: "0", totalTax: "8996" } },
      { offset: 1, form: "1040", fields: { wages: "78000", interest: "200", dividends: "150", capitalGains: "0", otherIncome: "0", totalIncome: "78350", adjustments: "0", agi: "78350", deductions: "14600", taxableIncome: "63750", totalTax: "9068" } },
      { offset: 0, form: "1040", fields: { wages: "92000", interest: "300", dividends: "200", capitalGains: "500", otherIncome: "0", totalIncome: "93000", adjustments: "0", agi: "93000", deductions: "15750", taxableIncome: "77250", totalTax: "11860" } },
    ]
  ),
  buildDemoCase(
    "retiree",
    "Retiree (Year 3 Transition)",
    "Working years 1-2, retires in year 3, pension + Social Security after",
    [
      { offset: 4, form: "1040", fields: { wages: "85000", interest: "500", dividends: "1200", capitalGains: "0", otherIncome: "0", totalIncome: "86700", adjustments: "0", agi: "86700", deductions: "12550", taxableIncome: "74150", totalTax: "11978" } },
      { offset: 3, form: "1040", fields: { wages: "88000", interest: "550", dividends: "1300", capitalGains: "0", otherIncome: "0", totalIncome: "89850", adjustments: "0", agi: "89850", deductions: "12950", taxableIncome: "76900", totalTax: "12444" } },
      { offset: 2, form: "1040", fields: { wages: "40000", interest: "700", dividends: "1800", capitalGains: "2000", otherIncome: "8000", socialSec: "6000", totalIncome: "58500", adjustments: "0", agi: "58500", deductions: "15700", taxableIncome: "42800", totalTax: "4460" } },
      { offset: 1, form: "1040", fields: { wages: "0", interest: "900", dividends: "2200", capitalGains: "1000", otherIncome: "24000", socialSec: "22000", totalIncome: "50100", adjustments: "0", agi: "50100", deductions: "16550", taxableIncome: "33550", totalTax: "3410" } },
      { offset: 0, form: "1040", fields: { wages: "0", interest: "950", dividends: "2300", capitalGains: "500", otherIncome: "25000", socialSec: "23000", totalIncome: "51750", adjustments: "0", agi: "51750", deductions: "17750", taxableIncome: "34000", totalTax: "3506" } },
    ]
  ),
  buildDemoCase(
    "freelancer",
    "Freelancer / 1099",
    "Side hustle to full-time self-employment over 5 years",
    [
      { offset: 4, form: "1040", fields: { wages: "45000", interest: "50", dividends: "0", capitalGains: "0", otherIncome: "8000", totalIncome: "53050", adjustments: "565", agi: "52485", deductions: "12550", taxableIncome: "39935", totalTax: "5724" } },
      { offset: 3, form: "1040", fields: { wages: "10000", interest: "60", dividends: "0", capitalGains: "0", otherIncome: "32000", totalIncome: "42060", adjustments: "2261", agi: "39799", deductions: "12950", taxableIncome: "26849", totalTax: "7538" } },
      { offset: 2, form: "1040", fields: { wages: "0", interest: "40", dividends: "0", capitalGains: "0", otherIncome: "38000", totalIncome: "38040", adjustments: "2685", agi: "35355", deductions: "13850", taxableIncome: "21505", totalTax: "7730" } },
      { offset: 1, form: "1040", fields: { wages: "0", interest: "80", dividends: "0", capitalGains: "0", otherIncome: "62000", totalIncome: "62080", adjustments: "4380", agi: "57700", deductions: "14600", taxableIncome: "43100", totalTax: "13700" } },
      { offset: 0, form: "1040", fields: { wages: "0", interest: "120", dividends: "0", capitalGains: "0", otherIncome: "85000", totalIncome: "85120", adjustments: "6005", agi: "79115", deductions: "15750", taxableIncome: "63365", totalTax: "20864" } },
    ]
  ),
  buildDemoCase(
    "equity-comp",
    "Tech Employee — Stock Sale Year",
    "W-2 + RSUs, with one large one-time capital-gains spike",
    [
      { offset: 4, form: "1040", fields: { wages: "120000", interest: "300", dividends: "400", capitalGains: "3000", otherIncome: "0", totalIncome: "123700", adjustments: "0", agi: "123700", deductions: "12550", taxableIncome: "111150", totalTax: "20391" } },
      { offset: 3, form: "1040", fields: { wages: "128000", interest: "350", dividends: "450", capitalGains: "4000", otherIncome: "0", totalIncome: "132800", adjustments: "0", agi: "132800", deductions: "12950", taxableIncome: "119850", totalTax: "22199" } },
      { offset: 2, form: "1040", fields: { wages: "135000", interest: "400", dividends: "500", capitalGains: "85000", otherIncome: "0", totalIncome: "220900", adjustments: "0", agi: "220900", deductions: "13850", taxableIncome: "207050", totalTax: "36191" } },
      { offset: 1, form: "1040", fields: { wages: "140000", interest: "450", dividends: "600", capitalGains: "6000", otherIncome: "0", totalIncome: "147050", adjustments: "0", agi: "147050", deductions: "14600", taxableIncome: "132450", totalTax: "24237" } },
      { offset: 0, form: "1040", fields: { wages: "148000", interest: "500", dividends: "700", capitalGains: "5000", otherIncome: "0", totalIncome: "154200", adjustments: "0", agi: "154200", deductions: "15750", taxableIncome: "138450", totalTax: "25562" } },
    ]
  ),
  buildDemoCase(
    "re-investor",
    "W-2 + Real Estate Investor",
    "W-2 earner adds rental properties over 5 years — depreciation losses, then cash flow turns positive",
    [
      { offset: 4, form: "1040", fields: { wages: "95000", interest: "300", dividends: "200", capitalGains: "0", otherIncome: "0", totalIncome: "95500", adjustments: "0", agi: "95500", deductions: "12550", taxableIncome: "82950", totalTax: "13984" } },
      { offset: 3, form: "1040", fields: { wages: "98000", interest: "350", dividends: "250", capitalGains: "0", otherIncome: "-8000", totalIncome: "90600", adjustments: "0", agi: "90600", deductions: "12950", taxableIncome: "77650", totalTax: "12683" } },
      { offset: 2, form: "1040", fields: { wages: "101000", interest: "400", dividends: "300", capitalGains: "0", otherIncome: "-15000", totalIncome: "86700", adjustments: "0", agi: "86700", deductions: "13850", taxableIncome: "72850", totalTax: "11314" } },
      { offset: 1, form: "1040", fields: { wages: "104000", interest: "450", dividends: "350", capitalGains: "0", otherIncome: "-6000", totalIncome: "98800", adjustments: "0", agi: "98800", deductions: "14600", taxableIncome: "84200", totalTax: "13553" } },
      { offset: 0, form: "1040", fields: { wages: "107000", interest: "500", dividends: "400", capitalGains: "0", otherIncome: "5000", totalIncome: "112900", adjustments: "0", agi: "112900", deductions: "15750", taxableIncome: "97150", totalTax: "16259" } },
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
  const [reportName, setReportName] = useState("");
  const [glossarySearch, setGlossarySearch] = useState("");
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

      // Taxable Income can never exceed AGI
      const taxableIncome = parseNum(d.taxableIncome);
      if (agi != null && taxableIncome != null && taxableIncome > agi) {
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
    // Low-income profile gate (rule documented at isLowIncomeProfile in utils/calculateMetrics.js)
    const lowIncome = isLowIncomeProfile(collected.map(c => c.summary));
    const computedMetrics = [];
    for (let i = 0; i < collected.length; i++) {
      const compare = {};
      if (lowIncome) compare.lowIncomeProfile = true;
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
    console.log("[TaxToBook] False Signal Detection:", computedMetrics.map((m, i) => ({
      year: collected[i]?.year,
      primarySignal: m.primarySignal,
      falseSignals: m.falseSignals,
    })));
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

  // Low-income profile: every year has taxable income ≤ $23,850 and total tax ≤ 10% of it
  // (full rule at isLowIncomeProfile). Switches judgement/advice wording to plain statements.
  const lowIncomeProfile = isLowIncomeProfile(results.map(r => r.summary));

  const trendData = metrics.map((m, i) => ({
    year:            results[i]?.year,
    wagesPct:        m.incomeBreakdown?.wagesPct ?? 0,
    capitalGainsPct: m.incomeBreakdown?.capitalGainsPct ?? 0,
    otherPct:        m.incomeBreakdown?.otherPct ?? 0,
    totalIncome:     results[i]?.summary?.totalIncome ?? null,
    totalTax:        results[i]?.summary?.totalTax ?? null,
    afterTaxIncome:  m.afterTaxIncome ?? null,
  })).sort((a, b) => a.year - b.year);

  const trendInsights = (() => {
    if (trendData.length < 2) return [];
    const first = trendData[0];
    const last  = trendData[trendData.length - 1];

    const incomeGrowth   = first.totalIncome    ? (last.totalIncome    - first.totalIncome)    / first.totalIncome    : null;
    const taxGrowth      = first.totalTax       ? (last.totalTax       - first.totalTax)       / first.totalTax       : null;
    const afterTaxGrowth = first.afterTaxIncome ? (last.afterTaxIncome - first.afterTaxIncome) / first.afterTaxIncome : null;
    const wagesDelta     = last.wagesPct        - first.wagesPct;
    const gainsDelta     = last.capitalGainsPct - first.capitalGainsPct;
    const lowBase        = first.totalIncome != null && first.totalIncome < 10000;

    const items = [];

    // Low-income profile: state the figures only — no growth commentary, no tax-growth percentage
    // (total tax can start or end at $0), no income-mix advice.
    if (lowIncomeProfile) {
      const _d = (v) => "$" + Math.round(v).toLocaleString();
      if (first.totalIncome != null && last.totalIncome != null) {
        items.push({ text: incomeGrowth != null && !lowBase
          ? `Gross income ${incomeGrowth >= 0 ? "↑" : "↓"} ${Math.abs(incomeGrowth * 100).toFixed(0)}% cumulatively from ${first.year} to ${last.year}.`
          : `Total income was ${_d(first.totalIncome)} in ${first.year} and ${_d(last.totalIncome)} in ${last.year}.`,
          metric: "income", type: "income_growth" });
      }
      if (first.totalTax != null && last.totalTax != null) {
        items.push({ text: trendData.every(t => t.totalTax === 0)
          ? "Total tax was $0 in every year analyzed."
          : `Total tax was ${_d(first.totalTax)} in ${first.year} and ${_d(last.totalTax)} in ${last.year}.`,
          metric: "tax", type: "tax_efficiency" });
      }
      return items;
    }

    // Event-driven income detection
    const lastFullResult = results.find(r => r.year === last.year);
    const lastWages     = lastFullResult?.income?.wages ?? 0;
    const lastCapGains  = lastFullResult?.income?.capitalGains ?? 0;
    const lastDividends = lastFullResult?.income?.dividends ?? 0;
    const lastInterest  = lastFullResult?.income?.interest ?? 0;
    const lastTotalInc  = last.totalIncome || 1;
    const eventIncome   = Math.max(lastCapGains, 0);
    const eventRatio    = eventIncome / lastTotalInc;

    // Sentence 1: income direction + magnitude (with low-base guard + event detection)
    if (incomeGrowth != null) {
      if (lowBase) {
        items.push({ text: `Income increased significantly from a low base ($${Math.round(first.totalIncome).toLocaleString()} in ${first.year}). Growth rates are not meaningful at this scale — trajectory analysis begins once income exceeds $10K.`, metric: "income", type: "income_growth" });
      } else {
        const pct   = Math.abs(incomeGrowth * 100).toFixed(0);
        const dir   = incomeGrowth >= 0 ? "↑" : "↓";
        let growthNote;
        if (incomeGrowth > 0.15) {
          if (eventRatio > 0.40) growthNote = "This growth is primarily driven by non-recurring capital gains, not core earnings — it may not reflect your ongoing income trajectory.";
          else if (eventRatio > 0.20) growthNote = "Growth reflects a mix of core earnings and investment gains — verify how much is recurring before drawing long-term conclusions.";
          else growthNote = "This pace signals meaningful career or business acceleration.";
        } else if (incomeGrowth > 0) {
          growthNote = "Modest cumulative growth — income is expanding but not rapidly.";
        } else if (incomeGrowth < -0.05) {
          growthNote = "Income is contracting — review whether this reflects a structural change or a temporary adjustment.";
        } else {
          growthNote = "Income is effectively flat — no significant trajectory in either direction.";
        }
        items.push({ text: `Gross income ${dir} ${pct}% cumulatively from ${first.year} to ${last.year}. ${growthNote}`, metric: "income", type: "income_growth" });
      }
    }

    // Sentence 2: tax efficiency vs income (with WHY explanation)
    if (taxGrowth != null && incomeGrowth != null && incomeGrowth > 0 && taxGrowth > incomeGrowth + 0.05 && !lowBase) {
      const incPct = (incomeGrowth * 100).toFixed(0);
      const taxPct = (taxGrowth * 100).toFixed(0);
      const lastIsHighIncome = last.totalIncome != null && last.totalIncome > HIGH_INCOME_THRESHOLD;
      items.push({ text: lastIsHighIncome
        ? `Over ${first.year}–${last.year}, income grew ${incPct}% cumulatively while taxes grew ${taxPct}% over the same period, as earnings entered higher marginal brackets — Standard Deduction is flat by design, so reducing the taxable base requires pre-tax contribution growth (401k, HSA, Mega Backdoor Roth).`
        : `Over ${first.year}–${last.year}, income grew ${incPct}% cumulatively while taxes grew ${taxPct}% over the same period, as earnings entered higher marginal brackets with limited deduction scaling — resulting in a shrinking share of each additional dollar retained after tax.`,
        metric: "tax", type: "tax_efficiency" });
    } else if (afterTaxGrowth != null && incomeGrowth != null && incomeGrowth > 0 && afterTaxGrowth < incomeGrowth - 0.05 && !lowBase) {
      items.push({ text: `After-tax income is growing slower than gross income, indicating rising tax drag. A portion of income growth is being absorbed by higher marginal rates without corresponding tax optimization.`, metric: "afterTax", type: "tax_efficiency" });
    } else if (lowBase && taxGrowth != null && taxGrowth > 1) {
      items.push({ text: `Tax burden increased sharply as income moved from near-zero into taxable brackets. This is a natural transition, not a structural inefficiency — but it creates the highest-leverage window for tax optimization.`, metric: "tax", type: "tax_efficiency" });
    } else if (incomeGrowth != null && !lowBase) {
      const lastMetric = metrics[metrics.length - 1];
      if (lastMetric?.isLossDriven) {
        items.push({ text: `Tax burden decreased primarily due to capital losses, not improved deduction structure. This reduction is not expected to repeat without similar losses.`, metric: "tax", type: "tax_efficiency" });
      } else if (incomeGrowth < 0) {
        // Plain contraction sentence — a decline must never read as "income grew" or "entered higher brackets".
        const taxPart = taxGrowth != null ? ` and total tax ${taxGrowth < 0 ? "fell" : "rose"} ${Math.abs(taxGrowth * 100).toFixed(0)}%` : "";
        items.push({ text: `Over ${first.year}–${last.year}, gross income fell ${Math.abs(incomeGrowth * 100).toFixed(0)}%${taxPart}.`, metric: "tax", type: "tax_efficiency" });
      } else if (incomeGrowth > 0 && taxGrowth != null && taxGrowth < 0) {
        items.push({ text: `Over ${first.year}–${last.year}, gross income rose ${(incomeGrowth * 100).toFixed(0)}% while total tax fell ${Math.abs(taxGrowth * 100).toFixed(0)}% — after-tax income grew faster than gross income.`, metric: "tax", type: "tax_efficiency" });
      } else if (incomeGrowth > 0 && taxGrowth != null && taxGrowth > 0) {
        // Only claim "growing in line" when both income and tax actually grew.
        items.push({ text: `Tax obligation is growing in line with income — no compression of take-home margin detected. Current deduction structure is keeping pace with income growth.`, metric: "tax", type: "tax_efficiency" });
      }
    }

    // Sentence 3: income mix shift
    if (Math.abs(wagesDelta) > 0.05 || Math.abs(gainsDelta) > 0.05) {
      if (wagesDelta > 0.05 && gainsDelta < -0.05)
        items.push({ text: `Income is shifting toward W-2 wages and away from investment income. This increases exposure to ordinary tax rates and reduces access to preferential capital gains treatment.`, metric: "income", type: "income_mix" });
      else if (wagesDelta < -0.05 && gainsDelta > 0.05) {
        const firstFullR = results.find(r => r.year === first.year);
        const firstCG = firstFullR?.income?.capitalGains ?? 0;
        const isSpike = lastCapGains > firstCG * 3 && lastCapGains / lastTotalInc > 0.30;
        items.push({ text: isSpike
          ? `Capital gains spiked significantly this year — this likely reflects a one-time event (asset sale, exit) rather than structural income diversification. Tax impact may not repeat.`
          : `Income mix is diversifying into capital gains, which are taxed at lower rates. This structural shift improves long-term tax efficiency if sustained.`, metric: "income", type: "income_mix" });
      } else if (gainsDelta > 0.05) {
        const firstFullR = results.find(r => r.year === first.year);
        const firstCG = firstFullR?.income?.capitalGains ?? 0;
        const isSpike = lastCapGains > firstCG * 3 && lastCapGains / lastTotalInc > 0.30;
        items.push({ text: isSpike
          ? `Capital gains spiked significantly — likely a one-time event rather than sustained income diversification. Verify whether this level of investment income is expected to recur.`
          : `Investment income share is growing. Capital gains and qualified dividends receive preferential tax rates — this diversification will reduce effective tax burden over time.`, metric: "income", type: "income_mix" });
      }
      else if (gainsDelta < -0.05) {
        const lastCapGainsVal = results.find(r => r.year === last.year)?.income?.capitalGains;
        items.push({ text: lastCapGainsVal != null && lastCapGainsVal < 0
          ? `Capital gains turned negative (loss position), reducing investment income share. This concentrates earnings in ordinary income and narrows tax flexibility.`
          : `Investment income share is declining, concentrating earnings in ordinary income. This narrows tax flexibility and increases marginal rate exposure.`, metric: "income", type: "income_mix" });
      }
    }

    return items;
  })();

  // ── Signal Override Layer (type-based, not phrase-based) ──
  const overriddenInsights = (() => {
    if (!trendInsights.length || !metrics.length) return trendInsights;
    const lastM = metrics[metrics.length - 1];
    const flags = new Set((lastM?.falseSignals ?? []).map(s => s.flag));
    const hasOneTimeEvent    = flags.has("ONE_TIME_EVENT");
    const hasIncomeCollapse  = flags.has("INCOME_COLLAPSE");
    const hasFalseEfficiency = flags.has("FALSE_EFFICIENCY");
    if (!hasOneTimeEvent && !hasIncomeCollapse && !hasFalseEfficiency) return trendInsights;

    return trendInsights.map(item => {
      if (hasOneTimeEvent) {
        if (item.type === "income_growth") return { ...item, text: "Reported income growth includes a significant one-time capital event and may not reflect sustainable earnings trajectory." };
        if (item.type === "income_mix") return { ...item, text: "Capital gains spiked significantly this year — this likely reflects a one-time event (asset sale, exit) rather than structural income diversification. Tax impact may not repeat." };
      }
      if (hasIncomeCollapse || hasFalseEfficiency) {
        if (item.type === "tax_efficiency") return { ...item, text: "Tax metrics appear stable, but income has declined — efficiency improvements reflect contraction, not optimization." };
      }
      return item;
    });
  })();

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
  const healthColorMap = { positive: "var(--success)", neutral: "var(--accent)", caution: "#f59e0b", danger: "var(--danger)" };
  const $v = (v) => v != null
    ? (Math.abs(v) >= 1_000_000 ? "$" + (v / 1_000_000).toFixed(1) + "M"
     : Math.abs(v) >= 1000      ? "$" + (v / 1000).toFixed(0) + "K"
     : "$" + Math.round(v).toLocaleString())
    : "—";
  const pf = (v) => v != null ? (v * 100).toFixed(1) + "%" : "—";

  // ── Glossary card renderer ──
  const renderGlossaryCard = (t) => {
    // Low-income profile: no peak-risk ("retroactive optimization") card and no personal health score.
    if (lowIncomeProfile && t.term === "Peak-Risk Year") return null;
    const raw = t.value && !(lowIncomeProfile && t.term === "Health Score") ? t.value(latestR, latestM, strategyPhase) : null;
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
      { name: "Wages",     value: pct(w)  },
      { name: "Cap Gains", value: pct(cg) },
      { name: "Dividends", value: pct(dv) },
      { name: "Interest",  value: pct(it) },
      { name: "Other",     value: pct(ot) },
    ];
  })();
  // Capital loss note for display below the donut
  const vCapLoss = vResult?.income?.capitalGains != null && vResult.income.capitalGains < 0
    ? Math.abs(vResult.income.capitalGains) : null;

  // ── Vertical insight sentences ──
  const vInsights = (() => {
    if (!vMetric) return [];
    const ins = [];

    // Signal flags for the selected vertical year
    const vFalseSignals = new Set((vMetric.falseSignals ?? []).map(s => s.flag));
    const vHasOneTimeEvent    = vFalseSignals.has("ONE_TIME_EVENT");
    const vHasIncomeCollapse  = vFalseSignals.has("INCOME_COLLAPSE");
    const vHasFalseEfficiency = vFalseSignals.has("FALSE_EFFICIENCY");

    // Low-income profile: plain statements of the year's figures, no comparisons to an average
    // that includes $0-tax years, no contribution or income-mix suggestions.
    if (lowIncomeProfile) {
      if (vMetric.effectiveTaxRate != null) {
        if (vResult?.summary?.totalTax === 0) {
          ins.push([{ text: "Total tax: " }, { text: "$0", accent: true }, { text: " — the effective tax rate is 0% this year" }]);
        } else {
          ins.push([{ text: "Effective tax rate: " }, { text: (vMetric.effectiveTaxRate * 100).toFixed(1) + "%", accent: true }, { text: " — total tax ÷ taxable income" }]);
        }
      }
      const b = vMetric.incomeBreakdown;
      if (b && b.wagesPct != null) {
        const inv = (b.capitalGainsPct ?? 0) + (b.interestPct ?? 0) + (b.dividendsPct ?? 0);
        ins.push([{ text: "Investment income: " }, { text: (inv * 100).toFixed(1) + "%", accent: true }, { text: " of the income sources entered (interest, dividends and capital gain)" }]);
      }
      if (vMetric.deductionEfficiency != null) {
        ins.push([{ text: "Below-AGI deduction ratio: " }, { text: (vMetric.deductionEfficiency * 100).toFixed(1) + "%", accent: true }, { text: " — the share of total income covered by the standard/itemized deduction" }]);
      }
      return ins;
    }

    // Insight 1: Effective Tax Rate vs multi-year average
    const validRates = metrics.filter(m => m?.effectiveTaxRate != null);
    const avgETR = validRates.length > 1
      ? validRates.reduce((s, m) => s + m.effectiveTaxRate, 0) / validRates.length
      : null;

    if (vMetric.effectiveTaxRate != null) {
      const etr    = vMetric.effectiveTaxRate;
      const etrPct = (etr * 100).toFixed(1);
      if (avgETR != null) {
        const diff    = etr - avgETR;
        const avgPct  = (avgETR * 100).toFixed(1);
        const diffPct = Math.abs(diff * 100).toFixed(1);
        if (Math.abs(diff) < 0.005) {
          ins.push([
            { text: "Effective tax rate: " },
            { text: etrPct + "%", accent: true },
            { text: ` — in line with ${validRates.length}-year average (` },
            { text: avgPct + "%", accent: true },
            { text: "), no meaningful change year-over-year" },
          ]);
        } else if (diff > 0) {
          ins.push([
            { text: "Effective tax rate: " },
            { text: etrPct + "%", accent: true },
            { text: " — increased by " },
            { text: diffPct + " percentage points", accent: true },
            { text: ` compared to the ${validRates.length}-year average (${avgPct}%) — higher burden; pre-tax contributions or additional deductions could reduce this` },
          ]);
        } else {
          ins.push([
            { text: "Effective tax rate: " },
            { text: etrPct + "%", accent: true },
            { text: " — decreased by " },
            { text: diffPct + " percentage points", accent: true },
            { text: ` compared to the ${validRates.length}-year average (${avgPct}%) — measurable improvement in tax efficiency` },
          ]);
        }
      } else {
        const note = etr > 0.25
          ? `high burden at ${etrPct}% — 401k / IRA contributions are the primary lever to reduce this`
          : etr > 0.15
          ? `moderate at ${etrPct}% — pre-tax contributions could lower this further`
          : `${etrPct}% is well-managed — majority of taxable income retained`;
        ins.push([
          { text: "Effective tax rate: " },
          { text: etrPct + "%", accent: true },
          { text: " — " + note },
        ]);
      }
      // One-time event ETR note
      if (vHasOneTimeEvent && vMetric.effectiveTaxRate > 0.25) {
        ins.push([
          { text: "Note: high effective tax rate this year reflects one-time capital gains taxed at elevated rates — not indicative of your typical tax burden." },
        ]);
      }
    }

    // Insight 2: Investment income share
    const investPct = (vMetric.incomeBreakdown?.capitalGainsPct ?? 0)
      + (vMetric.incomeBreakdown?.interestPct ?? 0)
      + (vMetric.incomeBreakdown?.dividendsPct ?? 0);
    if (vMetric.incomeBreakdown) {
      const investStr = (investPct * 100).toFixed(1) + "%";
      if (investPct < -0.01) {
        ins.push([
          { text: "Investment income: " },
          { text: `net loss (${investStr})`, accent: true },
          { text: " — capital losses exceeded investment gains this year; this reduces taxable income but reflects portfolio decline" },
        ]);
        if (vMetric.isLossDriven) {
          ins.push([
            { text: "This improvement in tax efficiency is not sustainable and does not reflect underlying financial strength — it is driven by portfolio losses, not tax optimization." },
          ]);
        }
      } else if (investPct < 0.05) {
        ins.push([
          { text: "Investment income: " },
          { text: investStr, accent: true },
          { text: " — predominantly wage income; highest marginal rates apply — shift toward capital gains / dividends improves long-term tax efficiency" },
        ]);
      } else if (investPct < 0.3) {
        ins.push([
          { text: "Investment income: " },
          { text: investStr, accent: true },
          { text: " — partial lower-rate exposure; growing this share reduces effective rate over time" },
        ]);
      } else {
        if (vHasOneTimeEvent) {
          ins.push([
            { text: "Capital gains represent " },
            { text: investStr + " of income this year", accent: true },
            { text: ", driven by a one-time event rather than recurring investment income" },
          ]);
        } else {
          ins.push([
            { text: "Investment income: " },
            { text: investStr, accent: true },
            { text: " — strong lower-rate mix (capital gains + dividends); structural tax advantage — protect and maintain" },
          ]);
        }
      }
    }

    // Insight 3: Below-AGI deduction ratio
    if (vMetric.deductionEfficiency != null) {
      const de    = vMetric.deductionEfficiency;
      const dePct = (de * 100).toFixed(1) + "%";
      if (de < 0.1) {
        ins.push([
          { text: "Below-AGI deduction ratio: " },
          { text: dePct, accent: true },
          { text: " — a small share of total income is sheltered by the standard/itemized deduction; this ratio doesn't reflect IRA, HSA, or 401k contributions, which live above AGI" },
        ]);
      } else if (de < 0.2) {
        ins.push([
          { text: "Below-AGI deduction ratio: " },
          { text: dePct, accent: true },
          { text: " — reflects your standard/itemized deduction relative to total income" },
        ]);
      } else {
        const collapseOverride = (vHasIncomeCollapse || vHasFalseEfficiency)
          ? " — high ratio partly reflects lower income base — verify this holds as income recovers"
          : null;
        const lowIncomeCaveat = !collapseOverride && (vResult?.summary?.totalIncome ?? 0) < 50000 && de > 0.25
          ? " (note: this high efficiency partly reflects the lower income base — it may not persist as income scales)"
          : "";
        ins.push([
          { text: "Below-AGI deduction ratio: " },
          { text: dePct, accent: true },
          { text: collapseOverride ?? ` — a large share of total income is sheltered by the standard/itemized deduction${lowIncomeCaveat}` },
        ]);
      }
    }

    return ins;
  })();

  // ── Strategy phase ──
  const strategyPhase = (() => {
    const cagr = incomeCagr ?? afterTaxCagr;
    if (cagr == null || trendData.length < 2) return null;
    const years = trendData.length;
    const lowBase = trendData[0]?.totalIncome != null && trendData[0].totalIncome < 10000;
    const latestDE = _mN?.deductionEfficiency;

    let phase, characteristics, implication, note;

    if (lowBase && cagr > 0.12) {
      phase = "Early Income Expansion";
      characteristics = [
        "Rapid income growth from a low base",
        "Increasing tax exposure as income enters taxable brackets",
        latestDE != null && latestDE < 0.1 ? "Below-AGI deduction ratio is low at this stage" : "Below-AGI deduction ratio beginning to build",
      ];
      implication = "This phase offers the highest leverage for tax optimization decisions. Habits formed now compound over the entire career arc.";
      note = "Income is transitioning from a near-zero base into meaningful taxable territory. The growth rate itself is distorted by the low starting point, but the structural pattern is clear: earnings are scaling while tax strategy has not yet been established.";
    } else if (cagr > 0.12) {
      // Check for peak-then-correction: recent year dropped >15% from peak
      const peakIncome = Math.max(...trendData.map(t => t.totalIncome ?? 0));
      const peakYear = trendData.find(t => t.totalIncome === peakIncome)?.year;
      const latestIncome = _tdN?.totalIncome ?? 0;
      const hasCorrection = peakYear && peakYear !== _tdN?.year && latestIncome < peakIncome * 0.85;

      if (hasCorrection) {
        phase = "High Growth with Recent Correction";
        characteristics = [
          "Strong long-term income growth above 12% annualized",
          `Peak income in ${peakYear} ($${Math.round(peakIncome).toLocaleString()}) followed by a pullback in ${_tdN?.year}`,
          latestDE != null && latestDE < 0.1 ? "Below-AGI deduction ratio remains low relative to total income" : "Below-AGI deduction ratio is in a typical range",
        ];
        implication = "Your multi-year trend shows strong growth, but the most recent year reflects a significant correction. Tax planning should account for volatility, not just the long-term trajectory.";
        note = `Your ${years}-year trend shows strong long-term growth, but ${_tdN?.year} reflects a significant correction${_mN?.insights?.hasCapitalLoss ? " driven by investment losses" : ""}. This is a growth-with-volatility story, not a linear acceleration.`;
      } else {
      phase = "Accelerated Growth";
      characteristics = [
        "Sustained high income growth above 12% annualized",
        taxRateDelta != null && taxRateDelta > 0.02 ? "Tax burden scaling with income — rising effective rate" : "Tax burden managed within growth pace",
        latestDE != null && latestDE < 0.1 ? "Below-AGI deduction ratio remains low relative to total income" : "Below-AGI deduction ratio is in a typical range",
      ];
      implication = "Rapid growth creates urgency: tax optimization decisions made now will protect a compounding income base. Delay increases cumulative tax leakage.";
      note = "Income is expanding at an accelerated pace. Without proportional deduction scaling, a growing share of each incremental dollar will be taxed at progressively higher marginal rates.";
      }
    } else if (cagr > 0.04) {
      phase = "Steady Accumulation";
      const cagrPct = (cagr * 100).toFixed(1);
      characteristics = [
        `${cagrPct}% annualized growth — moderate, above-inflation income expansion`,
        taxRateDelta != null ? `Effective tax rate shifted by ${(taxRateDelta * 100).toFixed(1)} percentage points — ${Math.abs(taxRateDelta) < 0.02 ? "stable exposure" : taxRateDelta > 0 ? "gradual upward pressure" : "improving efficiency"}` : "Tax exposure data insufficient for trend comparison",
        latestDE != null ? `Below-AGI deduction ratio at ${(latestDE * 100).toFixed(1)}% — ${latestDE > 0.15 ? "typical range" : "reflects a smaller standard/itemized deduction relative to income"}` : "Deduction data unavailable",
      ];
      implication = `At ${cagrPct}% annualized growth, steady expansion provides the most predictable environment for tax planning. Incremental tax-planning improvements compound reliably at this pace.`;
      note = `Growth is consistent at ${cagrPct}% annualized without dramatic shifts. This stability is ideal for establishing automated pre-tax contributions and reviewing deduction coverage systematically.`;
    } else if (cagr >= 0.02) {
      phase = "Stable Growth";
      const cagrPct = (cagr * 100).toFixed(1);
      const latestATM = _mN?.afterTaxMargin;
      characteristics = [
        `${cagrPct}% annualized growth — consistent, positive trajectory`,
        latestATM != null ? `After-tax margin at ${(latestATM * 100).toFixed(1)}% — ${latestATM > 0.8 ? "strong after-tax performance" : "moderate after-tax performance"}` : "After-tax margin data unavailable",
        latestDE != null ? `Below-AGI deduction ratio at ${(latestDE * 100).toFixed(1)}% — ${latestDE < 0.1 ? "smaller share of income sheltered by deductions" : "maintained at current level"}` : "Deduction data unavailable",
      ];
      implication = `At ${cagrPct}% annualized growth, income is expanding steadily. This is a reliable environment for systematic tax planning.`;
      note = `Income is growing consistently at ${cagrPct}% annualized — healthy, positive trajectory. Focus shifts to deduction strategy and income mix optimization to ensure after-tax growth keeps pace.`;
    } else if (cagr >= 0) {
      phase = "Income Plateau";
      const cagrPct = (cagr * 100).toFixed(1);
      const latestATM = _mN?.afterTaxMargin;
      characteristics = [
        `${cagrPct}% annualized growth — effectively flat or below inflation`,
        latestATM != null ? `After-tax margin at ${(latestATM * 100).toFixed(1)}% — ${latestATM > 0.8 ? "after-tax income stable but not improving" : "tax drag is compressing take-home income"}` : "After-tax margin data unavailable",
        latestDE != null ? `Below-AGI deduction ratio at ${(latestDE * 100).toFixed(1)}% — ${latestDE < 0.1 ? "smaller share of income sheltered by deductions" : "maintained at current level"}` : "Deduction data unavailable",
      ];
      implication = `With income growing at only ${cagrPct}% annualized, after-tax growth must come from efficiency gains — reducing taxable income through deductions and income mix optimization.`;
      note = `Income has leveled off at ${cagrPct}% annualized growth. If after-tax growth is a priority, the path runs through deduction strategy and income diversification rather than income growth alone.`;
    } else {
      phase = "Income Contraction";
      const cagrPct = (cagr * 100).toFixed(1);
      const latestATM = _mN?.afterTaxMargin;
      characteristics = [
        `${cagrPct}% annualized — income declining year-over-year`,
        latestATM != null ? `After-tax margin at ${(latestATM * 100).toFixed(1)}% — ${latestATM > 0.8 ? "after-tax income stable despite declining income" : "tax burden not adjusting proportionally to lower income"}` : "After-tax margin data unavailable",
        taxRateDelta != null ? `Effective tax rate shifted by ${(taxRateDelta * 100).toFixed(1)} percentage points — ${taxRateDelta > 0 ? "rate rising on a shrinking base, compounding after-tax erosion" : "rate adjusting downward with income"}` : "Effective tax rate trend data unavailable",
      ];
      implication = `At ${cagrPct}% annualized decline, verify that tax withholding and expense structure have adjusted proportionally. Over-withholding on a shrinking base accelerates after-tax erosion.`;
      note = `Income is trending downward at ${cagrPct}% annualized. Priority shifts to preserving current after-tax income: verify withholding is accurate, claim all eligible deductions, and evaluate whether income sources can be restructured.`;
    }

    // Low-income profile: keep the growth-rate phase name, replace its commentary with plain facts
    // (no pre-tax-contribution, deduction-strategy or optimization wording).
    if (lowIncomeProfile) {
      const zeroTaxYears = trendData.filter(t => t.totalTax === 0).length;
      const zeroTaxText = `Total tax (Line 24) was $0 in ${zeroTaxYears} of ${years} years`;
      characteristics = [
        lowBase ? "Income started below $10,000, so growth percentages are not shown" : `${(cagr * 100).toFixed(1)}% average yearly change in ${incomeCagr != null ? "total income" : "after-tax income"}`,
        zeroTaxText,
        latestDE != null ? `Standard/itemized deduction covers ${(latestDE * 100).toFixed(1)}% of total income in ${_tdN?.year}` : "Deduction data unavailable",
      ];
      implication = "Total tax (Line 24) does not include refundable credits such as the Earned Income Tax Credit; those are reported as payments.";
      note = `${zeroTaxText}.`;
    }

    // Override for one-time capital event
    if (metrics.some(m => (m?.falseSignals ?? []).some(s => s.flag === "ONE_TIME_EVENT"))) {
      phase = "Event-Driven Income";
      note = "Income growth this period includes a significant one-time capital event. This may not reflect your ongoing earnings trajectory.";
    }

    return { years, cagr, phase, note, characteristics, implication };
  })();

  const [showPrintModal, setShowPrintModal] = useState(false);
  const pendingPrintName = useRef("");

  // ── PDF export with dynamic filename via document.title ──
  const handleExport = () => {
    const name = prompt("Enter your name for this report:");
    if (!name || !name.trim()) return;
    pendingPrintName.current = name.trim();
    setReportName(name.trim());
    setShowPrintModal(true);
  };

  const handleConfirmPrint = () => {
    setShowPrintModal(false);
    setTimeout(() => {
    const latestM = _tdN ? metricMap[_tdN.year] : null;

    let descriptor = "Financial_Story";
    if (lowIncomeProfile) {
      // keep the neutral default file name (no "Strong-TakeHome" etc.)
    } else if (incomeCagr != null && incomeCagr > 0.12) {
      descriptor = "High-Growth";
    } else if (taxRateDelta != null && taxRateDelta > 0.02) {
      descriptor = "Rising-Tax";
    } else if (latestM?.deductionEfficiency != null && latestM.deductionEfficiency < 0.1) {
      descriptor = "Low-Efficiency";
    } else if (latestM?.afterTaxMargin != null && latestM.afterTaxMargin > 0.8) {
      descriptor = "Strong-TakeHome";
    } else if (incomeCagr != null && incomeCagr < -0.05) {
      descriptor = "Income-Declining";
    }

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

  // ── Dynamic year insight (updates with resolvedActiveYear) ──
  const yearInsight = (() => {
    if (!resolvedActiveYear) return null;
    const r = results.find(res => res.year === resolvedActiveYear);
    const m = metricMap[resolvedActiveYear];
    if (!r || !m) return null;

    // Most recent prior year for trend comparison
    const rPrior = results.filter(res => res.year < resolvedActiveYear).sort((a, b) => b.year - a.year)[0] ?? null;
    const mPrior = rPrior ? metricMap[rPrior.year] : null;

    const etr = m.effectiveTaxRate;
    const de  = m.deductionEfficiency;
    const ati = m.afterTaxIncome;
    const ti  = r.summary?.totalIncome;

    // ETR — trend-aware: rising rate is a warning even if absolute level is moderate
    const etrPrior  = mPrior?.effectiveTaxRate ?? null;
    const etrDelta  = etr != null && etrPrior != null ? etr - etrPrior : null;
    const etrRising = etrDelta != null && etrDelta > 0.015;
    const _ps = m.primarySignal;
    const _psOverride = _ps && (_ps.severity === "CRITICAL" || _ps.severity === "HIGH");
    const etrLabel  = etr == null ? null
      : lowIncomeProfile ? (_psOverride ? _ps.override : null) // no "favorable structure" style label
      : _psOverride ? _ps.override
      : etr > 0.25 ? "high tax burden relative to income"
      : etr > 0.15 ? "moderate burden, optimization possible"
      : etr > 0.05 ? "low burden, favorable structure"
      : "minimal burden, most income retained";
    const etrColor  = etr == null ? "var(--text)"
      : (etrRising || etr > 0.25) ? "var(--danger)"
      : etr > 0.15 ? "var(--accent)"
      : "var(--success)";
    const etrGlow   = etr == null ? null
      : (etrRising || etr > 0.25) ? "0 0 8px rgba(var(--danger-rgb),0.35)"
      : etr <= 0.15               ? "0 0 8px rgba(var(--accent2-rgb),0.25)"
      : null;
    const etrTrend  = etrDelta == null ? null
      : etrDelta > 0.015 ? " ↑" : etrDelta < -0.015 ? " ↓" : null;

    // After-tax income — green unless falling vs prior year
    const atiPrior  = mPrior?.afterTaxIncome ?? null;
    // Prior after-tax income must be positive — a zero/negative base gives NaN/Infinity or a flipped sign.
    const atiGrowth = ati != null && atiPrior != null && atiPrior > 0 ? (ati - atiPrior) / atiPrior : null;
    const atiColor  = atiGrowth != null && atiGrowth < -0.05 ? "var(--danger)" : "var(--success)";
    const atiGlow   = atiGrowth != null && atiGrowth > 0.1 ? "0 0 8px rgba(var(--accent2-rgb),0.25)" : null;

    // Below-AGI deduction ratio — low deductions flagged as opportunity (red)
    const dePct    = de != null ? (de * 100).toFixed(1) + "%" : null;
    const deIsHighIncome = ti != null && ti > HIGH_INCOME_THRESHOLD;
    const tiPriorForDe = rPrior?.summary?.totalIncome ?? null;
    // Prior-year income must be positive (a zero/negative base flips the sign) — same rule as the engine's incomeYoY.
    const deIncomeYoY  = ti != null && tiPriorForDe > 0 ? (ti - tiPriorForDe) / tiPriorForDe : null;
    const deIsContracting = deIncomeYoY != null && deIncomeYoY < -0.05;
    const deLabel  = de == null ? null
      : lowIncomeProfile
        ? `${dePct} of total income covered by the standard/itemized deduction`
      : de > 0.2 && deIsContracting
        ? `${dePct} — high ratio reflects contracted income, not active sheltering`
      : de > 0.2
        ? `${dePct}, strong — income effectively sheltered`
      : de > 0.1 && deIsContracting
        ? `${dePct} — elevated by income contraction, not optimization`
      : de > 0.1
        ? `${dePct}, moderate share of income sheltered by the standard/itemized deduction`
      : deIsHighIncome
        ? `${dePct} (standard deduction is flat at this income — this ratio isn't moved by IRA/HSA/401k contributions)`
      : `${dePct}, limited — most income taxed without offsets`;
    const deColor   = de == null || lowIncomeProfile ? "var(--accent)"
      : de > 0.2 && deIsContracting ? "var(--muted)"
      : de > 0.2 ? "var(--success)"
      : de > 0.1 ? "var(--accent)"
      : "var(--danger)";
    const deGlow    = de != null && de < 0.1 && !lowIncomeProfile ? "0 0 8px rgba(var(--danger-rgb),0.3)" : null;

    return {
      year: resolvedActiveYear, ti, ati, etr, de,
      tti: m.taxToIncome,
      tax: r.summary?.totalTax ?? null,
      etrLabel, etrColor, etrGlow, etrTrend,
      deLabel, deColor, deGlow,
      atiColor, atiGlow,
    };
  })();

  // ── Why Engine — explains the drivers behind the active year's numbers ──
  const whyBullets = (() => {
    if (!resolvedActiveYear || !yearInsight) return [];
    const r = results.find(res => res.year === resolvedActiveYear);
    const m = metricMap[resolvedActiveYear];
    if (!r || !m) return [];

    const rPrior   = results.filter(res => res.year < resolvedActiveYear).sort((a, b) => b.year - a.year)[0] ?? null;
    const mPrior   = rPrior ? metricMap[rPrior.year] : null;
    const etr      = m.effectiveTaxRate;
    const de       = m.deductionEfficiency;
    const ti       = r.summary?.totalIncome;
    const tiPrior  = rPrior?.summary?.totalIncome;
    const wagesPct = m.incomeBreakdown?.wagesPct;
    const agiRatio = m.agiRatio;
    const etrPrior = mPrior?.effectiveTaxRate;
    const etrDelta = etr != null && etrPrior != null ? etr - etrPrior : null;
    const atm      = m.afterTaxMargin;

    // Low-income profile: two plain facts, no "ordinary rates apply" / "strong tax base reduction" drivers.
    if (lowIncomeProfile) {
      const plain = [];
      if (de != null) plain.push(`the standard/itemized deduction covers ${(de * 100).toFixed(1)}% of total income`);
      if (r.summary?.totalTax === 0 && r.summary?.taxableIncome > 0) plain.push(`total tax (Line 24) is $0 on $${Math.round(r.summary.taxableIncome).toLocaleString()} of taxable income`);
      return plain;
    }

    const bullets = [];
    const whyIsHighIncome = ti != null && ti > HIGH_INCOME_THRESHOLD;

    // Income grew but deductions didn't keep pace (only when rate is rising)
    if (ti && tiPrior && etrDelta != null && etrDelta > 0.01) {
      const g = ((ti - tiPrior) / tiPrior * 100).toFixed(0);
      bullets.push(whyIsHighIncome
        ? `income +${g}% YoY — deductions are flat by design; 401k/HSA contributions reduce the taxable base`
        : `income +${g}% YoY — deductions didn't scale proportionally`);
    }

    // Below-AGI deduction ratio: low = problem, high = strength
    if (de != null && de < 0.08) {
      bullets.push(whyIsHighIncome
        ? `below-AGI deduction ratio ${(de * 100).toFixed(1)}% — expected at this income level; focus on pre-tax contribution caps, not ratios`
        : `below-AGI deduction ratio ${(de * 100).toFixed(1)}% — taxable income close to gross`);
    } else if (de != null && de > 0.2 && bullets.length < 2) {
      bullets.push(`below-AGI deduction ratio ${(de * 100).toFixed(1)}% — strong tax base reduction`);
    }

    // Wage-heavy income mix (ordinary rates apply — only when meaningful)
    if (wagesPct != null && wagesPct > 0.88 && etr != null && etr > 0.1) {
      bullets.push(`${(wagesPct * 100).toFixed(0)}% W-2 wages — ordinary income rates apply`);
    }

    // No above-the-line adjustments (filler if < 2 bullets)
    if (agiRatio != null && agiRatio > 0.94 && bullets.length < 2) {
      bullets.push(`No above-the-line adjustments reported between total income and AGI — ${(agiRatio * 100).toFixed(0)}% of gross income carries through unchanged`);
    }

    // Positive: strong after-tax retention (filler for low-tax years)
    if (etr != null && etr < 0.1 && atm != null && atm > 0.85 && bullets.length < 2) {
      bullets.push(`${(atm * 100).toFixed(0)}% of total income retained after tax`);
    }

    return bullets.slice(0, 3);
  })();

  // Peak-risk year: highest income + highest ETR + lowest below-AGI deduction ratio
  const peakRiskYear = (() => {
    if (lowIncomeProfile) return null; // no "retroactive optimization review" for a low-income profile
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

  // NR→1040 transition detection
  const nrTransitionYear = (() => {
    if (results.length < 2) return null;
    const sorted = [...results].sort((a, b) => a.year - b.year);
    for (let i = 1; i < sorted.length; i++) {
      if (sorted[i - 1].isNR && !sorted[i].isNR) return sorted[i].year;
    }
    return null;
  })();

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
              Enter your 1040 numbers — no uploads, no SSN, numbers only.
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
                  {YEAR_OPTIONS.map(y => (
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
                  <div className="tv-wiz-step-sub">Type the dollar amounts from your {formType}. Fields marked * are required.</div>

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
              🔒 <span style={{ color: "var(--accent)", fontWeight: 600 }}>Your tax numbers never leave your browser.</span> You type only numbers — no SSN, no names, no addresses, and nothing is stored. (Basic, anonymous page-view analytics only — no tax data is ever sent.)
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

            {/* ── Strategy Detected bar ── */}
            {strategyPhase && ["overview", "horizontal", "vertical"].includes(activeTab) && (
              <div className="tv-strategy-bar">
                {(() => {
                  const ps = resolvedActiveYear && metricMap[resolvedActiveYear]?.primarySignal;
                  let badgeText = "Strategy Detected";
                  let lookupKey = "Strategy Detected";
                  // Low-income profile: nothing here is a "strategy" — neutral badge, and never "Strategy Confirmed".
                  if (lowIncomeProfile) { badgeText = "Year Summary"; lookupKey = "Year Summary"; }
                  if (!ps || (lowIncomeProfile && ps.severity === "POSITIVE")) return (
                    <Tip tip={BADGE_TOOLTIPS[lookupKey] ?? ""}>
                      <span className="tv-strategy-badge">{badgeText}</span>
                    </Tip>
                  );
                  if (ps.severity === "CRITICAL")                                    { badgeText = "⚠ Income Alert";       lookupKey = "Income Alert"; }
                  else if (ps.severity === "HIGH")                                   { badgeText = "⚠ Signal Distorted";   lookupKey = "Signal Distorted"; }
                  else if (ps.severity === "MEDIUM" && ps.flag === "ONE_TIME_EVENT") { badgeText = "⚠ Event Detected";     lookupKey = "Event Detected"; }
                  else if (ps.severity === "MEDIUM")                                 { badgeText = "⚠ Signal Mixed";       lookupKey = "Signal Mixed"; }
                  else if (ps.severity === "POSITIVE")                               { badgeText = "✓ Strategy Confirmed"; lookupKey = "Strategy Confirmed"; }
                  return (
                    <Tip tip={BADGE_TOOLTIPS[lookupKey] ?? ""}>
                      <span className="tv-strategy-badge">{badgeText}</span>
                    </Tip>
                  );
                })()}
                <div style={{ display: "flex", flexDirection: "column", gap: 6, flex: 1, minWidth: 0 }}>

                  {/* Dynamic — updates on chart hover */}
                  {yearInsight && (
                    <span key={yearInsight.year} className="tv-strategy-text tv-year-insight">
                      <strong>{yearInsight.year}</strong>
                      {" — "}
                      <Tip tip="How much you earned before any taxes or adjustments — Total Income (1040 Line 9)">Gross income</Tip>:{" "}
                      <strong>{$v(yearInsight.ti)}</strong>
                      {" · "}<Tip tip="How much you kept after all taxes were paid — Total Income − Total Tax">After-tax</Tip>:{" "}
                      <strong style={{ color: yearInsight.atiColor, textShadow: yearInsight.atiGlow ?? "none" }}>
                        {$v(yearInsight.ati)}
                      </strong>
                      {yearInsight.ati != null && yearInsight.ti != null && yearInsight.ti > 0 && (
                        <span style={{ color: "var(--muted)", fontSize: 11 }}>
                          {" "}({((yearInsight.ati / yearInsight.ti) * 100).toFixed(0)}% retained)
                        </span>
                      )}
                      {yearInsight.tax === 0 && (
                        <>{" · "}<Tip tip="How much federal tax the return shows in total — Total Tax (1040 Line 24)">Total tax</Tip>:{" "}
                          <strong>$0</strong>
                        </>
                      )}
                      {yearInsight.tax !== 0 && yearInsight.tti != null && (
                        <>{" · "}<Tip tip="How much of your total income went to taxes — Total Tax ÷ Total Income (before deductions)">Tax rate</Tip>:{" "}
                          <strong style={{ color: yearInsight.etrColor, textShadow: yearInsight.etrGlow ?? "none" }}>
                            {pf(yearInsight.tti)}
                          </strong>
                          <span style={{ color: "var(--muted)", fontSize: 11 }}> of total income</span>
                          {yearInsight.etrTrend && (
                            <span style={{ color: yearInsight.etrColor, fontSize: 10, fontFamily: "var(--mono)" }}>
                              {yearInsight.etrTrend}
                            </span>
                          )}
                          {yearInsight.etr != null && (
                            <span style={{ color: "var(--muted)" }}> ({pf(yearInsight.etr)} effective)</span>
                          )}
                          {yearInsight.etrLabel && (
                            <span style={{ color: "var(--muted)" }}> ({yearInsight.etrLabel})</span>
                          )}
                        </>
                      )}
                      {yearInsight.deLabel && (
                        <>{" · "}<Tip tip="How much of total income the standard/itemized deduction shelters — qualitative band based on the Below-AGI Deduction Ratio">Deductions</Tip>:{" "}
                          <strong style={{ color: yearInsight.deColor, textShadow: yearInsight.deGlow ?? "none" }}>
                            {yearInsight.deLabel}
                          </strong>
                        </>
                      )}
                    </span>
                  )}

                  {/* Why Engine — short drivers, keyed to animate on year change */}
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

                  {/* Static — multi-year summary */}
                  <span className="tv-strategy-text" style={{ color: "rgba(var(--white-rgb),0.5)", fontSize: 15 }}>
                    Based on your{" "}
                    <strong style={{ color: "rgba(var(--white-rgb),0.65)" }}>{strategyPhase.years}-year</strong> trend{_lowBase ? "" : <>, with an annualized growth rate of{" "}
                    <strong style={{ color: "rgba(var(--white-rgb),0.65)" }}>{(strategyPhase.cagr * 100).toFixed(1)}%</strong></>}, your <Tip tip="How your multi-year income growth pattern is classified — phase reflects growth rate and stability">financial phase</Tip> is{" "}
                    <strong style={{ color: "rgba(var(--white-rgb),0.65)" }}>{strategyPhase.phase}</strong>.{" "}
                    {strategyPhase.note}
                  </span>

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
              <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 12, marginBottom: 4 }}>
                <span style={{ fontFamily: "var(--mono)", fontSize: 12, color: "var(--muted)", letterSpacing: "0.02em" }}>
                  Tip: In print dialog → Headers and Footers → set to None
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
                                { label: "AFTER-TAX",  val: $v(m?.afterTaxIncome),              color: "var(--success)" },
                                { label: "TAX / INCOME", val: pf(m?.taxToIncome),               color: "var(--accent)" },
                              ].map(row => (
                                <div key={row.label} style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                  <span style={{ color: "var(--muted)", fontFamily: "var(--mono)", fontSize: 12, letterSpacing: "0.12em" }}>{row.label}</span>
                                  <span style={{ fontFamily: "var(--mono)", fontSize: 14, fontWeight: 700, color: row.color }}>{row.val}</span>
                                </div>
                              ))}
                              {m?.healthScore != null && !lowIncomeProfile && (
                                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 4, paddingTop: 4, borderTop: "1px solid var(--border)" }}>
                                  <Tip tip="How healthy your tax position is — composite score 0-100 across income trajectory, tax efficiency, deductions, and signal quality"><span style={{ color: "var(--muted)", fontFamily: "var(--mono)", fontSize: 12, letterSpacing: "0.12em" }}>HEALTH</span></Tip>
                                  <span style={{ fontFamily: "var(--mono)", fontSize: 14, fontWeight: 700, color: healthColorMap[m.healthColor] ?? "var(--text)" }}>{m.healthScore} — {m.healthLabel}</span>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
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
                        <div className="tv-chart-label"><Tip tip="How your income breaks down by source over time — multi-year companion to the Vertical donut">Income Sources</Tip></div>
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
                                <div style={{ display: "flex", justifyContent: "space-around", alignItems: "flex-end", gap: 24, paddingBottom: 8, overflowX: "auto" }}>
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
                                              const pct = d.total > 0 ? (s.amt / d.total) * 100 : 0;
                                              return (
                                                <div key={s.key} style={{ color: s.color, fontFamily: "var(--mono)", fontSize: 13, fontWeight: 600, whiteSpace: "nowrap" }}>
                                                  ${Math.round(s.amt/1000)}K ({pct.toFixed(0)}%)
                                                </div>
                                              );
                                            })}
                                          </div>
                                        </div>
                                        <div style={{ fontFamily: "var(--mono)", fontSize: 14, color: "var(--muted)" }}>{d.year}</div>
                                        {d.lossTotal > 0 && (
                                          <Tip tip={`Positive income $${Math.round(d.total).toLocaleString()} − losses $${Math.round(d.lossTotal).toLocaleString()} = reported total $${Math.round(d.reportedTotal).toLocaleString()}`}>
                                            <div style={{ fontFamily: "var(--mono)", fontSize: 10, color: "var(--danger)", whiteSpace: "nowrap" }}>
                                              ${Math.round(d.total/1000)}K − ${Math.round(d.lossTotal/1000)}K = ${Math.round(d.reportedTotal/1000)}K
                                            </div>
                                          </Tip>
                                        )}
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
                              </>
                            );
                          })()}
                        </div>
                      </div>

                      {/* KPI callout row */}
                      <div className="tv-metric-grid" style={{ marginBottom: 18 }}>
                        <div className="tv-metric-card">
                          <div className="tv-metric-label"><Tip tip={_lowBase ? "How a base year below $10K can distort growth percentages — rate suppressed for accuracy" : "How your income changes over time from your first to latest year — (Last ÷ First)^(1/(n−1)) − 1"}>Income Growth Rate</Tip></div>
                          <div className="tv-metric-value" style={{ fontSize: 20, color: _lowBase ? "var(--muted)" : incomeCagr != null && incomeCagr >= 0 ? "var(--success)" : "var(--danger)" }}>
                            {_lowBase ? "Low base" : incomeCagr != null ? (incomeCagr >= 0 ? "+" : "") + pf(incomeCagr) : "—"}
                          </div>
                          <div style={{ fontSize: 13, color: "var(--muted)", fontFamily: "var(--mono)", marginTop: 4 }}>
                            {trendData[0]?.year} → {trendData[trendData.length - 1]?.year}
                          </div>
                          {(() => {
                            if (!_lowBase || trendData.length < 3) return null;
                            const peakTd = trendData.reduce((a, b) => (b.totalIncome ?? 0) > (a.totalIncome ?? 0) ? b : a);
                            const lastTd = trendData[trendData.length - 1];
                            if (peakTd.year !== lastTd.year && (peakTd.totalIncome ?? 0) > (lastTd.totalIncome ?? 0) * 1.15) {
                              return <div style={{ fontSize: 12, color: "var(--muted)", fontFamily: "var(--mono)", marginTop: 3, lineHeight: 1.4 }}>
                                Growth concentrated early, peak in {peakTd.year} then pullback.
                              </div>;
                            }
                            return null;
                          })()}
                        </div>
                        <div className="tv-metric-card">
                          <div className="tv-metric-label"><Tip tip={_lowBase ? "How a base year below $10K can distort growth percentages — rate suppressed for accuracy" : "How your after-tax income changes over time from your first to latest year — (Last ÷ First)^(1/(n−1)) − 1"}>Take-Home Growth Rate</Tip></div>
                          <div className="tv-metric-value" style={{ fontSize: 20, color: _lowBase ? "var(--muted)" : afterTaxCagr != null && afterTaxCagr >= 0 ? "var(--success)" : "var(--danger)" }}>
                            {_lowBase ? "Low base" : afterTaxCagr != null ? (afterTaxCagr >= 0 ? "+" : "") + pf(afterTaxCagr) : "—"}
                          </div>
                          <div style={{ fontSize: 13, color: "var(--muted)", fontFamily: "var(--mono)", marginTop: 4 }}>
                            {trendData[0]?.year} → {trendData[trendData.length - 1]?.year}
                          </div>
                        </div>
                        <div className="tv-metric-card">
                          <div className="tv-metric-label"><Tip tip="How your effective tax rate shifted from your first to most recent year — change in (Total Tax ÷ Taxable Income)">Effective Tax Rate Change</Tip></div>
                          <div className="tv-metric-value" style={{ fontSize: 20, color: taxRateDelta == null ? "var(--muted)" : taxRateDelta > 0 ? "var(--danger)" : "var(--success)" }}>
                            {taxRateDelta != null ? (taxRateDelta > 0 ? "+" : "") + (taxRateDelta * 100).toFixed(1) + " percentage points" : "—"}
                          </div>
                          <div style={{ fontSize: 13, color: "var(--muted)", fontFamily: "var(--mono)", marginTop: 4 }}>first vs last year</div>
                        </div>
                      </div>

                      {/* Gross Income vs Take-Home Income (line) */}
                      <div className="tv-chart-block">
                        <div className="tv-chart-label"><Tip tip="How earnings compare to what you kept after taxes">Gross Income vs Take-Home Income</Tip></div>
                        <div className="tv-chart-box" style={{ padding: "12px 4px 6px" }}>
                          <ResponsiveContainer width="100%" height={290}>
                            <LineChart data={hChartData} margin={{ top: 24, right: 28, bottom: 16, left: 50 }} onMouseMove={onChartMove} onMouseLeave={onChartLeave}>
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
                                dot={{ r: 3, fill: cssVar("--chart-after-tax"), strokeWidth: 0 }} activeDot={{ r: 5, strokeWidth: 0 }} name="After-Tax"
                                strokeOpacity={metricOpacity("afterTax")} isAnimationActive={false}>
                                <LabelList dataKey="afterTax" position="bottom" offset={8}
                                  formatter={(v) => "$" + (Math.abs(v) >= 1_000_000 ? (v/1_000_000).toFixed(1)+"M" : Math.round(v/1000)+"K")}
                                  fill={cssVar("--chart-after-tax")} fontSize={11} fontFamily="Space Mono, monospace" isAnimationActive={false} />
                              </Line>
                            </LineChart>
                          </ResponsiveContainer>
                        </div>
                      </div>

                      {/* Tax Burden Comparison (bar) */}
                      <div className="tv-chart-block">
                        <div className="tv-chart-label"><Tip tip="How much of your income went to taxes each year">Tax Burden Comparison</Tip></div>
                        <div className="tv-chart-box" style={{ padding: "12px 4px 6px" }}>
                          <ResponsiveContainer width="100%" height={180}>
                            <BarChart data={hChartData} margin={{ top: 24, right: 28, bottom: 4, left: 8 }} barGap={3} barCategoryGap="32%" onMouseMove={onBarMove} onMouseLeave={onBarLeave}>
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
                                  formatter={(v) => v == null ? "" : v.toFixed(1) + "%"}
                                  fill={cssVar("--text")} fontSize={11} fontFamily="Space Mono, monospace" />
                              </Bar>
                              <Bar dataKey="effectiveTaxRate" fill={cssVar("--chart-effective-rate")} name="Effective Tax Rate (taxable income)" radius={[3,3,0,0]} isAnimationActive={false}>
                                {hChartData.map((entry) => (
                                  <Cell key={entry.year} fill={cssVar("--chart-effective-rate")} fillOpacity={
                                    (barHoverYear && entry.year !== String(barHoverYear) ? 0.3 : 1) * metricOpacity("etr")
                                  } />
                                ))}
                                <LabelList dataKey="effectiveTaxRate" position="top" offset={4}
                                  formatter={(v) => v == null ? "" : v.toFixed(1) + "%"}
                                  fill={cssVar("--text")} fontSize={11} fontFamily="Space Mono, monospace" />
                              </Bar>
                            </BarChart>
                          </ResponsiveContainer>
                          <div style={{ display: "flex", gap: 16, fontFamily: "var(--mono)", fontSize: 14, color: "var(--muted)", marginTop: 8, justifyContent: "center" }}>
                            <Tip tip="How your true tax rate is calculated — Total Tax ÷ Taxable Income">Effective Tax Rate (taxable income) ?</Tip>
                            <Tip tip="How much of your total income went to taxes — Total Tax ÷ Total Income (before deductions)">Tax / Income (total income) ?</Tip>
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
                    <span style={{ color: "var(--muted)", fontSize: 13 }}>personal P&amp;L structure</span>
                  </div>
                  {vResult && vMetric ? (
                    <>
                      {/* Two-column: pie + ratios */}
                      <div className="tv-v-grid">
                        {/* Income Composition Donut */}
                        <div>
                          <div className="tv-chart-block" style={{ marginBottom: 0 }}>
                            <div className="tv-chart-label"><Tip tip="How your income breaks down by source — wages, investments, dividends, and other">Where Income Comes From</Tip></div>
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
                                        ■ {d.name} {d.name === "Cap Gains" && vCapLoss ? "net loss" : d.value.toFixed(1) + "%"}
                                      </span>
                                    ))}
                                  </div>
                                  {vCapLoss != null && (
                                    <div style={{ fontFamily: "var(--mono)", fontSize: 13, color: "var(--danger)", textAlign: "center", marginTop: 6, opacity: 0.8 }}>
                                      Capital losses of ${vCapLoss.toLocaleString()} offset total income this year and are not shown in composition above.
                                    </div>
                                  )}
                                </>
                              ) : (
                                <div style={{ color: "var(--muted)", fontFamily: "var(--mono)", fontSize: 16, textAlign: "center", padding: 24 }}>
                                  No income breakdown data
                                </div>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* P&L Ratios table */}
                        <div>
                          <div className="tv-chart-block" style={{ marginBottom: 0 }}>
                            <div className="tv-chart-label"><Tip tip="How your income flows from what you earn to what gets taxed to what you keep">Income & Tax Summary</Tip></div>
                            <div className="tv-chart-box" style={{ padding: 0 }}>
                              <table className="tv-ratio-table" style={{ width: "100%" }}>
                                <tbody>
                                  {[
                                    { label: "Total Income",         val: $v(vResult.summary?.totalIncome),           accent: false, tip: null },
                                    { label: "Adjusted Gross Income", val: $v(vResult.summary?.adjustedGrossIncome),   accent: false, tip: "How your gross income is reduced by pre-tax adjustments — Total Income − Adjustments" },
                                    { label: "Taxable Income",       val: $v(vResult.summary?.taxableIncome),         accent: false, tip: "How much of your income is actually subject to tax — AGI − Deductions" },
                                    { label: "Total Tax",            val: $v(vResult.summary?.totalTax),              accent: false, tip: null },
                                    { label: "After-Tax Income",     val: $v(vMetric.afterTaxIncome),                 accent: true,  tip: "How much you kept after all taxes were paid — Total Income − Total Tax" },
                                    { label: "Adjusted Gross / Total", val: pf(vMetric.agiRatio),                     accent: false, tip: "How much of your income remains after pre-tax adjustments — AGI ÷ Total Income" },
                                    { label: "Taxable / Adjusted Gross", val: pf(vMetric.taxableRatio),               accent: false, tip: "How much of your adjusted income ends up being taxed — Taxable Income ÷ AGI" },
                                    { label: "Effective Tax Rate",   val: pf(vMetric.effectiveTaxRate),               accent: false, tip: "How your true tax rate is calculated — Total Tax ÷ Taxable Income" },
                                    { label: "After-Tax Margin",     val: pf(vMetric.afterTaxMargin),                 accent: true,  tip: "How much of your total income you actually keep — (Total Income − Total Tax) ÷ Total Income" },
                                    { label: "Below-AGI Deduction Ratio", val: pf(vMetric.deductionEfficiency),            accent: false, tip: "How much of total income the standard/itemized deduction shelters — (AGI − Taxable Income) ÷ Total Income. Doesn't include above-the-line adjustments like IRA/HSA contributions" },
                                  ].map(row => (
                                    <tr key={row.label}>
                                      <td>{row.tip ? <Tip tip={row.tip}>{row.label}</Tip> : row.label}</td>
                                      <td style={{ color: row.accent ? "var(--success)" : "var(--accent2)" }}>{row.val}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Health Score card */}
                      {vMetric?.healthScore != null && !lowIncomeProfile && (
                        <div style={{ marginTop: 16, padding: "16px 20px", background: "var(--bg)", border: "1px solid var(--border)", borderRadius: 10, display: "flex", alignItems: "center", gap: 20 }}>
                          <div style={{ textAlign: "center", flexShrink: 0 }}>
                            <div style={{ fontFamily: "var(--mono)", fontSize: 36, fontWeight: 700, color: healthColorMap[vMetric.healthColor], lineHeight: 1 }}>{vMetric.healthScore}</div>
                            <div style={{ fontFamily: "var(--mono)", fontSize: 13, letterSpacing: "0.1em", color: "var(--muted)", marginTop: 4 }}><Tip tip="How healthy your tax position is — composite score 0-100 across income trajectory, tax efficiency, deductions, and signal quality">HEALTH SCORE</Tip></div>
                          </div>
                          <div>
                            <div style={{ fontFamily: "var(--mono)", fontSize: 17, fontWeight: 700, color: healthColorMap[vMetric.healthColor], marginBottom: 4 }}><Tip tip="How healthy your tax position is on a 0-100 scale across 5 bands from Critical to Strong">{vMetric.healthLabel}</Tip></div>
                            <div style={{ fontSize: 15, color: "var(--muted)", lineHeight: 1.6 }}>
                              Based on income trajectory, tax efficiency, deduction structure, and signal quality.
                              {vMetric.primarySignal && (
                                <span style={{ color: healthColorMap[vMetric.healthColor] }}>{" "}Primary flag: {vMetric.primarySignal.flag.replace(/_/g, " ")}</span>
                              )}
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Signal Quality card */}
                      {vMetric.primarySignal && (
                        <div className="tv-iblock" style={{
                          marginTop: 20,
                          borderColor: vMetric.primarySignal.severity === "POSITIVE" ? "var(--success)"
                            : vMetric.primarySignal.severity === "MEDIUM" ? "var(--accent)"
                            : "var(--danger)",
                        }}>
                          <div className="tv-iblock-title" style={{
                            borderLeftColor: vMetric.primarySignal.severity === "POSITIVE" ? "var(--success)"
                              : vMetric.primarySignal.severity === "MEDIUM" ? "var(--accent)"
                              : "var(--danger)",
                          }}><Tip tip="How TaxVista validates whether your tax metrics reflect real optimization or hidden distortion">Signal Quality</Tip></div>
                          <div style={{ display: "flex", gap: 16, flexWrap: "wrap", marginBottom: 8 }}>
                            <div>
                              <Tip tip="How the year's signal pattern is classified — see flag for specific meaning"><span style={{ fontFamily: "var(--mono)", fontSize: 13, color: "var(--muted)", letterSpacing: "0.08em" }}>STATUS </span></Tip>
                              <Tip tip={FLAG_TOOLTIPS[vMetric.primarySignal.flag] ?? ""}><span style={{ fontFamily: "var(--mono)", fontSize: 15, fontWeight: 700, color: "var(--text)" }}>
                                {vMetric.primarySignal.flag.replace(/_/g, " ")}
                              </span></Tip>
                            </div>
                            <div>
                              <Tip tip="How serious the signal flag is — see severity value for specific level"><span style={{ fontFamily: "var(--mono)", fontSize: 13, color: "var(--muted)", letterSpacing: "0.08em" }}>SEVERITY </span></Tip>
                              <Tip tip={SEVERITY_TOOLTIPS[vMetric.primarySignal.severity] ?? ""}><span style={{
                                fontFamily: "var(--mono)", fontSize: 15, fontWeight: 700,
                                color: vMetric.primarySignal.severity === "POSITIVE" ? "var(--success)"
                                  : vMetric.primarySignal.severity === "MEDIUM" ? "var(--accent)"
                                  : "var(--danger)",
                              }}>{vMetric.primarySignal.severity}</span></Tip>
                            </div>
                          </div>
                          <p style={{ fontSize: 17, color: "var(--text)", lineHeight: 1.7 }}>
                            {vMetric.primarySignal.override}
                          </p>
                        </div>
                      )}

                      {/* Insight signals */}
                      {vMetric.insights && (
                        <div className="tv-iblock" style={{ marginTop: 20 }}>
                          <div className="tv-iblock-title">{vResult.year} Signal Summary</div>
                          {vMetric.insights.summary?.map((s, i) => (
                            <p key={i}
                              className={activeMetric ? (s.metric === activeMetric ? "tv-insight-active" : "tv-insight-dim") : ""}
                              onMouseEnter={() => s.metric && setActiveMetric(s.metric)}
                              onMouseLeave={() => setActiveMetric(null)}
                            >{s.text}</p>
                          ))}
                          <div className="tv-signal-row">
                            {Object.entries(vMetric.insights.signals).map(([key, sig]) =>
                              sig ? <span key={key} className={`tv-signal ${sig.level}`}>{sig.label}</span> : null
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
                    <span style={{ color: "var(--muted)", fontSize: 13 }}>financial intelligence</span>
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
                            Your tax profile changed materially in {nrTransitionYear} as you transitioned from non-resident (1040-NR) to U.S. resident filing. This expanded your taxable base and increased exposure to ordinary income tax rates.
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
                              {r.year} was your most tax-exposed year: peak income, highest effective tax rate, and lowest below-AGI deduction ratio across all years analyzed. This is the highest-leverage year for retroactive optimization review.
                            </p>
                          )}
                          {nrTransitionYear === r.year && (
                            <p style={{ color: "var(--accent)", fontSize: 15 }}>
                              Your tax profile changed materially in {r.year} as you transitioned from non-resident (1040-NR) to U.S. resident filing. This expanded your taxable base and increased exposure to ordinary income tax rates.
                            </p>
                          )}
                          <div className="tv-signal-row">
                            {Object.entries(m.insights.signals).map(([key, sig]) =>
                              sig ? <span key={key} className={`tv-signal ${sig.level}`}>{sig.label}</span> : null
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
                      Your tax return (Form 1040) shows what was taxed — not your full financial picture. Here are a few things it doesn't fully capture:
                    </p>
                    {[
                      { title: "Investments you didn't sell", text: "If your investments went up or down but you didn't sell them, it won't show here. Your real financial situation could be better — or worse — than this report suggests." },
                      { title: "Changes in your overall wealth", text: "Things like your home increasing in value or your business growing are not included. Your net worth may have changed without showing up on your tax return." },
                      { title: "Income you haven't received yet", text: "Future bonuses, stock vesting, or deferred pay aren't included. Next year could look very different." },
                      { title: "Missed opportunities to lower taxes", text: "This report shows what you paid — not what you could have saved. Things like retirement contributions or tax strategies may reduce your taxes but aren't visible here." },
                      { title: "One-time events", text: "A big gain, job change, or unusual income can make one year look very different. It may not reflect your normal situation." },
                    ].map((item, i) => (
                      <div key={i} style={{ marginBottom: 10 }}>
                        <p style={{ fontWeight: 700, fontSize: 15, color: "var(--text)", marginBottom: 2 }}>{i + 1}. {item.title}</p>
                        <p style={{ fontSize: 15, color: "rgba(var(--white-rgb),0.6)", lineHeight: 1.65, paddingLeft: 16 }}>{item.text}</p>
                      </div>
                    ))}
                    <p style={{ color: "var(--accent)", fontSize: 17, textAlign: "center", marginTop: 16, fontFamily: "var(--mono)", fontWeight: 500 }}>
                      Think of this as a snapshot — not the full story of your finances.
                    </p>
                    <p style={{ fontSize: 13, color: "var(--muted)", textAlign: "center", marginTop: 10, borderTop: "1px solid var(--border)", paddingTop: 10, lineHeight: 1.6 }}>
                      This report is based solely on filed tax return data.<br />It is not financial or tax advice.
                    </p>
                  </div>
                </>
              )}

            </div>
            </div>{/* tv-dashboard-body */}
            <div className="tv-privacy-footer">
              🔒 Nothing you enter leaves your browser.
            </div>
          </div>
        )}

        {/* ── Print Report — 4-page restructured layout ── */}
        {results.length > 0 && (() => {
          // Pre-compute deep analysis data (shared across pages)
          const _sorted = [...results].sort((a, b) => a.year - b.year);
          const _multi = _sorted.length > 1;
          const _first = _sorted[0];
          const _last  = _sorted[_sorted.length - 1];
          const _mFirst = metricMap[_first.year];
          const _mLast  = metricMap[_last.year];
          const _fmtD = (v) => v != null ? "$" + Math.round(v).toLocaleString() : "—";
          const _fmtP = (v) => v != null ? (v * 100).toFixed(1) + "%" : "—";
          const _lb = _first.summary?.totalIncome != null && _first.summary.totalIncome < 10000;
          // Income rose first→last while total tax fell: "tax drag" messaging does not apply.
          const _incomeRoseTaxFell = _first.summary?.totalIncome != null && _last.summary?.totalIncome != null && _last.summary.totalIncome > _first.summary.totalIncome
            && _first.summary?.totalTax != null && _last.summary?.totalTax != null && _last.summary.totalTax < _first.summary.totalTax;

          // Signal tags
          const _latestM = _tdN ? metricMap[_tdN.year] : null;
          const _latestR = _tdN ? results.find(r => r.year === _tdN.year) : null;
          const _tags = [];
          if (incomeCagr != null && incomeCagr > 0.12) {
            _tags.push({ text: "High Growth", cls: "pos" });
            if (strategyPhase?.phase === "High Growth with Recent Correction") _tags.push({ text: "Recent Correction", cls: "warn" });
          }
          else if (incomeCagr != null && incomeCagr < -0.05) _tags.push({ text: "Income Declining", cls: "neg" });
          if (taxRateDelta != null && taxRateDelta > 0.02) _tags.push({ text: "Rising Tax", cls: "neg" });
          if (_latestM?.deductionEfficiency != null && _latestM.deductionEfficiency < 0.1) _tags.push({ text: "Low Deduction Ratio", cls: "warn" });
          else if (_latestM?.deductionEfficiency != null && _latestM.deductionEfficiency > 0.2) _tags.push({ text: "Strong Deductions", cls: "pos" });
          if (_latestM?.afterTaxMargin != null && _latestM.afterTaxMargin > 0.8) _tags.push({ text: "Strong Take-Home", cls: "pos" });
          if (lowIncomeProfile) _tags.length = 0; // no judgement tags → headline falls back to "FINANCIAL OVERVIEW"

          const _headline = _tags.length > 0 ? _tags.slice(0, 2).map(t => t.text.toUpperCase()).join(" · ") : "FINANCIAL OVERVIEW";

          const _explain = (() => {
            if (lowIncomeProfile) return "Summary of the income and tax figures you entered.";
            if (incomeCagr != null && incomeCagr > 0.12 && taxRateDelta != null && taxRateDelta > 0.02) return "Income rising fast, but tax efficiency is not keeping pace.";
            if (incomeCagr != null && incomeCagr > 0.12) return "Income growing rapidly — early optimization has the highest lifetime impact.";
            if (taxRateDelta != null && taxRateDelta > 0.02) return "Tax burden increasing — more income is being lost to taxes.";
            if (_latestM?.deductionEfficiency != null && _latestM.deductionEfficiency < 0.1) return "Below-AGI deduction ratio is low — taxable income is close to total income.";
            if (_latestM?.afterTaxMargin != null && _latestM.afterTaxMargin > 0.8) return "Strong after-tax performance — most of total income preserved after tax.";
            return "Review your income structure and tax efficiency below.";
          })();

          const _impact = (() => {
            if (lowIncomeProfile) return null;
            if (taxRateDelta != null && taxRateDelta > 0.02 && incomeCagr != null && incomeCagr > 0.1) return "Without adjustment, taxes will scale faster than income growth.";
            if (_latestM?.effectiveTaxRate != null && _latestM.effectiveTaxRate > 0.2) return "High tax burden — over 20% of income going to federal tax.";
            if (_latestM?.deductionEfficiency != null && _latestM.deductionEfficiency < 0.08) return "Almost no taxable income reduced through deductions.";
            return null;
          })();

          // Priority actions
          const _actions = [];
          if (_latestM?.deductionEfficiency != null && _latestM.deductionEfficiency < 0.15 && _latestR?.summary?.totalIncome) {
            const _dePct = (_latestM.deductionEfficiency * 100).toFixed(1);
            _actions.push({ action: "Review whether itemizing would beat the standard deduction", reason: `Your below-AGI deduction ratio is ${_dePct}% of total income, reflecting the standard deduction. This ratio only moves with itemized deductions (mortgage interest, SALT, charitable giving, medical) — above-the-line moves like 401k, IRA, and HSA contributions reduce your overall tax bill but don't change this specific ratio, since they're already subtracted before AGI is calculated.` });
          }
          if (_latestM?.deductionEfficiency != null && _latestM.deductionEfficiency < 0.1) _actions.push({ action: "Reduce taxable income exposure", reason: `Beyond retirement, evaluate HSA eligibility, student loan interest deduction, and above-the-line adjustments.` });
          if (taxRateDelta != null && taxRateDelta > 0.02) _actions.push({ action: "Review tax withholding accuracy", reason: `Effective tax rate increased by ${(taxRateDelta * 100).toFixed(1)} percentage points. Verify W-4 reflects current income.` });
          if (incomeCagr != null && incomeCagr > 0.08) _actions.push({ action: "Shift income mix toward tax-advantaged sources", reason: "Capital gains and qualified dividends are taxed at 0–20% vs ordinary rates of 22–37%." });
          if (_actions.length === 0) _actions.push({ action: "Conduct annual deduction and contribution audit", reason: "Ensure all eligible deductions are claimed and pre-tax contributions are near annual limits." });
          if (lowIncomeProfile) _actions.length = 0; // no Priority Actions section for a low-income profile

          // Prose summary for page 1
          const _proseParts = [];
          const _zeroTaxLatest = _latestR?.summary?.totalTax === 0;
          if (_latestR && _latestM) {
            // $0 total tax: say so plainly instead of "kept … after federal taxes — an effective tax rate of 0.0%".
            if (_zeroTaxLatest) _proseParts.push(`In ${_latestR.year}, you reported ${_fmtD(_latestR.summary?.totalIncome)} in total income and $0 in total tax (Line 24).`);
            else _proseParts.push(`In ${_latestR.year}, you earned ${_fmtD(_latestR.summary?.totalIncome)} in total income and kept ${_fmtD(_latestM.afterTaxIncome)} after federal taxes — an effective tax rate of ${_fmtP(_latestM.effectiveTaxRate)} (based on taxable income)${_latestM.afterTaxMargin != null ? `, with an after-tax margin (share of total income kept after tax) of ${_fmtP(_latestM.afterTaxMargin)}` : ""}.`);
            if (_multi && taxRateDelta != null && Math.abs(taxRateDelta) > 0.01) {
              _proseParts.push(`Over ${_first.year}–${_last.year}, your effective tax rate ${taxRateDelta > 0 ? "increased" : "decreased"} by ${Math.abs(taxRateDelta * 100).toFixed(1)} percentage points${_lb ? " as income moved from a near-zero base into taxable brackets" : ""}.`);
            }
            if (!lowIncomeProfile && _latestM.deductionEfficiency != null && _latestM.deductionEfficiency < 0.1) {
              _proseParts.push(`Below-AGI deduction ratio is low at ${(_latestM.deductionEfficiency * 100).toFixed(1)}% — this reflects the standard/itemized deduction only; it doesn't move with above-the-line contributions like 401k, IRA, or HSA.`);
            }
          }

          // Income helper
          const _incOf = (r) => { const inc = r.income ?? {}; return { wages: inc.wages ?? 0, capitalGains: inc.capitalGains ?? 0, dividends: inc.dividends ?? 0, interest: inc.interest ?? 0, other: inc.additionalIncome ?? 0 }; };

          // Deep analysis bullet arrays (same logic as before, computed once)
          const _incomeBullets = [], _taxBullets = [], _dragBullets = [], _afterTaxBullets = [], _compBullets = [], _dedBullets = [], _summaryBullets = [];

          // Income trend
          if (_multi) {
            const fi = _first.summary?.totalIncome, li = _last.summary?.totalIncome;
            if (fi && li) { if (_lb) { _incomeBullets.push(`Income expanded from ${_fmtD(fi)} (${_first.year}) to ${_fmtD(li)} (${_last.year}). The starting base was below $10,000, which distorts percentage-based metrics.`); } else { const g = ((li - fi) / fi * 100).toFixed(0); _incomeBullets.push(`Total income: ${_fmtD(fi)} (${_first.year}) → ${_fmtD(li)} (${_last.year}) — ${g}% total change.`); } }
            if (incomeCagr != null && !_lb && lowIncomeProfile) _incomeBullets.push(`Annualized growth rate: ${(incomeCagr * 100).toFixed(1)}%.`);
            else if (incomeCagr != null && !_lb) _incomeBullets.push(`Annualized growth rate: ${(incomeCagr * 100).toFixed(1)}%. ${incomeCagr > 0.2 ? "Exceptionally fast — sustainability should be monitored." : incomeCagr > 0.08 ? "Above-average growth creating compounding value." : incomeCagr > 0 ? "Modest growth near inflation levels." : "Income contracting in real terms."}`);
            else if (_lb) _incomeBullets.push(`Low-base distortion: ${_first.year} income of ${_fmtD(_first.summary?.totalIncome)} suppresses percentage-based metrics.`);
            const incs = _sorted.map(r => r.summary?.totalIncome).filter(v => v != null);
            // A prior-year income <= 0 has no meaningful % change (NaN/Infinity or flipped sign) — show "—" for that step.
            // A positive year followed by a loss year is a real decline and prints its percentage.
            if (incs.length >= 3) { const yoy = incs.slice(1).map((v, i) => `${_sorted[i].year}→${_sorted[i+1].year}: ${incs[i] > 0 ? ((v - incs[i]) / incs[i] * 100).toFixed(0) + "%" : "—"}`).join("; "); _incomeBullets.push(`Year-over-year: ${yoy}.`); }
          } else if (_first.summary?.totalIncome) _incomeBullets.push(`Single-year total income: ${_fmtD(_first.summary.totalIncome)}.`);

          // Tax trend (condensed: range + delta, not per-year)
          if (_multi && lowIncomeProfile) {
            // Plain first→last figures in dollars; no "favorable shift" and no percentage change from or to $0.
            const etrVals = _sorted.map(r => ({ y: r.year, e: metricMap[r.year]?.effectiveTaxRate })).filter(x => x.e != null);
            if (etrVals.length >= 2) _taxBullets.push(`Effective tax rate: ${_fmtP(etrVals[0].e)} (${etrVals[0].y}) → ${_fmtP(etrVals[etrVals.length-1].e)} (${etrVals[etrVals.length-1].y}).`);
            if (_first.summary?.totalTax != null && _last.summary?.totalTax != null) _taxBullets.push(`Total tax: ${_fmtD(_first.summary.totalTax)} (${_first.year}) → ${_fmtD(_last.summary.totalTax)} (${_last.year}).`);
          } else if (_multi) {
            const etrVals = _sorted.map(r => ({ y: r.year, e: metricMap[r.year]?.effectiveTaxRate })).filter(x => x.e != null);
            if (etrVals.length >= 2) _taxBullets.push(`Effective tax rate: ${_fmtP(etrVals[0].e)} (${etrVals[0].y}) → ${_fmtP(etrVals[etrVals.length-1].e)} (${etrVals[etrVals.length-1].y}). ${etrVals[etrVals.length-1].e > 0.25 ? "Current rate is high — wage-heavy in upper brackets." : etrVals[etrVals.length-1].e > 0.15 ? "Moderate burden at current level." : "Current rate is relatively low."}`);
            if (taxRateDelta != null) { if (taxRateDelta > 0.02) _taxBullets.push(`Rate increased ${(taxRateDelta * 100).toFixed(1)}pp${_lb ? " — driven by income entering taxable brackets from near-zero base." : " — income outpacing deduction scaling."}`); else if (taxRateDelta < -0.02) _taxBullets.push(`Rate decreased ${Math.abs(taxRateDelta * 100).toFixed(1)}pp — favorable shift.`); else _taxBullets.push(`Rate stable (${(taxRateDelta * 100).toFixed(1)}pp change).`); }
          } else if (_mFirst?.effectiveTaxRate != null) _taxBullets.push(`Effective tax rate: ${_fmtP(_mFirst.effectiveTaxRate)}.`);

          // Tax drag (section omitted for a low-income profile)
          if (_multi && !lowIncomeProfile) { const fa = _mFirst?.afterTaxIncome, la = _mLast?.afterTaxIncome, fi2 = _first.summary?.totalIncome, li2 = _last.summary?.totalIncome; if (fa && la && fi2 && li2 && fi2 > 0 && fa > 0) { const id = li2 - fi2, ad = la - fa; if (id > 0 && ad < 0) { _dragBullets.push(`Over ${_first.year}–${_last.year}: gross income rose ${_fmtD(id)} but after-tax income fell ${_fmtD(-ad)} — taxes grew faster than income over the period.`); } else if (id > 0 && ad > id) { _dragBullets.push(`Over ${_first.year}–${_last.year}: gross income rose ${_fmtD(id)} and total tax fell ${_fmtD(ad - id)}, so after-tax income grew by more than gross income.`); } else if (id > 0 && (id - ad) / id >= 0.05) { const mr = (id - ad) / id; _dragBullets.push(`Over ${_first.year}–${_last.year}: income +${_fmtD(id)}, after-tax +${_fmtD(ad)}. Taxes absorbed ${_fmtD(id - ad)} of income growth (${(mr * 100).toFixed(0)}%). Without optimization, this leakage will compound as income rises.`); _dragBullets.push(`Per $1.00 earned: $${mr.toFixed(2)} to taxes, $${(1 - mr).toFixed(2)} retained (${(mr * 100).toFixed(0)}% absorption rate).`); } } const ms = _sorted.map(r => ({ y: r.year, m: metricMap[r.year]?.afterTaxMargin })).filter(x => x.m != null); if (ms.length >= 2) { const d = ms[ms.length-1].m - ms[0].m; if (Math.abs(d) > 0.02) _dragBullets.push(`After-tax margin ${d > 0 ? "improved" : "declined"} from ${_fmtP(ms[0].m)} to ${_fmtP(ms[ms.length-1].m)}.`); } }

          // After-tax (condensed: first→last + latest margin only)
          if (_multi) {
            if (_mFirst?.afterTaxIncome && _mLast?.afterTaxIncome) _afterTaxBullets.push(`After-tax income: ${_fmtD(_mFirst.afterTaxIncome)} (${_first.year}) → ${_fmtD(_mLast.afterTaxIncome)} (${_last.year}).`);
            if (_mLast?.afterTaxMargin != null && lowIncomeProfile) _afterTaxBullets.push(`${_last.year} after-tax margin: ${_fmtP(_mLast.afterTaxMargin)} (total income minus total tax, as a share of total income).`);
            else if (_mLast?.afterTaxMargin != null) _afterTaxBullets.push(`${_last.year} after-tax margin: ${_fmtP(_mLast.afterTaxMargin)} of total income kept after tax — ${_mLast.afterTaxMargin > 0.85 ? "strong" : _mLast.afterTaxMargin > 0.7 ? "moderate" : "significant tax drag"}.`);
          } else if (_mFirst?.afterTaxIncome != null) _afterTaxBullets.push(`After-tax income: ${_fmtD(_mFirst.afterTaxIncome)}, margin: ${_fmtP(_mFirst.afterTaxMargin)}.`);

          // Composition (condensed: latest year only + trend note if multi)
          {
            const vLast = _incOf(_last); const tLast = vLast.wages + vLast.capitalGains + vLast.dividends + vLast.interest + vLast.other;
            if (tLast > 0 && lowIncomeProfile) { _compBullets.push(`${_last.year}: ${((vLast.wages / tLast) * 100).toFixed(0)}% of the income sources entered are W-2 wages.`); }
            else if (tLast > 0) { const wL = vLast.wages / tLast; _compBullets.push(`${_last.year}: ${wL >= 0.95 ? "Entirely W-2 wages — ordinary rates apply" : wL >= 0.8 ? `${(wL*100).toFixed(0)}% wages, ${((1-wL)*100).toFixed(0)}% investment` : `Mixed — ${(wL*100).toFixed(0)}% wages, ${((1-wL)*100).toFixed(0)}% investment/other`}.`); }
            if (_multi && !lowIncomeProfile) { const vF = _incOf(_first); const tF = vF.wages + vF.capitalGains + vF.dividends + vF.interest + vF.other; if (tF > 0 && tLast > 0) { const wF = vF.wages / tF; const wL2 = vLast.wages / tLast; if (Math.abs(wL2 - wF) > 0.05) _compBullets.push(`Wage concentration ${wL2 > wF ? "increased" : "decreased"} from ${(wF*100).toFixed(0)}% to ${(wL2*100).toFixed(0)}% over the period.`); else if (wL2 >= 0.95 && wF >= 0.95) _compBullets.push("Income remains fully W-2 across all years — limited tax flexibility."); } }
          }

          // Deductions (condensed: latest + trend delta only)
          if (_mLast?.deductionEfficiency != null && lowIncomeProfile) { _dedBullets.push(`${_last.year}: ${_fmtP(_mLast.deductionEfficiency)} of total income offset by the standard/itemized deduction.`); }
          else if (_mLast?.deductionEfficiency != null) { const d = _mLast.deductionEfficiency; _dedBullets.push(`${_last.year}: ${_fmtP(d)} of total income offset by the standard/itemized deduction — ${d > 0.2 ? "strong sheltering" : d > 0.1 ? "moderate" : "low; this ratio isn't moved by 401k, IRA, or HSA contributions"}.`); }
          if (_multi && _mFirst?.deductionEfficiency != null && _mLast?.deductionEfficiency != null) { const d = _mLast.deductionEfficiency - _mFirst.deductionEfficiency; if (Math.abs(d) > 0.03) _dedBullets.push(`Below-AGI deduction ratio ${d > 0 ? "increased" : "decreased"} by ${Math.abs(d * 100).toFixed(1)}pp over ${_first.year}–${_last.year}.`); }

          // Summary (section omitted for a low-income profile — no "$1.00 kept per $1.00 earned")
          if (_multi && !lowIncomeProfile) { if (_lb && incomeCagr != null && incomeCagr > 0.1 && taxRateDelta != null && taxRateDelta > 0.03) _summaryBullets.push("Income transitioned from minimal base into taxable territory. Window for establishing tax-efficient habits is now."); else if (incomeCagr != null && incomeCagr > 0.1 && taxRateDelta != null && taxRateDelta > 0.03) _summaryBullets.push("Income growing aggressively but tax burden growing disproportionately."); else if (incomeCagr != null && incomeCagr < 0) _summaryBullets.push("Income contracting — shift to defensive optimization."); if (_mLast?.deductionEfficiency != null && _mLast.deductionEfficiency < 0.08) _summaryBullets.push(`Below-AGI deduction ratio of ${_fmtP(_mLast.deductionEfficiency)} is the largest gap between total income and taxable income this year.`); if (_mLast?.afterTaxMargin != null) _summaryBullets.push(`Retention: ${_fmtP(_mLast.afterTaxMargin)} — $${(_mLast.afterTaxMargin).toFixed(2)} kept per $1.00 earned.`); }

          // What This Means
          const _wtmBullets = [];
          if (lowIncomeProfile) {
            // Two plain statements; none of the margin / itemizing / "what to do next" bullets below apply.
            const _zeroYrs = _sorted.filter(r => r.summary?.totalTax === 0).length;
            if (_zeroYrs > 0) _wtmBullets.push(`Total tax (Line 24) was $0 in ${_zeroYrs} of ${_sorted.length} year${_sorted.length !== 1 ? "s" : ""}.`);
            _wtmBullets.push("Total tax does not include refundable credits such as the Earned Income Tax Credit. Those are reported as payments and can produce a refund even when total tax is $0.");
          } else {
          if (incomeCagr != null && incomeCagr > 0.1 && taxRateDelta != null && taxRateDelta > 0.01) _wtmBullets.push(`Effective tax rate rising ${(taxRateDelta * 100).toFixed(1)}pp while income grows — entering higher tax exposure phase.`);
          else if (incomeCagr != null && incomeCagr > 0.1 && !_incomeRoseTaxFell) _wtmBullets.push(`Income at ${_latestR ? _fmtD(_latestR.summary?.totalIncome) : "current level"} — tax drag will compound without deduction scaling.`);
          if (taxRateDelta != null && taxRateDelta > 0.02) _wtmBullets.push(`The ${(taxRateDelta * 100).toFixed(1)}pp rate increase means take-home margin will continue to compress without structural changes.`);
          if (_latestM?.deductionEfficiency != null && _latestM.deductionEfficiency < 0.1) _wtmBullets.push(`At ${(_latestM.deductionEfficiency * 100).toFixed(1)}% below-AGI deduction ratio, itemizing (if eligible) is the only lever that moves this specific ratio.`);
          if (_latestM?.afterTaxMargin != null && _latestM.afterTaxMargin > 0.85) _wtmBullets.push(`${(_latestM.afterTaxMargin * 100).toFixed(1)}% after-tax margin is strong — priority is protecting this margin as income scales.`);
          if (_wtmBullets.length === 0 && _latestM?.effectiveTaxRate != null) _wtmBullets.push(`Current rate ${_fmtP(_latestM.effectiveTaxRate)} — review deduction strategy annually.`);
          // Closing directive — always present
          if (taxRateDelta != null && taxRateDelta > 0.01) {
            _wtmBullets.push("You are entering a higher tax exposure phase. Without changes, a growing share of your income will be taxed at higher marginal rates.");
            _wtmBullets.push("What to do next: (1) Increase pre-tax contributions immediately. (2) Review withholding and deduction strategy. (3) Shift future income toward tax-advantaged sources.");
          } else if (_latestM?.deductionEfficiency != null && _latestM.deductionEfficiency < 0.15) {
            _wtmBullets.push("Below-AGI deduction ratio is low — that specifically reflects the standard/itemized deduction, not above-the-line contributions.");
            _wtmBullets.push("What to do next: (1) Evaluate whether itemizing would beat the standard deduction. (2) Separately, review 401k, HSA, and IRA contribution levels — these reduce your overall tax bill but won't change this ratio. (3) Review deduction strategy annually as income scales.");
          }
          } // end !lowIncomeProfile

          const _deepSections = [
            { title: "Income Trend Analysis", items: _incomeBullets },
            { title: "Tax Burden Analysis", items: _taxBullets },
            { title: "Tax Drag & Lost Efficiency", items: _dragBullets },
            { title: "After-Tax Performance", items: _afterTaxBullets },
            { title: "Income Structure & Composition", items: _compBullets },
            { title: "Below-AGI Deduction Ratio Analysis", items: _dedBullets },
            { title: "Financial Trajectory — Summary", items: _summaryBullets },
          ].filter(s => s.items.length > 0);

          return (
          <div className="tv-print-report">

            {/* ════════════ PAGE 1 — EXECUTIVE SUMMARY ════════════ */}
            <div className="tv-pr-header">
              <div className="tv-pr-logo">TAX<span className="tv-pr-logo-mid">to</span>BOOK</div>
              <div className="tv-pr-title">Financial Intelligence Report</div>
              {reportName && <div style={{ fontSize: "11pt", color: "#333", marginTop: "4pt" }}>Prepared for: <strong style={{ fontFamily: "'Arial Unicode MS', 'Noto Sans', sans-serif", unicodeBidi: "normal" }}>{reportName}</strong></div>}
              <div className="tv-pr-subtitle">
                {trendData.length > 0 && `Tax years ${trendData[0].year}–${trendData[trendData.length - 1].year}`}
                {" · "}Generated {new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}
              </div>
            </div>

            {/* Position headline */}
            <div className="tv-pr-position">
              <div className="tv-pr-section-title">Your Financial Position</div>
              <div className="tv-pr-position-headline">{_headline}</div>
              <div className="tv-pr-position-explain">{_explain}</div>
              {_impact && <div className="tv-pr-position-impact">{_impact}</div>}
              {_tags.length > 0 && <div className="tv-pr-tag-row">{_tags.map(t => <span key={t.text} className={`tv-pr-tag ${t.cls}`}>{t.text}</span>)}</div>}
            </div>

            {/* 2x2 KPI grid */}
            {_latestR && _latestM && (
              <div className="tv-pr-section">
                <div className="tv-pr-kpi-grid">
                  {[
                    { label: "Gross Income", value: $v(_latestR.summary?.totalIncome) },
                    { label: "After-Tax Income", value: $v(_latestM.afterTaxIncome) },
                    { label: "Effective Tax Rate", value: pf(_latestM.effectiveTaxRate) },
                    { label: "After-Tax Margin", value: pf(_latestM.afterTaxMargin) },
                    { label: "Health Score", value: _latestM.healthScore != null ? `${_latestM.healthScore} — ${_latestM.healthLabel}` : "—" },
                  ].filter(k => !(lowIncomeProfile && k.label === "Health Score")).map(k => (
                    <div className="tv-pr-kpi-box" key={k.label}>
                      <div className="tv-pr-kpi-label">{k.label}</div>
                      <div className="tv-pr-kpi-value">{k.value}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Dual tax rate clarification */}
            {_zeroTaxLatest && _latestM?.effectiveTaxRate != null && (
              <div className="tv-pr-insight-text" style={{ fontSize: "9pt", color: "#555", marginBottom: "10pt", lineHeight: 1.6 }}>
                Total tax (Line 24) is $0 for {_latestR.year}, so the effective tax rate and tax / total income are both 0%.
              </div>
            )}
            {!_zeroTaxLatest && _latestM?.effectiveTaxRate != null && _latestM?.taxToIncome != null && (
              <div className="tv-pr-insight-text" style={{ fontSize: "9pt", color: "#555", marginBottom: "10pt", lineHeight: 1.6 }}>
                Effective Tax Rate ({(_latestM.effectiveTaxRate * 100).toFixed(1)}%) is based on taxable income after deductions.
                Tax / Total Income ({(_latestM.taxToIncome * 100).toFixed(1)}%) is based on total income before deductions.
                Both figures are shown for complete transparency.
              </div>
            )}

            {/* Phase badge */}
            {strategyPhase && <div className="tv-pr-phase-badge">{strategyPhase.phase}</div>}

            {/* Prose summary */}
            {_proseParts.length > 0 && <div className="tv-pr-prose">{_proseParts.join(" ")}</div>}

            {/* Priority Actions on page 1 (omitted when there are none — low-income profile) */}
            {_actions.length > 0 && <div className="tv-pr-section">
              <div className="tv-pr-section-title">Priority Actions</div>
              {_actions.map((a, i) => (
                <div key={i} style={{ marginBottom: "10pt", overflow: "hidden" }}>
                  <span className="tv-pr-action-num">{i + 1}.</span>
                  <div style={{ overflow: "hidden" }}>
                    <div className="tv-pr-insight-text" style={{ fontWeight: 700 }}>{a.action}</div>
                    <div className="tv-pr-insight-text" style={{ color: "#444", paddingLeft: "2pt" }}>{a.reason}</div>
                  </div>
                </div>
              ))}
            </div>}

            {_lb && <div style={{ fontSize: "8pt", color: "#888", paddingTop: "6pt", borderTop: "1pt solid #ddd", lineHeight: 1.5, marginBottom: "8pt" }}>* Low base: {trendData[0]?.year} income ${Math.round(trendData[0]?.totalIncome ?? 0).toLocaleString()} is below $10,000 — percentage growth rates suppressed.</div>}

            {/* ════════════ HORIZONTAL ANALYSIS (continues on same page) ════════════ */}
            <div className="tv-pr-section-title" style={{ fontSize: "10pt", marginBottom: "16pt" }}>How Your Numbers Have Changed Over Time</div>

            {/* Multi-Year Table */}
            {_multi && (
              <div className="tv-pr-section">
                <div className="tv-pr-section-title">Multi-Year Summary</div>
                <table className="tv-pr-table">
                  <thead><tr>{["Year", "Gross Income", "After-Tax", "Tax / Income", "Eff. Tax Rate", "Ded. Ratio"].map(h => <th key={h}>{h}</th>)}</tr></thead>
                  <tbody>
                    {[...results].sort((a, b) => b.year - a.year).map(r => { const m = metricMap[r.year]; return (
                      <tr key={r.year}>
                        <td>{r.year}</td>
                        <td>{$v(r.summary?.totalIncome)}</td>
                        <td className="pr-pos">{$v(m?.afterTaxIncome)}</td>
                        <td className={m?.taxToIncome > 0.2 ? "pr-neg" : ""}>{pf(m?.taxToIncome)}</td>
                        <td className={m?.effectiveTaxRate > 0.2 ? "pr-neg" : ""}>{pf(m?.effectiveTaxRate)}</td>
                        <td className={m?.deductionEfficiency > 0.2 ? "pr-pos" : m?.deductionEfficiency != null && m.deductionEfficiency < 0.1 ? "pr-neg" : ""}>{pf(m?.deductionEfficiency)}</td>
                      </tr>); })}
                  </tbody>
                </table>
                {(incomeCagr != null || afterTaxCagr != null || taxRateDelta != null) && (
                  <div className="tv-pr-trend-row">
                    {incomeCagr != null && <div className="tv-pr-trend-kpi"><div className="tv-pr-trend-label">Income Growth (annualized)</div><div className="tv-pr-trend-value">{_lowBase ? "Low base*" : (incomeCagr >= 0 ? "+" : "") + pf(incomeCagr)}</div></div>}
                    {afterTaxCagr != null && <div className="tv-pr-trend-kpi"><div className="tv-pr-trend-label">Take-Home Growth (annualized)</div><div className="tv-pr-trend-value">{_lowBase ? "Low base*" : (afterTaxCagr >= 0 ? "+" : "") + pf(afterTaxCagr)}</div></div>}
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
                  const labelMap = { income: "Income:", afterTax: "After-Tax:", tax: lowIncomeProfile ? "Total Tax:" : "Tax Efficiency:" };
                  return (
                    <div className="tv-pr-trend-bullet" key={i}>
                      <span className="tv-pr-trend-bullet-label">{labelMap[t.metric] ?? "Insight:"}</span>
                      {t.text}
                    </div>
                  );
                })}
                {nrTransitionYear && (
                  <div className="tv-pr-trend-bullet">
                    <span className="tv-pr-trend-bullet-label">Filing Status:</span>
                    Your tax profile changed materially in {nrTransitionYear} as you transitioned from non-resident (1040-NR) to U.S. resident filing. This expanded your taxable base and increased exposure to ordinary income tax rates.
                  </div>
                )}
              </div>
            )}

            {/* ════════════ PAGE 3 — VERTICAL ANALYSIS ════════════ */}
            <div className="tv-pr-section-title" style={{ fontSize: "10pt", marginBottom: "16pt" }}>Year-by-Year Deep Dive</div>

            {[...results].sort((a, b) => b.year - a.year).map(r => {
              const m = metricMap[r.year];
              if (!m) return null;
              const inc = _incOf(r);
              const incTotal = inc.wages + inc.capitalGains + inc.dividends + inc.interest + inc.other;
              const pctOf = (v) => incTotal > 0 ? ((v / incTotal) * 100).toFixed(1) + "%" : "—";

              return (
                <div className="tv-pr-year-block" key={r.year}>
                  <div className="tv-pr-year-header">{r.year}</div>
                  <div className="tv-pr-year-cols">
                    {/* Left: Income composition */}
                    <div>
                      <div className="tv-pr-year-col-title">Income Composition</div>
                      {[
                        { l: "Wages", v: pctOf(inc.wages) },
                        { l: "Capital Gains", v: inc.capitalGains < 0 ? pctOf(inc.capitalGains) + " (net loss)" : pctOf(inc.capitalGains) },
                        { l: "Dividends", v: pctOf(inc.dividends) },
                        { l: "Interest", v: pctOf(inc.interest) },
                        { l: "Other", v: pctOf(inc.other) },
                      ].map(row => (
                        <div className="tv-pr-year-row" key={row.l}>
                          <span className="tv-pr-year-row-label">{row.l}</span>
                          <span className="tv-pr-year-row-val">{row.v}</span>
                        </div>
                      ))}
                    </div>
                    {/* Right: Key ratios */}
                    <div>
                      <div className="tv-pr-year-col-title">Key Ratios</div>
                      {[
                        { l: "AGI / Total Income", v: pf(m.agiRatio) },
                        { l: "Taxable / AGI", v: pf(m.taxableRatio) },
                        { l: "Eff. Tax Rate", v: pf(m.effectiveTaxRate) },
                        { l: "After-Tax Margin", v: pf(m.afterTaxMargin) },
                        { l: "Ded. Ratio", v: pf(m.deductionEfficiency) },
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
                        sig ? <span key={key} className={`tv-pr-signal ${sig.level}`}>{sig.label}</span> : null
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
                <div className="tv-pr-section-title">Strategic Assessment</div>
                <div className="tv-pr-trend-row" style={{ marginTop: 0, marginBottom: "10pt" }}>
                  <div className="tv-pr-trend-kpi"><div className="tv-pr-trend-label">Financial Phase</div><div className="tv-pr-trend-value">{strategyPhase.phase}</div></div>
                  <div className="tv-pr-trend-kpi"><div className="tv-pr-trend-label">Growth Rate (annualized)</div><div className="tv-pr-trend-value">{_lowBase ? "Low base*" : (strategyPhase.cagr * 100).toFixed(1) + "%"}</div></div>
                </div>
                {strategyPhase.characteristics && strategyPhase.characteristics.map((c, i) => <div className="tv-pr-bullet" key={i}>{c}</div>)}
                {strategyPhase.implication && <div className="tv-pr-callout" style={{ marginTop: "8pt" }}>{strategyPhase.implication}</div>}
              </div>
            )}

            {/* Deep analysis sections */}
            {_deepSections.map(s => (
              <div className="tv-pr-section" key={s.title}>
                <div className="tv-pr-section-title">{s.title}</div>
                {s.items.map((b, i) => <div className="tv-pr-bullet" key={i}>{b}</div>)}
              </div>
            ))}

            {/* What This Means */}
            {_wtmBullets.length > 0 && (
              <div className="tv-pr-section">
                <div className="tv-pr-section-title">What This Means</div>
                {_wtmBullets.map((b, i) => <div className="tv-pr-bullet" key={i}>{b}</div>)}
              </div>
            )}

            {/* Caveats */}
            <div className="tv-pr-section" style={{ marginTop: "28pt" }}>
              <div className="tv-pr-section-title">Caveats</div>
              <div className="tv-pr-insight-text" style={{ marginBottom: "10pt" }}>
                Your tax return (Form 1040) shows what was taxed — not your full financial picture. Here are a few things it doesn't fully capture:
              </div>
              {[
                { title: "Investments you didn't sell", text: "If your investments went up or down but you didn't sell them, it won't show here. Your real financial situation could be better — or worse — than this report suggests." },
                { title: "Changes in your overall wealth", text: "Things like your home increasing in value or your business growing are not included. Your net worth may have changed without showing up on your tax return." },
                { title: "Income you haven't received yet", text: "Future bonuses, stock vesting, or deferred pay aren't included. Next year could look very different." },
                { title: "Missed opportunities to lower taxes", text: "This report shows what you paid — not what you could have saved. Things like retirement contributions or tax strategies may reduce your taxes but aren't visible here." },
                { title: "One-time events", text: "A big gain, job change, or unusual income can make one year look very different. It may not reflect your normal situation." },
              ].map((item, i) => (
                <div key={i} style={{ marginBottom: "8pt" }}>
                  <div className="tv-pr-insight-text" style={{ fontWeight: 700 }}>{i + 1}. {item.title}</div>
                  <div className="tv-pr-insight-text" style={{ paddingLeft: "14pt", color: "#444" }}>{item.text}</div>
                </div>
              ))}
              <div className="tv-pr-insight-text" style={{ textAlign: "center", fontWeight: 600, fontStyle: "italic", marginTop: "14pt" }}>
                Think of this as a snapshot — not the full story of your finances.
              </div>
              <div style={{ borderTop: "1pt solid #ccc", marginTop: "10pt", paddingTop: "10pt", fontSize: "8pt", color: "#999", textAlign: "center", lineHeight: 1.6 }}>
                This report is based solely on filed tax return data.<br />It is not financial or tax advice.
              </div>
            </div>

            <div className="tv-pr-footer">
              TaxToBook Financial Intelligence
              {" · "}Generated in your browser from the numbers you entered. Nothing you enter leaves your browser.
              {" · "}{new Date().getFullYear()}
            </div>

          </div>
          );
        })()}

      </div>
    </>
  );
}
