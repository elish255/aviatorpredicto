import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PredictionButton } from "@/components/game/PredictionButton";
import { predictionLabel } from "@/lib/prediction";
import type { GameState } from "@/lib/server-game";
const round: GameState["round"] = { id: 12, phase: "COUNTDOWN", multiplier: 1, countdown: 4 };
const current: NonNullable<GameState["prediction"]> = { roundId: 12, multiplier: 3.47, target: "current" };
afterEach(() => { cleanup(); vi.useRealTimers(); });
describe("Server prediction", () => {
  it("labels the waiting round or the following round", () => {
    expect(predictionLabel(current)).toBe("Round #12");
    expect(predictionLabel({ roundId: null, multiplier: 2.1, target: "next" })).toBe("Round ijayo");
  });
  it("shows the exact server number and resets after 3500ms", () => {
    vi.useFakeTimers();
    render(<PredictionButton round={round} prediction={current} />);
    fireEvent.click(screen.getByRole("button", { name: "PREDICTION" }));
    expect(screen.getByRole("button", { name: "Server multiplier 3.47x, Round #12" })).toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(3050); });
    expect(screen.getByText("3.47x").parentElement).toHaveClass("opacity-0");
    act(() => { vi.advanceTimersByTime(450); });
    expect(screen.getByRole("button", { name: "PREDICTION" })).toBeInTheDocument();
  });
  it("clears an old number when the phase changes", () => {
    const { rerender } = render(<PredictionButton round={round} prediction={current} />);
    fireEvent.click(screen.getByRole("button", { name: "PREDICTION" }));
    rerender(<PredictionButton round={{ ...round, phase: "FLYING" }} prediction={{ roundId: null, multiplier: 5, target: "next" }} />);
    expect(screen.getByRole("button", { name: "PREDICTION" })).toBeInTheDocument();
  });
  it("does not invent a number when the server sends none", () => {
    render(<PredictionButton round={round} prediction={null} />);
    fireEvent.click(screen.getByRole("button", { name: "PREDICTION" }));
    expect(screen.getByRole("button", { name: "Prediction haipatikani kutoka server" })).not.toHaveTextContent("1.00x");
  });
});
