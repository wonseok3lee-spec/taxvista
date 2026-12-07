// Shared number formatting. Screen, glossary, charts and print all use these helpers, so a figure
// is written the same way everywhere.
//
// Policy (docs/implementation-review-2026-11-27.md, "Number and narrative policy"):
//   • Money: full dollars with comma grouping. Cents are shown only when the entered amount has them.
//     Negative amounts use the minus sign "−". Chart axes may abbreviate ($65K); nothing else does.
//   • KPI ratios and percentage changes of amounts: one decimal. Rates inside comparison sentences
//     and every percentage-point change: two decimals. Calculation details: four decimals.
//   • All changes are computed from unrounded values; formatting happens last.
//   • A value that rounds to zero never shows a minus sign ("−0.0%" → "0.0%").
//   • Undefined values are null and are shown as "—" with a nearby reason; never NaN/Infinity/0%.

export const MINUS = "−";
export const DASH = "—";

const isNum = (v) => typeof v === "number" && Number.isFinite(v);

function grouped(abs, decimals) {
  return abs.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}

function noNegativeZero(text) {
  // "−0", "−0.0", "−0.00" → unsigned
  return /^[−-][$]?0(\.0+)?(%| |$)/.test(text) ? text.slice(1) : text;
}

/** "$70,480", "−$15,000", "$1,234.50" (cents only when present). */
export function money(v) {
  if (!isNum(v)) return DASH;
  const hasCents = Math.abs(Math.round(v * 100) % 100) !== 0;
  const text = (v < 0 ? MINUS : "") + "$" + grouped(Math.abs(v), hasCents ? 2 : 0);
  return noNegativeZero(text);
}

/** An optional entered amount: "Not entered" when blank, otherwise money(v). */
export function enteredMoney(v) {
  return isNum(v) ? money(v) : "Not entered";
}

/** Whole dollars for headline values: "$70,480". */
export function moneyWhole(v) {
  if (!isNum(v)) return DASH;
  const r = Math.round(v);
  return noNegativeZero((r < 0 ? MINUS : "") + "$" + grouped(Math.abs(r), 0));
}

/** Signed dollar change: "+$5,060", "−$719", "$0". */
export function signedMoney(v) {
  if (!isNum(v)) return DASH;
  const r = Math.round(v * 100) / 100;
  if (r === 0) return "$0";
  return (r > 0 ? "+" : MINUS) + money(Math.abs(r)).replace(MINUS, "");
}

/** Ratio (fraction) as a percentage with `digits` decimals: 0.09866 → "9.9%". */
export function pct(ratio, digits = 1) {
  if (!isNum(ratio)) return DASH;
  const n = Number((ratio * 100).toFixed(digits));
  const text = Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });
  return noNegativeZero((n < 0 ? MINUS : "") + text + "%");
}

/** Signed percentage change of an amount: 0.0773 → "+7.7%". */
export function signedPct(ratio, digits = 1) {
  if (!isNum(ratio)) return DASH;
  const text = pct(Math.abs(ratio), digits);
  if (Number((ratio * 100).toFixed(digits)) === 0) return text;
  return (ratio > 0 ? "+" : MINUS) + text;
}

/** Percentage-point change, two decimals: 0.3359 → "+0.34 percentage points". */
export function percentagePoints(pointsDelta, { short = false } = {}) {
  if (!isNum(pointsDelta)) return DASH;
  const unit = short ? (Math.abs(pointsDelta) === 1 ? " point" : " points") : " percentage points";
  if (pointsDelta === 0) return "0.00" + unit;
  const text = Math.abs(pointsDelta).toFixed(2);
  if (Number(text) === 0) return `less than 0.01${unit} ${pointsDelta > 0 ? "higher" : "lower"}`;
  return (pointsDelta > 0 ? "+" : MINUS) + text + unit;
}

/**
 * Share of a positive-source total. Never prints "100.0%" for a share below 1 and never "0.0%" for
 * a positive share: 0.9996 → "≈100.0%" (compact: "<100%"), 0.0004 → "<0.1%".
 */
export function sharePct(share, { compact = false } = {}) {
  if (!isNum(share)) return DASH;
  if (share === 1) return "100%";
  if (share === 0) return "0%";
  const text = (share * 100).toFixed(1);
  if (Number(text) >= 100) return compact ? "<100%" : "≈100.0%";
  if (Number(text) === 0) return "<0.1%";
  return text + "%";
}

/** Exact share for data tables: two decimals, or four when two would round to 0 or 100. */
export function sharePctExact(share) {
  if (!isNum(share)) return DASH;
  let text = (share * 100).toFixed(2);
  if ((Number(text) >= 100 && share < 1) || (Number(text) === 0 && share > 0)) text = (share * 100).toFixed(4);
  return text + "%";
}

/** Four-decimal ratio for calculation details: 0.098666288 → "9.8666%". */
export function pct4(ratio) {
  return pct(ratio, 4);
}

/** Chart axis label: "$65K", "$1.2M", "−$20K". `digits` ({ k, m }) sets the decimals per unit when a scale needs them. */
export function axisMoney(v, digits = {}) {
  if (!isNum(v)) return "";
  const a = Math.abs(v);
  const sign = v < 0 ? MINUS : "";
  if (a >= 1_000_000) return `${sign}$${(a / 1_000_000).toFixed(digits.m ?? (a >= 10_000_000 ? 0 : 1))}M`;
  if (a >= 1000) return `${sign}$${digits.k ? (a / 1000).toFixed(digits.k) : Math.round(a / 1000)}K`;
  return `${sign}$${Math.round(a)}`;
}

/**
 * Bar label for a percentage value (already ×100). A true zero prints "0%", a positive value that
 * would round to 0.0 prints "<0.1%", so zero and near-zero are never confused. null → null (no bar).
 */
export function barPctLabel(v) {
  if (!isNum(v)) return null;
  if (v === 0) return "0%";
  const text = v.toFixed(1);
  if (Number(text) === 0) return v > 0 ? "<0.1%" : `${MINUS}<0.1%`;
  return `${Number(text) < 0 ? MINUS + text.slice(1) : text}%`;
}

/** "2021–2025", "2025", or "2021, 2023 and 2025" for a non-consecutive list. */
export function yearSpan(years) {
  const ys = [...years].sort((a, b) => a - b);
  if (ys.length === 0) return "";
  if (ys.length === 1) return String(ys[0]);
  const consecutive = ys.every((y, i) => i === 0 || y === ys[i - 1] + 1);
  if (consecutive) return `${ys[0]}–${ys[ys.length - 1]}`;
  return ys.slice(0, -1).join(", ") + " and " + ys[ys.length - 1];
}

/** File-name form of a year list: "2021-2025", "2021_2023-2025". */
export function yearListForFile(years) {
  const ys = [...new Set(years)].sort((a, b) => a - b);
  const runs = [];
  for (const y of ys) {
    const last = runs[runs.length - 1];
    if (last && y === last[1] + 1) last[1] = y;
    else runs.push([y, y]);
  }
  return runs.map(([a, b]) => (a === b ? String(a) : `${a}-${b}`)).join("_");
}

export function plural(n, one, many = one + "s") {
  return `${n} ${n === 1 ? one : many}`;
}
