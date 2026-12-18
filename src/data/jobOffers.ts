/**
 * EXAMPLE / PLACEHOLDER OFFERS
 *
 * PLACEHOLDER — pending the owner's verified Workbook v0.4 job offers from
 * the VividLessons Digital Product Catalog on Google Drive.
 *
 * These three offers are original fictional examples so the year can be
 * played and tested. They are not Bureau of Labor Statistics wages, not
 * district curriculum, and not the workbook's verified employment offers.
 * Drop the verified offers into this module when the owner provides them.
 * The rest of the app reads only this list.
 */

import { PLACEHOLDER_STATUS } from "./assumptions";

export const JOB_OFFERS_LABEL = "Example / Placeholder Offers";

export const JOB_OFFERS_NOTE = PLACEHOLDER_STATUS;

export type PayFrequency = "biweekly" | "semimonthly";

export interface JobOffer {
  id: string;
  employer: string;
  title: string;
  pathway: string;
  hourlyWageCents: number;
  hoursPerWeek: number;
  payFrequency: PayFrequency;
  schedule: string;
  locationNote: string;
  healthPremiumCents: number;
  healthPlanName: string;
  matchUpToBps: number;
  matchRateBps: number;
  matchSummary: string;
  overtime: boolean;
  summary: string;
  tradeoffs: string[];
  letter: string[];
}

export const JOB_OFFERS: readonly JobOffer[] = [
  {
    id: "clinic-aide",
    employer: "Harborlight Community Clinic",
    title: "Patient Support Aide",
    pathway: "Immediate employment — healthcare support",
    hourlyWageCents: 1_750,
    hoursPerWeek: 40,
    payFrequency: "biweekly",
    schedule: "Weekdays, 8:00 a.m. to 4:30 p.m.",
    locationNote: "On a city bus line. A car is optional.",
    healthPremiumCents: 8_800,
    healthPlanName: "Harborlight Basic Health",
    matchUpToBps: 400,
    matchRateBps: 5_000,
    matchSummary: "Matches 50% of the first 4% you contribute to a traditional 401(k).",
    overtime: false,
    summary: "The steadiest daytime schedule of the three example offers, with the lowest hourly pay.",
    tradeoffs: [
      "Bus-friendly daytime hours make a car optional.",
      "Hourly pay is the lowest of the three example offers.",
      "Health coverage is offered, and the employee premium still reduces take-home pay.",
      "Overtime is not part of this role.",
    ],
    letter: [
      "We are pleased to offer you the position of Patient Support Aide.",
      "Pay is $17.50 per hour for a 40-hour week, paid every other Friday by direct deposit.",
      "The clinic offers a health plan. Your premium is $88 per month if you enroll.",
      "You may contribute to a traditional 401(k). The clinic matches 50% of the first 4% of pay you contribute.",
      "This offer is a fictional classroom example, not a real job and not a verified workbook offer.",
    ],
  },
  {
    id: "parks-crew",
    employer: "Lakeshore Municipal Parks",
    title: "Parks Maintenance Crew",
    pathway: "Immediate employment — municipal crew",
    hourlyWageCents: 1_980,
    hoursPerWeek: 40,
    payFrequency: "semimonthly",
    schedule: "Weekdays, 7:00 a.m. to 3:30 p.m., outdoors.",
    locationNote: "You ride with a city crew. A personal car is optional.",
    healthPremiumCents: 12_400,
    healthPlanName: "City Employee Health",
    matchUpToBps: 300,
    matchRateBps: 10_000,
    matchSummary: "Matches 100% of the first 3% you contribute to a traditional retirement plan.",
    overtime: false,
    summary: "The highest base hourly pay of the three example offers. The work is physical and outside.",
    tradeoffs: [
      "Higher base pay than the clinic or warehouse examples.",
      "Pay arrives twice a month, not every other week, so no three-paycheck month.",
      "Weather is part of the job. Tools and a crew truck are provided.",
      "The health premium is the highest of the three example offers.",
    ],
    letter: [
      "Lakeshore Municipal Parks offers you a crew position for the coming year.",
      "Pay is $19.80 per hour for a 40-hour week, paid semimonthly on the 15th and the last day of the month.",
      "Employee health coverage is $124 per month if you enroll.",
      "The city matches 100% of the first 3% you contribute to the traditional retirement plan.",
      "This offer is a fictional classroom example, not a civil-service posting and not a verified workbook offer.",
    ],
  },
  {
    id: "warehouse-associate",
    employer: "Northline Distribution",
    title: "Warehouse Associate",
    pathway: "Immediate employment — logistics",
    hourlyWageCents: 1_860,
    hoursPerWeek: 40,
    payFrequency: "biweekly",
    schedule: "Evenings, four 10-hour shifts. Some Saturday overtime is offered.",
    locationNote: "Limited evening bus service. A car makes this job easier but is not required.",
    healthPremiumCents: 7_600,
    healthPlanName: "Northline High-Deductible Plan",
    matchUpToBps: 600,
    matchRateBps: 2_500,
    matchSummary: "Matches 25% of the first 6% you contribute to a traditional 401(k).",
    overtime: true,
    summary: "Middle hourly pay, the lowest health premium, and occasional paid overtime if you accept it.",
    tradeoffs: [
      "Evening shifts leave days free and make the bus less convenient.",
      "Overtime is paid at 1.5× when you accept a Saturday offer. It is not guaranteed.",
      "The health premium is lower, and the deductible in story events is less generous than the other plans.",
      "The retirement match is thinner than the clinic or city examples.",
    ],
    letter: [
      "Northline Distribution offers you a warehouse associate role on the evening shift.",
      "Pay is $18.60 per hour for a 40-hour week, paid every other Friday.",
      "Saturday overtime, when offered, is optional and paid at one and a half times your hourly rate.",
      "The high-deductible health plan premium is $76 per month if you enroll.",
      "This offer is a fictional classroom example, not a real warehouse posting and not a verified workbook offer.",
    ],
  },
] as const;

export function getJob(id: string): JobOffer {
  const job = JOB_OFFERS.find((item) => item.id === id);
  if (!job) throw new Error(`unknown job offer: ${id}`);
  return job;
}

export function annualRegularGrossCents(job: JobOffer): number {
  return job.hourlyWageCents * job.hoursPerWeek * 52;
}
