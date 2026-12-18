import { useMemo, useState } from "react";
import { EXAMPLE_STATE_WITHHOLDING_BPS } from "../data/assumptions";
import { getJob } from "../data/jobOffers";
import { CARD_APR_BPS } from "../data/assumptions";
import { cardInterestCents, minimumPaymentCents, revolvingPayoff } from "../domain/creditMath";
import { parseMoneyToCents } from "../domain/money";
import { calculatePaycheck } from "../domain/payroll";
import { emergencyRunwayCents, monthlySavingsInterestCents } from "../domain/savings";
import { healthForPeriod, regularGrossCents } from "../sim/payrollBuild";
import type { GameState } from "../sim/types";
import { bpsPercent } from "./format";
import { Money } from "./shared";

export function Calculators({ which, game }: { which: "paycheck" | "card" | "emergency"; game: GameState | null }) {
  if (which === "card") return <CardCalc game={game} />;
  if (which === "emergency") return <EmergencyCalc game={game} />;
  return <PaycheckCalc game={game} />;
}

function PaycheckCalc({ game }: { game: GameState | null }) {
  const job = game ? getJob(game.choices.jobId) : null;
  const periods = job?.payFrequency === "semimonthly" ? 24 : 26;
  const suggested = job ? regularGrossCents(job, 1, job.hourlyWageCents, 10_000) : 160_000;
  const [gross, setGross] = useState((suggested / 100).toFixed(2));
  const [health, setHealth] = useState(job && game?.choices.healthEnrolled ? (healthForPeriod(job, 1, true) / 100).toFixed(2) : "0");
  const [retire, setRetire] = useState(String((game?.choices.retirementBps ?? 0) / 100));
  const lines = useMemo(() => {
    const grossCents = parseMoneyToCents(gross);
    const healthCents = parseMoneyToCents(health);
    const retirePct = Number(retire);
    if (grossCents === null || healthCents === null || !Number.isFinite(retirePct)) return null;
    return calculatePaycheck({
      grossCents,
      periodsPerYear: periods,
      healthCents,
      retirementBps: Math.round(retirePct * 100),
      ytdSsWagesCents: 0,
      ytdMedicareWagesCents: 0,
      stateRateBps: EXAMPLE_STATE_WITHHOLDING_BPS,
    });
  }, [gross, health, retire, periods]);
  return (
    <div>
      <p>Educational estimate for tax year 2026. This is not IRS withholding and not tax advice. State tax is a flat fictional 3%.</p>
      <label className="field">
        <span>Gross pay this check</span>
        <input value={gross} onChange={(event) => setGross(event.target.value)} inputMode="decimal" />
      </label>
      <label className="field">
        <span>Health premium on this check</span>
        <input value={health} onChange={(event) => setHealth(event.target.value)} inputMode="decimal" />
      </label>
      <label className="field">
        <span>Retirement contribution, percent of gross</span>
        <input value={retire} onChange={(event) => setRetire(event.target.value)} inputMode="decimal" />
      </label>
      {lines ? (
        <table className="data">
          <caption>Paycheck lines</caption>
          <tbody>
            <Row label="Gross" cents={lines.grossCents} />
            <Row label="Health" cents={-lines.healthCents} />
            <Row label="Retirement" cents={-lines.retirementCents} />
            <Row label="Federal income tax" cents={-lines.federalCents} />
            <Row label="State withholding (example 3%)" cents={-lines.stateCents} />
            <Row label="Social Security" cents={-lines.socialSecurityCents} />
            <Row label="Medicare" cents={-lines.medicareCents} />
            <Row label="Net pay" cents={lines.netCents} />
          </tbody>
        </table>
      ) : (
        <p role="alert">Enter amounts like 1600 or 40.00.</p>
      )}
    </div>
  );
}

function CardCalc({ game }: { game: GameState | null }) {
  const [balance, setBalance] = useState("600");
  const [apr, setApr] = useState(String((game?.credit?.aprBps ?? CARD_APR_BPS) / 100));
  const [payment, setPayment] = useState("35");
  const parsed = useMemo(() => {
    const balanceCents = parseMoneyToCents(balance);
    const paymentCents = parseMoneyToCents(payment);
    const aprNumber = Number(apr);
    if (balanceCents === null || paymentCents === null || !Number.isFinite(aprNumber)) return null;
    const aprBps = Math.round(aprNumber * 100);
    return {
      aprBps,
      interest: cardInterestCents(balanceCents, aprBps),
      minimum: minimumPaymentCents(balanceCents),
      payoff: revolvingPayoff(balanceCents, aprBps, paymentCents),
    };
  }, [balance, apr, payment]);
  return (
    <div>
      <p>
        This payoff estimate assumes no grace period. In the simulation, paying the statement in full avoids interest on new purchases.
        A payment that only covers interest never pays the card off.
      </p>
      <label className="field">
        <span>Statement balance</span>
        <input value={balance} onChange={(event) => setBalance(event.target.value)} inputMode="decimal" />
      </label>
      <label className="field">
        <span>APR percent</span>
        <input value={apr} onChange={(event) => setApr(event.target.value)} inputMode="decimal" />
      </label>
      <label className="field">
        <span>Monthly payment</span>
        <input value={payment} onChange={(event) => setPayment(event.target.value)} inputMode="decimal" />
      </label>
      {parsed ? (
        <ul>
          <li>Interest on that unpaid statement this month: <Money cents={parsed.interest} /> at {bpsPercent(parsed.aprBps)} APR.</li>
          <li>Classroom minimum: <Money cents={parsed.minimum} />.</li>
          <li>
            {parsed.payoff.capped
              ? `That payment does not pay the balance off within 50 years. Interest shown before the cap: `
              : `Months to pay off with no new charges: ${parsed.payoff.months}. Interest: `}
            <Money cents={parsed.payoff.interestCents} />.
          </li>
        </ul>
      ) : (
        <p role="alert">Enter a balance, an APR, and a payment.</p>
      )}
    </div>
  );
}

function EmergencyCalc({ game }: { game: GameState | null }) {
  const current = game?.buckets.find((bucket) => bucket.id === "emergency")?.balanceCents ?? 20_000;
  const [essentials, setEssentials] = useState("500");
  const [months, setMonths] = useState("3");
  const essentialsCents = parseMoneyToCents(essentials);
  const monthCount = Number(months);
  const runway = essentialsCents !== null && Number.isFinite(monthCount) ? emergencyRunwayCents(essentialsCents, monthCount, current) : null;
  const interest = monthlySavingsInterestCents(current);
  return (
    <div>
      <p>A common classroom target is a few months of essential bills. The simulation does not require one number.</p>
      <label className="field">
        <span>Essential bills for one month</span>
        <input value={essentials} onChange={(event) => setEssentials(event.target.value)} inputMode="decimal" />
      </label>
      <label className="field">
        <span>Months to cover</span>
        <input value={months} onChange={(event) => setMonths(event.target.value)} inputMode="numeric" />
      </label>
      {runway ? (
        <ul>
          <li>Target: <Money cents={runway.targetCents} />.</li>
          <li>Emergency bucket now: <Money cents={current} />.</li>
          <li>Still to save: <Money cents={runway.gapCents} />.</li>
          <li>This month’s classroom interest on the whole savings balance is separate. On the emergency bucket alone it would be about <Money cents={interest} />.</li>
        </ul>
      ) : (
        <p role="alert">Enter a monthly amount and a number of months.</p>
      )}
    </div>
  );
}

function Row({ label, cents }: { label: string; cents: number }) {
  return (
    <tr>
      <th scope="row">{label}</th>
      <td className="num">
        <Money cents={cents} signed />
      </td>
    </tr>
  );
}
