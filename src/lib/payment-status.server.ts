import { confirmedPaymentStatus } from "./payment-status";
import { getAdminClient } from "./supabase.server";

export async function reconcilePendingPayments(userId?: string): Promise<void> {
  const admin = getAdminClient();
  let query = admin.from("payments").select("reference, amount").in("status", ["pending", "processing"])
    .order("updated_at", { ascending: true }).limit(5);
  if (userId) query = query.eq("user_id", userId);
  const { data: payments, error } = await query;
  if (error) throw new Error("Imeshindikana kusoma malipo yanayosubiri.");
  if (!payments?.length) return;
  const key = process.env["SPLASHPAY_KEY"];
  const secret = process.env["SPLASHPAY_SECRET"];
  if (!key || !secret) throw new Error("Huduma ya malipo bado haijaandaliwa. Wasiliana na huduma kwa wateja.");
  const baseUrl = process.env["SPLASHPAY_BASE_URL"] ?? "https://api.splashpay.co.tz/api/v1";
  await Promise.all(payments.map(async (payment) => {
    if (typeof payment.reference !== "string") return;
    try {
      const response = await fetch(`${baseUrl}/payments/check-status`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-API-KEY": key, "X-API-SECRET": secret },
        body: JSON.stringify({ reference: payment.reference }),
        signal: AbortSignal.timeout(10000),
      });
      if (!response.ok) throw new Error("Status unavailable");
      const payload: unknown = await response.json();
      const confirmed = confirmedPaymentStatus(payload, payment.reference, Number(payment.amount));
      if (!confirmed) throw new Error("Status mismatch");
      const { error: processingError } = await admin.rpc("process_splashpay_payment", {
        _reference: payment.reference,
        _status: confirmed.status,
        _provider_reference: confirmed.providerReference,
        _payload: payload,
      });
      if (processingError) throw new Error("Processing failed");
    } catch {
      // An unavailable or invalid status must never credit funds or mark a payment failed.
      throw new Error("Malipo bado hayajathibitishwa. Jaribu kukagua tena.");
    }
  }));
}