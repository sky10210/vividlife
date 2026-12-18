import type { GroceryPlanId } from "../data/assumptions";

export type Mode = "guided" | "standard" | "challenge";
export type Phase = "paycheck" | "bills" | "plan" | "event" | "checkpoint" | "statement" | "complete";
export type AccountId = "checking" | "savings" | "credit" | "retirement";

export interface Profile {
  firstName: string;
  lastName: string;
  classBlock: string;
  seed: string;
  mode: Mode;
}

export interface Choices {
  jobId: string;
  housingId: string;
  transportId: string;
  healthEnrolled: boolean;
  retirementBps: number;
  overdraft: boolean;
  card: boolean;
  renters: "none" | "basic" | "broader";
  auto: "none" | "liability" | "full";
  futureGoalName: string;
  emergencyTargetCents: number;
  futureTargetCents: number;
  openingEmergencyCents: number;
  openingFutureCents: number;
}

export interface LedgerEntry {
  id: string;
  month: number;
  day: number;
  account: AccountId;
  amountCents: number;
  category: string;
  description: string;
  detail?: string;
}

export interface Bucket {
  id: "emergency" | "future" | "unassigned";
  name: string;
  targetCents: number;
  balanceCents: number;
}

export interface LoanState {
  name: string;
  originalCents: number;
  remainingCents: number;
  aprBps: number;
  termMonths: number;
  scheduledPaymentCents: number;
  paymentsMade: number;
  interestPaidCents: number;
  principalPaidCents: number;
}

export interface CreditState {
  limitCents: number;
  aprBps: number;
  openedMonth: number;
  /** Amount due from the statement that closed last month. */
  statementDueCents: number;
  onTimePayments: number;
  latePayments: number;
  lifetimeInterestCents: number;
  lifetimeFeesCents: number;
  lateThisMonth: boolean;
}

export interface Paystub {
  id: string;
  month: number;
  day: number;
  periodIndex: number;
  label: string;
  grossCents: number;
  healthCents: number;
  retirementCents: number;
  federalCents: number;
  stateCents: number;
  socialSecurityCents: number;
  medicareCents: number;
  netCents: number;
  matchCents: number;
  ficaWagesCents: number;
  incomeTaxWagesCents: number;
  ssWagesCents: number;
  medicareWagesCents: number;
  ytdGrossCents: number;
}

export interface Bill {
  id: string;
  name: string;
  detail: string;
  category: string;
  amountCents: number;
  kind: "standard" | "card" | "loan" | "arrear";
  status: "due" | "paid" | "skipped";
  loanSplit?: { interestCents: number; principalCents: number };
}

export interface QueuedBill {
  name: string;
  category: string;
  amountCents: number;
  detail: string;
  loanSplit?: { interestCents: number; principalCents: number };
}

export interface QueuedIncome {
  description: string;
  amountCents: number;
}

export interface ClaimRecord {
  month: number;
  description: string;
  lossCents: number;
  insurancePaysCents: number;
  studentPaysCents: number;
  peril: string;
}

export interface DecisionRecord {
  month: number;
  title: string;
  choice: string;
  consequence: string;
}

export interface MonthSnapshot {
  month: number;
  checkingCents: number;
  savingsCents: number;
  creditCents: number;
  retirementCents: number;
  loanRemainingCents: number;
  netWorthCents: number;
  score: number | null;
  savingsInterestCents: number;
  cardInterestCents: number;
  loanInterestCents: number;
}

export interface CheckpointProgress {
  id: string;
  mainAttempts: number;
  mainPoints: number;
  mainDone: boolean;
  challengeAttempts: number;
  challengePoints: number;
  challengeDone: boolean;
  challengeAsked: boolean;
  orderMain: string[];
  orderChallenge: string[];
  feedback: string | null;
  reveal: string | null;
  readyToContinue: boolean;
}

export interface PlanState {
  grocery: GroceryPlanId;
  groceryOnCard: boolean;
  subscriptions: { stream: boolean; music: boolean; gym: boolean };
  savingsCents: number;
  savingsBucket: "emergency" | "future";
  optionalPurchaseId: string | null;
}

export interface StandingPlan extends PlanState {
  card: "full" | "minimum";
}

export interface Adjustments {
  hourlyDeltaCents: number;
  rentDeltaCents: number;
  groceryInflationBps: number;
  pendingHoursBps: number | null;
  streamPriceCents: number | null;
  streamLockedOff: boolean;
}

export type PaceId = "mini" | "lesson" | "block" | "extended";

export type StudyMeasure = "active" | "legacy-elapsed" | "sample";

export interface Assignment {
  unitIds: string[];
  capstone: boolean;
  pace: PaceId;
}

export interface QuestionProgress {
  attempts: number;
  points: number;
  done: boolean;
  feedback: string | null;
  reveal: string | null;
}

export interface PathState {
  assignment: Assignment;
  questions: Record<string, QuestionProgress>;
}

export interface StudyClock {
  startedAt: string;
  endedAt: string | null;
  activeMs: number;
  /** Hidden tabs and pauses longer than this are left out of active time. */
  idleAfterMs: number;
  areas: Record<string, number>;
  measured: StudyMeasure;
}

export interface GameState {
  version: 1;
  profile: Profile;
  choices: Choices;
  month: number;
  phase: Phase;
  ledger: LedgerEntry[];
  buckets: Bucket[];
  loan: LoanState | null;
  credit: CreditState | null;
  assets: { securityDepositCents: number; carValueCents: number };
  adjustments: Adjustments;
  paystubs: Paystub[];
  bills: Bill[];
  queuedBills: QueuedBill[];
  queuedIncome: QueuedIncome[];
  claims: ClaimRecord[];
  decisions: DecisionRecord[];
  snapshots: MonthSnapshot[];
  eventsSeen: string[];
  currentEventId: string | null;
  eventResolved: boolean;
  lastEventTone: "positive" | "negative" | "neutral" | null;
  checkpoints: Record<string, CheckpointProgress>;
  activeCheckpointId: string | null;
  plan: PlanState | null;
  standing: StandingPlan | null;
  transferSeq: number;
  cardPaySeq: number;
  startedAt: string;
  finishedAt: string | null;
  elapsedMs: number;
  certificateId: string | null;
  masteryEarned: number;
  masteryMax: number;
  achievement: string | null;
  notice: string | null;
  path: PathState;
  study: StudyClock;
}

export const SAVE_VERSION = 1 as const;
