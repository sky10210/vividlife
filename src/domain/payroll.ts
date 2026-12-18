import { applyBps, divRound } from "./money";
import {
  FEDERAL_STANDARD_DEDUCTION_SINGLE_CENTS,
  federalIncomeTaxAnnualCents,
  medicareTaxCents,
  socialSecurityTaxCents,
} from "./tax";

/**
 * Classroom paycheck model.
 *
 * Section 125 assumption (labeled, not from the workbook): employee health
 * premiums reduce federal, state, and FICA wages.
 * Traditional retirement contributions reduce federal and state wages and do
 * not reduce FICA wages.
 *
 * Federal tax on a regular check is the annual tax on (this check's
 * income-tax wages × periods per year), minus the standard deduction, divided
 * back across the periods. A third biweekly check uses the same per-check
 * withholding, so that month's take-home is higher. That is the lesson.
 *
 * Overtime and other extra checks can pass federalEffectiveBps so they are
 * withheld at the effective federal rate of the latest regular check instead
 * of pretending the extra pay repeats all year.
 */

export interface PaycheckInput {
  grossCents: number;
  periodsPerYear: 24 | 26;
  healthCents: number;
  retirementBps: number;
  ytdSsWagesCents: number;
  ytdMedicareWagesCents: number;
  stateRateBps: number;
  federalEffectiveBps?: number;
}

export interface PaycheckLines {
  grossCents: number;
  healthCents: number;
  retirementCents: number;
  federalCents: number;
  stateCents: number;
  socialSecurityCents: number;
  medicareCents: number;
  additionalMedicareCents: number;
  netCents: number;
  ficaWagesCents: number;
  incomeTaxWagesCents: number;
  ssWagesCents: number;
  medicareWagesCents: number;
}

export function employerMatchCents(
  grossCents: number,
  employeeContributionCents: number,
  matchUpToBps: number,
  matchRateBps: number,
): number {
  if (employeeContributionCents <= 0 || matchRateBps <= 0 || matchUpToBps <= 0) return 0;
  const cap = applyBps(grossCents, matchUpToBps);
  const eligible = Math.min(employeeContributionCents, cap);
  return applyBps(eligible, matchRateBps);
}

export function calculatePaycheck(input: PaycheckInput): PaycheckLines {
  const grossCents = Math.max(0, input.grossCents);
  const healthCents = Math.min(grossCents, Math.max(0, input.healthCents));
  const afterHealth = grossCents - healthCents;
  const retirementCents = Math.min(afterHealth, applyBps(grossCents, Math.max(0, input.retirementBps)));
  const ficaWagesCents = afterHealth;
  const incomeTaxWagesCents = afterHealth - retirementCents;

  const social = socialSecurityTaxCents(ficaWagesCents, input.ytdSsWagesCents);
  const medicare = medicareTaxCents(ficaWagesCents, input.ytdMedicareWagesCents);
  const stateCents = applyBps(incomeTaxWagesCents, Math.max(0, input.stateRateBps));

  let federalCents: number;
  if (input.federalEffectiveBps !== undefined) {
    federalCents = applyBps(incomeTaxWagesCents, Math.max(0, input.federalEffectiveBps));
  } else {
    const annualized = incomeTaxWagesCents * input.periodsPerYear;
    const taxable = annualized - FEDERAL_STANDARD_DEDUCTION_SINGLE_CENTS;
    const annualTax = federalIncomeTaxAnnualCents(taxable);
    federalCents = divRound(annualTax, input.periodsPerYear);
  }

  let netCents =
    grossCents -
    healthCents -
    retirementCents -
    federalCents -
    stateCents -
    social.taxCents -
    medicare.taxCents;

  if (netCents < 0) {
    federalCents = Math.max(0, federalCents + netCents);
    netCents = 0;
  }

  return {
    grossCents,
    healthCents,
    retirementCents,
    federalCents,
    stateCents,
    socialSecurityCents: social.taxCents,
    medicareCents: medicare.taxCents,
    additionalMedicareCents: medicare.additionalCents,
    netCents,
    ficaWagesCents,
    incomeTaxWagesCents,
    ssWagesCents: social.taxableWagesCents,
    medicareWagesCents: medicare.taxableWagesCents,
  };
}

export function effectiveFederalBps(lines: Pick<PaycheckLines, "federalCents" | "incomeTaxWagesCents">): number {
  if (lines.incomeTaxWagesCents <= 0) return 0;
  return divRound(lines.federalCents * 10_000, lines.incomeTaxWagesCents);
}
