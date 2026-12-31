import { afterEach, describe, expect, it, vi } from "vitest";
import { confirmedPaymentStatus } from "@/lib/payment-status";
import { reconcilePendingPayments } from "@/lib/payment-status.server";

const mocks = vi.hoisted(() => ({ client: vi.fn(), rpc: vi.fn() }));
vi.mock("@/lib/supabase.server", () => ({ getAdminClient: mocks.client }));

function payload(status = "success", reference = "AVC-123", amount = "15000.00", currency = "TZS") {
  return { status: "success", data: { reference, amount, currency, status, provider_reference: "provider-123" } };
}

afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.clearAllMocks(); });

function setup() {
  const query = { select: vi.fn(), in: vi.fn(), order: vi.fn(), limit: vi.fn(), eq: vi.fn() };
  query.select.mockReturnValue(query);
  query.in.mockReturnValue(query);
  query.order.mockReturnValue(query);
  query.limit.mockReturnValue(query);
  query.eq.mockResolvedValue({ data: [{ reference: "AVC-123", amount: 15000 }], error: null });
  mocks.rpc.mockResolvedValue({ error: null });
  mocks.client.mockReturnValue({ from: () => query, rpc: mocks.rpc });
  vi.stubEnv("SPLASHPAY_KEY", "test-key");
  vi.stubEnv("SPLASHPAY_SECRET", "test-secret");
  return query;
}

describe("Payment status confirmation without webhook", () => {
  it("accepts only the matching payment amount, reference and currency", () => {
    expect(confirmedPaymentStatus(payload(), "AVC-123", 15000)?.status).toBe("success");
    expect(confirmedPaymentStatus(payload("success", "OTHER"), "AVC-123", 15000)).toBeNull();
    expect(confirmedPaymentStatus(payload("success", "AVC-123", "100"), "AVC-123", 15000)).toBeNull();
    expect(confirmedPaymentStatus(payload("success", "AVC-123", "15000", "USD"), "AVC-123", 15000)).toBeNull();
  });

  it("does not treat an API success envelope as a completed payment", () => {
    expect(confirmedPaymentStatus(payload("pending"), "AVC-123", 15000)?.status).toBe("pending");
    expect(confirmedPaymentStatus({ status: "success" }, "AVC-123", 15000)).toBeNull();
  });

  it("normalizes in-progress payments without crediting them", () => {
    expect(confirmedPaymentStatus(payload("in_progress"), "AVC-123", 15000)?.status).toBe("processing");
  });



  it("checks only the caller's pending payments and uses atomic processing", async () => {
    const query = setup();
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => payload() });
    vi.stubGlobal("fetch", fetchMock);
    await reconcilePendingPayments("user-123");
    expect(query.eq).toHaveBeenCalledWith("user_id", "user-123");
    expect(query.in).toHaveBeenCalledWith("status", ["pending", "processing"]);
    expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining("/payments/check-status"), expect.objectContaining({ method: "POST", body: JSON.stringify({ reference: "AVC-123" }) }));
    expect(mocks.rpc).toHaveBeenCalledWith("process_splashpay_payment", expect.objectContaining({ _reference: "AVC-123", _status: "success" }));
  });

  it("keeps reconciling both INV and existing AVC references unchanged", async () => {
    const query = setup();
    query.eq.mockResolvedValue({ data: [{ reference: "INV-123", amount: 15000 }, { reference: "AVC-123", amount: 15000 }], error: null });
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => payload("success", "INV-123") })
      .mockResolvedValueOnce({ ok: true, json: async () => payload("success", "AVC-123") });
    vi.stubGlobal("fetch", fetchMock);
    await reconcilePendingPayments("user-123");
    for (const reference of ["INV-123", "AVC-123"]) {
      expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining("/payments/check-status"), expect.objectContaining({ body: JSON.stringify({ reference }) }));
      expect(mocks.rpc).toHaveBeenCalledWith("process_splashpay_payment", expect.objectContaining({ _reference: reference, _status: "success" }));
    }
  });

  it("does not expose the provider name when credentials are missing", async () => {
    setup();
    vi.stubEnv("SPLASHPAY_KEY", "");
    await expect(reconcilePendingPayments("user-123")).rejects.toThrow("Huduma ya malipo bado haijaandaliwa.");
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it("never updates money when SplashPay is unavailable or returns a different payment", async () => {
    setup();
    const fetchMock = vi.fn().mockResolvedValue({ ok: false });
    vi.stubGlobal("fetch", fetchMock);
    await expect(reconcilePendingPayments("user-123")).rejects.toThrow();
    expect(mocks.rpc).not.toHaveBeenCalled();
    fetchMock.mockResolvedValue({ ok: true, json: async () => payload("success", "OTHER") });
    await expect(reconcilePendingPayments("user-123")).rejects.toThrow();
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
});