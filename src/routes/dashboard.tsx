import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowDownToLine, ArrowUpFromLine, CheckCircle2, LoaderCircle, RefreshCw, ShieldCheck } from "lucide-react";
import { AuthGate } from "@/components/account/AuthGate";
import { EmptyState } from "@/components/account/EmptyState";
import { Notice } from "@/components/account/Notice";
import { StatusBadge } from "@/components/account/StatusBadge";
import { UserShell } from "@/components/account/UserShell";
import { getDashboard } from "@/lib/account.functions";
import type { DashboardData } from "@/lib/account.types";
import { checkPendingPayments } from "@/lib/payment-status.functions";
import { formatDate, formatMoney } from "@/lib/format";
import { MIN_WITHDRAWAL } from "@/lib/payment-rules";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard | AVIATOR CASH" },
      { name: "description", content: "Angalia salio, malipo na withdrawal za akaunti yako." },
      { property: "og:title", content: "Dashboard | AVIATOR CASH" },
      { property: "og:description", content: "Angalia salio, malipo na withdrawal za akaunti yako." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: DashboardPage,
});

function DashboardPage() {
  return <AuthGate>{(accessToken) => <DashboardContent accessToken={accessToken} />}</AuthGate>;
}

function DashboardContent({ accessToken }: { accessToken: string }) {
  const fetchDashboard = useServerFn(getDashboard);
  const checkPayments = useServerFn(checkPendingPayments);
  const query = useQuery({
    queryKey: ["dashboard", accessToken],
    queryFn: async () => { try { await checkPayments({ data: { accessToken } }); } catch { /* Provider failure must not hide confirmed account data. */ } return fetchDashboard({ data: { accessToken } }); },
    refetchInterval: 15000,
  });
  return (
    <UserShell title="Dashboard">
      {query.isPending && <div className="flex justify-center py-16"><LoaderCircle className="size-8 animate-spin text-primary" /></div>}
      {query.error && <Notice message="Imeshindikana kupata taarifa za akaunti. Jaribu kufungua tena." />}
      {query.data && <DashboardView data={query.data} refreshing={query.isFetching} onRefresh={() => void query.refetch()} />}
    </UserShell>
  );
}

function DashboardView({ data, refreshing, onRefresh }: { data: DashboardData; refreshing: boolean; onRefresh: () => void }) {
  const { profile, payments, withdrawals, verificationFee } = data;
  const progress = Math.min(100, (profile.balance / MIN_WITHDRAWAL) * 100);
  return (
    <div className="space-y-6">
      <section className="panel relative overflow-hidden p-5 sm:p-7">
        <div className="absolute -right-10 -top-16 size-48 rounded-full bg-primary/10 blur-3xl" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold text-muted-foreground">Salio lako</p>
            <p className="mt-2 font-display text-4xl font-extrabold tracking-tight text-success sm:text-5xl">{formatMoney(profile.balance)}</p>
            <p className="mt-2 text-sm text-muted-foreground">{profile.fullName} · {profile.phone}</p>
          </div>
          <button onClick={onRefresh} className="flex w-fit items-center gap-2 rounded-xl border border-border px-3 py-2 text-xs font-bold text-muted-foreground"><RefreshCw className={`size-4 ${refreshing ? "animate-spin" : ""}`} /> Refresh</button>
        </div>
        <div className="relative mt-6 flex flex-col gap-3 sm:flex-row">
          <Link to="/deposit" className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-success text-sm font-bold text-success-foreground"><ArrowDownToLine className="size-4" /> Deposit</Link>
          <Link to="/withdraw" className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-primary text-sm font-bold text-primary-foreground"><ArrowUpFromLine className="size-4" /> Withdraw</Link>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        <div className="panel p-4"><div className="flex items-center gap-2 text-sm font-bold"><ShieldCheck className="size-4 text-primary" /> Verification</div><div className="mt-3">{profile.verifiedAt ? <StatusBadge status="verified" /> : profile.balance >= MIN_WITHDRAWAL ? <StatusBadge status="pending" /> : <p className="text-xs text-muted-foreground">Haihitajiki bado</p>}</div><p className="mt-2 text-xs text-muted-foreground">{profile.verifiedAt ? "Akaunti yako imethibitishwa." : profile.balance >= MIN_WITHDRAWAL ? `Fee: ${formatMoney(verificationFee)} wakati wa withdrawal.` : "Utalipia verification tu unapohitaji withdrawal."}</p></div>
        <div className="panel p-4"><p className="text-xs text-muted-foreground">Malipo uliyofanya</p><p className="mt-2 font-display text-3xl font-bold">{payments.length}</p></div>
        <div className="panel p-4"><p className="text-xs text-muted-foreground">Withdrawals</p><p className="mt-2 font-display text-3xl font-bold">{withdrawals.length}</p></div>
      </section>

      <section className="panel p-5">
        <div className="flex items-center justify-between gap-3"><div><h2 className="text-sm font-bold">Kufikia withdrawal</h2><p className="mt-1 text-xs text-muted-foreground">Minimum: {formatMoney(MIN_WITHDRAWAL)}</p></div><p className="text-sm font-bold text-primary">{Math.round(progress)}%</p></div>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-surface"><div className="h-full rounded-full bg-primary transition-all" style={{ width: `${progress}%` }} /></div>
        {profile.balance >= MIN_WITHDRAWAL && !profile.verifiedAt && <p className="mt-3 text-xs text-warning">Salio limefika. Lipia verification fee kabla ya kuwasilisha withdrawal.</p>}
        {profile.verifiedAt && <p className="mt-3 flex items-center gap-1.5 text-xs text-success"><CheckCircle2 className="size-4" /> Uko tayari kuwasilisha withdrawal.</p>}
      </section>

      <section className="grid gap-5 lg:grid-cols-2">
        <div className="panel p-5"><h2 className="text-sm font-bold">Malipo ya hivi karibuni</h2><div className="mt-4 space-y-3">{payments.length === 0 ? <EmptyState>Huna malipo bado.</EmptyState> : payments.slice(0, 6).map((payment) => <div key={payment.id} className="flex items-center justify-between gap-3 border-b border-border pb-3 last:border-0 last:pb-0"><div className="min-w-0"><p className="text-sm font-semibold capitalize">{payment.kind}</p><p className="truncate text-xs text-muted-foreground">{payment.reference} · {formatDate(payment.createdAt)}</p></div><div className="shrink-0 text-right"><p className="text-sm font-bold">{formatMoney(payment.amount)}</p><StatusBadge status={payment.status} /></div></div>)}</div></div>
        <div className="panel p-5"><h2 className="text-sm font-bold">Withdrawal za hivi karibuni</h2><div className="mt-4 space-y-3">{withdrawals.length === 0 ? <EmptyState>Huna withdrawal bado.</EmptyState> : withdrawals.slice(0, 6).map((withdrawal) => <div key={withdrawal.id} className="flex items-center justify-between gap-3 border-b border-border pb-3 last:border-0 last:pb-0"><div><p className="text-sm font-semibold">{formatMoney(withdrawal.amount)}</p><p className="text-xs text-muted-foreground">{formatDate(withdrawal.createdAt)}</p></div><StatusBadge status={withdrawal.status} /></div>)}</div></div>
      </section>
    </div>
  );
}
