/** @vitest-environment jsdom */
import { beforeEach, describe, expect, it } from "vitest";
import { clearTeacherProfile, readTeacherProfile, TEACHER_PROFILE_KEY, writeTeacherProfile } from "./profile";

beforeEach(() => {
  localStorage.clear();
});

describe("teacher profile", () => {
  it("remembers a teacher in this browser and forgets them on sign out", () => {
    const saved = writeTeacherProfile({
      name: "  Jordan Hale  ",
      school: "Riverbend High",
      classBlock: "Block 3",
      seed: "BLOCK3-FALL26",
      pace: "lesson",
    });
    expect(saved.name).toBe("Jordan Hale");
    expect(readTeacherProfile()).toEqual(saved);
    expect(localStorage.getItem(TEACHER_PROFILE_KEY)).toContain("Jordan Hale");
    expect(localStorage.getItem(TEACHER_PROFILE_KEY)).not.toContain("student");
    clearTeacherProfile();
    expect(readTeacherProfile()).toBeNull();
  });

  it("refuses a blank name", () => {
    expect(() => writeTeacherProfile({ name: "   ", school: "", classBlock: "", seed: "", pace: "mini" })).toThrow(/teacher name/i);
  });
});
