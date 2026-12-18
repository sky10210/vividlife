import { describe, expect, it } from "vitest";
import { applyBps, divRound } from "./money";
import { calculatePaycheck, effectiveFederalBps, employerMatchCents } from "./payroll";
import { FEDERAL_STANDARD_DEDUCTION_SINGLE_CENTS, federalIncomeTaxAnnualCents } from "./tax";

describe("federal income tax, 2026 single table", () => {
  it("charges nothing on zero or negative taxable income", () => {
    expect(federalIncomeTaxAnnualCents(0)).toBe(0);
    expect(federalIncomeTaxAnnualCents(-100)).toBe(0);
  });

  it("taxes $12,400 at 10 percent", () => {
    expect(federalIncomeTaxAnnualCents(1_240_000)).toBe(124_000);
  });

  it("uses the 12 percent bracket just above $12,400", () => {
    expect(federalIncomeTaxAnnualCents(1_240_005)).toBe(124_001);
  });

  it("taxes $50,400 at the top of the 12 percent bracket", () => {
    expect(federalIncomeTaxAnnualCents(5_040_000)).toBe(580_000);
  });

  it("taxes $60,000 in the 22 percent bracket", () => {
    expect(federalIncomeTaxAnnualCents(6_000_000)).toBe(791_200);
  });
});

describe("paycheck lines", () => {
  it("matches a hand-worked $1,600 biweekly check with no benefits", () => {
    const lines = calculatePaycheck({
      grossCents: 160_000,
      periodsPerYear: 26,
      healthCents: 0,
      retirementBps: 0,
      ytdSsWagesCents: 0,
      ytdMedicareWagesCents: 0,
      stateRateBps: 300,
    });
    const annualWages = 160_000 * 26;
    const annualTax = federalIncomeTaxAnnualCents(annualWages - FEDERAL_STANDARD_DEDUCTION_SINGLE_CENTS);
    expect(lines.federalCents).toBe(divRound(annualTax, 26));
    expect(lines.federalCents).toBe(10_815);
    expect(lines.socialSecurityCents).toBe(9_920);
    expect(lines.medicareCents).toBe(2_320);
    expect(lines.stateCents).toBe(4_800);
    expect(lines.netCents).toBe(132_145);
    expect(
      lines.netCents +
        lines.federalCents +
        lines.stateCents +
        lines.socialSecurityCents +
        lines.medicareCents +
        lines.healthCents +
        lines.retirementCents,
    ).toBe(lines.grossCents);
  });

  it("keeps retirement out of FICA wages and health out of both", () => {
    const lines = calculatePaycheck({
      grossCents: 160_000,
      periodsPerYear: 26,
      healthCents: 4_000,
      retirementBps: 400,
      ytdSsWagesCents: 0,
      ytdMedicareWagesCents: 0,
      stateRateBps: 300,
    });
    expect(lines.retirementCents).toBe(6_400);
    expect(lines.ficaWagesCents).toBe(156_000);
    expect(lines.incomeTaxWagesCents).toBe(149_600);
    expect(lines.socialSecurityCents).toBe(9_672);
    expect(lines.medicareCents).toBe(2_262);
    expect(lines.stateCents).toBe(4_488);
    expect(lines.federalCents).toBe(9_567);
    expect(lines.netCents).toBe(123_611);
  });

  it("stops Social Security at the wage base and adds Additional Medicare Tax", () => {
    const social = calculatePaycheck({
      grossCents: 156_000,
      periodsPerYear: 26,
      healthCents: 0,
      retirementBps: 0,
      ytdSsWagesCents: 18_400_000,
      ytdMedicareWagesCents: 0,
      stateRateBps: 0,
    });
    expect(social.ssWagesCents).toBe(50_000);
    expect(social.socialSecurityCents).toBe(3_100);
    expect(social.medicareCents).toBe(applyBps(156_000, 145));

    const extra = calculatePaycheck({
      grossCents: 156_000,
      periodsPerYear: 26,
      healthCents: 0,
      retirementBps: 0,
      ytdSsWagesCents: 0,
      ytdMedicareWagesCents: 19_900_000,
      stateRateBps: 0,
    });
    expect(extra.additionalMedicareCents).toBe(504);
    expect(extra.medicareCents).toBe(2_262 + 504);
  });

  it("matches 50 percent of contributions up to 4 percent of gross", () => {
    expect(employerMatchCents(160_000, 6_400, 400, 5_000)).toBe(3_200);
    expect(employerMatchCents(160_000, 9_600, 400, 5_000)).toBe(3_200);
    expect(employerMatchCents(160_000, 0, 400, 5_000)).toBe(0);
  });

  it("withholds overtime at the last regular check's effective federal rate", () => {
    const regular = calculatePaycheck({
      grossCents: 160_000,
      periodsPerYear: 26,
      healthCents: 0,
      retirementBps: 0,
      ytdSsWagesCents: 0,
      ytdMedicareWagesCents: 0,
      stateRateBps: 300,
    });
    const rate = effectiveFederalBps(regular);
    const overtime = calculatePaycheck({
      grossCents: 20_000,
      periodsPerYear: 26,
      healthCents: 0,
      retirementBps: 0,
      ytdSsWagesCents: regular.ssWagesCents,
      ytdMedicareWagesCents: regular.medicareWagesCents,
      stateRateBps: 300,
      federalEffectiveBps: rate,
    });
    expect(overtime.federalCents).toBe(applyBps(20_000, rate));
    expect(overtime.healthCents).toBe(0);
  });
});
