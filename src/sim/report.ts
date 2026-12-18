import { formatMoney } from "../domain/money";
import { STARTING_CHECKING_CENTS, STARTING_SAVINGS_CENTS } from "../data/assumptions";
import { getHousing } from "../data/housing";
import { getJob } from "../data/jobOffers";
import type { CurriculumUnit, StandardId } from "../data/standards";
import { balanceOf } from "./ledger";
import { pathScore } from "../learn/progress";
import { achievementFor, mastery, netWorthCents, spendingByCategory } from "./selectors";
import type { GameState } from "./types";

export interface ReportInsight {
  text: string;
  unit: CurriculumUnit;
  standards: StandardId[];
}

export interface FinancialReport {
  learner: string;
  classBlock: string;
  mode: string;
  seed: string;
  monthsCompleted: number;
  startingNetWorthCents: number;
  endingNetWorthCents: number;
  grossPayCents: number;
  netPayCents: number;
  taxesAndDeductionsCents: number;
  otherIncomeCents: number;
  cashSpentCents: number;
  savingsInterestCents: number;
  cardInterestCents: number;
  loanInterestCents: number;
  interestEarnedCents: number;
  interestPaidCents: number;
  outstandingDebtCents: number;
  emergencySavingsCents: number;
  retirementContributionsCents: number;
  savingsRateBps: number;
  creditScore: number | null;
  scoreHistory: { month: number; score: number | null }[];
  netWorthHistory: { month: number; netWorthCents: number }[];
  spending: { category: string; cents: number }[];
  decisions: GameState["decisions"];
  masteryEarned: number;
  masteryMax: number;
  masteryPercent: number;
  achievement: string;
  recommendations: ReportInsight[];
  investmentNote: ReportInsight;
  scoreDisclaimer: string;
}

export function buildReport(state: GameState): FinancialReport {
  const stubs = state.paystubs;
  const grossPayCents = stubs.reduce((sum, stub) => sum + stub.grossCents, 0);
  const netPayCents = stubs.reduce((sum, stub) => sum + stub.netCents, 0);
  const taxesAndDeductionsCents = stubs.reduce(
    (sum, stub) =>
      sum + stub.federalCents + stub.stateCents + stub.socialSecurityCents + stub.medicareCents + stub.healthCents + stub.retirementCents,
    0,
  );
  const otherIncomeCents = state.ledger
    .filter((entry) => entry.account === "checking" && entry.amountCents > 0 && entry.category === "income")
    .reduce((sum, entry) => sum + entry.amountCents, 0);
  const spending = spendingByCategory(state);
  const cashSpentCents = spending.reduce((sum, item) => sum + item.cents, 0);
  const savingsInterestCents = state.snapshots.reduce((sum, snap) => sum + snap.savingsInterestCents, 0);
  const cardInterestCents = state.credit?.lifetimeInterestCents ?? 0;
  const loanInterestCents = state.loan?.interestPaidCents ?? 0;
  const emergency = state.buckets.find((bucket) => bucket.id === "emergency")?.balanceCents ?? 0;
  const debt = balanceOf(state, "credit") + (state.loan?.remainingCents ?? 0);
  const transferredToSavings = state.ledger
    .filter((entry) => entry.account === "savings" && entry.category === "transfer" && entry.amountCents > 0)
    .reduce((sum, entry) => sum + entry.amountCents, 0);
  const savingsRateBps = netPayCents > 0 ? Math.round((transferredToSavings * 10_000) / netPayCents) : 0;
  const scorecard = mastery(state);
  const categories = pathScore(state);
  const pathCertificate = state.phase !== "complete" && Boolean(state.certificateId) && categories.max > 0;
  const percent = pathCertificate
    ? categories.percent
    : state.phase === "complete" && state.masteryMax > 0
      ? Math.round((state.masteryEarned * 1000) / state.masteryMax) / 10
      : scorecard.percent;
  const earned = pathCertificate ? categories.earned : state.phase === "complete" ? state.masteryEarned : scorecard.earned;
  const max = pathCertificate ? categories.max : state.phase === "complete" ? state.masteryMax : scorecard.max;

  return {
    learner: `${state.profile.firstName} ${state.profile.lastName}`,
    classBlock: state.profile.classBlock,
    mode: state.profile.mode,
    seed: state.profile.seed,
    monthsCompleted: state.snapshots.length,
    startingNetWorthCents: openingNetWorthCents(state),
    endingNetWorthCents: netWorthCents(state),
    grossPayCents,
    netPayCents,
    taxesAndDeductionsCents,
    otherIncomeCents,
    cashSpentCents,
    savingsInterestCents,
    cardInterestCents,
    loanInterestCents,
    interestEarnedCents: savingsInterestCents,
    interestPaidCents: cardInterestCents + loanInterestCents,
    outstandingDebtCents: debt,
    emergencySavingsCents: emergency,
    retirementContributionsCents: balanceOf(state, "retirement"),
    savingsRateBps,
    creditScore: state.snapshots.at(-1)?.score ?? null,
    scoreHistory: state.snapshots.map((snap) => ({ month: snap.month, score: snap.score })),
    netWorthHistory: state.snapshots.map((snap) => ({ month: snap.month, netWorthCents: snap.netWorthCents })),
    spending,
    decisions: state.decisions,
    masteryEarned: earned,
    masteryMax: max,
    masteryPercent: percent,
    achievement: state.achievement ?? achievementFor(percent),
    recommendations: recommendations(state, emergency, debt),
    investmentNote: {
      text: "Investment performance: not applicable. This version does not model market gains or losses. The retirement balance is contributions plus employer match only. No return shown here is a guarantee.",
      unit: "career-income",
      standards: ["investing"],
    },
    scoreDisclaimer:
      "Educational estimate — not a FICO® score or VantageScore®. The achievement level is the checkpoint score, not fictional wealth.",
  };
}

export function openingNetWorthCents(state: GameState): number {
  const fees = state.ledger
    .filter((entry) => entry.id.startsWith("open:") && entry.category === "overdraft-fee")
    .reduce((sum, entry) => sum + entry.amountCents, 0);
  return STARTING_CHECKING_CENTS + STARTING_SAVINGS_CENTS + fees;
}

function recommendations(state: GameState, emergency: number, debt: number): ReportInsight[] {
  const notes: ReportInsight[] = [];
  const housing = getHousing(state.choices.housingId);
  const essentials = housing.rentCents + housing.utilitiesCents + 4_800 + 8_000;
  if (emergency < essentials) {
    notes.push({
      text: `Emergency savings are ${formatMoney(emergency)}. One month of a few essentials at your current home is about ${formatMoney(essentials)}. A next step is to name a monthly transfer you can keep.`,
      unit: "emergency-fund",
      standards: ["saving"],
    });
  } else {
    notes.push({
      text: "You kept an emergency bucket that covers about a month of basic bills. That is a real buffer. The grade does not award points for the dollar amount.",
      unit: "emergency-fund",
      standards: ["saving"],
    });
  }
  if (state.credit && state.credit.latePayments > 0) {
    notes.push({
      text: "At least one card payment missed the minimum. A standing minimum payment, made before the due date, protects the payment-history factor in this model.",
      unit: "credit-debt",
      standards: ["credit"],
    });
  } else if (state.credit && state.credit.lifetimeInterestCents === 0) {
    notes.push({
      text: "Card interest stayed at $0. In this model that happens when each statement is paid in full. The grace period is the reason.",
      unit: "credit-debt",
      standards: ["credit"],
    });
  } else if (state.credit && state.credit.lifetimeInterestCents > 0) {
    notes.push({
      text: `The learning card charged ${formatMoney(state.credit.lifetimeInterestCents)} in interest. Paying more than the minimum, earlier, is the lever that changes that number.`,
      unit: "credit-debt",
      standards: ["credit"],
    });
  } else {
    notes.push({
      text: "You finished without a credit card. That avoids interest. It also means this educational score has nothing to measure until an account is open.",
      unit: "credit-debt",
      standards: ["credit"],
    });
  }
  const utilization = state.credit && state.credit.limitCents > 0 ? balanceOf(state, "credit") / state.credit.limitCents : 0;
  if (utilization > 0.3) {
    notes.push({
      text: "The card balance is above 30% of the limit. In this classroom model that lowers the utilization factor even when payments are on time.",
      unit: "credit-debt",
      standards: ["credit"],
    });
  }
  const overdrafts = state.ledger.filter((entry) => entry.category === "overdraft-fee").length;
  if (overdrafts > 0) {
    notes.push({
      text: `Checking paid ${overdrafts} overdraft fee${overdrafts === 1 ? "" : "s"}. A small buffer in checking is usually cheaper than the $34 classroom fee.`,
      unit: "banking-fees",
      standards: ["spending"],
    });
  }
  if (debt === 0) {
    notes.push({
      text: "You ended without a card balance or an auto loan. That is one outcome, not a higher score.",
      unit: "credit-debt",
      standards: ["credit"],
    });
  }
  notes.push({
    text: `${getJob(state.choices.jobId).title} was a starting point, not a verdict. The checkpoint score is what this certificate records.`,
    unit: "career-income",
    standards: ["earning"],
  });
  return notes.slice(0, 5);
}
