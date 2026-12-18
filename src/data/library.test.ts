import { describe, expect, it } from "vitest";
import { quietMonths } from "../sim/game";
import { buildReport } from "../sim/report";
import { ledgerIntegrity } from "../sim/selectors";
import { playSample } from "../teacher/playSample";
import type { Choices, Profile } from "../sim/types";
import { CHECKPOINTS } from "./checkpoints";
import { standardsCrosswalk } from "./crosswalk";
import { LIFE_EVENTS, type Effect } from "./events";
import { CURRICULUM_UNITS, STANDARD_DOMAINS, alignmentIds } from "./standards";

function profile(seed: string): Profile {
  return { firstName: "Demo", lastName: "Student", classBlock: "Block 2", seed, mode: "standard" };
}

function choices(overrides: Partial<Choices> = {}): Choices {
  return {
    jobId: "parks-crew",
    housingId: "maple-share",
    transportId: "city-transit",
    healthEnrolled: true,
    retirementBps: 0,
    overdraft: true,
    card: true,
    renters: "basic",
    auto: "none",
    futureGoalName: "Training",
    emergencyTargetCents: 100_000,
    futureTargetCents: 50_000,
    openingEmergencyCents: 20_000,
    openingFutureCents: 0,
    ...overrides,
  };
}

describe("life-event library", () => {
  it("ships 55 or more original events with tradeoffs, cents, and standards", () => {
    expect(LIFE_EVENTS.length).toBeGreaterThanOrEqual(55);
    const ids = LIFE_EVENTS.map((event) => event.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(alignmentIds("event"))).toEqual(new Set(ids));
    expect(new Set(LIFE_EVENTS.map((event) => event.title)).size).toBe(LIFE_EVENTS.length);
    for (const event of LIFE_EVENTS) {
      expect(event.why.trim().length).toBeGreaterThan(12);
      expect(event.lesson.trim().length).toBeGreaterThan(12);
      expect(event.standards.length).toBeGreaterThan(0);
      expect(event.options.length).toBeGreaterThanOrEqual(2);
      expect(new Set(event.options.map((option) => option.tag)).size).toBeGreaterThanOrEqual(2);
      expect(new Set(event.options.map((option) => option.id)).size).toBe(event.options.length);
      expect(event.options.some((option) => !option.requiresCard)).toBe(true);
      for (const option of event.options) {
        expect(option.label.trim()).not.toBe("");
        expect(option.detail.trim()).not.toBe("");
        expect(option.result.trim()).not.toBe("");
        for (const effect of option.effects) assertEffect(effect);
      }
    }
  });

  it("covers every curriculum unit and every national standard domain", () => {
    for (const unit of CURRICULUM_UNITS) {
      expect(LIFE_EVENTS.filter((event) => event.unit === unit.id).length).toBeGreaterThanOrEqual(2);
    }
    for (const domain of STANDARD_DOMAINS) {
      expect(LIFE_EVENTS.some((event) => event.standards.includes(domain.id))).toBe(true);
    }
    const carEvents = LIFE_EVENTS.filter((event) => event.requires?.car);
    expect(carEvents.length).toBeGreaterThanOrEqual(3);
  });

  it("tags every checkpoint and does not stack two checkpoints on the same gate", () => {
    expect(new Set(alignmentIds("checkpoint"))).toEqual(new Set(CHECKPOINTS.map((item) => item.id)));
    for (const checkpoint of CHECKPOINTS) {
      expect(checkpoint.standards.length).toBeGreaterThan(0);
      expect(checkpoint.lesson.trim().length).toBeGreaterThan(0);
      expect(checkpoint.exampleSteps.length).toBeGreaterThan(0);
      expect(checkpoint.exampleTitle.trim().length).toBeGreaterThan(0);
    }
    const gates = CHECKPOINTS.map((item) => `${item.month}:${item.when}`);
    expect(new Set(gates).size).toBe(gates.length);
  });

  it("marks market investing performance as not applicable", () => {
    const investing = standardsCrosswalk().domains.find((domain) => domain.id === "investing");
    expect(investing?.note).toMatch(/N\/A/);
    expect(investing?.note?.toLowerCase()).toContain("market");
    expect(investing?.eventCount).toBeGreaterThan(0);
    expect(investing?.checkpoints.length).toBeGreaterThan(0);
  });

  it("plays twelve months across seeds without duplicate events or a broken ledger", () => {
    const seen = new Set<string>();
    for (const seed of ["alpha", "bravo", "BLOCK3-FALL26", "ember"]) {
      const first = playSample(profile(seed), choices(), "careful");
      const second = playSample(profile(seed), choices(), "careful");
      expect(second.eventsSeen).toEqual(first.eventsSeen);
      expect(second.ledger).toEqual(first.ledger);
      expect(new Set(first.eventsSeen).size).toBe(first.eventsSeen.length);
      expect(first.eventsSeen.length).toBeGreaterThan(5);
      expect(ledgerIntegrity(first)).toEqual([]);
      expect(first.phase).toBe("complete");
      const quiet = new Set(quietMonths(seed));
      const titles = new Set(LIFE_EVENTS.map((event) => event.title));
      const eventDecisions = first.decisions.filter((decision) => titles.has(decision.title));
      expect(eventDecisions).toHaveLength(first.eventsSeen.length);
      for (const decision of eventDecisions) {
        if (decision.month !== 1) expect(quiet.has(decision.month)).toBe(false);
      }
      seen.add(first.eventsSeen.join("|"));
      const report = buildReport(first);
      for (const insight of [...report.recommendations, report.investmentNote]) {
        expect(insight.text.trim().length).toBeGreaterThan(0);
        expect(insight.standards.length).toBeGreaterThan(0);
      }
    }
    expect(seen.size).toBeGreaterThan(1);
  }, 60_000);

  it("keeps car-only and card-only events inside the lives that can use them", () => {
    const noCar = playSample(profile("no-car-lib"), choices({ transportId: "bike-walk" }), "careful");
    for (const id of noCar.eventsSeen) expect(LIFE_EVENTS.find((event) => event.id === id)?.requires?.car).not.toBe(true);
    const noCard = playSample(profile("no-card-lib"), choices({ card: false }), "careful");
    for (const id of noCard.eventsSeen) expect(LIFE_EVENTS.find((event) => event.id === id)?.requires?.card).not.toBe(true);
    const car = playSample(
      profile("car-lib"),
      choices({ housingId: "family-home", transportId: "used-car", auto: "full" }),
      "careful",
    );
    expect(car.phase).toBe("complete");
    expect(ledgerIntegrity(car)).toEqual([]);
    expect(car.eventsSeen.some((id) => LIFE_EVENTS.find((event) => event.id === id)?.requires?.car)).toBe(true);
  }, 60_000);
});

function assertEffect(effect: Effect) {
  switch (effect.type) {
    case "spend":
    case "queueBill":
      expect(Number.isInteger(effect.cents)).toBe(true);
      expect(effect.description.trim()).not.toBe("");
      expect(effect.category.trim()).not.toBe("");
      return;
    case "income":
    case "queueIncome":
      expect(Number.isInteger(effect.cents)).toBe(true);
      expect(effect.description.trim()).not.toBe("");
      return;
    case "streamPrice":
      expect(Number.isInteger(effect.cents)).toBe(true);
      return;
    case "wage":
      expect(Number.isInteger(effect.hourlyDeltaCents)).toBe(true);
      return;
    case "rent":
    case "limit":
    case "carValue":
      expect(Number.isInteger(effect.deltaCents)).toBe(true);
      return;
    case "inflation":
      expect(Number.isInteger(effect.addBps)).toBe(true);
      return;
    case "hours":
      expect(Number.isInteger(effect.nextMonthBps)).toBe(true);
      return;
    case "claim":
      expect(Number.isInteger(effect.lossCents)).toBe(true);
      expect(effect.description.trim()).not.toBe("");
      return;
    case "setAside":
      expect(Number.isInteger(effect.bps)).toBe(true);
      expect(Number.isInteger(effect.ofCents)).toBe(true);
      expect(effect.description.trim()).not.toBe("");
      return;
    case "overtime":
      expect(Number.isInteger(effect.hours)).toBe(true);
      expect(effect.hours).toBeGreaterThan(0);
      return;
    case "setHousing":
      expect(effect.housingId.trim()).not.toBe("");
      return;
    case "returnDeposit":
      return;
    default: {
      const unreachable: never = effect;
      throw new Error(`unexpected effect ${JSON.stringify(unreachable)}`);
    }
  }
}
