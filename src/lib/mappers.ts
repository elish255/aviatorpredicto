import type { Payment, Profile, Withdrawal } from "./account.types";

function text(value: unknown, fallback = "") {
  return typeof value === "string" ? value : fallback;
}

function nullableText(value: unknown) {
  return typeof value === "string" && value ? value : null;
}

export function mapProfile(row: Record<string, unknown>): Profile {
  return {
    id: text(row["id"]),
    fullName: text(row["full_name"]),
    phone: text(row["phone"]),
    balance: Number(row["balance"] ?? 0),
    activationStatus: row["activation_status"] === "suspended" ? "suspended" : "active",
    verifiedAt: nullableText(row["verified_at"]),
    createdAt: text(row["created_at"]),
  };
}

export function mapPayment(row: Record<string, unknown>): Payment {
  return {
    id: text(row["id"]),
    kind: row["kind"] === "verification" ? "verification" : "deposit",
    amount: Number(row["amount"] ?? 0),
    phone: text(row["phone"]),
    reference: text(row["reference"]),
    status: text(row["status"], "pending"),
    providerReference: nullableText(row["provider_reference"]),
    createdAt: text(row["created_at"]),
  };
}

export function mapWithdrawal(row: Record<string, unknown>): Withdrawal {
  return {
    id: text(row["id"]),
    amount: Number(row["amount"] ?? 0),
    phone: text(row["phone"]),
    status: text(row["status"], "submitted"),
    createdAt: text(row["created_at"]),
    paidAt: nullableText(row["paid_at"]),
  };
}
