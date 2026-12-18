import { describe, expect, it } from "vitest";
import { cardInterestCents, minimumPaymentCents, revolvingPayoff, utilizationBps } from "./creditMath";

describe("learning card math", () => {
  it("charges $6 on an unpaid $600 balance at 12% APR", () => {
    expect(cardInterestCents(60_000, 1_200)).toBe(600);
  });

  it("rounds 22.99% of an unpaid $600 balance to $11.50", () => {
    expect(cardInterestCents(60_000, 2_299)).toBe(1_150);
  });

  it("charges no interest when the statement was paid in full", () => {
    expect(cardInterestCents(0, 2_199)).toBe(0);
  });

  it("uses the greater of $35 or 2%, capped at the balance", () => {
    expect(minimumPaymentCents(0)).toBe(0);
    expect(minimumPaymentCents(2_000)).toBe(2_000);
    expect(minimumPaymentCents(60_000)).toBe(3_500);
    expect(minimumPaymentCents(200_000)).toBe(4_000);
  });

  it("reports utilization from the balance and the limit", () => {
    expect(utilizationBps(24_000, 80_000)).toBe(3_000);
    expect(utilizationBps(0, 80_000)).toBe(0);
    expect(utilizationBps(90_000, 80_000)).toBeGreaterThan(10_000);
  });

  it("shows that a $6 payment never pays off a $600 balance at 12% APR", () => {
    const trapped = revolvingPayoff(60_000, 1_200, 600);
    expect(trapped.capped).toBe(true);
    const paid = revolvingPayoff(60_000, 1_200, 3_500);
    expect(paid.capped).toBe(false);
    expect(paid.interestCents).toBeGreaterThan(0);
    expect(paid.months).toBeGreaterThan(12);
  });
});
