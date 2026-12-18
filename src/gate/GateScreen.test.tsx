/** @vitest-environment jsdom */
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { GATE_PASSWORD } from "../../scripts/gate-secret";
import { GATE_SESSION_KEY } from "./session";
import { GateScreen } from "./GateScreen";

beforeEach(() => {
  sessionStorage.clear();
});

async function openWith(entry: string) {
  const view = render(
    <GateScreen>
      <p>Lesson body</p>
    </GateScreen>,
  );
  fireEvent.change(screen.getByLabelText("Classroom password"), { target: { value: entry } });
  fireEvent.click(screen.getByRole("button", { name: "Open classroom" }));
  expect(await screen.findByText("Lesson body")).toBeInTheDocument();
  expect(sessionStorage.getItem(GATE_SESSION_KEY)).toBe(GATE_PASSWORD.toLowerCase());
  expect(document.body.textContent ?? "").not.toContain(GATE_PASSWORD);
  view.unmount();
  sessionStorage.clear();
}

describe("password gate", () => {
  it("hides the classroom until a matching password, then keeps the tab unlocked", async () => {
    const view = render(
      <GateScreen>
        <p>Lesson body</p>
      </GateScreen>,
    );
    expect(screen.queryByText("Lesson body")).not.toBeInTheDocument();
    expect(document.body.textContent ?? "").not.toContain(GATE_PASSWORD);
    expect(screen.getByText("vividlessons")).toBeInTheDocument();
    expect(screen.getByText(/production build encrypts those files/)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Classroom password"), { target: { value: "nope" } });
    fireEvent.click(screen.getByRole("button", { name: "Open classroom" }));
    expect(await screen.findByText("That password did not open this classroom.")).toBeInTheDocument();
    expect(screen.queryByText("Lesson body")).not.toBeInTheDocument();
    view.unmount();

    const mixed = GATE_PASSWORD[0] + GATE_PASSWORD.slice(1).toLowerCase();
    await openWith(`  ${GATE_PASSWORD.toLowerCase()}  `);
    await openWith(mixed);
    await openWith(GATE_PASSWORD);

    sessionStorage.setItem(GATE_SESSION_KEY, GATE_PASSWORD.toLowerCase());
    render(
      <GateScreen>
        <p>Lesson body</p>
      </GateScreen>,
    );
    expect(await screen.findByText("Lesson body")).toBeInTheDocument();
    expect(screen.queryByLabelText("Classroom password")).not.toBeInTheDocument();
  });
});
