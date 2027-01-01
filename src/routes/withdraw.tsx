import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowUpFromLine, CheckCircle2, LoaderCircle, ShieldCheck, Smartphone } from "lucide-react";
import { useEffect, useState } from "react";
import { AuthGate } from "@/components/account/AuthGate";
import { Notice } from "@/components/account/Notice";
import { StatusBadge } from "@/components/account/StatusBadge";
import { UserShell } from "@/components/account/UserShell";
import { getDashboard, initiatePayment, requestWithdrawal } from "@/lib/account.functions";
import { checkPendingPayments } from "@/lib/payment-status.functions";
import { formatDate, formatMoney } from "@/lib/format";
import { MIN_WITHDRAWAL, validateWithdrawalAmount } from "@/lib/payment-rules";

export const Route = createFileRoute("/withdraw")({
  head: () => ({
    meta: [
      { title: "Withdrawal | AVIATOR CASH" },
      { name: "description", content: "Wasilisha withdrawal baada ya kufikia TZS 300,000 na kuthibitisha akaunti." },
      { property: "og:title", content: "Withdrawal | AVIATOR CASH" },
      { property: "og:description", content: "Wasilisha withdrawal baada ya kufikia TZS 300,000 na kuthibitisha akaunti." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: WithdrawPage,
});

function WithdrawPage() {
  return <AuthGate>{(accessToken) => <WithdrawContent accessToken={accessToken} />}</AuthGate>;
}

function WithdrawContent({ accessToken }: { accessToken: string }) {
  const queryClient = useQueryClient();
  const fetchDashboard = useServerFn(getDashboard);
  const checkPayments = useServerFn(checkPendingPayments);
  const startPayment = useServerFn(initiatePayment);
  const submitWithdrawal = useServerFn(requestWithdrawal);
  const dashboard = useQuery({ queryKey: ["dashboard", accessToken], queryFn: async () => { try { await checkPayments({ data: { accessToken } }); } catch { /* Provider failure must not hide confirmed account data. */ } return fetchDashboard({ data: { accessToken } }); }, refetchInterval: 15000 });
  const [amount, setAmount] = useState(String(MIN_WITHDRAWAL));
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState("");
  const verificationMutation = useMutation({ mutationFn: startPayment });
  const withdrawalMutation = useMutation({ mutationFn: submitWithdrawal });

  useEffect(() => {
    if (dashboard.data && !phone) setPhone(dashboard.data.profile.phone);
  }, [dashboard.data, phone]);

  const payVerification = async () => {
    if (!dashboard.data) return;
    setMessage("");
    setSuccess("");
    try {
      const result = await verificationMutation.mutateAsync({ data: { accessToken, kind: "verification", phone } });
      if (!result.ok) { setMessage(result.message); return; }
      setSuccess("Push ya verification fee imetumwa. Baada ya malipo kukamilika, withdrawal itafunguka.");
      await queryClient.invalidateQueries({ queryKey: ["dashboard", accessToken] });
    } catch {
      setMessage("Verification fee haijaanzishwa. Jaribu tena.");
    }
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!dashboard.data) return;
    setMessage("");
    setSuccess("");
    const validation = validateWithdrawalAmount(Number(amount), dashboard.data.profile.balance);
    if (validation) { setMessage(validation); return; }
    try {
      const result = await withdrawalMutation.mutateAsync({ data: { accessToken, amount: Number(amount), phone } });
      if (!result.ok) { setMessage(result.message); return; }
      setSuccess(result.message);
      await queryClient.invalidateQueries({ queryKey: ["dashboard", accessToken] });
    } catch {
      setMessage("Withdrawal haijawasilishwa. Jaribu tena.");
    }
  };

  const profile = dashboard.data?.profile;
  const verificationFee = dashboard.data?.verificationFee ?? 0;
  return (
    <UserShell title="Toa pesa">
      <div className="mx-auto max-w-xl space-y-5">
        {dashboard.error && <Notice message={dashboard.error instanceof Error ? dashboard.error.message : "Malipo hayajathibitishwa."} />}
        <button onClick={() => void dashboard.refetch()} disabled={dashboard.isFetching} className="text-sm font-semibold text-muted-foreground">Kagua malipo sasa</button>
        <section className="panel p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3"><div><p className="text-xs text-muted-foreground">Salio linalopatikana</p><p className="mt-1 font-display text-3xl font-extrabold text-success">{profile ? formatMoney(profile.balance) : "—"}</p></div><span className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary"><ArrowUpFromLine className="size-5" /></span></div>
          <p className="mt-3 text-xs text-muted-foreground">Minimum balance na withdrawal ni {formatMoney(MIN_WITHDRAWAL)}.</p>
        </section>

        {profile && profile.balance < MIN_WITHDRAWAL && <Notice message={`Salio lako halijafikia ${formatMoney(MIN_WITHDRAWAL)}. Endelea kujua kiasi unachohitaji.`} tone="info" />}

        {profile && profile.balance >= MIN_WITHDRAWAL && !profile.verifiedAt && (
          <section className="panel border-warning/30 p-5 sm:p-6">
            <div className="flex items-start gap-3"><span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-warning/10 text-warning"><ShieldCheck className="size-5" /></span><div><h2 className="text-lg font-bold">Thibitisha akaunti yako</h2><p className="mt-1 text-sm text-muted-foreground">Unatakiwa Kulipia Verification Fee kuweza kutoa Pesa Zako, Malipo ni Mara Moja Kamilisha Malipo Sasa.</p></div></div>
            <div className="mt-5 rounded-xl bg-surface p-4"><p className="text-xs text-muted-foreground">Verification fee</p><p className="mt-1 font-display text-3xl font-extrabold text-warning">{formatMoney(verificationFee)}</p></div>
            <div className="mt-4"><label htmlFor="verification-phone" className="mb-1.5 block text-xs font-semibold">Namba ya simu</label><div className="relative"><Smartphone className="pointer-events-none absolute left-3 top-3.5 size-4 text-muted-foreground" /><input id="verification-phone" type="tel" required value={phone} onChange={(event) => setPhone(event.target.value)} className="field field-focus pl-10" placeholder="0712 345 678" /></div></div>
            {message && <div className="mt-4"><Notice message={message} /></div>}
            {success && <div className="mt-4"><Notice message={success} tone="success" /></div>}
            <button onClick={() => void payVerification()} disabled={verificationMutation.isPending || verificationFee <= 0 || !phone} className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-warning text-sm font-bold text-warning-foreground disabled:opacity-50">{verificationMutation.isPending && <LoaderCircle className="size-4 animate-spin" />} {verificationFee <= 0 ? "Admin hajaweka fee" : "Lipa verification fee"}</button>
          </section>
        )}

        {profile?.verifiedAt && (
          <section className="panel p-5 sm:p-6">
            <div className="flex items-center gap-2 text-sm font-bold text-success"><CheckCircle2 className="size-5" /> Akaunti imethibitishwa</div>
            <form onSubmit={(event) => void submit(event)} className="mt-5 space-y-4">
              <div><label htmlFor="withdraw-amount" className="mb-1.5 block text-xs font-semibold">Kiasi cha kutoa (TZS)</label><input id="withdraw-amount" type="number" required min={MIN_WITHDRAWAL} step={500} value={amount} onChange={(event) => setAmount(event.target.value)} className="field field-focus" /></div>
              <div><label htmlFor="withdraw-phone" className="mb-1.5 block text-xs font-semibold">Namba ya kupokea pesa</label><input id="withdraw-phone" type="tel" required value={phone} onChange={(event) => setPhone(event.target.value)} className="field field-focus" placeholder="0712 345 678" /></div>
              {message && <Notice message={message} />}
              {success && <Notice message={success} tone="success" />}
              <button type="submit" disabled={withdrawalMutation.isPending || profile.balance < MIN_WITHDRAWAL} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary text-sm font-bold text-primary-foreground disabled:opacity-50">{withdrawalMutation.isPending && <LoaderCircle className="size-4 animate-spin" />} {withdrawalMutation.isPending ? "Inawasilisha..." : "Wasilisha withdrawal"}</button>
            </form>
          </section>
        )}

        {dashboard.data && dashboard.data.withdrawals.length > 0 && <section className="panel p-5"><h2 className="text-sm font-bold">Historia ya withdrawal</h2><div className="mt-4 space-y-3">{dashboard.data.withdrawals.map((withdrawal) => <div key={withdrawal.id} className="flex items-center justify-between gap-3 border-b border-border pb-3 last:border-0 last:pb-0"><div><p className="text-sm font-bold">{formatMoney(withdrawal.amount)}</p><p className="text-xs text-muted-foreground">{formatDate(withdrawal.createdAt)}</p></div><StatusBadge status={withdrawal.status} /></div>)}</div></section>}
        <Link to="/dashboard" className="block text-center text-sm font-semibold text-muted-foreground">Rudi Dashboard</Link>
      </div>
    </UserShell>
  );
}
