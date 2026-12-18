import type { Choices, Profile } from "../sim/types";
import { exportSave } from "../sim/save";
import { quietMonths } from "../sim/game";
import { LIFE_EVENTS } from "../data/events";
import { categoryCheck } from "../learn/units";
import { playSample, type SamplePolicy } from "./playSample";

export interface DemoLearner {
  learner: string;
  note: string;
  code: string;
}

interface Spec {
  profile: Profile;
  choices: Choices;
  policy: SamplePolicy;
  untilMonth?: number;
  note: string;
}

const BASE: Choices = {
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
};

const SPECS: Spec[] = [
  {
    note: "Guided, careful checkpoints, parks and a roommate.",
    profile: { firstName: "Avery", lastName: "Chen", classBlock: "Block 3", seed: "BLOCK3-FALL26", mode: "guided" },
    choices: { ...BASE, retirementBps: 400 },
    policy: "careful",
  },
  {
    note: "Standard, careful checkpoints, clinic aide and family housing.",
    profile: { firstName: "Jordan", lastName: "Blake", classBlock: "Block 3", seed: "BLOCK3-FALL26", mode: "standard" },
    choices: { ...BASE, jobId: "clinic-aide", housingId: "family-home", transportId: "city-transit" },
    policy: "careful",
  },
  {
    note: "Challenge, missed checkpoints, warehouse job and a car.",
    profile: { firstName: "Sam", lastName: "Okonkwo", classBlock: "Block 3", seed: "BLOCK3-FALL26", mode: "challenge" },
    choices: {
      ...BASE,
      jobId: "warehouse-associate",
      housingId: "oak-studio",
      transportId: "used-car",
      auto: "liability",
      renters: "none",
      healthEnrolled: false,
      retirementBps: 0,
    },
    policy: "risky",
  },
  {
    note: "Standard, missed checkpoints, no learning card, bike.",
    profile: { firstName: "Riley", lastName: "Nguyen", classBlock: "Block 3", seed: "BLOCK3-FALL26", mode: "standard" },
    choices: { ...BASE, transportId: "bike-walk", card: false, auto: "none" },
    policy: "mixed",
  },
  {
    note: "Guided and still in month 5. No verification id yet.",
    profile: { firstName: "Casey", lastName: "Alvarez", classBlock: "Block 3", seed: "BLOCK3-SPRING", mode: "guided" },
    choices: { ...BASE, jobId: "clinic-aide", housingId: "family-home", card: false },
    policy: "careful",
    untilMonth: 5,
  },
  {
    note: "Standard, missed checkpoints, same parks setup as Avery with a different seed.",
    profile: { firstName: "Morgan", lastName: "Patel", classBlock: "Block 3", seed: "BLOCK3-FALL26-B", mode: "standard" },
    choices: { ...BASE },
    policy: "mixed",
  },
];

let cache: DemoLearner[] | null = null;

const SAMPLE_MINUTES = [48, 55, 61, 44, 22, 50];
const SAMPLE_CAPSTONE_MINUTES = [36, 40, 50, 32, 22, 38];
const SAMPLE_UNITS = ["u03", "u05", "u07", "u08", "u04", "u13"];

export function buildDemoClass(): DemoLearner[] {
  cache ??= SPECS.map((spec, index) => {
    const state = playSample(spec.profile, spec.choices, spec.policy, spec.untilMonth);
    const unitId = SAMPLE_UNITS[index] ?? "u03";
    const check = categoryCheck(`${unitId}-fica`) ?? categoryCheck(`${unitId}-budget`) ?? categoryCheck(`${unitId}-interest`) ?? categoryCheck(`${unitId}-payment`) ?? categoryCheck(`${unitId}-overdraft`) ?? categoryCheck(`${unitId}-scam`);
    state.path.assignment = { unitIds: [unitId], capstone: true, pace: index % 2 === 0 ? "lesson" : "block" };
    if (!spec.untilMonth && check) {
      state.path.questions[check.id] = {
        attempts: 1,
        points: 10,
        done: true,
        feedback: "Sample category score on the fictional demo class.",
        reveal: null,
      };
    }
    const activeMs = (SAMPLE_MINUTES[index] ?? 30) * 60_000;
    const capstoneMs = (SAMPLE_CAPSTONE_MINUTES[index] ?? 20) * 60_000;
    state.study.measured = "sample";
    state.study.activeMs = activeMs;
    state.study.areas = { capstone: capstoneMs, [unitId]: activeMs - capstoneMs };
    state.study.endedAt = spec.untilMonth ? null : new Date(Date.parse(state.study.startedAt) + activeMs + 15 * 60_000).toISOString();
    return {
      learner: `${spec.profile.firstName} ${spec.profile.lastName}`,
      note: `${spec.note} Sample active time is stamped for the teacher demo.`,
      code: exportSave(state),
    };
  });
  return cache;
}

export function demoClassCodes(): string {
  return buildDemoClass()
    .map((learner) => learner.code)
    .join("\n");
}

export interface SeedPreview {
  seed: string;
  quietMonths: number[];
  events: { month: number; title: string }[];
}

export function previewSeed(seed: string): SeedPreview {
  const state = playSample(
    { firstName: "Preview", lastName: "Learner", classBlock: "Preview", seed, mode: "standard" },
    BASE,
    "careful",
  );
  const titles = new Map(LIFE_EVENTS.map((event) => [event.title, event.id]));
  return {
    seed,
    quietMonths: quietMonths(seed),
    events: state.decisions
      .filter((decision) => titles.has(decision.title))
      .map((decision) => ({ month: decision.month, title: decision.title })),
  };
}
