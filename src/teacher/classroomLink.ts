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

export function pageBaseHref(): string {
  if (typeof window === "undefined") return "http://127.0.0.1:4173/";
  const url = new URL(window.location.href);
  url.search = "";
  url.hash = "";
  return url.toString();
}
