import { Link, Navigate } from "@tanstack/react-router";
import { AlertCircle, LoaderCircle, LogIn, Settings2 } from "lucide-react";
import type { ReactNode } from "react";
import { useAuth } from "@/hooks/use-auth";
import { AuthLayout } from "./AuthLayout";

export function AuthGate({ children, redirectTo }: { children: (accessToken: string) => ReactNode; redirectTo?: "/register" | "/login" }) {
  const { session, loading, isConfigured } = useAuth();
  if (!isConfigured) {
    return (
      <AuthLayout title="Supabase haijaunganishwa" subtitle="Weka environment variables za Supabase ili akaunti na wallet zianze kufanya kazi.">
        <div className="rounded-xl border border-warning/30 bg-warning/10 p-4 text-sm text-warning">
          <div className="flex gap-3"><Settings2 className="mt-0.5 size-5 shrink-0" /><p>Hakuna data ya kweli inayohifadhiwa bila Supabase. Fuata maelekezo kwenye README.</p></div>
        </div>
      </AuthLayout>
    );
  }
  if (loading) {
    return <main className="flex min-h-screen items-center justify-center bg-background"><LoaderCircle className="size-8 animate-spin text-primary" /></main>;
  }
  if (!session) {
    if (redirectTo) return <Navigate to={redirectTo} replace />;
    return (
      <AuthLayout title="Ingia kwenye akaunti" subtitle="Sehemu hii inahitaji akaunti ya AVIATOR CASH.">
        <div className="space-y-4">
          <div className="flex gap-3 rounded-xl bg-surface p-4 text-sm text-muted-foreground"><AlertCircle className="size-5 shrink-0 text-primary" /><p>Ingia au fungua akaunti ili kuendelea.</p></div>
          <Link to="/login" className="flex h-12 items-center justify-center gap-2 rounded-xl bg-primary text-sm font-bold text-primary-foreground"><LogIn className="size-4" /> Ingia</Link>
          <Link to="/register" className="flex h-12 items-center justify-center rounded-xl border border-border text-sm font-bold">Fungua akaunti</Link>
        </div>
      </AuthLayout>
    );
  }
  return children(session.access_token);
}
