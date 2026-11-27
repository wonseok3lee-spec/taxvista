// Landing page and the three-step entry flow (years → forms → figures).

import { useId, useState } from "react";
import { DEMO_CASES } from "../data/demoCases.js";
import { SUPPORTED_TAX_YEARS, FORM_TYPES } from "../data/returnLineMap.js";
import { fieldsFor } from "../data/fields.js";
import { formatMoneyInput, MONEY_INPUT_HINT } from "../utils/parseMoney.js";
import { REPORT_COPY, DISCLOSURES } from "../content/reportCopy.js";
import { WarningList } from "./common.jsx";

export function ThemeButton({ theme, onToggle }) {
  const dark = theme === "dark";
  return (
    <button type="button" className="tt-btn tt-icon-btn" aria-pressed={dark} aria-label="Dark theme" onClick={onToggle}>
      <span aria-hidden="true">{dark ? "☀" : "◐"}</span>
      <span className="tt-long" aria-hidden="true">Dark theme</span>
    </button>
  );
}

export function Wordmark() {
  return <span className="tt-wordmark">TAX <small>to</small> BOOK</span>;
}

export function Landing({ theme, onToggleTheme, onStart, onOpenSample, sampleId, onSampleChange }) {
  const [showSamples, setShowSamples] = useState(false);
  const sample = DEMO_CASES.find((c) => c.id === sampleId) ?? DEMO_CASES[0];
  return (
    <div className="tt-landing">
      <div className="tt-landing-top">
        <Wordmark />
        <ThemeButton theme={theme} onToggle={onToggleTheme} />
      </div>
      <main id="main" className="tt-hero">
        <h1>{REPORT_COPY.headline}</h1>
        <p className="tt-hero-copy">{REPORT_COPY.supporting}</p>
        <p className="tt-hero-four">{REPORT_COPY.fourFigures}</p>
        <div className="tt-hero-actions">
          <button type="button" className="tt-btn tt-btn-primary" onClick={onStart}>Start with my figures</button>
          <button type="button" className="tt-btn" aria-expanded={showSamples} aria-controls="tt-samples" onClick={() => setShowSamples((s) => !s)}>Try a sample</button>
        </div>
        <section id="tt-samples" className="tt-card tt-sample-chooser" hidden={!showSamples} aria-label="Sample cases">
          <div className="tt-sample-row">
            <div>
              <label className="tt-field-label" htmlFor="tt-sample-select">Sample case</label>
              <select id="tt-sample-select" className="tt-select" value={sample.id} onChange={(e) => onSampleChange(e.target.value)}>
                {DEMO_CASES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
              </select>
            </div>
            <button type="button" className="tt-btn tt-btn-primary" onClick={() => onOpenSample(sample.id)}>Open sample</button>
          </div>
          <p className="tt-help-text" style={{ marginTop: 12 }}>{sample.summary}</p>
          <p className="tt-note" style={{ marginTop: 8 }}><strong>Sample assumptions:</strong> {sample.note}</p>
          <p className="tt-note" style={{ marginTop: 8 }}>{REPORT_COPY.sampleStatement}</p>
        </section>
        <p className="tt-privacy-short">{REPORT_COPY.freeLine} {DISCLOSURES.privacy1}</p>
        <details className="tt-disclosure">
          <summary>How your data is handled</summary>
          <div className="tt-disclosure-body tt-notice-list">
            <p>{DISCLOSURES.noStorage}</p>
            <p>{DISCLOSURES.privacy2}</p>
            <p>{DISCLOSURES.tool}</p>
            <p>{DISCLOSURES.copy}</p>
          </div>
        </details>
      </main>
    </div>
  );
}

function StepHeader({ step, title, theme, onToggleTheme, onHome }) {
  const names = ["Choose years", "Choose forms", "Enter figures"];
  return (
    <>
      <div className="tt-wizard-head">
        <button type="button" className="tt-btn-link" onClick={onHome} style={{ textDecoration: "none" }} aria-label="TaxToBook home">
          <Wordmark />
        </button>
        <ThemeButton theme={theme} onToggle={onToggleTheme} />
      </div>
      <p className="tt-progress">Step {step} of 3 · {names[step - 1]}</p>
      <h1 tabIndex={-1} id="tt-step-title">{title}</h1>
    </>
  );
}

export function YearsStep({ entries, onToggleYear, onNext, onHome, theme, onToggleTheme }) {
  const years = [...SUPPORTED_TAX_YEARS].sort((a, b) => b - a);
  return (
    <main id="main" className="tt-wizard">
      <StepHeader step={1} title="Which tax years do you want to compare?" theme={theme} onToggleTheme={onToggleTheme} onHome={onHome} />
      <p className="tt-lead">Tax years {SUPPORTED_TAX_YEARS[0]}–{SUPPORTED_TAX_YEARS[SUPPORTED_TAX_YEARS.length - 1]} are supported. Choose one or more.</p>
      <fieldset className="tt-year-choices">
        <legend className="tt-visually-hidden">Tax years</legend>
        {years.map((y) => (
          <label key={y} className="tt-check">
            <input type="checkbox" checked={entries.years.includes(y)} onChange={() => onToggleYear(y)} />
            {y}
          </label>
        ))}
      </fieldset>
      <div className="tt-nav-row">
        <button type="button" className="tt-btn" onClick={onHome}>Back</button>
        <button type="button" className="tt-btn tt-btn-primary" disabled={entries.years.length === 0} onClick={onNext}>Next: choose forms</button>
      </div>
    </main>
  );
}

export function FormsStep({ entries, onSetForm, onBack, onNext, onHome, theme, onToggleTheme }) {
  const years = [...entries.years].sort((a, b) => b - a);
  return (
    <main id="main" className="tt-wizard">
      <StepHeader step={2} title="Which form did you file each year?" theme={theme} onToggleTheme={onToggleTheme} onHome={onHome} />
      <p className="tt-lead">{REPORT_COPY.formChoiceNote}</p>
      {years.map((y) => (
        <div key={y} className="tt-form-row">
          <fieldset>
            <legend>{y}</legend>
            {FORM_TYPES.map((f) => (
              <label key={f} className="tt-check">
                <input type="radio" name={`form-${y}`} value={f} checked={(entries.forms[y] ?? "1040") === f} onChange={() => onSetForm(y, f)} />
                Form {f}
              </label>
            ))}
          </fieldset>
        </div>
      ))}
      <div className="tt-nav-row">
        <button type="button" className="tt-btn" onClick={onBack}>Back</button>
        <button type="button" className="tt-btn tt-btn-primary" onClick={onNext}>Next: enter figures</button>
      </div>
    </main>
  );
}

function MoneyField({ field, value, error, showError, onChange, onBlur }) {
  const id = useId();
  const helpId = `${id}-help`;
  const errId = `${id}-err`;
  const visibleError = showError && error;
  return (
    <div className="tt-entry-field">
      <label className="tt-field-label" htmlFor={id}>
        {field.label}{field.required ? " (required)" : ""} <span className="tt-line">· Line {field.line}</span>
      </label>
      <input
        id={id}
        className="tt-input tt-num"
        type="text"
        inputMode="decimal"
        autoComplete="off"
        value={value ?? ""}
        aria-invalid={visibleError ? "true" : "false"}
        aria-describedby={visibleError ? `${errId} ${helpId}` : helpId}
        data-field={field.key}
        onChange={(e) => onChange(e.target.value)}
        onBlur={(e) => onBlur(e.target.value)}
      />
      {visibleError && <div id={errId} className="tt-error-text">{error}</div>}
      <div id={helpId} className="tt-help-text">{field.help}</div>
    </div>
  );
}

function FieldGroup({ fields, values, errors, show, onChange, onBlur }) {
  return (
    <div className="tt-grid-2">
      {fields.map((f) => (
        <MoneyField key={f.key} field={f} value={values?.[f.key]} error={errors?.[f.key]} showError={show(f.key)}
          onChange={(v) => onChange(f.key, v)} onBlur={(v) => onBlur(f.key, v)} />
      ))}
    </div>
  );
}

export function FiguresStep({
  entries, activeYear, onActiveYear, onSetField, validation, touched, onTouch, attempted,
  onBack, onAnalyze, onShowErrors, onHome, theme, onToggleTheme,
}) {
  const years = [...entries.years].sort((a, b) => b - a);
  const year = years.includes(activeYear) ? activeYear : years[0];
  const formType = entries.forms[year] ?? "1040";
  const values = entries.data[year] ?? {};
  const fe = validation.fieldErrors[year] ?? {};
  const show = (key) => attempted || touched[`${year}|${key}`];
  const required = fieldsFor(year, formType, "required");
  const income = fieldsFor(year, formType, "income");
  const deductions = fieldsFor(year, formType, "deductions");
  const anyEntered = (fs) => fs.some((f) => String(values[f.key] ?? "").trim() !== "" || fe[f.key]);
  const yearsWithErrors = [...new Set(validation.errors.map((e) => e.year))];
  const onBlur = (key, v) => { onSetField(year, key, formatMoneyInput(v)); onTouch(year, key); };
  const onChange = (key, v) => onSetField(year, key, v);
  const yearWarnings = validation.warnings.filter((w) => w.year === year);
  const otherWarnings = validation.warnings.filter((w) => w.year !== year);
  return (
    <main id="main" className="tt-wizard">
      <StepHeader step={3} title="Enter figures from your return" theme={theme} onToggleTheme={onToggleTheme} onHome={onHome} />
      <p className="tt-lead">{REPORT_COPY.copyFigures} {DISCLOSURES.accuracy} {MONEY_INPUT_HINT}</p>
      <div className="tt-year-tabs" role="group" aria-label="Year to edit">
        {years.map((y) => (
          <button key={y} type="button" className="tt-btn tt-year-tab" aria-pressed={y === year} onClick={() => onActiveYear(y)}>
            {y} · {entries.forms[y] ?? "1040"}
            {yearsWithErrors.includes(y) && (attempted || Object.keys(touched).some((k) => k.startsWith(`${y}|`))) && <span className="tt-tab-flag"> · needs attention</span>}
          </button>
        ))}
      </div>
      <section aria-labelledby="tt-year-heading" className="tt-card">
        <h2 id="tt-year-heading" className="tt-section-title" style={{ marginBottom: 16 }}>{year} · Form {formType}</h2>
        {formType === "1040-NR" && <p className="tt-context-note" style={{ marginBottom: 16 }}>{REPORT_COPY.nrNote}</p>}
        <FieldGroup fields={required} values={values} errors={fe} show={show} onChange={onChange} onBlur={onBlur} />
        <details key={`inc-${year}`} className="tt-disclosure tt-card tt-entry-section" open={anyEntered(income) || undefined}>
          <summary>Income details (optional)</summary>
          <p className="tt-help-text">These are the amounts that add up to line 9. Leave blank any you do not have; blank is not treated as zero.</p>
          <FieldGroup fields={income} values={values} errors={fe} show={show} onChange={onChange} onBlur={onBlur} />
        </details>
        <details key={`ded-${year}`} className="tt-disclosure tt-card tt-entry-section" open={anyEntered(deductions) || undefined}>
          <summary>Deduction and tax details (optional)</summary>
          <FieldGroup fields={deductions} values={values} errors={fe} show={show} onChange={onChange} onBlur={onBlur} />
        </details>
      </section>
      <div style={{ display: "grid", gap: 12, marginTop: 16 }}>
        <WarningList warnings={yearWarnings} title={`Check these ${year} entries`} />
        <WarningList warnings={otherWarnings} title="Check entries in other years" onEdit={onActiveYear} />
      </div>
      {attempted && validation.errors.length > 0 && (
        <div className="tt-errors" role="alert" style={{ marginTop: 16 }}>
          <div className="tt-msg-title">Correct these entries before analysis</div>
          {validation.errors.map((e, i) => (
            <div className="tt-msg-item" key={i}>
              <span>{e.message}</span>
              {e.year !== year && <button type="button" className="tt-btn-link" onClick={() => onActiveYear(e.year)}>Edit {e.year}</button>}
            </div>
          ))}
        </div>
      )}
      <div className="tt-nav-row">
        <button type="button" className="tt-btn" onClick={onBack}>Back</button>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
          <button type="button" className="tt-btn tt-btn-primary" onClick={onAnalyze} aria-describedby="tt-analyze-note" disabled={!validation.canAnalyze}>
            Analyze
          </button>
        </div>
      </div>
      <p id="tt-analyze-note" className="tt-analyze-note" style={{ marginTop: 8, textAlign: "right" }}>
        {validation.canAnalyze
          ? (validation.warnings.length ? "You can analyze now; the warnings above will also appear in the report." : "Ready to analyze.")
          : `Analyze is available once every year has the four required figures and no entry needs correcting (${yearsWithErrors.join(", ")}).`}
        {!validation.canAnalyze && !attempted && (
          <>{" "}<button type="button" className="tt-btn-link" onClick={onShowErrors}>Show what needs attention</button></>
        )}
      </p>
    </main>
  );
}
