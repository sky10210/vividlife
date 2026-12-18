import { useEffect, useRef, useState } from "react";
import { JOB_OFFERS_LABEL } from "../data/jobOffers";
import { BrandLockup } from "./BrandLockup";
import { formatUtilization, utilizationBps } from "../domain/creditMath";
import { SCORE_DISCLAIMER } from "../domain/score";
import { exportSave } from "../sim/save";
import { balanceOf } from "../sim/ledger";
import { reduce } from "../sim/game";
import { liveScore, netWorthCents } from "../sim/selectors";
import type { GameState } from "../sim/types";
import { Banking, Budget, Credit, Goals, History, Insurance, Investing, Loans, Overview, type PlayView } from "./BankViews";
import { Calculators } from "./Calculators";
import { modeLabel, monthName } from "./format";
import { MonthFlow } from "./MonthFlow";
import { ReportView } from "./ReportView";
import { Balance, Dialog, Money } from "./shared";

const NAV: { id: PlayView; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "banking", label: "Banking" },
  { id: "budget", label: "Budget" },
  { id: "credit", label: "Credit" },
  { id: "loans", label: "Loans" },
  { id: "insurance", label: "Insurance" },
  { id: "investing", label: "Investing" },
  { id: "goals", label: "Goals" },
  { id: "history", label: "History" },
  { id: "report", label: "Report" },
];

export function PlayScreen({
  game,
  onChange,
  onRestart,
  onTeacher,
}: {
  game: GameState;
  onChange: (state: GameState) => void;
  onRestart: () => void;
  onTeacher?: () => void;
}) {
  const [view, setView] = useState<PlayView>("overview");
  useEffect(() => {
    document.querySelector("#main h1")?.scrollIntoView?.({ block: "start" });
  }, [view, game.month, game.phase]);
  const headerRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (navigator.userAgent.includes("jsdom")) return;
    window.scrollTo(0, 0);
  }, []);
  useEffect(() => {
    const node = headerRef.current;
    if (!node) return;
    const apply = () => {
      document.documentElement.style.setProperty("--header-offset", `${Math.ceil(node.getBoundingClientRect().height)}px`);
    };
    apply();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(apply);
    observer.observe(node);
    return () => {
      observer.disconnect();
      document.documentElement.style.removeProperty("--header-offset");
    };
  }, []);
  const [calc, setCalc] = useState<null | "paycheck" | "card" | "emergency">(null);
  const [saveOpen, setSaveOpen] = useState(false);
  const [restartOpen, setRestartOpen] = useState(false);
  const score = liveScore(game);
  const utilization = game.credit ? formatUtilization(utilizationBps(balanceOf(game, "credit"), game.credit.limitCents)) : "No card";

  useEffect(() => {
    if (game.phase === "complete") setView("report");
  }, [game.phase]);

  const latest = game.decisions.filter((item) => item.month === game.month).at(-1);

  return (
    <div>
      <a className="skip" href="#main">Skip to content</a>
      <header className="topbar" ref={headerRef}>
        <div className="topbar-inner">
          <BrandLockup tone="on-navy" product="VividLife" />
          <div className="top-actions">
            <p>
              {game.profile.firstName} {game.profile.lastName} · {game.profile.classBlock} · {modeLabel(game.profile.mode)}
            </p>
            <button type="button" className="btn ghost small" onClick={() => setCalc("paycheck")}>Calculators</button>
            {onTeacher && (
              <button type="button" className="btn ghost small" onClick={onTeacher}>
                Teacher view
              </button>
            )}
            <button type="button" className="btn ghost small" onClick={() => setSaveOpen(true)}>Save code</button>
            <button type="button" className="btn ghost small" onClick={() => setRestartOpen(true)}>Restart</button>
          </div>
        </div>
      </header>
      <div className="shell">
      <div className="status" aria-label="Account snapshot">
        <p className="metric"><span>Checking</span><b><Balance cents={balanceOf(game, "checking")} kind="cash" /></b></p>
        <p className="metric"><span>Savings</span><b><Balance cents={balanceOf(game, "savings")} kind="cash" /></b></p>
        <p className="metric"><span>Card utilization</span><b>{utilization}</b></p>
        <p className="metric"><span>Educational score</span><b>{score.score ?? "No card"}</b></p>
      </div>
      <div className="layout">
        <nav className="sidenav" aria-label="Sections">
          {NAV.map((item) => (
            <button key={item.id} type="button" className="linkish" aria-current={view === item.id ? "page" : undefined} onClick={() => setView(item.id)}>
              {item.label}
            </button>
          ))}
          <button type="button" className="linkish" onClick={() => setCalc("paycheck")}>
            Calculators
          </button>
          {onTeacher && (
            <button type="button" className="linkish" onClick={onTeacher}>
              Teacher view
            </button>
          )}
        </nav>
        <main id="main">
          <h1>{game.phase === "complete" ? "Year complete" : monthName(game.month)}</h1>
          <p className="muted">Month {Math.min(game.month, 12)} of 12 · Net worth <Money cents={netWorthCents(game)} signed /></p>
          <div
            className="month-track"
            role="progressbar"
            aria-valuemin={1}
            aria-valuemax={12}
            aria-valuenow={Math.min(game.month, 12)}
            aria-label="Simulation month"
          >
            <i style={{ width: `${(Math.min(game.month, 12) / 12) * 100}%` }} />
          </div>
          {game.notice && (
            <div className="callout warn" role="status">
              <p>{game.notice}</p>
              <button type="button" className="btn ghost small" onClick={() => onChange(reduce(game, { type: "dismiss_notice" }))}>
                Dismiss
              </button>
            </div>
          )}
          {view !== "overview" && game.phase !== "complete" && (
            <div className="banner">
              <p>A decision is waiting on Overview.</p>
              <button type="button" className="btn small" onClick={() => setView("overview")}>Go to the decision</button>
            </div>
          )}
          {view === "overview" && (
            <>
              <MonthFlow game={game} onChange={onChange} onOpenCalculator={setCalc} onReport={() => setView("report")} />
              {latest && game.phase !== "statement" && game.phase !== "event" && (
                <div className="banner">
                  <h2>What just happened</h2>
                  <p><strong>{latest.title}.</strong> {latest.choice}</p>
                  <p>{latest.consequence}</p>
                </div>
              )}
              <Overview game={game} />
            </>
          )}
          {view === "banking" && <Banking game={game} onChange={onChange} />}
          {view === "budget" && <Budget game={game} />}
          {view === "credit" && <Credit game={game} />}
          {view === "loans" && <Loans game={game} />}
          {view === "insurance" && <Insurance game={game} />}
          {view === "investing" && <Investing game={game} />}
          {view === "goals" && <Goals game={game} onChange={onChange} />}
          {view === "history" && <History game={game} />}
          {view === "report" && <ReportView game={game} />}
          <p className="footer-note">
            {JOB_OFFERS_LABEL}. {SCORE_DISCLAIMER}
          </p>
        </main>
      </div>
      {calc && (
        <Dialog title="Calculators" onClose={() => setCalc(null)} testId="calculators-dialog">
          <div className="tablist" role="tablist" aria-label="Calculators">
            {(
              [
                ["paycheck", "Paycheck and tax"],
                ["card", "Card payoff"],
                ["emergency", "Emergency fund"],
              ] as const
            ).map(([id, label]) => (
              <button key={id} type="button" className="btn ghost small" role="tab" aria-selected={calc === id} onClick={() => setCalc(id)}>
                {label}
              </button>
            ))}
          </div>
          <div role="tabpanel" aria-label={calc === "paycheck" ? "Paycheck and tax" : calc === "card" ? "Card payoff" : "Emergency fund"}>
            <Calculators which={calc} game={game} />
          </div>
        </Dialog>
      )}
      {saveOpen && (
        <Dialog title="Portable save code" onClose={() => setSaveOpen(false)}>
          <p>This code is the whole year. Paste it on the setup screen of another browser to resume. It stays on this device until you clear site data.</p>
          <textarea readOnly rows={6} value={exportSave(game)} aria-label="Save code" />
          <div className="actions">
            <button
              type="button"
              className="btn primary"
              onClick={() => {
                void navigator.clipboard?.writeText(exportSave(game));
              }}
            >
              Copy save code
            </button>
          </div>
        </Dialog>
      )}
      {restartOpen && (
        <Dialog title="Restart this year?" onClose={() => setRestartOpen(false)}>
          <p>Restarting clears the saved year on this browser. Copy a save code first if you want to keep it.</p>
          <div className="actions">
            <button type="button" className="btn ghost" onClick={() => setRestartOpen(false)}>Keep playing</button>
            <button type="button" className="btn danger" onClick={onRestart}>Clear and start over</button>
          </div>
        </Dialog>
      )}
      </div>
    </div>
  );
}
