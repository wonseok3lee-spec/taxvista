// Chart colors per theme. SVG presentation attributes cannot read CSS variables, so charts take
// colors from here. Print always uses the light palette. Colors are never the only cue: every chart
// also has direct labels, a legend with line styles, and a "View data" table.

export const PALETTES = {
  light: {
    grid: "#DCE5DF",
    axis: "#53645B",
    text: "#17251D",
    totalIncome: "#246B45",
    afterTax: "#1D5EC0",
    taxToIncome: "#1F4E8C",
    taxToTaxable: "#A0560F",
    sources: {
      wagesTotal: "#246B45",
      taxableScholarships: "#7056A5",
      interest: "#8A5A12",
      dividends: "#285DA8",
      iraTaxable: "#7E456B",
      pensionTaxable: "#3A7174",
      socialSecurityTaxable: "#5B6653",
      capitalGains: "#965137",
      otherIncome: "#65758C",
    },
  },
  dark: {
    grid: "#3A5143",
    axis: "#B1C3B7",
    text: "#EDF4EF",
    totalIncome: "#8BD4A8",
    afterTax: "#9ABEFF",
    taxToIncome: "#9ABEFF",
    taxToTaxable: "#FFC27A",
    sources: {
      wagesTotal: "#8BD4A8",
      taxableScholarships: "#C2AEF0",
      interest: "#E7B66A",
      dividends: "#8FB5F0",
      iraTaxable: "#E0A3CC",
      pensionTaxable: "#7FCACC",
      socialSecurityTaxable: "#BCC7AE",
      capitalGains: "#EDA084",
      otherIncome: "#B3C0D4",
    },
  },
};

export function paletteFor(theme) {
  return PALETTES[theme === "dark" ? "dark" : "light"];
}
