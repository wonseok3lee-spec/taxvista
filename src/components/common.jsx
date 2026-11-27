// Small shared components. Everything is a native control; nothing depends on hover.

import { useId, useState } from "react";

/** Button-driven disclosure with aria-expanded (used where the open state matters to the layout). */
export function Disclosure({ label, openLabel, children, defaultOpen = false, className = "" }) {
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();
  return (
    <div className={`tt-disclosure-wrap ${className}`}>
      <button type="button" className="tt-disclosure-btn" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)}>
        {open && openLabel ? openLabel : label}
      </button>
      <div id={id} className="tt-disclosure-body" hidden={!open}>{children}</div>
    </div>
  );
}

/** Click/tap/keyboard help text next to a label. Supplemental only: the label itself is always readable. */
export function Help({ label, children }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <span className="tt-help">
      <button type="button" className="tt-btn-link" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)}>
        {label ?? "What is this?"}
      </button>
      <span id={id} role="note" className="tt-help-text" hidden={!open} style={{ display: open ? "block" : undefined }}>{children}</span>
    </span>
  );
}

/** Persistent warnings for one or more years. onEdit(year) offers "Edit this year". */
export function WarningList({ warnings, onEdit, title = "Check these entries" }) {
  if (!warnings?.length) return null;
  return (
    <div className="tt-warnings" role="status">
      <div className="tt-msg-title">{title}</div>
      {warnings.map((w, i) => (
        <div className="tt-msg-item" key={`${w.year}-${i}`}>
          <span>{w.message}</span>
          {onEdit && (
            <button type="button" className="tt-btn-link" onClick={() => onEdit(w.year)}>
              Edit {w.year}
            </button>
          )}
        </div>
      ))}
    </div>
  );
}

export function KpiCard({ label, value, change, note }) {
  return (
    <div className="tt-card tt-kpi">
      <div className="tt-kpi-label">{label}</div>
      <div className="tt-kpi-value">{value}</div>
      {change && <div className="tt-kpi-change">{change}</div>}
      {note && <div className="tt-note">{note}</div>}
    </div>
  );
}

/** "View data" disclosure holding an accessible HTML table. */
export function DataTable({ caption, columns, rows, label = "View data" }) {
  return (
    <Disclosure label={label} openLabel="Hide data">
      <div className="tt-table-wrap" role="region" aria-label={caption} tabIndex={0}>
        <table className="tt-table">
          <caption>{caption}</caption>
          <thead>
            <tr>{columns.map((c) => <th key={c.key} scope="col" className={c.right ? "tt-r" : ""}>{c.label}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                {columns.map((c, j) => (j === 0
                  ? <th key={c.key} scope="row">{r[c.key]}</th>
                  : <td key={c.key} className={c.right ? "tt-r" : ""}>{r[c.key]}</td>))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Disclosure>
  );
}
