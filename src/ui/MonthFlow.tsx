import { useEffect, useMemo, useRef, useState } from "react";
import { CHECKPOINTS } from "../data/checkpoints";
import { GROCERY_PLANS, OPTIONAL_PURCHASES, SUBSCRIPTIONS } from "../data/assumptions";
import { getEvent, type EventOption } from "../data/events";
import { standardLabel, unitLabel } from "../data/standards";
import { minimumPaymentCents } from "../domain/creditMath";
import { formatMoney, parseMoneyToCents } from "../domain/money";
import { rngFor, shuffle } from "../domain/rng";
import { groceryPlanCents, reduce, streamMonthlyCents, visibleOptions, type Action } from "../sim/game";
import { cardPaymentsThisMonth } from "../sim/ledger";
import type { GameState, PlanState } from "../sim/types";
import { monthName } from "./format";
import { Defs, Money } from "./shared";

export function MonthFlow({
  game,
  onChange,
  onOpenCalculator,
  onReport,
}: {
  game: GameState;
  onChange: (state: GameState) => void;
  onOpenCalculator: (which: "paycheck" | "card" | "emergency") => void;
  onReport: () => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [game.month, game.phase]);

  function act(action: Action) {
    onChange(reduce(game, action));
  }

  const title = phaseTitle(game);
  return (
    <section className="decision" aria-labelledby="decision-title" data-testid={`phase-${game.phase}`}>
      <p className="kicker">Active decision · {monthName(game.month)}</p>
      <h2 id="decision-title" tabIndex={-1} ref={heading}>
        {title}
      </h2>
      {game.phase === "paycheck" && <PaycheckStep game={game} act={act} onOpenCalculator={onOpenCalculator} />}
      {game.phase === "bills" && <BillsStep game={game} act={act} onOpenCalculator={onOpenCalculator} />}
      {game.phase === "plan" && <PlanStep game={game} act={act} />}
      {game.phase === "event" && <EventStep game={game} act={act} />}
      {game.phase === "checkpoint" && <CheckpointStep game={game} act={act} onOpenCalculator={onOpenCalculator} />}
      {game.phase === "statement" && <StatementStep game={game} act={act} />}
      {game.phase === "complete" && (
        <>
          <p>The year is closed. The financial health report and certificate use the ledger you just finished.</p>
          <button type="button" className="btn primary" onClick={onReport}>
            Open the financial health report
          </button>
        </>
      )}
    </section>
  );
}

function phaseTitle(game: GameState): string {
  if (game.phase === "paycheck") return "Paycheck deposited";
  if (game.phase === "bills") return "Pay this month’s bills";
  if (game.phase === "plan") return "Plan food, wants, and savings";
  if (game.phase === "event") return "A life event";
  if (game.phase === "checkpoint") return "Checkpoint";
  if (game.phase === "statement") return "Month-end statement";
  return "Year complete";
}

function PaycheckStep({
  game,
  act,
  onOpenCalculator,
}: {
  game: GameState;
  act: (action: Action) => void;
  onOpenCalculator: (which: "paycheck" | "card" | "emergency") => void;
}) {
  const stubs = game.paystubs.filter((stub) => stub.month === game.month);
  return (
    <>
      <p>
        {stubs.length === 3
          ? "This is a three-paycheck month. Each check is withheld as if it were a normal check, so more money lands in checking."
          : "Direct deposit is already in checking. Read the stub, then move on to bills."}
      </p>
      {stubs.map((stub) => (
        <article key={stub.id} className="stub">
          <h3>{stub.label}</h3>
          <table className="data">
            <caption>Paycheck lines</caption>
            <tbody>
              <Line label="Gross pay" cents={stub.grossCents} />
              <Line label="Health premium" cents={-stub.healthCents} />
              <Line label="Traditional retirement" cents={-stub.retirementCents} />
              <Line label="Federal income tax" cents={-stub.federalCents} />
              <Line label="State withholding (example 3%)" cents={-stub.stateCents} />
              <Line label="Social Security" cents={-stub.socialSecurityCents} />
              <Line label="Medicare" cents={-stub.medicareCents} />
              <Line label="Net pay deposited" cents={stub.netCents} />
              <Line label="Employer match (not in checking)" cents={stub.matchCents} />
            </tbody>
          </table>
          <p className="muted">Year-to-date gross after this check: <Money cents={stub.ytdGrossCents} />.</p>
        </article>
      ))}
      <Defs ids={["gross", "net", "fica", "pretax"]} />
      <div className="actions">
        <button type="button" className="btn ghost" onClick={() => onOpenCalculator("paycheck")}>
          Open paycheck calculator
        </button>
        <button type="button" className="btn primary" onClick={() => act({ type: "ack_pay" })}>
          Continue to bills
        </button>
      </div>
    </>
  );
}

function Line({ label, cents }: { label: string; cents: number }) {
  return (
    <tr>
      <th scope="row">{label}</th>
      <td className="num">
        <Money cents={cents} signed />
      </td>
    </tr>
  );
}

function BillsStep({
  game,
  act,
  onOpenCalculator,
}: {
  game: GameState;
  act: (action: Action) => void;
  onOpenCalculator: (which: "paycheck" | "card" | "emergency") => void;
}) {
  const [custom, setCustom] = useState("");
  const [armed, setArmed] = useState(false);
  const paid = game.credit ? cardPaymentsThisMonth(game, "card-payment") : 0;
  const due = game.credit?.statementDueCents ?? 0;
  const minimum = minimumPaymentCents(due);

  function confirm(acceptShortfalls: boolean) {
    const next = reduce(game, { type: "confirm_bills", acceptShortfalls });
    if (!acceptShortfalls && next.notice && next.phase === "bills") setArmed(true);
    else setArmed(false);
    act({ type: "confirm_bills", acceptShortfalls });
  }

  return (
    <>
      <p>Pay what you can. Leaving a bill unpaid sends it to next month with a late fee. A card payment under the minimum adds a $29 late fee and a late mark.</p>
      <ul className="choice-grid">
        {game.bills.filter((bill) => bill.kind !== "card").map((bill) => (
          <li key={bill.id} className="doc">
            <h3>{bill.name}</h3>
            <p>{bill.detail}</p>
            <p>
              <Money cents={bill.amountCents} /> · {bill.status === "paid" ? "Paid" : bill.status === "skipped" ? "Left unpaid" : "Due"}
            </p>
            {bill.loanSplit && (
              <p className="muted">
                Interest <Money cents={bill.loanSplit.interestCents} />, principal <Money cents={bill.loanSplit.principalCents} />.
              </p>
            )}
            <button type="button" className="btn small" disabled={bill.status !== "due"} onClick={() => act({ type: "pay_bill", billId: bill.id })}>
              {bill.status === "paid" ? "Paid" : "Pay from checking"}
            </button>
          </li>
        ))}
      </ul>
      {game.credit && due > 0 && (
        <div className="doc" data-testid="card-payment">
          <h3>Learning card statement</h3>
          <p>
            Statement due <Money cents={due} />. Minimum <Money cents={minimum} />. Paid so far <Money cents={paid} />.
          </p>
          <div className="actions">
            <button type="button" className="btn small" onClick={() => act({ type: "set_card_payment", amountCents: due })}>
              Pay statement in full
            </button>
            <button type="button" className="btn small" onClick={() => act({ type: "set_card_payment", amountCents: minimum })}>
              Pay the minimum
            </button>
          </div>
          <label className="field">
            <span>Custom amount</span>
            <input value={custom} onChange={(event) => setCustom(event.target.value)} inputMode="decimal" />
          </label>
          <button
            type="button"
            className="btn ghost small"
            onClick={() => {
              const cents = parseMoneyToCents(custom);
              if (cents === null) return;
              act({ type: "set_card_payment", amountCents: cents });
            }}
          >
            Apply custom payment
          </button>
        </div>
      )}
      {game.credit && due === 0 && <p>No card statement is due yet. Purchases this month show up on next month’s statement.</p>}
      <Defs ids={["minimum", "grace", "overdraft"]} />
      <div className="actions">
        {game.standing && (
          <button type="button" className="btn ghost" onClick={() => act({ type: "apply_standing" })}>
            Apply standing plan
          </button>
        )}
        <button type="button" className="btn ghost" onClick={() => onOpenCalculator("card")}>
          Open card calculator
        </button>
        <button type="button" className="btn primary" onClick={() => confirm(false)}>
          Continue
        </button>
        {armed && (
          <button type="button" className="btn danger" onClick={() => confirm(true)}>
            Leave them unpaid and continue
          </button>
        )}
      </div>
    </>
  );
}

function PlanStep({ game, act }: { game: GameState; act: (action: Action) => void }) {
  const [grocery, setGrocery] = useState<PlanState["grocery"]>(game.standing?.grocery ?? "typical");
  const [onCard, setOnCard] = useState(game.standing?.groceryOnCard ?? false);
  const [subs, setSubs] = useState(game.standing?.subscriptions ?? { stream: false, music: false, gym: false });
  const [saveText, setSaveText] = useState(game.standing ? String(game.standing.savingsCents / 100) : "0");
  const [bucket, setBucket] = useState<PlanState["savingsBucket"]>(game.standing?.savingsBucket ?? "emergency");
  const [want, setWant] = useState(game.standing?.optionalPurchaseId ?? "");
  const [localError, setLocalError] = useState<string | null>(null);
  const groceryCents = groceryPlanCents(game, grocery);
  const stream = streamMonthlyCents(game);

  function submit() {
    const savingsCents = saveText.trim() === "" ? 0 : parseMoneyToCents(saveText);
    if (savingsCents === null || savingsCents < 0) {
      setLocalError("Enter a savings transfer as dollars, or 0.");
      return;
    }
    setLocalError(null);
    act({
      type: "confirm_plan",
      plan: {
        grocery,
        groceryOnCard: onCard && Boolean(game.credit),
        subscriptions: { ...subs, stream: subs.stream && !game.adjustments.streamLockedOff },
        savingsCents,
        savingsBucket: bucket,
        optionalPurchaseId: want || null,
      },
    });
  }

  return (
    <>
      <p>These are choices, not bills that must be paid. A transfer to savings fails if checking cannot cover it. Overdraft does not cover that transfer.</p>
      <fieldset>
        <legend>Groceries</legend>
        <div className="choice-grid">
          {(Object.keys(GROCERY_PLANS) as PlanState["grocery"][]).map((id) => (
            <label key={id} className="choice">
              <input type="radio" name="grocery" checked={grocery === id} onChange={() => setGrocery(id)} />
              <span>
                <h3>{GROCERY_PLANS[id].label}</h3>
                <p>{GROCERY_PLANS[id].detail}</p>
                <p>
                  This month: <Money cents={groceryPlanCents(game, id)} />
                </p>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      {game.credit && (
        <label className="check">
          <input type="checkbox" checked={onCard} onChange={(event) => setOnCard(event.target.checked)} />
          <span>Put groceries on the learning card. They become part of a future statement.</span>
        </label>
      )}
      <fieldset>
        <legend>Subscriptions</legend>
        <label className="check">
          <input
            type="checkbox"
            checked={subs.stream && !game.adjustments.streamLockedOff}
            disabled={game.adjustments.streamLockedOff}
            onChange={(event) => setSubs({ ...subs, stream: event.target.checked })}
          />
          <span>
            {SUBSCRIPTIONS.stream.label} · <Money cents={stream} />
            {game.adjustments.streamLockedOff ? " · cancelled" : ""}
          </span>
        </label>
        <label className="check">
          <input type="checkbox" checked={subs.music} onChange={(event) => setSubs({ ...subs, music: event.target.checked })} />
          <span>
            {SUBSCRIPTIONS.music.label} · <Money cents={SUBSCRIPTIONS.music.cents} />. {SUBSCRIPTIONS.music.detail}
          </span>
        </label>
        <label className="check">
          <input type="checkbox" checked={subs.gym} onChange={(event) => setSubs({ ...subs, gym: event.target.checked })} />
          <span>
            {SUBSCRIPTIONS.gym.label} · <Money cents={SUBSCRIPTIONS.gym.cents} />. {SUBSCRIPTIONS.gym.detail}
          </span>
        </label>
      </fieldset>
      <label className="field">
        <span>Move to savings this month</span>
        <input value={saveText} onChange={(event) => setSaveText(event.target.value)} inputMode="decimal" />
      </label>
      <label className="field">
        <span>Savings bucket</span>
        <select value={bucket} onChange={(event) => setBucket(event.target.value as PlanState["savingsBucket"])}>
          <option value="emergency">Emergency Fund</option>
          <option value="future">{game.choices.futureGoalName}</option>
        </select>
      </label>
      <label className="field">
        <span>Optional want</span>
        <select value={want ?? ""} onChange={(event) => setWant(event.target.value)}>
          <option value="">None</option>
          {OPTIONAL_PURCHASES.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name} ({formatMoney(item.cents)}) — {item.detail}
            </option>
          ))}
        </select>
      </label>
      <p>
        Grocery cost with the plan you selected: <Money cents={groceryCents} />.
      </p>
      {localError && <p role="alert">{localError}</p>}
      <Defs ids={["emergency"]} />
      <div className="actions">
        <button type="button" className="btn primary" onClick={submit}>
          Post this plan
        </button>
      </div>
    </>
  );
}

function EventStep({ game, act }: { game: GameState; act: (action: Action) => void }) {
  const event = game.currentEventId ? getEvent(game.currentEventId) : null;
  const options = useMemo(() => {
    if (!event) return [] as EventOption[];
    return shuffle(visibleOptions(event, game), rngFor(game.profile.seed, `opt-${event.id}`));
  }, [event, game]);
  if (!event) return <p>This month has no event.</p>;
  return (
    <article data-testid="event-card">
      <p className="kicker">{event.tone === "negative" ? "Unexpected" : event.tone === "positive" ? "Opportunity" : "Decision"}</p>
      <p className="standards-line">
        {unitLabel(event.unit)} · {event.standards.map((id) => standardLabel(id)).join(" · ")}
      </p>
      <h3>{event.title}</h3>
      <p>{event.why}</p>
      <p>{event.lesson}</p>
      <div className="choice-grid">
        {options.map((option) => (
          <button key={option.id} type="button" className="choice" data-option-id={option.id} onClick={() => act({ type: "resolve_event", optionId: option.id })}>
            <span>
              <strong>{option.label}</strong>
              <span className="muted">{option.detail}</span>
            </span>
          </button>
        ))}
      </div>
    </article>
  );
}

function CheckpointStep({
  game,
  act,
  onOpenCalculator,
}: {
  game: GameState;
  act: (action: Action) => void;
  onOpenCalculator: (which: "paycheck" | "card" | "emergency") => void;
}) {
  const def = CHECKPOINTS.find((item) => item.id === game.activeCheckpointId);
  const progress = def ? game.checkpoints[def.id] : undefined;
  const [answer, setAnswer] = useState("");
  const [hintOn, setHintOn] = useState(game.profile.mode === "guided");
  useEffect(() => {
    setAnswer("");
    setHintOn(game.profile.mode === "guided");
  }, [game.activeCheckpointId, progress?.challengeAsked, game.profile.mode]);
  if (!def || !progress) return <p>No checkpoint this month.</p>;
  const onChallenge = progress.mainDone && progress.challengeAsked;
  const question = onChallenge ? def.challenge : def.main;
  if (!question) return <p>Checkpoint is missing a question.</p>;
  const attempts = onChallenge ? progress.challengeAttempts : progress.mainAttempts;
  const showHint = game.profile.mode === "guided" || hintOn || (game.profile.mode === "challenge" && attempts > 0);
  const order = onChallenge ? progress.orderChallenge : progress.orderMain;
  const options = order.map((id) => question.options?.find((option) => option.id === id)).filter((option) => option !== undefined);

  function submit(value: string) {
    act({ type: "answer_checkpoint", value });
  }

  return (
    <article data-testid="checkpoint-card">
      <h3>{def.title}</h3>
      <p>{def.lesson}</p>
      <details open={game.profile.mode === "guided"}>
        <summary>{def.exampleTitle}</summary>
        <ol>
          {def.exampleSteps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </details>
      {showHint ? <p className="callout">{def.hint}</p> : null}
      {game.profile.mode !== "guided" && !showHint && (
        <button type="button" className="btn ghost small" onClick={() => setHintOn(true)}>
          Show hint
        </button>
      )}
      <p>
        <strong>{onChallenge ? "Challenge question" : "Question"}.</strong> {question.prompt}
      </p>
      <p className="muted">First correct answer is full credit. A second try is half credit.</p>
      {question.kind === "choice" ? (
        <div className="choice-grid">
          {options.map((option) => (
            <button key={option.id} type="button" className="btn ghost" data-option-id={option.id} disabled={progress.readyToContinue} onClick={() => submit(option.id)}>
              {option.text}
            </button>
          ))}
        </div>
      ) : (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            const value = numericAnswer(question.unit, answer);
            if (value === null) return;
            submit(value);
          }}
        >
          <label className="field">
            <span>{question.unit === "cents" ? "Amount in dollars" : question.unit === "percent" ? "Percent" : "Number"}</span>
            <input value={answer} onChange={(event) => setAnswer(event.target.value)} inputMode="decimal" disabled={progress.readyToContinue} />
          </label>
          <button type="submit" className="btn primary" disabled={progress.readyToContinue}>
            Check answer
          </button>
        </form>
      )}
      {progress.feedback && <p role="status">{progress.feedback}</p>}
      {progress.reveal && <p>{progress.reveal}</p>}
      <div className="actions">
        {def.calculator && (
          <button type="button" className="btn ghost" onClick={() => onOpenCalculator(def.calculator!)}>
            Open calculator
          </button>
        )}
        {progress.readyToContinue && (
          <button type="button" className="btn primary" onClick={() => act({ type: "ack_checkpoint" })}>
            Continue
          </button>
        )}
      </div>
    </article>
  );
}

function numericAnswer(unit: "cents" | "percent" | "count" | undefined, raw: string): string | null {
  if (unit === "cents") {
    const cents = parseMoneyToCents(raw);
    return cents === null ? null : String(cents);
  }
  if (!/^\d+$/.test(raw.trim())) return null;
  return String(Number(raw.trim()));
}

function StatementStep({ game, act }: { game: GameState; act: (action: Action) => void }) {
  const monthEntries = game.ledger.filter((entry) => entry.month === game.month);
  const last = game.decisions.filter((item) => item.month === game.month).at(-1);
  return (
    <article data-testid="statement-card">
      <p>Listed in the order they posted this month. Closing the month records the educational score and, if a card statement was left unpaid, posts interest.</p>
      {last && (
        <div className="banner">
          <h3>{last.title}</h3>
          <p>{last.choice}</p>
          <p>{last.consequence}</p>
        </div>
      )}
      <table className="data">
        <caption>{monthName(game.month)} ledger</caption>
        <thead>
          <tr>
            <th scope="col">Account</th>
            <th scope="col">Description</th>
            <th scope="col" className="num">
              Amount
            </th>
          </tr>
        </thead>
        <tbody>
          {monthEntries.map((entry) => (
            <tr key={entry.id}>
              <td>{entry.account}</td>
              <td>
                {entry.description}
                {entry.detail ? <span className="muted"> — {entry.detail}</span> : null}
              </td>
              <td className="num">
                <Money cents={entry.account === "credit" ? entry.amountCents : entry.amountCents} signed />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <Defs ids={["networth", "utilization"]} />
      <div className="actions">
        {game.credit && (
          <button type="button" className="btn ghost" onClick={() => act({ type: "pay_card_balance" })}>
            Pay remaining card balance
          </button>
        )}
        {game.plan && (
          <button type="button" className="btn ghost" onClick={() => act({ type: "save_standing" })}>
            Save a standing plan
          </button>
        )}
        <button type="button" className="btn primary" onClick={() => act({ type: "confirm_statement" })}>
          Close {monthName(game.month)}
        </button>
      </div>
    </article>
  );
}
