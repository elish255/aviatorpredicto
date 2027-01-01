import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import type { SiteSettings } from "@/lib/site-settings";
import { updateSiteSettings } from "@/lib/site-settings.functions";
import { updateVerificationFee } from "@/lib/admin.functions";
import { AudioUpload } from "./AudioUpload";
import { Notice } from "@/components/account/Notice";

export function AdminSettings({ accessToken, settings, verificationFee }: { accessToken: string; settings: SiteSettings; verificationFee: number }) {
  const [values, setValues] = useState(settings);
  const [fee, setFee] = useState(String(verificationFee));
  const [message, setMessage] = useState("");
  const [flightUploading, setFlightUploading] = useState(false);
  const [crashUploading, setCrashUploading] = useState(false);
  const [ok, setOk] = useState(false);
  const queryClient = useQueryClient();
  const saveSettings = useServerFn(updateSiteSettings);
  const saveFee = useServerFn(updateVerificationFee);
  const settingsMutation = useMutation({ mutationFn: saveSettings });
  const feeMutation = useMutation({ mutationFn: saveFee });
  const submit = async (event: React.FormEvent, kind: "fee" | "settings") => {
    event.preventDefault();
    if (kind === "settings" && (flightUploading || crashUploading)) return;
    try {
      const result = kind === "fee" ? await feeMutation.mutateAsync({ data: { accessToken, amount: Number(fee) } }) : await settingsMutation.mutateAsync({ data: { accessToken, ...values } });
      setMessage(result.message); setOk(result.ok);
      if (result.ok) await Promise.all([queryClient.invalidateQueries({ queryKey: ["admin", accessToken] }), queryClient.invalidateQueries({ queryKey: ["dashboard"] }), queryClient.invalidateQueries({ queryKey: ["site-settings"] })]);
    } catch { setOk(false); setMessage("Mipangilio haijahifadhiwa. Hakikisha links ni sahihi na una ruhusa ya admin."); }
  };
  return <div className="grid gap-5 lg:grid-cols-2">
    <section className="panel p-5"><h2 className="text-lg font-bold">Verification fee</h2><p className="mt-2 text-sm text-muted-foreground">Users watapokea kiasi kipya bila kufungua upya ukurasa. Malipo yaliyoanzishwa tayari yanabaki na kiasi chake cha awali.</p>
      <form onSubmit={(event) => void submit(event, "fee")} className="mt-5 space-y-4"><label className="block text-sm" htmlFor="verification-fee">Kiasi (TZS)</label><input id="verification-fee" type="number" min={0} max={10000000} step={1} required value={fee} onChange={(event) => setFee(event.target.value)} className="field field-focus" /><p className="text-xs text-muted-foreground">0 inamaanisha fee bado haijawekwa; si verification ya bure.</p><button disabled={feeMutation.isPending} className="h-12 w-full rounded-xl bg-primary font-bold text-primary-foreground disabled:opacity-50">Hifadhi fee</button></form>
    </section>
    <section className="panel p-5"><h2 className="text-lg font-bold">WhatsApp na sauti za Aviator</h2><form onSubmit={(event) => void submit(event, "settings")} className="mt-5 space-y-4">
      <label className="block text-sm" htmlFor="whatsapp-channel">WhatsApp Channel link</label><input id="whatsapp-channel" type="url" value={values.whatsappChannel} onChange={(event) => setValues({ ...values, whatsappChannel: event.target.value })} placeholder="https://whatsapp.com/channel/..." className="field field-focus" /><p className="text-xs text-muted-foreground">Acha tupu kuficha button ya WhatsApp.</p>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={values.flightSoundEnabled} onChange={(event) => setValues({ ...values, flightSoundEnabled: event.target.checked })} /> Sauti ya kupaa imewashwa</label>
      <AudioUpload accessToken={accessToken} kind="flight" onBusyChange={setFlightUploading} url={values.flightSoundUrl} disabled={settingsMutation.isPending} onChange={(url) => setValues((current) => ({ ...current, flightSoundUrl: url }))} />
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={values.crashSoundEnabled} onChange={(event) => setValues({ ...values, crashSoundEnabled: event.target.checked })} /> Sauti ya ku-crash imewashwa</label>
      <AudioUpload accessToken={accessToken} kind="crash" onBusyChange={setCrashUploading} url={values.crashSoundUrl} disabled={settingsMutation.isPending} onChange={(url) => setValues((current) => ({ ...current, crashSoundUrl: url }))} />
      <p className="text-xs text-muted-foreground">Baada ya kupakia sauti, bonyeza Hifadhi WhatsApp na sauti. Bila faili, sauti za awali zitatumika. Hizi ni sauti tu; hazibadilishi matokeo ya mchezo. Chaguo la user la kuzima sauti linaheshimiwa.</p><button disabled={settingsMutation.isPending || flightUploading || crashUploading} className="h-12 w-full rounded-xl bg-primary font-bold text-primary-foreground disabled:opacity-50">Hifadhi WhatsApp na sauti</button>
    </form></section>{message && <Notice message={message} tone={ok ? "success" : "error"} />}
  </div>;
}
