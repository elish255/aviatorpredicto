import { beforeEach, describe, expect, it, vi } from "vitest";
import { gameActionSchema } from "@/lib/server-game";
const { verify, caller, admin, rpc } = vi.hoisted(() => ({ verify: vi.fn(), caller: vi.fn(), admin: vi.fn(), rpc: vi.fn() }));
vi.mock("@/lib/supabase.server", () => ({ getCallerUser: verify, getCallerClient: caller, getAdminClient: admin }));
import { readGameState, runGameAction } from "@/lib/server-game.server";
import { settleGameIfInstalled } from "@/lib/game-settlement.server";
const state = { enabled: true, round: { id: 1, phase: "COUNTDOWN", multiplier: 1, countdown: 4 }, account: null, bets: [], history: [] };
beforeEach(() => { vi.resetAllMocks(); verify.mockResolvedValue({ id: "user" }); caller.mockReturnValue({ rpc }); admin.mockReturnValue({ rpc }); rpc.mockResolvedValue({ data: state, error: null }); });
describe("Game server boundary", () => {
  it("returns public sanitized state without taking a viewer ID", async () => {
    expect(await readGameState()).toEqual(state);
    expect(verify).not.toHaveBeenCalled(); expect(admin).toHaveBeenCalled(); expect(rpc).toHaveBeenCalledWith("aviator_state");
  });
  it("verifies the bearer session and always mutates through its caller client", async () => {
    const action = { action: "bet", betId: "20000000-0000-4000-8000-000000000001", roundId: 1, slot: 1, amount: 500, autoCashout: 2 };
    await runGameAction("test-token", gameActionSchema.parse({ ...action, balance: 99999999, payout: 100000000, multiplier: 20, userId: "other" }));
    expect(verify).toHaveBeenCalledWith("test-token"); expect(admin).not.toHaveBeenCalled();
    expect(rpc).toHaveBeenCalledWith("aviator_action", { _action: "bet", _bet_id: action.betId, _round_id: 1, _slot: 1, _amount: 500, _auto_cashout: 2 });
  });
  it("never proceeds on an invalid session", async () => {
    verify.mockRejectedValue(new Error("Login required"));
    await expect(readGameState("bad-token")).rejects.toThrow(); expect(rpc).not.toHaveBeenCalled();
  });
  it("does not mask mutation failures or expose raw database internals", async () => {
    rpc.mockResolvedValue({ error: { message: "secret internal detail" } });
    await expect(runGameAction("token", { action: "cashout", betId: "20000000-0000-4000-8000-000000000001" })).rejects.toThrow("Action haijakamilika");
    rpc.mockResolvedValue({ error: { message: "Salio halitoshi." } });
    await expect(runGameAction("token", { action: "bet", betId: "20000000-0000-4000-8000-000000000001" })).rejects.toThrow("Salio halitoshi");
  });
  it("settles on dashboard reads and only tolerates the specific pre-install missing-RPC error", async () => {
    rpc.mockResolvedValue({ error: { code: "PGRST202" } });
    await expect(settleGameIfInstalled(caller())).resolves.toBeUndefined();
    rpc.mockResolvedValue({ error: { code: "XX001" } });
    await expect(settleGameIfInstalled(caller())).rejects.toThrow("kusasisha dau");
  });
});
