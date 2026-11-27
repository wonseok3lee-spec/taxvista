// tests/wording.js — wording rules shared by tests/focused.js, tests/fuzz.js and tests/review.js.
// See CLAUDE.md, Section 6 ("Wording rules").
//
// FORBIDDEN_WORDING applies to every visible string on every surface (screen and print):
//   advice, planning or optimization language; causal claims about why a figure changed;
//   take-home / kept / retained wording for line 9 minus line 24 ("not take-home pay" is the only
//   permitted use); "gross income" for line 9; a "true" or "real" tax rate; residency inferred from a
//   visa; scores, ratings, badges and band words.
// Account names (IRA, HSA) are allowed: they are return-line labels and glossary definitions.

export const FORBIDDEN_WORDING = new RegExp([
  String.raw`\bshould\b`, String.raw`\bconsider\b`, "recommend", "what to do", String.raw`\bmaximi[sz]e`, "optimi[sz]",
  "tax-efficien", "tax efficien", String.raw`\bsave on tax`, "reduce your tax", "lower your tax", "contribute more",
  "strategy", "priority action", "planning opportunit",
  String.raw`(?<!not )take-home`, String.raw`\bkept\b`, String.raw`\bretain(ed)?\b`, "after all taxes", "after federal income tax",
  String.raw`(?<!adjusted )gross income`, "true tax rate", "real tax rate",
  "driven by", "due to", "because of", "as a result of", "thanks to", "caused by",
  "career acceleration", "bracket creep", "pushed (you )?into",
  String.raw`\bF-1\b`, String.raw`\bOPT\b`, String.raw`\bH-1B\b`, "visa",
  "health score", "financial health score", "rating:", String.raw`\bscore\b`, "income phase",
  String.raw`\b(strong|weak|healthy|unhealthy|favorable|unfavorable|elevated|excellent|poor)\b`,
].join("|"), "i");

// Labels and features removed by the 2026-11-27 changes; none may reappear on screen or in print.
export const REMOVED_TERMS = /Effective Tax Rate|Horizontal Analysis|Vertical Analysis|\bCaveats\b|Download Full Report|Below-AGI|Deduction Efficiency|Income Growth Rate|Itemized Deductions:|prior year|\bYoY\b|Year-over-year:|Rapidly rising|Slowly rising|Steady income|Declining income|Analysis Insight Engine/;

// Allowed only inside the definition of a glossary term or a disclosure about payments.
export const BAD_TEXT = /NaN|Infinity|undefined|\[object Object\]/;

/** Lines of `text` that break a wording rule, with the rule that matched. */
export function wordingProblems(text) {
  const out = [];
  for (const line of String(text).split("\n")) {
    const f = FORBIDDEN_WORDING.exec(line);
    if (f && !/^Itemized deductions$/.test(line)) out.push(`forbidden "${f[0]}": ${line.slice(0, 160)}`);
    const r = REMOVED_TERMS.exec(line);
    if (r) out.push(`removed term "${r[0]}": ${line.slice(0, 160)}`);
    const b = BAD_TEXT.exec(line);
    if (b) out.push(`bad token "${b[0]}": ${line.slice(0, 160)}`);
  }
  return out;
}
