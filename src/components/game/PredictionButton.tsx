import { Eye } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { folderPrediction, PREDICTION_DISPLAY_MS } from "@/lib/folder-prediction";

export function PredictionButton({ offline }: { offline: boolean }) {
  const [result, setResult] = useState<number | null>(null);
  const [fading, setFading] = useState(false);
  const fadeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (fadeTimer.current !== null) clearTimeout(fadeTimer.current);
    if (resetTimer.current !== null) clearTimeout(resetTimer.current);
  }, []);
  const predict = () => {
    if (fadeTimer.current !== null) clearTimeout(fadeTimer.current);
    if (resetTimer.current !== null) clearTimeout(resetTimer.current);
    setFading(false);
    setResult(folderPrediction(Date.now()).crashPoint);
    fadeTimer.current = setTimeout(() => setFading(true), PREDICTION_DISPLAY_MS - 450);
    resetTimer.current = setTimeout(() => { setResult(null); setFading(false); }, PREDICTION_DISPLAY_MS);
  };
  return <button type="button" aria-label={result !== null ? `Predicted multiplier ${result.toFixed(2)}x` : "PREDICTION"} aria-describedby="prediction-description" disabled={offline} onClick={predict} className="flex min-h-15 items-center justify-center gap-2 rounded-2xl border border-purple-200/40 bg-linear-to-b from-purple-500 to-purple-700 px-4 py-3 text-white shadow-[0_0_24px_rgba(168,85,247,0.32)] transition-all hover:from-purple-400 hover:to-purple-600 active:scale-[0.98] disabled:opacity-50 sm:flex-col">
    {result !== null ? <span className={`text-2xl font-extrabold tracking-tight tabular-nums transition-opacity duration-300 sm:text-3xl motion-reduce:transition-none ${fading ? "opacity-0" : "opacity-100"}`}>{result.toFixed(2)}x</span> : <><Eye className="size-5 shrink-0" /><span className="whitespace-nowrap text-sm font-extrabold uppercase tracking-wider">PREDICTION</span></>}
  </button>;
}