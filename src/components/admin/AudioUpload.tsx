import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { AUDIO_ACCEPT, MAX_AUDIO_BYTES } from "@/lib/audio-upload";
import { uploadAdminAudio } from "@/lib/audio-upload.functions";

function readBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener("error", () => reject(new Error("Faili haijasomeka.")), { once: true });
    reader.addEventListener("load", () => {
      if (typeof reader.result !== "string") { reject(new Error("Faili haijasomeka.")); return; }
      resolve(reader.result.slice(reader.result.indexOf(",") + 1));
    }, { once: true });
    reader.readAsDataURL(file);
  });
}

export function AudioUpload({ accessToken, kind, url, onChange, disabled, onBusyChange }: { accessToken: string; kind: "flight" | "crash"; url: string; onChange: (url: string) => void; disabled: boolean; onBusyChange: (busy: boolean) => void }) {
  const upload = useServerFn(uploadAdminAudio);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const choose = async (file: File | undefined) => {
    if (!file) return;
    setMessage("");
    if (file.size === 0 || file.size > MAX_AUDIO_BYTES) { setMessage("Chagua faili lisilo tupu, lisilozidi MB 2."); return; }
    setBusy(true); onBusyChange(true);
    try {
      const result = await upload({ data: { accessToken, kind, base64: await readBase64(file) } });
      setMessage(result.message);
      if (result.ok && result.url) onChange(result.url);
    } catch { setMessage("Sauti haijapakiwa. Hakikisha una ruhusa ya admin kisha jaribu tena."); }
    finally { setBusy(false); onBusyChange(false); }
  };
  return <div className="space-y-2">
    <label htmlFor={`${kind}-audio-file`} className="block text-sm">Import sauti ya {kind === "flight" ? "kupaa" : "ku-crash"}</label>
    <input id={`${kind}-audio-file`} type="file" accept={AUDIO_ACCEPT} disabled={busy || disabled} className="field field-focus text-xs" onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ""; void choose(file); }} />
    <p className="text-xs text-muted-foreground">MP3, WAV au OGG · kiwango cha juu MB 2. Upload ni ya umma; usipakie taarifa binafsi.</p>
    {busy && <p role="status" className="text-xs">Inapakia sauti...</p>}
    {url && <><audio aria-label={`Sikiliza sauti ya ${kind === "flight" ? "kupaa" : "ku-crash"}`} controls preload="none" src={url} className="w-full" /><button type="button" disabled={busy || disabled} onClick={() => onChange("")} className="text-xs text-primary">Rudisha sauti ya awali</button></>}
    {message && <p role="status" className="text-xs text-muted-foreground">{message}</p>}
  </div>;
}
