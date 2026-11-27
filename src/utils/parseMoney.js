// parseMoney — strict, full-string parsing of an amount typed from a tax return.
//
// Accepted: surrounding whitespace; one leading sign ("-", "+" or the Unicode minus "−"); a "$"
// after the sign; digits with standard comma grouping (1,234,567) or none (1234567); up to two
// decimal places; a negative written in parentheses — "(3,000)" or "($3,000)". Negative zero → 0.
//
// Rejected (status "invalid"): anything else — trailing text ("123abc"), bad grouping ("1,2,3"),
// more than one decimal point, scientific notation ("1e3"), "Infinity"/"NaN", repeated signs,
// unmatched parentheses, a space between digits, a sign inside parentheses, and amounts whose
// whole cents exceed Number.MAX_SAFE_INTEGER.
//
// parseFloat is never used, so a valid prefix of an invalid string is never accepted.
//
// Returns { status: "blank" | "valid" | "invalid", value: number | null }.

const BODY = String.raw`\$?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d{1,2})?`;
const SIGNED = new RegExp(String.raw`^([+\-−])?(${BODY})$`);
const PAREN = new RegExp(String.raw`^\((${BODY})\)$`);

export function parseMoney(input) {
  if (input == null) return { status: "blank", value: null };
  if (typeof input === "number") {
    return Number.isFinite(input) && Number.isSafeInteger(Math.round(Math.abs(input) * 100))
      ? { status: "valid", value: input === 0 ? 0 : input }
      : { status: "invalid", value: null };
  }
  const text = String(input).trim();
  if (text === "") return { status: "blank", value: null };

  let negative = false;
  let body;
  const p = PAREN.exec(text);
  if (p) { negative = true; body = p[1]; }
  else {
    const s = SIGNED.exec(text);
    if (!s) return { status: "invalid", value: null };
    negative = s[1] === "-" || s[1] === "−";
    body = s[2];
  }

  const digits = body.replace(/[$,]/g, "");
  const [whole, frac = ""] = digits.split(".");
  // Work in whole cents so the safe-integer check is exact.
  const centsText = whole + frac.padEnd(2, "0");
  const cents = Number(centsText);
  if (!Number.isSafeInteger(cents)) return { status: "invalid", value: null };
  const value = (negative ? -cents : cents) / 100;
  return { status: "valid", value: value === 0 ? 0 : value };
}

/** Number or null for valid/blank input; null for invalid input as well (check status separately). */
export function moneyValue(input) {
  return parseMoney(input).value;
}

/**
 * Text to show in the field after it loses focus. A valid amount is re-formatted with comma
 * grouping, keeping the decimals that were typed; an invalid entry is left exactly as typed so it
 * can never look like a valid number.
 */
export function formatMoneyInput(input) {
  const r = parseMoney(input);
  if (r.status !== "valid") return input == null ? "" : String(input);
  const typedDecimals = /\.(\d{1,2})\)?\s*$/.exec(String(input).trim())?.[1]?.length ?? 0;
  const abs = Math.abs(r.value).toLocaleString("en-US", {
    minimumFractionDigits: typedDecimals,
    maximumFractionDigits: 2,
  });
  return r.value < 0 ? "-" + abs : abs;
}

export const MONEY_INPUT_HINT = "Use digits, with optional commas and up to two decimals. Write a loss as -3,000 or (3,000).";
