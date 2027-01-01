import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowUpFromLine, CheckCircle2, LoaderCircle, ShieldAlert, Smartphone } from "lucide-react";
import { useEffect, useState } from "react";
import { AuthGate } from "@/components/account/AuthGate";
import { Notice } from "@/components/account/Notice";
import { StatusBadge } from "@/components/account/StatusBadge";
import { UserShell } from "@/components/account/UserShell";
import { dashboardKey, useDashboard } from "@/hooks/use-dashboard";
import { requestWithdrawal } from "@/lib/account.functions";
import { formatDate, formatMoney } from "@/lib/format";
import { MIN_WITHDRAWAL, isValidTanzanianPhone, validateWithdrawalAmount } from "@/lib/payment-rules";

export const Route = createFileRoute("/withdraw")({
  head: () => ({
    meta: [
      { title: "Withdrawal | AVIATOR CASH" },
      { name: "description", content: "Toa pesa kutoka kwenye salio lako. Akaunti inahitaji kuthibitishwa kabla ya withdrawal." },
      { property: "og:title", content: "Withdrawal | AVIATOR CASH" },
      { property: "og:description", content: "Toa pesa kutoka kwenye salio lako. Akaunti inahitaji kuthibitishwa kabla ya withdrawal." },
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
  const navigate = useNavigate();
  const submitWithdrawal = useServerFn(requestWithdrawal);
  const [amount, setAmount] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState("");
  const withdrawalMutation = useMutation({ mutationFn: submitWithdrawal });

  const dashboard = useDashboard(accessToken);
  const data = dashboard.data;
  const verified = Boolean(data?.profile.verifiedAt);

  useEffect(() => {
    if (data) setPhone((current) => current || data.profile.phone);
  }, [data]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!data) return;
    setMessage("");
    setSuccess("");
    if (!isValidTanzanianPhone(phone)) { setMessage("Andika namba sahihi ya simu, mfano 0712 345 678."); return; }
    const validation = validateWithdrawalAmount(Number(amount), data.profile.balance);
    if (validation) { setMessage(validation); return; }
    if (!verified) { await navigate({ to: "/verification" }); return; }
    try {
      const result = await withdrawalMutation.mutateAsync({ data: { accessToken, amount: Number(amount), phone } });
      if (!result.ok) {
        if (result.code === "verification_required") { await navigate({ to: "/verification" }); return; }
        setMessage(result.message);
        return;
      }
      setSuccess(result.message);
      setAmount("");
      await queryClient.invalidateQueries({ queryKey: dashboardKey(accessToken) });
    } catch {
      setMessage("Withdrawal haijawasilishwa. Jaribu tena.");
    }
  };

  const balance = data?.profile.balance;
  return (
    <UserShell title="Toa pesa">
      <div className="mx-auto max-w-xl space-y-5">
        {dashboard.error && <Notice message={dashboard.error instanceof Error ? dashboard.error.message : "Malipo hayajathibitishwa."} />}
        <section className="panel p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div><p className="text-xs text-muted-foreground">Salio lako</p><p className="mt-1 font-display text-3xl font-extrabold text-success">{balance === undefined ? "—" : formatMoney(balance)}</p></div>
            <span className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary"><ArrowUpFromLine className="size-5" /></span>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">Kiwango cha chini cha withdrawal ni {formatMoney(MIN_WITHDRAWAL)}. Unaweza kuendelea kucheza wakati wowote.</p>
        </section>

        <section className="panel p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold">Omba withdrawal</h2>
            {data && (verified
              ? <span className="flex items-center gap-1.5 text-xs font-bold text-success"><CheckCircle2 className="size-4" /> Imethibitishwa</span>
              : <span className="flex items-center gap-1.5 text-xs font-bold text-warning"><ShieldAlert className="size-4" /> Haijathibitishwa</span>)}
          </div>
          {data && !verified && <p className="mt-2 text-xs text-muted-foreground">Bonyeza Withdraw baada ya kujaza taarifa. Utafungua ukurasa wa verification ili kulipia fee kabla ya kutoa pesa.</p>}
          <form onSubmit={(event) => void submit(event)} className="mt-5 space-y-4" noValidate>
            <div>
              <label htmlFor="withdraw-amount" className="mb-1.5 block text-xs font-semibold">Kiasi cha kutoa (TZS)</label>
              <div className="flex gap-2">
                <input id="withdraw-amount" type="number" inputMode="decimal" required min={MIN_WITHDRAWAL} step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} className="field field-focus" placeholder={String(MIN_WITHDRAWAL)} />
                <button type="button" disabled={balance === undefined || balance <= 0} onClick={() => balance !== undefined && setAmount(String(Math.floor(balance * 100) / 100))} className="shrink-0 rounded-xl border border-border px-3 text-xs font-bold text-muted-foreground disabled:opacity-50">Salio lote</button>
              </div>
            </div>
            <div>
              <label htmlFor="withdraw-phone" className="mb-1.5 block text-xs font-semibold">Namba ya kupokea pesa</label>
              <div className="relative"><Smartphone className="pointer-events-none absolute left-3 top-3.5 size-4 text-muted-foreground" /><input id="withdraw-phone" type="tel" required value={phone} onChange={(event) => setPhone(event.target.value)} className="field field-focus pl-10" placeholder="0712 345 678" /></div>
            </div>
            {message && <Notice message={message} />}
            {success && <Notice message={success} tone="success" />}
            <button type="submit" disabled={withdrawalMutation.isPending || !data} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary text-sm font-bold text-primary-foreground disabled:opacity-50">{withdrawalMutation.isPending && <LoaderCircle className="size-4 animate-spin" />} {withdrawalMutation.isPending ? "Inawasilisha..." : "Withdraw"}</button>
          </form>
        </section>

        {data && data.withdrawals.length > 0 && <section className="panel p-5"><h2 className="text-sm font-bold">Historia ya withdrawal</h2><div className="mt-4 space-y-3">{data.withdrawals.map((withdrawal) => <div key={withdrawal.id} className="flex items-center justify-between gap-3 border-b border-border pb-3 last:border-0 last:pb-0"><div><p className="text-sm font-bold">{formatMoney(withdrawal.amount)}</p><p className="text-xs text-muted-foreground">{formatDate(withdrawal.createdAt)}</p></div><StatusBadge status={withdrawal.status} /></div>)}</div></section>}
        <Link to="/dashboard" className="block text-center text-sm font-semibold text-muted-foreground">Rudi Dashboard</Link>
      </div>

    </UserShell>
  );
}
