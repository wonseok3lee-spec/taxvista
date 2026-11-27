// Layout for the final-value labels of line charts (pure; shared by screen and print).
//
// Labels sit in a gutter to the right of the plot area, so they never cross lines, markers or
// gridlines (those stay inside the plot). The gutter is sized from the formatted amounts.
// placeEndLabels() keeps every label as close as possible to its data point's height while
// guaranteeing `gap` pixels between label boxes; displaced labels get a short connector.
// Data-point positions and the axis scale are never changed.

export const END_LABEL = {
  fontSize: 13,
  fontWeight: 600,
  boxHeight: 18,     // text box height used for collision checks (13px text renders about 17px tall)
  gap: 6,            // minimum space between two label boxes
  pointGap: 10,      // space between the plot's right edge and the label text
  edgePadding: 8,    // space between the label text and the chart's right edge
  minPlotWidth: 320, // below this plot width the labels move to compact rows under the chart
};

let measureCtx;
/** Width of `text` in px for the label font; canvas measurement in a browser, an estimate elsewhere. */
export function textWidth(text, { fontSize = END_LABEL.fontSize, fontWeight = END_LABEL.fontWeight, fontFamily } = {}) {
  const family = fontFamily ?? '"DM Sans", system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
  try {
    // Canvas measurement where the page has a font-loading API (every current browser); estimate elsewhere.
    if (typeof document !== "undefined" && document.fonts) {
      measureCtx = measureCtx ?? document.createElement("canvas").getContext("2d");
      if (measureCtx) {
        measureCtx.font = `${fontWeight} ${fontSize}px ${family}`;
        const w = measureCtx.measureText(text).width;
        if (w > 0) return Math.ceil(w);
      }
    }
  } catch { /* fall through to the estimate */ }
  // Estimate (generous): digits and "$" ≈ 0.62em, separators ≈ 0.32em, other characters ≈ 0.6em.
  let em = 0;
  for (const ch of String(text)) em += /[0-9$−-]/.test(ch) ? 0.62 : /[,.]/.test(ch) ? 0.32 : 0.6;
  return Math.ceil(em * fontSize);
}

/** Right-hand gutter (px) that fits every label text plus spacing. */
export function gutterWidth(texts, opts = {}) {
  const widest = Math.max(0, ...texts.map((t) => textWidth(t, opts)));
  return END_LABEL.pointGap + widest + END_LABEL.edgePadding;
}

/**
 * Place labels vertically.
 *   items  [{ key, y }]  y = the data point's pixel height (label centre wanted there)
 *   top / bottom          bounds for label centres
 * Returns [{ key, y, labelY, displaced }] in the input order. Overlapping labels are grouped and
 * spread symmetrically around the mean of their wanted positions, then the group is kept in bounds.
 */
export function placeEndLabels(items, { top = -Infinity, bottom = Infinity, boxHeight = END_LABEL.boxHeight, gap = END_LABEL.gap } = {}) {
  const step = boxHeight + gap;
  const sorted = items.map((it, i) => ({ ...it, i })).sort((a, b) => a.y - b.y || a.i - b.i);
  const groups = [];
  for (const it of sorted) {
    groups.push({ members: [it], center: it.y });
    // Merge while the newest group overlaps the previous one.
    while (groups.length > 1) {
      const b = groups[groups.length - 1], a = groups[groups.length - 2];
      const aBottom = a.center + ((a.members.length - 1) * step) / 2;
      const bTop = b.center - ((b.members.length - 1) * step) / 2;
      if (bTop - aBottom >= step) break;
      const members = [...a.members, ...b.members];
      groups.splice(groups.length - 2, 2, { members, center: members.reduce((s, m) => s + m.y, 0) / members.length });
    }
  }
  const out = [];
  for (const g of groups) {
    const span = (g.members.length - 1) * step;
    let first = g.center - span / 2;
    if (first < top) first = top;
    if (first + span > bottom) first = Math.max(top, bottom - span);
    g.members.forEach((m, k) => out.push({ key: m.key, y: m.y, i: m.i, labelY: first + k * step }));
  }
  // A final pass keeps the minimum gap even after clamping groups against the bounds.
  out.sort((a, b) => a.labelY - b.labelY);
  for (let k = 1; k < out.length; k++) if (out[k].labelY - out[k - 1].labelY < step) out[k].labelY = out[k - 1].labelY + step;
  return out.sort((a, b) => a.i - b.i).map((r) => ({ key: r.key, y: r.y, labelY: r.labelY, displaced: Math.abs(r.labelY - r.y) > 1 }));
}
