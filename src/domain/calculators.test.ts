import { describe, expect, it } from "vitest";
import { cardInterestCents, minimumPaymentCents, revolvingPayoff } from "./creditMath";
import { calculatePaycheck } from "./payroll";
import { emergencyRunwayCents, monthlySavingsInterestCents } from "./savings";

describe("calculator formulas", () => {
  it("matches the hand-worked $1,600 biweekly paycheck", () => {
    const lines = calculatePaycheck({
      grossCents: 160_000,
      periodsPerYear: 26,
      healthCents: 0,
      retirementBps: 0,
      ytdSsWagesCents: 0,
      ytdMedicareWagesCents: 0,
      stateRateBps: 300,
    });
    expect(lines.federalCents).toBe(10_815);
    expect(lines.socialSecurityCents).toBe(9_920);
    expect(lines.medicareCents).toBe(2_320);
    expect(lines.stateCents).toBe(4_800);
    expect(lines.netCents).toBe(132_145);
  });

  it("shows a minimum payment trapping more interest than a larger payment", () => {
    expect(cardInterestCents(60_000, 2199)).toBe(1_100);
    expect(minimumPaymentCents(60_000)).toBe(3_500);
    const minimumPath = revolvingPayoff(60_000, 2199, 3_500);
    const larger = revolvingPayoff(60_000, 2199, 10_000);
    expect(larger.capped).toBe(false);
    expect(larger.months).toBeLessThan(minimumPath.months);
    expect(larger.interestCents).toBeLessThan(minimumPath.interestCents);
  });

  it("turns monthly essentials into an emergency target", () => {
    expect(emergencyRunwayCents(50_000, 3, 20_000)).toEqual({ targetCents: 150_000, gapCents: 130_000 });
    expect(emergencyRunwayCents(10_000, 1, 40_000).gapCents).toBe(0);
    expect(monthlySavingsInterestCents(20_000)).toBeGreaterThan(0);
  });
});
