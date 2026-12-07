// Printed report (shown only in @media print). Built from the same report model as the screen, for
// an explicit scope chosen in the print dialog. Every yearly analysis and calculation detail is
// expanded here, whatever is collapsed on screen. Glossary examples use the newest included year.

import { IncomeChart } from "./charts.jsx";
import { compositionSummary, compositionPrintLine } from "../utils/compositionText.js";
import { money, pct, signedPct, signedMoney, percentagePoints, sharePct, plural, DASH } from "../utils/format.js";
import { unavailableReason } from "../utils/calculateMetrics.js";
import { shortLabel } from "../data/fields.js";
import { REPORT_COPY, DISCLOSURES } from "../content/reportCopy.js";
import { GLOSSARY_TERMS } from "../content/glossary.js";
import { paletteFor } from "../utils/palette.js";
import { demoCase } from "../data/demoCases.js";

const CORE_TERMS = ["total-income", "total-tax", "income-after-total-tax", "tax-to-income", "agi", "taxable-income", "tax-to-taxable", "agi-minus-taxable", "cagr"];

function ratio(record, metric, digits = 1) {
  const v = record.metrics[metric];
  return v == null ? `${DASH} (${unavailableReason(metric, record)})` : pct(v, digits);
}

export default function ReportPrint({ report, scope, sampleId, generatedOn }) {
  const newest = report.newest;
  if (!newest) return null;
  const c = report.newestComparison;
  const t = report.trend;
  const pal = paletteFor("light");
  const sample = sampleId ? demoCase(sampleId) : null;
  const terms = GLOSSARY_TERMS.filter((g) => CORE_TERMS.includes(g.id));
  return (
    <div className="tt-report" aria-hidden="true">
      <header>
        <div className="pr-wordmark">TAX to BOOK</div>
        <h1>Financial Story Report</h1>
        <p className="pr-muted">
          {scope === "all" ? "All entered years" : "Selected years"}: {report.selectedYears.join(", ")} · Generated {generatedOn}
          {sample ? ` · Fictional sample: ${sample.label}` : ""}
        </p>
      </header>

      <section>
        <h2>{newest.year} summary · Form {newest.formType}</h2>
        <div className="pr-kpis">
          {[
            ["Total income", money(newest.values.totalIncome), c?.income.percentChange != null ? `${signedPct(c.income.percentChange)} from ${c.previousYear}` : null],
            ["Total tax", money(newest.values.totalTax), c ? `${signedMoney(c.tax.dollarChange)} from ${c.previousYear}` : null],
            ["Income after total tax", money(newest.metrics.incomeAfterTotalTax), c ? `${signedMoney(c.afterTax.dollarChange)} from ${c.previousYear}` : null],
            ["Tax / total income", ratio(newest, "taxToIncome"), c?.taxToIncome.deltaPoints != null ? `${percentagePoints(c.taxToIncome.deltaPoints, { short: true })} from ${c.previousYear}` : null],
          ].map(([label, value, change]) => (
            <div className="pr-kpi" key={label}>
              <div className="pr-kpi-label">{label}</div>
              <div className="pr-kpi-value">{value}</div>
              {change && <div className="pr-note">{change}</div>}
            </div>
          ))}
        </div>
        <p className="pr-note">{c ? c.caption + "." : report.selected.length === 1 ? REPORT_COPY.selectAnother : REPORT_COPY.noEarlier} {REPORT_COPY.afterTaxShort}</p>
        {t.summary && <p>{t.summary}</p>}
        {t.multi && (
          <p className="pr-note">
            {plural(t.elapsedYears, "elapsed year")} ({t.first.year}–{t.last.year}).
            {t.incomeCagr == null || !t.summary ? <>{" "}Annualized change in total income: {t.incomeCagr == null ? DASH : `${signedPct(t.incomeCagr)} per year`}.</> : null}
            {" "}Annualized change in income after total tax: {t.afterTaxCagr == null ? DASH : `${signedPct(t.afterTaxCagr)} per year`}.
            {" "}Change in tax / total income: {t.taxToIncomeDeltaPoints == null ? DASH : percentagePoints(t.taxToIncomeDeltaPoints)}.
            {t.smallBase ? ` ${REPORT_COPY.smallBase}` : ""}
          </p>
        )}
        {report.hasNR && <p className="pr-note">{REPORT_COPY.nrNote}</p>}
        {report.mixedForms && <p className="pr-note">{REPORT_COPY.mixedFormNote}</p>}
        {report.warnings.length > 0 && (
          <div className="pr-warn">
            <strong>Entries to check</strong>
            {report.warnings.map((w, i) => <p key={i}>{w.message}</p>)}
          </div>
        )}
      </section>

      {report.chartRows.length > 1 && (
        <section className="pr-chart">
          <h2>Income over time</h2>
          <IncomeChart rows={report.chartRows} palette={pal} missingYears={t.missingYears} fixedWidth={660} height={230} showTable={false} />
        </section>
      )}

      <section className="pr-keep">
        <h2>Figures by year</h2>
        <table>
          <thead>
            <tr>
              <th>Year / form</th><th className="pr-r">Total income</th><th className="pr-r">AGI</th><th className="pr-r">Taxable income</th>
              <th className="pr-r">Total tax</th><th className="pr-r">Income after total tax</th><th className="pr-r">Tax / total income</th><th className="pr-r">Tax / taxable income</th>
            </tr>
          </thead>
          <tbody>
            {report.selected.map((r) => (
              <tr key={r.year}>
                <td>{r.year} · {r.formType}</td>
                <td className="pr-r">{money(r.values.totalIncome)}</td>
                <td className="pr-r">{money(r.values.agi)}</td>
                <td className="pr-r">{money(r.values.taxableIncome)}</td>
                <td className="pr-r">{money(r.values.totalTax)}</td>
                <td className="pr-r">{money(r.metrics.incomeAfterTotalTax)}</td>
                <td className="pr-r">{r.metrics.taxToIncome == null ? DASH : pct(r.metrics.taxToIncome)}</td>
                <td className="pr-r">{r.metrics.taxToTaxable == null ? DASH : pct(r.metrics.taxToTaxable)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="pr-note">A dash means the ratio is not available: its denominator is zero or negative. {DISCLOSURES.line24}</p>
      </section>

      <section>
        {/* The heading and its note travel with the first year block, so the heading is never stranded at a page bottom. */}
        {(() => { const blocks = report.cards.map((card) => {
          const r = card.record;
          const comp = r.metrics.composition;
          const sum = compositionSummary(r);
          return (
            <div className="pr-year" key={card.year}>
              <h3>{card.year} · Form {card.formType} · {card.caption}</h3>
              <p>Total income {money(r.values.totalIncome)} · Total tax {money(r.values.totalTax)} · Tax / total income {ratio(r, "taxToIncome")}</p>
              {card.sentences.map((s, i) => <p key={i}>{s}</p>)}
              {card.basisNote && <p className="pr-note">{card.basisNote}</p>}
              {card.warnings.map((w, i) => <p className="pr-warn" key={i}>{w.message}</p>)}
              <p className="pr-note">
                Calculation: {money(r.values.totalTax)} ÷ {money(r.values.totalIncome)} = {r.metrics.taxToIncome == null ? DASH : pct(r.metrics.taxToIncome, 2)} of total income;
                {" "}÷ taxable income {money(r.values.taxableIncome)} = {r.metrics.taxToTaxable == null ? `${DASH} (${unavailableReason("taxToTaxable", r)})` : pct(r.metrics.taxToTaxable, 2)};
                {" "}income after total tax {money(r.metrics.incomeAfterTotalTax)};
                {" "}AGI − taxable income {money(r.metrics.agiMinusTaxable)}{r.metrics.agiMinusTaxableRatio != null ? ` (${pct(r.metrics.agiMinusTaxableRatio, 2)} of total income)` : ""}.
              </p>
              {comp.compositionAvailable && (
                <p className="pr-note">
                  Income sources entered ({money(comp.positiveTotal)} positive): {comp.parts.filter((p) => p.share > 0).map((p) => `${shortLabel(p.key, r.formType, r.year)} ${sharePct(p.share)}`).join(", ")}.
                </p>
              )}
              {!comp.anyEntered && <p className="pr-note">{comp.message}</p>}
              {sum.hasLoss && <p className="pr-note"><strong>Losses:</strong> {compositionPrintLine(sum)}</p>}
              {sum.statusNotes.map((n, i) => <p className="pr-note" key={i}>{n}</p>)}
              {r.formType === "1040-NR" && (
                <p className="pr-note">Treaty-exempt income (not part of line 9): {r.values.treatyExempt == null ? "Not entered" : money(r.values.treatyExempt)}. Tax on income not effectively connected (included in line 24): {r.values.necTax == null ? "Not entered" : money(r.values.necTax)}.</p>
              )}
            </div>
          );
        });
        return (
          <>
            <div className="pr-keep">
              <h2>Year by year, newest first</h2>
              <p className="pr-note">{REPORT_COPY.roundingNote}</p>
              {blocks[0]}
            </div>
            {blocks.slice(1)}
          </>
        ); })()}
      </section>

      <section>
        {(() => { const defs = terms.map((g) => {
          const v = g.value ? g.value(newest) : null;
          return (
            <p className="pr-def" key={g.id}>
              <strong>{newest.formType === "1040-NR" && g.nrTerm ? g.nrTerm : g.term}.</strong> {g.definition}
              {v != null ? ` In ${newest.year}: ${v}.` : ""}
            </p>
          );
        });
        return (
          <>
            <div className="pr-keep">
              <h2>Definitions</h2>
              <p className="pr-note">Examples use {newest.year}, the newest year in this report.</p>
              {defs[0]}
            </div>
            {defs.slice(1)}
          </>
        ); })()}
      </section>

      <section className="pr-keep">
        <h2>Limitations</h2>
        <p>{REPORT_COPY.scopeNote}</p>
        <p>{REPORT_COPY.paymentsNote}</p>
        <p>{REPORT_COPY.investmentsCaveat}</p>
        <p>{REPORT_COPY.validationStatement}</p>
        <p>{DISCLOSURES.tool} {DISCLOSURES.accuracy}</p>
        {sample && (
          <div className="pr-keep">
            <h3>Sample assumptions: {sample.label}</h3>
            <p>{sample.note}</p>
            <ul className="tt-bullets">{sample.assumptions.map((a, i) => <li key={i}>{a}</li>)}</ul>
          </div>
        )}
      </section>

      <footer className="pr-footer">TaxToBook Financial Story Report · {DISCLOSURES.footer} {DISCLOSURES.copy}</footer>
    </div>
  );
}
