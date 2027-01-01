import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { History, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { getPublicBets } from "@/lib/public-bets.functions";
import { maskPlayerLabel } from "@/lib/mask-player-label";
import { folderPlayerPreview } from "@/lib/folder-player-preview";
import { folderRound, folderCrashPoint, FOLDER_EPOCH_MS } from "@/lib/folder-prediction";
import type { GameState } from "@/lib/server-game";

export function PlayerBets({ roundId, top }: { roundId?: number; top: boolean; round?: GameState["round"] }) {
  const fetchBets = useServerFn(getPublicBets);
  const [previous, setPrevious] = useState(false);
  const [clock, setClock] = useState(() => folderRound(FOLDER_EPOCH_MS));
  useEffect(() => {
    const tick = () => setClock(folderRound(Date.now()));
    tick(); const timer = window.setInterval(tick, 250);
    return () => window.clearInterval(timer);
  }, []);
  const query = useQuery({ queryKey: ["public-bets", roundId], queryFn: () => fetchBets(), enabled: roundId !== undefined, refetchInterval: 2000, retry: false });
  const live = query.data?.roundId === roundId && !query.error ? query.data?.bets ?? [] : [];
  const displayRound: GameState["round"] = previous ? { id: Math.max(1, clock.id - 1), phase: "CRASHED", countdown: 0, multiplier: folderCrashPoint(Math.max(1, clock.id - 1)) } : clock;
  const preview = folderPlayerPreview(displayRound, folderCrashPoint(displayRound.id));
  const liveRows = live.map((bet, index) => ({ ...bet, id: `live-${index}`, label: maskPlayerLabel(bet.label), initials: "✓", color: "#059669", source: "Live" }));
  const rows = previous ? preview.rows : [...liveRows, ...preview.rows].toSorted((a, b) => b.amount - a.amount);
  // Top must never promote display-only examples as verified winners.
  const visible = top ? liveRows.filter((bet) => bet.status === "cashed_out").toSorted((a, b) => b.payout - a.payout) : rows;
  const cashouts = rows.filter((bet) => bet.status === "cashed_out").length;
  return <div aria-label="Wachezaji wa round" className="space-y-3">
    {top ? <p className="flex justify-end gap-1 text-xs text-success"><ShieldCheck className="size-3.5" />Verified DB Only</p> : <div className="flex items-start justify-between gap-2 px-1">
      <div><div className="flex flex-wrap items-center gap-2"><h3 className="text-[11px] font-bold tracking-wider text-slate-300">{previous ? "PREVIOUS HAND" : "ALL BETS"}</h3><span className="rounded-full border border-amber-500/25 bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">Live Preview</span></div><p className="mt-1 flex flex-wrap items-baseline gap-2"><span aria-label="Idadi ya mfano" className="text-lg font-extrabold tabular-nums">{(preview.totalBetCount + (previous ? 0 : live.length)).toLocaleString("en-US")}</span><span className="text-[11px] text-slate-400">{cashouts}/{rows.length} cashed out</span></p></div>
      <button type="button" onClick={() => setPrevious(!previous)} className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/10 bg-[#1a1c23] px-3 py-1.5 text-[11px] font-semibold"><History className="size-3.5" />{previous ? "Current hand" : "Previous hand"}</button>
    </div>}
    {query.isPending && roundId !== undefined && <p role="status" className="text-xs text-slate-400">Inapakia wachezaji wa Live...</p>}
    {query.error && <p role="status" className="text-xs text-warning">Dau halisi hazipatikani kwa sasa; mifano inaendelea.</p>}
    {!top && !query.isPending && !query.error && !live.length && <p className="text-xs text-slate-400">Hakuna dau za Live kwenye round hii bado.</p>}
    {!visible.length ? <p className="py-6 text-center text-xs text-slate-400">Hakuna cashout kwenye dau halisi bado.</p> : <div className="max-h-[420px] overflow-auto"><table className="w-full text-left text-[11px]"><thead className="sticky top-0 bg-[#131418] text-slate-400"><tr><th className="pb-2">User</th><th className="text-right">Bet TZS</th><th className="text-center">X</th><th className="text-right">Cash out TZS</th></tr></thead><tbody>{visible.map((bet) => <tr key={bet.id} className={`border-b border-white/5 ${bet.status === "cashed_out" ? "bg-[#102916] text-green-400" : bet.status === "lost" ? "bg-[#211216] text-slate-400" : "bg-[#181a20] text-slate-300"}`}><td className="py-2"><div className="flex items-center gap-2"><span aria-hidden="true" style={{ backgroundColor: bet.color }} className="flex size-7 shrink-0 items-center justify-center rounded-full border border-white/20 text-[10px] font-extrabold text-white">{bet.initials}</span><span className="font-semibold">{bet.label}</span>{bet.source === "Live" && <ShieldCheck aria-label="Verified database bet" className="size-3 shrink-0 text-success" />}</div></td><td className="text-right font-mono">{bet.amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td><td className="text-center font-mono">{bet.multiplier ? `${bet.multiplier.toFixed(2)}x` : "—"}</td><td className="text-right font-mono">{bet.status === "cashed_out" ? bet.payout.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "—"}</td></tr>)}</tbody></table></div>}
    {!top && <p className="text-[10px] leading-snug text-slate-500">Entries without a green shield are irregular live preview bets illustrating round flow. Real player bets, My Bets and Top show only verified database records.</p>}
  </div>;
}
