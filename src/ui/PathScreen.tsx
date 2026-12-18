import { useEffect, useState } from "react";
import { PRODUCT } from "../data/assumptions";
import { JOB_OFFERS_LABEL } from "../data/jobOffers";
import { downloadCertificate } from "../brand/download";
import { certificateFacts } from "../brand/certificateFacts";
import { ACTIVE_TIME_RULE } from "../learn/timing";
import { assignmentSummary, capstoneUnlocked, categoriesComplete, isUnitDone, isUnitUnlocked, pathProgress, pathScore } from "../learn/progress";
import { CAPSTONE, categoryCheck, checksForUnit, unitById } from "../learn/units";
import { practiceSpec, runPractice, type PracticeResult } from "../learn/practice";
import { parseMoneyToCents } from "../domain/money";
import { reduce } from "../sim/game";
import type { GameState } from "../sim/types";
import { SiteHeader } from "./SiteHeader";
import { Calculators } from "./Calculators";
import { modeLabel } from "./format";

export function PathScreen({
  game,
  onChange,
  onCapstone,
  onTeacher,
  onRestart,
  onArea,
}: {
  game: GameState;
  onChange: (state: GameState) => void;
  onCapstone: () => void;
  onTeacher: () => void;
  onRestart: () => void;
  onArea: (area: string) => void;
}) {
  const [unitId, setUnitId] = useState<string | null>(null);
  const [calc, setCalc] = useState<"paycheck" | "card" | "emergency" | null>(null);
  const progress = pathProgress(game);
  const score = pathScore(game);
  const unit = unitId ? unitById(unitId) : undefined;

  useEffect(() => {
    onArea(unitId ?? "path");
  }, [unitId, onArea]);

  return (
    <div data-testid="category-path">
      <a className="skip" href="#path-main">Skip to content</a>
      <SiteHeader product="VividLife">
        <p className="nav-meta">{game.profile.firstName} {game.profile.lastName} · {modeLabel(game.profile.mode)}</p>
        <button type="button" className="btn ghost small" onClick={onTeacher}>Teacher access</button>
        <button type="button" className="btn ghost small" onClick={onRestart}>Restart</button>
      </SiteHeader>
      <main className="page" id="path-main">
        <header className="hero hero-compact">
          <p className="kicker">{PRODUCT.sku}</p>
          <h1>Learning path</h1>
          <p>{assignmentSummary(game.path.assignment)}. {progress.done} of {progress.total} categories complete. Category score {score.earned}/{score.max}.</p>
          <p>{ACTIVE_TIME_RULE}</p>
        </header>
        {game.notice && <p className="callout bad" role="alert">{game.notice}</p>}
        {unit ? (
          <Lesson
            game={game}
            unitId={unit.id}
            onBack={() => setUnitId(null)}
            onChange={onChange}
            onOpenCalculator={setCalc}
          />
        ) : (
          <ol className="path-list">
            {game.path.assignment.unitIds.map((id) => {
              const item = unitById(id);
              if (!item) return null;
              const unlocked = isUnitUnlocked(game, id);
              const done = isUnitDone(game, id);
              return (
                <li key={id}>
                  <button type="button" className="choice path-card" disabled={!unlocked} onClick={() => setUnitId(id)}>
                    <span>
                      <span className="eyebrow">{String(item.number).padStart(2, "0")} / {done ? "Complete" : unlocked ? "Ready" : "Locked"}</span>
                      <strong>{item.title}</strong>
                      <span className="muted">{item.goal}</span>
                    </span>
                  </button>
                </li>
              );
            })}
            {game.path.assignment.capstone && (
              <li className="path-capstone">
                <article className="card">
                  <p className="eyebrow">{String(CAPSTONE.number).padStart(2, "0")} / Capstone</p>
                  <h2>{CAPSTONE.title}</h2>
                  <p>{CAPSTONE.goal}</p>
                  {capstoneUnlocked(game) ? (
                    <button type="button" className="btn primary" onClick={onCapstone}>Start the capstone</button>
                  ) : (
                    <p className="muted">The 12-month simulation opens after the assigned categories.</p>
                  )}
                </article>
              </li>
            )}
          </ol>
        )}
        {categoriesComplete(game) && !game.path.assignment.capstone && game.certificateId && (
          <CertificatePanel game={game} />
        )}
        <p className="footer-note">{JOB_OFFERS_LABEL}. Category lessons use the same classroom engine as the year.</p>
      </main>
      {calc && (
        <div className="backdrop" role="presentation">
          <div className="dialog" role="dialog" aria-modal="true" aria-label="Calculator" data-testid="calculators-dialog">
            <Calculators which={calc} game={game} />
            <button type="button" className="btn ghost" onClick={() => setCalc(null)}>Close</button>
          </div>
        </div>
      )}
    </div>
  );
}

function Lesson({
  game,
  unitId,
  onBack,
  onChange,
  onOpenCalculator,
}: {
  game: GameState;
  unitId: string;
  onBack: () => void;
  onChange: (state: GameState) => void;
  onOpenCalculator: (which: "paycheck" | "card" | "emergency") => void;
}) {
  const unit = unitById(unitId);
  if (!unit) return null;
  return (
    <article className="card lesson-sheet" data-testid="category-lesson">
      <button type="button" className="btn ghost small" onClick={onBack}>All categories</button>
      <p className="eyebrow">{String(unit.number).padStart(2, "0")} / {unit.activity}</p>
      <h2>{unit.title}</h2>
      <p><strong>Goal.</strong> {unit.goal}</p>
      {unit.lesson.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
      <section className="card">
        <h3>{unit.exampleTitle}</h3>
        <ol>
          {unit.exampleSteps.map((step) => <li key={step}>{step}</li>)}
        </ol>
      </section>
      <section className="card" data-testid="glossary">
        <h3>Words, in plain language</h3>
        {unit.terms.map((term) => (
          <article key={term.term}>
            <h4>{term.term}</h4>
            <p><strong>In plain words.</strong> {term.eli5}</p>
            {term.realWorld && <p><strong>In real life.</strong> {term.realWorld}</p>}
          </article>
        ))}
      </section>
      <PracticePanel practiceId={unit.practiceId} />
      {unit.calculator && (
        <p>
          <button type="button" className="btn ghost" onClick={() => onOpenCalculator(unit.calculator!)}>
            Open the {unit.calculator} calculator
          </button>
        </p>
      )}
      {checksForUnit(unit.id).map((check) => (
        <CheckpointCard key={check.id} game={game} questionId={check.id} onChange={onChange} onOpenCalculator={onOpenCalculator} />
      ))}
    </article>
  );
}

function PracticePanel({ practiceId }: { practiceId: string }) {
  const spec = practiceSpec(practiceId);
  const [values, setValues] = useState<Record<string, string>>(() => Object.fromEntries(spec.fields.map((field) => [field.id, field.defaultValue])));
  const [result, setResult] = useState<PracticeResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  return (
    <section className="card" data-testid="practice-panel">
      <h3>{spec.title}</h3>
      <p>{spec.intro}</p>
      {spec.fields.map((field) => (
        <label className="field" key={field.id}>
          <span>{field.label}</span>
          <input
            value={values[field.id] ?? ""}
            inputMode="decimal"
            onChange={(event) => setValues((current) => ({ ...current, [field.id]: event.target.value }))}
          />
        </label>
      ))}
      <button
        type="button"
        className="btn primary"
        onClick={() => {
          const outcome = runPractice(practiceId, values);
          if (!outcome.ok) {
            setResult(null);
            setError(outcome.message);
            return;
          }
          setError(null);
          setResult(outcome.result);
        }}
      >
        Run the classroom calculator
      </button>
      {error && <p role="alert">{error}</p>}
      {result && (
        <div>
          <ul>
            {result.lines.map((line) => (
              <li key={line.label}>{line.label}: {line.value}</li>
            ))}
          </ul>
          <p className="muted">{result.note}</p>
        </div>
      )}
    </section>
  );
}

function CheckpointCard({
  game,
  questionId,
  onChange,
  onOpenCalculator,
}: {
  game: GameState;
  questionId: string;
  onChange: (state: GameState) => void;
  onOpenCalculator: (which: "paycheck" | "card" | "emergency") => void;
}) {
  const check = categoryCheck(questionId);
  const progress = game.path.questions[questionId];
  const [answer, setAnswer] = useState("");
  if (!check) return null;
  const question = check.question;
  function submit(value: string) {
    onChange(reduce(game, { type: "answer_unit", questionId, value, at: new Date().toISOString() }));
  }
  return (
    <section className="card" data-testid={`checkpoint-${questionId}`}>
      <h3>{check.title}</h3>
      <p>{question.prompt}</p>
      <p className="muted">First correct answer is 10 points. A second try is 5. After that the points are 0.</p>
      {question.kind === "choice" ? (
        <div className="choice-grid">
          {question.options?.map((option) => (
            <button key={option.id} type="button" className="btn ghost" disabled={progress?.done} onClick={() => submit(option.id)}>
              {option.text}
            </button>
          ))}
        </div>
      ) : (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            const value = question.unit === "cents" ? parseMoneyToCents(answer) : Number(answer);
            if (value === null || !Number.isInteger(value)) return;
            submit(String(value));
          }}
        >
          <label className="field">
            <span>{question.unit === "cents" ? "Amount in dollars" : "Number"}</span>
            <input value={answer} onChange={(event) => setAnswer(event.target.value)} inputMode="decimal" disabled={progress?.done} />
          </label>
          <button type="submit" className="btn primary" disabled={progress?.done}>Check answer</button>
        </form>
      )}
      {progress?.feedback && <p role="status">{progress.feedback}</p>}
      {progress?.reveal && <p>{progress.reveal}</p>}
      {questionId === "u03-fica" && (
        <button type="button" className="btn ghost small" onClick={() => onOpenCalculator("paycheck")}>Open paycheck calculator</button>
      )}
      {questionId === "u07-interest" && (
        <button type="button" className="btn ghost small" onClick={() => onOpenCalculator("card")}>Open card calculator</button>
      )}
      {questionId === "u09-gap" && (
        <button type="button" className="btn ghost small" onClick={() => onOpenCalculator("emergency")}>Open emergency calculator</button>
      )}
    </section>
  );
}

function CertificatePanel({ game }: { game: GameState }) {
  const facts = certificateFacts(game);
  const [error, setError] = useState<string | null>(null);
  return (
    <section className="certificate" data-testid="certificate">
      <h2>Certificate of Completion</h2>
      <p>{facts.learner} · {facts.certificateId}</p>
      <p>Assessment {facts.assessmentScore}. Achievement {facts.achievement}. Active time {facts.activeTime}.</p>
      <p>{facts.instructions}</p>
      {error && <p role="alert">{error}</p>}
      <button
        type="button"
        className="btn primary"
        onClick={() => {
          void downloadCertificate(game).catch((reason: unknown) => {
            setError(reason instanceof Error ? reason.message : "The PDF could not be saved.");
          });
        }}
      >
        Download certificate PDF
      </button>
    </section>
  );
}
