import { useEffect, useRef, useState } from "react";

const PRESETS = [5, 10, 15, 20, 45] as const;

function formatRemaining(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export function ClassroomTimer() {
  const [minutes, setMinutes] = useState(10);
  const [remaining, setRemaining] = useState(10 * 60);
  const [running, setRunning] = useState(false);
  const [custom, setCustom] = useState("12");
  const endsAt = useRef<number | null>(null);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      const left = Math.max(0, Math.ceil(((endsAt.current ?? Date.now()) - Date.now()) / 1000));
      setRemaining(left);
      if (left <= 0) {
        endsAt.current = null;
        setRunning(false);
      }
    }, 200);
    return () => window.clearInterval(id);
  }, [running]);

  function arm(nextMinutes: number, start: boolean) {
    const bounded = Math.min(180, Math.max(1, Math.round(nextMinutes)));
    setMinutes(bounded);
    setRemaining(bounded * 60);
    if (start) {
      endsAt.current = Date.now() + bounded * 60 * 1000;
      setRunning(true);
    } else {
      endsAt.current = null;
      setRunning(false);
    }
  }

  function startOrPause() {
    if (running) {
      setRunning(false);
      endsAt.current = null;
      return;
    }
    if (remaining <= 0) {
      arm(minutes, true);
      return;
    }
    endsAt.current = Date.now() + remaining * 1000;
    setRunning(true);
  }

  return (
    <section className="timer" aria-label="Adjustable classroom timer" data-testid="classroom-timer">
      <div className="timer-top">
        <p className="kicker">Adjustable classroom timer</p>
        <p className="timer-readout" data-testid="timer-readout" role="timer" aria-live="polite">
          {formatRemaining(remaining)}
        </p>
        {remaining === 0 && <p className="timer-done">Time is up.</p>}
      </div>
      <div className="timer-presets" role="group" aria-label="Timer presets">
        {PRESETS.map((preset) => (
          <button key={preset} type="button" className="btn ghost small" aria-pressed={minutes === preset && !running} onClick={() => arm(preset, false)}>
            {preset} min
          </button>
        ))}
      </div>
      <div className="timer-custom">
        <label className="field">
          <span>Custom minutes</span>
          <input
            inputMode="numeric"
            value={custom}
            onChange={(event) => setCustom(event.target.value)}
            aria-label="Custom minutes"
          />
        </label>
        <button
          type="button"
          className="btn ghost small"
          onClick={() => {
            const parsed = Number(custom);
            if (!Number.isFinite(parsed)) return;
            arm(parsed, false);
          }}
        >
          Set custom
        </button>
        <button type="button" className="btn primary small" onClick={startOrPause}>
          {running ? "Pause" : "Start"}
        </button>
        <button type="button" className="btn ghost small" onClick={() => arm(minutes, false)}>
          Reset
        </button>
      </div>
    </section>
  );
}
