import { ensureLearning } from "../learn/progress";
import type { GameState } from "./types";

const PREFIX = "VL1.";

export function exportSave(state: GameState): string {
  const bytes = new TextEncoder().encode(JSON.stringify(state));
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  const encoded = btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/g, "");
  return `${PREFIX}${encoded}`;
}

export function importSave(code: string): GameState {
  const trimmed = code.trim().replace(/\s+/g, "");
  if (!trimmed.startsWith(PREFIX)) {
    throw new Error("Save codes from this version start with VL1.");
  }
  const body = trimmed.slice(PREFIX.length).replaceAll("-", "+").replaceAll("_", "/");
  const padded = body + "=".repeat((4 - (body.length % 4)) % 4);
  const binary = atob(padded);
  if (binary.length > 750_000) throw new Error("That save code is too large.");
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  const parsed = JSON.parse(new TextDecoder().decode(bytes)) as Partial<GameState>;
  if (parsed.version !== 1 || !parsed.profile || !Array.isArray(parsed.ledger) || typeof parsed.month !== "number") {
    throw new Error("That save code is missing required simulation data.");
  }
  return ensureLearning(parsed as GameState);
}

export const LOCAL_SAVE_KEY = "vividlife.vl1";
