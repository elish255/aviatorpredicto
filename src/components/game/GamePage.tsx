import { useQuery } from "@tanstack/react-query";
import { Link, Navigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { LoaderCircle } from "lucide-react";
import { AuthGate } from "@/components/account/AuthGate";
import { AuthLayout } from "@/components/account/AuthLayout";
import { Notice } from "@/components/account/Notice";
import { prepareGame } from "@/lib/game-access.functions";

export function GamePage() {
  return <AuthGate redirectTo="/register">{(accessToken) => <GameContent key={accessToken} accessToken={accessToken} />}</AuthGate>;
}

function GameContent({ accessToken }: { accessToken: string }) {
  const authorize = useServerFn(prepareGame);
  const access = useQuery({
    queryKey: ["game-access", accessToken],
    queryFn: () => authorize({ data: { accessToken } }),
    retry: false,
    gcTime: 0,
    refetchOnMount: "always",
  });
  if (access.isPending || access.isFetching) return <main className="flex min-h-screen items-center justify-center"><LoaderCircle aria-label="Inakagua akaunti" className="size-8 animate-spin text-primary" /></main>;
  if (access.error || access.data === "suspended") {
    return <AuthLayout title="Mchezo haujafunguliwa" subtitle="Akaunti lazima iwe active na deposit iwe imethibitishwa.">
      <Notice message={access.data === "suspended" ? "Akaunti yako imesitishwa. Wasiliana na admin." : "Imeshindikana kuthibitisha akaunti au deposit. Jaribu tena."} />
      <button onClick={() => void access.refetch()} className="mt-4 block text-primary">Jaribu tena</button>
      <Link to="/login" className="mt-4 block text-primary">Ingia tena</Link>
      <Link to="/dashboard" className="mt-4 block text-primary">Dashboard</Link>
    </AuthLayout>;
  }
  if (access.data === "deposit-required") return <Navigate to="/deposit" replace />;
  return <Navigate to="/api/game" reloadDocument replace />;
}
