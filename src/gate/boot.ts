import { decryptBytes, normalizeGatePassword, type SealedBox } from "./crypto";
import { GATE_SESSION_KEY } from "./session";

type Payload = { js: string; css: string; deck: string };

const DECK_TYPE = "application/vnd.openxmlformats-officedocument.presentationml.presentation";

declare global {
  interface Window {
    __vividlifeDeckUrl?: string;
  }
}

function setStatus(message: string) {
  const status = document.querySelector("#gate-status");
  if (status) status.textContent = message;
}

function setError(message: string) {
  const error = document.querySelector("#gate-error");
  if (error) error.textContent = message;
}

function showForm(visible: boolean) {
  const form = document.querySelector<HTMLElement>("#gate-form");
  if (form) form.hidden = !visible;
}

async function openPayload(password: string): Promise<boolean> {
  setError("");
  setStatus("Opening the classroom…");
  showForm(false);
  let box: SealedBox;
  try {
    const embedded = document.getElementById("vividlife-box")?.textContent?.trim();
    if (embedded) box = JSON.parse(embedded) as SealedBox;
    else {
      const response = await fetch(new URL("gate-payload.json", document.baseURI), { cache: "no-store" });
      if (!response.ok) throw new Error("missing");
      box = (await response.json()) as SealedBox;
    }
  } catch {
    setStatus("");
    showForm(true);
    setError("The encrypted lesson file is missing from this copy.");
    return false;
  }
  let payload: Payload;
  try {
    const plain = await decryptBytes(password, box);
    payload = JSON.parse(new TextDecoder().decode(plain)) as Payload;
    if (typeof payload.js !== "string" || typeof payload.css !== "string") throw new Error("payload");
  } catch {
    setStatus("");
    showForm(true);
    setError("That password did not open this classroom.");
    return false;
  }
  sessionStorage.setItem(GATE_SESSION_KEY, normalizeGatePassword(password));
  if (payload.deck) {
    const binary = atob(payload.deck);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
    window.__vividlifeDeckUrl = URL.createObjectURL(new Blob([bytes], { type: DECK_TYPE }));
  }
  const style = document.createElement("style");
  style.textContent = payload.css;
  document.head.appendChild(style);
  const script = document.createElement("script");
  script.type = "module";
  script.src = URL.createObjectURL(new Blob([payload.js], { type: "text/javascript" }));
  document.body.appendChild(script);
  const gate = document.querySelector<HTMLElement>("#gate");
  if (gate) gate.hidden = true;
  return true;
}

async function boot() {
  const saved = sessionStorage.getItem(GATE_SESSION_KEY);
  if (saved) {
    const opened = await openPayload(saved);
    if (opened) return;
    sessionStorage.removeItem(GATE_SESSION_KEY);
  }
  showForm(true);
  const form = document.querySelector<HTMLFormElement>("#gate-form");
  form?.addEventListener("submit", (event) => {
    event.preventDefault();
    const input = document.querySelector<HTMLInputElement>("#gate-password");
    void openPayload(input?.value ?? "");
  });
}

void boot();
