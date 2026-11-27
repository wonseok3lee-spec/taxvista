// Fixed wording shown on screen and in the printed report. Each statement is defined once here.
// The product describes entered return figures. It does not prepare a return, determine residency,
// calculate a liability, give advice, or explain why a figure changed.

export const REPORT_COPY = {
  // Landing
  headline: "See the story in your tax returns.",
  supporting: "Compare income and tax figures across years. Enter numbers from Form 1040 or 1040-NR. No account or document upload.",
  fourFigures: "Start with four figures per year.",
  freeLine: "Free. No account. Numbers only.",

  // Entry
  formChoiceNote: "Use the form you filed. This tool does not determine your tax residency.",
  copyFigures: "Copy the figure from your return; leave optional fields blank if unavailable.",

  // Comparisons
  noEarlier: "No earlier selected year to compare.",
  selectAnother: "Select another year to compare changes.",
  smallBase: "Percentage growth is sensitive to a small starting amount.",
  roundingNote: "Rates are rounded; changes use unrounded values.",
  sharesCaption: "Shares use positive income sources entered.",
  sharesCaptionLosses: "Shares use positive income sources entered. Losses are shown separately below.",
  sharesRounded: "Percentages are rounded and may not total 100%.",

  // Exact report context (handoff document 03)
  nrNote: "Form 1040-NR line 9 reports effectively connected income. Line 24 can also include tax on other income, including Schedule NEC amounts. These ratios compare the entered return lines; they are not tax rates on all of your income.",
  mixedFormNote: "The selected years include both Form 1040-NR and Form 1040. The income covered by those forms can differ, so changes in reported totals may reflect a change in reporting scope as well as a change in income.",
  paymentsNote: "Withholding, estimated payments and refundable credits are separate from total tax. This report does not calculate your refund or balance due.",
  scopeNote: "This report summarizes the figures you entered. It does not establish net worth, cash flow, overall financial health, or the reason a figure changed.",
  validationStatement: "Automated checks test arithmetic, input handling and report consistency. Fictional sample figures have documented assumptions and tax-year sources. These checks do not verify that an entered tax return is correct.",
  sampleStatement: "Sample cases are fictional and use specified assumptions. Open Sample assumptions to see how their figures were constructed. Actual tax results depend on the full facts of a return.",
  investmentsCaveat: "Changes in the market value of assets generally are not reflected until a taxable event occurs. Investment income and some special tax rules can apply without a sale.",

  // Income after total tax
  afterTaxShort: "Income after total tax is total income minus total tax (line 9 minus line 24). It is not take-home pay.",

  // Print dialog
  printTitle: "Print or save your report",
  printCleanPdf: "For a clean PDF, choose Save as PDF in your browser's print dialog and turn off Headers and footers.",
  printHelp: "Your browser's print dialog lets you choose a printer or Save as PDF. For a cleaner copy, turn off browser headers and footers if available.",
};

// Disclosures retained from the previous version because they still describe the app accurately.
export const DISCLOSURES = {
  tool: "TaxToBook is an educational and analytical tool. It does not prepare a tax return or verify tax liability.",
  accuracy: "Results depend on the accuracy of the figures you enter.",
  line24: "Line 24 can include taxes other than income tax, such as self-employment tax.",
  privacy1: "Tax calculations run in your browser. The app does not send the tax figures you enter to a server.",
  privacy2: "The site uses Vercel's page-view analytics and loads fonts from Google Fonts.",
  noStorage: "The figures you enter are kept only in this browser tab's memory. Reloading the page clears them.",
  copy: "Saving or printing a report creates a copy that you control.",
  footer: "Tax calculations run in your browser.",
};

// About this report.
export const ABOUT = {
  shows: [
    "These figures restate lines you copied from Form 1040 or 1040-NR: total income (line 9), adjusted gross income, taxable income (line 15) and total tax (line 24), with ratios and changes calculated from them.",
    "Total tax is the liability shown on line 24. It can include taxes other than income tax, such as self-employment tax.",
  ],
  leavesOut: [
    "A return does not measure economic income. Some income is excluded or deferred, and line 9 can differ from what was earned or received.",
    "It does not show wealth or cash flow: savings, debts, the value of a home or business, and spending are not on the return.",
    REPORT_COPY.paymentsNote,
    "The figures show what changed, not why. A change can come from income, deductions, credits, the tax rules for the year or the form that was filed.",
  ],
  audience: "TaxToBook may be useful to individual taxpayers, VITA volunteers, financial literacy educators and accounting students who want to read their Form 1040 figures across several years.",
  author: "Created by Won (Wonseok) Lee, CPA (Virginia) and IRS Enrolled Agent, as an independent project. It is not affiliated with or endorsed by the IRS, any employer or any university.",
};
