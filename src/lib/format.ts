export function formatMoney(amount: number): string {
  return `TZS ${(Number.isFinite(amount) ? amount : 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("sw-TZ", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}
