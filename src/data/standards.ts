/**
 * Jump$tart / CEE National Standards for Personal Financial Education domains,
 * plus the VividLessons units used to pace this course.
 * Tags describe alignment. They are not a claim that every indicator in the
 * full standards document is taught or scored in this version.
 */

export const STANDARDS_SOURCE =
  "Jump$tart Coalition and Council for Economic Education National Standards for Personal Financial Education";

export const STANDARD_DOMAINS = [
  { id: "earning", label: "Earning Income" },
  { id: "spending", label: "Spending" },
  { id: "saving", label: "Saving" },
  { id: "credit", label: "Managing Credit" },
  { id: "risk", label: "Managing Risk" },
  { id: "investing", label: "Investing" },
] as const;

export type StandardId = (typeof STANDARD_DOMAINS)[number]["id"];

export const CURRICULUM_UNITS = [
  { id: "paychecks-taxes", label: "Paychecks and taxes" },
  { id: "banking-fees", label: "Banking and fees" },
  { id: "budgeting-inflation", label: "Budgeting and inflation" },
  { id: "housing", label: "Housing and roommates" },
  { id: "transportation", label: "Transportation and car repairs" },
  { id: "credit-debt", label: "Credit and debt traps" },
  { id: "insurance", label: "Insurance and deductibles" },
  { id: "emergency-fund", label: "Emergency funds" },
  { id: "consumer-protection", label: "Consumer protection and scams" },
  { id: "subscriptions", label: "Subscriptions" },
  { id: "career-income", label: "Career and income growth" },
] as const;

export type CurriculumUnit = (typeof CURRICULUM_UNITS)[number]["id"];

export interface Alignment {
  unit: CurriculumUnit;
  standards: StandardId[];
}

export const COVERAGE_GAPS = [
  {
    id: "market-performance",
    domain: "investing" as const,
    title: "Market investing performance",
    status: "N/A" as const,
    note: "Retirement contributions and employer match are recorded. Market gains, losses, and fund prices are not. A percent on the Investing screen is not a return.",
  },
];

const EVENT_ALIGNMENT: Record<string, Alignment> = {
  "starter-kit": { unit: "budgeting-inflation", standards: ["spending", "saving"] },
  "packed-lunch": { unit: "budgeting-inflation", standards: ["spending"] },
  "phone-screen": { unit: "budgeting-inflation", standards: ["spending", "credit"] },
  "scam-text": { unit: "consumer-protection", standards: ["risk", "spending"] },
  "hours-cut": { unit: "paychecks-taxes", standards: ["earning", "spending"] },
  promotion: { unit: "career-income", standards: ["earning", "spending"] },
  "saturday-ot": { unit: "career-income", standards: ["earning"] },
  "rent-bump": { unit: "housing", standards: ["spending"] },
  "roommate-out": { unit: "housing", standards: ["spending", "risk"] },
  "family-tight": { unit: "housing", standards: ["spending", "earning"] },
  "urgent-care": { unit: "insurance", standards: ["risk"] },
  "transit-detour": { unit: "transportation", standards: ["spending"] },
  "car-battery": { unit: "transportation", standards: ["spending", "credit"] },
  "car-tires": { unit: "transportation", standards: ["spending", "credit"] },
  fender: { unit: "insurance", standards: ["risk"] },
  theft: { unit: "insurance", standards: ["risk", "spending"] },
  "side-gig": { unit: "career-income", standards: ["earning", "saving"] },
  "limit-up": { unit: "credit-debt", standards: ["credit"] },
  "bank-error": { unit: "banking-fees", standards: ["spending", "risk"] },
  "inflation-food": { unit: "budgeting-inflation", standards: ["spending"] },
  "lost-card": { unit: "consumer-protection", standards: ["credit", "risk"] },
  training: { unit: "career-income", standards: ["earning", "spending"] },
  wellness: { unit: "insurance", standards: ["risk", "earning"] },
  "sub-hike": { unit: "subscriptions", standards: ["spending"] },
  "holiday-trip": { unit: "budgeting-inflation", standards: ["spending", "saving"] },
  dental: { unit: "insurance", standards: ["risk"] },
  "utility-spike": { unit: "housing", standards: ["spending"] },
  "bonus-withholding": { unit: "paychecks-taxes", standards: ["earning", "saving"] },
  "tip-jar": { unit: "paychecks-taxes", standards: ["earning", "saving"] },
  "atm-fee": { unit: "banking-fees", standards: ["spending"] },
  "paper-fee": { unit: "banking-fees", standards: ["spending"] },
  "low-balance-fee": { unit: "banking-fees", standards: ["spending", "saving"] },
  "bonus-flyer": { unit: "banking-fees", standards: ["spending", "risk"] },
  "coffee-month": { unit: "budgeting-inflation", standards: ["spending"] },
  "sale-sign": { unit: "budgeting-inflation", standards: ["spending"] },
  "grocery-creep": { unit: "budgeting-inflation", standards: ["spending"] },
  "guest-couch": { unit: "housing", standards: ["spending"] },
  "used-dresser": { unit: "housing", standards: ["spending", "credit"] },
  "bike-tube": { unit: "transportation", standards: ["spending"] },
  "parking-ticket": { unit: "transportation", standards: ["spending"] },
  "oil-change": { unit: "transportation", standards: ["spending", "risk"] },
  "store-offer": { unit: "credit-debt", standards: ["credit", "spending"] },
  "cash-advance": { unit: "credit-debt", standards: ["credit"] },
  "zero-apr-pitch": { unit: "credit-debt", standards: ["credit", "spending"] },
  "ruined-coat": { unit: "insurance", standards: ["risk"] },
  "chip-windshield": { unit: "insurance", standards: ["risk"] },
  glasses: { unit: "emergency-fund", standards: ["saving", "spending"] },
  "pantry-outage": { unit: "emergency-fund", standards: ["saving", "spending"] },
  "sibling-ask": { unit: "emergency-fund", standards: ["saving", "spending"] },
  "kit-fee": { unit: "consumer-protection", standards: ["risk", "spending"] },
  "payment-app-request": { unit: "consumer-protection", standards: ["risk"] },
  "qr-meter": { unit: "consumer-protection", standards: ["risk", "spending"] },
  "warranty-pitch": { unit: "consumer-protection", standards: ["spending", "credit"] },
  "trial-trap": { unit: "subscriptions", standards: ["spending"] },
  "music-bundle": { unit: "subscriptions", standards: ["spending"] },
  "review-raise": { unit: "career-income", standards: ["earning"] },
  "match-choice": { unit: "career-income", standards: ["investing", "saving", "earning"] },
  "class-reimbursement": { unit: "career-income", standards: ["earning", "spending"] },
  "overtime-week": { unit: "career-income", standards: ["earning"] },
  "fund-flyer": { unit: "career-income", standards: ["investing", "saving", "risk"] },
};

const CHECKPOINT_ALIGNMENT: Record<string, Alignment> = {
  "fica-1000": { unit: "paychecks-taxes", standards: ["earning"] },
  "utilization-200": { unit: "credit-debt", standards: ["credit"] },
  "overdraft-meaning": { unit: "banking-fees", standards: ["spending"] },
  "emergency-3": { unit: "emergency-fund", standards: ["saving"] },
  "rent-percent": { unit: "housing", standards: ["spending"] },
  "card-interest-12": { unit: "credit-debt", standards: ["credit"] },
  "biweekly-count": { unit: "paychecks-taxes", standards: ["earning"] },
  "semimonthly-count": { unit: "paychecks-taxes", standards: ["earning"] },
  deductible: { unit: "insurance", standards: ["risk"] },
  "apy-meaning": { unit: "emergency-fund", standards: ["saving"] },
  "employer-match": { unit: "career-income", standards: ["investing", "earning"] },
};

export function eventAlignment(id: string): Alignment {
  const alignment = EVENT_ALIGNMENT[id];
  if (!alignment || alignment.standards.length === 0) {
    throw new Error(`event ${id} is missing a standards tag`);
  }
  return alignment;
}

export function checkpointAlignment(id: string): Alignment {
  const alignment = CHECKPOINT_ALIGNMENT[id];
  if (!alignment || alignment.standards.length === 0) {
    throw new Error(`checkpoint ${id} is missing a standards tag`);
  }
  return alignment;
}

export function alignmentIds(kind: "event" | "checkpoint"): string[] {
  return Object.keys(kind === "event" ? EVENT_ALIGNMENT : CHECKPOINT_ALIGNMENT);
}

export function annotateEvent<T extends { id: string }>(draft: T): T & Alignment {
  const alignment = eventAlignment(draft.id);
  return { ...draft, unit: alignment.unit, standards: [...alignment.standards] };
}

export function annotateCheckpoint<T extends { id: string }>(draft: T): T & Alignment {
  const alignment = checkpointAlignment(draft.id);
  return { ...draft, unit: alignment.unit, standards: [...alignment.standards] };
}

export function unitLabel(id: CurriculumUnit): string {
  return CURRICULUM_UNITS.find((unit) => unit.id === id)?.label ?? id;
}

export function standardLabel(id: StandardId): string {
  return STANDARD_DOMAINS.find((domain) => domain.id === id)?.label ?? id;
}
