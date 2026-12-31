import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { ClassicFlight } from "@/components/game/ClassicFlight";
afterEach(cleanup);
it("renders countdown from the server snapshot", () => {
  render(<ClassicFlight round={{ id: 7, phase: "COUNTDOWN", multiplier: 1, countdown: 3 }} />);
  expect(screen.getByText("WAITING FOR NEXT ROUND")).toBeInTheDocument();
  expect(screen.getByText("3s")).toBeInTheDocument();
});
it("renders the supplied multiplier and crash status without generating outcomes", () => {
  const { rerender } = render(<ClassicFlight round={{ id: 7, phase: "FLYING", multiplier: 2.47, countdown: 0 }} />);
  expect(screen.getByText("2.47x")).toBeInTheDocument();
  expect(screen.queryByText("FLEW AWAY!")).not.toBeInTheDocument();
  rerender(<ClassicFlight round={{ id: 7, phase: "CRASHED", multiplier: 2.47, countdown: 0 }} />);
  expect(screen.getByText("FLEW AWAY!")).toBeInTheDocument();
  expect(screen.getByText("2.47x")).toBeInTheDocument();
});
it("does not display an estimated visual position as an authoritative multiplier", async () => {
  const { act } = await import("@testing-library/react");
  const { vi } = await import("vitest");
  let frame: FrameRequestCallback | undefined;
  vi.spyOn(performance, "now").mockReturnValue(0);
  vi.stubGlobal("requestAnimationFrame", (fn: FrameRequestCallback) => { frame = fn; return 1; });
  vi.stubGlobal("cancelAnimationFrame", () => {});
  try {
    render(<ClassicFlight round={{ id: 7, phase: "FLYING", multiplier: 2, countdown: 0 }} />);
    const before = screen.getByTestId("flight-position").getAttribute("transform");
    act(() => frame?.(1000));
    expect(screen.getByTestId("flight-position").getAttribute("transform")).not.toBe(before);
    expect(screen.getByText("2.00x")).toBeInTheDocument();
  } finally { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); }
});
