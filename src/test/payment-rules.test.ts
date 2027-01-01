import { describe, expect, it } from "vitest";
import {
  emailFromPhone,
  isValidTanzanianPhone,
  MIN_DEPOSIT,
  MIN_WITHDRAWAL,
  normalizePhone,
  validateDepositAmount,
  validateWithdrawalAmount,
} from "@/lib/payment-rules";

describe("AVIATOR CASH payment rules", () => {
  it("rejects a deposit below TZS 15,000", () => {
    expect(validateDepositAmount(MIN_DEPOSIT - 1)).toContain("15,000");
    expect(validateDepositAmount(MIN_DEPOSIT)).toBeNull();
  });

  it("requires TZS 300,000 for balance and withdrawal amount", () => {
    expect(validateWithdrawalAmount(MIN_WITHDRAWAL, MIN_WITHDRAWAL - 1)).toContain("300,000");
    expect(validateWithdrawalAmount(MIN_WITHDRAWAL - 1, MIN_WITHDRAWAL)).toContain("300,000");
    expect(validateWithdrawalAmount(MIN_WITHDRAWAL, MIN_WITHDRAWAL)).toBeNull();
  });

  it("rejects a withdrawal above the available balance", () => {
    expect(validateWithdrawalAmount(400_000, 350_000)).toContain("salio");
  });

  it("normalizes a local Tanzanian phone number for auth and payments", () => {
    expect(normalizePhone("0712 345 678")).toBe("255712345678");
    expect(isValidTanzanianPhone("0712 345 678")).toBe(true);
    expect(emailFromPhone("0712 345 678")).toBe("255712345678@phone.aviatorcash.local");
  });
});
