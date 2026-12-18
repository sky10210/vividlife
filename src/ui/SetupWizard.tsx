import { useMemo, useState } from "react";
import {
  CARD_APR_BPS,
  CARD_LIMIT_CENTS,
  CARD_PRODUCT_NAME,
  PLACEHOLDER_STATUS,
  PRODUCT,
  STARTING_CHECKING_CENTS,
  STARTING_SAVINGS_CENTS,
} from "../data/assumptions";
import { JOB_OFFERS, JOB_OFFERS_LABEL, JOB_OFFERS_NOTE, annualRegularGrossCents } from "../data/jobOffers";
import { HOUSING_NOTE, SETUP_HOUSING } from "../data/housing";
import { TRANSPORT_NOTE, TRANSPORT_OPTIONS } from "../data/transport";
import { AUTO_PLANS, RENTERS_PLANS } from "../data/insurance";
import { CLASSROOM_SAVINGS_APY_BPS } from "../domain/savings";
import { formatMoney, parseMoneyToCents } from "../domain/money";
import { defaultAssignment, formatAssignment, parseAssignment } from "../learn/progress";
import { PACES, PATH_UNITS } from "../learn/units";
import { createGame } from "../sim/game";
import { readTeacherProfile } from "../teacher/profile";
import type { Assignment, Choices, GameState, Mode, PaceId } from "../sim/types";
import { bpsPercent, modeLabel } from "./format";
import { SiteHeader } from "./SiteHeader";
import { Money } from "./shared";

const STEPS = ["Welcome", "Learner", "Assignment", "Job offer", "Housing", "Transportation", "Banking", "Insurance", "Goals", "Review"];

interface Draft {
  firstName: string;
  lastName: string;
  classBlock: string;
  seed: string;
  mode: Mode;
  jobId: string;
  housingId: string;
  transportId: string;
  healthEnrolled: boolean;
  retirementBps: number;
  overdraft: boolean;
  card: boolean;
  renters: Choices["renters"];
  auto: Choices["auto"];
  futureGoalName: string;
  emergencyTarget: string;
  futureTarget: string;
  openingEmergency: string;
  openingFuture: string;
  acceptTightStart: boolean;
  pace: PaceId;
  unitIds: string[];
  capstone: boolean;
  assignmentCode: string;
}

const EMPTY: Draft = {
  firstName: "",
  lastName: "",
  classBlock: "",
  seed: "",
  mode: "guided",
  jobId: "",
  housingId: "",
  transportId: "",
  healthEnrolled: true,
  retirementBps: 0,
  overdraft: true,
  card: true,
  renters: "basic",
  auto: "none",
  futureGoalName: "Move-out fund",
  emergencyTarget: "1000",
  futureTarget: "500",
  openingEmergency: "200",
  openingFuture: "0",
  acceptTightStart: false,
  pace: defaultAssignment().pace,
  unitIds: defaultAssignment().unitIds,
  capstone: true,
  assignmentCode: formatAssignment(defaultAssignment()),
};

function initialDraft(classCode?: string): Draft {
  const teacher = classCode ? null : readTeacherProfile();
  const pace = teacher?.pace ?? EMPTY.pace;
  const assignment = { unitIds: EMPTY.unitIds, capstone: EMPTY.capstone, pace };
  return {
    ...EMPTY,
    classBlock: classCode || teacher?.classBlock || "",
    seed: classCode || teacher?.seed || "",
    pace,
    assignmentCode: formatAssignment(assignment),
  };
}

function currentAssignment(draft: Draft): Assignment {
  return { unitIds: draft.unitIds, capstone: draft.capstone, pace: draft.pace };
}

function AssignmentStep({ draft, patch }: { draft: Draft; patch: (partial: Partial<Draft>) => void }) {
  function apply(next: Assignment) {
    patch({ ...next, assignmentCode: formatAssignment(next) });
  }
  return (
    <div data-testid="setup-assignment">
      <p>Assign one category, a sequence, or the capstone by itself. The code can be pasted from the teacher view.</p>
      <label className="field">
        <span>Assignment code</span>
        <input
          value={draft.assignmentCode}
          onChange={(event) => {
            const value = event.target.value;
            const parsed = parseAssignment(value);
            patch(parsed ? { assignmentCode: value, unitIds: parsed.unitIds, capstone: parsed.capstone, pace: parsed.pace } : { assignmentCode: value });
          }}
        />
      </label>
      <label className="field">
        <span>Instructional time</span>
        <select value={draft.pace} onChange={(event) => apply({ ...currentAssignment(draft), pace: event.target.value as PaceId })}>
          {PACES.map((pace) => (
            <option key={pace.id} value={pace.id}>{pace.label}</option>
          ))}
        </select>
      </label>
      {PATH_UNITS.map((unit) => (
        <label className="check" key={unit.id}>
          <input
            type="checkbox"
            checked={draft.unitIds.includes(unit.id)}
            onChange={(event) => {
              const unitIds = event.target.checked ? [...draft.unitIds, unit.id] : draft.unitIds.filter((id) => id !== unit.id);
              const ordered = PATH_UNITS.map((item) => item.id).filter((id) => unitIds.includes(id));
              apply({ ...currentAssignment(draft), unitIds: ordered });
            }}
          />
          <span>Unit {unit.number}. {unit.title}</span>
        </label>
      ))}
      <label className="check">
        <input
          type="checkbox"
          checked={draft.capstone}
          onChange={(event) => apply({ ...currentAssignment(draft), capstone: event.target.checked })}
        />
        <span>Unit 14. Life After High School capstone</span>
      </label>
      <div className="actions">
        <button type="button" className="btn ghost small" onClick={() => apply(defaultAssignment())}>Full path</button>
        <button type="button" className="btn ghost small" onClick={() => apply({ unitIds: [], capstone: true, pace: draft.pace })}>Capstone only</button>
      </div>
    </div>
  );
}

function suggestSeed(first: string, last: string): string {
  const base = `${first}${last}`.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 12) || "class";
  const suffix = Math.floor(1000 + Math.random() * 9000);
  return `${base}-${suffix}`;
}

function centsField(raw: string): number | null {
  if (raw.trim() === "") return 0;
  return parseMoneyToCents(raw);
}

export function SetupWizard({
  hasSave,
  classCode = "",
  onStart,
  onResume,
  onImport,
  onTeacher,
}: {
  hasSave: boolean;
  classCode?: string;
  onStart: (state: GameState) => void;
  onResume: () => void;
  onImport: (code: string) => string | null;
  onTeacher: () => void;
}) {
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<Draft>(() => initialDraft(classCode));
  const [error, setError] = useState<string | null>(null);
  const [importCode, setImportCode] = useState("");
  const [importError, setImportError] = useState<string | null>(null);

  function patch(partial: Partial<Draft>) {
    setDraft((current) => ({ ...current, ...partial }));
    setError(null);
  }

  function chooseTransport(transportId: string) {
    const kind = TRANSPORT_OPTIONS.find((item) => item.id === transportId)?.kind;
    patch({ transportId, auto: kind === "car" ? (draft.auto === "none" ? "liability" : draft.auto) : "none" });
  }

  function buildChoices(): { choices: Choices } | { message: string } {
    const emergencyTarget = centsField(draft.emergencyTarget);
    const futureTarget = centsField(draft.futureTarget);
    const openingEmergency = centsField(draft.openingEmergency);
    const openingFuture = centsField(draft.openingFuture);
    if (emergencyTarget === null || futureTarget === null || openingEmergency === null || openingFuture === null) {
      return { message: "Enter goal amounts as dollars, like 1000 or 200.00." };
    }
    if (openingEmergency + openingFuture > STARTING_SAVINGS_CENTS) {
      return { message: `Opening buckets cannot add up to more than the ${formatMoney(STARTING_SAVINGS_CENTS)} you start with.` };
    }
    return {
      choices: {
        jobId: draft.jobId,
        housingId: draft.housingId,
        transportId: draft.transportId,
        healthEnrolled: draft.healthEnrolled,
        retirementBps: draft.retirementBps,
        overdraft: draft.overdraft,
        card: draft.card,
        renters: draft.renters,
        auto: draft.auto,
        futureGoalName: draft.futureGoalName.trim() || "Future Goal",
        emergencyTargetCents: emergencyTarget,
        futureTargetCents: futureTarget,
        openingEmergencyCents: openingEmergency,
        openingFutureCents: openingFuture,
      },
    };
  }

  const preview = useMemo(() => {
    const built = buildChoices();
    if ("message" in built) return built;
    if (!draft.firstName.trim() || !draft.lastName.trim() || !draft.classBlock.trim() || !draft.seed.trim()) {
      return { message: "Name, class block, and seed are still needed." };
    }
    return createGame({
      profile: {
        firstName: draft.firstName,
        lastName: draft.lastName,
        classBlock: draft.classBlock,
        seed: draft.seed,
        mode: draft.mode,
      },
      choices: built.choices,
      now: "2026-01-02T15:00:00.000Z",
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft]);

  function goNext() {
    if (step === 1) {
      if (!draft.firstName.trim() || !draft.lastName.trim() || !draft.classBlock.trim()) {
        setError("Enter a fictional first name, last name, and class block.");
        return;
      }
      if (!draft.seed.trim()) patch({ seed: suggestSeed(draft.firstName, draft.lastName) });
    }
    if (step === 2 && draft.unitIds.length === 0 && !draft.capstone) return setError("Choose at least one category, or the capstone.");
    if (step === 3 && !draft.jobId) return setError("Choose one example offer. These are placeholders, not verified workbook jobs.");
    if (step === 4 && !draft.housingId) return setError("Choose a housing example.");
    if (step === 5 && !draft.transportId) return setError("Choose transportation.");
    if (step === 7 && TRANSPORT_OPTIONS.find((item) => item.id === draft.transportId)?.kind === "car" && draft.auto === "none") {
      return setError("A car needs liability or full coverage before the year starts.");
    }
    setError(null);
    setStep((current) => Math.min(STEPS.length - 1, current + 1));
  }

  function start() {
    const built = buildChoices();
    if ("message" in built) return setError(built.message);
    const seed = draft.seed.trim() || suggestSeed(draft.firstName, draft.lastName);
    const created = createGame({
      profile: {
        firstName: draft.firstName,
        lastName: draft.lastName,
        classBlock: draft.classBlock,
        seed,
        mode: draft.mode,
      },
      choices: built.choices,
      now: new Date().toISOString(),
      assignment: currentAssignment(draft),
    });
    if (!created.ok) return setError(created.message);
    const tight = created.state.ledger.some((entry) => entry.category === "overdraft-fee");
    if (tight && !draft.acceptTightStart) {
      return setError("This start uses an overdraft fee. Read the warning and check the box if you still want to begin.");
    }
    onStart(created.state);
  }

  const tight = preview && "state" in preview && preview.ok && preview.state.ledger.some((entry) => entry.category === "overdraft-fee");

  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <SiteHeader product="VividLife">
        <button type="button" className="btn ghost small" onClick={onTeacher}>Teacher access</button>
      </SiteHeader>
      <main className="page" id="main">
        <header className="hero hero-compact">
          <p className="kicker">{PRODUCT.brand} · {PRODUCT.sku}</p>
          <h1>{classCode ? `Class ${classCode}` : "VividLife"}</h1>
          <p>
            Work the categories first. The 12-month simulation, the report, and the certificate come after those lessons.
            The grade is checkpoint mastery, not how much fictional money you finish with.
          </p>
          {classCode && (
            <p className="callout good" data-testid="class-entry">This link opened the student lesson for class {classCode}.</p>
          )}
        </header>
        <div className="setup-grid">
          <nav aria-label="Setup steps">
            <ol className="steps">
              {STEPS.map((label, index) => (
                <li key={label}>
                  <button type="button" aria-current={index === step ? "step" : undefined} onClick={() => index < step && setStep(index)}>
                    {index + 1}. {label}
                  </button>
                </li>
              ))}
            </ol>
          </nav>
          <section className="panel" data-testid={step === 0 ? "setup-welcome" : step === 3 ? "setup-jobs" : "setup-step"} aria-labelledby="setup-title">
            <p className="kicker">Step {step + 1} of {STEPS.length}</p>
            <div className="panel-head">
              <h2 id="setup-title">{STEPS[step]}</h2>
            </div>
            {step === 0 && (
              <Welcome
                mode={draft.mode}
                onMode={(mode) => patch({ mode })}
                hasSave={hasSave}
                onResume={onResume}
                importCode={importCode}
                setImportCode={setImportCode}
                importError={importError}
                onImport={() => {
                  const message = onImport(importCode);
                  setImportError(message);
                }}
                onTeacher={onTeacher}
                classCode={classCode}
              />
            )}
            {step === 1 && <Learner draft={draft} patch={patch} classCode={classCode} />}
            {step === 2 && <AssignmentStep draft={draft} patch={patch} />}
            {step === 3 && <Jobs selected={draft.jobId} onSelect={(jobId) => patch({ jobId })} />}
            {step === 4 && <Housing selected={draft.housingId} onSelect={(housingId) => patch({ housingId })} />}
            {step === 5 && <Transport selected={draft.transportId} onSelect={chooseTransport} />}
            {step === 6 && <Banking draft={draft} patch={patch} />}
            {step === 7 && <Insurance draft={draft} patch={patch} />}
            {step === 8 && <Goals draft={draft} patch={patch} />}
            {step === 9 && <Review draft={draft} preview={preview} tight={Boolean(tight)} patch={patch} />}
            {error && (
              <p className="callout bad" role="alert">
                {error}
              </p>
            )}
            <div className="actions">
              {step > 0 && (
                <button type="button" className="btn ghost" onClick={() => setStep((current) => current - 1)}>
                  Back
                </button>
              )}
              {step < STEPS.length - 1 && (
                <button type="button" className="btn primary" onClick={goNext}>
                  {step === 0 ? "Begin setup" : "Continue"}
                </button>
              )}
              {step === STEPS.length - 1 && (
                <button type="button" className="btn primary" onClick={start} disabled={!preview || !("ok" in preview) || !preview.ok || (Boolean(tight) && !draft.acceptTightStart)}>
                  {draft.unitIds.length > 0 ? "Start the learning path" : "Start month 1"}
                </button>
              )}
            </div>
          </section>
        </div>
      </main>
    </>
  );
}

function Welcome({
  mode,
  onMode,
  hasSave,
  onResume,
  importCode,
  setImportCode,
  importError,
  onImport,
  onTeacher,
  classCode,
}: {
  mode: Mode;
  onMode: (mode: Mode) => void;
  hasSave: boolean;
  onResume: () => void;
  importCode: string;
  setImportCode: (value: string) => void;
  importError: string | null;
  onImport: () => void;
  onTeacher: () => void;
  classCode: string;
}) {
  return (
    <>
      <p className="callout">
        <strong>{JOB_OFFERS_LABEL}.</strong> {JOB_OFFERS_NOTE}
      </p>
      <p>
        Use a fictional first name. Do not enter a Social Security number, a real bank login, or another person’s information.
        This activity stays in your browser. Nothing you type is sent to a server.
      </p>
      {classCode ? (
        <p className="muted">Your teacher’s link brought you here. Use a fictional name, then start with the first category.</p>
      ) : (
        <p>
          <button type="button" className="btn ghost" onClick={onTeacher}>Teacher access</button>
        </p>
      )}
      <fieldset>
        <legend>Learning mode</legend>
        <div className="choice-grid">
          <ModeOption id="guided" mode={mode} onMode={onMode} title="Guided" detail="Worked examples stay open and hints are visible. The year is still 12 months." />
          <ModeOption id="standard" mode={mode} onMode={onMode} title="Standard" detail="Hints appear when you ask. Examples are one click away." />
          <ModeOption id="challenge" mode={mode} onMode={onMode} title="Challenge" detail="Hints appear after a miss. Extra questions count toward mastery. The events do not change." />
        </div>
      </fieldset>
      {hasSave && (
        <div className="callout good">
          <p>A saved year is already on this browser.</p>
          <button type="button" className="btn primary" onClick={onResume}>
            Resume saved year
          </button>
        </div>
      )}
      <details>
        <summary>Import a save code from another computer</summary>
        <label className="field">
          <span>Save code</span>
          <textarea value={importCode} onChange={(event) => setImportCode(event.target.value)} rows={3} />
        </label>
        <button type="button" className="btn ghost" onClick={onImport}>
          Import and resume
        </button>
        {importError && <p role="alert">{importError}</p>}
      </details>
    </>
  );
}

function ModeOption({ id, mode, onMode, title, detail }: { id: Mode; mode: Mode; onMode: (mode: Mode) => void; title: string; detail: string }) {
  return (
    <label className="choice">
      <input type="radio" name="mode" checked={mode === id} onChange={() => onMode(id)} />
      <span>
        <h3>{title}</h3>
        <span className="muted">{detail}</span>
      </span>
    </label>
  );
}

function Learner({ draft, patch, classCode }: { draft: Draft; patch: (partial: Partial<Draft>) => void; classCode: string }) {
  return (
    <>
      <p>The class block is a period or section name your teacher gave you, such as “Block 3” or “Period 2”. It prints on the certificate.</p>
      <div className="field-row">
        <label className="field">
          <span>Fictional first name</span>
          <input value={draft.firstName} onChange={(event) => patch({ firstName: event.target.value })} autoComplete="off" maxLength={40} />
        </label>
        <label className="field">
          <span>Fictional last name</span>
          <input value={draft.lastName} onChange={(event) => patch({ lastName: event.target.value })} autoComplete="off" maxLength={40} />
        </label>
      </div>
      <label className="field">
        <span>Class block or period</span>
        <input value={draft.classBlock} onChange={(event) => patch({ classBlock: event.target.value })} maxLength={24} />
      </label>
      <label className="field">
        <span>Replay seed (optional)</span>
        <input
          value={draft.seed}
          onChange={(event) => patch({ seed: event.target.value })}
          maxLength={40}
          placeholder="Leave blank to generate one"
          readOnly={Boolean(classCode)}
        />
      </label>
      <p className="muted">
        {classCode
          ? "This class link sets the shared event order. Keep this seed so the class sees the same events."
          : "The same seed replays the same events. A different seed can change which months are quiet. Mode does not change the events."}
      </p>
      <p>Selected mode: <strong>{modeLabel(draft.mode)}</strong>. You can change it from the welcome step.</p>
    </>
  );
}

function Jobs({ selected, onSelect }: { selected: string; onSelect: (id: string) => void }) {
  return (
    <>
      <p className="callout">
        <strong>{JOB_OFFERS_LABEL}.</strong> {JOB_OFFERS_NOTE}
      </p>
      <div className="choice-grid">
        {JOB_OFFERS.map((job) => (
          <article key={job.id} className="letter">
            <div className="letter-head">
              <p>{job.employer}</p>
              <h3>{job.title}</h3>
            </div>
            <div className="letter-body">
              {job.letter.map((line) => (
                <p key={line}>{line}</p>
              ))}
              <p>
                <strong>{formatMoney(job.hourlyWageCents)}</strong> per hour · {job.payFrequency === "biweekly" ? "biweekly, 26 checks" : "semimonthly, 24 checks"} · about{" "}
                <Money cents={annualRegularGrossCents(job)} /> regular gross if you work all year.
              </p>
              <ul>
                {job.tradeoffs.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              <label className="choice">
                <input type="radio" name="job" checked={selected === job.id} onChange={() => onSelect(job.id)} />
                <span>Select this example offer</span>
              </label>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}

function Housing({ selected, onSelect }: { selected: string; onSelect: (id: string) => void }) {
  return (
    <>
      <p className="muted">{HOUSING_NOTE}</p>
      <div className="choice-grid">
        {SETUP_HOUSING.map((home) => (
          <label key={home.id} className="choice">
            <input type="radio" name="housing" checked={selected === home.id} onChange={() => onSelect(home.id)} />
            <span>
              <h3>{home.name}</h3>
              <p>{home.summary}</p>
              <p>
                {home.kind === "family" ? "Household contribution" : "Rent"} <Money cents={home.rentCents} /> / month
                {home.depositCents > 0 ? <> · Deposit <Money cents={home.depositCents} /></> : " · No deposit"}
              </p>
              <ul>
                {home.facts.map((fact) => (
                  <li key={fact}>{fact}</li>
                ))}
              </ul>
            </span>
          </label>
        ))}
      </div>
    </>
  );
}

function Transport({ selected, onSelect }: { selected: string; onSelect: (id: string) => void }) {
  return (
    <>
      <p className="muted">{TRANSPORT_NOTE}</p>
      <div className="choice-grid">
        {TRANSPORT_OPTIONS.map((option) => (
          <label key={option.id} className="choice">
            <input type="radio" name="transport" checked={selected === option.id} onChange={() => onSelect(option.id)} />
            <span>
              <h3>{option.name}</h3>
              <p>{option.summary}</p>
              <p>
                {option.monthlyLabel}: <Money cents={option.monthlyCents} />
              </p>
              <ul>
                {option.facts.map((fact) => (
                  <li key={fact}>{fact}</li>
                ))}
              </ul>
            </span>
          </label>
        ))}
      </div>
    </>
  );
}

function Banking({ draft, patch }: { draft: Draft; patch: (partial: Partial<Draft>) => void }) {
  const job = JOB_OFFERS.find((item) => item.id === draft.jobId);
  return (
    <>
      <p>
        You start with <Money cents={STARTING_CHECKING_CENTS} /> in {`VividBank Everyday Checking`} and <Money cents={STARTING_SAVINGS_CENTS} /> in savings.
        VividBank is a classroom fiction. This is not a bank application.
      </p>
      <label className="check">
        <input type="checkbox" checked={draft.healthEnrolled} onChange={(event) => patch({ healthEnrolled: event.target.checked })} />
        <span>
          Enroll in {job?.healthPlanName ?? "the job health plan"}
          {job ? <> (<Money cents={job.healthPremiumCents} /> per month)</> : null}. Declining it keeps the premium in your paycheck and makes health events cost the full bill.
        </span>
      </label>
      <fieldset>
        <legend>Traditional retirement contribution</legend>
        {[
          [0, "0% — no contribution, no match"],
          [300, "3% of gross"],
          [400, "4% of gross"],
          [600, "6% of gross"],
        ].map(([bps, label]) => (
          <label key={bps} className="check">
            <input type="radio" name="retire" checked={draft.retirementBps === bps} onChange={() => patch({ retirementBps: Number(bps) })} />
            <span>
              {label}
              {job ? `. ${job.matchSummary}` : ""}
            </span>
          </label>
        ))}
      </fieldset>
      <label className="check">
        <input type="checkbox" checked={draft.overdraft} onChange={(event) => patch({ overdraft: event.target.checked })} />
        <span>Turn on overdraft. If checking and savings cannot cover a debit, the item still posts and a $34 fee is charged, up to three times a month. Off means the debit is declined.</span>
      </label>
      <label className="check">
        <input type="checkbox" checked={draft.card} onChange={(event) => patch({ card: event.target.checked })} />
        <span>
          Open a {CARD_PRODUCT_NAME}. Limit <Money cents={CARD_LIMIT_CENTS} />, APR {bpsPercent(CARD_APR_BPS)}. This is a classroom card, not a real offer. Skipping it means no educational credit score.
        </span>
      </label>
      <p className="muted">Savings in this simulation earn a fictional {bpsPercent(CLASSROOM_SAVINGS_APY_BPS)} APY, compounded monthly. That is not a quoted bank rate.</p>
    </>
  );
}

function Insurance({ draft, patch }: { draft: Draft; patch: (partial: Partial<Draft>) => void }) {
  const car = TRANSPORT_OPTIONS.find((item) => item.id === draft.transportId)?.kind === "car";
  return (
    <>
      <p className="muted">Premiums are fictional VividCover classroom quotes, not workbook-verified prices.</p>
      <fieldset>
        <legend>Renters insurance</legend>
        {RENTERS_PLANS.map((plan) => (
          <label key={plan.id} className="choice">
            <input type="radio" name="renters" checked={draft.renters === plan.id} onChange={() => patch({ renters: plan.id })} />
            <span>
              <h3>{plan.name}</h3>
              <p>{plan.summary}</p>
            </span>
          </label>
        ))}
      </fieldset>
      {car ? (
        <fieldset>
          <legend>Auto insurance</legend>
          {AUTO_PLANS.map((plan) => (
            <label key={plan.id} className="choice">
              <input type="radio" name="auto" checked={draft.auto === plan.id} onChange={() => patch({ auto: plan.id })} />
              <span>
                <h3>{plan.name}</h3>
                <p>{plan.summary}</p>
              </span>
            </label>
          ))}
        </fieldset>
      ) : (
        <p>No car, so no auto policy. A bus or bike does not create collision claims.</p>
      )}
    </>
  );
}

function Goals({ draft, patch }: { draft: Draft; patch: (partial: Partial<Draft>) => void }) {
  return (
    <>
      <p>
        The <Money cents={STARTING_SAVINGS_CENTS} /> opening savings can be labeled Emergency Fund, your future goal, or left unassigned. Interest is earned on the whole balance, then shared by bucket.
      </p>
      <label className="field">
        <span>Future goal name</span>
        <input value={draft.futureGoalName} onChange={(event) => patch({ futureGoalName: event.target.value })} maxLength={32} />
      </label>
      <div className="field-row">
        <label className="field">
          <span>Emergency target</span>
          <input inputMode="decimal" value={draft.emergencyTarget} onChange={(event) => patch({ emergencyTarget: event.target.value })} />
        </label>
        <label className="field">
          <span>Future goal target</span>
          <input inputMode="decimal" value={draft.futureTarget} onChange={(event) => patch({ futureTarget: event.target.value })} />
        </label>
      </div>
      <div className="field-row">
        <label className="field">
          <span>Start in Emergency Fund</span>
          <input inputMode="decimal" value={draft.openingEmergency} onChange={(event) => patch({ openingEmergency: event.target.value })} />
        </label>
        <label className="field">
          <span>Start in the future goal</span>
          <input inputMode="decimal" value={draft.openingFuture} onChange={(event) => patch({ openingFuture: event.target.value })} />
        </label>
      </div>
    </>
  );
}

function Review({
  draft,
  preview,
  tight,
  patch,
}: {
  draft: Draft;
  preview: ReturnType<typeof createGame> | { message: string };
  tight: boolean;
  patch: (partial: Partial<Draft>) => void;
}) {
  const job = JOB_OFFERS.find((item) => item.id === draft.jobId);
  const home = SETUP_HOUSING.find((item) => item.id === draft.housingId);
  const ride = TRANSPORT_OPTIONS.find((item) => item.id === draft.transportId);
  return (
    <>
      <p>This review uses the same start the year will use. If a deposit or down payment does not fit, the message below is the reason.</p>
      <ul>
        <li>
          {draft.firstName} {draft.lastName} · {draft.classBlock} · {modeLabel(draft.mode)} · seed {draft.seed || "(generated at start)"}
        </li>
        <li>{job ? `${job.title} at ${job.employer}` : "No job selected"}</li>
        <li>{home ? home.name : "No housing selected"}</li>
        <li>{ride ? ride.name : "No transportation selected"}</li>
        <li>{draft.healthEnrolled ? "Health plan on" : "Health plan declined"} · retirement {(draft.retirementBps / 100).toFixed(0)}%</li>
        <li>{draft.card ? CARD_PRODUCT_NAME : "No learning card"} · overdraft {draft.overdraft ? "on" : "off"}</li>
      </ul>
      {"message" in preview && <p className="callout bad">{preview.message}</p>}
      {"ok" in preview && preview.ok && (
        <>
          <p>
            Checking after move-in and this month’s pay: <Money cents={preview.state.ledger.filter((entry) => entry.account === "checking").reduce((sum, entry) => sum + entry.amountCents, 0)} />
          </p>
          <p>First deposit this month is already in the ledger. You will review the stub before paying bills.</p>
        </>
      )}
      {"ok" in preview && !preview.ok && <p className="callout bad">{preview.message}</p>}
      {tight && (
        <label className="check">
          <input type="checkbox" checked={draft.acceptTightStart} onChange={(event) => patch({ acceptTightStart: event.target.checked })} />
          <span>I understand this start pays an overdraft fee because the deposit and down payment do not fit in checking plus savings.</span>
        </label>
      )}
      <p className="muted">{PLACEHOLDER_STATUS}</p>
    </>
  );
}
