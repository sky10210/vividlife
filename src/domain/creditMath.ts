import { applyBps, divRound } from "./money";

/**
 * VividBank Learning Card — classroom rules (fictional product).
 *
 * Monthly periodic rate = APR ÷ 12. This is a nominal rate, not an APR
 * converted to APY.
 *
 * Interest for a month = unpaid prior statement balance × APR ÷ 12.
 * New purchases keep a grace period when the prior statement was paid in
 * full. This is the statement-balance method used in class. It is not an
 * average-daily-balance formula and it is not a bank's actual agreement.
 *
 * Minimum payment = the smaller of the statement balance and the larger of
 * $35 or 2% of the statement balance.
 *
 * Late fee = $29 when a statement was due and the payment is under the
 * minimum. The fee is a flat classroom amount, not a quote from a real issuer.
 */

export const CARD_MIN_FLOOR_CENTS = 3_500;
export const CARD_MIN_PERCENT_BPS = 200;
export const CARD_LATE_FEE_CENTS = 2_900;

export function minimumPaymentCents(statementBalanceCents: number): number {
  if (statementBalanceCents <= 0) return 0;
  const percent = applyBps(statementBalanceCents, CARD_MIN_PERCENT_BPS);
  const floor = Math.max(CARD_MIN_FLOOR_CENTS, percent);
  return Math.min(statementBalanceCents, floor);
}

export function cardInterestCents(unpaidPriorStatementCents: number, aprBps: number): number {
  if (unpaidPriorStatementCents <= 0 || aprBps <= 0) return 0;
  return divRound(unpaidPriorStatementCents * aprBps, 12 * 10_000);
}

/** Utilization in basis points. Can exceed 10_000 when the balance is over the limit. */
export function utilizationBps(balanceCents: number, limitCents: number): number {
  if (limitCents <= 0) return 0;
  if (balanceCents <= 0) return 0;
  return Math.round((balanceCents * 10_000) / limitCents);
}

export function formatUtilization(bps: number): string {
  const hundredths = Math.max(0, bps);
  const whole = Math.floor(hundredths / 100);
  const frac = Math.round(hundredths % 100);
  if (frac === 0) return `${whole}%`;
  return `${whole}.${frac.toString().padStart(2, "0").replace(/0$/, "")}%`;
}

export interface PayoffResult {
  months: number;
  interestCents: number;
  capped: boolean;
}

/**
 * Revolving payoff estimate. Assumes NO grace period: each month interest
 * hits the whole balance, then the payment is applied. Used by the calculator
 * so students can see a minimum-payment trap. The live simulation still grants
 * a grace period when the statement is paid in full.
 */
export function revolvingPayoff(balanceCents: number, aprBps: number, paymentCents: number): PayoffResult {
  let balance = Math.max(0, balanceCents);
  if (balance === 0) return { months: 0, interestCents: 0, capped: false };
  let interestCents = 0;
  for (let month = 1; month <= 600; month += 1) {
    const interest = cardInterestCents(balance, aprBps);
    if (paymentCents <= interest) {
      return { months: month, interestCents, capped: true };
    }
    balance += interest;
    interestCents += interest;
    const pay = Math.min(paymentCents, balance);
    balance -= pay;
    if (balance === 0) return { months: month, interestCents, capped: false };
  }
  return { months: 600, interestCents, capped: true };
}
