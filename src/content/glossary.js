// Glossary terms. Definitions are the exact replacement copy from the 2026-11-27 handoff.
//
// value(record) returns the figure for the selected year, or null. Only terms that the entered
// figures actually determine are personalized; educational-only terms have no value.
// line(year, formType) gives the return line for the year/form, from the verified line map.

import { lineFor } from "../data/returnLineMap.js";
import { money, pct, DASH } from "../utils/format.js";
import { unavailableReason } from "../utils/calculateMetrics.js";

const amount = (key) => (rec) => {
  const v = rec?.values?.[key];
  return typeof v === "number" ? money(v) : null;
};
const ratio = (metric) => (rec) => {
  if (!rec) return null;
  const v = rec.metrics?.[metric];
  if (typeof v === "number") return pct(v, 1);
  const why = unavailableReason(metric, rec);
  return why ? `${DASH} (${why.replace(/\.$/, "")})` : null;
};
const lineRef = (key) => (year, formType) => {
  const l = lineFor(year, formType, key);
  return l ? `Line ${l}` : null;
};

export const GLOSSARY_CATEGORIES = [
  { id: "core", title: "Main figures" },
  { id: "ratios", title: "Ratios" },
  { id: "income", title: "Income lines" },
  { id: "deductions", title: "Adjustments and deductions" },
  { id: "change", title: "Changes over time" },
  { id: "concepts", title: "Other tax terms" },
];

export const GLOSSARY_TERMS = [
  // ── Main figures (most used first) ──
  {
    id: "total-income", category: "core", term: "Total income",
    definition: "The total on line 9 of your return, before adjustments to income. It combines the income amounts included on that form; it is not gross pay, business revenue, or all economic income.",
    nrTerm: "Total effectively connected income",
    nrNote: "On Form 1040-NR, line 9 is total effectively connected income. Income that is not effectively connected and treaty-exempt income are not part of it.",
    line: lineRef("totalIncome"), value: amount("totalIncome"),
  },
  {
    id: "total-tax", category: "core", term: "Total tax",
    definition: "The amount on line 24: income tax after nonrefundable credits, plus other applicable taxes. It is different from tax payments, a refund, or the balance due.",
    nrNote: "It can include tax on income outside line 9.",
    line: lineRef("totalTax"), value: amount("totalTax"),
  },
  {
    id: "income-after-total-tax", category: "core", term: "Income after total tax",
    definition: "Total income minus total tax (line 9 minus line 24). This is a comparison of return figures, not take-home pay or a cash-flow measure.",
    formula: "Line 9 − line 24",
    value: (rec) => (typeof rec?.metrics?.incomeAfterTotalTax === "number" ? money(rec.metrics.incomeAfterTotalTax) : null),
  },
  {
    id: "tax-to-income", category: "core", term: "Total tax / total income",
    definition: "Line 24 divided by line 9. Shows the reported total tax relative to reported total income. Unavailable when total income is zero or negative.",
    formula: "Line 24 ÷ line 9", value: ratio("taxToIncome"),
  },
  {
    id: "agi", category: "core", term: "Adjusted gross income (AGI)",
    definition: "Total income minus adjustments to income. Eligible adjustments can include deductible IRA contributions, student loan interest, HSA deductions and the deductible portion of self-employment tax.",
    formula: "Total income − adjustments to income",
    line: lineRef("agi"), value: amount("agi"),
  },
  {
    id: "taxable-income", category: "core", term: "Taxable income",
    definition: "The amount on line 15 after deductions taken after AGI, subject to a minimum of zero. Different parts of taxable income may be taxed at different rates.",
    line: lineRef("taxableIncome"), value: amount("taxableIncome"),
  },

  // ── Ratios ──
  {
    id: "tax-to-taxable", category: "ratios", term: "Total tax / taxable income",
    definition: "Line 24 divided by line 15. Includes any other taxes contained in line 24. Unavailable when taxable income is zero.",
    aliases: ["effective tax rate"],
    formula: "Line 24 ÷ line 15", value: ratio("taxToTaxable"),
  },
  {
    id: "after-tax-ratio", category: "ratios", term: "Income after total tax / total income",
    definition: "The line-9 amount remaining after subtracting line 24, as a percentage of line 9. Unavailable when total income is zero or negative.",
    formula: "(Line 9 − line 24) ÷ line 9", value: ratio("incomeAfterTotalTaxRatio"),
  },
  {
    id: "agi-minus-taxable", category: "ratios", term: "AGI − taxable income",
    definition: "The numerical difference between AGI and taxable income. It reflects deductions after AGI only to the extent they reduce taxable income, and does not include adjustments before AGI. The zero floor for taxable income means this difference can be smaller than deductions claimed.",
    formula: "AGI − line 15; as a share: (AGI − line 15) ÷ line 9",
    value: (rec) => {
      const d = rec?.metrics?.agiMinusTaxable;
      if (typeof d !== "number") return null;
      const share = rec.metrics.agiMinusTaxableRatio;
      return typeof share === "number" ? `${money(d)} (${pct(share)} of total income)` : money(d);
    },
  },

  // ── Income lines ──
  {
    id: "wages-total", category: "income", term: "Wages and other earned income",
    definition: "The return's total wage and other earned-income line. On 2022–2025 forms this is line 1z, which can include amounts beyond W-2 box 1.",
    line: lineRef("wagesTotal"), value: amount("wagesTotal"),
  },
  {
    id: "w2-wages", category: "income", term: "W-2 wages",
    definition: "Compensation reported in box 1 of Form W-2. Some payroll deductions are already excluded from this amount.",
  },
  {
    id: "interest", category: "income", term: "Taxable interest",
    definition: "Interest included in taxable income, reported on line 2b. Tax-exempt interest on line 2a is separate.",
    line: lineRef("interest"), value: amount("interest"),
  },
  {
    id: "dividends", category: "income", term: "Ordinary dividends",
    definition: "Dividends reported on line 3b. Qualified dividends on line 3a are a subset and may receive different tax rates.",
    line: lineRef("dividends"), value: amount("dividends"),
  },
  {
    id: "ira", category: "income", term: "IRA distributions",
    definition: "The taxable portion reported on line 4b. The gross distribution on line 4a can be different.",
    line: lineRef("iraTaxable"), value: amount("iraTaxable"),
  },
  {
    id: "pensions", category: "income", term: "Pensions and annuities",
    definition: "The taxable portion reported on line 5b. The gross distribution on line 5a can be different.",
    line: lineRef("pensionTaxable"), value: amount("pensionTaxable"),
  },
  {
    id: "social-security", category: "income", term: "Taxable Social Security",
    definition: "The taxable portion of benefits reported on line 6b, which can be smaller than gross benefits on line 6a.",
    line: lineRef("socialSecurityTaxable"), value: amount("socialSecurityTaxable"),
  },
  {
    id: "capital-gains", category: "income", term: "Capital gain/loss",
    definition: "The gain or allowed loss reported on your return's capital gain/loss line. It can differ from the net loss on Schedule D because a deduction limit may apply.",
    line: lineRef("capitalGains"), value: amount("capitalGains"),
  },
  {
    id: "other-income", category: "income", term: "Other income",
    definition: "The net additional-income amount carried from Schedule 1 to line 8. It can include business, rental and other income or allowed losses.",
    line: lineRef("otherIncome"), value: amount("otherIncome"),
  },
  {
    id: "schedule-c", category: "income", term: "Schedule C",
    definition: "Reports profit or loss from a sole-proprietor business, including a single-member LLC treated as a disregarded entity. The net result flows through Schedule 1.",
  },

  // ── Adjustments and deductions ──
  {
    id: "adjustments", category: "deductions", term: "Adjustments to income",
    definition: "Deductions taken before AGI. Only eligible deductible amounts belong here; not every contribution to a retirement or health account is deductible.",
    line: lineRef("adjustments"), value: amount("adjustments"),
  },
  {
    id: "reported-deduction", category: "deductions", term: "Deduction reported on return",
    definition: "The standard-or-itemized deduction amount entered from the applicable line. Its amount alone does not tell this tool which deduction type was used.",
    line: lineRef("reportedDeduction"), value: amount("reportedDeduction"),
  },
  {
    id: "standard-deduction", category: "deductions", term: "Standard deduction",
    definition: "A deduction amount determined under the rules for the tax year, filing status and eligibility. Age, blindness and other circumstances can affect it.",
  },
  {
    id: "itemized-deductions", category: "deductions", term: "Itemized deductions",
    definition: "Eligible expenses claimed on Schedule A under the applicable limits. The choice between itemizing and a standard deduction depends on the return's rules and circumstances.",
  },
  {
    id: "pre-tax-contributions", category: "deductions", term: "Pre-tax contributions",
    definition: "Eligible contributions can reduce wages reported on the return or qualify for an adjustment, depending on the account and rules. The return does not separately reveal every contribution.",
  },

  // ── Changes over time ──
  {
    id: "cagr", category: "change", term: "Annualized change (CAGR)",
    definition: "The constant annual rate that links a positive first amount to a positive last amount over the elapsed calendar years. It summarizes endpoints and does not measure year-to-year stability.",
    formula: "(Last ÷ first)^(1 ÷ (last year − first year)) − 1",
  },
  {
    id: "cumulative-change", category: "change", term: "Cumulative change",
    definition: "The total percentage change from the first selected amount to the last, calculated only when the starting amount is positive.",
    formula: "(Last − first) ÷ first",
  },
  {
    id: "year-over-year", category: "change", term: "Year-over-year change",
    definition: "The change between adjacent calendar years. Comparisons across missing years name the actual interval instead.",
  },
  {
    id: "percentage-points", category: "change", term: "Percentage points",
    definition: "The difference between two percentages. A change from 10% to 12% is 2 percentage points, which is a 20% relative increase.",
  },

  // ── Other ──
  {
    id: "marginal-rate", category: "concepts", term: "Marginal tax rate",
    definition: "The tax rate applicable to an additional amount of a particular kind of income. Ordinary income, capital gains, credits and other rules can affect the result.",
  },
];

/** Terms matching a search string (term, aliases and definition), in display order. */
export function searchGlossary(query) {
  const q = String(query ?? "").trim().toLowerCase();
  if (!q) return GLOSSARY_TERMS;
  return GLOSSARY_TERMS.filter((t) =>
    [t.term, t.nrTerm, ...(t.aliases ?? []), t.definition].filter(Boolean).some((s) => s.toLowerCase().includes(q)));
}
