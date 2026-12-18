/**
 * All money in VividLife is integer cents.
 * Division uses half-away-from-zero rounding (a positive half cent rounds up).
 * Ledger entries store the already-rounded cent amounts, so account balances
 * are the sum of their entries with no hidden fractional remainder.
 */

export function assertCents(value: number, label = "cents"): number {
  if (!Number.isInteger(value)) {
    throw new Error(`${label} must be an integer number of cents`);
  }
  return value;
}

/** Divide and round half away from zero. */
export function divRound(numerator: number, denominator: number): number {
  if (!Number.isInteger(numerator) || !Number.isInteger(denominator)) {
    throw new Error("divRound expects integers");
  }
  if (denominator === 0) throw new Error("division by zero");
  const negative = numerator < 0 !== denominator < 0;
  const n = Math.abs(numerator);
  const d = Math.abs(denominator);
  const quotient = Math.floor((n + Math.floor(d / 2)) / d);
  return negative ? -quotient : quotient;
}

/** Apply a rate in basis points (10_000 bps = 100%). */
export function applyBps(cents: number, bps: number): number {
  return divRound(cents * bps, 10_000);
}

export function formatMoney(cents: number): string {
  const negative = cents < 0;
  const abs = Math.abs(Math.trunc(cents));
  const dollars = Math.floor(abs / 100);
  const rem = abs % 100;
  const withCommas = dollars.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${negative ? "-" : ""}$${withCommas}.${rem.toString().padStart(2, "0")}`;
}

export function formatSignedMoney(cents: number): string {
  if (cents > 0) return `+${formatMoney(cents)}`;
  return formatMoney(cents);
}

export function parseMoneyToCents(raw: string): number | null {
  const cleaned = raw.trim().replace(/[$,\s]/g, "");
  if (!/^-?\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const negative = cleaned.startsWith("-");
  const [whole, frac = ""] = cleaned.replace("-", "").split(".");
  const cents = Number(whole) * 100 + Number(frac.padEnd(2, "0"));
  if (!Number.isSafeInteger(cents)) return null;
  return negative ? -cents : cents;
}
