import { Link, useNavigate } from "@tanstack/react-router";
import { LayoutDashboard, LogOut, Plane, Plus, WalletCards } from "lucide-react";
import type { ReactNode } from "react";
import { getSupabase } from "@/lib/supabase";
import { BalanceChip } from "./BalanceChip";

const links = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/deposit", label: "Deposit", icon: Plus },
  { to: "/withdraw", label: "Withdraw", icon: WalletCards },
] as const;

export function UserShell({ title, children }: { title: string; children: ReactNode }) {
  const navigate = useNavigate();
  const signOut = async () => {
    await getSupabase()?.auth.signOut();
    void navigate({ to: "/login" });
  };
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-20 border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <Link to="/" className="flex min-w-0 items-center gap-2">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary"><Plane className="size-4" /></span>
            <span className="truncate font-display text-xl font-extrabold tracking-wide">AVIATOR <span className="text-primary">CASH</span></span>
          </Link>
          <div className="flex shrink-0 items-center gap-2">
            <BalanceChip />
            <button onClick={() => void signOut()} aria-label="Toka" className="flex shrink-0 items-center gap-2 rounded-xl border border-border px-3 py-2 text-xs font-semibold text-muted-foreground hover:text-foreground"><LogOut className="size-4" /><span className="hidden sm:inline">Toka</span></button>
          </div>
        </div>
        <nav className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-3 pb-2">
          {links.map(({ to, label, icon: Icon }) => <Link key={to} to={to} activeProps={{ className: "bg-primary/15 text-primary" }} inactiveProps={{ className: "text-muted-foreground" }} className="flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-xs font-bold"><Icon className="size-4" />{label}</Link>)}
          <Link to="/" className="ml-auto flex shrink-0 items-center rounded-lg px-3 py-2 text-xs font-bold text-muted-foreground">Mchezo</Link>
        </nav>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6 sm:py-8">
        <h1 className="font-display text-3xl font-extrabold sm:text-4xl">{title}</h1>
        <div className="mt-6">{children}</div>
      </main>
    </div>
  );
}
