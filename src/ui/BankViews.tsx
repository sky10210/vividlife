import { useState } from "react";
import { CARD_PRODUCT_NAME, CHECKING_ACCOUNT_NAME, SAVINGS_ACCOUNT_NAME } from "../data/assumptions";
import { getHousing } from "../data/housing";
import { getJob } from "../data/jobOffers";
import { AUTO_PLANS, RENTERS_PLANS } from "../data/insurance";
import { getTransport } from "../data/transport";
import { formatUtilization, utilizationBps } from "../domain/creditMath";
import { parseMoneyToCents } from "../domain/money";
import { SCORE_DISCLAIMER } from "../domain/score";
import { CLASSROOM_SAVINGS_APY_BPS } from "../domain/savings";
import { balanceOf, bucketTotal } from "../sim/ledger";
import { reduce } from "../sim/game";
import { ledgerIntegrity, liveScore, netWorthCents, spendingByCategory } from "../sim/selectors";
import type { AccountId, GameState } from "../sim/types";
import { bpsPercent, categoryLabel, monthName } from "./format";
import { Balance, Bars, Money, Spark } from "./shared";

export function Overview({ game }: { game: GameState }) {
  const spending = spendingByCategory(game, game.month).map((row) => ({ label: categoryLabel(row.category), cents: row.cents }));
  const score = liveScore(game);
  return (
    <div data-testid="dashboard">
      <div className="grid-3">
        <AccountCard title={CHECKING_ACCOUNT_NAME} kind="checking" cents={balanceOf(game, "checking")} debt={false} detail="Everyday spending and deposits." />
        <AccountCard title={SAVINGS_ACCOUNT_NAME} kind="savings" cents={balanceOf(game, "savings")} debt={false} detail={`${bpsPercent(CLASSROOM_SAVINGS_APY_BPS)} classroom APY.`} />
        <AccountCard
          title={CARD_PRODUCT_NAME}
          kind="credit"
          cents={balanceOf(game, "credit")}
          debt
          detail={game.credit ? `${bpsPercent(game.credit.aprBps)} APR classroom card.` : "No learning card on this file."}
        />
      </div>
      <div className="grid-2">
        <section className="card">
          <h3>Upcoming bills</h3>
          {game.bills.length === 0 ? (
            <p>Bills appear when the month opens.</p>
          ) : (
            <table className="data">
              <caption>Bills for {monthName(game.month)}</caption>
              <thead>
                <tr>
                  <th scope="col">Bill</th>
                  <th scope="col">Status</th>
                  <th scope="col" className="num">Amount</th>
                </tr>
              </thead>
              <tbody>
                {game.bills.map((bill) => (
                  <tr key={bill.id}>
                    <td>{bill.name}</td>
                    <td>{bill.status}</td>
                    <td className="num"><Money cents={bill.amountCents} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
        <section className="card">
          <h3>Spending this month</h3>
          <Bars rows={spending} />
        </section>
      </div>
      <div className="grid-2">
        <section className="card">
          <h3>Savings buckets</h3>
          {game.buckets.map((bucket) => (
            <div key={bucket.id} className="bucket">
              <div className="bar-label">
                <span>{bucket.name}</span>
                <span>
                  <Money cents={bucket.balanceCents} />
                  {bucket.targetCents > 0 ? <> of <Money cents={bucket.targetCents} /></> : null}
                </span>
              </div>
              <div className="track" aria-hidden="true">
                <i style={{ width: `${bucket.targetCents > 0 ? Math.min(100, Math.round((bucket.balanceCents / bucket.targetCents) * 100)) : bucket.balanceCents > 0 ? 100 : 0}%` }} />
              </div>
            </div>
          ))}
        </section>
        <ScoreCard score={score.score} factors={score.factors} disclaimer={score.disclaimer} />
      </div>
      <p>Net worth <Money cents={netWorthCents(game)} signed />. {ledgerNote(game)}</p>
    </div>
  );
}

function AccountCard({ title, kind, cents, debt, detail }: { title: string; kind: string; cents: number; debt: boolean; detail: string }) {
  return (
    <article className={`account ${kind}`}>
      <h3>{title}</h3>
      <p className="figure">
        <Balance cents={cents} kind={debt ? "debt" : "cash"} />
      </p>
      <p className="muted">{detail}</p>
    </article>
  );
}

export function ScoreCard({
  score,
  factors,
  disclaimer,
}: {
  score: number | null;
  factors: { id: string; label: string; weightPercent: number; rating: string; detail: string }[];
  disclaimer: string;
}) {
  const position = score === null ? 0 : ((score - 300) / 550) * 100;
  return (
    <section className="card" aria-labelledby="score-title">
      <div className="score-hero">
        <div>
          <h3 id="score-title">Educational credit score estimate</h3>
          <p className="muted">Not a FICO® score or VantageScore®.</p>
        </div>
        <strong>{score === null ? "—" : score}</strong>
      </div>
      <div className="meter" aria-hidden="true">
        {score !== null && <i style={{ left: `calc(${position}% - 2px)` }} />}
      </div>
      {score === null ? (
        <p>No learning card, so this model does not invent a score. Zero is not used as a stand-in.</p>
      ) : (
        factors.map((factor) => (
          <div key={factor.id} className="factor">
            <strong>{factor.label}</strong>
            <span>
              {factor.rating} · {factor.weightPercent}%
            </span>
            <span>{factor.detail}</span>
          </div>
        ))
      )}
      <p className="muted">{disclaimer || SCORE_DISCLAIMER}</p>
    </section>
  );
}

export function Banking({ game, onChange }: { game: GameState; onChange: (state: GameState) => void }) {
  const [account, setAccount] = useState<AccountId | "all">("all");
  const [amount, setAmount] = useState("");
  const [direction, setDirection] = useState<"to-savings" | "to-checking">("to-savings");
  const [bucket, setBucket] = useState<"emergency" | "future" | "unassigned">("emergency");
  const rows = game.ledger.filter((entry) => account === "all" || entry.account === account).slice().reverse();
  return (
    <div>
      <p>
        VividBank is fictional. Real FDIC-insured banks protect deposits up to the federal limit. Nothing on this screen is a login, and no real money moves.
      </p>
      <p>{ledgerNote(game)} Bucket labels add up to <Money cents={bucketTotal(game.buckets)} />.</p>
      <form
        className="card"
        onSubmit={(event) => {
          event.preventDefault();
          const cents = parseMoneyToCents(amount);
          if (cents === null || cents <= 0) return;
          onChange(reduce(game, { type: "transfer", direction, amountCents: cents, bucketId: bucket }));
        }}
      >
        <h3>Transfer</h3>
        <div className="field-row">
          <label className="field">
            <span>Direction</span>
            <select value={direction} onChange={(event) => setDirection(event.target.value as "to-savings" | "to-checking")}>
              <option value="to-savings">Checking to savings</option>
              <option value="to-checking">Savings to checking</option>
            </select>
          </label>
          <label className="field">
            <span>Amount</span>
            <input value={amount} onChange={(event) => setAmount(event.target.value)} inputMode="decimal" />
          </label>
        </div>
        <label className="field">
          <span>Bucket</span>
          <select value={bucket} onChange={(event) => setBucket(event.target.value as "emergency" | "future" | "unassigned")}>
            <option value="emergency">Emergency Fund</option>
            <option value="future">{game.choices.futureGoalName}</option>
            <option value="unassigned">Unassigned savings</option>
          </select>
        </label>
        <button type="submit" className="btn primary">Post transfer</button>
      </form>
      <label className="field">
        <span>Show account</span>
        <select value={account} onChange={(event) => setAccount(event.target.value as AccountId | "all")}>
          <option value="all">All accounts</option>
          <option value="checking">Checking</option>
          <option value="savings">Savings</option>
          <option value="credit">Learning card</option>
          <option value="retirement">Retirement</option>
        </select>
      </label>
      <Ledger rows={rows} />
    </div>
  );
}

function Ledger({ rows }: { rows: GameState["ledger"] }) {
  return (
    <table className="data">
      <caption>Statement-style ledger, newest first. Dates are labels. Order is the posting order.</caption>
      <thead>
        <tr>
          <th scope="col">Month</th>
          <th scope="col">Account</th>
          <th scope="col">Description</th>
          <th scope="col" className="num">Amount</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((entry) => (
          <tr key={entry.id}>
            <td>{monthName(entry.month)} {entry.day}</td>
            <td>{entry.account}</td>
            <td>
              {entry.description}
              {entry.detail ? <span className="muted"> — {entry.detail}</span> : null}
            </td>
            <td className="num"><Money cents={entry.amountCents} signed /></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function Budget({ game }: { game: GameState }) {
  const monthRows = spendingByCategory(game, game.month).map((row) => ({ label: categoryLabel(row.category), cents: row.cents }));
  const yearRows = spendingByCategory(game).map((row) => ({ label: categoryLabel(row.category), cents: row.cents }));
  return (
    <div className="grid-2">
      <section className="card">
        <h3>{monthName(game.month)} spending</h3>
        <Bars rows={monthRows} />
      </section>
      <section className="card">
        <h3>Year to date</h3>
        <p className="muted">Card payments and savings transfers are not counted twice. A card purchase counts when it is charged.</p>
        <Bars rows={yearRows} />
      </section>
    </div>
  );
}

export function Credit({ game }: { game: GameState }) {
  const score = liveScore(game);
  const balance = balanceOf(game, "credit");
  return (
    <div>
      <ScoreCard score={score.score} factors={score.factors} disclaimer={score.disclaimer} />
      {game.credit ? (
        <section className="card">
          <h3>{CARD_PRODUCT_NAME}</h3>
          <ul>
            <li>Balance <Balance cents={balance} kind="debt" /></li>
            <li>Limit <Money cents={game.credit.limitCents} /></li>
            <li>APR {bpsPercent(game.credit.aprBps)}. Interest is the unpaid statement times APR ÷ 12. Paying the statement in full keeps the grace period.</li>
            <li>Utilization {formatUtilization(utilizationBps(balance, game.credit.limitCents))}.</li>
            <li>On-time statements {game.credit.onTimePayments}. Late statements {game.credit.latePayments}.</li>
            <li>Interest charged so far <Money cents={game.credit.lifetimeInterestCents} />. Late fees <Money cents={game.credit.lifetimeFeesCents} />.</li>
            <li>Statement due now <Money cents={game.credit.statementDueCents} />.</li>
          </ul>
        </section>
      ) : (
        <p>You did not open a learning card. Credit events that need a card stay hidden, and there is no score to display.</p>
      )}
    </div>
  );
}

export function Loans({ game }: { game: GameState }) {
  if (!game.loan) return <p>No auto loan. A bus or bike does not create a car payment.</p>;
  const loan = game.loan;
  return (
    <section className="card">
      <h3>{loan.name}</h3>
      <ul>
        <li>Original principal <Money cents={loan.originalCents} /></li>
        <li>Remaining <Money cents={loan.remainingCents} /></li>
        <li>APR {bpsPercent(loan.aprBps)} · {loan.termMonths} months · scheduled payment <Money cents={loan.scheduledPaymentCents} /></li>
        <li>Payments made {loan.paymentsMade}. Interest paid <Money cents={loan.interestPaidCents} />. Principal paid <Money cents={loan.principalPaidCents} />.</li>
      </ul>
      <p className="muted">
        A missed payment becomes an arrear plus a $25 late fee. The next amortization bill waits until that arrear is paid, so interest is not charged twice for the same installment.
        The car’s classroom value is <Money cents={game.assets.carValueCents} /> and declines about 1.5% a month. That decline is not cash leaving checking.
      </p>
    </section>
  );
}

export function Insurance({ game }: { game: GameState }) {
  const renters = RENTERS_PLANS.find((plan) => plan.id === game.choices.renters);
  const auto = AUTO_PLANS.find((plan) => plan.id === game.choices.auto);
  return (
    <div>
      <section className="card">
        <h3>Policies in force</h3>
        <ul>
          <li>Health: {game.choices.healthEnrolled ? getJob(game.choices.jobId).healthPlanName : "Declined. Health events bill the full amount."}</li>
          <li>Renters: {renters?.name}. {renters?.summary}</li>
          <li>Auto: {auto ? `${auto.name}. ${auto.summary}` : "None."}</li>
        </ul>
      </section>
      <section className="card">
        <h3>Claims</h3>
        {game.claims.length === 0 ? (
          <p>No claims yet. A claim follows the coverage you actually chose.</p>
        ) : (
          <table className="data">
            <caption>Claims this year</caption>
            <thead>
              <tr>
                <th scope="col">Month</th>
                <th scope="col">What happened</th>
                <th scope="col" className="num">You paid</th>
                <th scope="col" className="num">Insurance paid</th>
              </tr>
            </thead>
            <tbody>
              {game.claims.map((claim) => (
                <tr key={`${claim.month}-${claim.description}`}>
                  <td>{monthName(claim.month)}</td>
                  <td>{claim.description}</td>
                  <td className="num"><Money cents={claim.studentPaysCents} /></td>
                  <td className="num"><Money cents={claim.insurancePaysCents} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}

export function Investing({ game }: { game: GameState }) {
  const rows = game.ledger.filter((entry) => entry.account === "retirement");
  return (
    <section className="card">
      <h3>Investing</h3>
      <p className="callout">
        Market performance: not applicable. Milestone 1 does not model stocks, funds, or a rate of return. The retirement balance is contributions plus employer match only. No figure here is a guaranteed gain.
      </p>
      <p>Classroom retirement balance <Money cents={balanceOf(game, "retirement")} />.</p>
      {rows.length === 0 ? <p>No retirement contributions yet.</p> : <Ledger rows={rows.slice().reverse()} />}
    </section>
  );
}

export function Goals({ game, onChange }: { game: GameState; onChange: (state: GameState) => void }) {
  const [amount, setAmount] = useState("");
  const [from, setFrom] = useState<"emergency" | "future" | "unassigned">("unassigned");
  const [to, setTo] = useState<"emergency" | "future" | "unassigned">("emergency");
  return (
    <div>
      {game.buckets.map((bucket) => (
        <section key={bucket.id} className="card bucket">
          <h3>{bucket.name}</h3>
          <p>
            <Money cents={bucket.balanceCents} />
            {bucket.targetCents > 0 ? <> of <Money cents={bucket.targetCents} /></> : null}
          </p>
          <div className="track" aria-hidden="true">
            <i style={{ width: `${bucket.targetCents > 0 ? Math.min(100, Math.round((bucket.balanceCents / bucket.targetCents) * 100)) : 0}%` }} />
          </div>
        </section>
      ))}
      <form
        className="card"
        onSubmit={(event) => {
          event.preventDefault();
          const cents = parseMoneyToCents(amount);
          if (cents === null || cents <= 0 || from === to) return;
          onChange(reduce(game, { type: "move_bucket", from, to, amountCents: cents }));
        }}
      >
        <h3>Relabel savings</h3>
        <p className="muted">Moving between buckets does not change the savings balance. It only changes the label.</p>
        <div className="field-row">
          <label className="field">
            <span>From</span>
            <BucketSelect value={from} goal={game.choices.futureGoalName} onChange={setFrom} />
          </label>
          <label className="field">
            <span>To</span>
            <BucketSelect value={to} goal={game.choices.futureGoalName} onChange={setTo} />
          </label>
        </div>
        <label className="field">
          <span>Amount</span>
          <input value={amount} onChange={(event) => setAmount(event.target.value)} inputMode="decimal" />
        </label>
        <button type="submit" className="btn primary">Move label</button>
      </form>
    </div>
  );
}

function BucketSelect({
  value,
  goal,
  onChange,
}: {
  value: "emergency" | "future" | "unassigned";
  goal: string;
  onChange: (value: "emergency" | "future" | "unassigned") => void;
}) {
  return (
    <select value={value} onChange={(event) => onChange(event.target.value as "emergency" | "future" | "unassigned")}>
      <option value="emergency">Emergency Fund</option>
      <option value="future">{goal}</option>
      <option value="unassigned">Unassigned</option>
    </select>
  );
}

export function History({ game }: { game: GameState }) {
  return (
    <div>
      <section className="card">
        <h3>Net worth</h3>
        <Spark points={game.snapshots.map((snap) => ({ label: monthName(snap.month), cents: snap.netWorthCents }))} />
      </section>
      <section className="card">
        <h3>Month-end snapshot</h3>
        <table className="data">
          <caption>Balances recorded when each month closed</caption>
          <thead>
            <tr>
              <th scope="col">Month</th>
              <th scope="col" className="num">Checking</th>
              <th scope="col" className="num">Savings</th>
              <th scope="col" className="num">Card</th>
              <th scope="col" className="num">Score</th>
            </tr>
          </thead>
          <tbody>
            {game.snapshots.map((snap) => (
              <tr key={snap.month}>
                <td>{monthName(snap.month)}</td>
                <td className="num"><Money cents={snap.checkingCents} /></td>
                <td className="num"><Money cents={snap.savingsCents} /></td>
                <td className="num"><Money cents={snap.creditCents} /></td>
                <td className="num">{snap.score ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <section className="card">
        <h3>Decisions</h3>
        <ul>
          {game.decisions.map((item, index) => (
            <li key={`${item.month}-${index}`}>
              <strong>{item.month === 0 ? "Setup" : monthName(item.month)} · {item.title}.</strong> {item.choice} {item.consequence}
            </li>
          ))}
        </ul>
      </section>
      <p className="muted">
        {getJob(game.choices.jobId).title} · {getHousing(game.choices.housingId).name} · {getTransport(game.choices.transportId).name}
      </p>
    </div>
  );
}

function ledgerNote(game: GameState): string {
  const problems = ledgerIntegrity(game);
  return problems.length === 0 ? "Ledger matches these balances." : problems.join(" ");
}

export type PlayView = "overview" | "banking" | "budget" | "credit" | "loans" | "insurance" | "investing" | "goals" | "history" | "report";
