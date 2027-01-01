import { z } from "zod";

const statusResponse = z.object({
  status: z.literal("success"),
  data: z.object({
    reference: z.string(),
    amount: z.coerce.number().positive(),
    currency: z.literal("TZS"),
    status: z.enum(["pending", "processing", "in_progress", "success", "failed", "cancelled", "expired", "rejected", "user_cancelled"]),
    provider_reference: z.string().nullable().optional(),
  }),
});

export function confirmedPaymentStatus(payload: unknown, reference: string, amount: number) {
  const parsed = statusResponse.safeParse(payload);
  if (!parsed.success || parsed.data.data.reference !== reference || parsed.data.data.amount !== amount) return null;
  const payment = parsed.data.data;
  return { status: payment.status === "in_progress" ? "processing" : payment.status, providerReference: payment.provider_reference ?? null };
}