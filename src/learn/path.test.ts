import { describe, expect, it } from "vitest";
import { standardsCrosswalk } from "../data/crosswalk";
import { cardInterestCents } from "../domain/creditMath";
import { formatMoney } from "../domain/money";
import { runPractice } from "./practice";
import { formatAssignment, parseAssignment, pathScore } from "./progress";
import { shouldCountActive } from "./timing";
import { CATEGORY_CHECKS } from "./units";
import { createGame, reduce } from "../sim/game";
import { exportSave, importSave } from "../sim/save";
import type { Choices, GameState } from "../sim/types";

const choices: Choices = {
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

function start(unitIds: string[], capstone: boolean): GameState {
  const created = createGame({
    profile: { firstName: "Avery", lastName: "Chen", classBlock: "Block 3", seed: "path-test", mode: "guided" },
    choices,
    now: "2026-09-01T14:00:00.000Z",
    assignment: { unitIds, capstone, pace: "lesson" },
  });
  if (!created.ok) throw new Error(created.message);
  return created.state;
}

describe("category path", () => {
  it("scores a category checkpoint with the two-attempt rule and unlocks the next lesson", () => {
    let state = start(["u01", "u04"], false);
    state = reduce(state, { type: "answer_unit", questionId: "u04-overdraft", value: "decline", at: "2026-09-01T14:05:00.000Z" });
    expect(state.notice).toMatch(/earlier lesson/i);
    expect(state.path.questions["u04-overdraft"]).toBeUndefined();

    state = reduce(state, { type: "answer_unit", questionId: "u01-opportunity", value: "zero", at: "2026-09-01T14:06:00.000Z" });
    expect(state.path.questions["u01-opportunity"]?.done).toBe(false);
    expect(state.path.questions["u01-opportunity"]?.points).toBe(0);
    expect(state.certificateId).toBeNull();

    state = reduce(state, { type: "answer_unit", questionId: "u01-opportunity", value: "groceries", at: "2026-09-01T14:07:00.000Z" });
    expect(state.path.questions["u01-opportunity"]).toMatchObject({ attempts: 2, points: 5, done: true });

    state = reduce(state, { type: "answer_unit", questionId: "u04-overdraft", value: "fee", at: "2026-09-01T14:08:00.000Z" });
    state = reduce(state, { type: "answer_unit", questionId: "u04-overdraft", value: "savings", at: "2026-09-01T14:09:00.000Z" });
    expect(state.path.questions["u04-overdraft"]).toMatchObject({ attempts: 2, points: 0, done: true });
    expect(state.path.questions["u04-overdraft"]?.reveal).toMatch(/declines/i);
    expect(state.certificateId).toMatch(/^VL-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
    expect(pathScore(state)).toMatchObject({ earned: 5, max: 20 });
    expect(state.ledger.length).toBe(start(["u01"], false).ledger.length);
  });

  it("gives full credit on the first correct answer and keeps the capstone closed until categories are done", () => {
    let state = start(["u01"], true);
    state = reduce(state, { type: "answer_unit", questionId: "u01-opportunity", value: "groceries", at: "2026-09-01T14:10:00.000Z" });
    expect(state.path.questions["u01-opportunity"]?.points).toBe(10);
    expect(state.certificateId).toBeNull();
    expect(state.phase).toBe("paycheck");
  });

  it("round-trips an assignment code and adds the four new checkpoints to the crosswalk", () => {
    const assignment = parseAssignment("VL-ASSIGN.block.u05.u08.u13.capstone");
    expect(assignment).toEqual({ pace: "block", unitIds: ["u05", "u08", "u13"], capstone: true });
    expect(formatAssignment(assignment!)).toBe("VL-ASSIGN.block.u05.u08.u13.capstone");
    expect(parseAssignment("VL-ASSIGN.lesson.nope")).toBeNull();

    const units = standardsCrosswalk().units;
    expect(units.find((unit) => unit.id === "budgeting-inflation")?.checkpoints.some((item) => item.id === "u05-budget")).toBe(true);
    expect(units.find((unit) => unit.id === "subscriptions")?.checkpoints.some((item) => item.id === "u05-subs")).toBe(true);
    expect(units.find((unit) => unit.id === "transportation")?.checkpoints.some((item) => item.id === "u08-payment")).toBe(true);
    expect(units.find((unit) => unit.id === "consumer-protection")?.checkpoints.some((item) => item.id === "u13-scam")).toBe(true);
    for (const id of ["budgeting-inflation", "subscriptions", "transportation", "consumer-protection"]) {
      expect(units.find((unit) => unit.id === id)?.note ?? "").not.toMatch(/No scored checkpoint/);
    }
    expect(standardsCrosswalk().domains.find((domain) => domain.id === "investing")?.note).toMatch(/N\/A/);
    expect(CATEGORY_CHECKS.map((item) => item.id)).toEqual([
      "u01-opportunity",
      "u02-wage",
      "u03-fica",
      "u04-overdraft",
      "u05-budget",
      "u05-subs",
      "u06-deposit",
      "u07-interest",
      "u08-payment",
      "u09-gap",
      "u10-deductible",
      "u11-match",
      "u12-grant",
      "u13-scam",
    ]);
  });

  it("runs the classroom calculators in integer cents", () => {
    const paycheck = runPractice("paycheck", { gross: "1600" });
    if (!paycheck.ok) throw new Error(paycheck.message);
    expect(paycheck.result.lines.find((line) => line.label === "Net pay")?.value).toBe(formatMoney(132_145));
    const card = runPractice("card", { statement: "600" });
    if (!card.ok) throw new Error(card.message);
    expect(card.result.lines.find((line) => line.label === "Interest this month")?.value).toBe(formatMoney(cardInterestCents(60_000, 2199)));
    const emergency = runPractice("emergency", { essentials: "500", months: "3", saved: "200" });
    if (!emergency.ok) throw new Error(emergency.message);
    expect(emergency.result.lines.find((line) => line.label === "Still to save")?.value).toBe(formatMoney(130_000));
  });

  it("counts active time by category and leaves a finished clock alone", () => {
    expect(shouldCountActive({ visible: true, idleMs: 60_000 })).toBe(true);
    expect(shouldCountActive({ visible: false, idleMs: 0 })).toBe(false);
    expect(shouldCountActive({ visible: true, idleMs: 120_001 })).toBe(false);

    let state = start(["u03"], true);
    const ledger = state.ledger.length;
    const certificate = state.certificateId;
    state = reduce(state, { type: "record_active", deltaMs: 1000, area: "u03" });
    state = reduce(state, { type: "record_active", deltaMs: 2500, area: "capstone" });
    expect(state.study.activeMs).toBe(3500);
    expect(state.study.areas.u03).toBe(1000);
    expect(state.study.areas.capstone).toBe(2500);
    expect(state.elapsedMs).toBe(2500);
    expect(state.ledger).toHaveLength(ledger);
    expect(state.certificateId).toBe(certificate);

    state.study.endedAt = "2026-09-01T15:00:00.000Z";
    const frozen = reduce(state, { type: "record_active", deltaMs: 1000, area: "u03" });
    expect(frozen.study.activeMs).toBe(3500);
  });

  it("hydrates a save from before the learning path without changing the ledger", () => {
    const state = start([], true);
    const clone = structuredClone(state) as Partial<GameState>;
    delete clone.path;
    delete clone.study;
    const code = exportSave(clone as GameState);
    const loaded = importSave(code);
    expect(loaded.ledger).toEqual(state.ledger);
    expect(loaded.path.assignment).toEqual({ unitIds: [], capstone: true, pace: "extended" });
    expect(loaded.study.measured).toBe("legacy-elapsed");
    expect(loaded.profile.firstName).toBe("Avery");
  });
});
