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
  it("serves a watch-only game without the extra top banner", async () => {
    const response = await serveGameDocument(undefined);
    expect(response.status).toBe(200);
    const html = await response.text();
    expect(html).toContain('data-game-preview="true"');
    expect(html).not.toContain("<aside");
    expect(html).not.toContain("GAME_ACCESS_LINKS");
    expect(html).not.toContain("Unaangalia mchezo.");
    expect(html).not.toContain("Salio la mchezo wa zamani ni la browser");
    expect(html).not.toContain('href="/register"');
    expect(html).not.toContain('href="/login"');
    expect(html).toContain("/legacy/game-access.js");
    expect(getUser).not.toHaveBeenCalled();
    expect(response.headers.get("cache-control")).toBe("private, no-store");
  });
  it("rejects an invalid session before reading a profile", async () => {
    getUser.mockRejectedValue(new Error("Invalid session"));
    expect((await serveGameDocument("test-token")).status).toBe(401);
    expect(from).not.toHaveBeenCalled();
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
    const response = await serveGameDocument("test-token");
    expect(response.status).toBe(403);
    const html = await response.text();
    expect(html).toContain('href="/deposit"');
    expect(html).not.toContain("/legacy/assets/");
  });
  it("blocks suspended accounts even when a deposit exists", async () => {
    single.mockResolvedValue({ data: { activation_status: "suspended" }, error: null });
    expect(await checkGameAccess("test-token")).toBe("suspended");
    expect((await serveGameDocument("test-token")).status).toBe(403);
    expect(limit).not.toHaveBeenCalled();
  });
  it("fails closed when profile or deposit lookup fails", async () => {
    single.mockResolvedValueOnce({ data: null, error: new Error("Unavailable") });
    await expect(checkGameAccess("test-token")).rejects.toThrow("Profile");
    limit.mockResolvedValue({ data: null, error: new Error("Unavailable") });
    const response = await serveGameDocument("test-token");
    expect(response.status).toBe(401);
    expect(await response.text()).not.toContain("/legacy/assets/");
  });
  it("serves the existing game only after server verification", async () => {
    const response = await serveGameDocument("test-token");
    expect(response.status).toBe(200);
    const html = await response.text();
    expect(html).toContain('data-game-preview="false"');
    expect(html).toContain("/legacy/assets/");
    expect(html).not.toContain("<aside");
    expect(html).not.toContain("Salio la mchezo wa zamani ni la browser");
    expect(response.headers.get("x-frame-options")).toBe("SAMEORIGIN");
  });
});
