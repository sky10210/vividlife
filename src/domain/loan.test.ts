import { describe, expect, it } from "vitest";
import { amortizingPaymentCents, loanSplit } from "./loan";
import { CAR_APR_BPS, CAR_DOWN_CENTS, CAR_PRICE_CENTS, CAR_TERM_MONTHS } from "../data/assumptions";

describe("auto loan", () => {
  it("pays the classroom car loan down to zero", () => {
    const principal = CAR_PRICE_CENTS - CAR_DOWN_CENTS;
    const payment = amortizingPaymentCents(principal, CAR_APR_BPS, CAR_TERM_MONTHS);
    let remaining = principal;
    let principalPaid = 0;
    for (let made = 0; made < CAR_TERM_MONTHS; made += 1) {
      const split = loanSplit(remaining, payment, CAR_APR_BPS, made >= CAR_TERM_MONTHS - 1);
      expect(split.paymentCents).toBe(split.interestCents + split.principalCents);
      remaining = split.remainingCents;
      principalPaid += split.principalCents;
    }
    expect(remaining).toBe(0);
    expect(principalPaid).toBe(principal);
  });

  it("uses a smaller final payment when the balance is almost gone", () => {
    const split = loanSplit(1_000, 5_000, 949, false);
    expect(split.paymentCents).toBeLessThan(5_000);
    expect(split.remainingCents).toBe(0);
  });
});
