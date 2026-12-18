import { divRound } from "./money";

/**
 * Standard monthly installment loan.
 * Payment = P × r(1+r)^n / ((1+r)^n − 1), rounded to the nearest cent.
 * r = APR ÷ 12. The final payment is the remaining principal plus that
 * month's interest so the balance ends at zero.
 */

export function amortizingPaymentCents(principalCents: number, aprBps: number, months: number): number {
  if (principalCents <= 0) return 0;
  if (months <= 0) throw new Error("loan term must be positive");
  if (aprBps <= 0) return divRound(principalCents, months);
  const r = aprBps / 10_000 / 12;
  const growth = Math.pow(1 + r, months);
  const raw = principalCents * ((r * growth) / (growth - 1));
  return divRound(Math.round(raw * 1000), 1000);
}

export interface LoanSplit {
  interestCents: number;
  principalCents: number;
  paymentCents: number;
  remainingCents: number;
}

export function loanSplit(remainingCents: number, scheduledPaymentCents: number, aprBps: number, forcePayoff: boolean): LoanSplit {
  const interestCents = remainingCents <= 0 ? 0 : divRound(remainingCents * aprBps, 12 * 10_000);
  const payoff = remainingCents + interestCents;
  const paymentCents = forcePayoff || payoff <= scheduledPaymentCents ? payoff : scheduledPaymentCents;
  const principalCents = paymentCents - interestCents;
  return {
    interestCents,
    principalCents,
    paymentCents,
    remainingCents: remainingCents - principalCents,
  };
}
