import { useEffect, useRef, type ReactNode } from "react";
import { formatMoney, formatSignedMoney } from "../domain/money";
import { glossaryById } from "../data/glossary";

export function Money({ cents, signed = false }: { cents: number; signed?: boolean }) {
  const text = signed ? formatSignedMoney(cents) : formatMoney(cents);
  const tone = cents < 0 ? "neg" : signed && cents > 0 ? "pos" : "";
  return <span className={`money ${tone}`.trim()}>{text}</span>;
}

export function Balance({ cents, kind }: { cents: number; kind: "cash" | "debt" }) {
  if (kind === "debt") {
    return (
      <span className="money">
        {formatMoney(cents)} <span className="money-word">{cents === 0 ? "nothing owed" : "owed"}</span>
      </span>
    );
  }
  if (cents < 0) {
    return (
      <span className="money neg">
        {formatMoney(cents)} <span className="money-word">overdrawn</span>
      </span>
    );
  }
  return <span className="money">{formatMoney(cents)}</span>;
}

export function Defs({ ids }: { ids: string[] }) {
  return (
    <dl className="defs">
      {ids.map((id) => {
        const term = glossaryById(id);
        return (
          <div key={id}>
            <dt>{term.term}</dt>
            <dd>{term.definition}</dd>
          </div>
        );
      })}
    </dl>
  );
}

export function Bars({ rows }: { rows: { label: string; cents: number }[] }) {
  const max = Math.max(1, ...rows.map((row) => row.cents));
  if (rows.length === 0) return <p className="muted">No spending posted in this view yet.</p>;
  return (
    <div>
      <ul className="bars">
        {rows.map((row) => (
          <li key={row.label}>
            <div className="bar-label">
              <span>{row.label}</span>
              <Money cents={row.cents} />
            </div>
            <div className="track" aria-hidden="true">
              <i style={{ width: `${Math.max(3, Math.round((row.cents / max) * 100))}%` }} />
            </div>
          </li>
        ))}
      </ul>
      <table className="data">
        <caption>Same spending, listed as amounts</caption>
        <thead>
          <tr>
            <th scope="col">Category</th>
            <th scope="col" className="num">
              Amount
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.label}>
              <td>{row.label}</td>
              <td className="num">
                <Money cents={row.cents} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Spark({ points }: { points: { label: string; cents: number }[] }) {
  if (points.length === 0) return <p className="muted">Net worth is recorded at the end of each month.</p>;
  const values = points.map((point) => point.cents);
  const min = Math.min(0, ...values);
  const max = Math.max(1, ...values);
  const width = 360;
  const height = 140;
  const coords = points.map((point, index) => {
    const x = points.length === 1 ? width / 2 : (index / (points.length - 1)) * (width - 8) + 4;
    const y = height - 8 - ((point.cents - min) / (max - min || 1)) * (height - 16);
    return `${x},${y}`;
  });
  return (
    <div>
      <svg className="spark" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Net worth at each month end">
        <polyline fill="none" stroke="#2563EB" strokeWidth="3" points={coords.join(" ")} />
      </svg>
      <table className="data">
        <caption>Net worth at month end</caption>
        <thead>
          <tr>
            <th scope="col">Month</th>
            <th scope="col" className="num">
              Net worth
            </th>
          </tr>
        </thead>
        <tbody>
          {points.map((point) => (
            <tr key={point.label}>
              <td>{point.label}</td>
              <td className="num">
                <Money cents={point.cents} signed />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Dialog({ title, onClose, children, testId }: { title: string; onClose: () => void; children: ReactNode; testId?: string }) {
  const heading = useRef<HTMLHeadingElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    heading.current?.focus();
  }, []);
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
        return;
      }
      if (event.key !== "Tab" || !panel.current) return;
      const items = [...panel.current.querySelectorAll<HTMLElement>("button, [href], input, select, textarea")].filter((element) => !element.hasAttribute("disabled"));
      const first = items[0];
      const last = items[items.length - 1];
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="backdrop" onMouseDown={onClose}>
      <div
        className="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="dialog-title"
        data-testid={testId}
        ref={panel}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="dialog-head">
          <h2 id="dialog-title" tabIndex={-1} ref={heading}>
            {title}
          </h2>
          <button type="button" className="btn ghost small" onClick={onClose} aria-label="Close dialog">
            Close
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
