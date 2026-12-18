/** @vitest-environment jsdom */
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { GATE_PASSWORD } from "../../scripts/gate-secret";
import App from "../App";
import { createGame } from "../sim/game";
import { exportSave } from "../sim/save";
import { PlayScreen } from "./PlayScreen";

async function openTeacherDesk() {
  fireEvent.click(screen.getByRole("button", { name: "For teachers" }));
  fireEvent.change(screen.getByLabelText("Teacher access code"), { target: { value: GATE_PASSWORD.toLowerCase() } });
  fireEvent.click(screen.getByRole("button", { name: "Open class link" }));
  expect(await screen.findByTestId("share-panel")).toBeInTheDocument();
}

describe("teacher view", () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    window.history.pushState({}, "", "/");
  });

  it("opens from the module overview and does not rank a pasted save by wealth", async () => {
    render(<App />);
    await openTeacherDesk();
    expect(screen.getByTestId("teacher-view")).toHaveTextContent(/local classroom demo/i);
    expect(screen.getByText(/not ranked by wealth/i)).toBeInTheDocument();
    const classLink = screen.getByTestId("class-link");
    const code = new URL(classLink.getAttribute("href") ?? "").searchParams.get("class");
    expect(code).toMatch(/^[A-Z2-9]{6}$/);
    expect(code).not.toBe(GATE_PASSWORD);
    const created = createGame({
      profile: { firstName: "Avery", lastName: "Chen", classBlock: "Block 3", seed: "teacher-ui", mode: "guided" },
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
        futureGoalName: "Training",
        emergencyTargetCents: 100_000,
        futureTargetCents: 50_000,
        openingEmergencyCents: 20_000,
        openingFutureCents: 0,
      },
      now: "2026-01-02T15:00:00.000Z",
    });
    if (!created.ok) throw new Error(created.message);
    fireEvent.change(screen.getByLabelText("Student save codes"), { target: { value: exportSave(created.state) } });
    fireEvent.click(screen.getByRole("button", { name: "Inspect save codes" }));
    expect(screen.getByRole("button", { name: /Avery Chen/ })).toBeInTheDocument();
    expect(screen.getByTestId("teacher-view").textContent?.toLowerCase()).not.toContain("net worth");
    fireEvent.click(screen.getByRole("button", { name: "More class tools" }));
    expect(screen.getByTestId("teacher-crosswalk")).toHaveTextContent(/N\/A/);
    expect(screen.getByTestId("teacher-crosswalk")).toHaveTextContent(/Market investing performance/);
    expect(screen.getByText("BLOCK3-FALL26")).toBeInTheDocument();
    expect(screen.getByText("Answer key and worked examples")).toBeInTheDocument();
  });

  it("remembers the teacher, shows a timer, and offers a classroom QR code", async () => {
    render(<App />);
    await openTeacherDesk();
    fireEvent.click(screen.getByRole("button", { name: "15 min" }));
    expect(screen.getByTestId("timer-readout")).toHaveTextContent("15:00");
    expect(screen.getByTestId("class-link").getAttribute("href")).toMatch(/[?&]class=/);
    expect(screen.getByRole("button", { name: "Download QR code PNG" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Download QR code SVG" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "More class tools" }));
    fireEvent.change(screen.getByLabelText("Teacher name"), { target: { value: "Jordan Hale" } });
    fireEvent.change(screen.getByLabelText("School name (optional)"), { target: { value: "Riverbend High" } });
    fireEvent.change(screen.getByLabelText("Default class block or period"), { target: { value: "Block 3" } });
    fireEvent.click(screen.getByRole("button", { name: "Remember me on this browser" }));
    expect(screen.getByTestId("teacher-hello")).toHaveTextContent("Welcome back, Jordan Hale");
    expect(screen.getByText(/saved in this browser only/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Sign out" }));
    expect(screen.queryByText("Welcome back, Jordan Hale")).not.toBeInTheDocument();
    expect(screen.getByTestId("teacher-signin")).toBeInTheDocument();
  });
});

describe("calculator drawer", () => {
  it("opens from the play header during month 1", () => {
    const created = createGame({
      profile: { firstName: "Avery", lastName: "Chen", classBlock: "Block 3", seed: "calc-ui", mode: "guided" },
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
        futureGoalName: "Training",
        emergencyTargetCents: 100_000,
        futureTargetCents: 50_000,
        openingEmergencyCents: 20_000,
        openingFutureCents: 0,
      },
      now: "2026-01-02T15:00:00.000Z",
    });
    if (!created.ok) throw new Error(created.message);
    render(<PlayScreen game={created.state} onChange={() => undefined} onRestart={() => undefined} onTeacher={() => undefined} />);
    expect(screen.queryByText(/Answer key/i)).not.toBeInTheDocument();
    fireEvent.click(screen.getAllByRole("button", { name: "Calculators" })[0]);
    expect(screen.getByTestId("calculators-dialog")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: "Card payoff" }));
    expect(screen.getByText(/Classroom minimum/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: "Emergency fund" }));
    expect(screen.getByText(/Still to save/)).toBeInTheDocument();
  });
});
