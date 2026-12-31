import { beforeEach, describe, expect, it, vi } from "vitest";

const { getUser, from, single, limit, eq, select, gte } = vi.hoisted(() => ({
  getUser: vi.fn(), from: vi.fn(), single: vi.fn(), limit: vi.fn(),
  eq: vi.fn(), select: vi.fn(), gte: vi.fn(),
}));
vi.mock("@/lib/supabase.server", () => ({
  getCallerUser: getUser,
  getCallerClient: () => ({ from }),
}));
import { checkGameAccess } from "@/lib/game-access.server";
import { serveGameDocument } from "@/lib/game-document.server";

beforeEach(() => {
  vi.resetAllMocks();
  getUser.mockResolvedValue({ id: "player-id" });
  const chain = { select, eq, gte, single, limit };
  from.mockReturnValue(chain); select.mockReturnValue(chain);
  eq.mockReturnValue(chain); gte.mockReturnValue(chain);
  single.mockResolvedValue({ data: { activation_status: "active" }, error: null });
  limit.mockResolvedValue({ data: [{ id: "paid-deposit" }], error: null });
});

describe("Game account and deposit gate", () => {
  it("redirects legacy game documents without serving browser-wallet code", async () => {
    const response = await serveGameDocument();
    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe("/");
    expect(await response.text()).not.toContain("/legacy/assets/");
    expect(getUser).not.toHaveBeenCalled();
  });
  it("requires the authenticated user's own successful deposit of at least 15,000", async () => {
    expect(await checkGameAccess("test-token")).toBe("ready");
    expect(eq).toHaveBeenCalledWith("user_id", "player-id");
    expect(eq).toHaveBeenCalledWith("kind", "deposit");
    expect(eq).toHaveBeenCalledWith("status", "success");
    expect(gte).toHaveBeenCalledWith("amount", 15000);
  });
  it("sends a new account or pending payer to deposit without serving the game", async () => {
    limit.mockResolvedValue({ data: [], error: null });
    expect(await checkGameAccess("test-token")).toBe("deposit-required");
  });
  it("blocks suspended accounts even when a deposit exists", async () => {
    single.mockResolvedValue({ data: { activation_status: "suspended" }, error: null });
    expect(await checkGameAccess("test-token")).toBe("suspended");
    expect(limit).not.toHaveBeenCalled();
  });
  it("fails closed when profile or deposit lookup fails", async () => {
    single.mockResolvedValueOnce({ data: null, error: new Error("Unavailable") });
    await expect(checkGameAccess("test-token")).rejects.toThrow("Profile");
    limit.mockResolvedValue({ data: null, error: new Error("Unavailable") });
    await expect(checkGameAccess("test-token")).rejects.toThrow();
  });
});
