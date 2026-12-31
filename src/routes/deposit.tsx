import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowDownToLine, LoaderCircle, Smartphone } from "lucide-react";
import { useEffect, useState } from "react";
import { AuthGate } from "@/components/account/AuthGate";
import { Notice } from "@/components/account/Notice";
import { UserShell } from "@/components/account/UserShell";
import { getDashboard, initiatePayment } from "@/lib/account.functions";
import { checkPendingPayments } from "@/lib/payment-status.functions";
import { formatMoney } from "@/lib/format";
import { MIN_DEPOSIT } from "@/lib/payment-rules";

export const Route = createFileRoute("/deposit")({
  head: () => ({
    meta: [
      { title: "Deposit | AVIATOR CASH" },
      { name: "description", content: "Weka pesa kwenye wallet yako kwa SplashPay mobile money." },
      { property: "og:title", content: "Deposit | AVIATOR CASH" },
      { property: "og:description", content: "Weka pesa kwenye wallet yako kwa SplashPay mobile money." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: DepositPage,
});

function DepositPage() {
  return <AuthGate>{(accessToken) => <DepositContent accessToken={accessToken} />}</AuthGate>;
}

function DepositContent({ accessToken }: { accessToken: string }) {
  const queryClient = useQueryClient();
  const fetchDashboard = useServerFn(getDashboard);
  const checkPayments = useServerFn(checkPendingPayments);
  const startPayment = useServerFn(initiatePayment);
  const dashboard = useQuery({ queryKey: ["dashboard", accessToken], queryFn: async () => { try { await checkPayments({ data: { accessToken } }); } catch { /* Provider failure must not hide confirmed account data. */ } return fetchDashboard({ data: { accessToken } }); }, refetchInterval: 15000 });
  const [amount, setAmount] = useState(String(MIN_DEPOSIT));
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState("");
  const mutation = useMutation({ mutationFn: startPayment });

  useEffect(() => {
    if (dashboard.data && !phone) setPhone(dashboard.data.profile.phone);
  }, [dashboard.data, phone]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setMessage("");
    setSuccess("");
    try {
      const result = await mutation.mutateAsync({ data: { accessToken, kind: "deposit", amount: Number(amount), phone } });
      if (!result.ok) { setMessage(result.message); return; }
      setSuccess(`${result.message}${result.reference ? ` Reference: ${result.reference}` : ""}`);
      await queryClient.invalidateQueries({ queryKey: ["dashboard", accessToken] });
    } catch {
      setMessage("Malipo hayajaanzishwa. Angalia taarifa kisha jaribu tena.");
    }
  };

  return (
    <UserShell title="Weka pesa">
      <div className="mx-auto max-w-xl space-y-5">
        {dashboard.error && <Notice message={dashboard.error instanceof Error ? dashboard.error.message : "Malipo hayajathibitishwa."} />}
        <button onClick={() => void dashboard.refetch()} disabled={dashboard.isFetching} className="text-sm font-semibold text-muted-foreground">Kagua malipo sasa</button>
        <section className="panel p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3"><div><p className="text-xs text-muted-foreground">Salio la sasa</p><p className="mt-1 font-display text-3xl font-extrabold text-success">{dashboard.data ? formatMoney(dashboard.data.profile.balance) : "—"}</p></div><span className="flex size-11 items-center justify-center rounded-xl bg-success/10 text-success"><ArrowDownToLine className="size-5" /></span></div>
        </section>
        <section className="panel p-5 sm:p-6">
          <h2 className="text-lg font-bold">Lipa kwa mobile money</h2>
          <p className="mt-1 text-sm text-muted-foreground">Weka namba ya simu. SplashPay itakutumia push ya kuthibitisha malipo.</p>
          <form onSubmit={(event) => void submit(event)} className="mt-6 space-y-4">
            <div><label htmlFor="deposit-amount" className="mb-1.5 block text-xs font-semibold">Kiasi (TZS)</label><input id="deposit-amount" type="number" required min={MIN_DEPOSIT} max={50000000} step={500} value={amount} onChange={(event) => setAmount(event.target.value)} className="field field-focus" /><p className="mt-1.5 text-xs text-muted-foreground">Minimum ni {formatMoney(MIN_DEPOSIT)}.</p></div>
            <div><label htmlFor="deposit-phone" className="mb-1.5 block text-xs font-semibold">Namba ya simu</label><div className="relative"><Smartphone className="pointer-events-none absolute left-3 top-3.5 size-4 text-muted-foreground" /><input id="deposit-phone" type="tel" required value={phone} onChange={(event) => setPhone(event.target.value)} className="field field-focus pl-10" placeholder="0712 345 678" /></div></div>
            {message && <Notice message={message} />}
            {success && <Notice message={success} tone="success" />}
            <button type="submit" disabled={mutation.isPending || !dashboard.data} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-success text-sm font-bold text-success-foreground disabled:opacity-60">{mutation.isPending && <LoaderCircle className="size-4 animate-spin" />} {mutation.isPending ? "Inatuma push..." : "Lipa sasa"}</button>
          </form>
          <p className="mt-4 text-xs leading-relaxed text-muted-foreground">Salio litaongezwa baada ya SplashPay kuthibitisha malipo, au admin kuthibitisha malipo yaliyopokelewa kwa Paid. Ukurasa ukiwa wazi, tunakagua malipo kila sekunde 15. Ukifunga, fungua Deposit au Dashboard tena ili kusasisha salio.</p>
        </section>
        <Link to="/dashboard" className="block text-center text-sm font-semibold text-muted-foreground">Rudi Dashboard</Link>
      </div>
    </UserShell>
  );
}
