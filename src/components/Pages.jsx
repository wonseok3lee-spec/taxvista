// Dashboard pages. Every value comes from the shared report model (deriveReport); no page computes
// its own version of a figure. Newest-first lists are display copies; calculations stay chronological.

import { useMemo, useState } from "react";
import { KpiCard, Disclosure, WarningList } from "./common.jsx";
import { IncomeChart, TaxRatioChart, SourceShares } from "./charts.jsx";
import { compositionSummary } from "../utils/compositionText.js";
import { LossSummary } from "./charts.jsx";
import {
  money, moneyWhole, pct, pct4, signedPct, signedMoney, percentagePoints, enteredMoney, sharePct, plural, DASH,
} from "../utils/format.js";
import { unavailableReason } from "../utils/calculateMetrics.js";
import { fieldFor, shortLabel } from "../data/fields.js";
import { lineFor } from "../data/returnLineMap.js";
import { REPORT_COPY, DISCLOSURES, ABOUT } from "../content/reportCopy.js";
import { GLOSSARY_CATEGORIES, searchGlossary } from "../content/glossary.js";
import { DEMO_CASES } from "../data/demoCases.js";

// ── Shared pieces ───────────────────────────────────────────────────────

function scopeLine(report) {
  return `Comparing ${report.selectedSpan} · ${plural(report.selectedYears.length, "selected year")}`;
}

function ratioOrReason(record, metric, digits = 1) {
  const v = record.metrics[metric];
  return v == null ? DASH : pct(v, digits);
}

function fromText(c, kind) {
  if (!c) return null;
  const when = c.isAdjacent ? `from ${c.previousYear}` : `from ${c.previousYear} (${c.elapsedYears}-year interval)`;
  if (kind === "income") {
    if (c.income.percentChange != null) return `${signedPct(c.income.percentChange)} ${when}`;
    if (c.income.dollarChange != null) return `${signedMoney(c.income.dollarChange)} ${when}`;
    return null;
  }
  if (kind === "tax") return c.tax.dollarChange != null ? `${signedMoney(c.tax.dollarChange)} ${when}` : null;
  if (kind === "after") return c.afterTax.dollarChange != null ? `${signedMoney(c.afterTax.dollarChange)} ${when}` : null;
  if (kind === "ratio") return c.taxToIncome.deltaPoints != null ? `${percentagePoints(c.taxToIncome.deltaPoints, { short: true })} ${when}` : null;
  return null;
}

/** The four KPI cards used on Overview and Year Snapshot. */
export function FourKpis({ record, comparison }) {
  const ratioNote = record.metrics.taxToIncome == null ? unavailableReason("taxToIncome", record) : null;
  return (
    <div className="tt-kpis">
      <KpiCard label="Total income" value={moneyWhole(record.values.totalIncome)} change={fromText(comparison, "income")} />
      <KpiCard label="Total tax" value={moneyWhole(record.values.totalTax)} change={fromText(comparison, "tax")} />
      <KpiCard label="Income after total tax" value={moneyWhole(record.metrics.incomeAfterTotalTax)} change={fromText(comparison, "after")} />
      <KpiCard label="Tax / total income" value={ratioOrReason(record, "taxToIncome")} change={fromText(comparison, "ratio")} note={ratioNote} />
    </div>
  );
}

function ContextNotes({ report, records }) {
  const anyNR = (records ?? report.selected).some((r) => r.formType === "1040-NR");
  const mixed = new Set((records ?? report.selected).map((r) => r.formType)).size > 1;
  if (!anyNR && !mixed) return null;
  return (
    <div style={{ display: "grid", gap: 8 }}>
      {anyNR && <p className="tt-context-note">{REPORT_COPY.nrNote}</p>}
      {mixed && <p className="tt-context-note">{REPORT_COPY.mixedFormNote}</p>}
    </div>
  );
}

function NrContext({ record }) {
  if (record.formType !== "1040-NR") return null;
  const t = record.values.treatyExempt, n = record.values.necTax;
  return (
    <p className="tt-note">
      Treaty-exempt income (line {lineFor(record.year, record.formType, "treatyExempt")}): {enteredMoney(t)}, not part of line 9.{" "}
      Tax on income not effectively connected (line 23a): {enteredMoney(n)}, already included in line 24.
    </p>
  );
}

// ── Overview ─────────────────────────────────────────────────────────────

export function Overview({ report, palette, onOpenSnapshot, onNavigate, onEditYear }) {
  const newest = report.newest;
  const c = report.newestComparison;
  const byYear = [...report.selected].reverse();
  return (
    <>
      <header className="tt-page-head">
        <div>
          <h1 tabIndex={-1} id="tt-page-title">Overview</h1>
          <p className="tt-page-sub">{scopeLine(report)}</p>
        </div>
      </header>
      <section aria-labelledby="tt-ov-year" style={{ display: "grid", gap: 12 }}>
        <h2 id="tt-ov-year" className="tt-section-title">{newest.year} · Form {newest.formType}</h2>
        <FourKpis record={newest} comparison={c} />
        <p className="tt-note">
          {c ? c.caption + "." : report.selected.length === 1 ? REPORT_COPY.selectAnother : REPORT_COPY.noEarlier}{" "}
          {REPORT_COPY.afterTaxShort} {REPORT_COPY.roundingNote}
        </p>
        <p><button type="button" className="tt-btn-link tt-link-row" onClick={() => onNavigate("glossary", "income-after-total-tax")}>Definition of income after total tax</button></p>
      </section>
      <ContextNotes report={report} />
      <WarningList warnings={report.warnings} onEdit={onEditYear} />
      <section className="tt-card" aria-labelledby="tt-ov-chart">
        <div className="tt-card-head"><h2 id="tt-ov-chart" className="tt-section-title">Income over time</h2></div>
        <IncomeChart rows={report.chartRows} palette={palette} missingYears={report.trend.missingYears} />
      </section>
      <section className="tt-card" aria-labelledby="tt-ov-table">
        <div className="tt-card-head"><h2 id="tt-ov-table" className="tt-section-title">By year</h2></div>
        <p className="tt-note tt-scroll-hint">Scroll sideways to see every column.</p>
        <div className="tt-table-wrap" role="region" aria-label="Figures by year" tabIndex={0}>
          <table className="tt-table">
            <caption className="tt-visually-hidden">Return figures by year, newest first. Select a year to open it in Vertical Analysis (Year Snapshot).</caption>
            <thead>
              <tr>
                <th scope="col">Year / form</th>
                <th scope="col" className="tt-r">Total income</th>
                <th scope="col" className="tt-r">AGI</th>
                <th scope="col" className="tt-r">Taxable income</th>
                <th scope="col" className="tt-r">Total tax</th>
                <th scope="col" className="tt-r">Income after total tax</th>
                <th scope="col" className="tt-r">Tax / total income</th>
              </tr>
            </thead>
            <tbody>
              {byYear.map((r) => (
                <tr key={r.year}>
                  <th scope="row">
                    <button type="button" className="tt-row-btn" onClick={() => onOpenSnapshot(r.year)} aria-label={`${r.year} Form ${r.formType}: open in Vertical Analysis (Year Snapshot)`}>
                      {r.year} · {r.formType}
                    </button>
                  </th>
                  <td className="tt-r">{money(r.values.totalIncome)}</td>
                  <td className="tt-r">{money(r.values.agi)}</td>
                  <td className="tt-r">{money(r.values.taxableIncome)}</td>
                  <td className="tt-r">{money(r.values.totalTax)}</td>
                  <td className="tt-r">{money(r.metrics.incomeAfterTotalTax)}</td>
                  <td className="tt-r">{ratioOrReason(r, "taxToIncome")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <p><button type="button" className="tt-btn-link" onClick={() => onNavigate("insights")}>View insights →</button></p>
    </>
  );
}

// ── Trends ───────────────────────────────────────────────────────────────

export function Trends({ report, palette }) {
  const t = report.trend;
  const span = t.multi ? `${t.first.year} → ${t.last.year} · ${plural(t.elapsedYears, "elapsed year")}` : null;
  const cagrCard = (label, value, firstV, lastV) => {
    let note = null;
    if (!t.multi) note = REPORT_COPY.selectAnother;
    else if (value == null) note = !(firstV > 0) ? "Not available: the first amount is zero or negative." : !(lastV > 0) ? "Not available: the last amount is zero or negative." : null;
    else if (t.smallBase) note = REPORT_COPY.smallBase;
    return <KpiCard label={label} value={value == null ? DASH : `${signedPct(value)} / year`} change={span} note={note} />;
  };
  const tti = t.taxToIncomeDeltaPoints;
  return (
    <>
      <header className="tt-page-head">
        <div>
          <h1 tabIndex={-1} id="tt-page-title">Horizontal Analysis</h1>
          <p className="tt-page-sub">Trends · {scopeLine(report)}</p>
        </div>
      </header>
      <div className="tt-kpis">
        {cagrCard("Annualized income change", t.incomeCagr, t.first?.values.totalIncome, t.last?.values.totalIncome)}
        {cagrCard("Annualized change in income after total tax", t.afterTaxCagr, t.first?.metrics.incomeAfterTotalTax, t.last?.metrics.incomeAfterTotalTax)}
        <KpiCard
          label="Change in tax / total income"
          value={tti == null ? DASH : percentagePoints(tti)}
          change={t.multi && tti != null ? `${pct(t.first.metrics.taxToIncome, 2)} in ${t.first.year} → ${pct(t.last.metrics.taxToIncome, 2)} in ${t.last.year}` : span}
          note={!t.multi ? REPORT_COPY.selectAnother : tti == null ? "Not available: total income is zero or negative in the first or last year." : null}
        />
      </div>
      {t.summary && <p>{t.summary}</p>}
      {t.multi && <p className="tt-note">{REPORT_COPY.roundingNote}</p>}
      <ContextNotes report={report} />
      <section className="tt-card" aria-labelledby="tt-tr-1">
        <div className="tt-card-head"><h2 id="tt-tr-1" className="tt-section-title">Income over time</h2></div>
        <IncomeChart rows={report.chartRows} palette={palette} missingYears={t.missingYears} />
      </section>
      <section className="tt-card" aria-labelledby="tt-tr-2">
        <div className="tt-card-head"><h2 id="tt-tr-2" className="tt-section-title">Tax ratios by year</h2></div>
        <TaxRatioChart rows={report.chartRows} records={report.selected} palette={palette} />
      </section>
      <section className="tt-card" aria-labelledby="tt-tr-3">
        <div className="tt-card-head"><h2 id="tt-tr-3" className="tt-section-title">Income sources entered</h2></div>
        <SourceShares records={report.selected} palette={palette} />
      </section>
    </>
  );
}

// ── Year Snapshot ────────────────────────────────────────────────────────

function SourcesList({ record, palette }) {
  const c = record.metrics.composition;
  return (
    <section className="tt-card" aria-labelledby="tt-sn-src">
      <h2 id="tt-sn-src" className="tt-section-title" style={{ marginBottom: 12 }}>Income sources entered</h2>
      {!c.anyEntered ? (
        <p className="tt-note">{c.message}</p>
      ) : (
        <>
          {c.message && <p className="tt-note" style={{ marginBottom: 8 }}>{c.message}</p>}
          {c.compositionAvailable && <p className="tt-chart-caption">{c.lossTotal > 0 ? REPORT_COPY.sharesCaptionLosses : REPORT_COPY.sharesCaption}</p>}
          <div className="tt-barlist">
            {c.parts.map((p) => (
              <div key={p.key} className="tt-barlist-row">
                <span>{shortLabel(p.key, record.formType, record.year)} <span className="tt-note">· Line {lineFor(record.year, record.formType, p.key)}</span></span>
                <span className="tt-num">
                  {p.entered ? money(p.amount) : "Not entered"}
                  {p.entered && <span className="tt-note"> · {p.isLoss ? "loss, not included in shares" : p.share == null ? DASH : sharePct(p.share)}</span>}
                </span>
                {p.share > 0 && (
                  <span className="tt-barlist-track" aria-hidden="true">
                    <span className="tt-barlist-fill" style={{ display: "block", width: `${p.share * 100}%`, background: palette.sources[p.key] }} />
                  </span>
                )}
              </div>
            ))}
          </div>
          <LossSummary records={[record]} title={`How losses affect total income in ${record.year}`} />
          {compositionSummary(record).statusNotes.length > 0 && (
            <div className="tt-note" style={{ marginTop: 12, display: "grid", gap: 4 }}>
              {compositionSummary(record).statusNotes.map((t, i) => <div key={i}>{t}</div>)}
            </div>
          )}
          {c.compositionAvailable && <p className="tt-chart-note">{REPORT_COPY.sharesRounded}</p>}
        </>
      )}
    </section>
  );
}

// One Return figures row: label and form reference on the left; value (and an optional note) on the right.
function ReturnRow({ label, refText, value, note }) {
  return (
    <div className="tt-rf-row">
      <dt><span className="tt-rf-label">{label}</span>{" "}<span className="tt-rf-ref">{refText}</span></dt>
      <dd><span className="tt-rf-value">{value}</span>{note && <span className="tt-rf-note">{note}</span>}</dd>
    </div>
  );
}

function ReturnFigures({ record }) {
  const y = record.year, f = record.formType, v = record.values, m = record.metrics;
  const row = (key, value, extra) => {
    const def = fieldFor(key, y, f);
    if (!def) return null;
    return <ReturnRow key={key} label={def.label} refText={`Line ${def.line}${extra ? ` · ${extra}` : ""}`} value={value} />;
  };
  return (
    <section className="tt-card tt-return-figures" aria-labelledby="tt-sn-fig">
      <h2 id="tt-sn-fig" className="tt-section-title" style={{ marginBottom: 12 }}>Return figures</h2>
      <dl className="tt-rf-list">
        {row("totalIncome", money(v.totalIncome))}
        {row("adjustments", enteredMoney(v.adjustments))}
        {row("agi", money(v.agi))}
        {row("reportedDeduction", enteredMoney(v.reportedDeduction))}
        {row("charitableDeduction2021", enteredMoney(v.charitableDeduction2021))}
        {row("qbiDeduction", enteredMoney(v.qbiDeduction))}
        {row("additionalDeductions", enteredMoney(v.additionalDeductions))}
        {row("totalDeductions", enteredMoney(v.totalDeductions))}
        {row("taxableIncome", money(v.taxableIncome))}
        {row("necTax", enteredMoney(v.necTax), "included in line 24")}
        {row("totalTax", money(v.totalTax))}
        {row("treatyExempt", enteredMoney(v.treatyExempt), "not part of line 9")}
        <ReturnRow label="Income after total tax" refText="Line 9 − line 24" value={money(m.incomeAfterTotalTax)} />
        <ReturnRow label="Total tax / taxable income" refText="Line 24 ÷ line 15"
          value={m.taxToTaxable == null ? DASH : pct(m.taxToTaxable)}
          note={m.taxToTaxable == null ? unavailableReason("taxToTaxable", record) : null} />
        <ReturnRow label="AGI − taxable income" refText="May differ from deductions claimed" value={money(m.agiMinusTaxable)}
          note={m.agiMinusTaxableRatio != null ? `${pct(m.agiMinusTaxableRatio)} of total income` : null} />
      </dl>
    </section>
  );
}

export function CalculationDetails({ record, label = "Explain these calculations" }) {
  const v = record.values, m = record.metrics;
  const lines = [
    ["Income after total tax", `${money(v.totalIncome)} − ${money(v.totalTax)} = ${money(m.incomeAfterTotalTax)}`],
    ["Total tax / total income", m.taxToIncome == null ? `${DASH} (${unavailableReason("taxToIncome", record)})` : `${money(v.totalTax)} ÷ ${money(v.totalIncome)} = ${pct4(m.taxToIncome)}`],
    ["Total tax / taxable income", m.taxToTaxable == null ? `${DASH} (${unavailableReason("taxToTaxable", record)})` : `${money(v.totalTax)} ÷ ${money(v.taxableIncome)} = ${pct4(m.taxToTaxable)}`],
    ["Income after total tax / total income", m.incomeAfterTotalTaxRatio == null ? `${DASH} (${unavailableReason("incomeAfterTotalTaxRatio", record)})` : `${money(m.incomeAfterTotalTax)} ÷ ${money(v.totalIncome)} = ${pct4(m.incomeAfterTotalTaxRatio)}`],
    ["AGI − taxable income", `${money(v.agi)} − ${money(v.taxableIncome)} = ${money(m.agiMinusTaxable)}${m.agiMinusTaxableRatio != null ? `; ÷ ${money(v.totalIncome)} = ${pct4(m.agiMinusTaxableRatio)} of total income` : ""}`],
    ["Taxable income / AGI", m.taxableToAgi == null ? `${DASH} (${unavailableReason("taxableToAgi", record)})` : `${money(v.taxableIncome)} ÷ ${money(v.agi)} = ${pct4(m.taxableToAgi)}`],
  ];
  return (
    <Disclosure label={label} openLabel={`Hide: ${label.toLowerCase()}`}>
      <dl className="tt-dl tt-calc">
        {lines.map(([k, val]) => <div className="tt-dl-row" key={k}><dt>{k}</dt><dd style={{ whiteSpace: "normal" }}>{val}</dd></div>)}
      </dl>
      <p className="tt-note" style={{ marginTop: 8 }}>
        AGI − taxable income is the numerical difference between AGI and taxable income, so it may differ from deductions claimed. It reflects deductions after AGI only to the extent they reduce taxable income and does not include adjustments before AGI. The zero floor for taxable income means this difference can be smaller than deductions claimed.
      </p>
    </Disclosure>
  );
}

export function Snapshot({ report, palette, snapshotYear, onSnapshotYear, onEditYear }) {
  const { record, comparison } = report.snapshot;
  const years = [...report.enteredYears].sort((a, b) => b - a);
  return (
    <>
      <header className="tt-page-head">
        <div>
          <h1 tabIndex={-1} id="tt-page-title">Vertical Analysis</h1>
          <p className="tt-page-sub">Year Snapshot · {record.year} · Form {record.formType} · {comparison ? comparison.caption : "No earlier entered year to compare."}</p>
        </div>
        <div>
          <label className="tt-field-label" htmlFor="tt-snapshot-year">Year</label>
          <select id="tt-snapshot-year" className="tt-select" value={snapshotYear ?? record.year} onChange={(e) => onSnapshotYear(Number(e.target.value))}>
            {years.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
      </header>
      <FourKpis record={record} comparison={comparison} />
      <p className="tt-note">{REPORT_COPY.afterTaxShort} Comparisons on this page use the nearest earlier entered year, whatever years are selected in Horizontal Analysis. {REPORT_COPY.roundingNote}</p>
      {comparison?.basisChange && <p className="tt-context-note">{REPORT_COPY.mixedFormNote}</p>}
      {record.formType === "1040-NR" && <p className="tt-context-note">{REPORT_COPY.nrNote}</p>}
      <NrContext record={record} />
      <WarningList warnings={record.warnings} onEdit={onEditYear} />
      <div className="tt-two-col tt-snapshot-cols">
        <SourcesList record={record} palette={palette} />
        <ReturnFigures record={record} />
      </div>
      <section className="tt-card"><CalculationDetails record={record} /></section>
    </>
  );
}

// ── Insights ─────────────────────────────────────────────────────────────

function YearCard({ card, latest, expanded, onToggle, onEditYear }) {
  const r = card.record;
  const bodyId = `tt-year-body-${card.year}`;
  return (
    <article className={`tt-card tt-year-card${latest ? " is-latest" : ""}`} aria-labelledby={`tt-year-h-${card.year}`}>
      <h2 id={`tt-year-h-${card.year}`} style={{ font: "inherit", margin: 0 }}>
      <button type="button" className="tt-year-toggle" aria-expanded={expanded} aria-controls={bodyId} onClick={onToggle}>
        <span>
          <span className="tt-year-title">{card.year}{latest && <>{" "}<span className="tt-badge">Latest</span></>}</span>
          <span className="tt-year-caption" style={{ display: "block" }}>Form {card.formType} · {card.caption}</span>
        </span>
        <span className="tt-year-quick"><strong>Income {money(r.values.totalIncome)}</strong></span>
        <span style={{ display: "inline-flex", gap: 24, alignItems: "center" }}>
          <span className="tt-year-quick tt-tax-quick">Total tax {money(r.values.totalTax)}</span>
          <span className="tt-chevron" aria-hidden="true" />
        </span>
      </button>
      </h2>
      <div id={bodyId} className="tt-year-body" hidden={!expanded}>
        <div className="tt-summary-metrics">
          <div><div className="tt-metric-label">Total income</div><div className="tt-metric-value">{money(r.values.totalIncome)}</div></div>
          <div><div className="tt-metric-label">Total tax</div><div className="tt-metric-value">{money(r.values.totalTax)}</div></div>
          <div><div className="tt-metric-label">Tax / total income</div><div className="tt-metric-value">{ratioOrReason(r, "taxToIncome")}</div></div>
        </div>
        <div className="tt-sentences">
          {card.sentences.map((s, i) => <p key={i}>{s}</p>)}
          {card.basisNote && <p className="tt-context-note">{card.basisNote}</p>}
        </div>
        <WarningList warnings={card.warnings} onEdit={onEditYear} />
        <CalculationDetails record={r} label="How this was calculated" />
      </div>
    </article>
  );
}

export function Insights({ report, onEditYear }) {
  const newestYear = report.cards[0]?.year;
  const [open, setOpen] = useState(() => ({ [newestYear]: true }));
  const allOpen = report.cards.every((c) => open[c.year]);
  const t = report.trend;
  const cum = (ch, label) => (
    <div>
      <div className="tt-metric-label">{label}</div>
      <div className="tt-metric-value">{ch.percentChange != null ? signedPct(ch.percentChange) : signedMoney(ch.dollarChange)}</div>
    </div>
  );
  return (
    <>
      <header className="tt-page-head">
        <div>
          <h1 tabIndex={-1} id="tt-page-title">Insights</h1>
          <p className="tt-page-sub">{scopeLine(report)}</p>
        </div>
        {report.cards.length > 1 && (
          <button type="button" className="tt-btn-link" onClick={() => setOpen(allOpen ? { [newestYear]: true } : Object.fromEntries(report.cards.map((c) => [c.year, true])))}>
            {allOpen ? "Collapse older years" : "Expand all"}
          </button>
        )}
      </header>
      {t.multi && (
        <section className="tt-card" aria-labelledby="tt-in-sum">
          <div className="tt-card-head">
            <h2 id="tt-in-sum" className="tt-section-title">Multi-year summary</h2>
            <span className="tt-note">{t.first.year} → {t.last.year}</span>
          </div>
          <div className="tt-summary-metrics">
            {cum(t.income, "Total income")}
            {cum(t.afterTax, "Income after total tax")}
            {cum(t.tax, "Total tax")}
          </div>
          <p className="tt-note">
            {plural(t.elapsedYears, "elapsed year")}
            {t.incomeCagr != null ? ` · Annualized income change: ${signedPct(t.incomeCagr)} per year` : ""}
            {t.smallBase ? ` · ${REPORT_COPY.smallBase}` : ""}
          </p>
          {t.summary && <p style={{ marginTop: 8 }}>{t.summary}</p>}
        </section>
      )}
      <ContextNotes report={report} />
      {report.cards.map((card, i) => (
        <YearCard key={card.year} card={card} latest={i === 0} expanded={!!open[card.year]}
          onToggle={() => setOpen((o) => ({ ...o, [card.year]: !o[card.year] }))} onEditYear={onEditYear} />
      ))}
      <p className="tt-note">Based on the figures entered. {REPORT_COPY.afterTaxShort} {REPORT_COPY.roundingNote}</p>
    </>
  );
}

// ── Glossary ─────────────────────────────────────────────────────────────

export function Glossary({ report, snapshotYear, onSnapshotYear, focusTerm }) {
  const [query, setQuery] = useState("");
  const record = report.snapshot.record;
  const terms = useMemo(() => searchGlossary(query), [query]);
  const years = [...report.enteredYears].sort((a, b) => b - a);
  const jump = (id) => {
    const el = typeof document !== "undefined" ? document.getElementById(`gl-${id}`) : null;
    if (el) { el.scrollIntoView({ block: "start" }); el.focus?.(); }
  };
  return (
    <>
      <header className="tt-page-head">
        <div>
          <h1 tabIndex={-1} id="tt-page-title">Glossary</h1>
          <p className="tt-page-sub">Definitions, return lines and the matching figure for {record.year}.</p>
        </div>
      </header>
      <div className="tt-glossary-tools tt-card">
        <div className="tt-glossary-controls">
          <div>
            <label className="tt-field-label" htmlFor="tt-gl-search">Search terms</label>
            <input id="tt-gl-search" className="tt-input" type="search" value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
          <div>
            <label className="tt-field-label" htmlFor="tt-gl-year">Examples for</label>
            <select id="tt-gl-year" className="tt-select" value={snapshotYear ?? record.year} onChange={(e) => onSnapshotYear(Number(e.target.value))}>
              {years.map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>
        </div>
        <nav aria-label="Glossary categories">
          <ul className="tt-cat-links">
            {GLOSSARY_CATEGORIES.map((c) => (
              <li key={c.id}><button type="button" className="tt-btn-link" onClick={() => jump(c.id)}>{c.title}</button></li>
            ))}
          </ul>
        </nav>
        <p className="tt-note" aria-live="polite">{terms.length === 0 ? "No terms match your search." : `${plural(terms.length, "term")} shown. Examples use the ${record.year} Form ${record.formType} you entered.`}</p>
      </div>
      {GLOSSARY_CATEGORIES.map((cat) => {
        const items = terms.filter((t) => t.category === cat.id);
        if (!items.length) return null;
        return (
          <section key={cat.id} aria-labelledby={`gl-${cat.id}`} style={{ display: "grid", gap: 12 }}>
            <h2 id={`gl-${cat.id}`} tabIndex={-1} className="tt-section-title">{cat.title}</h2>
            <div className="tt-terms">
              {items.map((t) => {
                const value = t.value ? t.value(record) : null;
                const line = t.line ? t.line(record.year, record.formType) : null;
                const nr = record.formType === "1040-NR";
                return (
                  <div key={t.id} id={`term-${t.id}`} className={`tt-card tt-term${focusTerm === t.id ? " is-focus" : ""}`} tabIndex={-1}>
                    <h3>{nr && t.nrTerm ? t.nrTerm : t.term}</h3>
                    <p>{t.definition}</p>
                    {(t.formula || line) && (
                      <p className="tt-term-meta">{[t.formula, line ? `${line} of the ${record.year} Form ${record.formType}` : null].filter(Boolean).join(" · ")}</p>
                    )}
                    {value != null && <p className="tt-term-value">In {record.year}: {value}</p>}
                    {(nr && t.nrNote) && <p className="tt-note">{t.nrNote}</p>}
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </>
  );
}

// ── About this report ────────────────────────────────────────────────────

export function SampleAssumptions({ sampleId, openCurrent = true }) {
  const ordered = [...DEMO_CASES].sort((a, b) => (a.id === sampleId ? -1 : b.id === sampleId ? 1 : 0));
  return (
    <div>
      <p>{REPORT_COPY.sampleStatement}</p>
      {ordered.map((c) => (
        <details key={c.id} className="tt-disclosure tt-assumption-case" open={(openCurrent && c.id === sampleId) || undefined}>
          <summary>{c.label}{c.id === sampleId ? " (the sample shown)" : ""}</summary>
          <div className="tt-disclosure-body">
            <p className="tt-note" style={{ marginBottom: 8 }}>{c.note}</p>
            <ul className="tt-bullets">{c.assumptions.map((a, i) => <li key={i}>{a}</li>)}</ul>
          </div>
        </details>
      ))}
    </div>
  );
}

export function About({ report, sampleId }) {
  return (
    <>
      <header className="tt-page-head">
        <div>
          <h1 tabIndex={-1} id="tt-page-title">About this report</h1>
          <p className="tt-page-sub">What the figures show, what they leave out, and how the report was produced.</p>
        </div>
      </header>
      <section className="tt-card tt-prose" aria-labelledby="tt-ab-shows">
        <h2 id="tt-ab-shows" className="tt-section-title">What these figures show</h2>
        {ABOUT.shows.map((p, i) => <p key={i}>{p}</p>)}
      </section>
      <section className="tt-card tt-prose" aria-labelledby="tt-ab-leaves">
        <h2 id="tt-ab-leaves" className="tt-section-title">What they leave out</h2>
        {ABOUT.leavesOut.map((p, i) => <p key={i}>{p}</p>)}
        <p>{REPORT_COPY.investmentsCaveat}</p>
        <p>{REPORT_COPY.scopeNote}</p>
        {report.hasNR && <p>{REPORT_COPY.nrNote}</p>}
        {report.mixedForms && <p>{REPORT_COPY.mixedFormNote}</p>}
      </section>
      <section className="tt-card" aria-label="More about this report">
        <details className="tt-disclosure tt-about-details" open={sampleId ? true : undefined}>
          <summary>Sample assumptions</summary>
          <div className="tt-disclosure-body"><SampleAssumptions sampleId={sampleId} /></div>
        </details>
        <details className="tt-disclosure tt-about-details">
          <summary>How it is checked</summary>
          <div className="tt-disclosure-body tt-prose"><p>{REPORT_COPY.validationStatement}</p><p>{DISCLOSURES.accuracy}</p></div>
        </details>
        <details className="tt-disclosure tt-about-details">
          <summary>Privacy and data handling</summary>
          <div className="tt-disclosure-body tt-prose">
            <p>{DISCLOSURES.privacy1}</p>
            <p>{DISCLOSURES.noStorage}</p>
            <p>{DISCLOSURES.privacy2}</p>
            <p>{DISCLOSURES.copy}</p>
          </div>
        </details>
        <details className="tt-disclosure tt-about-details">
          <summary>Who it may help</summary>
          <div className="tt-disclosure-body tt-prose"><p>{ABOUT.audience}</p><p>{DISCLOSURES.tool}</p></div>
        </details>
        <details className="tt-disclosure tt-about-details">
          <summary>Who built it</summary>
          <div className="tt-disclosure-body tt-prose"><p>{ABOUT.author}</p></div>
        </details>
      </section>
    </>
  );
}
