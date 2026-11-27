// Text that accompanies every income-composition display (screen and print): each loss with its
// amount, the components that were not entered, and how the entered details relate to line 9.
// Nothing is adjusted or invented to make the figures agree.

import { shortLabel } from "../data/fields.js";
import { money } from "./format.js";

export function compositionNotes(record) {
  const c = record.metrics.composition;
  const out = [];
  if (!c.anyEntered) return out;
  for (const l of c.losses) out.push(`${shortLabel(l.key, record.formType, record.year)}: ${money(l.amount)} (a loss; not included in the shares)`);
  if (!c.complete) {
    const missing = c.parts.filter((p) => !p.entered).map((p) => shortLabel(p.key, record.formType, record.year).toLowerCase());
    out.push(`Not entered: ${missing.join(", ")}.`);
  }
  if (c.difference != null) {
    if (Math.abs(c.difference) <= 1) {
      if (c.lossTotal > 0) out.push(`Entered total income ${money(c.enteredTotal)} = positive sources ${money(c.positiveTotal)} − losses ${money(c.lossTotal)}.`);
    } else {
      out.push(`Entered total income ${money(c.enteredTotal)}; the income details entered add up to ${money(c.componentSum)}, a difference of ${money(c.difference)}.`);
    }
  }
  return out;
}
