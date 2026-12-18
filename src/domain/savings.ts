import { divRound } from "./money";

/**
 * High-yield savings classroom rate. 4.00% APY, compounded monthly.
 * Monthly rate = (1.04)^(1/12) − 1.
 * Interest is rounded to the nearest cent each month and posted as a ledger
 * entry. There is no sub-cent carry. This rate is a fictional classroom
 * assumption, not a quoted bank APY. Real savings rates change.
 *
 * Buckets are labels on one savings balance. Interest is earned on the
 * whole balance, then shared in proportion to each bucket.
 */

export const CLASSROOM_SAVINGS_APY_BPS = 400;

/** Target and remaining cents for the emergency-fund calculator. Months are rounded. */
export function emergencyRunwayCents(monthlyEssentialsCents: number, months: number, savedCents: number): { targetCents: number; gapCents: number } {
  if (!Number.isInteger(monthlyEssentialsCents) || !Number.isInteger(savedCents)) {
    throw new Error("emergency runway expects integer cents");
  }
  const count = Math.max(0, Math.round(months));
  const targetCents = monthlyEssentialsCents * count;
  return { targetCents, gapCents: Math.max(0, targetCents - Math.max(0, savedCents)) };
}

export function monthlySavingsInterestCents(balanceCents: number, apyBps = CLASSROOM_SAVINGS_APY_BPS): number {
  if (balanceCents <= 0 || apyBps <= 0) return 0;
  const apy = apyBps / 10_000;
  const monthly = Math.pow(1 + apy, 1 / 12) - 1;
  return divRound(Math.round(balanceCents * monthly * 1000), 1000);
}

export interface BucketShare {
  id: string;
  balanceCents: number;
}

/** Split a deposit or interest posting across buckets. Remainder goes to the named bucket. */
export function allocateShares(totalCents: number, buckets: BucketShare[], remainderId: string): Record<string, number> {
  const out: Record<string, number> = {};
  for (const bucket of buckets) out[bucket.id] = 0;
  if (totalCents === 0) return out;
  const base = buckets.reduce((sum, bucket) => sum + Math.max(0, bucket.balanceCents), 0);
  if (base <= 0) {
    out[remainderId] = (out[remainderId] ?? 0) + totalCents;
    return out;
  }
  let assigned = 0;
  for (const bucket of buckets) {
    const share = Math.floor((totalCents * Math.max(0, bucket.balanceCents)) / base);
    out[bucket.id] = share;
    assigned += share;
  }
  const remainder = totalCents - assigned;
  out[remainderId] = (out[remainderId] ?? 0) + remainder;
  return out;
}
