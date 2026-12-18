import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import { createGame } from "../sim/game";
import { certificateFacts } from "./certificateFacts";
import { buildCertificatePdf } from "./certificatePdf";
import { buildReportPdf } from "./reportPdf";
import type { Choices } from "../sim/types";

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

const assets = {
  logo: readFileSync(new URL("./logo-mark.png", import.meta.url)),
  regular: readFileSync(new URL("./fonts/Poppins-Regular.ttf", import.meta.url)),
  bold: readFileSync(new URL("./fonts/Poppins-Bold.ttf", import.meta.url)),
};

describe("certificate PDF", () => {
  it("puts the learner, SKU, times, score, and upload instructions in a landscape letter PDF", async () => {
    const created = createGame({
      profile: { firstName: "Avery", lastName: "Chen", classBlock: "Block 3", seed: "cert-pdf", mode: "guided" },
      choices,
      now: "2026-09-01T14:00:00.000Z",
      assignment: { unitIds: ["u01"], capstone: false, pace: "mini" },
    });
    if (!created.ok) throw new Error(created.message);
    const { reduce } = await import("../sim/game");
    const state = reduce(created.state, {
      type: "answer_unit",
      questionId: "u01-opportunity",
      value: "groceries",
      at: "2026-09-01T14:20:00.000Z",
    });
    const facts = certificateFacts(state);
    expect(facts.filename).toBe(`VividLife-Certificate-Avery-Chen-${facts.certificateId}.pdf`);
    expect(facts.instructions).toMatch(/Google Classroom/);
    expect(facts.instructions).toMatch(/Canvas/);
    expect(facts.instructions).toMatch(/drop box/i);
    expect(facts.activity).toBe("VividLife: The Real World Simulator");
    expect(facts.sku).toBe("VL-LIFE-001-INTERACTIVE");
    expect(facts.startedAt).toBe("2026-09-01T14:00:00.000Z");
    expect(facts.endedAt).toBe("2026-09-01T14:20:00.000Z");
    expect(facts.startedDisplay).toMatch(/^September 1, 2026 at \d{1,2}:\d{2}\s[AP]M$/);
    expect(facts.endedDisplay).toMatch(/^September 1, 2026 at \d{1,2}:\d{2}\s[AP]M$/);
    expect(facts.startedDisplay).not.toContain("2026-09-01T");
    expect(facts.footer).not.toContain("Example / Placeholder Offers");
    expect(facts.assessmentScore).toBe("10 / 10 (100%)");
    expect(facts.achievement).toBe("Distinction");

    const bytes = await buildCertificatePdf(state, assets);
    const pdf = await PDFDocument.load(bytes);
    expect(pdf.getPageCount()).toBe(1);
    expect(pdf.getPage(0).getSize()).toEqual({ width: 792, height: 612 });
    const subject = pdf.getSubject() ?? "";
    expect(subject).toContain("Avery Chen");
    expect(subject).toContain("Block 3");
    expect(subject).toContain("VividLife: The Real World Simulator");
    expect(subject).toContain("VL-LIFE-001-INTERACTIVE");
    expect(subject).toContain(facts.certificateId);
    expect(subject).toContain("10 / 10 (100%)");
    expect(subject).toContain("Distinction");
    expect(subject).toContain("Guided");
    expect(subject).toContain(facts.startedDisplay);
    expect(subject).toContain(facts.endedDisplay);
    expect(subject).not.toContain("2026-09-01T");
    const dir = mkdtempSync(join(tmpdir(), "vividlife-cert-"));
    const file = join(dir, facts.filename);
    writeFileSync(file, bytes);
    const text = execFileSync("pdftotext", ["-layout", file, "-"], { encoding: "utf8" });
    expect(text).toContain("Certificate of Completion");
    expect(text).toContain("Avery Chen");
    expect(text).toContain("Block 3");
    expect(text).toContain("VividLife: The Real World Simulator");
    expect(text).toContain("VL-LIFE-001-INTERACTIVE");
    expect(text).toContain("Google Classroom");
    expect(text).toContain("Schoology");
    expect(text).toContain("Blackboard");
    expect(text).toContain(facts.certificateId);
    expect(text).toContain("VividLessons.com");
    expect(text).toContain(facts.startedDisplay);
    expect(text).toContain(facts.endedDisplay);
    expect(text).not.toContain("2026-09-01T");
    expect(text).not.toContain("Example / Placeholder Offers");
    expect(text).not.toMatch(/\bUTC\b/);
    expect(text).toContain("Distinction");
    expect(text).toContain("Guided");

    const report = await buildReportPdf(state, assets);
    const reportPdf = await PDFDocument.load(report);
    expect(reportPdf.getPage(0).getSize()).toEqual({ width: 612, height: 792 });
    expect(reportPdf.getSubject() ?? "").toContain("Avery Chen");
  });
});
