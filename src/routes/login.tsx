import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { LoaderCircle, LogIn } from "lucide-react";
import { useState } from "react";
import { AuthLayout } from "@/components/account/AuthLayout";
import { emailFromPhone } from "@/lib/payment-rules";
import { getSupabase } from "@/lib/supabase";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Ingia | AVIATOR CASH" },
      { name: "description", content: "Ingia kwenye akaunti yako kwa namba ya simu na password." },
      { property: "og:title", content: "Ingia | AVIATOR CASH" },
      { property: "og:description", content: "Ingia kwenye akaunti yako kwa namba ya simu na password." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setMessage("");
    const supabase = getSupabase();
    if (!supabase) { setMessage("Supabase haijaunganishwa. Weka environment variables kwanza."); return; }
    setPending(true);
    const { error } = await supabase.auth.signInWithPassword({ email: emailFromPhone(phone), password });
    setPending(false);
    if (error) { setMessage("Namba ya simu au password si sahihi."); return; }
    void navigate({ to: "/dashboard" });
  };

  return (
    <AuthLayout title="Karibu tena" subtitle="Ingia kwa namba ya simu na password uliyotumia kujisajili.">
      <form onSubmit={(event) => void submit(event)} className="space-y-4">
        <div><label htmlFor="login-phone" className="mb-1.5 block text-xs font-semibold">Namba ya simu</label><input id="login-phone" required type="tel" autoComplete="tel" value={phone} onChange={(event) => setPhone(event.target.value)} className="field field-focus" placeholder="0712 345 678" /></div>
        <div><label htmlFor="login-password" className="mb-1.5 block text-xs font-semibold">Password</label><input id="login-password" required type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} className="field field-focus" placeholder="Password yako" /></div>
        {message && <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">{message}</p>}
        <button type="submit" disabled={pending} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary text-sm font-bold text-primary-foreground disabled:opacity-60">
          {pending ? <LoaderCircle className="size-4 animate-spin" /> : <LogIn className="size-4" />} Ingia
        </button>
      </form>
      <p className="mt-5 text-center text-sm text-muted-foreground">Huna akaunti? <Link to="/register" className="font-bold text-primary">Fungua akaunti</Link></p>
    </AuthLayout>
  );
}
