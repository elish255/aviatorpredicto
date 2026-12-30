import { Link, useNavigate } from "@tanstack/react-router";
import { LogOut, Plane } from "lucide-react";
import type { ReactNode } from "react";
import { getSupabase } from "@/lib/supabase";

const tabs = [
  ["overview", "Overview"],
  ["users", "Users"],
  ["payments", "Payments"],
  ["withdrawals", "Withdrawals"],
  ["settings", "Settings"],
] as const;

export function AdminShell({ currentTab, children }: { currentTab: string; children: ReactNode }) {
  const navigate = useNavigate();
  const signOut = async () => {
    await getSupabase()?.auth.signOut();
    void navigate({ to: "/login" });
  };
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-20 border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
          <Link to="/admin" search={{ tab: "overview" }} className="flex items-center gap-2"><span className="flex size-9 items-center justify-center rounded-xl bg-primary/15 text-primary"><Plane className="size-4" /></span><span className="font-display text-xl font-extrabold">AVIATOR <span className="text-primary">ADMIN</span></span></Link>
          <div className="flex items-center gap-2"><Link to="/" className="hidden rounded-xl border border-border px-3 py-2 text-xs font-semibold text-muted-foreground sm:block">User site</Link><button onClick={() => void signOut()} className="flex items-center gap-2 rounded-xl border border-border px-3 py-2 text-xs font-semibold text-muted-foreground"><LogOut className="size-4" /><span className="hidden sm:inline">Toka</span></button></div>
        </div>
        <nav className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-3 pb-2">{tabs.map(([value, label]) => <Link key={value} to="/admin" search={{ tab: value }} className={`shrink-0 rounded-lg px-3 py-2 text-xs font-bold ${currentTab === value ? "bg-primary/15 text-primary" : "text-muted-foreground"}`}>{label}</Link>)}</nav>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6 sm:py-8"><h1 className="font-display text-3xl font-extrabold sm:text-4xl">Admin Panel</h1><div className="mt-6">{children}</div></main>
    </div>
  );
}
