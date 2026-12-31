import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ insert: vi.fn(), update: vi.fn(), eq: vi.fn(), fetch: vi.fn(), profileBalance: 300_000 }));
vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => ({ inputValidator: () => ({ handler: (handler: unknown) => handler }) }),
}));
vi.mock("@/lib/supabase.server", () => ({
  getCallerUser: async () => ({ id: "test-player" }),
  getCallerClient: () => ({ from: () => ({ select: () => ({ eq: () => ({
    single: async () => ({ data: { id: "test-player", full_name: "Test Player", activation_status: "active", balance: mocks.profileBalance, verified_at: null }, error: null }),
    maybeSingle: async () => ({ data: { value: 12000 }, error: null }),
  }) }) }) }),
  getAdminClient: () => ({ from: () => ({ insert: mocks.insert, update: mocks.update }) }),
  requireAdmin: vi.fn(),
}));
import { initiatePayment } from "@/lib/account.functions";
import { MIN_WITHDRAWAL } from "@/lib/payment-rules";

beforeEach(() => {
  vi.resetAllMocks();
  mocks.profileBalance = 300_000;
  mocks.insert.mockResolvedValue({ error: null });
  mocks.update.mockReturnValue({ eq: mocks.eq });
  mocks.eq.mockResolvedValue({ error: null });
  mocks.fetch.mockResolvedValue({ ok: true, json: async () => ({ data: { provider_reference: "test-provider-reference" } }) });
  vi.stubGlobal("fetch", mocks.fetch);
});
afterEach(() => { vi.unstubAllGlobals(); });

function start(kind: "deposit" | "verification" = "deposit", amount = 15000) {
  return initiatePayment({ data: { accessToken: "test-session-placeholder", kind, phone: "0712345678", amount } });
}

describe("Payment initiation", () => {
  it.each(["deposit", "verification"] as const)("stores and sends the same INV reference for %s", async (kind) => {
    const result = await start(kind);
    expect(result.ok).toBe(true);
    expect(result.reference).toMatch(/^INV-[A-F0-9]{18}$/);
    expect(mocks.insert).toHaveBeenCalledWith(expect.objectContaining({ reference: result.reference, kind, status: "pending" }));
    expect(mocks.fetch).toHaveBeenCalledWith(expect.stringContaining("/payments/mobile-money"), expect.objectContaining({
      body: expect.stringContaining(`"reference":"${result.reference}"`),
    }));
    expect(result.message).not.toMatch(/splashpay/i);
  });
  it("does not accept a verification fee before withdrawal balance is reached", async () => {
    mocks.profileBalance = MIN_WITHDRAWAL - 1;
    const result = await start("verification");
    expect(result.ok).toBe(false);
    expect(result.message).toContain("wakati wa withdrawal");
    expect(mocks.insert).not.toHaveBeenCalled();
    expect(mocks.fetch).not.toHaveBeenCalled();
  });
  it("returns a neutral rejection without the provider name", async () => {
    mocks.fetch.mockResolvedValue({ ok: false, json: async () => ({}) });
    const result = await start();
    expect(result.ok).toBe(false);
    expect(result.message).toBe("Malipo hayajakubaliwa. Hakikisha namba ya simu, kisha jaribu tena.");
    expect(result.message).not.toMatch(/splashpay/i);
  });
  it("returns a neutral network error without the provider name", async () => {
    mocks.fetch.mockRejectedValue(new Error("Unavailable"));
    const result = await start();
    expect(result.ok).toBe(false);
    expect(result.message).not.toMatch(/splashpay/i);
    expect(result.message).toContain("Huduma ya malipo");
  });
  it("still rejects amounts below the minimum before contacting the provider", async () => {
    const result = await start("deposit", 14999);
    expect(result.ok).toBe(false);
    expect(mocks.fetch).not.toHaveBeenCalled();
    expect(mocks.insert).not.toHaveBeenCalled();
  });
});
