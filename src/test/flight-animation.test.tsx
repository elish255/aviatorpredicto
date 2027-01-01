import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { flightStart, flightValue } from "@/lib/flight-animation";
import { useFlightAnimation } from "@/hooks/use-flight-animation";
import type { GameState } from "@/lib/server-game";
afterEach(() => { cleanup(); vi.restoreAllMocks(); });
describe("Continuous server flight", () => {
  it("follows the reference curve e^(0.175 × seconds) from one clock", () => {
    expect(flightValue(0, 0)).toBe(1);
    expect(flightValue(0, 4_000)).toBe(2.01);
    expect(flightValue(0, 10_000)).toBe(5.75);
    expect(flightValue(flightStart(2, 1_000), 1_000)).toBe(2);
  });
  it("stays within 1x–20x", () => {
    expect(flightValue(0, 60_000)).toBe(20);
    expect(flightValue(500, 0)).toBe(1);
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
