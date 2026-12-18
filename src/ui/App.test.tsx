/** @vitest-environment jsdom */
import { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import App from "../App";
import { createGame } from "../sim/game";
import type { GameState } from "../sim/types";
import { PlayScreen } from "./PlayScreen";

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  window.history.pushState({}, "", "/");
});

describe("setup screen", () => {
  it("labels the job offers as examples", () => {
    render(<App />);
    expect(screen.getByRole("heading", { level: 1, name: "VividLife" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "The modules" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Getting started" })).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Preview this module" }).every((button) => !button.hasAttribute("disabled"))).toBe(true);
    expect(screen.getByRole("button", { name: "Checkout is not available" })).toBeDisabled();
    expect(screen.getByText("Example / Placeholder Offers.")).toBeInTheDocument();
  });
});

describe("class link", () => {
  it("opens the student lesson for that class and skips the teacher screen", () => {
    window.history.pushState({}, "", "/?class=PERIOD2");
    render(<App />);
    expect(screen.getByTestId("class-entry")).toHaveTextContent("PERIOD2");
    expect(screen.getByRole("heading", { level: 1, name: "Class PERIOD2" })).toBeInTheDocument();
    expect(screen.queryByTestId("teacher-view")).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "The modules" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "For teachers" })).not.toBeInTheDocument();
  });
});

describe("banking dashboard", () => {
  it("shows accounts, the educational score label, and no wealth leaderboard", () => {
    const created = createGame({
      profile: { firstName: "Avery", lastName: "Chen", classBlock: "Block 3", seed: "ui-seed", mode: "guided" },
      choices: {
        jobId: "parks-crew",
        housingId: "maple-share",
        transportId: "city-transit",
        healthEnrolled: true,
        retirementBps: 0,
        overdraft: true,
        card: true,
        renters: "basic",
        auto: "none",
        futureGoalName: "Move-out fund",
        emergencyTargetCents: 100_000,
        futureTargetCents: 50_000,
        openingEmergencyCents: 20_000,
        openingFutureCents: 0,
      },
      now: "2026-01-02T15:00:00.000Z",
    });
    if (!created.ok) throw new Error(created.message);
    render(<PlayScreen game={created.state} onChange={() => undefined} onRestart={() => undefined} />);
    expect(screen.getByRole("heading", { level: 1, name: "January" })).toBeInTheDocument();
    expect(screen.getAllByText(/Educational estimate — not a FICO/).length).toBeGreaterThan(0);
    expect(screen.queryByText(/leaderboard/i)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Continue to bills" })).toBeInTheDocument();
  });

  it("walks a month from paycheck to the next statement", () => {
    const created = createGame({
      profile: { firstName: "Avery", lastName: "Chen", classBlock: "Block 3", seed: "ui-flow", mode: "guided" },
      choices: {
        jobId: "parks-crew",
        housingId: "maple-share",
        transportId: "city-transit",
        healthEnrolled: true,
        retirementBps: 0,
        overdraft: true,
        card: true,
        renters: "basic",
        auto: "none",
        futureGoalName: "Move-out fund",
        emergencyTargetCents: 100_000,
        futureTargetCents: 50_000,
        openingEmergencyCents: 20_000,
        openingFutureCents: 0,
      },
      now: "2026-01-02T15:00:00.000Z",
    });
    if (!created.ok) throw new Error(created.message);
    render(<Harness initial={created.state} />);
    fireEvent.click(screen.getByRole("button", { name: "Continue to bills" }));
    while (screen.queryAllByRole("button", { name: "Pay from checking" }).length > 0) {
      fireEvent.click(screen.getAllByRole("button", { name: "Pay from checking" })[0]);
    }
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    fireEvent.click(screen.getByRole("button", { name: "Post this plan" }));
    const option = screen.getAllByRole("button").find((button) => button.getAttribute("data-option-id"));
    if (!option) throw new Error("event option missing");
    fireEvent.click(option);
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "76.50" } });
    fireEvent.click(screen.getByRole("button", { name: "Check answer" }));
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(screen.getByTestId("statement-card")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Close January" }));
    expect(screen.getByRole("heading", { level: 1, name: "February" })).toBeInTheDocument();
  });
});

function Harness({ initial }: { initial: GameState }) {
  const [game, setGame] = useState(initial);
  return <PlayScreen game={game} onChange={setGame} onRestart={() => undefined} />;
}
