import { CHECKPOINTS } from "./checkpoints";
import { LIFE_EVENTS } from "./events";
import { CATEGORY_CHECKS } from "../learn/units";
import { COVERAGE_GAPS, CURRICULUM_UNITS, STANDARD_DOMAINS, STANDARDS_SOURCE, type StandardId } from "./standards";

interface ScoredItem {
  id: string;
  title: string;
  month?: number;
  unit: string;
  standards: readonly string[];
}

function scoredItems(): ScoredItem[] {
  return [
    ...CHECKPOINTS.map((item) => ({
      id: item.id,
      title: item.title,
      month: item.month,
      unit: item.unit,
      standards: item.standards,
    })),
    ...CATEGORY_CHECKS.filter((item) => item.curriculumUnit).map((item) => ({
      id: item.id,
      title: item.title,
      unit: item.curriculumUnit as string,
      standards: item.standards,
    })),
  ];
}

export interface CrosswalkItem {
  id: string;
  title: string;
  month?: number;
}

export interface CrosswalkGroup {
  id: string;
  label: string;
  eventCount: number;
  events: CrosswalkItem[];
  checkpoints: CrosswalkItem[];
  note: string | null;
}

export interface StandardsCrosswalk {
  source: string;
  gaps: typeof COVERAGE_GAPS;
  domains: CrosswalkGroup[];
  units: CrosswalkGroup[];
}

export function standardsCrosswalk(): StandardsCrosswalk {
  return {
    source: STANDARDS_SOURCE,
    gaps: COVERAGE_GAPS,
    domains: STANDARD_DOMAINS.map((domain) => {
      const events = LIFE_EVENTS.filter((event) => event.standards.includes(domain.id));
      const checkpoints = scoredItems().filter((item) => item.standards.includes(domain.id));
      const gap = COVERAGE_GAPS.find((item) => item.domain === domain.id);
      return {
        id: domain.id,
        label: domain.label,
        eventCount: events.length,
        events: events.map((event) => ({ id: event.id, title: event.title })),
        checkpoints: checkpoints.map((item) => ({ id: item.id, title: item.title, month: item.month })),
        note: gap ? `${gap.status}: ${gap.note}` : checkpoints.length === 0 ? "Events are tagged. No scored checkpoint uses this domain yet." : null,
      };
    }),
    units: CURRICULUM_UNITS.map((unit) => {
      const events = LIFE_EVENTS.filter((event) => event.unit === unit.id);
      const checkpoints = scoredItems().filter((item) => item.unit === unit.id);
      let note: string | null = null;
      if (events.length === 0) note = "No event is tagged to this unit yet.";
      else if (checkpoints.length === 0) note = "Covered by life events. No scored checkpoint sits in this unit.";
      return {
        id: unit.id,
        label: unit.label,
        eventCount: events.length,
        events: events.map((event) => ({ id: event.id, title: event.title })),
        checkpoints: checkpoints.map((item) => ({ id: item.id, title: item.title, month: item.month })),
        note,
      };
    }),
  };
}

export function domainIds(): StandardId[] {
  return STANDARD_DOMAINS.map((domain) => domain.id);
}
