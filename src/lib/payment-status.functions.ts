import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { reconcilePendingPayments } from "./payment-status.server";
import { getCallerUser, requireAdmin } from "./supabase.server";

export const checkPendingPayments = createServerFn({ method: "POST" })
  .inputValidator((input) => z.object({ accessToken: z.string().min(20), admin: z.boolean().optional() }).parse(input))
  .handler(async ({ data }) => {
    const user = data.admin ? await requireAdmin(data.accessToken) : await getCallerUser(data.accessToken);
    try {
      await reconcilePendingPayments(data.admin ? undefined : user.id);
      return { ok: true, message: "Ukaguzi wa malipo umekamilika." };
    } catch {
      // Keep account/history available during provider outages; pending payments remain pending.
      return { ok: false, message: "Malipo bado hayajathibitishwa. Tutakagua tena." };
    }
  });