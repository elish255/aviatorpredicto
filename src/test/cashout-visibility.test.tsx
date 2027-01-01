import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ServerBetPanel } from "@/components/game/ServerBetPanel";
import type { GameState } from "@/lib/server-game";
afterEach(cleanup);
const state: GameState = {
  enabled: true, account: { id: "player", fullName: "Player", balance: 14500, active: true, canBet: true },
  round: { id: 12, phase: "FLYING", multiplier: 2, countdown: 0 }, history: [], prediction: null,
  bets: [{ id: "20000000-0000-4000-8000-000000000001", round_id: 12, slot: 2, amount: 500, auto_cashout: 0, status: "placed", payout: 0, cashout_multiplier: null, created_at: "2026-12-31T12:00:00Z" }],
};
describe("Cashout during flight", () => {
  it("shows enabled cashout and sends the existing bet ID", () => {
    const onAction = vi.fn();
    render(<ServerBetPanel slot={2} state={state} disabled={false} onAction={onAction} />);
    const button = screen.getByRole("button", { name: "Cash out bet 2" });
    expect(button).toBeEnabled();
    expect(button).toHaveTextContent("1,000.00");
    fireEvent.click(button);
    expect(onAction).toHaveBeenCalledWith({ action: "cashout" }, state.bets[0]!.id);
  });
  it("reopens a minimized panel when a live bet arrives", () => {
    const onAction = vi.fn();
    const { rerender } = render(<ServerBetPanel slot={2} state={{ ...state, bets: [] }} disabled={false} onAction={onAction} />);
    fireEvent.click(screen.getByLabelText("Minimize second bet panel"));
    expect(screen.getByText("Bet Panel 2")).toBeInTheDocument();
    rerender(<ServerBetPanel slot={2} state={state} disabled={false} onAction={onAction} />);
    expect(screen.getByRole("button", { name: "Cash out bet 2" })).toBeEnabled();
    expect(screen.queryByLabelText("Minimize second bet panel")).not.toBeInTheDocument();
  });
  it("allows cancellation before takeoff and never cashout after crash", () => {
    const onAction = vi.fn();
    const { rerender } = render(<ServerBetPanel slot={2} state={{ ...state, round: { ...state.round, phase: "COUNTDOWN" } }} disabled={false} onAction={onAction} />);
    fireEvent.click(screen.getByRole("button", { name: "Futa dau" }));
    expect(onAction).toHaveBeenCalledWith({ action: "cancel" }, state.bets[0]!.id);
    rerender(<ServerBetPanel slot={2} state={{ ...state, round: { ...state.round, phase: "CRASHED" } }} disabled={false} onAction={onAction} />);
    const button = screen.getByRole("button", { name: "ROUND CLOSED" });
    expect(button).toBeDisabled();
    fireEvent.click(button);
    expect(onAction).toHaveBeenCalledTimes(1);
  });
});
