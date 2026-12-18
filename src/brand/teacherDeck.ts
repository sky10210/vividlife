const DECK_PATH = "/teacher-resources/VL-LIFE-001-teacher-companion.pptx";

declare global {
  interface Window {
    __vividlifeDeckUrl?: string;
  }
}

export function teacherDeckHref(): string {
  if (typeof window !== "undefined" && window.__vividlifeDeckUrl) return window.__vividlifeDeckUrl;
  return DECK_PATH;
}
