import { useEffect, useState } from "react";
import { folderRound, FOLDER_EPOCH_MS } from "@/lib/folder-prediction";
import type { SiteSettings } from "@/lib/site-settings";
import { ClassicFlight } from "./ClassicFlight";
import { PredictionButton } from "./PredictionButton";

export function FolderFlight({ settings = null, muted = true }: { settings?: SiteSettings | null; muted?: boolean }) {
  const [round, setRound] = useState(() => folderRound(FOLDER_EPOCH_MS));
  useEffect(() => {
    let request = 0;
    const draw = () => {
      setRound(folderRound(Date.now()));
      request = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(request);
  }, []);
  const phase = round.phase;
  const soundUrl = phase === "FLYING" ? settings?.flightSoundUrl : phase === "CRASHED" ? settings?.crashSoundUrl : "";
  const soundEnabled = phase === "FLYING" ? settings?.flightSoundEnabled : settings?.crashSoundEnabled;
  useEffect(() => {
    if (muted || !soundUrl || !soundEnabled || phase === "COUNTDOWN") return;
    const audio = new Audio(soundUrl);
    audio.loop = phase === "FLYING";
    void audio.play().catch(() => { /* Sound requires user interaction. */ });
    return () => { audio.pause(); audio.src = ""; };
  }, [muted, phase, round.id, soundUrl, soundEnabled]);
  return <section aria-label="Ndege ya folder" className="space-y-2">
    <div className="grid gap-2.5 sm:grid-cols-[1fr_144px]">
      <ClassicFlight round={round} interpolate={false} />
      <PredictionButton offline={false} />
    </div>
    <p id="prediction-description" className="text-xs leading-relaxed text-muted-foreground">Prediction hutumia sequence ya folder ulilotuma pamoja na ndege hii ya mfano, bila Supabase. Si matokeo ya dau halisi; hakuna ushindi unaohakikishwa.</p>
  </section>;
}