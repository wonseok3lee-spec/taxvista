// calculateMetrics — pure per-year metrics for one set of Form 1040 figures.
//
// Wording rules for every string produced here (and in TaxVista_Step1.jsx):
//   • Total income minus total tax (Line 24) is "income after total tax" — never take-home pay.
//     Line 24 can include taxes other than income tax (for example self-employment tax).
//   • Sentences state what the figures are and how they changed, not why, and give no advice.
//   • No score, rating, band word or named "flag": a tag is a value with its denominator
//     ("Total tax ÷ taxable income: 10.0%"), an observation is a sentence with the figures in it.
//   • AGI minus taxable income is "the difference between AGI and taxable income".
//   • A percentage change is only computed from a positive base; an undefined ratio is reported as n/a.

const pct1 = (v) => (v * 100).toFixed(1);
const dollars = (v) => (v < 0 ? "-$" : "$") + Math.round(Math.abs(v)).toLocaleString();
const isNum = (v) => typeof v === "number" && Number.isFinite(v);

// Income components the wizard collects, in display order.
export const INCOME_COMPONENTS = [
  { key: "wages",            label: "Wages" },
  { key: "capitalGains",     label: "Capital gain/loss" },
  { key: "dividends",        label: "Dividends" },
  { key: "interest",         label: "Interest" },
  { key: "additionalIncome", label: "Other income" },
];

// Income composition for one year — the single definition used by the Horizontal chart, the
// Vertical chart and the print report.
//   positiveTotal       = sum of the components that are > 0
//   share (per component) = component ÷ positiveTotal, for components > 0 ("share of positive income
//                           sources entered"); a component ≤ 0 has share 0 and is NOT part of the chart
//   losses              = every component < 0, listed with its dollar amount
//   lossTotal           = sum of |component| over the losses
//   componentSum        = positiveTotal − lossTotal        (what the entered components add up to)
//   unreconciled        = entered total income − componentSum   (shown as a plain difference when ≠ 0;
//                         nothing is adjusted or invented to close it)
// Entered figures are never changed.
export function incomeComposition(income, totalIncome) {
  const parts = INCOME_COMPONENTS.map(({ key, label }) => ({ key, label, amount: isNum(income?.[key]) ? income[key] : 0, entered: isNum(income?.[key]) }));
  const positiveTotal = parts.reduce((s, p) => s + Math.max(p.amount, 0), 0);
  const losses = parts.filter(p => p.amount < 0).map(p => ({ key: p.key, label: p.label, amount: p.amount }));
  const lossTotal = losses.reduce((s, p) => s - p.amount, 0);
  const componentSum = positiveTotal - lossTotal;
  const unreconciled = isNum(totalIncome) ? totalIncome - componentSum : null;
  return {
    parts: parts.map(p => ({ ...p, share: positiveTotal > 0 ? Math.max(p.amount, 0) / positiveTotal : null })),
    positiveTotal, losses, lossTotal, componentSum,
    enteredTotal: isNum(totalIncome) ? totalIncome : null,
    unreconciled,
  };
}

export function calculateMetrics(data, compare) {
  const { income, summary } = data;
  const { totalIncome, totalTax } = summary;

  // Share of positive income sources: each component clipped to >= 0, divided by the sum of the
  // clipped components (see incomeComposition above — same definition).
  const wagesClipped      = Math.max(income.wages ?? 0, 0);
  const capitalGainsClipped = Math.max(income.capitalGains ?? 0, 0);
  const interestClipped   = Math.max(income.interest ?? 0, 0);
  const dividendsClipped  = Math.max(income.dividends ?? 0, 0);
  const additionalClipped = Math.max(income.additionalIncome ?? 0, 0);

  const totalIncomeFromParts =
    wagesClipped + capitalGainsClipped + interestClipped + dividendsClipped + additionalClipped;

  const pct = (val) => (totalIncomeFromParts ? val / totalIncomeFromParts : null);

  const wagesPct       = pct(wagesClipped);
  const capitalGainsPct = pct(capitalGainsClipped);
  const interestPct    = pct(interestClipped);
  const dividendsPct   = pct(dividendsClipped);

  const knownPct = [wagesPct, capitalGainsPct, interestPct, dividendsPct]
    .reduce((sum, v) => sum + (v ?? 0), 0);
  const otherPct = totalIncomeFromParts ? Math.max(0, 1 - knownPct) : null;

  const { adjustedGrossIncome: agi, taxableIncome } = summary;

  const afterTaxIncome    = totalIncome != null && totalTax != null ? totalIncome - totalTax : null;
  // Ratios over total income are only meaningful when total income is positive. A loss year
  // (negative Line 9) would otherwise flip signs.
  const agiRatio          = totalIncome > 0 && agi != null        ? agi / totalIncome : null;
  const taxableRatio      = agi > 0      && taxableIncome != null ? taxableIncome / agi : null;
  const effectiveTaxRate  = taxableIncome && totalTax != null  ? totalTax / taxableIncome : null;
  const taxToIncome       = totalIncome > 0 && totalTax != null   ? totalTax / totalIncome : null;
  const deductionEfficiency = totalIncome > 0 && agi != null && taxableIncome != null ? (agi - taxableIncome) / totalIncome : null;
  const afterTaxMargin    = totalIncome > 0 && afterTaxIncome != null ? afterTaxIncome / totalIncome : null;

  const cg = income.capitalGains ?? 0;

  // === YEAR-OVER-YEAR OBSERVATIONS ===
  // Plain sentences that restate figures when a fixed numeric condition holds between this year and
  // the prior year. They carry no name, rank or score. `key` is internal (never shown).
  const c = compare || {};
  const priorIncome = c.priorIncome ?? null;
  // A zero/negative prior year has no meaningful % change, so the year-over-year observations stay quiet.
  const incomeYoY = priorIncome > 0 ? (totalIncome - priorIncome) / priorIncome : null;
  const etrYoY = c.priorETR != null && effectiveTaxRate != null ? effectiveTaxRate - c.priorETR : null;
  const deductionYoY = c.priorDE != null && deductionEfficiency != null ? deductionEfficiency - c.priorDE : null;
  const incomeMove = incomeYoY != null ? `total income fell ${pct1(Math.abs(incomeYoY))}% (${dollars(priorIncome)} to ${dollars(totalIncome)})` : "";

  const observations = [];
  // Total income down more than 30%
  if (incomeYoY != null && incomeYoY < -0.30) {
    observations.push({ key: "incomeDrop", text: `Total income fell ${pct1(Math.abs(incomeYoY))}% from the prior year (${dollars(priorIncome)} to ${dollars(totalIncome)}).` });
  }
  // Effective tax rate down more than 2 points while total income is down more than 10%
  if (etrYoY != null && etrYoY < -0.02 && incomeYoY != null && incomeYoY < -0.10) {
    observations.push({ key: "rateAndIncomeDown", text: `Compared with the prior year, total tax ÷ taxable income fell ${pct1(Math.abs(etrYoY))} percentage points (${pct1(c.priorETR)}% to ${pct1(effectiveTaxRate)}%) and ${incomeMove}.` });
  }
  // Capital loss above 10% of total income in a year the effective tax rate fell
  if (cg < 0 && totalIncome > 0 && Math.abs(cg) > totalIncome * 0.10 && etrYoY != null && etrYoY < 0) {
    observations.push({ key: "capitalLoss", text: `This year includes a capital loss of ${dollars(Math.abs(cg))}, equal to ${pct1(Math.abs(cg) / totalIncome)}% of total income; total tax ÷ taxable income was ${pct1(c.priorETR)}% the prior year and ${pct1(effectiveTaxRate)}% this year.` });
  }
  // (AGI − taxable income) ÷ total income up more than 3 points while total income is down more than 10%
  if (deductionYoY != null && deductionYoY > 0.03 && incomeYoY != null && incomeYoY < -0.10) {
    observations.push({ key: "differenceShareUp", text: `Compared with the prior year, AGI − taxable income rose from ${pct1(c.priorDE)}% to ${pct1(deductionEfficiency)}% of total income and ${incomeMove}.` });
  }
  // Capital gain above 35% of total income and more than 3× the prior year's gain
  const priorCapGains = c.priorCapGains ?? null;
  const capitalGainSpike = cg > 0 && totalIncome > 0 && cg > totalIncome * 0.35 && (priorCapGains === null || cg > priorCapGains * 3);
  if (capitalGainSpike) {
    observations.push({ key: "capitalGainShare", text: `Capital gain of ${dollars(cg)} is ${pct1(cg / totalIncome)}% of total income this year${isNum(priorCapGains) ? `, compared with ${dollars(priorCapGains)} the prior year` : ""}.` });
  }

  const insights = generateInsights({ effectiveTaxRate, taxToIncome, deductionEfficiency, afterTaxMargin, observations, totalIncome, taxableIncome, totalTax, adjustments: data.adjustments?.totalAdjustments }, compare);

  return {
    incomeBreakdown: {
      wagesPct,
      capitalGainsPct,
      interestPct,
      dividendsPct,
      otherPct,
    },
    composition: incomeComposition(income, totalIncome),
    taxRate:            taxToIncome,
    afterTaxIncome,
    agiRatio,
    taxableRatio,
    effectiveTaxRate,
    taxToIncome,
    deductionEfficiency,
    afterTaxMargin,
    observations,
    // Capital gain above 35% of total income and over 3× the prior year's gain (used for one trend sentence).
    capitalGainShare: capitalGainSpike ? cg / totalIncome : null,
    insights,
  };
}

function generateInsights({ effectiveTaxRate, taxToIncome, deductionEfficiency, afterTaxMargin, observations, totalIncome, taxableIncome, totalTax, adjustments }, compare) {
  // Tags: each one is a value and what it is divided by. No band words, no colour levels.
  const signals = { agi: null, tax: null, deduction: null, margin: null };
  if (isNum(adjustments)) signals.agi = { label: `Adjustments: ${dollars(adjustments)}` };
  if (totalTax === 0 && isNum(totalIncome) && totalIncome !== 0) signals.tax = { label: "Total tax: $0" };
  else if (effectiveTaxRate != null) signals.tax = { label: `Total tax ÷ taxable income: ${pct1(effectiveTaxRate)}%` };
  else if (taxToIncome != null) signals.tax = { label: `Total tax ÷ total income: ${pct1(taxToIncome)}%` };
  if (deductionEfficiency != null) signals.deduction = { label: `AGI − taxable income: ${pct1(deductionEfficiency)}% of total income` };
  if (afterTaxMargin != null) signals.margin = { label: `Income after total tax: ${pct1(afterTaxMargin)}% of total income` };

  const summary = buildSummary({ effectiveTaxRate, deductionEfficiency, afterTaxMargin, observations, totalIncome, taxableIncome, totalTax }, compare);

  return { signals, summary };
}

// compare: optional { priorETR, avgETR, priorDE, avgDE } for cross-year context.
// Every item is a statement of this year's figures and, where a prior year exists, how they differ.
function buildSummary({ effectiveTaxRate, deductionEfficiency, afterTaxMargin, observations, totalIncome, taxableIncome, totalTax }, compare) {
  const items = [];
  const c = compare || {};

  // Year-over-year observations come first.
  for (const o of observations) items.push({ text: o.text, metric: "etr" });

  // Line 1: total tax against taxable income
  const marginText = afterTaxMargin != null ? `; income after total tax is ${pct1(afterTaxMargin)}% of total income` : "";
  if (totalTax === 0 && isNum(taxableIncome) && isNum(totalIncome) && totalIncome !== 0) {
    // $0 total tax: say so once instead of quoting 0.0% rates (and no n/a rate when taxable income is also $0).
    items.push({ text: taxableIncome > 0 ? `Total tax: $0 on ${dollars(taxableIncome)} of taxable income` : "Total tax: $0; taxable income is $0", metric: "etr" });
  } else if (effectiveTaxRate != null) {
    const etrPct = pct1(effectiveTaxRate);
    let compText = "";
    if (c.priorETR != null) {
      const delta = effectiveTaxRate - c.priorETR;
      const priorPct = pct1(c.priorETR);
      const absDelta = Math.abs(delta);
      compText = absDelta > 0.01
        ? `, ${delta > 0 ? "up" : "down"} ${pct1(absDelta)} percentage points from ${priorPct}% prior year`
        : absDelta > 0.002
        ? `, slightly ${delta > 0 ? "increased" : "decreased"} from ${priorPct}% prior year`
        : `, essentially unchanged from ${priorPct}% prior year`;
    } else if (c.avgETR != null) {
      const delta = effectiveTaxRate - c.avgETR;
      const avgPct = pct1(c.avgETR);
      compText = Math.abs(delta) > 0.005
        ? `, ${delta > 0 ? "above" : "below"} the multi-year average of ${avgPct}% by ${pct1(Math.abs(delta))} percentage points`
        : `, in line with the multi-year average of ${avgPct}%`;
    }
    items.push({ text: `Effective tax rate: ${etrPct}%${compText}${marginText}`, metric: "etr" });
  } else if (isNum(totalTax) && isNum(taxableIncome) && isNum(totalIncome) && totalIncome !== 0) {
    // Taxable income is $0, so total tax ÷ taxable income is undefined.
    items.push({ text: `Effective tax rate: n/a (taxable income is $0); total tax is ${dollars(totalTax)}${marginText}`, metric: "etr" });
  }

  // Line 2: AGI minus taxable income, as a share of total income
  if (deductionEfficiency != null) {
    const dePct = pct1(deductionEfficiency);
    let compText = "";
    if (c.priorDE != null) {
      const delta = deductionEfficiency - c.priorDE;
      const priorPct = pct1(c.priorDE);
      compText = Math.abs(delta) > 0.01
        ? ` (${delta > 0 ? "up" : "down"} ${pct1(Math.abs(delta))}pp from ${priorPct}% prior year)`
        : Math.abs(delta) > 0.002
        ? ` (slightly ${delta > 0 ? "up" : "down"} from ${priorPct}% prior year)`
        : ` (essentially unchanged from ${priorPct}% prior year)`;
    } else if (c.avgDE != null) {
      compText = ` (vs ${pct1(c.avgDE)}% multi-year average)`;
    }
    items.push({ text: `AGI − taxable income: ${dePct}% of total income${compText}`, metric: "deduction" });
  } else if (isNum(totalIncome) && totalIncome < 0) {
    items.push({ text: `AGI − taxable income (% of total income): n/a (total income is ${dollars(totalIncome)}, not positive)`, metric: "deduction" });
  }

  return items.length ? items : null;
}
