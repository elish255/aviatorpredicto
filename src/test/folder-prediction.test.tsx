import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PredictionButton } from "@/components/game/PredictionButton";
import { folderPrediction, FOLDER_EPOCH_MS } from "@/lib/folder-prediction";

afterEach(() => { cleanup(); vi.useRealTimers(); });

describe("Prediction ported from the supplied ZIP", () => {
  // These values were evaluated directly from the ZIP's Vs and lP functions.
  it.each([
    [0, 1, 2], [4999, 1, 2], [5000, 2, 1.2], [8961, 2, 1.2],
    [11761, 2, 1.2], [100000, 9, 1.38], [10000000, 728, 3.19],
    [86400000, 6315, 2.67],
  ])("matches the original sequence at offset %i", (offset, roundNumber, crashPoint) => {
    expect(folderPrediction(FOLDER_EPOCH_MS + offset)).toEqual({ roundNumber, crashPoint });
  });

  it("shows the original value immediately, fades after 3050ms, and resets at 3500ms", () => {
    vi.useFakeTimers(); vi.setSystemTime(FOLDER_EPOCH_MS);
    render(<PredictionButton offline={false} />);
    fireEvent.click(screen.getByRole("button", { name: "PREDICTION" }));
    const button = screen.getByRole("button", { name: "Predicted multiplier 2.00x" });
    expect(button).toHaveTextContent("2.00x");
    expect(button).not.toHaveTextContent("MAKADIRIO");
    act(() => { vi.advanceTimersByTime(3050); });
    expect(screen.getByText("2.00x")).toHaveClass("opacity-0");
    act(() => { vi.advanceTimersByTime(449); });
    expect(button).toHaveTextContent("2.00x");
    act(() => { vi.advanceTimersByTime(1); });
    expect(screen.getByRole("button", { name: "PREDICTION" })).toHaveTextContent("PREDICTION");
  });

  it("restarts the original display duration on each click", () => {
    vi.useFakeTimers(); vi.setSystemTime(FOLDER_EPOCH_MS);
    render(<PredictionButton offline={false} />);
    fireEvent.click(screen.getByRole("button", { name: "PREDICTION" }));
    act(() => { vi.advanceTimersByTime(3000); });
    fireEvent.click(screen.getByRole("button", { name: "Predicted multiplier 2.00x" }));
    act(() => { vi.advanceTimersByTime(500); });
    expect(screen.getByRole("button", { name: "Predicted multiplier 2.00x" })).toHaveTextContent("2.00x");
    act(() => { vi.advanceTimersByTime(3000); });
    expect(screen.getByRole("button", { name: "PREDICTION" })).toBeInTheDocument();
  });

  it("cleans both timers when removed", () => {
    vi.useFakeTimers(); vi.setSystemTime(FOLDER_EPOCH_MS);
    const view = render(<PredictionButton offline={false} />);
    fireEvent.click(screen.getByRole("button", { name: "PREDICTION" }));
    expect(vi.getTimerCount()).toBe(2);
    view.unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});