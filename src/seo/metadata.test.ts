import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("course metadata", () => {
  for (const file of ["index.html", "src/gate/shell.html"]) {
    it(`${file} names the course, describes it, and keeps checkout off the page`, () => {
      const html = readFileSync(file, "utf8");
      expect(html).toContain("<title>VividLife: The Real World Simulator | VividLessons</title>");
      expect(html).toContain('name="description"');
      expect(html).toContain('property="og:title"');
      expect(html).toContain('property="og:description"');
      expect(html).toContain('"@type": "Course"');
      expect(html).toContain("Live checkout is not enabled");
      expect(html).toContain("noindex");
      expect(html.toLowerCase()).not.toContain("stripe");
    });
  }
});
