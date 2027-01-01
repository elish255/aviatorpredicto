import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { LoaderCircle, Settings2, Users, WalletCards } from "lucide-react";
import { useState } from "react";
import { AuthGate } from "@/components/account/AuthGate";
import { AdminSettings } from "@/components/admin/AdminSettings";
import { Notice } from "@/components/account/Notice";
import { AdminShell } from "@/components/admin/AdminShell";
import { PaymentsTable, UsersTable, WithdrawalsTable } from "@/components/admin/AdminTables";
import { getAdminDashboard } from "@/lib/account.functions";
import { confirmPaymentPaid, markWithdrawalPaid, updateUserActivation } from "@/lib/admin.functions";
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
  const confirmPayment = useServerFn(confirmPaymentPaid);
  const markPaid = useServerFn(markWithdrawalPaid);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState("");
  const [selectedUser, setSelectedUser] = useState("");
  const [search, setSearch] = useState("");
  const query = useQuery({ queryKey: ["admin", accessToken], queryFn: async () => { try { await checkPayments({ data: { accessToken, admin: true } }); } catch { /* Keep admin available when the provider is offline for manual confirmation. */ } return fetchAdmin({ data: { accessToken } }); }, refetchInterval: 15000 });
  const activationMutation = useMutation({ mutationFn: updateActivation });
  const paymentMutation = useMutation({ mutationFn: confirmPayment });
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
  const payPayment = async (paymentId: string, reason: string) => {
    try {
      const result = await paymentMutation.mutateAsync({ data: { accessToken, paymentId, reason } });
      if (!result.ok) { showError(result.message); return; }
      showSuccess(result.message);
      await Promise.all([refresh(), queryClient.invalidateQueries({ queryKey: ["dashboard"] })]);
    } catch { showError("Malipo hayajawekwa Paid."); }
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
        {tab === "users" && <section className="panel p-4 sm:p-5"><h2 className="mb-4 text-lg font-bold">Users & Activations</h2><label htmlFor="user-search" className="block text-sm">Tafuta jina au simu</label><input id="user-search" value={search} onChange={(event) => setSearch(event.target.value)} className="field field-focus my-3" /><UsersTable users={query.data.users.filter((user) => `${user.fullName} ${user.phone}`.toLowerCase().includes(search.toLowerCase()))} pending={activationMutation.isPending} onToggle={(userId, status) => void toggleUser(userId, status)} /><div className="mt-6"><label htmlFor="user-history" className="text-sm">Historia ya malipo ya user</label><select id="user-history" className="field field-focus my-3" value={selectedUser} onChange={(event) => setSelectedUser(event.target.value)}><option value="">Chagua user</option>{query.data.users.map((user) => <option key={user.id} value={user.id}>{user.fullName} · {user.phone}</option>)}</select>{selectedUser && <PaymentsTable payments={query.data.payments.filter((payment) => payment.userId === selectedUser)} pending={paymentMutation.isPending} onPaid={(id, reason) => void payPayment(id, reason)} />}</div></section>}
        {tab === "payments" && <section className="panel p-4 sm:p-5"><h2 className="mb-4 text-lg font-bold">Payments</h2><PaymentsTable payments={query.data.payments} pending={paymentMutation.isPending} onPaid={(id, reason) => void payPayment(id, reason)} /></section>}
        {tab === "withdrawals" && <section className="panel p-4 sm:p-5"><h2 className="mb-4 text-lg font-bold">Withdrawals</h2><WithdrawalsTable withdrawals={query.data.withdrawals} pending={paidMutation.isPending} onPaid={(id) => void payWithdrawal(id)} /></section>}
        {tab === "settings" && <AdminSettings accessToken={accessToken} settings={query.data.siteSettings} verificationFee={query.data.verificationFee} />}

      </>}
    </AdminShell>
  );
}
