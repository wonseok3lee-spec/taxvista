// Structured income-composition facts for display (screen and print), read from
// record.metrics.composition — never parsed back out of sentences.
//
// compositionSummary(record) → {
//   positiveTotal, lossTotal (positive magnitude), signedLoss (−lossTotal), losses: [{ key, label, amount }],
//   enteredTotal (line 9 as entered), componentSum, difference, reconciles, hasLoss, anyEntered,
//   compositionAvailable, complete, missingLabels,
//   statusNotes: notes that must stay visible next to the year (components not entered; details that do
//                not add up to line 9). Losses and the loss arithmetic are NOT repeated here — they are
//                shown in the loss summary table.
// }
// Nothing is adjusted or invented to make the figures agree; a difference is stated, never hidden.

import { shortLabel } from "../data/fields.js";
import { money } from "./format.js";

export function compositionSummary(record) {
  const c = record.metrics.composition;
  const label = (key) => shortLabel(key, record.formType, record.year);
  const missingLabels = c.parts.filter((p) => !p.entered).map((p) => label(p.key));
  const statusNotes = [];
  if (c.anyEntered && !c.complete) statusNotes.push(`Not entered: ${missingLabels.map((l) => l.toLowerCase()).join(", ")}.`);
  if (c.difference != null && Math.abs(c.difference) > 1) {
    statusNotes.push(`Entered total income ${money(c.enteredTotal)}; the income details entered add up to ${money(c.componentSum)}, a difference of ${money(c.difference)}.`);
  }
  return {
    year: record.year,
    positiveTotal: c.positiveTotal,
    lossTotal: c.lossTotal,
    signedLoss: c.lossTotal > 0 ? -c.lossTotal : 0,
    losses: c.losses.map((l) => ({ key: l.key, label: label(l.key), amount: l.amount })),
    enteredTotal: c.enteredTotal,
    componentSum: c.componentSum,
    difference: c.difference,
    reconciles: c.reconciles,
    hasLoss: c.lossTotal > 0,
    anyEntered: c.anyEntered,
    compositionAvailable: c.compositionAvailable,
    complete: c.complete,
    missingLabels,
    statusNotes,
  };
}

/** One-line print summary: "Positive sources $101,700 · losses −$15,000 (Additional income from Schedule 1 −$15,000) · total income (line 9) $86,700." */
export function compositionPrintLine(s) {
  if (!s.anyEntered) return null;
  const parts = [`Positive sources ${money(s.positiveTotal)}`];
  if (s.hasLoss) parts.push(`losses ${money(s.signedLoss)} (${s.losses.map((l) => `${l.label} ${money(l.amount)}`).join("; ")})`);
  parts.push(`total income (line 9) ${money(s.enteredTotal)}`);
  return parts.join(" · ") + ".";
}
