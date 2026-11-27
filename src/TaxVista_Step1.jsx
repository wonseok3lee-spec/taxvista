// TaxToBook app shell: landing → years → forms → figures → report.
//
// State lives in memory only. Entered figures are never written to storage, the URL, logs or a
// server; the URL hash names the view only. Browser back/forward moves between views that exist in
// memory; after a reload (no figures in memory) the app opens on the landing page.
//
// The report pages and the chart library are loaded on demand (components/Dashboard.jsx).

import { Component, lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Landing, YearsStep, FormsStep, FiguresStep } from "./components/Entry.jsx";
import { validateEntries } from "./utils/validateReturn.js";
import { DEMO_CASES, demoEntries } from "./data/demoCases.js";
import { PAGE_IDS } from "./content/pages.js";

const Dashboard = lazy(() => import("./components/Dashboard.jsx"));

const ENTRY_VIEWS = ["years", "forms", "figures"];
const emptyEntries = () => ({ years: [], forms: {}, data: {} });

class ReportErrorBoundary extends Component {
  constructor(props) { super(props); this.state = { error: null }; }
  static getDerivedStateFromError(error) { return { error }; }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="tt-card tt-error-state" role="alert">
        <h1 className="tt-section-title">The report could not be built</h1>
        <p style={{ margin: "12px 0" }}>Something unexpected went wrong while preparing the report. Your entered figures are still here.</p>
        <button type="button" className="tt-btn tt-btn-primary" onClick={() => { this.setState({ error: null }); this.props.onEditData(); }}>Edit data</button>
      </div>
    );
  }
}

export default function TaxToBook() {
  const [view, setView] = useState("landing");
  const [entries, setEntries] = useState(emptyEntries);
  const [entriesSample, setEntriesSample] = useState(null); // sample id while the entries are an unchanged sample
  const [activeYear, setActiveYear] = useState(null);
  const [touched, setTouched] = useState({});
  const [attempted, setAttempted] = useState(false);
  const [committed, setCommitted] = useState(null); // { records, sampleId }
  const [chooserSample, setChooserSample] = useState(DEMO_CASES[0].id);
  const [selectedYears, setSelectedYears] = useState([]);
  const [snapshotYear, setSnapshotYear] = useState(null);
  const [page, setPageState] = useState("overview");
  const [focusTerm, setFocusTerm] = useState(null);
  const [theme, setTheme] = useState(() =>
    (typeof document !== "undefined" && document.documentElement.getAttribute("data-theme")) || "light");

  const validation = useMemo(() => validateEntries(entries), [entries]);

  // ── Theme (the only thing kept between visits; no tax figures) ──
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try { localStorage.setItem("taxtobook-theme", theme); } catch { /* storage unavailable */ }
  }, [theme]);
  const toggleTheme = () => setTheme((t) => (t === "dark" ? "light" : "dark"));

  // ── History: views only, never figures ──
  const stateRef = useRef({});
  useEffect(() => { stateRef.current = { entries, committed }; }, [entries, committed]);
  const push = useCallback((nextView, nextPage, replace = false) => {
    const state = { tt: nextView, page: nextPage ?? null };
    const url = nextView === "landing" ? window.location.pathname + window.location.search : `#${nextView}`;
    try {
      if (replace) window.history.replaceState(state, "", url);
      else window.history.pushState(state, "", url);
    } catch { /* history unavailable */ }
  }, []);

  useEffect(() => {
    push("landing", null, true);
    const onPop = (e) => {
      const s = e.state;
      const { entries: en, committed: cm } = stateRef.current;
      if (s?.tt === "report" && cm) {
        setView("report");
        setPageState(PAGE_IDS.includes(s.page) ? s.page : "overview");
        setFocusTerm(null);
      } else if (ENTRY_VIEWS.includes(s?.tt) && (s.tt === "years" || en.years.length > 0)) {
        setView(s.tt);
      } else {
        setView("landing");
      }
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [push]);

  const go = (nextView, nextPage) => {
    push(nextView, nextPage);
    setView(nextView);
    if (typeof window.scrollTo === "function") window.scrollTo(0, 0);
  };

  // Focus the step heading when an entry step opens.
  useEffect(() => {
    if (ENTRY_VIEWS.includes(view)) document.getElementById("tt-step-title")?.focus();
  }, [view]);

  // ── Entry edits ──
  const touchSample = () => setEntriesSample(null);
  const toggleYear = (y) => {
    touchSample();
    setEntries((en) => {
      const has = en.years.includes(y);
      return {
        years: has ? en.years.filter((x) => x !== y) : [...en.years, y].sort((a, b) => b - a),
        forms: has ? en.forms : { ...en.forms, [y]: en.forms[y] ?? "1040" },
        data: has ? en.data : { ...en.data, [y]: en.data[y] ?? {} },
      };
    });
  };
  const setForm = (y, f) => { touchSample(); setEntries((en) => ({ ...en, forms: { ...en.forms, [y]: f } })); };
  const setField = (y, key, value) => {
    if ((entries.data[y]?.[key] ?? "") === value) return;
    setEntriesSample(null);
    setEntries((en) => ({ ...en, data: { ...en.data, [y]: { ...en.data[y], [key]: value } } }));
  };
  const touch = (y, key) => setTouched((t) => (t[`${y}|${key}`] ? t : { ...t, [`${y}|${key}`]: true }));

  // ── Analysis ──
  const commit = (en, sampleId) => {
    const v = validateEntries(en);
    if (!v.canAnalyze) { setAttempted(true); return false; }
    const years = v.records.map((r) => r.year);
    setCommitted({ records: v.records, sampleId });
    setSelectedYears(years);
    setSnapshotYear(Math.max(...years));
    setPageState("overview");
    setFocusTerm(null);
    go("report", "overview");
    return true;
  };
  const analyze = () => commit(entries, entriesSample);
  const openSample = (id) => {
    const en = demoEntries(id);
    if (!en) return;
    setEntries(en);
    setEntriesSample(id);
    setTouched({});
    setAttempted(false);
    setActiveYear(Math.max(...en.years));
    commit(en, id);
  };
  const editData = (year) => {
    setActiveYear(year ?? Math.max(...entries.years));
    setAttempted(false);
    go("figures");
  };
  const setPage = (p, term = null) => {
    if (!PAGE_IDS.includes(p)) return;
    setPageState(p);
    setFocusTerm(term);
    push("report", p);
    if (typeof window.scrollTo === "function") window.scrollTo(0, 0);
  };

  const common = { theme, onToggleTheme: toggleTheme, onHome: () => go("landing") };

  if (view === "report" && committed) {
    return (
      <ReportErrorBoundary onEditData={() => editData(null)}>
        <Suspense fallback={<div className="tt-loading" role="status">Opening the report…</div>}>
          <Dashboard
            records={committed.records}
            sampleId={committed.sampleId}
            selectedYears={selectedYears}
            onSelectedYears={setSelectedYears}
            snapshotYear={snapshotYear}
            onSnapshotYear={setSnapshotYear}
            page={page}
            onPage={setPage}
            focusTerm={focusTerm}
            theme={theme}
            onToggleTheme={toggleTheme}
            onEditData={editData}
          />
        </Suspense>
      </ReportErrorBoundary>
    );
  }

  if (view === "years") {
    return <div className="tt-screen"><YearsStep {...common} entries={entries} onToggleYear={toggleYear} onNext={() => { setActiveYear(Math.max(...entries.years)); go("forms"); }} /></div>;
  }
  if (view === "forms" && entries.years.length) {
    return <div className="tt-screen"><FormsStep {...common} entries={entries} onSetForm={setForm} onBack={() => go("years")} onNext={() => go("figures")} /></div>;
  }
  if (view === "figures" && entries.years.length) {
    return (
      <div className="tt-screen">
        <FiguresStep
          {...common}
          entries={entries}
          activeYear={activeYear}
          onActiveYear={setActiveYear}
          onSetField={setField}
          validation={validation}
          touched={touched}
          onTouch={touch}
          attempted={attempted}
          onBack={() => go("forms")}
          onAnalyze={analyze}
          onShowErrors={() => setAttempted(true)}
        />
      </div>
    );
  }
  return (
    <div className="tt-screen">
      <Landing
        theme={theme}
        onToggleTheme={toggleTheme}
        onStart={() => go("years")}
        onOpenSample={openSample}
        sampleId={chooserSample}
        onSampleChange={setChooserSample}
      />
    </div>
  );
}
