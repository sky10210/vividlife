import { describe, expect, it } from "vitest";
import { CHECKPOINTS } from "../data/checkpoints";
import { CATEGORY_CHECKS } from "../learn/units";
import { buildDemoClass } from "./demoClass";
import {
  GRADEBOOK_COLUMNS,
  checkpointAnswerKey,
  classroomSeed,
  extractSaveCodes,
  gradebookCsv,
  loadRoster,
  masteryByStandard,
  masteryByUnit,
} from "./roster";

describe("teacher roster tools", () => {
  it("builds a classroom seed like BLOCK3-FALL26", () => {
    expect(classroomSeed("Block 3", "Fall 26")).toBe("BLOCK3-FALL26");
    expect(classroomSeed("   ", "")).toBe("CLASS-FALL26");
  });

  it("imports a fictional demo class and exports a gradebook without wealth", () => {
    const demo = buildDemoClass();
    expect(demo).toHaveLength(6);
    expect(demo.map((learner) => learner.learner)).toEqual([
      "Avery Chen",
      "Jordan Blake",
      "Sam Okonkwo",
      "Riley Nguyen",
      "Casey Alvarez",
      "Morgan Patel",
    ]);
    const loaded = loadRoster(demo.map((learner) => learner.code).join("\n\n"));
    expect(loaded.errors).toEqual([]);
    expect(loaded.learners.map((learner) => learner.learner)).toEqual(demo.map((learner) => learner.learner));
    const casey = loaded.learners.find((learner) => learner.learner === "Casey Alvarez");
    expect(casey?.complete).toBe(false);
    expect(casey?.monthReached).toBe(5);
    expect(casey?.verificationId).toBe("");
    const avery = loaded.learners.find((learner) => learner.learner === "Avery Chen");
    expect(avery?.complete).toBe(true);
    expect(avery?.verificationId).toMatch(/^VL-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
    expect(avery?.achievement).toBe("Distinction");
    expect(avery?.timeMeasure).toBe("sample");
    expect(avery?.measureLabel).toBe("Demo sample times");
    expect(avery?.activeLabel).toBe("48 minutes (demo sample)");
    expect(avery?.startedDisplay).toMatch(/September 1, 2026 at /);
    expect(avery?.startedDisplay).not.toContain("T14:");
    expect(avery?.endedDisplay).not.toContain("2026-09-01T");
    expect(avery?.activeMs).toBe(48 * 60_000);
    expect(avery?.capstoneMs).toBe(36 * 60_000);
    expect(avery?.categoryMs).toBe(12 * 60_000);
    expect(avery?.endedAt).not.toBe("");
    expect(casey?.endedAt).toBe("");
    for (const learner of loaded.learners) {
      expect(Object.keys(learner)).not.toContain("netWorthCents");
      expect(learner.decisions.length).toBeGreaterThan(0);
    }
    const csv = gradebookCsv(loaded.learners);
    expect(csv.split("\n")[0]).toBe(GRADEBOOK_COLUMNS.join(","));
    expect(csv.toLowerCase()).not.toContain("net worth");
    expect(csv.toLowerCase()).not.toContain("wealth");
    expect(csv.trim().split("\n")).toHaveLength(7);
    expect(csv).toContain("Active Time");
    expect(csv).toContain("Capstone Time");
    expect(csv).toContain("sample");
    const standards = masteryByStandard(loaded.learners);
    expect(standards.some((row) => row.id === "earning" && row.max > 0)).toBe(true);
    expect(standards.some((row) => row.id === "credit" && row.max > 0)).toBe(true);
    expect(masteryByUnit(loaded.learners).length).toBeGreaterThan(0);
    const broken = loadRoster(`${demo[0]?.code ?? ""}\nVL1.not-a-real-code`);
    expect(broken.learners).toHaveLength(1);
    expect(broken.errors).toHaveLength(1);
    expect(extractSaveCodes(`notes\n${demo[0]?.code}\n${demo[1]?.code}`)).toHaveLength(2);
  }, 60_000);

  it("includes a worked answer for every checkpoint", () => {
    const key = checkpointAnswerKey();
    expect(key).toHaveLength(CHECKPOINTS.length + CATEGORY_CHECKS.length);
    for (const id of ["u05-budget", "u05-subs", "u08-payment", "u13-scam"]) {
      expect(key.some((row) => row.id === id && row.answer.trim() !== "")).toBe(true);
    }
    for (const row of key) {
      expect(row.answer.trim()).not.toBe("");
      expect(row.exampleSteps.length).toBeGreaterThan(0);
      expect(row.standards.trim()).not.toBe("");
    }
    const match = key.find((row) => row.id === "employer-match");
    expect(match?.answer.toLowerCase()).toContain("market");
    expect(match?.answer.toLowerCase()).not.toContain("stock market, and that growth");
  });
});
