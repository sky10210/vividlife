import { CHECKPOINTS } from "../data/checkpoints";
import { formatMoney } from "../domain/money";
import { assignmentSummary, pathScore } from "../learn/progress";
import { capstoneActiveMs, categoryActiveMs, durationLabel, formatStamp, measureLabel, measureNote } from "../learn/timing";
import { CATEGORY_CHECKS } from "../learn/units";
import { importSave } from "../sim/save";
import { achievementFor, mastery } from "../sim/selectors";
import type { GameState } from "../sim/types";
import { standardLabel, unitLabel, type CurriculumUnit, type StandardId } from "../data/standards";

export interface CheckpointScore {
  id: string;
  title: string;
  unit: CurriculumUnit | null;
  standards: StandardId[];
  earned: number;
  max: number;
}

export interface LearnerReview {
  learner: string;
  block: string;
  mode: string;
  monthReached: number;
  complete: boolean;
  masteryEarned: number;
  masteryMax: number;
  masteryPercent: number;
  achievement: string;
  verificationId: string;
  seed: string;
  decisions: { month: number; title: string; choice: string }[];
  checkpoints: CheckpointScore[];
  startedAt: string;
  endedAt: string;
  startedDisplay: string;
  endedDisplay: string;
  activeMs: number;
  categoryMs: number;
  capstoneMs: number;
  activeLabel: string;
  categoryLabel: string;
  capstoneLabel: string;
  timeMeasure: string;
  measureLabel: string;
  measureNote: string;
  assignmentLabel: string;
  pathEarned: number;
  pathMax: number;
}

export interface RosterLoad {
  learners: LearnerReview[];
  states: GameState[];
  errors: { index: number; message: string }[];
}

export const GRADEBOOK_COLUMNS = [
  "Learner",
  "Block",
  "Mode",
  "Month Reached",
  "Mastery Score",
  "Achievement Level",
  "Verification ID",
  "Started",
  "Finished",
  "Active Time",
  "Category Time",
  "Capstone Time",
  "Time Measure",
] as const;

export function extractSaveCodes(raw: string): string[] {
  return raw
    .split(/(?=VL1\.)/g)
    .map((part) => part.trim())
    .filter((part) => part.startsWith("VL1."));
}

export function reviewLearner(state: GameState): LearnerReview {
  const score = mastery(state);
  const achievement =
    state.phase === "complete" && state.achievement
      ? state.achievement
      : score.max === 0
        ? "Not scored yet"
        : `${achievementFor(score.percent)} (in progress)`;
  const path = pathScore(state);
  return {
    learner: `${state.profile.firstName} ${state.profile.lastName}`.trim(),
    block: state.profile.classBlock,
    mode: modeName(state.profile.mode),
    monthReached: state.month,
    complete: state.phase === "complete",
    masteryEarned: score.earned,
    masteryMax: score.max,
    masteryPercent: score.percent,
    achievement,
    verificationId: state.certificateId ?? "",
    seed: state.profile.seed,
    decisions: state.decisions.map((decision) => ({ month: decision.month, title: decision.title, choice: decision.choice })),
    checkpoints: checkpointScores(state),
    startedAt: state.study?.startedAt ?? state.startedAt,
    endedAt: state.study?.endedAt ?? "",
    startedDisplay: formatStamp(state.study?.startedAt ?? state.startedAt),
    endedDisplay: formatStamp(state.study?.endedAt ?? null),
    activeMs: state.study?.activeMs ?? 0,
    categoryMs: categoryActiveMs(state.study),
    capstoneMs: capstoneActiveMs(state.study),
    activeLabel: durationLabel(state.study?.activeMs ?? 0, state.study?.measured),
    categoryLabel: durationLabel(categoryActiveMs(state.study), state.study?.measured),
    capstoneLabel: durationLabel(capstoneActiveMs(state.study), state.study?.measured),
    timeMeasure: state.study?.measured ?? "active",
    measureLabel: measureLabel(state.study?.measured),
    measureNote: measureNote(state.study?.measured),
    assignmentLabel: state.path ? assignmentSummary(state.path.assignment) : "Capstone only",
    pathEarned: path.earned,
    pathMax: path.max,
  };
}

export function loadRoster(raw: string): RosterLoad {
  const codes = extractSaveCodes(raw);
  if (codes.length === 0) {
    return { learners: [], states: [], errors: [{ index: 0, message: "Paste one or more save codes that start with VL1." }] };
  }
  const learners: LearnerReview[] = [];
  const states: GameState[] = [];
  const errors: RosterLoad["errors"] = [];
  codes.forEach((code, index) => {
    try {
      const state = importSave(code);
      states.push(state);
      learners.push(reviewLearner(state));
    } catch (error) {
      errors.push({ index: index + 1, message: error instanceof Error ? error.message : "That save code could not be read." });
    }
  });
  return { learners, states, errors };
}

export interface MasteryRollup {
  id: string;
  label: string;
  earned: number;
  max: number;
  percent: number | null;
  learners: number;
}

export function masteryByStandard(learners: LearnerReview[]): MasteryRollup[] {
  return rollup(learners, (row) => row.standards.map((id) => ({ id, label: standardLabel(id) })));
}

export function masteryByUnit(learners: LearnerReview[]): MasteryRollup[] {
  return rollup(learners, (row) => (row.unit ? [{ id: row.unit, label: unitLabel(row.unit) }] : []));
}

export function gradebookCsv(learners: LearnerReview[]): string {
  const lines = [GRADEBOOK_COLUMNS.join(",")];
  for (const learner of learners) {
    lines.push(
      [
        learner.learner,
        learner.block,
        learner.mode,
        String(learner.monthReached),
        `${learner.masteryEarned}/${learner.masteryMax}`,
        learner.achievement,
        learner.verificationId,
        learner.startedDisplay,
        learner.endedDisplay,
        learner.activeLabel,
        learner.categoryLabel,
        learner.capstoneLabel,
        learner.measureLabel,
      ]
        .map(csvCell)
        .join(","),
    );
  }
  return `${lines.join("\n")}\n`;
}

export function classroomSeed(block: string, term: string): string {
  const left = block.toUpperCase().replace(/[^A-Z0-9]+/g, "") || "CLASS";
  const right = term.toUpperCase().replace(/[^A-Z0-9]+/g, "") || "FALL26";
  return `${left}-${right}`;
}

export interface AnswerKeyRow {
  id: string;
  title: string;
  month: number;
  unit: string;
  standards: string;
  prompt: string;
  answer: string;
  why: string;
  exampleTitle: string;
  exampleSteps: string[];
}

export function checkpointAnswerKey(): AnswerKeyRow[] {
  const monthRows = CHECKPOINTS.map((item) => ({
    id: item.id,
    title: item.title,
    month: item.month,
    unit: unitLabel(item.unit),
    standards: item.standards.map((id) => standardLabel(id)).join(", "),
    prompt: item.main.prompt,
    answer: answerText(item.main),
    why: item.main.whyRight,
    exampleTitle: item.exampleTitle,
    exampleSteps: item.exampleSteps,
  }));
  const categoryRows = CATEGORY_CHECKS.map((item) => ({
    id: item.id,
    title: item.title,
    month: 0,
    unit: item.curriculumUnit ? unitLabel(item.curriculumUnit) : "Category lesson",
    standards: item.standards.map((id) => standardLabel(id)).join(", "),
    prompt: item.question.prompt,
    answer: answerText(item.question),
    why: item.question.whyRight,
    exampleTitle: "Category checkpoint",
    exampleSteps: ["Scored on the learning path with the same two-attempt rule as a month checkpoint."],
  }));
  return [...monthRows, ...categoryRows];
}

function checkpointScores(state: GameState): CheckpointScore[] {
  const rows: CheckpointScore[] = [];
  for (const [id, progress] of Object.entries(state.checkpoints)) {
    const def = CHECKPOINTS.find((item) => item.id === id);
    if (!def) continue;
    if (progress.mainDone || progress.mainAttempts > 0) {
      rows.push({
        id,
        title: def.title,
        unit: def.unit,
        standards: def.standards,
        earned: progress.mainPoints,
        max: 10,
      });
    }
    if (progress.challengeAsked) {
      rows.push({
        id: `${id}:extra`,
        title: `${def.title} (extra question)`,
        unit: def.unit,
        standards: def.standards,
        earned: progress.challengePoints,
        max: 10,
      });
    }
  }
  if (state.path) {
    for (const [id, progress] of Object.entries(state.path.questions)) {
      const def = CATEGORY_CHECKS.find((item) => item.id === id);
      if (!def || (!progress.done && progress.attempts === 0)) continue;
      rows.push({
        id,
        title: def.title,
        unit: def.curriculumUnit,
        standards: def.standards,
        earned: progress.points,
        max: 10,
      });
    }
  }
  return rows;
}

function rollup(learners: LearnerReview[], keysFor: (row: CheckpointScore) => { id: string; label: string }[]): MasteryRollup[] {
  const map = new Map<string, { label: string; earned: number; max: number; learners: Set<string> }>();
  for (const learner of learners) {
    for (const row of learner.checkpoints) {
      for (const key of keysFor(row)) {
        const current = map.get(key.id) ?? { label: key.label, earned: 0, max: 0, learners: new Set<string>() };
        current.earned += row.earned;
        current.max += row.max;
        current.learners.add(`${learner.learner}|${learner.seed}`);
        map.set(key.id, current);
      }
    }
  }
  return [...map.entries()].map(([id, row]) => ({
    id,
    label: row.label,
    earned: row.earned,
    max: row.max,
    percent: row.max === 0 ? null : Math.round((row.earned * 1000) / row.max) / 10,
    learners: row.learners.size,
  }));
}

function answerText(question: (typeof CHECKPOINTS)[number]["main"]): string {
  if (question.kind === "numeric") {
    if (question.unit === "cents") return formatMoney(question.answer ?? 0);
    if (question.unit === "percent") return `${question.answer ?? 0}%`;
    return String(question.answer ?? "");
  }
  return question.options?.find((option) => option.correct)?.text ?? "";
}

function modeName(mode: string): string {
  if (mode === "guided") return "Guided";
  if (mode === "challenge") return "Challenge";
  return "Standard";
}

function csvCell(value: string): string {
  if (/[",\n]/.test(value)) return `"${value.replaceAll('"', '""')}"`;
  return value;
}
