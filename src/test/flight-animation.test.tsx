import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { flightFrame } from "@/lib/flight-animation";
import { useFlightAnimation } from "@/hooks/use-flight-animation";
import type { GameState } from "@/lib/server-game";
afterEach(() => { cleanup(); vi.restoreAllMocks(); });
describe("Continuous server flight", () => {
  it("moves between polls without reversing on delayed samples", () => {
    expect(flightFrame(2, 2, 250, 2)).toBeGreaterThan(2);
    expect(flightFrame(2.2, 2, 100, 2.2)).toBe(2.2);
    expect(flightFrame(2.2, 2.2, 250, 2.2)).toBeGreaterThan(2.2);
  });
  it("stays within 1x–20x", () => {
    expect(flightFrame(20, 20, 500, 20)).toBe(20);
    expect(flightFrame(0, 0, 0, 0)).toBe(1);
  });
  it("keeps one animation loop through polls and resets on crash/new round", () => {
    let draw: FrameRequestCallback | undefined;
    let now = 0;
    vi.spyOn(performance, "now").mockImplementation(() => now);
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => { draw = callback; return 1; });
    const cancel = vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => undefined);
    const round: GameState["round"] = { id: 12, phase: "FLYING", multiplier: 2, countdown: 0 };
    const { result, rerender } = renderHook(({ round }) => useFlightAnimation(round), { initialProps: { round } });
    act(() => { now = 400; draw!(now); });
    expect(result.current).toBeGreaterThan(2);
    const before = result.current;
    rerender({ round: { ...round, multiplier: 2.01 } });
    expect(cancel).not.toHaveBeenCalled();
    act(() => { now = 500; draw!(now); });
    expect(result.current).toBeGreaterThanOrEqual(before);
    rerender({ round: { ...round, phase: "CRASHED", multiplier: 2.05 } });
    expect(result.current).toBe(2.05);
    expect(cancel).toHaveBeenCalledTimes(1);
    rerender({ round: { ...round, id: 13, phase: "COUNTDOWN", multiplier: 1 } });
    expect(result.current).toBe(1);
  });
});
