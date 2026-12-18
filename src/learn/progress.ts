import { certificateCode } from "../domain/rng";
import { gradeQuestion, missFeedback, revealAnswer } from "./score";
import { emptyStudy } from "./timing";
import { CAPSTONE, CATEGORY_CHECKS, PATH_UNITS, categoryCheck, checksForUnit, PACES } from "./units";
import { achievementFor } from "../sim/selectors";
import type { Assignment, GameState, PaceId, PathState, QuestionProgress } from "../sim/types";

const PACE_IDS = new Set<PaceId>(PACES.map((pace) => pace.id));

export function defaultAssignment(): Assignment {
  return { unitIds: PATH_UNITS.map((unit) => unit.id), capstone: true, pace: "lesson" };
}

export function capstoneAssignment(pace: PaceId = "extended"): Assignment {
  return { unitIds: [], capstone: true, pace };
}

export function emptyPath(assignment: Assignment = defaultAssignment()): PathState {
  return { assignment: normalizeAssignment(assignment), questions: {} };
}

export function normalizeAssignment(input: Partial<Assignment> | undefined): Assignment {
  const pace = input?.pace && PACE_IDS.has(input.pace) ? input.pace : "lesson";
  const seen = new Set<string>();
  const unitIds: string[] = [];
  for (const id of input?.unitIds ?? []) {
    if (!PATH_UNITS.some((unit) => unit.id === id) || seen.has(id)) continue;
    seen.add(id);
    unitIds.push(id);
  }
  const capstone = Boolean(input?.capstone);
  if (unitIds.length === 0 && !capstone) return { unitIds: [], capstone: true, pace };
  return { unitIds, capstone, pace };
}

export function formatAssignment(assignment: Assignment): string {
  const parts = ["VL-ASSIGN", assignment.pace, ...assignment.unitIds];
  if (assignment.capstone) parts.push("capstone");
  return parts.join(".");
}

export function parseAssignment(code: string): Assignment | null {
  const bits = code.trim().toLowerCase().split(".").filter(Boolean);
  if (bits[0] !== "vl-assign" || bits.length < 3) return null;
  if (!PACE_IDS.has(bits[1] as PaceId)) return null;
  const rest = bits.slice(2);
  const capstone = rest.includes("capstone");
  const unitIds = rest.filter((id) => id !== "capstone");
  if (unitIds.some((id) => !PATH_UNITS.some((unit) => unit.id === id))) return null;
  if (unitIds.length === 0 && !capstone) return null;
  return normalizeAssignment({ pace: bits[1] as PaceId, unitIds, capstone });
}

export function paceLabel(pace: PaceId): string {
  return PACES.find((item) => item.id === pace)?.label ?? pace;
}

export function assignedQuestionIds(assignment: Assignment): string[] {
  return assignment.unitIds.flatMap((unitId) => checksForUnit(unitId).map((item) => item.id));
}

export function freshQuestion(): QuestionProgress {
  return { attempts: 0, points: 0, done: false, feedback: null, reveal: null };
}

export function isUnitUnlocked(state: GameState, unitId: string): boolean {
  const order = state.path.assignment.unitIds;
  const index = order.indexOf(unitId);
  if (index < 0) return false;
  return order.slice(0, index).every((id) => isUnitDone(state, id));
}

export function isUnitDone(state: GameState, unitId: string): boolean {
  const checks = checksForUnit(unitId);
  return checks.length > 0 && checks.every((item) => state.path.questions[item.id]?.done);
}

export function pathProgress(state: GameState): { done: number; total: number } {
  const total = state.path.assignment.unitIds.length;
  const done = state.path.assignment.unitIds.filter((id) => isUnitDone(state, id)).length;
  return { done, total };
}

export function categoriesComplete(state: GameState): boolean {
  return state.path.assignment.unitIds.every((id) => isUnitDone(state, id));
}

export function capstoneUnlocked(state: GameState): boolean {
  return state.path.assignment.capstone && categoriesComplete(state);
}

export function pathScore(state: GameState): { earned: number; max: number; percent: number } {
  const ids = assignedQuestionIds(state.path.assignment);
  let earned = 0;
  for (const id of ids) {
    const progress = state.path.questions[id];
    if (progress?.done) earned += progress.points;
  }
  const max = ids.length * 10;
  const percent = max === 0 ? 0 : Math.round((earned * 1000) / max) / 10;
  return { earned, max, percent };
}

export function applyUnitAnswer(state: GameState, questionId: string, value: string, at: string): string | null {
  const question = categoryCheck(questionId);
  if (!question) return "That practice question is not in this course.";
  if (!state.path.assignment.unitIds.includes(question.unitId)) return "That lesson is not part of this assignment.";
  if (!isUnitUnlocked(state, question.unitId)) return "Finish the earlier lesson in this assignment first.";
  const current = state.path.questions[questionId] ?? freshQuestion();
  if (current.done) return null;
  const correct = gradeQuestion(question.question, value);
  const next: QuestionProgress = { ...current, attempts: current.attempts + 1 };
  if (correct) {
    next.points = next.attempts === 1 ? 10 : 5;
    next.done = true;
    next.feedback = question.question.whyRight;
    next.reveal = null;
  } else if (next.attempts >= 2) {
    next.points = 0;
    next.done = true;
    next.feedback = missFeedback(question.question, value);
    next.reveal = revealAnswer(question.question);
  } else {
    next.points = 0;
    next.feedback = missFeedback(question.question, value);
    next.reveal = null;
  }
  state.path.questions[questionId] = next;
  if (categoriesComplete(state) && !state.path.assignment.capstone && !state.certificateId) {
    issuePathCertificate(state, at);
  }
  return null;
}

export function issuePathCertificate(state: GameState, at: string): void {
  const score = pathScore(state);
  const payload = [
    state.profile.firstName.trim().toUpperCase(),
    state.profile.lastName.trim().toUpperCase(),
    state.profile.classBlock.trim().toUpperCase(),
    state.profile.seed,
    state.profile.mode,
    "PATH",
    String(score.earned),
    String(score.max),
    formatAssignment(state.path.assignment),
  ].join("|");
  state.certificateId = certificateCode(payload);
  state.masteryEarned = score.earned;
  state.masteryMax = score.max;
  state.achievement = achievementFor(score.percent);
  state.study.endedAt = state.study.endedAt ?? at;
  state.finishedAt = state.finishedAt ?? at;
}

export function ensureLearning(state: GameState): GameState {
  const path = state.path?.assignment
    ? { assignment: normalizeAssignment(state.path.assignment), questions: state.path.questions ?? {} }
    : emptyPath(capstoneAssignment());
  const study = state.study?.startedAt
    ? {
        ...emptyStudy(state.study.startedAt),
        ...state.study,
        areas: state.study.areas ?? {},
        idleAfterMs: state.study.idleAfterMs || 120_000,
      }
    : {
        ...emptyStudy(state.startedAt),
        endedAt: state.finishedAt,
        activeMs: state.elapsedMs,
        areas: state.elapsedMs > 0 ? { capstone: state.elapsedMs } : {},
        measured: "legacy-elapsed" as const,
      };
  return { ...state, path, study };
}

export function assignmentSummary(assignment: Assignment): string {
  if (assignment.unitIds.length === 0 && assignment.capstone) return `${paceLabel(assignment.pace)} · Capstone only`;
  const names = assignment.unitIds.map((id) => PATH_UNITS.find((unit) => unit.id === id)?.title ?? id);
  const tail = assignment.capstone ? `${names.length} categories, then the capstone` : `${names.length} categories, no capstone`;
  return `${paceLabel(assignment.pace)} · ${tail}`;
}

export const CAPSTONE_TITLE = CAPSTONE.title;

export function scoredCategoryIds(): string[] {
  return CATEGORY_CHECKS.map((item) => item.id);
}
