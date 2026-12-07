// Money axis for the income chart (pure; shared by screen and print).
//
// The scale always spans a readable range and every tick label is distinct. One selected year, or
// lines that hardly move, would otherwise give a near-zero range whose rounded "$30K" labels repeat.
// Data values are never changed: the range only widens around them.

import { axisMoney } from "./format.js";

const NICE = [1, 2, 5, 10];

function niceStep(raw) {
  const pow = 10 ** Math.floor(Math.log10(raw));
  return NICE.find((m) => m * pow >= raw - 1e-9) * pow;
}

/**
 * values    the plotted amounts (null / non-finite are ignored)
 * Returns { domain: [min, max], ticks: number[], format(v) } or null when nothing is plotted.
 * The range covers every value, is at least max(10% of the largest magnitude, $1,000) wide, and
 * does not go below $0 when no value is negative.
 */
export function moneyAxis(values, { tickCount = 5 } = {}) {
  const vs = values.filter((v) => typeof v === "number" && Number.isFinite(v));
  if (vs.length === 0) return null;
  const min = Math.min(...vs), max = Math.max(...vs);
  let lo = min, hi = max;
  const minSpan = Math.max(Math.max(Math.abs(min), Math.abs(max)) * 0.1, 1000);
  if (hi - lo < minSpan) {
    const mid = (lo + hi) / 2;
    lo = mid - minSpan / 2;
    hi = mid + minSpan / 2;
    if (min >= 0 && lo < 0) { hi -= lo; lo = 0; }
  }
  const step = niceStep((hi - lo) / (tickCount - 1));
  const start = Math.floor(lo / step) * step;
  const end = Math.ceil(hi / step) * step;
  const ticks = [];
  for (let k = 0; start + k * step <= end + step / 2; k++) ticks.push(start + k * step);
  // Decimals per unit ($K, $M) so that every tick label states its value exactly; distinct ticks
  // therefore always get distinct labels.
  const digits = { k: 0, m: 0 };
  for (const t of ticks) {
    const a = Math.abs(t);
    if (a >= 1_000_000) digits.m = Math.max(digits.m, a < 10_000_000 ? 1 : 0, decimalsOf(a / 1_000_000));
    else if (a >= 1000) digits.k = Math.max(digits.k, decimalsOf(a / 1000));
  }
  return { domain: [start, end], ticks, format: (v) => axisMoney(v, digits) };
}

function decimalsOf(x) {
  for (let d = 0; d < 6; d++) if (Math.abs(Math.round(x * 10 ** d) - x * 10 ** d) < 1e-6) return d;
  return 6;
}
