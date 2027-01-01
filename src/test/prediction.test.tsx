import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PredictionButton } from "@/components/game/PredictionButton";
import { predictionLabel } from "@/lib/prediction";
import type { GameState } from "@/lib/server-game";
const current: NonNullable<GameState["prediction"]> = { roundId: 12, multiplier: 3.47, target: "current" };
afterEach(() => { cleanup(); vi.useRealTimers(); });
describe("Server prediction", () => {
  it("labels the waiting round or the following round", () => {
    expect(predictionLabel(current)).toBe("Round #12");
    expect(predictionLabel({ roundId: null, multiplier: 2.1, target: "next" })).toBe("Round ijayo");
  });
  it("shows the exact server number, fades it and resets after 3500ms", () => {
    vi.useFakeTimers();
    render(<PredictionButton prediction={current} />);
    fireEvent.click(screen.getByRole("button", { name: "PREDICTION" }));
    expect(screen.getByRole("button", { name: "Predicted multiplier 3.47x" })).toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(3050); });
    expect(screen.getByText("3.47x")).toHaveClass("opacity-0");
    act(() => { vi.advanceTimersByTime(450); });
    expect(screen.getByRole("button", { name: "PREDICTION" })).toBeInTheDocument();
  });
  it("keeps the tapped number for the full 3500ms, as in the reference game", () => {
    vi.useFakeTimers();
    const { rerender } = render(<PredictionButton prediction={current} />);
    fireEvent.click(screen.getByRole("button", { name: "PREDICTION" }));
    rerender(<PredictionButton prediction={{ roundId: null, multiplier: 5, target: "next" }} />);
    expect(screen.getByRole("button", { name: "Predicted multiplier 3.47x" })).toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(3500); });
    fireEvent.click(screen.getByRole("button", { name: "PREDICTION" }));
    expect(screen.getByRole("button", { name: "Predicted multiplier 5.00x" })).toBeInTheDocument();
  });
  it("does not invent a number when the server sends none", () => {
    render(<PredictionButton prediction={null} />);
    fireEvent.click(screen.getByRole("button", { name: "PREDICTION" }));
    expect(screen.getByRole("button", { name: "Prediction haipatikani kutoka server" })).not.toHaveTextContent("1.00x");
  });
});
