import { useEffect, useMemo, useState, type FormEvent } from "react";
import { classPageUrl, ensureClassCode, pageBaseHref, replaceClassCode, TEACHER_DESK_KEY } from "../teacher/classroomLink";
import { readTeacherProfile, type TeacherProfile } from "../teacher/profile";
import { ClassroomTimer } from "./ClassroomTimer";
import { SharePanel } from "./SharePanel";
import { TeacherSession } from "./TeacherSession";
import { standardsCrosswalk } from "../data/crosswalk";
import { JOB_OFFERS_LABEL } from "../data/jobOffers";
import { downloadCertificate, downloadReport } from "../brand/download";
import { defaultAssignment, formatAssignment, paceLabel } from "../learn/progress";
import { PACES, PATH_UNITS } from "../learn/units";
import { teacherDeckHref } from "../brand/teacherDeck";
import { acceptsPassword } from "../gate/crypto";
import { verifier } from "../gate/verifier";
import { SiteHeader } from "./SiteHeader";
import type { Assignment, GameState, PaceId } from "../sim/types";
import { buildDemoClass, previewSeed, type SeedPreview } from "../teacher/demoClass";
import {
  checkpointAnswerKey,
  classroomSeed,
  gradebookCsv,
  loadRoster,
  masteryByStandard,
  masteryByUnit,
  type LearnerReview,
  type RosterLoad,
} from "../teacher/roster";
import { monthName } from "./format";

export function TeacherView({ onBack, onOpenStudent }: { onBack: () => void; onOpenStudent: (classCode: string) => void }) {
  const [profile, setProfile] = useState<TeacherProfile | null>(() => readTeacherProfile());
  const [editing, setEditing] = useState(() => readTeacherProfile() === null);
  const [unlocked, setUnlocked] = useState(() => sessionStorage.getItem(TEACHER_DESK_KEY) === "open");
  const [classCode, setClassCode] = useState("");
  const [codeError, setCodeError] = useState("");
  const [checking, setChecking] = useState(false);
  const [more, setMore] = useState(false);
  const [raw, setRaw] = useState("");
  const [roster, setRoster] = useState<RosterLoad | null>(null);
  const [selected, setSelected] = useState(0);
  const [busy, setBusy] = useState<string | null>(null);
  const [block, setBlock] = useState("Block 3");
  const [term, setTerm] = useState("Fall 26");
  const [preview, setPreview] = useState<SeedPreview | null>(null);
  const seed = classroomSeed(block, term);
  const crosswalk = useMemo(() => standardsCrosswalk(), []);
  const learners = roster?.learners ?? [];
  const learner = learners[selected] ?? null;
  const link = classCode ? classPageUrl(pageBaseHref(), classCode) : "";

  useEffect(() => {
    if (!unlocked) return;
    setClassCode((current) => current || ensureClassCode());
  }, [unlocked]);

  async function unlock(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = String(new FormData(event.currentTarget).get("access") ?? "");
    setChecking(true);
    const ok = await acceptsPassword(value, verifier);
    setChecking(false);
    if (!ok) {
      setCodeError("That access code did not open the teacher screen.");
      return;
    }
    sessionStorage.setItem(TEACHER_DESK_KEY, "open");
    setCodeError("");
    setUnlocked(true);
  }

  function lock() {
    sessionStorage.removeItem(TEACHER_DESK_KEY);
    setUnlocked(false);
    setMore(false);
  }

  function inspect(text: string) {
    const loaded = loadRoster(text);
    setRoster(loaded);
    setSelected(0);
    setRaw(text);
  }

  function loadDemo() {
    setBusy("Building six fictional learners on this device…");
    window.setTimeout(() => {
      const demo = buildDemoClass();
      inspect(demo.map((item) => item.code).join("\n"));
      setBusy(null);
    }, 30);
  }

  function showPreview() {
    setBusy("Playing one example year so you can see the shared events…");
    window.setTimeout(() => {
      setPreview(previewSeed(seed));
      setBusy(null);
    }, 30);
  }

  return (
    <div data-testid="teacher-view">
      <a className="skip" href="#teacher-main">Skip to content</a>
      <SiteHeader product="Teacher">
        {unlocked && <button type="button" className="btn ghost small" onClick={lock}>Lock</button>}
        <button type="button" className="btn ghost small" onClick={onBack}>Back</button>
      </SiteHeader>
      <main className="page" id="teacher-main">
        {!unlocked ? (
          <section className="card access-card" data-testid="teacher-access">
            <p className="eyebrow">Teacher</p>
            <h1>Teacher access</h1>
            <p>Enter the teacher access code. It opens one class link and a QR code you can show or print. Students use that link. They do not use this screen.</p>
            <form onSubmit={(event) => void unlock(event)}>
              <label className="field" htmlFor="teacher-access-code">
                <span>Teacher access code</span>
                <input
                  id="teacher-access-code"
                  name="access"
                  aria-label="Teacher access code"
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  required
                />
              </label>
              <button className="btn primary" type="submit" disabled={checking}>{checking ? "Checking…" : "Open class link"}</button>
              <p className="gate-error" role="alert">{codeError}</p>
            </form>
          </section>
        ) : (
          <>
            <header className="hero hero-compact">
              <p className="kicker">One class</p>
              <h1>Your class link</h1>
              <p>Copy the link or show the QR code. Scanning it opens the student lesson for this class.</p>
              {classCode && <p className="class-code" data-testid="class-code">{classCode}</p>}
            </header>
            <div className="desk-grid">
              {link ? <SharePanel link={link} /> : <p role="status">Preparing the class link…</p>}
              <div>
                <ClassroomTimer />
                {link && (
                  <p>
                    <button type="button" className="btn primary" onClick={() => onOpenStudent(classCode)}>Open the student lesson</button>
                  </p>
                )}
              </div>
            </div>
            <section className="card results-panel" data-testid="teacher-roster">
              <p className="eyebrow">Results</p>
              <h2>Class results</h2>
              <p>
                <strong>Local classroom demo.</strong> Paste one or more <code>VL1.</code> save codes, or load the fictional class. The list stays in the order you pasted. It is not ranked by wealth or by score. Nothing is uploaded.
              </p>
              {learners.length === 0 ? (
                <label className="field">
                  <span>Student save codes</span>
                  <textarea value={raw} onChange={(event) => setRaw(event.target.value)} rows={4} aria-label="Student save codes" placeholder="VL1.…" />
                </label>
              ) : (
                <details>
                  <summary>Show or replace the pasted codes</summary>
                  <label className="field">
                    <span>Student save codes</span>
                    <textarea value={raw} onChange={(event) => setRaw(event.target.value)} rows={4} aria-label="Student save codes" />
                  </label>
                </details>
              )}
              <div className="actions">
                <button type="button" className="btn primary" onClick={() => inspect(raw)}>Inspect save codes</button>
                <button type="button" className="btn ghost" onClick={loadDemo}>Load fictional demo class</button>
                <button type="button" className="btn ghost" onClick={() => downloadCsv(gradebookCsv(learners))} disabled={learners.length === 0}>
                  Download gradebook CSV
                </button>
              </div>
              {busy && <p role="status">{busy}</p>}
              {roster && roster.errors.length > 0 && (
                <div role="alert">
                  {roster.errors.map((error) => (
                    <p key={`${error.index}-${error.message}`}>{error.index === 0 ? error.message : `Code ${error.index}: ${error.message}`}</p>
                  ))}
                </div>
              )}
              {learners.length > 0 && (
                <>
                  <ul className="roster">
                    {learners.map((item, index) => (
                      <li key={`${item.learner}-${item.seed}-${index}`}>
                        <button type="button" className="choice" aria-pressed={index === selected} onClick={() => setSelected(index)}>
                          <span>
                            <strong>{item.learner}</strong>
                            <span className="muted">{item.block} · {item.mode} · Month {item.monthReached}{item.complete ? " · Complete" : " · In progress"}</span>
                            <span className="muted">Mastery {item.masteryEarned}/{item.masteryMax} · {item.achievement}</span>
                            <span className="muted">Verification {item.verificationId || "Not issued yet"}</span>
                            <span className="muted" data-testid={index === 0 ? "teacher-duration" : undefined}>Active {item.activeLabel} · categories {item.categoryLabel} · capstone {item.capstoneLabel}</span>
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                  {learner && <LearnerDetail learner={learner} state={roster?.states[selected] ?? null} />}
                  <RollupTable caption="Class mastery by national standard domain" rows={masteryByStandard(learners)} />
                  <RollupTable caption="Class mastery by VividLessons unit" rows={masteryByUnit(learners)} />
                </>
              )}
            </section>
            <section className="card more-tools">
              <h2>More class tools</h2>
              <p>Answer key, standards, and assignment options stay out of the way until you ask for them.</p>
              <button type="button" className="btn ghost" aria-expanded={more} onClick={() => setMore((open) => !open)}>
                {more ? "Hide extra tools" : "More class tools"}
              </button>
              {more && (
                <div className="more-body">
                  <TeacherSession
                    profile={profile}
                    editing={editing}
                    onEditing={setEditing}
                    onChange={(next) => setProfile(next)}
                  />
                  <section data-testid="teacher-seed">
                    <h2>Classroom seed</h2>
                    <p>Students who open this class link share the event order for that code. This preview uses a block and term only as an example. The seed does not store names.</p>
                    <div className="field-row">
                      <label className="field">
                        <span>Class block</span>
                        <input value={block} onChange={(event) => setBlock(event.target.value)} />
                      </label>
                      <label className="field">
                        <span>Term</span>
                        <input value={term} onChange={(event) => setTerm(event.target.value)} />
                      </label>
                    </div>
                    <p>Share this seed: <strong className="code">{seed}</strong></p>
                    <div className="actions">
                      <button type="button" className="btn ghost" onClick={() => void navigator.clipboard?.writeText(seed)}>Copy seed</button>
                      <button type="button" className="btn primary" onClick={showPreview}>Preview events for one example setup</button>
                    </div>
                    {preview && preview.seed === seed && (
                      <div className="card">
                        <h3>Example year for the parks offer, a roommate, transit, and a card</h3>
                        <p>Quiet months with no event: {preview.quietMonths.map((month) => monthName(month)).join(", ")}.</p>
                        <ul>
                          {preview.events.map((event) => (
                            <li key={`${event.month}-${event.title}`}>{monthName(event.month)}: {event.title}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    <details className="card">
                      <summary>Answer key and worked examples</summary>
                      <p>This panel is for the teacher view. Checkpoint choices are still shuffled for students, and the student screens do not mark an option as correct.</p>
                      {checkpointAnswerKey().map((row) => (
                        <article key={row.id}>
                          <h3>{row.month > 0 ? `Month ${row.month}` : "Category"}: {row.title}</h3>
                          <p className="muted">{row.unit} · {row.standards}</p>
                          <p>{row.prompt}</p>
                          <p><strong>Answer:</strong> {row.answer}</p>
                          <p>{row.why}</p>
                          <p><strong>{row.exampleTitle}</strong></p>
                          <ol>
                            {row.exampleSteps.map((step) => (
                              <li key={step}>{step}</li>
                            ))}
                          </ol>
                        </article>
                      ))}
                    </details>
                  </section>
                  <section data-testid="teacher-crosswalk">
                    <h2>Standards crosswalk</h2>
                    <p>{crosswalk.source}. Tags show alignment for this course. They do not mean every indicator in the full document is scored.</p>
                    <div className="callout warn">
                      <p><strong>Coverage gap.</strong> {crosswalk.gaps.map((gap) => `${gap.title}: ${gap.status}. ${gap.note}`).join(" ")}</p>
                    </div>
                    <CrosswalkTable caption="National standard domains" groups={crosswalk.domains} />
                    <CrosswalkTable caption="VividLessons units" groups={crosswalk.units} />
                  </section>
                  <AssignmentPanel />
                  <section className="card">
                    <h2>Another class link</h2>
                    <p>This replaces the QR code on this screen. A link you already printed still opens the student lesson for its own code.</p>
                    <button
                      type="button"
                      className="btn ghost"
                      onClick={() => setClassCode(replaceClassCode())}
                    >
                      Create a different class link
                    </button>
                  </section>
                </div>
              )}
            </section>
            <p className="footer-note">{JOB_OFFERS_LABEL}. Wages and rates stay placeholders until Workbook v0.4. This teacher view is a local demo, not a gradebook server. Nothing here claims a measured purchase rate.</p>
          </>
        )}
      </main>
    </div>
  );
}

function LearnerDetail({ learner, state }: { learner: LearnerReview; state: GameState | null }) {
  const [pdfError, setPdfError] = useState<string | null>(null);
  return (
    <section className="card nested-card" aria-label={`${learner.learner} detail`}>
      <h2>{learner.learner}</h2>
      <p>{learner.block} · {learner.mode} · seed {learner.seed} · {learner.complete ? "Year complete" : `In month ${learner.monthReached}`}</p>
      <p>Mastery {learner.masteryEarned} / {learner.masteryMax} ({learner.masteryPercent}%). Achievement {learner.achievement}. Verification {learner.verificationId || "not issued yet"}.</p>
      <h3>Duration</h3>
      <p>Started {learner.startedDisplay}. Finished {learner.endedDisplay}.</p>
      <p>Active time {learner.activeLabel}. Categories {learner.categoryLabel}. Capstone {learner.capstoneLabel}. {learner.measureLabel}.</p>
      <p className="muted">{learner.measureNote}</p>
      <p>Assignment: {learner.assignmentLabel}. Category points {learner.pathEarned}/{learner.pathMax}.</p>
      {pdfError && <p role="alert">{pdfError}</p>}
      <div className="actions">
        <button
          type="button"
          className="btn primary"
          disabled={!state?.certificateId}
          onClick={() => {
            if (!state) return;
            void downloadCertificate(state).catch((reason: unknown) => setPdfError(reason instanceof Error ? reason.message : "The certificate could not be saved."));
          }}
        >
          Download certificate PDF
        </button>
        <button
          type="button"
          className="btn ghost"
          disabled={!state}
          onClick={() => {
            if (!state) return;
            void downloadReport(state).catch((reason: unknown) => setPdfError(reason instanceof Error ? reason.message : "The report could not be saved."));
          }}
        >
          Download report PDF
        </button>
      </div>
      <h3>Checkpoints</h3>
      {learner.checkpoints.length === 0 ? (
        <p>No checkpoint has been answered yet.</p>
      ) : (
        <div className="table-wrap">
          <table className="data">
            <caption>Checkpoint points for this learner</caption>
            <thead>
              <tr>
                <th scope="col">Checkpoint</th>
                <th scope="col">Points</th>
              </tr>
            </thead>
            <tbody>
              {learner.checkpoints.map((row) => (
                <tr key={row.id}>
                  <td>{row.title}</td>
                  <td>{row.earned}/{row.max}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <h3>Decisions</h3>
      {learner.decisions.length === 0 ? (
        <p>No decision has been recorded yet.</p>
      ) : (
        <ul>
          {learner.decisions.map((decision, index) => (
            <li key={`${decision.month}-${decision.title}-${index}`}>
              {monthName(decision.month)}: {decision.title}. {decision.choice}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function RollupTable({ caption, rows }: { caption: string; rows: { id: string; label: string; earned: number; max: number; percent: number | null; learners: number }[] }) {
  if (rows.length === 0) return <p>No checkpoint points yet.</p>;
  return (
    <div className="table-wrap">
      <table className="data">
        <caption>{caption}</caption>
        <thead>
          <tr>
            <th scope="col">Topic</th>
            <th scope="col">Points</th>
            <th scope="col">Percent</th>
            <th scope="col">Learners with a score</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <td>{row.label}</td>
              <td>{row.earned}/{row.max}</td>
              <td>{row.percent === null ? "—" : `${row.percent}%`}</td>
              <td>{row.learners}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function CrosswalkTable({ caption, groups }: { caption: string; groups: ReturnType<typeof standardsCrosswalk>["domains"] }) {
  return (
    <div className="table-wrap">
      <table className="data">
        <caption>{caption}</caption>
        <thead>
          <tr>
            <th scope="col">Topic</th>
            <th scope="col">Events</th>
            <th scope="col">Checkpoints</th>
            <th scope="col">Note</th>
          </tr>
        </thead>
        <tbody>
          {groups.map((group) => (
            <tr key={group.id}>
              <td>{group.label}</td>
              <td>
                {group.eventCount}
                {group.events.length > 0 && (
                  <details>
                    <summary>Titles</summary>
                    <ul>
                      {group.events.map((event) => (
                        <li key={event.id}>{event.title}</li>
                      ))}
                    </ul>
                  </details>
                )}
              </td>
              <td>{group.checkpoints.length === 0 ? "None" : group.checkpoints.map((item) => item.title).join("; ")}</td>
              <td>{group.note ?? "Tagged"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function AssignmentPanel() {
  const [assignment, setAssignment] = useState<Assignment>(defaultAssignment());
  const code = formatAssignment(assignment);
  return (
    <section data-testid="teacher-assignment">
      <h2>Assignment</h2>
      <p>Students paste this code on the Assignment step. It stays in the save. There is no class database and no account.</p>
      <p><strong className="code">{code}</strong></p>
      <p>{paceLabel(assignment.pace)}</p>
      <label className="field">
        <span>Instructional time</span>
        <select
          value={assignment.pace}
          onChange={(event) => setAssignment((current) => ({ ...current, pace: event.target.value as PaceId }))}
        >
          {PACES.map((pace) => (
            <option key={pace.id} value={pace.id}>{pace.label}. {pace.detail}</option>
          ))}
        </select>
      </label>
      {PATH_UNITS.map((unit) => (
        <label className="check" key={unit.id}>
          <input
            type="checkbox"
            checked={assignment.unitIds.includes(unit.id)}
            onChange={(event) => {
              setAssignment((current) => {
                const picked = event.target.checked ? [...current.unitIds, unit.id] : current.unitIds.filter((id) => id !== unit.id);
                return { ...current, unitIds: PATH_UNITS.map((item) => item.id).filter((id) => picked.includes(id)) };
              });
            }}
          />
          <span>Unit {unit.number}. {unit.title} — {unit.goal}</span>
        </label>
      ))}
      <label className="check">
        <input
          type="checkbox"
          checked={assignment.capstone}
          onChange={(event) => setAssignment((current) => ({ ...current, capstone: event.target.checked }))}
        />
        <span>Unit 14 capstone, the 12-month simulation</span>
      </label>
      <div className="actions">
        <button type="button" className="btn ghost" onClick={() => setAssignment(defaultAssignment())}>Full path</button>
        <button type="button" className="btn ghost" onClick={() => setAssignment({ unitIds: [], capstone: true, pace: "extended" })}>Capstone only</button>
        <button type="button" className="btn primary" onClick={() => void navigator.clipboard?.writeText(code)}>Copy assignment code</button>
      </div>
      <section className="card nested-card">
        <h2>Teaching resources</h2>
        <p>The PowerPoint covers each category goal, how to navigate VividLife, the calculators, plain-language terms, timing, duration, and the certificate upload. It is not the Drive file named VL-LIFE-001-companion-v0.1.pptx.</p>
        <a className="btn primary" href={teacherDeckHref()} download="VL-LIFE-001-teacher-companion.pptx">Download VL-LIFE-001-teacher-companion.pptx</a>
      </section>
    </section>
  );
}

function downloadCsv(text: string) {
  const blob = new Blob([text], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "vividlife-gradebook.csv";
  link.click();
  URL.revokeObjectURL(url);
}
