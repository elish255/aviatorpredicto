import { Eye } from "lucide-react";
import { useState } from "react";
import { historyPrediction } from "@/lib/history-prediction";

export function PredictionButton({ history, offline }: { history: readonly { multiplier: number }[]; offline: boolean }) {
  const [result, setResult] = useState<{ value: number | null } | null>(null);
  return <div className="flex flex-col gap-2">
    <button type="button" aria-label="PREDICTION" disabled={offline} onClick={() => setResult({ value: historyPrediction(history) })} className="flex min-h-15 flex-1 items-center justify-center gap-2 rounded-2xl border border-purple-200/40 bg-linear-to-b from-purple-500 to-purple-700 px-4 py-3 text-sm font-extrabold tracking-wide text-white shadow-lg disabled:opacity-50 sm:flex-col">
      {result?.value != null ? <><span className="text-3xl tabular-nums">{result.value.toFixed(2)}x</span><span className="text-[10px]">MAKADIRIO</span></> : <><Eye className="size-5" />PREDICTION</>}
    </button>
    {result && <p role="status" className="text-xs leading-relaxed text-muted-foreground">{result.value === null ? "Subiri angalau rounds 3 zilizokamilika ili kuona makadirio." : "Makadirio ya historia (median ya rounds 20 za karibuni au chache zilizopo), si matokeo ya round ijayo. Hakuna ushindi unaohakikishwa."}</p>}
  </div>;
}