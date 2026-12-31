import { useState } from "react";
import { canConfirmPayment } from "@/lib/site-settings";
import { Check, Pause, Play } from "lucide-react";
import type { AdminData } from "@/lib/account.types";
import { EmptyState } from "@/components/account/EmptyState";
import { StatusBadge } from "@/components/account/StatusBadge";
import { formatDate, formatMoney } from "@/lib/format";

export function UsersTable({ users, pending, onToggle }: { users: AdminData["users"]; pending: boolean; onToggle: (userId: string, status: "active" | "suspended") => void }) {
  if (!users.length) return <EmptyState>Hakuna users bado.</EmptyState>;
  return <div className="overflow-x-auto"><table className="w-full min-w-[720px] text-left text-sm"><thead className="text-xs text-muted-foreground"><tr className="border-b border-border"><th className="pb-3 font-semibold">User</th><th className="pb-3 font-semibold">Simu</th><th className="pb-3 font-semibold">Salio</th><th className="pb-3 font-semibold">Verification</th><th className="pb-3 font-semibold">Hali</th><th className="pb-3 font-semibold">Action</th></tr></thead><tbody>{users.map((user) => <tr key={user.id} className="border-b border-border last:border-0"><td className="py-3"><p className="font-semibold">{user.fullName}</p><p className="text-xs text-muted-foreground">{formatDate(user.createdAt)}</p></td><td className="py-3">{user.phone}</td><td className="py-3 font-bold text-success">{formatMoney(user.balance)}</td><td className="py-3"><StatusBadge status={user.verifiedAt ? "verified" : "pending"} /></td><td className="py-3"><StatusBadge status={user.activationStatus} /></td><td className="py-3"><button disabled={pending} onClick={() => onToggle(user.id, user.activationStatus === "active" ? "suspended" : "active")} className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold ${user.activationStatus === "active" ? "bg-destructive/10 text-destructive" : "bg-success/10 text-success"}`}>{user.activationStatus === "active" ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}{user.activationStatus === "active" ? "Suspend" : "Activate"}</button></td></tr>)}</tbody></table></div>;
}

export function PaymentsTable({ payments, pending, onPaid }: { payments: AdminData["payments"]; pending: boolean; onPaid: (paymentId: string, reason: string) => void }) {
  if (!payments.length) return <EmptyState>Hakuna payments bado.</EmptyState>;
  return <div className="grid gap-4 lg:grid-cols-2">{payments.map((payment) => <article key={payment.id} aria-label={`Malipo ${payment.reference}`} className="min-w-0 rounded-xl border border-border p-4">
    <div className="flex flex-wrap items-start justify-between gap-2"><div><p className="font-bold">{payment.userName}</p><p className="text-xs text-muted-foreground">{payment.userPhone}</p></div><StatusBadge status={payment.status} /></div>
    <dl className="my-4 grid grid-cols-2 gap-3 text-sm"><div><dt className="text-xs text-muted-foreground">Kiasi</dt><dd className="font-bold">{formatMoney(payment.amount)}</dd></div><div><dt className="text-xs text-muted-foreground">Aina</dt><dd className="capitalize">{payment.kind}</dd></div><div className="col-span-2 break-all"><dt className="text-xs text-muted-foreground">Reference</dt><dd>{payment.reference}</dd><dd className="text-xs text-muted-foreground">{payment.providerReference ?? "—"}</dd></div><div className="col-span-2"><dt className="text-xs text-muted-foreground">Tarehe</dt><dd>{formatDate(payment.createdAt)}</dd></div></dl>
    {canConfirmPayment(payment.status) ? <PaymentConfirmation payment={payment} pending={pending} onPaid={onPaid} /> : <p className="text-xs text-muted-foreground">{payment.status === "success" ? "Tayari imelipwa — salio/verification imesasishwa." : "Hali hii hairuhusu Paid."}</p>}
  </article>)}</div>;
}

export function WithdrawalsTable({ withdrawals, pending, onPaid }: { withdrawals: AdminData["withdrawals"]; pending: boolean; onPaid: (id: string) => void }) {
  if (!withdrawals.length) return <EmptyState>Hakuna withdrawals bado.</EmptyState>;
  return <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead className="text-xs text-muted-foreground"><tr className="border-b border-border"><th className="pb-3 font-semibold">User</th><th className="pb-3 font-semibold">Kiasi</th><th className="pb-3 font-semibold">Namba</th><th className="pb-3 font-semibold">Hali</th><th className="pb-3 font-semibold">Tarehe</th><th className="pb-3 font-semibold">Action</th></tr></thead><tbody>{withdrawals.map((withdrawal) => <tr key={withdrawal.id} className="border-b border-border last:border-0"><td className="py-3 font-semibold">{withdrawal.userName ?? "—"}<p className="text-xs font-normal text-muted-foreground">{withdrawal.userPhone ?? ""}</p></td><td className="py-3 font-bold text-success">{formatMoney(withdrawal.amount)}</td><td className="py-3">{withdrawal.phone}</td><td className="py-3"><StatusBadge status={withdrawal.status} /></td><td className="py-3 text-xs text-muted-foreground">{formatDate(withdrawal.createdAt)}</td><td className="py-3">{withdrawal.status === "submitted" ? <button disabled={pending} onClick={() => onPaid(withdrawal.id)} className="flex items-center gap-1.5 rounded-lg bg-success/10 px-3 py-2 text-xs font-bold text-success"><Check className="size-3.5" /> Paid</button> : <span className="text-xs text-muted-foreground">—</span>}</td></tr>)}</tbody></table></div>;
}

function PaymentConfirmation({ payment, pending, onPaid }: { payment: AdminData["payments"][number]; pending: boolean; onPaid: (id: string, reason: string) => void }) {
  const [reason, setReason] = useState("");
  return <form className="space-y-3" onSubmit={(event) => {
    event.preventDefault();
    const warning = payment.status === "cancelled" ? "ONYO: Muamala huu ni Cancelled. Usiweke Paid kama pesa hazijapokelewa. " : "";
    if (window.confirm(`${warning}Thibitisha umepokea ${formatMoney(payment.amount)} kwa ${payment.userName} (${payment.kind}). Hii itabadilisha salio au verification.`)) onPaid(payment.id, reason);
  }}>{payment.status === "cancelled" && <p className="rounded-lg bg-warning/10 p-3 text-xs text-warning">Cancelled: weka Paid tu baada ya kuhakiki pesa zimeingia. Hii itaongeza salio au kuthibitisha verification.</p>}<label className="flex items-start gap-2 text-xs"><input type="checkbox" required disabled={pending} /> Nimethibitisha pesa zimepokelewa kwa muamala huu.</label><label htmlFor={`reason-${payment.id}`} className="block text-xs">Uthibitisho wa malipo yaliyopokelewa</label><input id={`reason-${payment.id}`} value={reason} onChange={(event) => setReason(event.target.value)} minLength={5} maxLength={500} required className="field field-focus" placeholder="Reference / sababu ya uthibitisho" /><button disabled={pending} className="rounded-lg bg-success/10 px-3 py-2 text-xs font-bold text-success disabled:opacity-50">Paid</button></form>;
}
