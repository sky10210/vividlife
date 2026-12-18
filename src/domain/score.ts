/**
 * Educational Credit Score Estimate.
 *
 * This is a transparent classroom model on a 300–850 display scale.
 * It is not a FICO® score, not a VantageScore®, and not a prediction of any
 * real credit file. Factor weights are teaching weights:
 *   payment history 35%, utilization 30%, credit age 15%, recent activity 20%.
 * They are inspired by publicly described categories, not by a proprietary
 * formula. Credit age needs 24 months for a full mark, so a one-year
 * simulation cannot max that factor. That limit is intentional.
 */

export interface ScoreInput {
  hasCard: boolean;
  paymentsDue: number;
  paymentsOnTime: number;
  utilizationBps: number;
  monthsOpen: number;
  lateThisMonth: boolean;
  openedThisMonth: boolean;
}

export interface ScoreFactor {
  id: "paymentHistory" | "utilization" | "creditAge" | "recentActivity";
  label: string;
  weightPercent: number;
  ratio: number;
  rating: "Strong" | "Good" | "Fair" | "Needs work";
  detail: string;
}

export interface ScoreResult {
  score: number | null;
  factors: ScoreFactor[];
  disclaimer: string;
}

export const SCORE_DISCLAIMER =
  "Educational estimate — not a FICO® score or VantageScore®. Real scores use proprietary models and a full credit report. This number only reflects your choices inside VividLife.";

function rating(ratio: number): ScoreFactor["rating"] {
  if (ratio >= 0.85) return "Strong";
  if (ratio >= 0.65) return "Good";
  if (ratio >= 0.45) return "Fair";
  return "Needs work";
}

export function utilizationRatio(utilizationBps: number): { ratio: number; detail: string } {
  const pct = utilizationBps / 100;
  if (utilizationBps <= 0) {
    return { ratio: 0.95, detail: "No balance is carrying. In this model that is strong." };
  }
  if (utilizationBps <= 900) {
    return { ratio: 1, detail: `${pct.toFixed(0)}% of the limit is in use. Under 10% is the strongest band here.` };
  }
  if (utilizationBps <= 2900) {
    return { ratio: 0.84, detail: `${pct.toFixed(0)}% of the limit is in use. Under 30% stays in the good band.` };
  }
  if (utilizationBps <= 4900) {
    return { ratio: 0.55, detail: `${pct.toFixed(0)}% of the limit is in use. Crossing 30% lowers this factor.` };
  }
  if (utilizationBps <= 7400) {
    return { ratio: 0.32, detail: `${pct.toFixed(0)}% of the limit is in use. High balances cost this factor.` };
  }
  return { ratio: 0.12, detail: `${pct.toFixed(0)}% of the limit is in use. This band is the weakest.` };
}

export function educationalScore(input: ScoreInput): ScoreResult {
  if (!input.hasCard) {
    return {
      score: null,
      factors: [],
      disclaimer: SCORE_DISCLAIMER,
    };
  }

  const paymentRatio = input.paymentsDue <= 0 ? 0.9 : input.paymentsOnTime / input.paymentsDue;
  const paymentDetail =
    input.paymentsDue <= 0
      ? "No payment has been due yet, so this factor stays neutral-strong until the first statement."
      : `${input.paymentsOnTime} of ${input.paymentsDue} due payments were at least the minimum, and on time.`;

  const util = utilizationRatio(input.utilizationBps);
  const ageRatio = Math.min(1, Math.max(0, input.monthsOpen) / 24);
  const ageDetail = `The account has been open ${input.monthsOpen} month${input.monthsOpen === 1 ? "" : "s"}. This model needs 24 months for a full mark, so a new card cannot finish the year at the top of this factor.`;

  let recentRatio = input.monthsOpen <= 1 ? 0.62 : input.monthsOpen < 4 ? 0.75 : 0.95;
  let recentDetail =
    input.monthsOpen <= 1
      ? "Opening the account is recent activity, so this factor starts lower and can recover with quiet, on-time months."
      : "Recent months have no new account and no fresh late mark.";
  if (input.lateThisMonth) {
    recentRatio = Math.min(recentRatio, 0.28);
    recentDetail = "A late payment this month pulls recent activity down. On-time months can rebuild it.";
  } else if (input.openedThisMonth) {
    recentDetail = "The account was opened this month. One new account is enough to hold this factor down at the start.";
  }

  const factors: ScoreFactor[] = [
    {
      id: "paymentHistory",
      label: "Payment history",
      weightPercent: 35,
      ratio: paymentRatio,
      rating: rating(paymentRatio),
      detail: paymentDetail,
    },
    {
      id: "utilization",
      label: "Utilization",
      weightPercent: 30,
      ratio: util.ratio,
      rating: rating(util.ratio),
      detail: util.detail,
    },
    {
      id: "creditAge",
      label: "Credit age",
      weightPercent: 15,
      ratio: ageRatio,
      rating: rating(ageRatio),
      detail: ageDetail,
    },
    {
      id: "recentActivity",
      label: "Recent activity",
      weightPercent: 20,
      ratio: recentRatio,
      rating: rating(recentRatio),
      detail: recentDetail,
    },
  ];

  const weighted =
    paymentRatio * 0.35 + util.ratio * 0.3 + ageRatio * 0.15 + recentRatio * 0.2;
  const score = Math.min(850, Math.max(300, Math.round(300 + 550 * weighted)));
  return { score, factors, disclaimer: SCORE_DISCLAIMER };
}
