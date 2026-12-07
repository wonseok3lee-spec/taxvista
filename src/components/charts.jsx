// Charts. Years run oldest → newest on a numeric calendar-year axis, so gaps keep proportional
// spacing. Lines are straight segments between entered years (no smoothing or interpolation).
// Hovering a chart changes nothing outside the chart. Every chart has a legend that does not rely
// on color alone and a "View data" table with the exact values.

import { useLayoutEffect, useRef, useState } from "react";
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, LabelList, ResponsiveContainer,
  usePlotArea, useXAxisScale, useYAxisScale,
} from "recharts";
import { END_LABEL, gutterWidth, placeEndLabels } from "../utils/chartLabels.js";
import { moneyAxis } from "../utils/chartAxis.js";
import { DataTable } from "./common.jsx";
import { money, axisMoney, barPctLabel, pct, sharePctExact, yearSpan, DASH } from "../utils/format.js";
import { shortLabel } from "../data/fields.js";
import { unavailableReason } from "../utils/calculateMetrics.js";
import { compositionSummary } from "../utils/compositionText.js";
import { REPORT_COPY } from "../content/reportCopy.js";

function Frame({ fixedWidth, height, children }) {
  if (fixedWidth) return children(fixedWidth, height);
  return (
    <ResponsiveContainer width="100%" height={height}>
      {children(undefined, undefined)}
    </ResponsiveContainer>
  );
}

// Tooltips are supplemental (the tables carry every value). A light box keeps them readable in both themes.
const tooltipStyle = () => ({
  contentStyle: { background: "#FFFFFF", color: "#17251D", borderRadius: 8, fontSize: 14, border: "1px solid #758A7E" },
  itemStyle: { color: "#17251D" },
  labelStyle: { color: "#17251D", fontWeight: 700 },
});

function yearTicks(rows) {
  const ys = rows.map((r) => r.year);
  return { ticks: ys, domain: ys.length === 1 ? [ys[0] - 0.5, ys[0] + 0.5] : [ys[0], ys[ys.length - 1]] };
}

// The two income series. Their final values are labelled in a gutter to the right of the plot
// (desktop and print) or, when that gutter would leave the plot too narrow, in two compact rows
// below it. The same component serves Overview, Horizontal Analysis and the printed report.
const INCOME_SERIES = [
  { key: "totalIncome", name: "Total income", style: "solid line", color: (p) => p.totalIncome, dash: undefined },
  { key: "incomeAfterTotalTax", name: "Income after total tax", style: "dashed line", color: (p) => p.afterTax, dash: "7 5" },
];
const INCOME_MARGIN = { top: 24, bottom: 8, left: 8 };
const INCOME_Y_AXIS_WIDTH = 64;

function useMeasuredWidth(enabled) {
  const ref = useRef(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!enabled || !el) return undefined;
    const update = () => setWidth(Math.floor(el.getBoundingClientRect().width));
    update();
    if (typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [enabled]);
  return [ref, width];
}

// The gutter is measured with the page font; measure again once web fonts have loaded.
function useFontsReady() {
  const [, setReady] = useState(false);
  useLayoutEffect(() => {
    let live = true;
    if (typeof document !== "undefined" && document.fonts?.ready) document.fonts.ready.then(() => { if (live) setReady(true); });
    return () => { live = false; };
  }, []);
}

/** Final-value labels drawn in the right-hand gutter, outside the plot area. */
function EndLabels({ items }) {
  const plot = usePlotArea();
  const xScale = useXAxisScale();
  const yScale = useYAxisScale();
  if (!plot || !xScale || !yScale) return null;
  const half = END_LABEL.boxHeight / 2;
  const points = items.map((it) => ({ ...it, px: xScale(it.year), y: yScale(it.value) }))
    .filter((it) => Number.isFinite(it.px) && Number.isFinite(it.y));
  const placed = placeEndLabels(points.map((p) => ({ key: p.key, y: p.y })), {
    top: half + 2, bottom: plot.y + plot.height - half,
  });
  const labelX = plot.x + plot.width + END_LABEL.pointGap;
  return (
    <g className="tt-end-labels">
      {points.map((p, i) => {
        const pos = placed[i];
        return (
          <g key={p.key} className="tt-end-label-group" data-series={p.key}>
            {pos.displaced && (
              <path className="tt-end-connector" d={`M${p.px + 6},${p.y} L${labelX - 3},${pos.labelY}`}
                stroke={p.color} strokeWidth={1} fill="none" />
            )}
            <text className="tt-end-label" x={labelX} y={pos.labelY} textAnchor="start" dominantBaseline="central"
              fill={p.color} fontSize={END_LABEL.fontSize} fontWeight={END_LABEL.fontWeight}>{p.text}</text>
          </g>
        );
      })}
    </g>
  );
}

export function IncomeChart({ rows, palette, missingYears = [], fixedWidth = null, height = 280, showTable = true }) {
  const { ticks, domain } = yearTicks(rows);
  const last = rows[rows.length - 1];
  const items = last ? INCOME_SERIES.filter((s) => last[s.key] != null).map((s) => ({
    key: s.key, year: last.year, value: last[s.key], text: money(last[s.key]), color: s.color(palette),
  })) : [];
  useFontsReady();
  const gutter = gutterWidth(items.map((it) => it.text));
  const [ref, measured] = useMeasuredWidth(!fixedWidth);
  const width = fixedWidth ?? measured;
  const plotWidth = width - INCOME_MARGIN.left - INCOME_Y_AXIS_WIDTH - gutter;
  // One year has no line to label: its values go in the rows below the plot, so no connector runs
  // across the chart. Otherwise print always uses the gutter; on screen the labels move below the
  // plot when it would be too narrow.
  const compact = rows.length === 1 || (!fixedWidth && plotWidth < END_LABEL.minPlotWidth);
  const yAxis = moneyAxis(rows.flatMap((r) => INCOME_SERIES.map((s) => r[s.key])));
  const margin = { ...INCOME_MARGIN, right: compact || items.length === 0 ? 16 : gutter };
  return (
    <figure className={`tt-chart tt-income-chart${compact ? " is-compact" : ""}`} aria-label={`Total income and income after total tax, ${yearSpan(ticks)}`}>
      <div ref={ref} className="tt-chart-plot" style={{ height }}>
        {width > 0 && (
          <LineChart width={width} height={height} data={rows} margin={margin}>
            <CartesianGrid stroke={palette.grid} vertical={false} />
            <XAxis dataKey="year" type="number" domain={domain} ticks={ticks} allowDecimals={false}
              tickFormatter={(y) => String(y)} tick={{ fill: palette.axis, fontSize: 13 }} axisLine={{ stroke: palette.grid }} tickLine={false}
              padding={{ left: 24, right: compact ? 24 : 16 }} />
            <YAxis tickFormatter={yAxis ? yAxis.format : axisMoney} width={INCOME_Y_AXIS_WIDTH} tick={{ fill: palette.axis, fontSize: 13 }} axisLine={false} tickLine={false}
              domain={yAxis ? yAxis.domain : ["auto", "auto"]} ticks={yAxis ? yAxis.ticks : undefined} interval={0} />
            {!fixedWidth && (
              <Tooltip formatter={(v, name) => [money(v), name]} labelFormatter={(y) => String(y)} {...tooltipStyle(palette)} />
            )}
            {INCOME_SERIES.map((s) => (
              <Line key={s.key} type="linear" dataKey={s.key} name={s.name} stroke={s.color(palette)} strokeWidth={2.5}
                strokeDasharray={s.dash} dot={{ r: 4, fill: s.color(palette), strokeWidth: 0 }} isAnimationActive={false} connectNulls={false} />
            ))}
            {!compact && items.length > 0 && <EndLabels items={items} />}
          </LineChart>
        )}
      </div>
      {compact && items.length > 0 ? (
        <ul className="tt-legend tt-end-rows" aria-label="Legend and latest values">
          {INCOME_SERIES.map((s) => {
            const it = items.find((x) => x.key === s.key);
            return (
              <li key={s.key} className="tt-end-row" data-series={s.key}>
                <span className={`tt-swatch-line${s.dash ? " dashed" : ""}`} style={{ borderTopColor: s.color(palette) }} aria-hidden="true" />
                <span className="tt-end-row-name">{s.name} ({s.style})</span>
                <span className="tt-end-row-value">{last.year} · <strong>{it ? it.text : DASH}</strong></span>
              </li>
            );
          })}
        </ul>
      ) : (
        <ul className="tt-legend" aria-label="Legend">
          {INCOME_SERIES.map((s) => (
            <li key={s.key}><span className={`tt-swatch-line${s.dash ? " dashed" : ""}`} style={{ borderTopColor: s.color(palette) }} aria-hidden="true" />{s.name} ({s.style})</li>
          ))}
        </ul>
      )}
      {missingYears.length > 0 && (
        <p className="tt-chart-note">Some years were not entered or are not selected ({missingYears.join(", ")}). Lines connect the years shown; they do not show values for the missing years.</p>
      )}
      {showTable && (
        <DataTable
          caption="Total income and income after total tax by year"
          columns={[
            { key: "year", label: "Year" },
            { key: "form", label: "Form" },
            { key: "income", label: "Total income", right: true },
            { key: "after", label: "Income after total tax", right: true },
          ]}
          rows={rows.map((r) => ({ year: r.year, form: r.formType, income: money(r.totalIncome), after: money(r.incomeAfterTotalTax) }))}
        />
      )}
    </figure>
  );
}

export function TaxRatioChart({ rows, records, palette, fixedWidth = null, height = 260, showTable = true }) {
  const label = (color) => function BarValue(props) {
    const { x, y, width, value } = props;
    const text = barPctLabel(value);
    if (text == null) return null;
    return <text className="tt-bar-label" x={x + width / 2} y={y - 6} textAnchor="middle" fill={color} fontSize={12} fontWeight={600}>{text}</text>;
  };
  // A true 0% still gets a 2px bar on the baseline and a "0%" label, so it never looks like an
  // unavailable ratio (no bar, named in the note). Tiny positive ratios get the same minimum height
  // and a "<0.1%" label. Unavailable (null) ratios draw nothing.
  const minBar = (v) => (typeof v === "number" && Number.isFinite(v) ? 2 : 0);
  const unavailable = records.flatMap((r) => [
    r.metrics.taxToIncome == null ? `${r.year} total tax / total income: ${unavailableReason("taxToIncome", r)}` : null,
    r.metrics.taxToTaxable == null ? `${r.year} total tax / taxable income: ${unavailableReason("taxToTaxable", r)}` : null,
  ]).filter(Boolean);
  const data = rows.map((r) => ({ ...r, yearLabel: String(r.year) }));
  return (
    <figure className="tt-chart" aria-label={`Tax ratios by year, ${yearSpan(rows.map((r) => r.year))}`}>
      <Frame fixedWidth={fixedWidth} height={height}>
        {(w, h) => (
          <BarChart width={w} height={h} data={data} margin={{ top: 28, right: 16, bottom: 8, left: 8 }} barGap={6} barCategoryGap="28%">
            <CartesianGrid stroke={palette.grid} vertical={false} />
            <XAxis dataKey="yearLabel" tick={{ fill: palette.axis, fontSize: 13 }} axisLine={{ stroke: palette.grid }} tickLine={false} />
            <YAxis domain={[0, "auto"]} tickFormatter={(v) => `${v}%`} width={48} tick={{ fill: palette.axis, fontSize: 13 }} axisLine={false} tickLine={false} allowDecimals={false} />
            {!fixedWidth && <Tooltip formatter={(v, name) => [v == null ? DASH : `${v.toFixed(2)}%`, name]} {...tooltipStyle(palette)} />}
            <Bar dataKey="taxToIncomePct" name="Total tax / total income" fill={palette.taxToIncome} isAnimationActive={false} radius={[3, 3, 0, 0]} minPointSize={minBar}>
              <LabelList dataKey="taxToIncomePct" content={label(palette.taxToIncome)} />
            </Bar>
            <Bar dataKey="taxToTaxablePct" name="Total tax / taxable income" fill={palette.taxToTaxable} isAnimationActive={false} radius={[3, 3, 0, 0]} minPointSize={minBar}>
              <LabelList dataKey="taxToTaxablePct" content={label(palette.taxToTaxable)} />
            </Bar>
          </BarChart>
        )}
      </Frame>
      <ul className="tt-legend" aria-label="Legend">
        <li><span className="tt-swatch" style={{ background: palette.taxToIncome }} aria-hidden="true" />Total tax / total income (line 24 ÷ line 9) (left bar)</li>
        <li><span className="tt-swatch" style={{ background: palette.taxToTaxable }} aria-hidden="true" />Total tax / taxable income (line 24 ÷ line 15) (right bar)</li>
      </ul>
      {unavailable.length > 0 && <p className="tt-chart-note">No bar is drawn where a ratio is unavailable: {unavailable.join("; ")}</p>}
      {showTable && (
        <DataTable
          caption="Tax ratios by year"
          columns={[
            { key: "year", label: "Year" },
            { key: "tti", label: "Total tax / total income", right: true },
            { key: "ttt", label: "Total tax / taxable income", right: true },
          ]}
          rows={records.map((r) => ({
            year: r.year,
            tti: r.metrics.taxToIncome == null ? `${DASH} (${unavailableReason("taxToIncome", r)})` : pct(r.metrics.taxToIncome, 2),
            ttt: r.metrics.taxToTaxable == null ? `${DASH} (${unavailableReason("taxToTaxable", r)})` : pct(r.metrics.taxToTaxable, 2),
          }))}
        />
      )}
    </figure>
  );
}

/**
 * "How losses affect total income": one row per record that has negative entered components.
 * Losses are the signed sum of those components (−lossTotal); total income is line 9 as entered.
 * A semantic table on wider screens; stacked year cards below 640px (CSS switches between them).
 */
export function LossSummary({ records, title = "How losses affect total income", headingLevel = 3 }) {
  const rows = records.map(compositionSummary).filter((s) => s.hasLoss);
  if (rows.length === 0) return null;
  const H = `h${headingLevel}`;
  return (
    <section className="tt-loss-summary" aria-label={title}>
      <H className="tt-loss-title">{title}</H>
      <div className="tt-loss-table-wrap">
        <table className="tt-loss-table">
          <thead>
            <tr><th scope="col">Year</th><th scope="col" className="tt-r">Positive sources</th><th scope="col" className="tt-r">Losses</th><th scope="col" className="tt-r">Total income</th></tr>
          </thead>
          <tbody>
            {rows.map((s) => (
              <tr key={s.year}>
                <th scope="row">{s.year}</th>
                <td className="tt-r">{money(s.positiveTotal)}</td>
                <td className="tt-r">{money(s.signedLoss)}</td>
                <td className="tt-r">{money(s.enteredTotal)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="tt-loss-cards">
        {rows.map((s) => (
          <div className="tt-loss-card" key={s.year}>
            <div className="tt-loss-card-year">{s.year}</div>
            <dl>
              <div><dt>Positive sources</dt><dd>{money(s.positiveTotal)}</dd></div>
              <div><dt>Losses</dt><dd>{money(s.signedLoss)}</dd></div>
              <div><dt>Total income</dt><dd>{money(s.enteredTotal)}</dd></div>
            </dl>
          </div>
        ))}
      </div>
    </section>
  );
}

export function SourceShares({ records, palette, showTable = true }) {
  const keysUsed = [...new Set(records.flatMap((r) => r.metrics.composition.parts.filter((p) => p.share > 0).map((p) => p.key)))];
  const anyChart = records.some((r) => r.metrics.composition.compositionAvailable);
  const anyLoss = records.some((r) => r.metrics.composition.lossTotal > 0);
  return (
    <figure className="tt-chart" aria-label="Share of positive income sources entered">
      {!records.some((r) => r.metrics.composition.anyEntered) ? (
        <p className="tt-note">Income details were not entered for the selected years.</p>
      ) : (
        <>
          <p className="tt-chart-caption">{anyLoss ? REPORT_COPY.sharesCaptionLosses : REPORT_COPY.sharesCaption}</p>
          <div className="tt-share-rows">
            {records.map((r) => {
              const c = r.metrics.composition;
              const sum = compositionSummary(r);
              return (
                <div className="tt-share-row" key={r.year}>
                  <div className="tt-share-year">{r.year}</div>
                  {c.compositionAvailable ? (
                    <div className="tt-share-bar" aria-hidden="true">
                      {c.parts.filter((p) => p.share > 0).map((p) => (
                        <div key={p.key} className="tt-share-seg" style={{ width: `${p.share * 100}%`, background: palette.sources[p.key] }} />
                      ))}
                    </div>
                  ) : (
                    <div className="tt-share-empty">{c.anyEntered ? "No positive income sources to chart" : "Details not entered"}</div>
                  )}
                  <div className="tt-share-meta">
                    {c.compositionAvailable && <div className="tt-share-amount">{money(c.positiveTotal)} positive sources</div>}
                    {sum.statusNotes.map((t, i) => <div key={i}>{t}</div>)}
                  </div>
                </div>
              );
            })}
          </div>
          {anyChart && (
            <ul className="tt-legend" aria-label="Legend">
              {keysUsed.map((k) => (
                <li key={k}><span className="tt-swatch" style={{ background: palette.sources[k] }} aria-hidden="true" />{shortLabel(k)}</li>
              ))}
            </ul>
          )}
          <LossSummary records={records} />
          {showTable && (
            <DataTable
              label="View source details"
              caption="Income sources entered, by year"
              columns={[
                { key: "year", label: "Year" },
                { key: "source", label: "Source" },
                { key: "amount", label: "Amount", right: true },
                { key: "share", label: "Share of positive sources", right: true },
              ]}
              rows={records.flatMap((r) => r.metrics.composition.parts.map((p) => ({
                year: r.year,
                source: shortLabel(p.key, r.formType, r.year),
                amount: p.entered ? money(p.amount) : "Not entered",
                share: !p.entered ? "Not entered" : p.isLoss ? "Not included (loss)" : p.share == null ? DASH : sharePctExact(p.share),
              })))}
            />
          )}
          <p className="tt-chart-note">{REPORT_COPY.sharesRounded}</p>
        </>
      )}
    </figure>
  );
}
