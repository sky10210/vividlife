import { educationalScore, type ScoreResult } from "../domain/score";
import { utilizationBps } from "../domain/creditMath";
import { balanceOf, bucketTotal } from "./ledger";
import type { GameState } from "./types";

export function netWorthCents(state: GameState): number {
  return (
    balanceOf(state, "checking") +
    balanceOf(state, "savings") +
    balanceOf(state, "retirement") +
    state.assets.securityDepositCents +
    state.assets.carValueCents -
    balanceOf(state, "credit") -
    (state.loan?.remainingCents ?? 0)
  );
}

export function liveScore(state: GameState): ScoreResult {
  if (!state.credit) return educationalScore({ hasCard: false, paymentsDue: 0, paymentsOnTime: 0, utilizationBps: 0, monthsOpen: 0, lateThisMonth: false, openedThisMonth: false });
  const paymentsDue = state.credit.onTimePayments + state.credit.latePayments;
  return educationalScore({
    hasCard: true,
    paymentsDue,
    paymentsOnTime: state.credit.onTimePayments,
    utilizationBps: utilizationBps(balanceOf(state, "credit"), state.credit.limitCents),
    monthsOpen: Math.max(1, state.month - state.credit.openedMonth + 1),
    lateThisMonth: state.credit.lateThisMonth,
    openedThisMonth: state.month === state.credit.openedMonth,
  });
}

export function mastery(state: GameState): { earned: number; max: number; percent: number } {
  let earned = 0;
  let max = 0;
  for (const progress of Object.values(state.checkpoints)) {
    if (!progress.mainDone && progress.mainAttempts === 0 && !progress.challengeAsked) continue;
    if (progress.mainDone || progress.mainAttempts > 0) {
      earned += progress.mainPoints;
      max += 10;
    }
    if (progress.challengeAsked) {
      earned += progress.challengePoints;
      max += 10;
    }
  }
  const percent = max === 0 ? 0 : Math.round((earned * 1000) / max) / 10;
  return { earned, max, percent };
}

export function achievementFor(percent: number): string {
  if (percent >= 90) return "Distinction";
  if (percent >= 80) return "Proficient";
  if (percent >= 70) return "Developing";
  return "Foundation";
}

const NOT_EXPENSES = new Set([
  "transfer",
  "card-payment",
  "card-extra",
  "opening",
  "payroll",
  "income",
  "interest-income",
  "deposit",
  "down-payment",
]);

export function isCashExpense(category: string, amountCents: number, account: string): boolean {
  if (account === "checking" && amountCents < 0 && !NOT_EXPENSES.has(category)) return true;
  if (account === "credit" && amountCents > 0 && category !== "interest" && category !== "card-payment" && category !== "card-extra") return true;
  return false;
}

export function spendingByCategory(state: GameState, month?: number): { category: string; cents: number }[] {
  const totals = new Map<string, number>();
  for (const entry of state.ledger) {
    if (month !== undefined && entry.month !== month) continue;
    if (!isCashExpense(entry.category, entry.amountCents, entry.account)) continue;
    const amount = Math.abs(entry.amountCents);
    totals.set(entry.category, (totals.get(entry.category) ?? 0) + amount);
  }
  return [...totals.entries()]
    .map(([category, cents]) => ({ category, cents }))
    .sort((a, b) => b.cents - a.cents);
}

export function ledgerIntegrity(state: GameState): string[] {
  const problems: string[] = [];
  const ids = new Set<string>();
  for (const entry of state.ledger) {
    if (ids.has(entry.id)) problems.push(`duplicate ledger id ${entry.id}`);
    ids.add(entry.id);
    if (!Number.isInteger(entry.amountCents)) problems.push(`non-integer amount ${entry.id}`);
  }
  if (bucketTotal(state.buckets) !== balanceOf(state, "savings")) {
    problems.push(`bucket sum ${bucketTotal(state.buckets)} != savings ${balanceOf(state, "savings")}`);
  }
  if (state.loan) {
    const expected = state.loan.originalCents - state.loan.principalPaidCents;
    if (expected !== state.loan.remainingCents) {
      problems.push(`loan remaining ${state.loan.remainingCents} != ${expected}`);
    }
    if (state.loan.remainingCents < 0) problems.push("negative loan");
  }
  if (balanceOf(state, "credit") < 0) problems.push("credit balance went negative");
  if (balanceOf(state, "savings") < 0) problems.push("savings went negative");
  if (state.assets.carValueCents < 0) problems.push("negative car");
  for (const bucket of state.buckets) {
    if (bucket.balanceCents < 0) problems.push(`negative bucket ${bucket.id}`);
  }
  return problems;
}
