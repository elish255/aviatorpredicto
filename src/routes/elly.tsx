import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { LoaderCircle, Settings2, Users, WalletCards } from "lucide-react";
import { useState } from "react";
import { AuthGate } from "@/components/account/AuthGate";
import { Notice } from "@/components/account/Notice";
import { AdminShell } from "@/components/admin/AdminShell";
import { PaymentsTable, UsersTable, WithdrawalsTable } from "@/components/admin/AdminTables";
import { getAdminDashboard } from "@/lib/account.functions";
import { markWithdrawalPaid, updateUserActivation, updateVerificationFee } from "@/lib/admin.functions";
import { checkPendingPayments } from "@/lib/payment-status.functions";
import { formatMoney } from "@/lib/format";

export const Route = createFileRoute("/elly")({
  validateSearch: (search) => ({ tab: typeof search["tab"] === "string" ? search["tab"] : "overview" }),
  head: () => ({
    meta: [
      { title: "Admin Panel | AVIATOR CASH" },
      { name: "description", content: "Simamia users, payments, activations na withdrawals." },
      { property: "og:title", content: "Admin Panel | AVIATOR CASH" },
      { property: "og:description", content: "Simamia users, payments, activations na withdrawals." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminPage,
});

function AdminPage() {
  return <AuthGate>{(accessToken) => <AdminContent accessToken={accessToken} />}</AuthGate>;
}

function AdminContent({ accessToken }: { accessToken: string }) {
  const { tab } = Route.useSearch();
  const queryClient = useQueryClient();
  const fetchAdmin = useServerFn(getAdminDashboard);
  const checkPayments = useServerFn(checkPendingPayments);
  const updateActivation = useServerFn(updateUserActivation);
  const updateFee = useServerFn(updateVerificationFee);
  const markPaid = useServerFn(markWithdrawalPaid);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState("");
  const [fee, setFee] = useState("");
  const query = useQuery({ queryKey: ["admin", accessToken], queryFn: async () => { await checkPayments({ data: { accessToken, admin: true } }); return fetchAdmin({ data: { accessToken } }); }, refetchInterval: 15000 });
  const activationMutation = useMutation({ mutationFn: updateActivation });
  const feeMutation = useMutation({ mutationFn: updateFee });
  const paidMutation = useMutation({ mutationFn: markPaid });

  const refresh = async () => { await queryClient.invalidateQueries({ queryKey: ["admin", accessToken] }); };
  const showError = (text: string) => { setSuccess(""); setMessage(text); };
  const showSuccess = (text: string) => { setMessage(""); setSuccess(text); };

  const toggleUser = async (userId: string, status: "active" | "suspended") => {
    try {
      const result = await activationMutation.mutateAsync({ data: { accessToken, userId, status } });
      if (!result.ok) { showError(result.message); return; }
      showSuccess(result.message);
      await refresh();
    } catch { showError("Huna ruhusa ya kufanya action hii."); }
  };
  const saveFee = async (event: React.FormEvent) => {
    event.preventDefault();
    try {
      const result = await feeMutation.mutateAsync({ data: { accessToken, amount: Number(fee) } });
      if (!result.ok) { showError(result.message); return; }
      showSuccess(result.message);
      await refresh();
    } catch { showError("Verification fee haijahifadhiwa."); }
  };
  const payWithdrawal = async (withdrawalId: string) => {
    try {
      const result = await paidMutation.mutateAsync({ data: { accessToken, withdrawalId } });
      if (!result.ok) { showError(result.message); return; }
      showSuccess(result.message);
      await refresh();
    } catch { showError("Withdrawal haijawekwa Paid."); }
  };

  return (
    <AdminShell currentTab={tab}>
      {query.isPending && <div className="flex justify-center py-16"><LoaderCircle className="size-8 animate-spin text-primary" /></div>}
      {query.error && <Notice message={query.error instanceof Error ? query.error.message : "Admin data haikupatikana."} />}
      {query.data && <>
        {message && <div className="mb-4"><Notice message={message} /></div>}
        {success && <div className="mb-4"><Notice message={success} tone="success" /></div>}
        {tab === "overview" && <div className="grid gap-4 sm:grid-cols-3"><div className="panel p-5"><Users className="size-5 text-primary" /><p className="mt-3 text-xs text-muted-foreground">Users</p><p className="mt-1 font-display text-4xl font-extrabold">{query.data.users.length}</p></div><div className="panel p-5"><WalletCards className="size-5 text-success" /><p className="mt-3 text-xs text-muted-foreground">Payments</p><p className="mt-1 font-display text-4xl font-extrabold">{query.data.payments.length}</p></div><div className="panel p-5"><Settings2 className="size-5 text-warning" /><p className="mt-3 text-xs text-muted-foreground">Verification fee</p><p className="mt-1 font-display text-3xl font-extrabold">{formatMoney(query.data.verificationFee)}</p></div></div>}
        {tab === "users" && <section className="panel p-4 sm:p-5"><h2 className="mb-4 text-lg font-bold">Users & Activations</h2><UsersTable users={query.data.users} pending={activationMutation.isPending} onToggle={(userId, status) => void toggleUser(userId, status)} /></section>}
        {tab === "payments" && <section className="panel p-4 sm:p-5"><h2 className="mb-4 text-lg font-bold">Payments</h2><PaymentsTable payments={query.data.payments} /></section>}
        {tab === "withdrawals" && <section className="panel p-4 sm:p-5"><h2 className="mb-4 text-lg font-bold">Withdrawals</h2><WithdrawalsTable withdrawals={query.data.withdrawals} pending={paidMutation.isPending} onPaid={(id) => void payWithdrawal(id)} /></section>}
        {tab === "settings" && <section className="panel max-w-xl p-5 sm:p-6"><h2 className="text-lg font-bold">Verification fee</h2><p className="mt-1 text-sm text-muted-foreground">Kiasi hiki kitawekwa kwenye ukurasa wa user na push ya SplashPay.</p><form onSubmit={(event) => void saveFee(event)} className="mt-5 space-y-4"><div><label htmlFor="verification-fee" className="mb-1.5 block text-xs font-semibold">Kiasi (TZS)</label><input id="verification-fee" type="number" min={0} step={100} required value={fee || String(query.data.verificationFee)} onChange={(event) => setFee(event.target.value)} className="field field-focus" /></div><button type="submit" disabled={feeMutation.isPending} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary text-sm font-bold text-primary-foreground disabled:opacity-60">{feeMutation.isPending && <LoaderCircle className="size-4 animate-spin" />} Hifadhi fee</button></form></section>}
      </>}
    </AdminShell>
  );
}
