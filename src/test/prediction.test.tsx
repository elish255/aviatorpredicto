import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PredictionButton } from "@/components/game/PredictionButton";
import { historicalEstimate, predictionRound } from "@/lib/prediction";
import type { GameState } from "@/lib/server-game";
const history = (values: number[]) => values.map((multiplier, id) => ({ id, multiplier }));
const round: GameState["round"] = { id: 12, phase: "COUNTDOWN", multiplier: 1, countdown: 4 };
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});
describe("Historical Prediction with original button interaction", () => {
  it("keeps the fixed median estimate and filters invalid history", () => {
    expect(historicalEstimate(history([8, 1, 3]))).toBe(3);
    expect(historicalEstimate(history([8, 1, 3, 2]))).toBe(2.5);
    expect(historicalEstimate(history([NaN, Infinity, 0, 4]))).toBe(4);
    expect(historicalEstimate(history(Array(10).fill(2).concat(100)))).toBe(2);
    expect(historicalEstimate([])).toBeNull();
  });
  it("targets the waiting round, otherwise the next round", () => {
    expect(predictionRound(round)).toBe(12);
    expect(predictionRound({ ...round, phase: "FLYING" })).toBe(13);
    expect(predictionRound({ ...round, phase: "CRASHED" })).toBe(13);
  });
  it("shows the estimate on the button and resets after the original 3500ms", () => {
    vi.useFakeTimers();
    render(<PredictionButton round={round} history={history([1, 3, 8])} />);
    fireEvent.click(screen.getByRole("button", { name: "PREDICTION" }));
    expect(
      screen.getByRole("button", { name: "Historical estimate 3.00x, round 12" }),
    ).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(3050);
    });
    expect(screen.getByText("3.00x").parentElement).toHaveClass("opacity-0");
    act(() => {
      vi.advanceTimersByTime(450);
    });
    expect(screen.getByRole("button", { name: "PREDICTION" })).toBeInTheDocument();
  });
  it("restarts expiry on repeat clicks and clears stale snapshots on phase changes", () => {
    vi.useFakeTimers();
    const { rerender } = render(<PredictionButton round={round} history={history([2])} />);
    fireEvent.click(screen.getByRole("button", { name: "PREDICTION" }));
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    fireEvent.click(screen.getByRole("button", { name: /Historical estimate/ }));
    act(() => {
      vi.advanceTimersByTime(1500);
    });
    expect(screen.getByRole("button", { name: /Historical estimate/ })).toBeInTheDocument();
    rerender(<PredictionButton round={{ ...round, phase: "FLYING" }} history={history([2])} />);
    expect(screen.getByRole("button", { name: "PREDICTION" })).toBeInTheDocument();
    expect(vi.getTimerCount()).toBe(0);
  });
  it("never fabricates a target when no historical rounds exist", () => {
    render(<PredictionButton round={round} history={[]} />);
    fireEvent.click(screen.getByRole("button", { name: "PREDICTION" }));
    expect(screen.getByText("Hakuna historia")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /hakuna historia ya kutosha/ }),
    ).not.toHaveTextContent("1.00x");
  });
});
