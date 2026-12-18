import type { GameState, StudyClock, StudyMeasure } from "../sim/types";

/** A pause longer than this, or a hidden tab, is left out of active time. */
export const ACTIVE_IDLE_MS = 120_000;

export const ACTIVE_TIME_RULE =
  "Active time counts seconds while this tab is visible and the page was used within the last 2 minutes. Hidden tabs and longer pauses are left out.";

export function shouldCountActive(input: { visible: boolean; idleMs: number; idleAfterMs?: number }): boolean {
  return input.visible && input.idleMs <= (input.idleAfterMs ?? ACTIVE_IDLE_MS);
}

export function emptyStudy(startedAt: string): StudyClock {
  return {
    startedAt,
    endedAt: null,
    activeMs: 0,
    idleAfterMs: ACTIVE_IDLE_MS,
    areas: {},
    measured: "active",
  };
}

export function recordActive(state: GameState, deltaMs: number, area: string): GameState {
  if (!state.study || state.study.endedAt) return state;
  const delta = Math.max(0, Math.min(Math.floor(deltaMs), 60_000));
  if (delta === 0) return state;
  const areas = { ...state.study.areas, [area]: (state.study.areas[area] ?? 0) + delta };
  return {
    ...state,
    elapsedMs: area === "capstone" && state.phase !== "complete" ? state.elapsedMs + delta : state.elapsedMs,
    study: {
      ...state.study,
      activeMs: state.study.activeMs + delta,
      areas,
      measured: "active",
    },
  };
}

export function categoryActiveMs(study: StudyClock | undefined): number {
  if (!study) return 0;
  return Object.entries(study.areas).reduce((sum, [id, ms]) => sum + (id === "capstone" ? 0 : ms), 0);
}

export function capstoneActiveMs(study: StudyClock | undefined): number {
  return study?.areas.capstone ?? 0;
}

export function formatClock(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  const parts: string[] = [];
  if (hours > 0) parts.push(unit(hours, "hour"));
  if (minutes > 0) parts.push(unit(minutes, "minute"));
  if (seconds > 0 || parts.length === 0) parts.push(unit(seconds, "second"));
  return parts.join(" ");
}

export function durationLabel(ms: number, measured: StudyMeasure | undefined): string {
  const clock = formatClock(ms);
  return measured === "sample" ? `${clock} (demo sample)` : clock;
}

export function measureLabel(measured: StudyMeasure | undefined): string {
  if (measured === "sample") return "Demo sample times";
  if (measured === "legacy-elapsed") return "Earlier on-screen timer";
  return "Active time";
}

/** One local date and time. The raw ISO string is not included. */
export function formatStamp(iso: string | null): string {
  if (!iso) return "In progress";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "In progress";
  const day = new Intl.DateTimeFormat("en-US", { year: "numeric", month: "long", day: "numeric" }).format(date);
  const time = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" }).format(date);
  return `${day} at ${time}`;
}

function unit(count: number, name: string): string {
  return `${count} ${name}${count === 1 ? "" : "s"}`;
}

export function measureNote(measured: StudyMeasure | undefined): string {
  if (measured === "sample") {
    return `${ACTIVE_TIME_RULE} The fictional demo class stores sample times in these same fields. Those sample times were not measured from a live tab.`;
  }
  if (measured === "legacy-elapsed") {
    return "This save started before active time. The number shown is the earlier on-screen timer, which included idle time. Time added from here on uses the active-time rule: seconds while this tab is visible and the page was used within the last 2 minutes.";
  }
  return ACTIVE_TIME_RULE;
}
