/** Build the link a classroom QR code should open. The seed is optional. */
export function classroomUrl(href: string, seed: string): string {
  const trimmed = href.trim();
  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return trimmed;
  }
  const clean = seed.trim();
  if (clean) url.searchParams.set("seed", clean);
  else url.searchParams.delete("seed");
  url.hash = "";
  return url.toString();
}

const CLASS_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export const CLASS_CODE_KEY = "vividlife.classCode";
export const TEACHER_DESK_KEY = "vividlife.teacherDesk";

/** Letters and digits only, so the code can live in a static-hosting query string. */
export function normalizeClassCode(value: string): string {
  return value.normalize("NFKC").trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12);
}

export function readClassCode(search: string): string {
  const raw = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search).get("class") ?? "";
  const code = normalizeClassCode(raw);
  return code.length >= 4 ? code : "";
}

export type LocationEntry = { kind: "class"; code: string } | { kind: "teacher" } | { kind: "home" };

/** A class query is the student entry. It wins over a teacher flag so a printed QR never opens the teacher screen. */
export function readLocationEntry(search: string): LocationEntry {
  const code = readClassCode(search);
  if (code) return { kind: "class", code };
  const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  if (params.has("teacher")) return { kind: "teacher" };
  return { kind: "home" };
}

/** Absolute class link with no teacher flag and no leftover seed. */
export function classPageUrl(href: string, classCode: string): string {
  const code = normalizeClassCode(classCode);
  let url: URL;
  try {
    url = new URL(href.trim());
  } catch {
    return href;
  }
  url.searchParams.delete("seed");
  url.searchParams.delete("teacher");
  if (code.length >= 4) url.searchParams.set("class", code);
  else url.searchParams.delete("class");
  url.hash = "";
  return url.toString();
}

export function createClassCode(): string {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  let code = "";
  for (const byte of bytes) code += CLASS_ALPHABET[byte % CLASS_ALPHABET.length];
  return code;
}

function storedClassCode(): string {
  try {
    return normalizeClassCode(localStorage.getItem(CLASS_CODE_KEY) ?? "");
  } catch {
    return "";
  }
}

export function ensureClassCode(): string {
  const existing = storedClassCode();
  if (existing.length >= 4) return existing;
  const created = createClassCode();
  localStorage.setItem(CLASS_CODE_KEY, created);
  return created;
}

export function replaceClassCode(): string {
  const created = createClassCode();
  localStorage.setItem(CLASS_CODE_KEY, created);
  return created;
}

export function pageBaseHref(): string {
  if (typeof window === "undefined") return "http://127.0.0.1:4173/";
  const url = new URL(window.location.href);
  url.search = "";
  url.hash = "";
  return url.toString();
}
