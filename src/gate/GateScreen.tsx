import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { BrandLockup } from "../ui/BrandLockup";
import { acceptsPassword, normalizeGatePassword } from "./crypto";
import { GATE_SESSION_KEY } from "./session";
import { verifier } from "./verifier";

export function GateScreen({ children }: { children: ReactNode }) {
  const saved = sessionStorage.getItem(GATE_SESSION_KEY);
  const [status, setStatus] = useState<"checking" | "locked" | "open">(saved ? "checking" : "locked");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (status !== "checking" || !saved) return;
    let cancel = false;
    void acceptsPassword(saved, verifier).then((ok) => {
      if (cancel) return;
      if (ok) setStatus("open");
      else {
        sessionStorage.removeItem(GATE_SESSION_KEY);
        setStatus("locked");
      }
    });
    return () => {
      cancel = true;
    };
  }, [saved, status]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const password = String(new FormData(event.currentTarget).get("password") ?? "");
    setBusy(true);
    const ok = await acceptsPassword(password, verifier);
    setBusy(false);
    if (!ok) {
      setError("That password did not open this classroom.");
      return;
    }
    sessionStorage.setItem(GATE_SESSION_KEY, normalizeGatePassword(password));
    setError("");
    setStatus("open");
  }

  if (status === "open") return children;

  return (
    <main className="gate-wrap">
      <section className="panel gate-card" aria-busy={status === "checking" || busy}>
        <BrandLockup tone="on-light" product="VividLife" />
        <h1>VividLife</h1>
        {status === "checking" ? (
          <p role="status">Opening the classroom…</p>
        ) : (
          <>
            <p>Enter the classroom password. A class link opens the student lesson after this.</p>
            <form onSubmit={(event) => void onSubmit(event)}>
              <label className="field" htmlFor="gate-password">
                <span>Classroom password</span>
                <input
                  id="gate-password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  autoCapitalize="off"
                  spellCheck={false}
                  required
                />
              </label>
              <button className="btn primary" type="submit" disabled={busy}>Open classroom</button>
              <p className="gate-error" role="alert">{error}</p>
            </form>
          </>
        )}
        <p className="muted">A correct password stays in this browser tab until you close it. This local preview keeps the lesson files in the project source. The production build encrypts those files. A shared classroom password is not a personal account.</p>
      </section>
    </main>
  );
}
