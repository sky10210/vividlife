import { useState } from "react";
import { PRODUCT } from "../data/assumptions";
import { downloadCertificate, downloadReport } from "../brand/download";
import { certificateFacts } from "../brand/certificateFacts";
import { buildReport } from "../sim/report";
import type { GameState } from "../sim/types";
import { standardLabel, unitLabel } from "../data/standards";
import { categoryLabel, formatWhen, modeLabel, monthName } from "./format";
import { Bars, Money, Spark } from "./shared";

export function ReportView({ game }: { game: GameState }) {
  const report = buildReport(game);
  const done = game.phase === "complete";
  return (
    <div data-testid="financial-report">
      <div className="report-body">
        <p className="kicker">{done ? "Financial health report" : "Year so far"}</p>
        <h2>{report.learner}</h2>
        <p>
          {report.classBlock} · {modeLabel(report.mode)} · seed {report.seed} · {report.monthsCompleted} month{report.monthsCompleted === 1 ? "" : "s"} closed
        </p>
        <p>
          Achievement <strong>{report.achievement}</strong> · mastery {report.masteryEarned} / {report.masteryMax} ({report.masteryPercent}%).
          The achievement is the checkpoint score, not fictional wealth.
        </p>
        {done && (
          <p>
            <a href="#certificate">Jump to the certificate</a>
          </p>
        )}
        <div className="grid-3">
          <Stat label="Starting net worth" cents={report.startingNetWorthCents} />
          <Stat label="Ending net worth" cents={report.endingNetWorthCents} />
          <Stat label="Savings rate" text={`${(report.savingsRateBps / 100).toFixed(1)}%`} />
        </div>
        <section className="card">
          <h3>Cash flow</h3>
          <ul>
            <li>Gross pay <Money cents={report.grossPayCents} /></li>
            <li>Taxes and deductions <Money cents={report.taxesAndDeductionsCents} /></li>
            <li>Net pay <Money cents={report.netPayCents} /></li>
            <li>Other income <Money cents={report.otherIncomeCents} /></li>
            <li>Cash spent <Money cents={report.cashSpentCents} /></li>
            <li>Interest earned on savings <Money cents={report.interestEarnedCents} /></li>
            <li>Card interest <Money cents={report.cardInterestCents} /> · loan interest <Money cents={report.loanInterestCents} /></li>
            <li>Debt still owed <Money cents={report.outstandingDebtCents} /></li>
            <li>Emergency savings <Money cents={report.emergencySavingsCents} /></li>
            <li>Retirement contributions and match <Money cents={report.retirementContributionsCents} /></li>
          </ul>
        </section>
        <section className="card">
          <h3>Net worth trajectory</h3>
          <Spark points={report.netWorthHistory.map((point) => ({ label: monthName(point.month), cents: point.netWorthCents }))} />
        </section>
        <section className="card">
          <h3>Spending</h3>
          <Bars rows={report.spending.map((row) => ({ label: categoryLabel(row.category), cents: row.cents }))} />
        </section>
        <section className="card">
          <h3>Educational score history</h3>
          <table className="data">
            <caption>Educational estimate at each month end</caption>
            <thead>
              <tr>
                <th scope="col">Month</th>
                <th scope="col" className="num">Estimate</th>
              </tr>
            </thead>
            <tbody>
              {report.scoreHistory.map((point) => (
                <tr key={point.month}>
                  <td>{monthName(point.month)}</td>
                  <td className="num">{point.score ?? "No card"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="muted">{report.scoreDisclaimer}</p>
        </section>
        <section className="card">
          <h3>Checkpoint takeaways</h3>
          <ul>
            {report.recommendations.map((item) => (
              <li key={item.text}>
                {item.text}{" "}
                <span className="muted">
                  {item.standards.map((id) => standardLabel(id)).join(", ")} · {unitLabel(item.unit)}
                </span>
              </li>
            ))}
          </ul>
          <p>
            {report.investmentNote.text}{" "}
            <span className="muted">
              {report.investmentNote.standards.map((id) => standardLabel(id)).join(", ")} · {unitLabel(report.investmentNote.unit)}
            </span>
          </p>
        </section>
      </div>
      {done && game.certificateId && <Certificate game={game} achievement={report.achievement} percent={report.masteryPercent} earned={report.masteryEarned} max={report.masteryMax} />}
    </div>
  );
}

function Stat({ label, cents, text }: { label: string; cents?: number; text?: string }) {
  return (
    <article className="metric">
      <span>{label}</span>
      <b>{text ?? <Money cents={cents ?? 0} signed />}</b>
    </article>
  );
}

function Certificate({
  game,
  achievement,
  percent,
  earned,
  max,
}: {
  game: GameState;
  achievement: string;
  percent: number;
  earned: number;
  max: number;
}) {
  const facts = certificateFacts(game);
  const [error, setError] = useState<string | null>(null);
  function printCertificate() {
    document.body.classList.add("print-certificate");
    const done = () => {
      document.body.classList.remove("print-certificate");
      window.removeEventListener("afterprint", done);
    };
    window.addEventListener("afterprint", done);
    window.print();
  }
  return (
    <article className="certificate" id="certificate" data-testid="certificate" aria-labelledby="cert-title">
      <p className="kicker">{PRODUCT.brand}</p>
      <h2 id="cert-title">Certificate of Completion</h2>
      <p>{PRODUCT.activity}</p>
      <p className="cert-name">{facts.learner}</p>
      <p>{PRODUCT.tagline}</p>
      <div className="cert-grid">
        <div>
          <span className="muted">Class block</span>
          <p>{game.profile.classBlock}</p>
        </div>
        <div>
          <span className="muted">Completion date</span>
          <p>{formatWhen(game.finishedAt)}</p>
        </div>
        <div>
          <span className="muted">Total completion time</span>
          <p>{facts.activeTime}</p>
        </div>
        <div>
          <span className="muted">Mode</span>
          <p>{modeLabel(game.profile.mode)}</p>
        </div>
        <div>
          <span className="muted">Achievement</span>
          <p>{achievement}</p>
        </div>
        <div>
          <span className="muted">Mastery</span>
          <p>
            {earned} / {max} · {percent}%
          </p>
        </div>
      </div>
      <p>
        Verification ID <span className="cert-id">{game.certificateId}</span>
      </p>
      <p className="muted">SKU {PRODUCT.sku}. Started {facts.startedDisplay}. Finished {facts.endedDisplay}. This certificate is not a diploma, a credit score, or financial advice.</p>
      <p>{facts.instructions}</p>
      <p className="muted">{facts.measureNote}</p>
      {error && <p role="alert">{error}</p>}
      <div className="actions no-print">
        <button type="button" className="btn primary" onClick={printCertificate}>
          Print certificate
        </button>
        <button
          type="button"
          className="btn ghost"
          onClick={() => {
            void downloadCertificate(game).catch((reason: unknown) => setError(reason instanceof Error ? reason.message : "The PDF could not be saved."));
          }}
        >
          Download certificate PDF
        </button>
        <button
          type="button"
          className="btn ghost"
          onClick={() => {
            void downloadReport(game).catch((reason: unknown) => setError(reason instanceof Error ? reason.message : "The report could not be saved."));
          }}
        >
          Download report PDF
        </button>
      </div>
    </article>
  );
}

