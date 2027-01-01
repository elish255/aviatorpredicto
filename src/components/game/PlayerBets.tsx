import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { History, ShieldCheck } from "lucide-react";
import { useMemo, useState } from "react";
import { formatMoney } from "@/lib/format";
import { maskPlayerLabel } from "@/lib/mask-player-label";
import { getPublicBets } from "@/lib/public-bets.functions";
import { sampleBets } from "@/lib/sample-bets";
import type { GameState } from "@/lib/server-game";

type Row = {
  id: string;
  username: string;
  initials: string;
  color: string;
  amount: number;
  status: "PLAYING" | "CASHED_OUT" | "LOST";
  multiplier: number;
  payout: number;
  sample: boolean;
};

const amountText = (value: number) => formatMoney(value).replace("TZS ", "");

export function PlayerBets({
  roundId,
  top,
  round,
  history,
}: {
  roundId: number;
  top: boolean;
  round: GameState["round"];
  history: GameState["history"];
}) {
  const fetchBets = useServerFn(getPublicBets);
  const query = useQuery({ queryKey: ["public-bets", roundId], queryFn: () => fetchBets(), refetchInterval: 2_000, retry: false });
  const [previous, setPrevious] = useState(false);
  const live = query.data?.roundId === roundId && !query.error ? query.data.bets : [];
  const real: Row[] = live.map((bet, index) => {
    const label = maskPlayerLabel(bet.label);
    return {
      id: `real_${bet.label}_${bet.amount}_${index}`,
      username: label,
      initials: label.slice(0, 1).toUpperCase(),
      color: "#9333EA",
      amount: bet.amount,
      status: bet.status === "cashed_out" ? "CASHED_OUT" : bet.status === "lost" ? "LOST" : "PLAYING",
      multiplier: bet.multiplier ?? 0,
      payout: bet.payout,
      sample: false,
    };
  });
  const previousCrash = history.find((item) => item.id === roundId - 1)?.multiplier ?? history[0]?.multiplier;
  const showPrevious = previous && previousCrash !== undefined;
  const samples = useMemo(
    () =>
      showPrevious
        ? sampleBets(roundId - 1, previousCrash, "CRASHED")
        : sampleBets(roundId, round.multiplier, round.phase),
    [showPrevious, previousCrash, roundId, round.multiplier, round.phase],
  );
  // Previous hand shows the preview rows of the last round; the server lists real bets of the current round only.
  const current = showPrevious ? [] : real;
  const all = [...current, ...samples.rows.map((row) => ({ ...row, sample: true }))].toSorted((a, b) => b.amount - a.amount);
  const rows = top ? real.filter((row) => row.status === "CASHED_OUT").toSorted((a, b) => b.payout - a.payout) : all;
  const total = samples.totalBetCount + current.length;
  const cashedOut = all.filter((row) => row.status === "CASHED_OUT").length;

  return <div aria-label="Wachezaji wa round" className="mt-4 space-y-2.5">
    {!top && <div className="flex items-start justify-between gap-2 px-1">
      <div className="space-y-0.5">
        <div className="flex flex-wrap items-center gap-2"><span className="text-[11px] font-bold uppercase tracking-wider text-slate-300">{showPrevious ? "PREVIOUS HAND" : "ALL BETS"}</span><span className="rounded-full border border-amber-500/25 bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">Live Preview</span></div>
        <div className="flex items-baseline gap-2"><strong className="text-base font-extrabold leading-none tabular-nums text-white sm:text-lg">{total.toLocaleString("en-US")}</strong><span className="text-[11px] tabular-nums text-slate-400">{cashedOut}/{all.length} cashed out</span></div>
      </div>
      <button type="button" disabled={previousCrash === undefined} aria-pressed={showPrevious} onClick={() => setPrevious(!previous)} className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold disabled:cursor-default disabled:opacity-50 ${showPrevious ? "border-white/25 bg-[#252832] text-white" : "border-white/10 bg-[#1A1C23] text-slate-200 hover:text-white"}`}><History className="size-3.5" /><span>{showPrevious ? "Current hand" : "Previous hand"}</span></button>
    </div>}
    {top && query.isPending && <p role="status" className="text-sm text-muted-foreground">Inapakia dau za raundi hii...</p>}
    {query.error && <p role="status" className="text-sm text-warning">Dau za umma hazipatikani kwa sasa.</p>}
    {top && !query.isPending && !query.error && !rows.length && <p className="text-sm text-muted-foreground">Hakuna dau zinazoonekana kwenye raundi hii.</p>}
    {rows.length > 0 && <div className="max-h-[420px] overflow-auto pr-0.5"><table className="w-full table-fixed border-separate border-spacing-y-1 text-left text-[10px] sm:text-xs">
      <thead className="text-slate-400"><tr><th scope="col" className="w-[32%] px-2 pb-1 font-semibold">User</th><th scope="col" className="w-[25%] pb-1 text-right font-semibold">Bet TZS</th><th scope="col" className="w-[14%] pb-1 text-center font-semibold">X</th><th scope="col" className="w-[29%] px-2 pb-1 text-right font-semibold">Cash out TZS</th></tr></thead>
      <tbody>{rows.map((row) => {
        const paid = row.status === "CASHED_OUT";
        const lost = row.status === "LOST";
        const rowClass = paid ? "border-emerald-500/40 bg-[#102916]" : lost ? "border-rose-500/20 bg-[#211216] opacity-80" : "border-white/5 bg-[#181A20]";
        return <tr key={row.id} aria-label={`${row.username}: ${row.status}`}>
          <td className={`rounded-l-xl border-y border-l px-2 py-2 ${rowClass}`}><div className="flex min-w-0 items-center gap-1.5"><span aria-hidden="true" style={{ backgroundColor: row.color }} className="flex size-7 shrink-0 items-center justify-center rounded-full border border-white/20 text-[10px] font-extrabold text-white">{row.initials}</span><span className="truncate font-semibold text-slate-200" title={row.username}>{row.username}</span>{!row.sample && <span title="Dau halisi lililothibitishwa" className="shrink-0"><ShieldCheck className="size-3 text-emerald-500" /></span>}<span className="sr-only">{row.status}</span></div></td>
          <td className={`border-y py-2 text-right font-mono font-semibold tabular-nums text-slate-100 ${rowClass}`}>{amountText(row.amount)}</td>
          <td className={`border-y py-2 text-center font-mono font-bold tabular-nums ${rowClass} ${paid ? row.multiplier >= 2 ? "text-purple-400" : "text-sky-400" : lost ? "text-rose-500/70" : "text-slate-600"}`}>{paid ? `${row.multiplier.toFixed(2)}x` : lost ? "—" : ""}</td>
          <td className={`rounded-r-xl border-y border-r px-2 py-2 text-right font-mono font-bold tabular-nums ${rowClass} ${paid ? "text-emerald-500" : "text-slate-600"}`}>{paid ? amountText(row.payout) : ""}</td>
        </tr>;
      })}</tbody>
    </table></div>}
    {!top && <p className="px-1 text-[10px] leading-snug text-slate-500">Majina yasiyo na ngao ya kijani ni dau za mfano (live preview) zinazoonyesha mtiririko wa raundi. Dau halisi za wachezaji, My Bets na Top huonyesha rekodi zilizothibitishwa tu.</p>}
  </div>;
}
