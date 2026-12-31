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
it("draws intermediate frames instead of jumping, never exceeding the server value", () => {
  const { result, rerender } = renderHook(({ round }) => useFlightAnimation(round), { initialProps: { round: flying } });
  rerender({ round: { ...flying, multiplier: 2.4 } });
  expect(result.current).toBe(1.2);
  tick(425); expect(result.current).toBeCloseTo(1.8);
  tick(850); expect(result.current).toBe(2.4);
  tick(5000); expect(result.current).toBe(2.4);
});
it("retargets from the current visible frame without restarting from the old snapshot", () => {
  const { result, rerender } = renderHook(({ round }) => useFlightAnimation(round), { initialProps: { round: flying } });
  rerender({ round: { ...flying, multiplier: 2.4 } }); tick(425);
  const visible = result.current;
  rerender({ round: { ...flying, multiplier: 3 } }); expect(result.current).toBe(visible);
  tick(850); expect(result.current).toBeGreaterThan(visible); expect(result.current).toBeLessThan(3);
});
it("stops immediately on crash, resets next round and cancels animation on unmount", () => {
  const { result, rerender, unmount } = renderHook(({ round }) => useFlightAnimation(round), { initialProps: { round: flying } });
  rerender({ round: { ...flying, multiplier: 2 } }); tick(200);
  rerender({ round: { ...flying, phase: "CRASHED", multiplier: 1.7 } }); expect(result.current).toBe(1.7);
  rerender({ round: { ...flying, id: 2, phase: "COUNTDOWN", multiplier: 1 } }); expect(result.current).toBe(1);
  unmount(); expect(cancelAnimationFrame).toHaveBeenCalled();
});
