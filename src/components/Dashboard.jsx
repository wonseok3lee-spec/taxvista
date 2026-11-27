// Dashboard shell: toolbar, navigation, year selection, pages, print dialog and the printed report.
// Loaded on demand (React.lazy) so the landing page and entry flow do not download the chart library.

import { useEffect, useMemo, useRef, useState } from "react";
import { deriveReport } from "../utils/deriveReport.js";
import { paletteFor } from "../utils/palette.js";
import { yearListForFile, plural } from "../utils/format.js";
import { demoCase } from "../data/demoCases.js";
import { DISCLOSURES, REPORT_COPY } from "../content/reportCopy.js";
import { Overview, Trends, Snapshot, Insights, Glossary, About } from "./Pages.jsx";
import ReportPrint from "./ReportPrint.jsx";
import { ThemeButton, Wordmark } from "./Entry.jsx";
import { PAGES, pageName } from "../content/pages.js";


function YearChecks({ entered, selected, onChange, idPrefix }) {
  const years = [...entered].sort((a, b) => b - a);
  const toggle = (y) => {
    const next = selected.includes(y) ? selected.filter((x) => x !== y) : [...selected, y];
    if (next.length === 0) return; // at least one year stays selected
    onChange(next.sort((a, b) => a - b));
  };
  return (
    <fieldset className="tt-years-group">
      <legend>Compare years</legend>
      <p className="tt-note">Used in Overview, Horizontal Analysis (Trends) and Insights.</p>
      {years.map((y) => {
        const on = selected.includes(y);
        const last = on && selected.length === 1;
        return (
          <label key={y} className="tt-year-check" htmlFor={`${idPrefix}-${y}`}>
            <input id={`${idPrefix}-${y}`} type="checkbox" checked={on} onChange={() => toggle(y)} aria-describedby={last ? `${idPrefix}-last` : undefined} />
            {y}
          </label>
        );
      })}
      {selected.length === 1 && <p id={`${idPrefix}-last-note`} className="tt-note"><span id={`${idPrefix}-last`}>At least one year stays selected.</span></p>}
      <div className="tt-years-actions">
        <button type="button" className="tt-btn-link" onClick={() => onChange([...entered].sort((a, b) => a - b))}>All years</button>
        <button type="button" className="tt-btn-link" onClick={() => onChange([Math.max(...entered)])}>Clear to latest</button>
      </div>
    </fieldset>
  );
}

function PrintDialog({ report, allYears, onCancel, onConfirm }) {
  const [scope, setScope] = useState("selected");
  const dialogRef = useRef(null);
  const returnFocus = useRef(typeof document !== "undefined" ? document.activeElement : null);
  useEffect(() => {
    const el = dialogRef.current;
    el?.querySelector("input:checked")?.focus();
    const prev = returnFocus.current;
    return () => { prev?.focus?.(); };
  }, []);
  const onKeyDown = (e) => {
    if (e.key === "Escape") { e.preventDefault(); onCancel(); return; }
    if (e.key !== "Tab") return;
    const items = [...dialogRef.current.querySelectorAll("button, input")].filter((n) => !n.disabled);
    const first = items[0], last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  };
  return (
    <div className="tt-dialog-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onCancel(); }}>
      <div className="tt-dialog" role="dialog" aria-modal="true" aria-labelledby="tt-print-title" aria-describedby="tt-print-help" ref={dialogRef} onKeyDown={onKeyDown}>
        <h2 id="tt-print-title">{REPORT_COPY.printTitle}</h2>
        <fieldset>
          <legend className="tt-field-label">Years to include</legend>
          <label className="tt-radio">
            <input type="radio" name="tt-print-scope" value="selected" checked={scope === "selected"} onChange={() => setScope("selected")} />
            <span>Selected years<br /><span className="tt-note">{report.selectedYears.join(", ")}</span></span>
          </label>
          <label className="tt-radio">
            <input type="radio" name="tt-print-scope" value="all" checked={scope === "all"} onChange={() => setScope("all")} />
            <span>All entered years<br /><span className="tt-note">{[...allYears].sort((a, b) => a - b).join(", ")}</span></span>
          </label>
        </fieldset>
        <p id="tt-print-help" className="tt-note">{REPORT_COPY.printHelp}</p>
        <p className="tt-note">{REPORT_COPY.printCleanPdf}</p>
        <div className="tt-dialog-actions">
          <button type="button" className="tt-btn" onClick={onCancel}>Cancel</button>
          <button type="button" className="tt-btn tt-btn-primary" onClick={() => onConfirm(scope)}>Open print dialog</button>
        </div>
      </div>
    </div>
  );
}

export default function Dashboard({
  records, sampleId, selectedYears, onSelectedYears, snapshotYear, onSnapshotYear,
  page, onPage, theme, onToggleTheme, onEditData, focusTerm,
}) {
  const [showYears, setShowYears] = useState(false);
  const [printOpen, setPrintOpen] = useState(false);
  const [printScope, setPrintScope] = useState("selected");
  const report = useMemo(() => deriveReport(records, { selectedYears, snapshotYear }), [records, selectedYears, snapshotYear]);
  const printYears = useMemo(() => (printScope === "all" ? report.enteredYears : report.selectedYears), [printScope, report]);
  const printReport = useMemo(
    () => deriveReport(records, { selectedYears: printYears, snapshotYear: Math.max(...printYears) }),
    [records, printYears],
  );
  const palette = paletteFor(theme);
  const sample = sampleId ? demoCase(sampleId) : null;
  const generatedOn = useMemo(() => new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }), []);

  // Move focus to the page title when the page changes (keyboard and screen-reader users land on it).
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) { firstRender.current = false; return; }
    const target = focusTerm ? document.getElementById(`term-${focusTerm}`) : document.getElementById("tt-page-title");
    target?.focus?.();
    if (focusTerm) target?.scrollIntoView?.({ block: "start" });
  }, [page, focusTerm]);

  // Name the browser document after the report while printing (also for Ctrl+P), then restore it.
  useEffect(() => {
    let saved = null;
    const before = () => { saved = document.title; document.title = `TaxToBook_Financial_Story_${yearListForFile(printYears)}`; };
    const after = () => { if (saved != null) document.title = saved; saved = null; setPrintScope("selected"); };
    window.addEventListener("beforeprint", before);
    window.addEventListener("afterprint", after);
    return () => { window.removeEventListener("beforeprint", before); window.removeEventListener("afterprint", after); };
  }, [printYears]);

  const confirmPrint = (scope) => {
    setPrintScope(scope);
    setPrintOpen(false);
    // Let the report re-render for the chosen scope before the browser's print dialog opens.
    setTimeout(() => window.print(), 60);
  };

  const editYear = (year) => onEditData(year);
  const pageProps = { report, palette };
  let content;
  switch (page) {
    case "trends": content = <Trends {...pageProps} />; break;
    case "snapshot": content = <Snapshot {...pageProps} snapshotYear={snapshotYear} onSnapshotYear={onSnapshotYear} onEditYear={editYear} />; break;
    case "insights": content = <Insights key={report.selectedYears.join("-")} report={report} onEditYear={editYear} />; break;
    case "glossary": content = <Glossary report={report} snapshotYear={snapshotYear} onSnapshotYear={onSnapshotYear} focusTerm={focusTerm} />; break;
    case "about": content = <About report={report} sampleId={sampleId} />; break;
    default:
      content = <Overview {...pageProps} onEditYear={editYear}
        onOpenSnapshot={(y) => { onSnapshotYear(y); onPage("snapshot"); }}
        onNavigate={(p, term) => onPage(p, term)} />;
  }

  return (
    <>
      <div className="tt-screen tt-dashboard">
        <a className="tt-skip" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById("tt-page-title")?.focus(); }}>Skip to main content</a>
        <header className="tt-toolbar">
          <div className="tt-toolbar-inner">
            <Wordmark />
            <span className="tt-toolbar-context">Financial Story Report{sample ? ` · Sample: ${sample.label}` : ""}</span>
            <div className="tt-toolbar-actions">
              <button type="button" className="tt-btn" onClick={() => onEditData(null)}><span className="tt-long">Edit data</span><span className="tt-short" aria-hidden="true">Edit</span></button>
              <button type="button" className="tt-btn tt-btn-primary" onClick={() => setPrintOpen(true)}><span className="tt-long">Print / Save PDF</span><span className="tt-short" aria-hidden="true">Print</span></button>
              <ThemeButton theme={theme} onToggle={onToggleTheme} />
            </div>
            <div className="tt-mobile-controls">
              <div className="tt-mobile-page">
                <label className="tt-field-label" htmlFor="tt-page-select">Page</label>
                <select id="tt-page-select" className="tt-select" value={page} onChange={(e) => onPage(e.target.value)}>
                  {PAGES.map((p) => <option key={p.id} value={p.id}>{pageName(p.id)}</option>)}
                </select>
              </div>
              <div className="tt-mobile-years">
                <span className="tt-field-label" aria-hidden="true">&nbsp;</span>
                <button type="button" className="tt-btn" style={{ width: "100%" }} aria-expanded={showYears} aria-controls="tt-years-panel" onClick={() => setShowYears((s) => !s)}>
                  Years · {report.selectedYears.length} selected
                </button>
                <div id="tt-years-panel" className="tt-years-panel" hidden={!showYears}>
                  <YearChecks entered={report.enteredYears} selected={report.selectedYears} onChange={onSelectedYears} idPrefix="tt-myear" />
                </div>
              </div>
            </div>
          </div>
        </header>
        <div className="tt-shell">
          <aside className="tt-sidebar" aria-label="Report navigation">
            <nav aria-label="Report pages" className="tt-nav">
              {PAGES.map((p) => (
                <button key={p.id} type="button" className="tt-nav-item" aria-current={page === p.id ? "page" : undefined} onClick={() => onPage(p.id)}>
                  <span className="tt-nav-primary">{p.label}</span>
                  {p.secondary && <>{" "}<span className="tt-nav-secondary">{p.secondary}</span></>}
                </button>
              ))}
            </nav>
            <YearChecks entered={report.enteredYears} selected={report.selectedYears} onChange={onSelectedYears} idPrefix="tt-year" />
            <p className="tt-note tt-sidebar-foot">{DISCLOSURES.footer}</p>
          </aside>
          <main id="main" className="tt-main">
            {sample && (
              <div className="tt-context-note">
                <p>Fictional sample: {sample.label}. {sample.note}</p>
                <button type="button" className="tt-btn-link tt-link-row" onClick={() => onPage("about")}>Sample assumptions</button>
              </div>
            )}
            {content}
            <p className="tt-footer">{DISCLOSURES.footer} {DISCLOSURES.copy} · {plural(report.enteredYears.length, "year")} entered.</p>
          </main>
        </div>
      </div>
      {printOpen && <PrintDialog report={report} allYears={report.enteredYears} onCancel={() => setPrintOpen(false)} onConfirm={confirmPrint} />}
      <ReportPrint report={printReport} scope={printScope} sampleId={sampleId} generatedOn={generatedOn} />
    </>
  );
}
