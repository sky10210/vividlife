import { describe, expect, it } from "vitest";
import { classroomUrl } from "./classroomLink";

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
