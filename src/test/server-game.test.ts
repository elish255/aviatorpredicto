import { beforeEach, describe, expect, it, vi } from "vitest";
import { gameActionSchema } from "@/lib/server-game";

const { verify, caller, admin, rpc } = vi.hoisted(() => ({ verify: vi.fn(), caller: vi.fn(), admin: vi.fn(), rpc: vi.fn() }));
vi.mock("@/lib/supabase.server", () => ({ getCallerUser: verify, getCallerClient: caller, getAdminClient: admin }));
import { readGameState, runGameAction } from "@/lib/server-game.server";

const state = { enabled: true, round: { id: 1, phase: "COUNTDOWN", multiplier: 1, countdown: 4 }, account: null, bets: [], history: [], prediction: null };
beforeEach(() => {
  vi.resetAllMocks();
  verify.mockResolvedValue({ id: "user" });
  caller.mockReturnValue({ rpc });
  admin.mockReturnValue({ rpc });
  rpc.mockResolvedValue({ data: state, error: null });
});

describe("Game server boundary", () => {
  it("reads anonymous public state without accepting a viewer identity", async () => {
    expect(await readGameState()).toEqual(state);
    expect(verify).not.toHaveBeenCalled();
    expect(admin).toHaveBeenCalled();
    expect(rpc).toHaveBeenCalledWith("aviator_state");
  });

  it("validates the session and sends only wager inputs to the caller-scoped RPC", async () => {
    const action = { action: "bet", betId: "20000000-0000-4000-8000-000000000001", roundId: 1, slot: 1, amount: 500, autoCashout: 2 };
    const parsed = gameActionSchema.parse({ ...action, balance: 99_999_999, payout: 100_000_000, userId: "other" });
    await runGameAction("test-token", parsed);
    expect(verify).toHaveBeenCalledWith("test-token");
    expect(admin).not.toHaveBeenCalled();
    expect(rpc).toHaveBeenCalledWith("aviator_action", { _action: "bet", _bet_id: action.betId, _round_id: 1, _slot: 1, _amount: 500, _auto_cashout: 2 });
  });

  it("does not call Supabase after session verification fails", async () => {
    verify.mockRejectedValue(new Error("Login required"));
    await expect(readGameState("bad-token")).rejects.toThrow();
    expect(rpc).not.toHaveBeenCalled();
  });

  it("hides unexpected database details and keeps known rules readable", async () => {
    rpc.mockResolvedValue({ error: { message: "secret internal detail" } });
    await expect(runGameAction("token", { action: "cashout", betId: "20000000-0000-4000-8000-000000000001" })).rejects.toThrow("Action haijakamilika");
    rpc.mockResolvedValue({ error: { message: "Salio halitoshi." } });
    await expect(runGameAction("token", { action: "bet", betId: "20000000-0000-4000-8000-000000000001" })).rejects.toThrow("Salio halitoshi");
  });
});
