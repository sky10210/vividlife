import { applyBps } from "./money";

/**
 * Federal income tax table for an unmarried filer (not a surviving spouse
 * or head of household), tax year 2026.
 *
 * Source: IRS Rev. Proc. 2025-32, 2025-45 I.R.B., Table 3 — § 1(j)(2)(C),
 * and the § 63(c)(2) standard deduction of $16,100. Released October 9, 2025.
 * https://www.irs.gov/irb/2025-45_IRB
 *
 * FICA, tax year 2026:
 * - Social Security employee rate 6.2% up to a $184,500 wage base.
 *   Source: SSA 2026 COLA fact sheet, https://www.ssa.gov/news/en/cola/factsheets/2026.html
 * - Medicare employee rate 1.45%, plus Additional Medicare Tax 0.9% on wages
 *   above $200,000. Source: IRS Publication 15 (2026).
 *   https://www.irs.gov/publications/p15
 *
 * This module estimates annual federal income tax and divides it across
 * paychecks. It is not IRS Publication 15-T withholding, not a tax return,
 * and not tax advice. State withholding is a separate fictional classroom rate
 * in src/data/assumptions.ts until Workbook v0.4 replaces it.
 */

export const TAX_YEAR = 2026;

export const FEDERAL_STANDARD_DEDUCTION_SINGLE_CENTS = 1_610_000;

export const SOCIAL_SECURITY_RATE_BPS = 620;
export const SOCIAL_SECURITY_WAGE_BASE_CENTS = 18_450_000;

export const MEDICARE_RATE_BPS = 145;
export const ADDITIONAL_MEDICARE_RATE_BPS = 90;
export const ADDITIONAL_MEDICARE_THRESHOLD_CENTS = 20_000_000;

interface Bracket {
  /** Inclusive top of the bracket, in cents of taxable income. Null = no cap. */
  capCents: number | null;
  rateBps: number;
  baseCents: number;
  floorCents: number;
}

export const SINGLE_BRACKETS_2026: readonly Bracket[] = [
  { capCents: 1_240_000, rateBps: 1000, baseCents: 0, floorCents: 0 },
  { capCents: 5_040_000, rateBps: 1200, baseCents: 124_000, floorCents: 1_240_000 },
  { capCents: 10_570_000, rateBps: 2200, baseCents: 580_000, floorCents: 5_040_000 },
  { capCents: 20_177_500, rateBps: 2400, baseCents: 1_796_600, floorCents: 10_570_000 },
  { capCents: 25_622_500, rateBps: 3200, baseCents: 4_102_400, floorCents: 20_177_500 },
  { capCents: 64_060_000, rateBps: 3500, baseCents: 5_844_800, floorCents: 25_622_500 },
  { capCents: null, rateBps: 3700, baseCents: 19_297_925, floorCents: 64_060_000 },
];

export function federalIncomeTaxAnnualCents(taxableIncomeCents: number): number {
  if (taxableIncomeCents <= 0) return 0;
  const bracket =
    SINGLE_BRACKETS_2026.find((item) => item.capCents === null || taxableIncomeCents <= item.capCents) ??
    SINGLE_BRACKETS_2026[SINGLE_BRACKETS_2026.length - 1];
  return bracket.baseCents + applyBps(taxableIncomeCents - bracket.floorCents, bracket.rateBps);
}

export function socialSecurityTaxCents(ficaWagesCents: number, ytdSsWagesCents: number): {
  taxableWagesCents: number;
  taxCents: number;
} {
  const room = Math.max(0, SOCIAL_SECURITY_WAGE_BASE_CENTS - Math.max(0, ytdSsWagesCents));
  const taxableWagesCents = Math.min(Math.max(0, ficaWagesCents), room);
  return {
    taxableWagesCents,
    taxCents: applyBps(taxableWagesCents, SOCIAL_SECURITY_RATE_BPS),
  };
}

export function medicareTaxCents(ficaWagesCents: number, ytdMedicareWagesCents: number): {
  taxableWagesCents: number;
  regularCents: number;
  additionalCents: number;
  taxCents: number;
} {
  const wages = Math.max(0, ficaWagesCents);
  const ytd = Math.max(0, ytdMedicareWagesCents);
  const regularCents = applyBps(wages, MEDICARE_RATE_BPS);
  const alreadyOver = Math.max(0, ytd - ADDITIONAL_MEDICARE_THRESHOLD_CENTS);
  const overAfter = Math.max(0, ytd + wages - ADDITIONAL_MEDICARE_THRESHOLD_CENTS);
  const additionalWages = overAfter - alreadyOver;
  const additionalCents = applyBps(additionalWages, ADDITIONAL_MEDICARE_RATE_BPS);
  return {
    taxableWagesCents: wages,
    regularCents,
    additionalCents,
    taxCents: regularCents + additionalCents,
  };
}
