import { CHECKPOINTS } from "../data/checkpoints";
import { getEvent } from "../data/events";
import { minimumPaymentCents } from "../domain/creditMath";
import { createGame, reduce, visibleOptions, type Action } from "../sim/game";
import { cardPaymentsThisMonth } from "../sim/ledger";
import type { Choices, GameState, PlanState, Profile } from "../sim/types";

export type SamplePolicy = "careful" | "risky" | "mixed";

export function playSample(profile: Profile, choices: Choices, policy: SamplePolicy, untilMonth?: number): GameState {
  const created = createGame({ profile, choices, now: "2026-09-01T14:00:00.000Z" });
  if (!created.ok) throw new Error(created.message);
  let state = created.state;
  for (let guard = 0; guard < 900 && state.phase !== "complete"; guard += 1) {
    if (untilMonth && state.month >= untilMonth && state.phase === "paycheck") return state;
    const action = nextAction(state, policy);
    const next = reduce(state, action);
    if (next.notice && next.phase === state.phase) {
      const retried = reduce(state, fallbackAction(state, policy));
      if (retried.notice && retried.phase === state.phase && retried.ledger.length === state.ledger.length) {
        throw new Error(`stuck ${profile.firstName} ${state.month} ${state.phase}: ${retried.notice}`);
      }
      state = retried;
    } else {
      state = next;
    }
  }
  if (state.phase !== "complete" && !untilMonth) throw new Error(`${profile.firstName} did not finish the year`);
  return state;
}

function correctAnswer(state: GameState, which: "right" | "wrong"): string {
  const progress = state.checkpoints[state.activeCheckpointId ?? ""];
  const def = CHECKPOINTS.find((item) => item.id === state.activeCheckpointId);
  const question = progress?.mainDone && progress.challengeAsked ? def?.challenge : def?.main;
  if (!question) throw new Error("missing question");
  if (question.kind === "numeric") return which === "right" ? String(question.answer) : "1";
  const option = question.options?.find((item) => (which === "right" ? item.correct : !item.correct));
  if (!option) throw new Error("missing option");
  return option.id;
}

function eventChoice(state: GameState, policy: SamplePolicy): string {
  const event = getEvent(state.currentEventId ?? "");
  const options = visibleOptions(event, state);
  if (policy === "careful" || policy === "mixed") {
    return (options.find((option) => option.tag === "prudent") ?? options.find((option) => option.tag === "balanced") ?? options[0]).id;
  }
  const ranked = [...options].sort((a, b) => optionCost(b) - optionCost(a));
  return (options.find((option) => option.tag === "costly") ?? ranked[0]).id;
}

function optionCost(option: ReturnType<typeof visibleOptions>[number]): number {
  return option.effects.reduce((sum, effect) => {
    if (effect.type === "spend" || effect.type === "queueBill") return sum + effect.cents;
    if (effect.type === "claim") return sum + effect.lossCents;
    return sum;
  }, 0);
}

function planFor(policy: SamplePolicy, state: GameState): PlanState {
  const risky = policy === "risky";
  return {
    grocery: risky ? "flexible" : "thrifty",
    groceryOnCard: risky && Boolean(state.credit),
    subscriptions: {
      stream: risky && !state.adjustments.streamLockedOff,
      music: risky,
      gym: risky,
    },
    savingsCents: risky ? 0 : 10_000,
    savingsBucket: "emergency",
    optionalPurchaseId: risky ? "sneakers" : null,
  };
}

function nextAction(state: GameState, policy: SamplePolicy): Action {
  if (state.phase === "paycheck") return { type: "ack_pay" };
  if (state.phase === "bills") {
    const unpaid = state.bills.find((bill) => bill.status === "due" && bill.kind !== "card");
    if (unpaid) return { type: "pay_bill", billId: unpaid.id };
    const card = state.bills.find((bill) => bill.kind === "card");
    if (card && state.credit) {
      const target = policy === "risky" ? minimumPaymentCents(state.credit.statementDueCents) : state.credit.statementDueCents;
      if (cardPaymentsThisMonth(state, "card-payment") !== target) {
        return { type: "set_card_payment", amountCents: target };
      }
    }
    return { type: "confirm_bills", acceptShortfalls: false };
  }
  if (state.phase === "plan") return { type: "confirm_plan", plan: planFor(policy, state) };
  if (state.phase === "event") return { type: "resolve_event", optionId: eventChoice(state, policy) };
  if (state.phase === "checkpoint") {
    const progress = state.checkpoints[state.activeCheckpointId ?? ""];
    if (progress?.readyToContinue) return { type: "ack_checkpoint" };
    return { type: "answer_checkpoint", value: correctAnswer(state, policy === "risky" || policy === "mixed" ? "wrong" : "right") };
  }
  return { type: "confirm_statement" };
}

function fallbackAction(state: GameState, policy: SamplePolicy): Action {
  if (state.phase === "plan") {
    return { type: "confirm_plan", plan: { ...planFor(policy, state), savingsCents: 0, optionalPurchaseId: null, groceryOnCard: false } };
  }
  if (state.phase === "bills") return { type: "confirm_bills", acceptShortfalls: true };
  return nextAction(state, "careful");
}
