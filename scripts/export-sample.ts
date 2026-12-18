import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { buildCertificatePdf } from "../src/brand/certificatePdf";
import { certificateFacts } from "../src/brand/certificateFacts";
import { buildReportPdf, financialReportFilename } from "../src/brand/reportPdf";
import { createGame, reduce } from "../src/sim/game";
import { buildDemoClass } from "../src/teacher/demoClass";
import { exportSave, importSave } from "../src/sim/save";

const assets = {
  logo: readFileSync("src/brand/logo-mark.png"),
  regular: readFileSync("src/brand/fonts/Poppins-Regular.ttf"),
  bold: readFileSync("src/brand/fonts/Poppins-Bold.ttf"),
};

const requested = process.argv[2];
const out = requested && (requested.startsWith("/") || requested.startsWith(".")) ? requested : "/tmp/vivid-preview";
mkdirSync(out, { recursive: true });

const created = createGame({
  profile: { firstName: "Avery", lastName: "Chen", classBlock: "Block 3", seed: "cert-pdf", mode: "guided" },
  choices: {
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
  },
  now: "2026-09-01T14:00:00.000Z",
  assignment: { unitIds: ["u01"], capstone: false, pace: "mini" },
});
if (!created.ok) throw new Error(created.message);
let state = reduce(created.state, { type: "record_active", deltaMs: 18 * 60_000, area: "u01" });
state = reduce(state, { type: "answer_unit", questionId: "u01-opportunity", value: "groceries", at: "2026-09-01T14:20:00.000Z" });
const facts = certificateFacts(state);
const bytes = await buildCertificatePdf(state, assets);
writeFileSync(`${out}/${facts.filename}`, bytes);
const report = await buildReportPdf(state, assets);
writeFileSync(`${out}/${financialReportFilename(state)}`, report);

const avery = buildDemoClass()[0];
if (!avery) throw new Error("missing demo learner");
const demoState = importSave(avery.code);
const demoFacts = certificateFacts(demoState);
writeFileSync(`${out}/${demoFacts.filename}`, await buildCertificatePdf(demoState, assets));
const full = createGame({
  profile: { firstName: "Avery", lastName: "Chen", classBlock: "Block 3", seed: "path-shot", mode: "guided" },
  choices: created.state.choices,
  now: "2026-09-01T14:00:00.000Z",
});
if (!full.ok) throw new Error(full.message);
const mini = createGame({
  profile: { firstName: "Avery", lastName: "Chen", classBlock: "Block 3", seed: "mini-shot", mode: "guided" },
  choices: created.state.choices,
  now: "2026-09-01T14:00:00.000Z",
  assignment: { unitIds: ["u01"], capstone: false, pace: "mini" },
});
if (!mini.ok) throw new Error(mini.message);
writeFileSync(
  `${out}/saves.json`,
  JSON.stringify({ full: exportSave(full.state), mini: exportSave(mini.state) }),
);
console.log(facts.filename);
console.log(demoFacts.filename);
