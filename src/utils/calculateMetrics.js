// Shared "high income" cutoff — several narrative branches (here and in TaxVista_Step1.jsx)
// change their advice above this line, so it's centralized instead of hardcoded per site.
export const HIGH_INCOME_THRESHOLD = 250000;

// ─── LOW-INCOME PROFILE GATE ─────────────────────────────────────────────────
// Rule: the analysis is a "low-income profile" when EVERY year entered has
//   (a) taxable income (Line 15) between $0 and $23,850, and
//   (b) total tax (Line 24) between $0 and 10% of that taxable income (+$5 for Tax Table rounding).
// $23,850 is the highest top-of-the-10%-bracket of any filing status in 2021–2025 (married filing
// jointly, 2025 — Rev. Proc. 2024-40). The app collects no filing status, so this is the closest
// it can get to "every year sits inside the 10% bracket": income that low, taxed at 10% or less.
// It covers both shapes of the Working Family demo: 2021 (total tax $923 on $9,220 taxable, 10%)
// and 2022–2025 (total tax $0 because the Child Tax Credit offsets the tax).
// When the gate is on, wording that judges or advises (tax-efficient / strong take-home / strong
// deductions tags, pre-tax-contribution, 401k, capital-gains, W-4 and optimization sentences,
// TRUE_OPTIMIZATION, the health score) is replaced by plain statements of the figures entered.
export const LOW_INCOME_TAXABLE_MAX = 23850;
export const LOW_INCOME_TAX_TABLE_ROUNDING = 5;
export function isLowIncomeProfile(summaries) {
  return Array.isArray(summaries) && summaries.length > 0 && summaries.every((s) => {
    const taxable = s?.taxableIncome;
    const tax = s?.totalTax;
    return typeof taxable === "number" && typeof tax === "number"
      && taxable >= 0 && taxable <= LOW_INCOME_TAXABLE_MAX
      && tax >= 0 && tax <= taxable * 0.10 + LOW_INCOME_TAX_TABLE_ROUNDING;
  });
}

export function calculateMetrics(data, compare) {
  const { income, summary } = data;
  const { totalIncome, totalTax } = summary;

  // Clip each component to >= 0 before summing/dividing — matches vPieData and the
  // "Income Sources" chart, so a capital loss can't blow the composition % past 100%
  // or negative (a loss can't shrink another source's share of the pie below zero).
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
  // (negative Line 9) would otherwise flip signs and read as 100% deductions / 100% margin.
  const agiRatio          = totalIncome > 0 && agi != null        ? agi / totalIncome : null;
  const taxableRatio      = agi > 0      && taxableIncome != null ? taxableIncome / agi : null;
  const effectiveTaxRate  = taxableIncome && totalTax != null  ? totalTax / taxableIncome : null;
  const taxToIncome       = totalIncome > 0 && totalTax != null   ? totalTax / totalIncome : null;
  const deductionEfficiency = totalIncome > 0 && agi != null && taxableIncome != null ? (agi - taxableIncome) / totalIncome : null;
  const afterTaxMargin    = totalIncome > 0 && afterTaxIncome != null ? afterTaxIncome / totalIncome : null;

  const cg = income.capitalGains ?? 0;
  const hasCapitalLoss = cg < 0;
  const isLossDriven = cg < 0 && totalIncome > 0 && Math.abs(cg) > totalIncome * 0.10;

  // === FALSE SIGNAL DETECTION ===
  const c = compare || {};
  const lowIncomeProfile = c.lowIncomeProfile === true; // set by the caller from isLowIncomeProfile() over all years
  const priorIncome = c.priorIncome ?? null;
  // A zero/negative prior year has no meaningful % change (and flips the sign), so the YoY-based
  // signals (INCOME_COLLAPSE, FALSE_EFFICIENCY, DEDUCTION_ILLUSION, TRUE_OPTIMIZATION) stay quiet.
  const incomeYoY = priorIncome > 0 ? (totalIncome - priorIncome) / priorIncome : null;
  const etrYoY = c.priorETR != null && effectiveTaxRate != null ? effectiveTaxRate - c.priorETR : null;
  const deductionYoY = c.priorDE != null && deductionEfficiency != null ? deductionEfficiency - c.priorDE : null;

  const falseSignals = [];
  if (etrYoY != null && etrYoY < -0.02 && incomeYoY != null && incomeYoY < -0.10) {
    falseSignals.push({ flag: "FALSE_EFFICIENCY", severity: "HIGH", override: "Tax efficiency appears improved, but is primarily driven by reduced income, not structural optimization." });
  }
  if (cg < 0 && totalIncome > 0 && Math.abs(cg) > totalIncome * 0.10 && etrYoY != null && etrYoY < 0) {
    falseSignals.push({ flag: "LOSS_DISTORTION", severity: "HIGH", override: "Lower tax burden is partially driven by realized losses, which may not reflect sustainable tax efficiency." });
  }
  if (incomeYoY != null && incomeYoY < -0.30) {
    falseSignals.push({ flag: "INCOME_COLLAPSE", severity: "CRITICAL", override: "Income has declined significantly. Tax metrics may appear improved but reflect contraction, not optimization." });
  }
  if (deductionYoY != null && deductionYoY > 0.03 && incomeYoY != null && incomeYoY < -0.10) {
    falseSignals.push({ flag: "DEDUCTION_ILLUSION", severity: "MEDIUM", override: "Higher deduction ratios are influenced by lower income, not necessarily increased tax planning activity." });
  }
  // Low-income profile: a falling rate there comes from credits or the 10% bracket, never from planning.
  if (!lowIncomeProfile && incomeYoY != null && incomeYoY > 0.05 && etrYoY != null && etrYoY < -0.01 && deductionYoY != null && deductionYoY > 0.01) {
    falseSignals.push({ flag: "TRUE_OPTIMIZATION", severity: "POSITIVE", override: "Tax efficiency improved alongside income growth — indicates effective tax structuring." });
  }
  // RULE 6 — Capital Gain Spike (one-time event)
  const priorCapGains = c.priorCapGains ?? null;
  if (cg > 0 && totalIncome > 0 && cg > totalIncome * 0.35 && (priorCapGains === null || cg > priorCapGains * 3)) {
    falseSignals.push({ flag: "ONE_TIME_EVENT", severity: "MEDIUM", override: "Income growth this year includes a significant capital gain that may be non-recurring. Core earnings growth may differ from total income growth." });
  }
  const priorityOrder = ["CRITICAL", "HIGH", "MEDIUM", "POSITIVE"];
  falseSignals.sort((a, b) => priorityOrder.indexOf(a.severity) - priorityOrder.indexOf(b.severity));
  const primarySignal = falseSignals[0] ?? null;

  // === FINANCIAL HEALTH SCORE ===
  let healthScore = 50;
  if (falseSignals.some(s => s.flag === "TRUE_OPTIMIZATION")) healthScore += 20;
  if (effectiveTaxRate != null && effectiveTaxRate < 0.15) healthScore += 10;
  if (deductionEfficiency != null && deductionEfficiency > 0.20) healthScore += 10;
  if (afterTaxMargin != null && afterTaxMargin > 0.80) healthScore += 10;
  if (falseSignals.some(s => s.flag === "INCOME_COLLAPSE")) healthScore -= 30;
  if (falseSignals.some(s => s.flag === "FALSE_EFFICIENCY")) healthScore -= 25;
  if (falseSignals.some(s => s.flag === "LOSS_DISTORTION")) healthScore -= 20;
  if (falseSignals.some(s => s.flag === "DEDUCTION_ILLUSION")) healthScore -= 10;
  if (falseSignals.some(s => s.flag === "ONE_TIME_EVENT")) healthScore -= 5;
  healthScore = Math.max(0, Math.min(100, healthScore));
  const healthLabel = healthScore >= 80 ? "Strong" : healthScore >= 60 ? "Stable" : healthScore >= 40 ? "Moderate" : healthScore >= 20 ? "At Risk" : "Critical";
  const healthColor = healthScore >= 80 ? "positive" : healthScore >= 60 ? "neutral" : healthScore >= 40 ? "caution" : "danger";

  const insights = generateInsights({ agiRatio, effectiveTaxRate, deductionEfficiency, afterTaxMargin, hasCapitalLoss, isLossDriven, primarySignal, incomeYoY, totalIncome, lowIncomeProfile, taxableIncome, totalTax, taxToIncome }, compare);

  return {
    incomeBreakdown: {
      wagesPct,
      capitalGainsPct,
      interestPct,
      dividendsPct,
      otherPct,
    },
    taxRate:            taxToIncome,
    afterTaxIncome,
    agiRatio,
    taxableRatio,
    effectiveTaxRate,
    taxToIncome,
    deductionEfficiency,
    afterTaxMargin,
    isLossDriven,
    lowIncomeProfile,
    falseSignals,
    primarySignal,
    healthScore,
    healthLabel,
    healthColor,
    insights,
  };
}

function generateInsights({ agiRatio, effectiveTaxRate, deductionEfficiency, afterTaxMargin, hasCapitalLoss, isLossDriven, primarySignal, incomeYoY, totalIncome, lowIncomeProfile, taxableIncome, totalTax, taxToIncome }, compare) {
  const signals = { agi: null, tax: null, deduction: null, margin: null };

  // Low-income profile (see isLowIncomeProfile): one neutral tax tag, no judgement tags, plain summary.
  if (lowIncomeProfile) {
    if (effectiveTaxRate != null) {
      signals.tax = totalTax === 0
        ? { label: "$0 total tax", level: "mid" }
        : { label: "Tax: 10% or less", level: "mid" };
    }
    const items = [];
    if (primarySignal && (primarySignal.severity === "CRITICAL" || primarySignal.severity === "HIGH")) {
      items.push({ text: primarySignal.override, metric: "etr" });
    }
    if (effectiveTaxRate != null) {
      if (totalTax === 0) {
        items.push({ text: `Total tax: $0 on $${Math.round(taxableIncome).toLocaleString()} of taxable income — nonrefundable credits (such as the Child Tax Credit) or 0% rates can offset the tax entirely`, metric: "etr" });
      } else {
        const ttiText = taxToIncome != null ? `; total tax is ${(taxToIncome * 100).toFixed(1)}% of total income` : "";
        items.push({ text: `Effective tax rate: ${(effectiveTaxRate * 100).toFixed(1)}% of taxable income${ttiText}`, metric: "etr" });
      }
    }
    if (deductionEfficiency != null) {
      const dePct = (deductionEfficiency * 100).toFixed(1);
      items.push({ text: `Below-AGI deduction ratio: ${dePct}% — the standard/itemized deduction covers ${dePct}% of total income`, metric: "deduction" });
    }
    return { signals, summary: items.length ? items : null };
  }

  if (agiRatio != null) {
    if (agiRatio > 0.9)       signals.agi = { label: "Few income adjustments",   level: "low"  };
    else if (agiRatio > 0.7)  signals.agi = { label: "Some income adjustments",  level: "mid"  };
    else                      signals.agi = { label: "Well-structured income",    level: "high" };
  }

  if (effectiveTaxRate != null) {
    if (effectiveTaxRate > 0.25)      signals.tax = { label: "High tax burden", level: "low"  };
    else if (effectiveTaxRate > 0.15) signals.tax = { label: "Tax: moderate",   level: "mid"  };
    else                              signals.tax = { label: "Tax-efficient",    level: "high" };
  }

  if (deductionEfficiency != null) {
    if (deductionEfficiency > 0.2)      signals.deduction = { label: "Strong deductions",  level: "high" };
    else if (deductionEfficiency > 0.1) signals.deduction = { label: "Average deductions", level: "mid"  };
    else                                signals.deduction = { label: "Low deductions",      level: "low"  };
  }

  if (afterTaxMargin != null) {
    if (afterTaxMargin > 0.8)       signals.margin = { label: "Strong take-home",   level: "high" };
    else if (afterTaxMargin > 0.6)  signals.margin = { label: "Moderate take-home", level: "mid"  };
    else                            signals.margin = { label: "High tax drag",       level: "low"  };
  }

  // Override positive signal tags when false signal is CRITICAL or HIGH
  if (primarySignal && (primarySignal.severity === "CRITICAL" || primarySignal.severity === "HIGH")) {
    if (signals.tax?.level === "high")      signals.tax       = { label: "\u26A0 Loss-driven",   level: "low" };
    if (signals.deduction?.level === "high") signals.deduction = { label: "\u26A0 Income-driven", level: "low" };
    if (signals.margin?.level === "high")   signals.margin    = { label: "\u26A0 Contraction",   level: "low" };
  }

  // Contraction-driven deduction rise: override deduction tag when income shrank
  // (runs after CRITICAL/HIGH override so Income-driven / Loss-driven tags take priority)
  if (incomeYoY != null && incomeYoY < -0.05 && signals.deduction && signals.deduction.level !== "low") {
    signals.deduction = { label: "\u26A0 Contraction-driven", level: "low" };
  }

  const summary = buildSummary({ ...signals, effectiveTaxRate, deductionEfficiency, afterTaxMargin, hasCapitalLoss, isLossDriven, primarySignal, incomeYoY, totalIncome }, compare);

  return { signals, summary };
}

// compare: optional { priorETR, avgETR, priorDE, avgDE, priorATM } for cross-year context
function buildSummary({ agi, tax, deduction, margin, effectiveTaxRate, deductionEfficiency, afterTaxMargin, hasCapitalLoss, isLossDriven, primarySignal, incomeYoY, totalIncome }, compare) {
  const items = [];
  const c = compare || {};
  const isContracting = incomeYoY != null && incomeYoY < -0.05;
  const isHighIncome  = totalIncome != null && totalIncome > HIGH_INCOME_THRESHOLD;

  // False signal override — must appear first when severity is CRITICAL or HIGH
  if (primarySignal && (primarySignal.severity === "CRITICAL" || primarySignal.severity === "HIGH")) {
    items.push({ text: primarySignal.override, metric: "etr" });
  } else if (isLossDriven && effectiveTaxRate != null && afterTaxMargin != null) {
    items.push({ text: `Tax reduction was primarily driven by capital losses — not by structural optimization. Effective tax rate: ${(effectiveTaxRate * 100).toFixed(1)}%, retaining ${(afterTaxMargin * 100).toFixed(1)}% of total income after tax.`, metric: "etr" });
  }

  // Line 1: effective tax rate — must include comparison
  if (effectiveTaxRate != null) {
    const etrPct = (effectiveTaxRate * 100).toFixed(1);
    let compText = "";
    if (c.priorETR != null) {
      const delta = effectiveTaxRate - c.priorETR;
      const priorPct = (c.priorETR * 100).toFixed(1);
      const absDelta = Math.abs(delta);
      const capLossCaveat = delta < -0.005 && hasCapitalLoss ? " (partly driven by capital losses reducing taxable income, not solely structural optimization)" : "";
      compText = absDelta > 0.01
        ? `, ${delta > 0 ? "up" : "down"} ${(absDelta * 100).toFixed(1)} percentage points from ${priorPct}% prior year — ${delta > 0 ? "rising tax burden" : "improving efficiency"}${capLossCaveat}`
        : absDelta > 0.002
        ? `, slightly ${delta > 0 ? "increased" : "decreased"} from ${priorPct}% prior year`
        : `, essentially unchanged from ${priorPct}% prior year — stable tax burden`;
    } else if (c.avgETR != null) {
      const delta = effectiveTaxRate - c.avgETR;
      const avgPct = (c.avgETR * 100).toFixed(1);
      compText = Math.abs(delta) > 0.005
        ? `, ${delta > 0 ? "above" : "below"} the multi-year average of ${avgPct}% by ${Math.abs(delta * 100).toFixed(1)} percentage points`
        : `, in line with the multi-year average of ${avgPct}%`;
    }
    const atmText = afterTaxMargin != null
      ? `, retaining ${(afterTaxMargin * 100).toFixed(1)}% of total income after tax`
      : "";
    // Only emit if we have a comparison OR an afterTaxMargin comparison
    if (compText || afterTaxMargin != null) {
      items.push({ text: `Effective tax rate: ${etrPct}%${compText}${atmText}`, metric: "etr" });
    }
  }

  // Line 2: below-AGI deduction ratio — must include comparison
  if (deductionEfficiency != null) {
    const dePct = (deductionEfficiency * 100).toFixed(1);
    let compText = "";
    if (c.priorDE != null) {
      const delta = deductionEfficiency - c.priorDE;
      const priorPct = (c.priorDE * 100).toFixed(1);
      compText = Math.abs(delta) > 0.01
        ? ` (${delta > 0 ? "up" : "down"} ${(Math.abs(delta) * 100).toFixed(1)}pp from ${priorPct}% prior year)`
        : Math.abs(delta) > 0.002
        ? ` (slightly ${delta > 0 ? "up" : "down"} from ${priorPct}% prior year)`
        : ` (essentially unchanged from ${priorPct}% prior year)`;
    } else if (c.avgDE != null) {
      const avgPct = (c.avgDE * 100).toFixed(1);
      compText = ` (vs ${avgPct}% multi-year average)`;
    }
    if (deduction?.level === "low") {
      const lowAction = isHighIncome
        ? `the Standard Deduction is a fixed IRS amount — at this income level it naturally covers only ${dePct}% of gross. This ratio only rises with itemized deductions; 401k, HSA, IRA, and Mega Backdoor Roth reduce your overall tax bill but don't move this specific number`
        : `only ${dePct}% of total income offset by the standard/itemized deduction, leaving ${(100 - Number(dePct)).toFixed(1)}% fully taxable`;
      items.push({ text: `Below-AGI deduction ratio: ${dePct}%${compText} — ${lowAction}`, metric: "deduction" });
    } else if (deduction?.level === "high") {
      const highAction = isContracting
        ? `${dePct}% reflects income contraction outpacing a flat standard deduction, not active sheltering`
        : `${dePct}% of total income sheltered by the standard/itemized deduction`;
      items.push({ text: `Below-AGI deduction ratio: ${dePct}%${compText} — ${highAction}`, metric: "deduction" });
    } else {
      const midAction = isContracting
        ? "moderate — reflects the standard/itemized deduction; income contraction makes liquidity the higher priority right now"
        : "moderate — reflects the standard/itemized deduction relative to total income; this ratio doesn't move with 401k, IRA, or HSA contributions";
      items.push({ text: `Below-AGI deduction ratio: ${dePct}%${compText} — ${midAction}`, metric: "deduction" });
    }
  }

  // Line 3: action — tied to specific metrics with comparison context
  if (deduction?.level === "low" && deductionEfficiency != null && afterTaxMargin != null) {
    const dePct = (deductionEfficiency * 100).toFixed(1);
    const atmPct = (afterTaxMargin * 100).toFixed(1);
    let deAction;
    if (isContracting) {
      deAction = "this ratio rose mechanically due to income contraction, not optimization — prioritize liquidity; it doesn't move with pre-tax contributions either way";
    } else if (isHighIncome && deductionEfficiency < 0.06) {
      deAction = "this ratio only rises with itemized deductions and won't move from pre-tax contributions. Separately, at this income level: max 401k ($23,500 in 2025), HSA if eligible ($4,300 single), and Backdoor Roth IRA reduce your overall tax bill even though they don't appear here.";
    } else if (isHighIncome && deductionEfficiency <= 0.10) {
      deAction = "this ratio only rises with itemized deductions. Separately, pre-tax contributions (401k, HSA, Backdoor Roth) reduce taxable income dollar-for-dollar without changing this specific number.";
    } else if (deductionEfficiency < 0.06) {
      deAction = "this ratio only rises with itemized deductions. Separately, 401k / IRA contributions are a high-leverage way to reduce taxable income, even though they won't move this ratio.";
    } else if (deductionEfficiency <= 0.10) {
      deAction = "this ratio only rises with itemized deductions. Separately, pre-tax contributions reduce taxable income dollar-for-dollar without changing this number.";
    } else if (incomeYoY != null && incomeYoY <= 0.05) {
      deAction = "reflects the standard/itemized deduction; maintain current pre-tax contribution pace for overall tax efficiency (won't change this specific ratio)";
    } else {
      deAction = "reflects the standard/itemized deduction; continue scaling pre-tax contributions for overall tax efficiency as income grows (won't change this specific ratio)";
    }
    items.push({ text: `At ${dePct}% below-AGI deduction ratio vs ${atmPct}% after-tax retention — ${deAction}`, metric: "deduction" });
  } else if (effectiveTaxRate != null && afterTaxMargin != null) {
    const etrPct = (effectiveTaxRate * 100).toFixed(1);
    const atmPct = (afterTaxMargin * 100).toFixed(1);
    const marginAction = margin?.level === "high"
      ? (isContracting
        ? "high retention this year reflects reduced income rather than optimization — preserve liquidity until income recovers"
        : "protect this margin by routing growth through tax-advantaged accounts")
      : "withholding review + deduction audit to improve retention ratio";
    items.push({ text: `${etrPct}% effective rate vs ${atmPct}% retention — ${marginAction}`, metric: "deduction" });
  }

  return items.length ? items : null;
}
