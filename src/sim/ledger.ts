import { OVERDRAFT_FEE_CENTS, STARTING_SAVINGS_CENTS } from "../data/assumptions";
import type { AccountId, Bucket, GameState, LedgerEntry } from "./types";

export function balanceOf(state: Pick<GameState, "ledger">, account: AccountId, throughMonth?: number): number {
  return state.ledger.reduce((sum, entry) => {
    if (entry.account !== account) return sum;
    if (throughMonth !== undefined && entry.month > throughMonth) return sum;
    return sum + entry.amountCents;
  }, 0);
}

export function bucketTotal(buckets: Bucket[]): number {
  return buckets.reduce((sum, bucket) => sum + bucket.balanceCents, 0);
}

export function postEntry(state: GameState, entry: LedgerEntry): GameState {
  if (state.ledger.some((item) => item.id === entry.id)) return state;
  state.ledger.push(entry);
  return state;
}

export function sumCategory(state: GameState, account: AccountId, category: string, month: number): number {
  return state.ledger.reduce((sum, entry) => {
    if (entry.account !== account || entry.category !== category || entry.month !== month) return sum;
    return sum + entry.amountCents;
  }, 0);
}

/** Checking amount already sent to the card this month (positive number). */
export function cardPaymentsThisMonth(state: GameState, category: "card-payment" | "card-extra"): number {
  return -sumCategory(state, "checking", category, state.month);
}

export function overdraftFeesThisMonth(state: GameState): number {
  return state.ledger.filter(
    (entry) => entry.month === state.month && entry.category === "overdraft-fee" && entry.account === "checking",
  ).length;
}

export function addToBucket(buckets: Bucket[], id: Bucket["id"], amount: number): void {
  const bucket = buckets.find((item) => item.id === id);
  if (!bucket) return;
  bucket.balanceCents += amount;
}

export function reduceBuckets(buckets: Bucket[], amount: number): void {
  let left = amount;
  for (const id of ["unassigned", "future", "emergency"] as const) {
    const bucket = buckets.find((item) => item.id === id);
    if (!bucket || left <= 0) continue;
    const take = Math.min(bucket.balanceCents, left);
    bucket.balanceCents -= take;
    left -= take;
  }
  if (left !== 0) {
    throw new Error("savings buckets did not cover a savings debit");
  }
}

export function emptyBuckets(
  openingEmergency: number,
  openingFuture: number,
  futureName: string,
  emergencyTarget: number,
  futureTarget: number,
): Bucket[] {
  let future = Math.max(0, Math.min(STARTING_SAVINGS_CENTS, openingFuture));
  let emergency = Math.max(0, Math.min(STARTING_SAVINGS_CENTS - future, openingEmergency));
  const unassigned = STARTING_SAVINGS_CENTS - emergency - future;
  return [
    { id: "emergency", name: "Emergency Fund", targetCents: emergencyTarget, balanceCents: emergency },
    { id: "future", name: futureName || "Future Goal", targetCents: futureTarget, balanceCents: future },
    { id: "unassigned", name: "Unassigned savings", targetCents: 0, balanceCents: unassigned },
  ];
}

export interface DebitMeta {
  id: string;
  month: number;
  day: number;
  category: string;
  description: string;
  detail?: string;
  allowProtection: boolean;
  allowOverdraft: boolean;
}

export function tryDebit(state: GameState, amountCents: number, meta: DebitMeta): { ok: true } | { ok: false; message: string } {
  if (amountCents < 0) return { ok: false, message: "A payment cannot be negative." };
  if (amountCents === 0) return { ok: true };
  if (state.ledger.some((entry) => entry.id === meta.id)) return { ok: true };

  const checking = balanceOf(state, "checking");
  const savings = balanceOf(state, "savings");
  let protection = 0;
  if (checking < amountCents && meta.allowProtection && state.choices.overdraft && savings > 0) {
    protection = Math.min(savings, amountCents - checking);
  }
  if (checking + protection < amountCents && !(meta.allowOverdraft && state.choices.overdraft)) {
    return {
      ok: false,
      message: `Not enough in checking for ${meta.description}. Overdraft is off, so the payment was declined. Move money from savings or choose a smaller payment.`,
    };
  }

  if (protection > 0) {
    postEntry(state, {
      id: `${meta.id}:cover-savings`,
      month: meta.month,
      day: meta.day,
      account: "savings",
      amountCents: -protection,
      category: "transfer",
      description: "Overdraft protection from savings",
      detail: "Unassigned savings are used before a named goal. The emergency fund is last.",
    });
    postEntry(state, {
      id: `${meta.id}:cover-checking`,
      month: meta.month,
      day: meta.day,
      account: "checking",
      amountCents: protection,
      category: "transfer",
      description: "Overdraft protection from savings",
    });
    reduceBuckets(state.buckets, protection);
  }

  postEntry(state, {
    id: meta.id,
    month: meta.month,
    day: meta.day,
    account: "checking",
    amountCents: -amountCents,
    category: meta.category,
    description: meta.description,
    detail: meta.detail,
  });

  if (checking + protection < amountCents && overdraftFeesThisMonth(state) < 3) {
    postEntry(state, {
      id: `${meta.id}:fee`,
      month: meta.month,
      day: meta.day,
      account: "checking",
      amountCents: -OVERDRAFT_FEE_CENTS,
      category: "overdraft-fee",
      description: "Overdraft fee",
      detail: "VividBank classroom fee: $34 when a debit is paid and checking does not cover it. Up to 3 fees per month.",
    });
  }
  return { ok: true };
}
