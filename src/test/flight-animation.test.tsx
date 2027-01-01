import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { GameState } from "@/lib/server-game";
import { useFlightAnimation } from "@/hooks/use-flight-animation";
let callback: FrameRequestCallback | undefined;
let now = 0;
beforeEach(() => {
  now = 0;
  vi.spyOn(performance, "now").mockImplementation(() => now);
  vi.stubGlobal("requestAnimationFrame", vi.fn((fn: FrameRequestCallback) => { callback = fn; return 1; }));
  vi.stubGlobal("cancelAnimationFrame", vi.fn());
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); callback = undefined; });
const flying: GameState["round"] = { id: 1, phase: "FLYING", multiplier: 1.2, countdown: 0 };
function tick(time: number) { now = time; act(() => { callback?.(time); }); }
it("keeps drawing during the previous 850ms stop and normal one-second network gap", () => {
  const { result } = renderHook(() => useFlightAnimation(flying));
  tick(850); const first = result.current;
  tick(1000); expect(result.current).toBeGreaterThan(first);
  const second = result.current; tick(1200); expect(result.current).toBeGreaterThan(second);
});
it("blends from the currently drawn coordinate when a new snapshot arrives", () => {
  const { result, rerender } = renderHook(({ round }) => useFlightAnimation(round), { initialProps: { round: flying } });
  tick(1000); const before = result.current;
  rerender({ round: { ...flying, multiplier: 1.4 } }); expect(result.current).toBe(before);
  tick(1016); expect(Math.abs(result.current-before)).toBeLessThan(0.02);
  tick(1250); expect(result.current).toBeGreaterThan(before);
});
it("continues forwards smoothly when a delayed snapshot is behind the plane", () => {
  const { result, rerender } = renderHook(({ round }) => useFlightAnimation(round), { initialProps: { round: flying } });
  tick(1000);
  const before = result.current;
  rerender({ round: { ...flying, multiplier: 1.25 } });
  expect(result.current).toBe(before);
  for (const time of [1016, 1050, 1100, 1200, 1250]) {
    const previous = result.current;
    tick(time);
    expect(result.current).toBeGreaterThan(previous);
    expect(result.current - previous).toBeLessThan(0.03);
  }
});
it("bounds cosmetic motion after a lost connection and never keeps simulating rounds", () => {
  const { result } = renderHook(() => useFlightAnimation(flying));
  tick(1500); const stopped = result.current;
  const calls = vi.mocked(requestAnimationFrame).mock.calls.length;
  tick(10000); expect(result.current).toBe(stopped);
  expect(vi.mocked(requestAnimationFrame).mock.calls.length).toBe(calls);
  expect(stopped).toBeCloseTo(1.2*Math.exp(0.175*1.5));
});
it("applies crash and new-round corrections immediately and cancels stale frames", () => {
  const { result, rerender, unmount } = renderHook(({ round }) => useFlightAnimation(round), { initialProps: { round: flying } });
  tick(1000); const staleCallback = callback;
  rerender({ round: { ...flying, phase: "CRASHED", multiplier: 1.25 } }); expect(result.current).toBe(1.25);
  act(() => staleCallback?.(1200)); expect(result.current).toBe(1.25);
  rerender({ round: { ...flying, id: 2, phase: "COUNTDOWN", multiplier: 1 } }); expect(result.current).toBe(1);
  unmount(); expect(cancelAnimationFrame).toHaveBeenCalled();
});
