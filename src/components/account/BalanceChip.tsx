import { Link } from "@tanstack/react-router";
import { Wallet } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useDashboard } from "@/hooks/use-dashboard";
import { formatMoney } from "@/lib/format";

export function BalanceChip() {
  const { session } = useAuth();
  const dashboard = useDashboard(session?.access_token);
  const balance = dashboard.data?.profile.balance;
  return (
    <Link to="/dashboard" aria-label="Salio la wallet" className="flex shrink-0 items-center gap-1.5 rounded-xl border border-border bg-surface px-2.5 py-2 text-xs font-bold text-success">
      <Wallet className="size-4" />
      <span className="whitespace-nowrap">{balance === undefined ? "—" : formatMoney(balance)}</span>
    </Link>
  );
}
