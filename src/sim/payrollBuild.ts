import { biweeklyPaydatesInMonth, semimonthlyPaydates } from "../domain/calendar";
import { divRound } from "../domain/money";
import { calculatePaycheck, effectiveFederalBps, employerMatchCents, type PaycheckLines } from "../domain/payroll";
import { EXAMPLE_STATE_WITHHOLDING_BPS } from "../data/assumptions";
import { annualRegularGrossCents, getJob, type JobOffer } from "../data/jobOffers";
import type { Paystub } from "./types";

export function regularGrossCents(job: JobOffer, periodIndex: number, hourlyCents: number, hoursFactorBps: number): number {
  const factor = Math.max(0, hoursFactorBps);
  if (job.payFrequency === "biweekly") {
    return divRound(hourlyCents * 80 * factor, 10_000);
  }
  const annual = divRound(hourlyCents * job.hoursPerWeek * 52 * factor, 10_000);
  const base = Math.floor(annual / 24);
  const remainder = annual - base * 24;
  return base + (periodIndex === 24 ? remainder : 0);
}

export function healthForPeriod(job: JobOffer, periodIndex: number, enrolled: boolean): number {
  if (!enrolled) return 0;
  const periods = job.payFrequency === "biweekly" ? 26 : 24;
  const annual = job.healthPremiumCents * 12;
  const base = Math.floor(annual / periods);
  const remainder = annual - base * periods;
  return base + (periodIndex === periods ? remainder : 0);
}

function stubFromLines(
  lines: PaycheckLines,
  matchCents: number,
  meta: { id: string; month: number; day: number; periodIndex: number; label: string; ytdGrossCents: number },
): Paystub {
  return {
    id: meta.id,
    month: meta.month,
    day: meta.day,
    periodIndex: meta.periodIndex,
    label: meta.label,
    grossCents: lines.grossCents,
    healthCents: lines.healthCents,
    retirementCents: lines.retirementCents,
    federalCents: lines.federalCents,
    stateCents: lines.stateCents,
    socialSecurityCents: lines.socialSecurityCents,
    medicareCents: lines.medicareCents,
    netCents: lines.netCents,
    matchCents,
    ficaWagesCents: lines.ficaWagesCents,
    incomeTaxWagesCents: lines.incomeTaxWagesCents,
    ssWagesCents: lines.ssWagesCents,
    medicareWagesCents: lines.medicareWagesCents,
    ytdGrossCents: meta.ytdGrossCents,
  };
}

export function ytdBefore(stubs: Paystub[]): { gross: number; ss: number; medicare: number } {
  return stubs.reduce(
    (sum, stub) => ({
      gross: sum.gross + stub.grossCents,
      ss: sum.ss + stub.ssWagesCents,
      medicare: sum.medicare + stub.medicareWagesCents,
    }),
    { gross: 0, ss: 0, medicare: 0 },
  );
}

export function buildRegularPaychecks(input: {
  jobId: string;
  month: number;
  hourlyDeltaCents: number;
  healthEnrolled: boolean;
  retirementBps: number;
  hoursFactorBps: number;
  priorStubs: Paystub[];
}): Paystub[] {
  const job = getJob(input.jobId);
  const hourly = job.hourlyWageCents + input.hourlyDeltaCents;
  const dates =
    job.payFrequency === "biweekly" ? biweeklyPaydatesInMonth(input.month) : semimonthlyPaydates(input.month);
  const built: Paystub[] = [];
  let prior = input.priorStubs;
  for (const date of dates) {
    const ytd = ytdBefore(prior);
    const gross = regularGrossCents(job, date.periodIndex, hourly, input.hoursFactorBps);
    const lines = calculatePaycheck({
      grossCents: gross,
      periodsPerYear: job.payFrequency === "biweekly" ? 26 : 24,
      healthCents: healthForPeriod(job, date.periodIndex, input.healthEnrolled),
      retirementBps: input.retirementBps,
      ytdSsWagesCents: ytd.ss,
      ytdMedicareWagesCents: ytd.medicare,
      stateRateBps: EXAMPLE_STATE_WITHHOLDING_BPS,
    });
    const match = employerMatchCents(lines.grossCents, lines.retirementCents, job.matchUpToBps, job.matchRateBps);
    const label = `${job.payFrequency === "biweekly" ? "Biweekly" : "Semimonthly"} paycheck · ${monthName(input.month)} ${date.day}`;
    const stub = stubFromLines(lines, match, {
      id: `m${input.month}:pay:${date.periodIndex}`,
      month: input.month,
      day: date.day,
      periodIndex: date.periodIndex,
      label,
      ytdGrossCents: ytd.gross + lines.grossCents,
    });
    built.push(stub);
    prior = [...prior, stub];
  }
  return built;
}

export function buildOvertimePaycheck(input: {
  jobId: string;
  month: number;
  hourlyDeltaCents: number;
  retirementBps: number;
  hours: number;
  priorStubs: Paystub[];
}): Paystub {
  const job = getJob(input.jobId);
  const hourly = job.hourlyWageCents + input.hourlyDeltaCents;
  const gross = divRound(hourly * input.hours * 3, 2);
  const ytd = ytdBefore(input.priorStubs);
  const lastRegular = [...input.priorStubs].reverse().find((stub) => stub.periodIndex < 100);
  const federalEffectiveBps = lastRegular ? effectiveFederalBps(lastRegular) : 1_200;
  const lines = calculatePaycheck({
    grossCents: gross,
    periodsPerYear: job.payFrequency === "biweekly" ? 26 : 24,
    healthCents: 0,
    retirementBps: input.retirementBps,
    ytdSsWagesCents: ytd.ss,
    ytdMedicareWagesCents: ytd.medicare,
    stateRateBps: EXAMPLE_STATE_WITHHOLDING_BPS,
    federalEffectiveBps,
  });
  const match = employerMatchCents(lines.grossCents, lines.retirementCents, job.matchUpToBps, job.matchRateBps);
  const periodIndex = 100 + input.month;
  return stubFromLines(lines, match, {
    id: `m${input.month}:pay:ot`,
    month: input.month,
    day: 20,
    periodIndex,
    label: `Overtime paycheck · ${input.hours} hours at 1.5×`,
    ytdGrossCents: ytd.gross + lines.grossCents,
  });
}

export function fullYearRegularGross(jobId: string): number {
  return annualRegularGrossCents(getJob(jobId));
}

function monthName(month: number): string {
  return ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][
    month - 1
  ] ?? `Month ${month}`;
}

export { monthName };
