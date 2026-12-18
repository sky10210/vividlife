import { describe, expect, it } from "vitest";
import { CHECKPOINTS } from "../data/checkpoints";
import { LIFE_EVENTS, getEvent } from "../data/events";
import { CARD_LATE_FEE_CENTS, cardInterestCents, minimumPaymentCents } from "../domain/creditMath";
import { biweeklyPaydatesInMonth } from "../domain/calendar";
import { createGame, forceEvent, lifeContext, reduce, visibleOptions, type Action } from "./game";
import { balanceOf, bucketTotal, cardPaymentsThisMonth } from "./ledger";
import { buildRegularPaychecks } from "./payrollBuild";
import { exportSave, importSave } from "./save";
import { ledgerIntegrity, netWorthCents } from "./selectors";
import { openingNetWorthCents } from "./report";
import type { Choices, GameState, PlanState } from "./types";

function choices(overrides: Partial<Choices> = {}): Choices {
  return {
    jobId: "parks-crew",
    housingId: "maple-share",
    transportId: "city-transit",
    healthEnrolled: true,
    retirementBps: 0,
    overdraft: true,
    card: true,
    renters: "basic",
    auto: "none",
    futureGoalName: "Training",
    emergencyTargetCents: 100_000,
    futureTargetCents: 50_000,
    openingEmergencyCents: 20_000,
    openingFutureCents: 0,
    ...overrides,
  };
}

function start(seed: string, mode: GameState["profile"]["mode"], overrides: Partial<Choices> = {}): GameState {
  const created = createGame({
    profile: { firstName: "Demo", lastName: "Student", classBlock: "Block 2", seed, mode },
    choices: choices(overrides),
    now: "2026-09-01T14:00:00.000Z",
  });
  if (!created.ok) throw new Error(created.message);
  return created.state;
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

function eventChoice(state: GameState, policy: "careful" | "risky"): string {
  const event = getEvent(state.currentEventId ?? "");
  const options = visibleOptions(event, state);
  if (policy === "careful") {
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

function planFor(policy: "careful" | "risky", state: GameState): PlanState {
  return {
    grocery: policy === "careful" ? "thrifty" : "flexible",
    groceryOnCard: policy === "risky" && Boolean(state.credit),
    subscriptions: {
      stream: policy === "risky" && !state.adjustments.streamLockedOff,
      music: policy === "risky",
      gym: policy === "risky",
    },
    savingsCents: policy === "careful" ? 10_000 : 0,
    savingsBucket: "emergency",
    optionalPurchaseId: policy === "risky" ? "sneakers" : null,
  };
}

function drive(seed: string, policy: "careful" | "risky", overrides: Partial<Choices> = {}, mode: GameState["profile"]["mode"] = "standard"): GameState {
  let state = start(seed, mode, overrides);
  for (let guard = 0; guard < 800 && state.phase !== "complete"; guard += 1) {
    const action = nextAction(state, policy);
    const next = reduce(state, action);
    if (next.notice && next.phase === state.phase) {
      const fallback = fallbackAction(state, policy);
      const retried = reduce(state, fallback);
      if (retried.notice && retried.phase === state.phase && retried.ledger.length === state.ledger.length) {
        throw new Error(`stuck ${state.month} ${state.phase}: ${retried.notice}`);
      }
      state = retried;
    } else {
      state = next;
    }
  }
  if (state.phase !== "complete") throw new Error("year did not finish");
  return state;
}

function nextAction(state: GameState, policy: "careful" | "risky"): Action {
  if (state.phase === "paycheck") return { type: "ack_pay" };
  if (state.phase === "bills") {
    const unpaid = state.bills.find((bill) => bill.status === "due" && bill.kind !== "card");
    if (unpaid) return { type: "pay_bill", billId: unpaid.id };
    const card = state.bills.find((bill) => bill.kind === "card");
    if (card && state.credit) {
      const target = policy === "careful" ? state.credit.statementDueCents : minimumPaymentCents(state.credit.statementDueCents);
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
    return { type: "answer_checkpoint", value: correctAnswer(state, policy === "careful" ? "right" : "wrong") };
  }
  return { type: "confirm_statement" };
}

function fallbackAction(state: GameState, policy: "careful" | "risky"): Action {
  if (state.phase === "plan") return { type: "confirm_plan", plan: { ...planFor(policy, state), savingsCents: 0, optionalPurchaseId: null, groceryOnCard: false } };
  if (state.phase === "bills") return { type: "confirm_bills", acceptShortfalls: true };
  return nextAction(state, "careful");
}

describe("12-month simulation", () => {
  it("keeps the ledger, buckets, and loan in agreement for a careful year", () => {
    const state = drive("classroom-seed", "careful");
    expect(state.snapshots).toHaveLength(12);
    expect(ledgerIntegrity(state)).toEqual([]);
    expect(bucketTotal(state.buckets)).toBe(balanceOf(state, "savings"));
    expect(state.certificateId).toMatch(/^VL-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
    expect(state.achievement).toBe("Distinction");
    expect(state.masteryEarned).toBe(state.masteryMax);
    expect(state.credit?.latePayments).toBe(0);
    expect(state.credit?.lifetimeInterestCents).toBe(0);
    for (const snap of state.snapshots) {
      if (snap.score !== null) {
        expect(snap.score).toBeGreaterThanOrEqual(300);
        expect(snap.score).toBeLessThanOrEqual(850);
      }
    }
  });

  it("replays the same seed identically and a different seed can change events", () => {
    const first = drive("replay-seed", "careful");
    const second = drive("replay-seed", "careful");
    expect(second.ledger).toEqual(first.ledger);
    expect(second.eventsSeen).toEqual(first.eventsSeen);
    expect(second.snapshots).toEqual(first.snapshots);
    expect(second.certificateId).toBe(first.certificateId);
    const seen = new Set<string>();
    for (const seed of ["alpha", "bravo", "cedar", "delta", "ember"]) {
      seen.add(drive(seed, "careful").eventsSeen.join("|"));
    }
    expect(seen.size).toBeGreaterThan(1);
  });

  it("finishes a tight year without breaking the ledger", () => {
    const state = drive("tight-seed", "risky", {
      jobId: "clinic-aide",
      housingId: "oak-studio",
      transportId: "used-car",
      healthEnrolled: false,
      card: true,
      renters: "none",
      auto: "liability",
      overdraft: true,
    });
    expect(state.phase).toBe("complete");
    expect(ledgerIntegrity(state)).toEqual([]);
    expect(state.achievement).toBe("Foundation");
    expect(state.masteryEarned).toBe(0);
  });

  it("does not give car repairs to a student without a car", () => {
    const state = drive("no-car-seed", "careful", { transportId: "bike-walk" });
    for (const id of state.eventsSeen) {
      expect(getEvent(id).requires?.car).not.toBe(true);
    }
    expect(state.eventsSeen.length).toBeGreaterThan(5);
  });

  it("round-trips a mid-year save code", () => {
    let state = start("save-seed", "guided");
    state = reduce(state, { type: "ack_pay" });
    const code = exportSave(state);
    const restored = importSave(code);
    expect(restored.ledger).toEqual(state.ledger);
    expect(restored.profile).toEqual(state.profile);
    expect(exportSave(restored)).toBe(code);
    const again = reduce(restored, { type: "ack_pay" });
    expect(again.phase).toBe("bills");
  });
});

describe("paycheck schedule inside the year", () => {
  it("deposits three biweekly checks in January and two semimonthly checks every month", () => {
    const january = buildRegularPaychecks({
      jobId: "clinic-aide",
      month: 1,
      hourlyDeltaCents: 0,
      healthEnrolled: true,
      retirementBps: 0,
      hoursFactorBps: 10_000,
      priorStubs: [],
    });
    expect(january).toHaveLength(biweeklyPaydatesInMonth(1).length);
    expect(january).toHaveLength(3);
    let prior = january;
    let gross = january.reduce((sum, stub) => sum + stub.grossCents, 0);
    for (let month = 2; month <= 12; month += 1) {
      const stubs = buildRegularPaychecks({
        jobId: "clinic-aide",
        month,
        hourlyDeltaCents: 0,
        healthEnrolled: true,
        retirementBps: 0,
        hoursFactorBps: 10_000,
        priorStubs: prior,
      });
      prior = [...prior, ...stubs];
      gross += stubs.reduce((sum, stub) => sum + stub.grossCents, 0);
      for (const stub of stubs) {
        expect(stub.grossCents).toBe(
          stub.netCents + stub.federalCents + stub.stateCents + stub.socialSecurityCents + stub.medicareCents + stub.healthCents + stub.retirementCents,
        );
      }
    }
    expect(prior).toHaveLength(26);
    expect(gross).toBe(1_750 * 40 * 52);
  });
});

describe("credit card consequences", () => {
  it("posts a late fee and interest when the statement is not paid", () => {
    let state = start("card-seed", "standard");
    state = reduce(state, { type: "ack_pay" });
    for (const bill of state.bills) {
      if (bill.kind !== "card" && bill.status === "due") state = reduce(state, { type: "pay_bill", billId: bill.id });
    }
    state = reduce(state, { type: "confirm_bills", acceptShortfalls: false });
    state = reduce(state, {
      type: "confirm_plan",
      plan: { grocery: "typical", groceryOnCard: true, subscriptions: { stream: false, music: false, gym: false }, savingsCents: 0, savingsBucket: "emergency", optionalPurchaseId: null },
    });
    while (state.phase === "event") {
      state = reduce(state, { type: "resolve_event", optionId: eventChoice(state, "careful") });
    }
    while (state.phase === "checkpoint") {
      const progress = state.checkpoints[state.activeCheckpointId ?? ""];
      state = reduce(state, progress?.readyToContinue ? { type: "ack_checkpoint" } : { type: "answer_checkpoint", value: correctAnswer(state, "right") });
    }
    const charged = balanceOf(state, "credit");
    expect(charged).toBeGreaterThan(0);
    state = reduce(state, { type: "confirm_statement" });
    expect(state.month).toBe(2);
    expect(state.credit?.statementDueCents).toBe(charged);
    state = reduce(state, { type: "ack_pay" });
    state = reduce(state, { type: "set_card_payment", amountCents: 0 });
    state = reduce(state, { type: "confirm_bills", acceptShortfalls: true });
    expect(state.ledger.some((entry) => entry.id === "m2:card-late" && entry.amountCents === CARD_LATE_FEE_CENTS)).toBe(true);
    while (state.phase !== "statement") {
      if (state.phase === "plan") {
        state = reduce(state, { type: "confirm_plan", plan: planFor("careful", state) });
      } else if (state.phase === "event") {
        state = reduce(state, { type: "resolve_event", optionId: eventChoice(state, "careful") });
      } else if (state.phase === "checkpoint") {
        const progress = state.checkpoints[state.activeCheckpointId ?? ""];
        state = reduce(state, progress?.readyToContinue ? { type: "ack_checkpoint" } : { type: "answer_checkpoint", value: correctAnswer(state, "right") });
      } else break;
    }
    state = reduce(state, { type: "confirm_statement" });
    const interest = cardInterestCents(charged, state.credit?.aprBps ?? 0);
    expect(state.ledger.some((entry) => entry.id === "m2:card-interest" && entry.amountCents === interest)).toBe(true);
    expect(state.credit?.latePayments).toBe(1);
    expect(ledgerIntegrity(state)).toEqual([]);
  });
});

describe("context and overdraft", () => {
  it("makes collision coverage change the student's share of a dent", () => {
    const bareStart = start("claim-seed", "standard", { transportId: "used-car", auto: "liability", housingId: "family-home" });
    bareStart.month = 4;
    const bare = forceEvent(bareStart, "fender");
    const bareResolved = reduce(bare, { type: "resolve_event", optionId: "claim" });
    expect(bareResolved.claims[0]?.studentPaysCents).toBe(110_000);
    expect(bareResolved.claims[0]?.insurancePaysCents).toBe(0);

    const coveredStart = start("claim-seed", "standard", { transportId: "used-car", auto: "full", housingId: "family-home" });
    coveredStart.month = 4;
    const covered = forceEvent(coveredStart, "fender");
    const coveredResolved = reduce(covered, { type: "resolve_event", optionId: "claim" });
    expect(coveredResolved.claims[0]?.studentPaysCents).toBe(50_000);
    expect(coveredResolved.claims[0]?.insurancePaysCents).toBe(60_000);
    expect(lifeContext(covered).hasCar).toBe(true);
  });

  it("refuses a car down payment that checking cannot cover when overdraft is off", () => {
    const created = createGame({
      profile: { firstName: "Demo", lastName: "Student", classBlock: "2", seed: "short", mode: "guided" },
      choices: choices({ housingId: "oak-studio", transportId: "used-car", auto: "liability", overdraft: false }),
      now: "2026-09-01T14:00:00.000Z",
    });
    expect(created.ok).toBe(false);
  });

  it("posts one overdraft fee when protection cannot cover the down payment", () => {
    const created = createGame({
      profile: { firstName: "Demo", lastName: "Student", classBlock: "2", seed: "short", mode: "guided" },
      choices: choices({ housingId: "oak-studio", transportId: "used-car", auto: "liability", overdraft: true }),
      now: "2026-09-01T14:00:00.000Z",
    });
    if (!created.ok) throw new Error(created.message);
    const fees = created.state.ledger.filter((entry) => entry.category === "overdraft-fee");
    expect(fees).toHaveLength(1);
    expect(fees[0]?.amountCents).toBe(-3_400);
    const beforePaychecks = created.state.ledger
      .filter((entry) => entry.account === "checking" && entry.category !== "payroll")
      .reduce((sum, entry) => sum + entry.amountCents, 0);
    expect(beforePaychecks).toBeLessThan(0);
    expect(openingNetWorthCents(created.state)).toBe(150_000 + 20_000 - 3_400);
    expect(netWorthCents(created.state)).toBeGreaterThan(openingNetWorthCents(created.state));
  });

  it("declines a second click on the same bill", () => {
    let state = start("dup-seed", "standard", { card: false });
    state = reduce(state, { type: "ack_pay" });
    const rent = state.bills.find((bill) => bill.name === "Rent" || bill.name === "Household contribution");
    if (!rent) throw new Error("missing rent");
    const once = reduce(state, { type: "pay_bill", billId: rent.id });
    const twice = reduce(once, { type: "pay_bill", billId: rent.id });
    expect(twice.ledger).toEqual(once.ledger);
  });

  it("ships a starter library of original events", () => {
    expect(LIFE_EVENTS.length).toBeGreaterThanOrEqual(55);
    const carOnly = LIFE_EVENTS.filter((event) => event.requires?.car);
    expect(carOnly.length).toBeGreaterThanOrEqual(3);
  });
});
