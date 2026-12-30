export const MIN_DEPOSIT = 15_000;
export const MIN_WITHDRAWAL = 300_000;

export function normalizePhone(input: string): string {
  const digits = input.replace(/\D/g, "");
  if (digits.startsWith("0") && digits.length === 10) {
    return `255${digits.slice(1)}`;
  }
  return digits;
}

export function isValidTanzanianPhone(input: string): boolean {
  return /^255\d{9}$/.test(normalizePhone(input));
}

export function emailFromPhone(phone: string): string {
  return `${normalizePhone(phone)}@phone.aviatorcash.local`;
}

export function validateDepositAmount(amount: number): string | null {
  if (!Number.isFinite(amount) || amount < MIN_DEPOSIT) {
    return `Kiasi cha deposit lazima kiwe angalau TZS ${MIN_DEPOSIT.toLocaleString("en-US")}.`;
  }
  if (amount > 50_000_000) {
    return "Kiasi cha deposit kimezidi TZS 50,000,000.";
  }
  return null;
}

export function validateWithdrawalAmount(amount: number, balance: number): string | null {
  if (balance < MIN_WITHDRAWAL) {
    return `Salio lako lazima lifikishe angalau TZS ${MIN_WITHDRAWAL.toLocaleString("en-US")} kabla ya withdrawal.`;
  }
  if (!Number.isFinite(amount) || amount < MIN_WITHDRAWAL) {
    return `Kiasi cha withdrawal lazima kiwe angalau TZS ${MIN_WITHDRAWAL.toLocaleString("en-US")}.`;
  }
  if (amount > balance) {
    return "Kiasi unachotaka kutoa kimezidi salio lako.";
  }
  return null;
}
