import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { LoaderCircle, ShieldCheck, Smartphone } from "lucide-react";
import { useEffect, useState } from "react";
import { AuthGate } from "@/components/account/AuthGate";
import { Notice } from "@/components/account/Notice";
import { UserShell } from "@/components/account/UserShell";
import { dashboardKey, useDashboard } from "@/hooks/use-dashboard";
import { initiatePayment } from "@/lib/account.functions";
import { formatMoney } from "@/lib/format";
import { isValidTanzanianPhone } from "@/lib/payment-rules";
import { pendingPaymentStatuses } from "@/lib/site-settings";

export const Route = createFileRoute("/verification")({
  head: () => ({ meta: [
    { title: "Verification ya withdrawal | AVIATOR CASH" },
    { name: "description", content: "Lipia verification fee ya akaunti kabla ya kuwasilisha withdrawal." },
    { property: "og:title", content: "Verification ya withdrawal | AVIATOR CASH" },
    { property: "og:description", content: "Thibitisha akaunti yako ili kuendelea na withdrawal." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: VerificationPage,
});

function VerificationPage() {
  return <AuthGate>{(accessToken) => <VerificationContent accessToken={accessToken} />}</AuthGate>;
}

function VerificationContent({ accessToken }: { accessToken: string }) {
  const queryClient = useQueryClient();
  const startPayment = useServerFn(initiatePayment);
  const mutation = useMutation({ mutationFn: startPayment });
  const dashboard = useDashboard(accessToken, 4000);
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const data = dashboard.data;
  const verified = Boolean(data?.profile.verifiedAt);
  const fee = data?.verificationFee ?? 0;
  const pending = Boolean(data?.payments.some((payment) => payment.kind === "verification" && pendingPaymentStatuses.includes(payment.status)));

  useEffect(() => {
    if (data) setPhone((current) => current || data.profile.phone);
  }, [data]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!data || verified || pending || mutation.isPending || fee <= 0) return;
    setMessage("");
    if (!isValidTanzanianPhone(phone)) { setMessage("Andika namba sahihi ya simu, mfano 0712 345 678."); return; }
    try {
      const result = await mutation.mutateAsync({ data: { accessToken, kind: "verification", phone } });
      setMessage(result.message);
      await queryClient.invalidateQueries({ queryKey: dashboardKey(accessToken) });
    } catch { setMessage("Verification fee haijaanzishwa. Jaribu tena."); }
  };

  return <UserShell title="Verification ya withdrawal">
    <div className="mx-auto max-w-xl space-y-5">
      {dashboard.isPending && <div className="flex justify-center py-8"><LoaderCircle className="size-8 animate-spin text-primary" /></div>}
      {dashboard.error && <Notice message="Taarifa za akaunti hazijapatikana. Jaribu kufungua tena." />}
      {data && <section className="panel p-5 sm:p-6">
        <div className="flex items-center gap-3"><ShieldCheck className="size-6 text-warning" /><h2 className="text-lg font-bold">Thibitisha akaunti yako</h2></div>
        {verified ? <div className="mt-5 space-y-4">
          <Notice tone="success" message="Akaunti yako imethibitishwa. Rudi Withdrawal kuwasilisha ombi lako." />
          <Link to="/withdraw" className="flex h-12 items-center justify-center rounded-xl bg-primary text-sm font-bold text-primary-foreground">Endelea na withdrawal</Link>
        </div> : <>
          <p className="mt-3 text-sm text-muted-foreground">Kabla ya kuwasilisha withdrawal, lipia verification fee inayowekwa na admin. Malipo yakithibitishwa na SplashPay au admin, utaweza kuendelea na withdrawal.</p>
          <div className="mt-5 rounded-xl bg-surface p-4"><p className="text-xs text-muted-foreground">Verification fee</p><p className="mt-1 font-display text-3xl font-extrabold text-warning">{formatMoney(fee)}</p></div>
          <form onSubmit={(event) => void submit(event)} className="mt-5 space-y-4" noValidate>
            <label htmlFor="verification-phone" className="block text-xs font-semibold">Namba ya simu ya malipo</label>
            <div className="relative"><Smartphone className="pointer-events-none absolute left-3 top-3.5 size-4 text-muted-foreground" /><input id="verification-phone" type="tel" required value={phone} onChange={(event) => setPhone(event.target.value)} className="field field-focus pl-10" placeholder="0712 345 678" /></div>
            {pending && <Notice tone="info" message="Malipo ya verification yanasubiri. Thibitisha kwenye simu yako; tunakagua hali ya malipo." />}
            {message && <Notice message={message} tone={pending ? "info" : "error"} />}
            <button disabled={mutation.isPending || pending || fee <= 0 || !phone} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-warning text-sm font-bold text-warning-foreground disabled:opacity-50">
              {(mutation.isPending || pending) && <LoaderCircle className="size-4 animate-spin" />}
              {fee <= 0 ? "Admin hajaweka fee" : pending ? "Inasubiri malipo..." : mutation.isPending ? "Inatuma push..." : "Lipa verification fee"}
            </button>
          </form>
        </>}
      </section>}
      <Link to="/withdraw" className="block text-center text-sm font-semibold text-muted-foreground">Rudi Withdrawal</Link>
    </div>
  </UserShell>;
}