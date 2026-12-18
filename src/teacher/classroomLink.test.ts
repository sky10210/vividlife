import { describe, expect, it } from "vitest";
import { classPageUrl, classroomUrl, createClassCode, normalizeClassCode, readClassCode, readLocationEntry } from "./classroomLink";

describe("classroom link", () => {
  it("adds a seed query and replaces an older one", () => {
    expect(classroomUrl("http://127.0.0.1:4173/index.html", "BLOCK3-FALL26")).toBe(
      "http://127.0.0.1:4173/index.html?seed=BLOCK3-FALL26",
    );
    expect(classroomUrl("http://192.168.1.20:4173/?seed=OLD", "Block 3")).toBe("http://192.168.1.20:4173/?seed=Block+3");
  });

  it("drops the seed when the field is empty", () => {
    expect(classroomUrl("http://127.0.0.1:4173/?seed=BLOCK3-FALL26#week", "  ")).toBe("http://127.0.0.1:4173/");
  });
});

describe("class page link", () => {
  it("puts the class code in the query and strips teacher and seed flags", () => {
    expect(classPageUrl("http://127.0.0.1:4173/index.html?teacher=1&seed=OLD#desk", "p4k2mq")).toBe(
      "http://127.0.0.1:4173/index.html?class=P4K2MQ",
    );
    expect(classPageUrl("https://sky10210.github.io/vividlife/?class=OLD", "period 2")).toBe(
      "https://sky10210.github.io/vividlife/?class=PERIOD2",
    );
  });

  it("reads a class link as the student entry", () => {
    expect(readClassCode("?class=ab-12")).toBe("AB12");
    expect(readClassCode("?class=no")).toBe("");
    expect(normalizeClassCode("  block 3 ")).toBe("BLOCK3");
    expect(readLocationEntry("?class=PERIOD2&teacher=1")).toEqual({ kind: "class", code: "PERIOD2" });
    expect(readLocationEntry("?teacher=1")).toEqual({ kind: "teacher" });
    expect(readLocationEntry("")).toEqual({ kind: "home" });
  });

  it("creates a short class code", () => {
    expect(createClassCode()).toMatch(/^[A-Z2-9]{6}$/);
  });
});
