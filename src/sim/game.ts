import { rngFor, shuffle, certificateCode } from "../domain/rng";
import { applyUnitAnswer, defaultAssignment, emptyPath } from "../learn/progress";
import { gradeQuestion as grade, missFeedback, revealAnswer as reveal } from "../learn/score";
import { emptyStudy, recordActive } from "../learn/timing";
import { applyBps, divRound } from "../domain/money";
import { cardInterestCents, minimumPaymentCents, CARD_LATE_FEE_CENTS } from "../domain/creditMath";
import { amortizingPaymentCents, loanSplit } from "../domain/loan";
import { allocateShares, monthlySavingsInterestCents } from "../domain/savings";
import { settleClaim } from "../domain/coverage";
import {
  CAR_APR_BPS,
  CAR_DOWN_CENTS,
  CAR_KEEP_BPS,
  CAR_NAME,
  CAR_PRICE_CENTS,
  CAR_TERM_MONTHS,
  CARD_APR_BPS,
  CARD_LIMIT_CENTS,
  CARD_PRODUCT_NAME,
  GROCERY_PLANS,
  LOAN_LATE_FEE_CENTS,
  OPTIONAL_PURCHASES,
  OTHER_LATE_FEE_CENTS,
  PHONE_BILL_CENTS,
  PHONE_NAME,
  RENT_LATE_FEE_CENTS,
  STARTING_CHECKING_CENTS,
  STARTING_SAVINGS_CENTS,
  SUBSCRIPTIONS,
  type GroceryPlanId,
} from "../data/assumptions";
import { JOB_OFFERS, getJob } from "../data/jobOffers";
import { HOUSING_OPTIONS, getHousing } from "../data/housing";
import { TRANSPORT_OPTIONS, getTransport } from "../data/transport";
import { AUTO_PLANS, HEALTH_COPAY_CENTS, RENTERS_PLANS, autoCollisionCoverage, rentersCoverage } from "../data/insurance";
import { CHECKPOINTS, type CheckpointDef } from "../data/checkpoints";
import { LIFE_EVENTS, eventApplies, getEvent, type Effect, type EventOption, type LifeContext, type LifeEvent } from "../data/events";
import { addToBucket, balanceOf, cardPaymentsThisMonth, emptyBuckets, postEntry, tryDebit } from "./ledger";
import { buildOvertimePaycheck, buildRegularPaychecks } from "./payrollBuild";
import { achievementFor, liveScore, mastery, netWorthCents } from "./selectors";
import type { Assignment, Bill, Choices, GameState, PlanState, Profile, QueuedBill, StandingPlan } from "./types";

class ActionFail extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ActionFail";
  }
}

export interface NewGameInput {
  profile: Profile;
  choices: Choices;
  now: string;
  assignment?: Assignment;
}

export type Action =
  | { type: "ack_pay" }
  | { type: "pay_bill"; billId: string }
  | { type: "set_card_payment"; amountCents: number }
  | { type: "confirm_bills"; acceptShortfalls: boolean }
  | { type: "confirm_plan"; plan: PlanState }
  | { type: "resolve_event"; optionId: string }
  | { type: "answer_checkpoint"; value: string }
  | { type: "ack_checkpoint" }
  | { type: "pay_card_balance" }
  | { type: "confirm_statement" }
  | { type: "transfer"; direction: "to-savings" | "to-checking"; amountCents: number; bucketId: "emergency" | "future" | "unassigned" }
  | { type: "move_bucket"; from: "emergency" | "future" | "unassigned"; to: "emergency" | "future" | "unassigned"; amountCents: number }
  | { type: "save_standing" }
  | { type: "apply_standing" }
  | { type: "tick"; deltaMs: number }
  | { type: "record_active"; deltaMs: number; area: string }
  | { type: "answer_unit"; questionId: string; value: string; at: string }
  | { type: "dismiss_notice" };

export function createGame(input: NewGameInput): { ok: true; state: GameState } | { ok: false; message: string } {
  const profile = cleanProfile(input.profile);
  if (!profile) return { ok: false, message: "Enter a first name, last name, class block, and replay seed." };
  const choices = input.choices;
  if (!JOB_OFFERS.some((job) => job.id === choices.jobId)) {
    return { ok: false, message: "Choose one of the three example job offers." };
  }
  if (!HOUSING_OPTIONS.some((item) => item.id === choices.housingId && item.offerAtSetup)) {
    return { ok: false, message: "Choose a home from the example listings." };
  }
  if (!TRANSPORT_OPTIONS.some((item) => item.id === choices.transportId)) {
    return { ok: false, message: "Choose transportation." };
  }
  const transport = getTransport(choices.transportId);
  if (transport.kind === "car" && choices.auto === "none") {
    return { ok: false, message: "A car needs an auto policy before the year starts." };
  }
  if (transport.kind !== "car" && choices.auto !== "none") {
    return { ok: false, message: "Auto insurance is only offered with a car." };
  }

  const state: GameState = {
    version: 1,
    profile,
    choices: {
      ...choices,
      futureGoalName: (choices.futureGoalName || "Future Goal").replace(/[<>]/g, "").slice(0, 32),
      auto: transport.kind === "car" ? choices.auto : "none",
    },
    month: 1,
    phase: "paycheck",
    ledger: [],
    buckets: emptyBuckets(
      choices.openingEmergencyCents,
      choices.openingFutureCents,
      choices.futureGoalName || "Future Goal",
      choices.emergencyTargetCents,
      choices.futureTargetCents,
    ),
    loan: null,
    credit: choices.card
      ? {
          limitCents: CARD_LIMIT_CENTS,
          aprBps: CARD_APR_BPS,
          openedMonth: 1,
          statementDueCents: 0,
          onTimePayments: 0,
          latePayments: 0,
          lifetimeInterestCents: 0,
          lifetimeFeesCents: 0,
          lateThisMonth: false,
        }
      : null,
    assets: { securityDepositCents: 0, carValueCents: 0 },
    adjustments: {
      hourlyDeltaCents: 0,
      rentDeltaCents: 0,
      groceryInflationBps: 0,
      pendingHoursBps: null,
      streamPriceCents: null,
      streamLockedOff: false,
    },
    paystubs: [],
    bills: [],
    queuedBills: [],
    queuedIncome: [],
    claims: [],
    decisions: [],
    snapshots: [],
    eventsSeen: [],
    currentEventId: null,
    eventResolved: false,
    lastEventTone: null,
    checkpoints: {},
    activeCheckpointId: null,
    plan: null,
    standing: null,
    transferSeq: 1,
    cardPaySeq: 1,
    startedAt: input.now,
    finishedAt: null,
    elapsedMs: 0,
    certificateId: null,
    masteryEarned: 0,
    masteryMax: 0,
    achievement: null,
    notice: null,
    path: emptyPath(input.assignment ?? defaultAssignment()),
    study: emptyStudy(input.now),
  };

  postEntry(state, {
    id: "open:checking",
    month: 1,
    day: 1,
    account: "checking",
    amountCents: STARTING_CHECKING_CENTS,
    category: "opening",
    description: "Starting funds — fictional summer savings",
  });
  postEntry(state, {
    id: "open:savings",
    month: 1,
    day: 1,
    account: "savings",
    amountCents: STARTING_SAVINGS_CENTS,
    category: "opening",
    description: "Starting savings",
  });

  const housing = getHousing(choices.housingId);
  if (housing.depositCents > 0) {
    const paid = tryDebit(state, housing.depositCents, {
      id: "open:deposit",
      month: 1,
      day: 1,
      category: "deposit",
      description: `Security deposit — ${housing.name}`,
      detail: "The deposit leaves checking and becomes an asset you cannot spend.",
      allowProtection: true,
      allowOverdraft: true,
    });
    if (!paid.ok) return paid;
    state.assets.securityDepositCents += housing.depositCents;
  }

  if (transport.kind === "car") {
    const paid = tryDebit(state, CAR_DOWN_CENTS, {
      id: "open:down",
      month: 1,
      day: 1,
      category: "down-payment",
      description: `Down payment — ${CAR_NAME}`,
      allowProtection: true,
      allowOverdraft: true,
    });
    if (!paid.ok) return paid;
    const principal = CAR_PRICE_CENTS - CAR_DOWN_CENTS;
    state.loan = {
      name: CAR_NAME,
      originalCents: principal,
      remainingCents: principal,
      aprBps: CAR_APR_BPS,
      termMonths: CAR_TERM_MONTHS,
      scheduledPaymentCents: amortizingPaymentCents(principal, CAR_APR_BPS, CAR_TERM_MONTHS),
      paymentsMade: 0,
      interestPaidCents: 0,
      principalPaidCents: 0,
    };
    state.assets.carValueCents = CAR_PRICE_CENTS;
  }

  const job = getJob(choices.jobId);
  state.decisions.push({
    month: 0,
    title: "Starting choices",
    choice: `${job.title} at ${job.employer}; ${housing.name}; ${transport.name}.`,
    consequence: "These choices set the bills and the paycheck for the year. None of them guarantees a good or bad ending.",
  });

  openMonth(state);
  return { ok: true, state };
}

export function reduce(state: GameState, action: Action): GameState {
  if (action.type === "dismiss_notice") return { ...state, notice: null };
  if (action.type === "tick") {
    if (state.phase === "complete") return state;
    return { ...state, elapsedMs: state.elapsedMs + Math.max(0, Math.min(action.deltaMs, 60_000)) };
  }
  if (action.type === "record_active") return recordActive(state, action.deltaMs, action.area);
  const draft = structuredClone(state);
  draft.notice = null;
  try {
    apply(draft, action);
    return draft;
  } catch (error) {
    if (error instanceof ActionFail) return { ...state, notice: error.message };
    throw error;
  }
}

export function forceEvent(state: GameState, eventId: string): GameState {
  const event = getEvent(eventId);
  if (!eventApplies(event, lifeContext(state))) {
    throw new Error(`event ${eventId} does not apply`);
  }
  const next = structuredClone(state);
  next.currentEventId = eventId;
  next.eventResolved = false;
  next.phase = "event";
  return next;
}

export function visibleOptions(event: LifeEvent, state: GameState): EventOption[] {
  return event.options.filter((option) => !option.requiresCard || state.credit);
}

function apply(state: GameState, action: Action): void {
  switch (action.type) {
    case "ack_pay":
      if (state.phase !== "paycheck") throw new ActionFail("Review the paycheck when it is the active step.");
      state.phase = "bills";
      return;
    case "pay_bill":
      payBill(state, action.billId);
      return;
    case "set_card_payment":
      setCardPayment(state, action.amountCents);
      return;
    case "confirm_bills":
      confirmBills(state, action.acceptShortfalls);
      return;
    case "confirm_plan":
      confirmPlan(state, action.plan);
      return;
    case "resolve_event":
      resolveEvent(state, action.optionId);
      return;
    case "answer_checkpoint":
      answerCheckpoint(state, action.value);
      return;
    case "answer_unit": {
      const message = applyUnitAnswer(state, action.questionId, action.value, action.at);
      if (message) throw new ActionFail(message);
      return;
    }
    case "ack_checkpoint":
      ackCheckpoint(state);
      return;
    case "pay_card_balance":
      payCardBalance(state);
      return;
    case "confirm_statement":
      confirmStatement(state);
      return;
    case "transfer":
      transfer(state, action.direction, action.amountCents, action.bucketId);
      return;
    case "move_bucket":
      moveBucket(state, action.from, action.to, action.amountCents);
      return;
    case "save_standing":
      saveStanding(state);
      return;
    case "apply_standing":
      applyStanding(state);
      return;
    default:
      return;
  }
}

function openMonth(state: GameState): void {
  state.phase = "paycheck";
  state.eventResolved = false;
  state.plan = null;
  state.cardPaySeq = 1;
  if (state.credit) state.credit.lateThisMonth = false;

  const savings = balanceOf(state, "savings");
  const interest = monthlySavingsInterestCents(savings);
  if (interest > 0) {
    postEntry(state, {
      id: `m${state.month}:savings-interest`,
      month: state.month,
      day: 1,
      account: "savings",
      amountCents: interest,
      category: "interest-income",
      description: "Savings interest",
      detail: "Classroom 4.00% APY, compounded monthly and rounded to the cent. Not a quoted bank rate.",
    });
    const shares = allocateShares(interest, state.buckets, "emergency");
    for (const bucket of state.buckets) addToBucket(state.buckets, bucket.id, shares[bucket.id] ?? 0);
  }

  for (const [index, income] of state.queuedIncome.entries()) {
    postEntry(state, {
      id: `m${state.month}:queued-in:${index}`,
      month: state.month,
      day: 3,
      account: "checking",
      amountCents: income.amountCents,
      category: "income",
      description: income.description,
    });
  }
  state.queuedIncome = [];

  const factor = state.adjustments.pendingHoursBps ?? 10_000;
  state.adjustments.pendingHoursBps = null;
  const stubs = buildRegularPaychecks({
    jobId: state.choices.jobId,
    month: state.month,
    hourlyDeltaCents: state.adjustments.hourlyDeltaCents,
    healthEnrolled: state.choices.healthEnrolled,
    retirementBps: state.choices.retirementBps,
    hoursFactorBps: factor,
    priorStubs: state.paystubs,
  });
  for (const stub of stubs) postPaystub(state, stub);
  state.bills = buildBills(state);
  state.currentEventId = pickEventId(state);
}

function postPaystub(state: GameState, stub: GameState["paystubs"][number]): void {
  if (state.paystubs.some((item) => item.id === stub.id)) return;
  state.paystubs.push(stub);
  const job = getJob(state.choices.jobId);
  postEntry(state, {
    id: stub.id,
    month: stub.month,
    day: stub.day,
    account: "checking",
    amountCents: stub.netCents,
    category: "payroll",
    description: `Direct deposit — ${job.employer}`,
    detail: stub.label,
  });
  if (stub.retirementCents > 0) {
    postEntry(state, {
      id: `${stub.id}:retire`,
      month: stub.month,
      day: stub.day,
      account: "retirement",
      amountCents: stub.retirementCents,
      category: "retirement",
      description: "Traditional retirement contribution",
      detail: "Withheld from pay. Not cash you can spend. No market return is added in Milestone 1.",
    });
  }
  if (stub.matchCents > 0) {
    postEntry(state, {
      id: `${stub.id}:match`,
      month: stub.month,
      day: stub.day,
      account: "retirement",
      amountCents: stub.matchCents,
      category: "retirement",
      description: "Employer retirement match",
    });
  }
}

function buildBills(state: GameState): Bill[] {
  const housing = getHousing(state.choices.housingId);
  const transport = getTransport(state.choices.transportId);
  const bills: Bill[] = [];
  for (const [index, queued] of state.queuedBills.entries()) {
    bills.push({
      id: `m${state.month}:queued:${index}`,
      name: queued.name,
      detail: queued.detail,
      category: queued.category,
      amountCents: queued.amountCents,
      kind: queued.loanSplit ? "loan" : "arrear",
      status: "due",
      loanSplit: queued.loanSplit,
    });
  }
  state.queuedBills = [];

  const rent = Math.max(0, housing.rentCents + state.adjustments.rentDeltaCents);
  if (rent > 0) {
    bills.push({
      id: `m${state.month}:rent`,
      name: housing.kind === "family" ? "Household contribution" : "Rent",
      detail: housing.name,
      category: "housing",
      amountCents: rent,
      kind: "standard",
      status: "due",
    });
  }
  if (!housing.utilitiesIncluded) {
    const rng = rngFor(state.profile.seed, `util-${state.month}`);
    const swing = Math.round((rng() * 2 - 1) * housing.utilitySwingCents);
    const utilities = Math.max(0, housing.utilitiesCents + swing);
    if (utilities > 0) {
      bills.push({
        id: `m${state.month}:utilities`,
        name: "Utilities",
        detail: "Electric, heat, and water. The amount moves a little each month.",
        category: "utilities",
        amountCents: utilities,
        kind: "standard",
        status: "due",
      });
    }
  }
  bills.push({
    id: `m${state.month}:phone`,
    name: PHONE_NAME,
    detail: "Monthly phone plan.",
    category: "subscriptions",
    amountCents: PHONE_BILL_CENTS,
    kind: "standard",
    status: "due",
  });
  const renters = RENTERS_PLANS.find((plan) => plan.id === state.choices.renters);
  if (renters && renters.premiumCents > 0) {
    bills.push({
      id: `m${state.month}:renters`,
      name: renters.name,
      detail: "Premium. Due whether or not you file a claim.",
      category: "insurance",
      amountCents: renters.premiumCents,
      kind: "standard",
      status: "due",
    });
  }
  if (transport.kind === "car") {
    const auto = AUTO_PLANS.find((plan) => plan.id === state.choices.auto);
    if (auto) {
      bills.push({
        id: `m${state.month}:auto`,
        name: auto.name,
        detail: "Auto premium.",
        category: "insurance",
        amountCents: auto.premiumCents,
        kind: "standard",
        status: "due",
      });
    }
    bills.push({
      id: `m${state.month}:fuel`,
      name: "Fuel",
      detail: "Classroom estimate for a month of driving.",
      category: "transport",
      amountCents: transport.monthlyCents,
      kind: "standard",
      status: "due",
    });
  } else if (transport.monthlyCents > 0) {
    bills.push({
      id: `m${state.month}:transit`,
      name: transport.name,
      detail: transport.monthlyLabel,
      category: "transport",
      amountCents: transport.monthlyCents,
      kind: "standard",
      status: "due",
    });
  }

  const loanArrear = bills.some((bill) => bill.loanSplit);
  if (state.loan && state.loan.remainingCents > 0 && !loanArrear) {
    const split = loanSplit(
      state.loan.remainingCents,
      state.loan.scheduledPaymentCents,
      state.loan.aprBps,
      state.loan.paymentsMade >= state.loan.termMonths - 1,
    );
    bills.push({
      id: `m${state.month}:loan`,
      name: `${CAR_NAME} payment`,
      detail: `Interest ${centsLabel(split.interestCents)} · principal ${centsLabel(split.principalCents)}`,
      category: "debt-payment",
      amountCents: split.paymentCents,
      kind: "loan",
      status: "due",
      loanSplit: { interestCents: split.interestCents, principalCents: split.principalCents },
    });
  }

  if (state.credit && state.credit.statementDueCents > 0) {
    const minimum = minimumPaymentCents(state.credit.statementDueCents);
    bills.push({
      id: `m${state.month}:card`,
      name: CARD_PRODUCT_NAME,
      detail: `Statement ${centsLabel(state.credit.statementDueCents)}. Minimum ${centsLabel(minimum)}.`,
      category: "debt-payment",
      amountCents: state.credit.statementDueCents,
      kind: "card",
      status: "due",
    });
  }
  return bills;
}

function payBill(state: GameState, billId: string): void {
  if (state.phase !== "bills") throw new ActionFail("Bills can be paid during the bills step.");
  const bill = state.bills.find((item) => item.id === billId);
  if (!bill) throw new ActionFail("That bill is not on this month’s list.");
  if (bill.kind === "card") throw new ActionFail("Choose a card payment amount instead of a single pay button.");
  if (bill.status === "paid") return;
  const paid = tryDebit(state, bill.amountCents, {
    id: bill.id,
    month: state.month,
    day: 14,
    category: bill.category,
    description: bill.name,
    detail: bill.detail,
    allowProtection: true,
    allowOverdraft: true,
  });
  if (!paid.ok) throw new ActionFail(paid.message);
  if (bill.loanSplit && state.loan) {
    state.loan.remainingCents -= bill.loanSplit.principalCents;
    state.loan.interestPaidCents += bill.loanSplit.interestCents;
    state.loan.principalPaidCents += bill.loanSplit.principalCents;
    state.loan.paymentsMade += 1;
    if (state.loan.remainingCents < 0) state.loan.remainingCents = 0;
  }
  bill.status = "paid";
}

function setCardPayment(state: GameState, amountCents: number): void {
  if (state.phase !== "bills") throw new ActionFail("The statement payment happens during the bills step.");
  if (!state.credit || state.credit.statementDueCents <= 0) throw new ActionFail("No card statement is due.");
  const current = cardPaymentsThisMonth(state, "card-payment");
  const maxPayable = Math.min(state.credit.statementDueCents, balanceOf(state, "credit") + current);
  const desired = Math.max(0, Math.min(amountCents, maxPayable));
  const delta = desired - current;
  if (delta === 0) return;
  const seq = state.cardPaySeq++;
  if (delta > 0) {
    const paid = tryDebit(state, delta, {
      id: `m${state.month}:card-pay:${seq}`,
      month: state.month,
      day: 18,
      category: "card-payment",
      description: "Learning card payment",
      allowProtection: true,
      allowOverdraft: true,
    });
    if (!paid.ok) throw new ActionFail(paid.message);
    postEntry(state, {
      id: `m${state.month}:card-pay:${seq}:credit`,
      month: state.month,
      day: 18,
      account: "credit",
      amountCents: -delta,
      category: "card-payment",
      description: "Learning card payment",
    });
    return;
  }
  postEntry(state, {
    id: `m${state.month}:card-pay:${seq}`,
    month: state.month,
    day: 18,
    account: "checking",
    amountCents: -delta,
    category: "card-payment",
    description: "Card payment adjusted",
  });
  postEntry(state, {
    id: `m${state.month}:card-pay:${seq}:credit`,
    month: state.month,
    day: 18,
    account: "credit",
    amountCents: -delta,
    category: "card-payment",
    description: "Card payment adjusted",
  });
}

function confirmBills(state: GameState, acceptShortfalls: boolean): void {
  if (state.phase !== "bills") throw new ActionFail("Confirm bills during the bills step.");
  const unpaid = state.bills.filter((bill) => bill.status === "due" && bill.kind !== "card");
  const cardShort = cardIsShort(state);
  if ((unpaid.length > 0 || cardShort) && !acceptShortfalls) {
    const bits = [];
    if (unpaid.length) bits.push(`${unpaid.length} unpaid bill${unpaid.length === 1 ? "" : "s"} will roll forward with a late fee`);
    if (cardShort) bits.push("a card payment under the minimum will add a $29 late fee and a late mark");
    throw new ActionFail(`You can go on, but ${bits.join(", and ")}. Confirm again if that is the choice you want.`);
  }
  for (const bill of unpaid) {
    const late = bill.category === "housing" ? RENT_LATE_FEE_CENTS : bill.loanSplit ? LOAN_LATE_FEE_CENTS : OTHER_LATE_FEE_CENTS;
    const queued: QueuedBill = {
      name: bill.name,
      detail: "Past due from last month.",
      category: bill.category,
      amountCents: bill.amountCents,
      loanSplit: bill.loanSplit,
    };
    state.queuedBills.push(queued);
    state.queuedBills.push({
      name: `Late fee — ${bill.name}`,
      detail: "Charged because the bill was left unpaid.",
      category: "fees",
      amountCents: late,
    });
    bill.status = "skipped";
  }
  if (cardShort && state.credit) {
    postEntry(state, {
      id: `m${state.month}:card-late`,
      month: state.month,
      day: 18,
      account: "credit",
      amountCents: CARD_LATE_FEE_CENTS,
      category: "fees",
      description: "Card late fee",
      detail: "Classroom late fee of $29. This is not a quote from a real card issuer.",
    });
    state.credit.lateThisMonth = true;
    state.credit.lifetimeFeesCents += CARD_LATE_FEE_CENTS;
  }
  if (unpaid.length || cardShort) {
    state.decisions.push({
      month: state.month,
      title: "Bills left short",
      choice: unpaid.map((bill) => bill.name).join(", ") || "Card below the minimum",
      consequence: "Unpaid bills return next month with a late fee. A short card payment is a late mark in the educational score.",
    });
  }
  state.phase = "plan";
}

function confirmPlan(state: GameState, plan: PlanState): void {
  if (state.phase !== "plan") throw new ActionFail("Set the spending plan during the plan step.");
  const grocery = groceryCents(state, plan.grocery);
  const groceryOnCard = plan.groceryOnCard && Boolean(state.credit);
  charge(state, grocery, groceryOnCard ? "credit" : "checking", "food", `${GROCERY_PLANS[plan.grocery].label} groceries`, `m${state.month}:groceries`);
  const subs = { ...plan.subscriptions, stream: plan.subscriptions.stream && !state.adjustments.streamLockedOff };
  if (subs.stream) charge(state, streamPrice(state), "checking", "subscriptions", "StreamBox", `m${state.month}:stream`);
  if (subs.music) charge(state, SUBSCRIPTIONS.music.cents, "checking", "subscriptions", SUBSCRIPTIONS.music.label, `m${state.month}:music`);
  if (subs.gym) charge(state, SUBSCRIPTIONS.gym.cents, "checking", "subscriptions", SUBSCRIPTIONS.gym.label, `m${state.month}:gym`);
  if (plan.optionalPurchaseId) {
    const purchase = OPTIONAL_PURCHASES.find((item) => item.id === plan.optionalPurchaseId);
    if (purchase) charge(state, purchase.cents, "checking", "fun", purchase.name, `m${state.month}:want:${purchase.id}`);
  }
  if (plan.savingsCents > 0) {
    const moved = tryDebit(state, plan.savingsCents, {
      id: `m${state.month}:save`,
      month: state.month,
      day: 16,
      category: "transfer",
      description: "Transfer to savings",
      allowProtection: false,
      allowOverdraft: false,
    });
    if (!moved.ok) throw new ActionFail(moved.message);
    postEntry(state, {
      id: `m${state.month}:save:savings`,
      month: state.month,
      day: 16,
      account: "savings",
      amountCents: plan.savingsCents,
      category: "transfer",
      description: "Transfer from checking",
    });
    addToBucket(state.buckets, plan.savingsBucket, plan.savingsCents);
  }
  state.plan = { ...plan, subscriptions: subs, groceryOnCard };
  advanceAfterPlan(state);
}

function resolveEvent(state: GameState, optionId: string): void {
  if (state.phase !== "event" || !state.currentEventId) throw new ActionFail("There is no event to answer.");
  const event = getEvent(state.currentEventId);
  const option = visibleOptions(event, state).find((item) => item.id === optionId);
  if (!option) throw new ActionFail("That choice is not available.");
  option.effects.forEach((effect, index) => {
    applyEffect(state, effect, `m${state.month}:ev:${event.id}:${option.id}:${index}`);
  });
  state.eventResolved = true;
  state.eventsSeen.push(event.id);
  state.lastEventTone = event.tone;
  state.decisions.push({ month: state.month, title: event.title, choice: option.label, consequence: option.result });
  if (state.currentEventId === "sub-hike" && option.id === "cancel") {
    state.adjustments.streamLockedOff = true;
  }
  advanceAfterPlan(state);
}

function answerCheckpoint(state: GameState, value: string): void {
  if (state.phase !== "checkpoint" || !state.activeCheckpointId) throw new ActionFail("No checkpoint is active.");
  const progress = state.checkpoints[state.activeCheckpointId];
  const def = CHECKPOINTS.find((item) => item.id === state.activeCheckpointId);
  if (!progress || !def) throw new ActionFail("Checkpoint data is missing.");
  if (progress.readyToContinue) return;
  const onChallenge = progress.mainDone;
  const question = onChallenge ? def.challenge : def.main;
  if (!question) throw new ActionFail("That question is not part of this checkpoint.");
  const correct = grade(question, value);
  if (!onChallenge) {
    progress.mainAttempts += 1;
    if (correct) {
      progress.mainPoints = progress.mainAttempts === 1 ? 10 : 5;
      progress.mainDone = true;
      progress.feedback = question.whyRight;
      progress.reveal = null;
      progress.readyToContinue = true;
    } else if (progress.mainAttempts >= 2) {
      progress.mainPoints = 0;
      progress.mainDone = true;
      progress.feedback = missFeedback(question, value);
      progress.reveal = reveal(question);
      progress.readyToContinue = true;
    } else {
      progress.feedback = missFeedback(question, value);
      progress.readyToContinue = false;
    }
    return;
  }
  progress.challengeAttempts += 1;
  if (correct) {
    progress.challengePoints = progress.challengeAttempts === 1 ? 10 : 5;
    progress.challengeDone = true;
    progress.feedback = question.whyRight;
    progress.reveal = null;
    progress.readyToContinue = true;
  } else if (progress.challengeAttempts >= 2) {
    progress.challengePoints = 0;
    progress.challengeDone = true;
    progress.feedback = missFeedback(question, value);
    progress.reveal = reveal(question);
    progress.readyToContinue = true;
  } else {
    progress.feedback = missFeedback(question, value);
  }
}

function ackCheckpoint(state: GameState): void {
  if (state.phase !== "checkpoint" || !state.activeCheckpointId) throw new ActionFail("No checkpoint is active.");
  const progress = state.checkpoints[state.activeCheckpointId];
  const def = CHECKPOINTS.find((item) => item.id === state.activeCheckpointId);
  if (!progress || !def || !progress.readyToContinue) throw new ActionFail("Answer the question before you continue.");
  if (state.profile.mode === "challenge" && def.challenge && progress.mainDone && !progress.challengeAsked) {
    progress.challengeAsked = true;
    progress.readyToContinue = false;
    progress.feedback = null;
    progress.reveal = null;
    return;
  }
  state.phase = "statement";
}

function payCardBalance(state: GameState): void {
  if (state.phase !== "statement") throw new ActionFail("You can pay the remaining card balance on the statement step.");
  if (!state.credit) return;
  const owed = balanceOf(state, "credit");
  if (owed <= 0) return;
  const seq = state.cardPaySeq++;
  const paid = tryDebit(state, owed, {
    id: `m${state.month}:card-extra:${seq}`,
    month: state.month,
    day: 26,
    category: "card-extra",
    description: "Extra learning card payment",
    detail: "Pays the current balance, including new charges. It does not erase a late mark already recorded.",
    allowProtection: true,
    allowOverdraft: true,
  });
  if (!paid.ok) throw new ActionFail(paid.message);
  postEntry(state, {
    id: `m${state.month}:card-extra:${seq}:credit`,
    month: state.month,
    day: 26,
    account: "credit",
    amountCents: -owed,
    category: "card-extra",
    description: "Extra learning card payment",
  });
}

function confirmStatement(state: GameState): void {
  if (state.phase !== "statement") throw new ActionFail("Review the statement before you advance.");
  let cardInterest = 0;
  if (state.credit) {
    const prior = state.credit.statementDueCents;
    const paid = cardPaymentsThisMonth(state, "card-payment");
    const unpaid = Math.max(0, prior - paid);
    cardInterest = cardInterestCents(unpaid, state.credit.aprBps);
    if (cardInterest > 0) {
      postEntry(state, {
        id: `m${state.month}:card-interest`,
        month: state.month,
        day: 28,
        account: "credit",
        amountCents: cardInterest,
        category: "interest",
        description: "Card interest",
        detail: "Unpaid prior statement × APR ÷ 12. New purchases were not included because the prior statement is the classroom base.",
      });
      state.credit.lifetimeInterestCents += cardInterest;
    }
    if (prior > 0) {
      const minimum = minimumPaymentCents(prior);
      if (paid >= minimum && !state.credit.lateThisMonth) state.credit.onTimePayments += 1;
      else state.credit.latePayments += 1;
    }
  }
  if (state.assets.carValueCents > 0) {
    state.assets.carValueCents = divRound(state.assets.carValueCents * CAR_KEEP_BPS, 10_000);
  }
  const score = liveScore(state).score;
  state.snapshots.push({
    month: state.month,
    checkingCents: balanceOf(state, "checking"),
    savingsCents: balanceOf(state, "savings"),
    creditCents: balanceOf(state, "credit"),
    retirementCents: balanceOf(state, "retirement"),
    loanRemainingCents: state.loan?.remainingCents ?? 0,
    netWorthCents: netWorthCents(state),
    score,
    savingsInterestCents: interestAmount(state, "savings", state.month),
    cardInterestCents: cardInterest,
    loanInterestCents: loanInterestThisMonth(state),
  });
  if (state.credit) {
    state.credit.statementDueCents = balanceOf(state, "credit");
    state.credit.lateThisMonth = false;
  }
  if (state.month >= 12) {
    finish(state);
    return;
  }
  state.month += 1;
  openMonth(state);
}

function transfer(state: GameState, direction: "to-savings" | "to-checking", amountCents: number, bucketId: "emergency" | "future" | "unassigned"): void {
  if (state.phase === "complete") throw new ActionFail("The year is already closed.");
  if (!Number.isInteger(amountCents) || amountCents <= 0) throw new ActionFail("Enter a transfer amount in dollars and cents.");
  const bucket = state.buckets.find((item) => item.id === bucketId);
  if (!bucket) throw new ActionFail("Pick a savings bucket.");
  const seq = state.transferSeq++;
  if (direction === "to-savings") {
    const moved = tryDebit(state, amountCents, {
      id: `m${state.month}:xfer:${seq}`,
      month: state.month,
      day: 16,
      category: "transfer",
      description: `Transfer to ${bucket.name}`,
      allowProtection: false,
      allowOverdraft: false,
    });
    if (!moved.ok) throw new ActionFail(moved.message);
    postEntry(state, {
      id: `m${state.month}:xfer:${seq}:savings`,
      month: state.month,
      day: 16,
      account: "savings",
      amountCents,
      category: "transfer",
      description: `Transfer from checking to ${bucket.name}`,
    });
    addToBucket(state.buckets, bucketId, amountCents);
    return;
  }
  if (bucket.balanceCents < amountCents) throw new ActionFail(`${bucket.name} does not have that much.`);
  if (balanceOf(state, "savings") < amountCents) throw new ActionFail("Savings does not have that much.");
  bucket.balanceCents -= amountCents;
  postEntry(state, {
    id: `m${state.month}:xfer:${seq}:savings`,
    month: state.month,
    day: 16,
    account: "savings",
    amountCents: -amountCents,
    category: "transfer",
    description: `Transfer from ${bucket.name} to checking`,
  });
  postEntry(state, {
    id: `m${state.month}:xfer:${seq}`,
    month: state.month,
    day: 16,
    account: "checking",
    amountCents,
    category: "transfer",
    description: `Transfer from ${bucket.name}`,
  });
}

function moveBucket(state: GameState, from: "emergency" | "future" | "unassigned", to: "emergency" | "future" | "unassigned", amountCents: number): void {
  if (from === to) return;
  if (!Number.isInteger(amountCents) || amountCents <= 0) throw new ActionFail("Enter an amount to move.");
  const source = state.buckets.find((item) => item.id === from);
  const dest = state.buckets.find((item) => item.id === to);
  if (!source || !dest) throw new ActionFail("Pick two buckets.");
  if (source.balanceCents < amountCents) throw new ActionFail(`${source.name} does not have that much.`);
  source.balanceCents -= amountCents;
  dest.balanceCents += amountCents;
}

function saveStanding(state: GameState): void {
  if (!state.plan) throw new ActionFail("Finish this month’s spending plan before you save it as a standing plan.");
  const paid = cardPaymentsThisMonth(state, "card-payment");
  const due = state.credit?.statementDueCents ?? 0;
  const card: StandingPlan["card"] = due > 0 && paid < due ? "minimum" : "full";
  state.standing = { ...state.plan, card };
  state.notice = "Standing plan saved. Next month you can apply it, then you still handle the event and the checkpoint.";
}

function applyStanding(state: GameState): void {
  if (state.phase !== "bills") throw new ActionFail("Apply the standing plan from the bills step.");
  if (!state.standing) throw new ActionFail("Save a standing plan at the end of a month first.");
  for (const bill of state.bills) {
    if (bill.kind !== "card" && bill.status === "due") payBill(state, bill.id);
  }
  if (state.credit && state.credit.statementDueCents > 0) {
    const due = state.credit.statementDueCents;
    const amount = state.standing.card === "full" ? due : minimumPaymentCents(due);
    setCardPayment(state, amount);
  }
  confirmBills(state, false);
  confirmPlan(state, state.standing);
}

function finish(state: GameState): void {
  state.phase = "complete";
  state.finishedAt = state.finishedAt ?? new Date().toISOString();
  if (state.study && !state.study.endedAt) state.study.endedAt = state.finishedAt;
  const score = mastery(state);
  state.masteryEarned = score.earned;
  state.masteryMax = score.max;
  state.achievement = achievementFor(score.percent);
  const payload = [
    state.profile.firstName.trim().toUpperCase(),
    state.profile.lastName.trim().toUpperCase(),
    state.profile.classBlock.trim().toUpperCase(),
    state.profile.seed,
    state.profile.mode,
    String(score.earned),
    String(score.max),
    String(state.ledger.length),
    String(netWorthCents(state)),
  ].join("|");
  state.certificateId = certificateCode(payload);
}

function advanceAfterPlan(state: GameState): void {
  if (state.currentEventId && !state.eventResolved && !state.eventsSeen.includes(state.currentEventId)) {
    state.phase = "event";
    return;
  }
  const def = applicableCheckpoint(state);
  if (!def) {
    state.phase = "statement";
    state.activeCheckpointId = null;
    return;
  }
  if (!state.checkpoints[def.id]) state.checkpoints[def.id] = freshProgress(state, def);
  state.activeCheckpointId = def.id;
  state.phase = "checkpoint";
}

function freshProgress(state: GameState, def: CheckpointDef): GameState["checkpoints"][string] {
  const mainIds = def.main.options?.map((option) => option.id) ?? [];
  const challengeIds = def.challenge?.options?.map((option) => option.id) ?? [];
  return {
    id: def.id,
    mainAttempts: 0,
    mainPoints: 0,
    mainDone: false,
    challengeAttempts: 0,
    challengePoints: 0,
    challengeDone: false,
    challengeAsked: false,
    orderMain: shuffle(mainIds, rngFor(state.profile.seed, `cp-${def.id}`)),
    orderChallenge: shuffle(challengeIds, rngFor(state.profile.seed, `cp-${def.id}-x`)),
    feedback: null,
    reveal: null,
    readyToContinue: false,
  };
}

function applicableCheckpoint(state: GameState): CheckpointDef | null {
  const frequency = getJob(state.choices.jobId).payFrequency;
  return (
    CHECKPOINTS.find((item) => {
      if (item.month !== state.month) return false;
      if (item.when === "always") return true;
      if (item.when === "biweekly") return frequency === "biweekly";
      if (item.when === "semimonthly") return frequency === "semimonthly";
      if (item.when === "card") return Boolean(state.credit);
      if (item.when === "no-card") return !state.credit;
      return false;
    }) ?? null
  );
}

function charge(
  state: GameState,
  amount: number,
  from: "checking" | "credit",
  category: string,
  description: string,
  id: string,
): void {
  if (amount <= 0) return;
  if (from === "credit") {
    if (!state.credit) throw new ActionFail(`${description} needs the learning card.`);
    postEntry(state, {
      id,
      month: state.month,
      day: 16,
      account: "credit",
      amountCents: amount,
      category,
      description,
    });
    return;
  }
  const paid = tryDebit(state, amount, {
    id,
    month: state.month,
    day: 16,
    category,
    description,
    allowProtection: true,
    allowOverdraft: true,
  });
  if (!paid.ok) throw new ActionFail(paid.message);
}

function applyEffect(state: GameState, effect: Effect, id: string): void {
  switch (effect.type) {
    case "spend":
      charge(state, effect.cents, effect.from, effect.category, effect.description, id);
      return;
    case "income":
      postEntry(state, {
        id,
        month: state.month,
        day: 20,
        account: "checking",
        amountCents: effect.cents,
        category: "income",
        description: effect.description,
      });
      return;
    case "wage":
      state.adjustments.hourlyDeltaCents += effect.hourlyDeltaCents;
      return;
    case "rent":
      state.adjustments.rentDeltaCents += effect.deltaCents;
      return;
    case "inflation":
      state.adjustments.groceryInflationBps += effect.addBps;
      return;
    case "limit":
      if (state.credit) state.credit.limitCents += effect.deltaCents;
      return;
    case "hours":
      state.adjustments.pendingHoursBps = effect.nextMonthBps;
      return;
    case "claim": {
      const settled = settlePeril(state, effect.peril, effect.lossCents);
      state.claims.push({ month: state.month, description: effect.description, peril: effect.peril, ...settled });
      if (settled.studentPaysCents > 0) {
        charge(state, settled.studentPaysCents, effect.from, effect.peril === "health" ? "health" : "insurance", effect.description, id);
      }
      return;
    }
    case "queueBill":
      state.queuedBills.push({
        name: effect.description,
        detail: "Scheduled from an earlier decision.",
        category: effect.category,
        amountCents: effect.cents,
      });
      return;
    case "queueIncome":
      state.queuedIncome.push({ description: effect.description, amountCents: effect.cents });
      return;
    case "setAside": {
      const amount = applyBps(effect.ofCents, effect.bps);
      const moved = tryDebit(state, amount, {
        id,
        month: state.month,
        day: 20,
        category: "transfer",
        description: effect.description,
        allowProtection: false,
        allowOverdraft: false,
      });
      if (!moved.ok) throw new ActionFail(moved.message);
      postEntry(state, {
        id: `${id}:savings`,
        month: state.month,
        day: 20,
        account: "savings",
        amountCents: amount,
        category: "transfer",
        description: effect.description,
      });
      addToBucket(state.buckets, "future", amount);
      return;
    }
    case "overtime": {
      const stub = buildOvertimePaycheck({
        jobId: state.choices.jobId,
        month: state.month,
        hourlyDeltaCents: state.adjustments.hourlyDeltaCents,
        retirementBps: state.choices.retirementBps,
        hours: effect.hours,
        priorStubs: state.paystubs,
      });
      postPaystub(state, stub);
      return;
    }
    case "setHousing":
      state.choices.housingId = effect.housingId;
      state.adjustments.rentDeltaCents = 0;
      return;
    case "returnDeposit":
      if (state.assets.securityDepositCents <= 0) return;
      postEntry(state, {
        id,
        month: state.month,
        day: 20,
        account: "checking",
        amountCents: state.assets.securityDepositCents,
        category: "income",
        description: "Security deposit returned",
      });
      state.assets.securityDepositCents = 0;
      return;
    case "carValue":
      state.assets.carValueCents = Math.max(0, state.assets.carValueCents + effect.deltaCents);
      return;
    case "streamPrice":
      if (effect.cents <= 0) {
        state.adjustments.streamLockedOff = true;
        state.adjustments.streamPriceCents = null;
      } else {
        state.adjustments.streamLockedOff = false;
        state.adjustments.streamPriceCents = effect.cents;
      }
      return;
    default:
      return;
  }
}

function settlePeril(state: GameState, peril: "renters" | "collision" | "health", lossCents: number) {
  if (peril === "health") {
    const student = state.choices.healthEnrolled ? Math.min(lossCents, HEALTH_COPAY_CENTS) : lossCents;
    return { lossCents, insurancePaysCents: lossCents - student, studentPaysCents: student };
  }
  if (peril === "collision") return settleClaim(lossCents, autoCollisionCoverage(state.choices.auto));
  return settleClaim(lossCents, rentersCoverage(state.choices.renters));
}

function cardIsShort(state: GameState): boolean {
  if (!state.credit || state.credit.statementDueCents <= 0) return false;
  return cardPaymentsThisMonth(state, "card-payment") < minimumPaymentCents(state.credit.statementDueCents);
}

function groceryCents(state: GameState, plan: GroceryPlanId): number {
  const base = GROCERY_PLANS[plan].cents;
  const inflated = divRound(base * (10_000 + state.adjustments.groceryInflationBps), 10_000);
  const offset = getHousing(state.choices.housingId).groceryOffsetCents;
  return Math.max(8_000, inflated - offset);
}

function streamPrice(state: GameState): number {
  return state.adjustments.streamPriceCents ?? SUBSCRIPTIONS.stream.cents;
}

function pickEventId(state: GameState): string | null {
  const quiet = quietMonths(state.profile.seed);
  if (state.month !== 1 && quiet.includes(state.month)) return null;
  const ctx = lifeContext(state);
  let pool = LIFE_EVENTS.filter((event) => {
    if (state.eventsSeen.includes(event.id)) return false;
    if (!eventApplies(event, ctx)) return false;
    if (state.month === 1) return event.tier === "onboarding";
    return event.tier === "standard";
  }).filter((event) => visibleOptions(event, state).length > 0);
  if (pool.length === 0) return null;
  pool = shuffle(pool, rngFor(state.profile.seed, `pick-${state.month}`));
  if (state.lastEventTone === "negative") {
    const softer = pool.find((event) => event.tone !== "negative");
    if (softer) return softer.id;
  }
  return pool[0]?.id ?? null;
}

export function quietMonths(seed: string): number[] {
  const months = shuffle([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], rngFor(seed, "quiet"));
  return [months[0] ?? 4, months[1] ?? 8].sort((a, b) => a - b);
}

export function lifeContext(state: GameState): LifeContext {
  const housing = getHousing(state.choices.housingId);
  const job = getJob(state.choices.jobId);
  return {
    month: state.month,
    housingKind: housing.kind === "roommate" ? "roommate" : housing.kind === "family" ? "family" : "studio",
    housingId: housing.id,
    hasCar: getTransport(state.choices.transportId).kind === "car",
    hasCard: Boolean(state.credit),
    health: state.choices.healthEnrolled,
    jobId: job.id,
    overtime: job.overtime,
  };
}

function interestAmount(state: GameState, account: "savings" | "credit", month: number): number {
  return state.ledger.reduce((sum, entry) => {
    if (entry.account === account && entry.month === month && entry.category === (account === "savings" ? "interest-income" : "interest")) {
      return sum + entry.amountCents;
    }
    return sum;
  }, 0);
}

function loanInterestThisMonth(state: GameState): number {
  return state.bills
    .filter((bill) => bill.status === "paid" && bill.loanSplit)
    .reduce((sum, bill) => sum + (bill.loanSplit?.interestCents ?? 0), 0);
}

function centsLabel(cents: number): string {
  const negative = cents < 0;
  const abs = Math.abs(cents);
  return `${negative ? "-" : ""}$${Math.floor(abs / 100).toLocaleString("en-US")}.${(abs % 100).toString().padStart(2, "0")}`;
}

function cleanProfile(profile: Profile): Profile | null {
  const firstName = profile.firstName.trim().slice(0, 40);
  const lastName = profile.lastName.trim().slice(0, 40);
  const classBlock = profile.classBlock.trim().slice(0, 24);
  const seed = profile.seed.trim().slice(0, 40);
  if (!firstName || !lastName || !classBlock || !seed) return null;
  if (!["guided", "standard", "challenge"].includes(profile.mode)) return null;
  return { firstName, lastName, classBlock, seed, mode: profile.mode };
}

export function streamMonthlyCents(state: GameState): number {
  return streamPrice(state);
}

export function groceryPlanCents(state: GameState, plan: GroceryPlanId): number {
  return groceryCents(state, plan);
}
