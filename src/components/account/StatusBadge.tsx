export function StatusBadge({ status }: { status: string }) {
  const normalized = status.toLowerCase();
  const className = normalized === "success" || normalized === "paid" || normalized === "active"
    ? "bg-success/10 text-success"
    : normalized === "failed" || normalized === "rejected" || normalized === "suspended"
      ? "bg-destructive/10 text-destructive"
      : "bg-warning/10 text-warning";
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold capitalize ${className}`}>{status}</span>;
}
