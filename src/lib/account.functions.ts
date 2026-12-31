import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { ActionResult, AdminData, DashboardData } from "./account.types";
import { mapPayment, mapProfile, mapWithdrawal } from "./mappers";
import {
  emailFromPhone,
  isValidTanzanianPhone,
  normalizePhone,
  validateDepositAmount,
} from "./payment-rules";
import { getAdminClient, getCallerClient, getCallerUser, requireAdmin } from "./supabase.server";

const tokenInput = z.object({ accessToken: z.string().min(20) });
const paymentInput = tokenInput.extend({
  kind: z.enum(["deposit", "verification"]),
  phone: z.string().trim().min(9),
  amount: z.number().optional(),
});
const withdrawalInput = tokenInput.extend({
  amount: z.number(),
  phone: z.string().trim().min(9),
});

async function getVerificationFee(client: ReturnType<typeof getCallerClient>): Promise<number> {
  const { data } = await client.from("app_settings").select("value").eq("key", "verification_fee").maybeSingle();
  return Number(data?.value ?? 0);
}

function providerReference(payload: unknown): string | null {
  if (!payload || typeof payload !== "object" || !("data" in payload)) return null;
  const data = payload.data;
  if (!data || typeof data !== "object" || !("provider_reference" in data)) return null;
  return typeof data.provider_reference === "string" && data.provider_reference ? data.provider_reference : null;
}

export const getDashboard = createServerFn({ method: "GET" })
  .inputValidator((input) => tokenInput.parse(input))
  .handler(async ({ data }): Promise<DashboardData> => {
    const user = await getCallerUser(data.accessToken);
    const client = getCallerClient(data.accessToken);
    const { settleGameIfInstalled } = await import("./game-settlement.server");
    await settleGameIfInstalled(client);
    const [profileResult, paymentsResult, withdrawalsResult, verificationFee] = await Promise.all([
      client.from("profiles").select("*").eq("id", user.id).single(),
      client.from("payments").select("*").eq("user_id", user.id).order("created_at", { ascending: false }).limit(20),
      client.from("withdrawals").select("*").eq("user_id", user.id).order("created_at", { ascending: false }).limit(20),
      getVerificationFee(client),
    ]);
    if (profileResult.error || !profileResult.data) throw new Error("Profile yako haikupatikana.");
    return {
      profile: mapProfile(profileResult.data),
      payments: (paymentsResult.data ?? []).map(mapPayment),
      withdrawals: (withdrawalsResult.data ?? []).map(mapWithdrawal),
      verificationFee,
    };
  });

export const initiatePayment = createServerFn({ method: "POST" })
  .inputValidator((input) => paymentInput.parse(input))
  .handler(async ({ data }): Promise<ActionResult & { reference?: string }> => {
    const user = await getCallerUser(data.accessToken);
    const caller = getCallerClient(data.accessToken);
    const phone = normalizePhone(data.phone);
    if (!isValidTanzanianPhone(phone)) {
      return { ok: false, message: "Andika namba sahihi ya simu, mfano 0712 345 678." };
    }
    const { data: profileRow, error: profileError } = await caller.from("profiles").select("*").eq("id", user.id).single();
    if (profileError || !profileRow) return { ok: false, message: "Profile yako haikupatikana." };
    const profile = mapProfile(profileRow);
    if (profile.activationStatus !== "active") return { ok: false, message: "Akaunti yako haijaanishwa. Wasiliana na admin." };

    let amount = data.amount ?? 0;
    if (data.kind === "deposit") {
      const validation = validateDepositAmount(amount);
      if (validation) return { ok: false, message: validation };
    } else {
      amount = await getVerificationFee(caller);
      if (amount <= 0) return { ok: false, message: "Admin bado hajaweka verification fee." };
    }

    const paymentId = crypto.randomUUID();
    const reference = `INV-${paymentId.replaceAll("-", "").slice(0, 18).toUpperCase()}`;
    const admin = getAdminClient();
    const { error: insertError } = await admin.from("payments").insert({
      id: paymentId,
      user_id: user.id,
      kind: data.kind,
      amount,
      phone,
      reference,
      status: "pending",
    });
    if (insertError) return { ok: false, message: "Imeshindikana kuandaa malipo. Jaribu tena." };

    const baseUrl = process.env["SPLASHPAY_BASE_URL"] ?? "https://api.splashpay.co.tz/api/v1";
    try {
      const response = await fetch(`${baseUrl}/payments/mobile-money`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          "X-API-KEY": process.env["SPLASHPAY_KEY"] ?? "",
          "X-API-SECRET": process.env["SPLASHPAY_SECRET"] ?? "",
          "Idempotency-Key": paymentId,
        },
        body: JSON.stringify({
          amount,
          currency: "TZS",
          reference,
          phone,
          customer_name: profile.fullName,
          customer_email: emailFromPhone(phone),
          metadata: { user_id: user.id, payment_id: paymentId, kind: data.kind },
        }),
      });
      const payload: unknown = await response.json();
      if (!response.ok) {
        await admin.from("payments").update({ status: "failed", payload }).eq("id", paymentId);
        return { ok: false, message: "Malipo hayajakubaliwa. Hakikisha namba ya simu, kisha jaribu tena." };
      }
      await admin.from("payments").update({
        status: "pending",
        provider_reference: providerReference(payload),
        payload,
      }).eq("id", paymentId);
      return { ok: true, message: "Push imetumwa. Thibitisha malipo kwenye simu yako.", reference };
    } catch {
      await admin.from("payments").update({ status: "failed" }).eq("id", paymentId);
      return { ok: false, message: "Huduma ya malipo haipatikani kwa sasa. Jaribu tena baadaye." };
    }
  });

export const requestWithdrawal = createServerFn({ method: "POST" })
  .inputValidator((input) => withdrawalInput.parse(input))
  .handler(async ({ data }): Promise<ActionResult> => {
    const user = await getCallerUser(data.accessToken);
    const phone = normalizePhone(data.phone);
    if (!isValidTanzanianPhone(phone)) return { ok: false, message: "Andika namba sahihi ya simu." };
    const caller = getCallerClient(data.accessToken);
    const { data: profileRow } = await caller.from("profiles").select("verified_at").eq("id", user.id).single();
    if (!profileRow?.verified_at) {
      return { ok: false, code: "verification_required", message: "Thibitisha akaunti yako kwa kulipa verification fee kabla ya kutoa pesa." };
    }
    const { settleGameIfInstalled } = await import("./game-settlement.server");
    await settleGameIfInstalled(caller);
    const { error } = await caller.rpc("request_withdrawal", {
      _amount: data.amount,
      _phone: phone,
    });
    if (error) return { ok: false, message: error.message || "Withdrawal haijakamilika." };
    return { ok: true, message: "Withdrawal imewasilishwa kwa admin. Utapokea taarifa baada ya kulipwa." };
  });

export const getAdminDashboard = createServerFn({ method: "GET" })
  .inputValidator((input) => tokenInput.parse(input))
  .handler(async ({ data }): Promise<AdminData> => {
    await requireAdmin(data.accessToken);
    const admin = getAdminClient();
    const { settleGameIfInstalled } = await import("./game-settlement.server");
    await settleGameIfInstalled(admin);
    const { readSiteSettings } = await import("./site-settings.server");
    const siteSettings = await readSiteSettings();
    const [usersResult, paymentsResult, withdrawalsResult, settingsResult] = await Promise.all([
      admin.from("profiles").select("*").order("created_at", { ascending: false }),
      admin.from("payments").select("*").order("created_at", { ascending: false }).limit(100),
      admin.from("withdrawals").select("*").order("created_at", { ascending: false }).limit(100),
      admin.from("app_settings").select("value").eq("key", "verification_fee").maybeSingle(),
    ]);
    const users = (usersResult.data ?? []).map(mapProfile);
    const names = new Map(users.map((profile) => [profile.id, profile]));
    return {
      users,
      siteSettings,
      payments: (paymentsResult.data ?? []).map((row: Record<string, unknown>) => {
        const user = names.get(typeof row["user_id"] === "string" ? row["user_id"] : "");
        return { ...mapPayment(row), userId: typeof row["user_id"] === "string" ? row["user_id"] : "", userName: user?.fullName ?? "—", userPhone: user?.phone ?? "—" };
      }),
      withdrawals: (withdrawalsResult.data ?? []).map((row: Record<string, unknown>) => {
        const user = names.get(typeof row["user_id"] === "string" ? row["user_id"] : "");
        return { ...mapWithdrawal(row), userName: user?.fullName ?? "—", userPhone: user?.phone ?? "—" };
      }),
      verificationFee: Number(settingsResult.data?.value ?? 0),
    };
  });
