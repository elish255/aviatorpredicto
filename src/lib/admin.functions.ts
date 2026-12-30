import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { ActionResult } from "./account.types";
import { getAdminClient, requireAdmin } from "./supabase.server";

const tokenInput = z.object({ accessToken: z.string().min(20) });
const activationInput = tokenInput.extend({
  userId: z.string().uuid(),
  status: z.enum(["active", "suspended"]),
});
const feeInput = tokenInput.extend({ amount: z.number().min(0).max(10_000_000) });
const paidInput = tokenInput.extend({ withdrawalId: z.string().uuid() });

export const updateUserActivation = createServerFn({ method: "POST" })
  .inputValidator((input) => activationInput.parse(input))
  .handler(async ({ data }): Promise<ActionResult> => {
    await requireAdmin(data.accessToken);
    const { error } = await getAdminClient().from("profiles").update({ activation_status: data.status }).eq("id", data.userId);
    if (error) return { ok: false, message: "Imeshindikana kubadilisha hali ya akaunti." };
    return { ok: true, message: data.status === "active" ? "Akaunti imeanzishwa." : "Akaunti imesitishwa." };
  });

export const updateVerificationFee = createServerFn({ method: "POST" })
  .inputValidator((input) => feeInput.parse(input))
  .handler(async ({ data }): Promise<ActionResult> => {
    await requireAdmin(data.accessToken);
    const { error } = await getAdminClient().from("app_settings").upsert({
      key: "verification_fee",
      value: data.amount,
      updated_at: new Date().toISOString(),
    });
    if (error) return { ok: false, message: "Imeshindikana kuhifadhi verification fee." };
    return { ok: true, message: "Verification fee imebadilishwa na itaonekana kwa users." };
  });

export const markWithdrawalPaid = createServerFn({ method: "POST" })
  .inputValidator((input) => paidInput.parse(input))
  .handler(async ({ data }): Promise<ActionResult> => {
    await requireAdmin(data.accessToken);
    const { data: rows, error } = await getAdminClient().from("withdrawals").update({
      status: "paid",
      paid_at: new Date().toISOString(),
    }).eq("id", data.withdrawalId).eq("status", "submitted").select("id");
    if (error || !rows?.length) return { ok: false, message: "Withdrawal hii tayari imebadilishwa au haipo." };
    return { ok: true, message: "Withdrawal imewekwa Paid." };
  });
