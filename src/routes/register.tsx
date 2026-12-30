import { useMutation } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { LoaderCircle, UserPlus } from "lucide-react";
import { useState } from "react";
import { AuthLayout } from "@/components/account/AuthLayout";
import { registerUser } from "@/lib/auth.functions";
import { emailFromPhone } from "@/lib/payment-rules";
import { getSupabase } from "@/lib/supabase";

export const Route = createFileRoute("/register")({
  head: () => ({
    meta: [
      { title: "Fungua Akaunti | AVIATOR CASH" },
      { name: "description", content: "Jisajili kwa jina kamili, namba ya simu na password." },
      { property: "og:title", content: "Fungua Akaunti | AVIATOR CASH" },
      { property: "og:description", content: "Jisajili kwa jina kamili, namba ya simu na password." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: RegisterPage,
});

function RegisterPage() {
  const navigate = useNavigate();
  const register = useServerFn(registerUser);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const mutation = useMutation({ mutationFn: register });

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setMessage("");
    const supabase = getSupabase();
    if (!supabase) { setMessage("Supabase haijaunganishwa. Weka environment variables kwanza."); return; }
    try {
      const result = await mutation.mutateAsync({ data: { fullName, phone, password } });
      if (!result.ok) { setMessage(result.message); return; }
      const { error } = await supabase.auth.signInWithPassword({ email: emailFromPhone(phone), password });
      if (error) { setMessage("Akaunti imeundwa, lakini login imeshindikana. Jaribu kuingia."); return; }
      void navigate({ to: "/deposit" });
    } catch {
      setMessage("Usajili haujakamilika. Angalia taarifa zako kisha jaribu tena.");
    }
  };

  return (
    <AuthLayout title="Fungua akaunti" subtitle="Jaza taarifa zako. Baada ya usajili utaelekezwa kwenye deposit.">
      <form onSubmit={(event) => void submit(event)} className="space-y-4">
        <div><label htmlFor="full-name" className="mb-1.5 block text-xs font-semibold">Jina kamili</label><input id="full-name" required minLength={3} autoComplete="name" value={fullName} onChange={(event) => setFullName(event.target.value)} className="field field-focus" placeholder="Mfano: Elisha Yohana" /></div>
        <div><label htmlFor="register-phone" className="mb-1.5 block text-xs font-semibold">Namba ya simu</label><input id="register-phone" required type="tel" autoComplete="tel" value={phone} onChange={(event) => setPhone(event.target.value)} className="field field-focus" placeholder="0712 345 678" /></div>
        <div><label htmlFor="register-password" className="mb-1.5 block text-xs font-semibold">Password</label><input id="register-password" required minLength={6} type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} className="field field-focus" placeholder="Angalau herufi 6" /></div>
        {message && <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">{message}</p>}
        <button type="submit" disabled={mutation.isPending} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary text-sm font-bold text-primary-foreground disabled:opacity-60">
          {mutation.isPending ? <LoaderCircle className="size-4 animate-spin" /> : <UserPlus className="size-4" />} Fungua akaunti
        </button>
      </form>
      <p className="mt-5 text-center text-sm text-muted-foreground">Tayari una akaunti? <Link to="/login" className="font-bold text-primary">Ingia hapa</Link></p>
    </AuthLayout>
  );
}
