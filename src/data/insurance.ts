import type { CoverageTerms } from "../domain/coverage";

/**
 * Fictional VividCover quotes.
 * PLACEHOLDER — not workbook-verified premiums.
 * Auto coverage is offered only when the student chooses a car.
 * Health comes from the job; declining it removes the premium and the copay.
 */

export interface RentersPlan {
  id: "none" | "basic" | "broader";
  name: string;
  premiumCents: number;
  deductibleCents: number;
  limitCents: number;
  summary: string;
}

export const RENTERS_PLANS: readonly RentersPlan[] = [
  {
    id: "none",
    name: "No renters policy",
    premiumCents: 0,
    deductibleCents: 0,
    limitCents: 0,
    summary: "You keep the premium. A theft or damage event is paid entirely by you.",
  },
  {
    id: "basic",
    name: "VividCover Basic Renters",
    premiumCents: 1_800,
    deductibleCents: 50_000,
    limitCents: 2_000_000,
    summary: "$18 per month. $500 deductible. Up to $20,000 for covered belongings.",
  },
  {
    id: "broader",
    name: "VividCover Broader Renters",
    premiumCents: 3_200,
    deductibleCents: 25_000,
    limitCents: 4_000_000,
    summary: "$32 per month. $250 deductible. Up to $40,000 for covered belongings.",
  },
];

export interface AutoPlan {
  id: "liability" | "full";
  name: string;
  premiumCents: number;
  collision: CoverageTerms | null;
  summary: string;
}

export const AUTO_PLANS: readonly AutoPlan[] = [
  {
    id: "liability",
    name: "Liability only",
    premiumCents: 11_000,
    collision: null,
    summary: "$110 per month. Pays other people when you cause a crash. Does not pay to repair your own car.",
  },
  {
    id: "full",
    name: "Liability plus collision",
    premiumCents: 17_500,
    collision: { deductibleCents: 50_000, limitCents: 2_000_000 },
    summary: "$175 per month. Includes collision on your car after a $500 deductible, up to a $20,000 classroom limit.",
  },
];

export function rentersCoverage(id: RentersPlan["id"]): CoverageTerms | null {
  if (id === "none") return null;
  const plan = RENTERS_PLANS.find((item) => item.id === id);
  if (!plan) return null;
  return { deductibleCents: plan.deductibleCents, limitCents: plan.limitCents };
}

export function autoCollisionCoverage(id: AutoPlan["id"] | "none"): CoverageTerms | null {
  if (id === "none") return null;
  const plan = AUTO_PLANS.find((item) => item.id === id);
  return plan?.collision ?? null;
}

/** Copay when the job health plan is on. Full billed amount is used when it is off. */
export const HEALTH_COPAY_CENTS = 4_500;
