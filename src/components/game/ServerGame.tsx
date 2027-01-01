import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { CircleHelp, Eye, History, Menu, RefreshCw, Volume2, VolumeX } from "lucide-react";
import { useEffect, useState } from "react";
import { Notice } from "@/components/account/Notice";
import { useAuth } from "@/hooks/use-auth";
import { actOnServerGame, getServerGame } from "@/lib/server-game.functions";
import type { GameAction } from "@/lib/server-game";
import { formatMoney } from "@/lib/format";
import { getSiteSettings } from "@/lib/site-settings.functions";
import { ClassicFlight } from "./ClassicFlight";
import { PlayerBets } from "./PlayerBets";
import { ServerBetPanel } from "./ServerBetPanel";

export function ServerGame() {
  const { session, loading } = useAuth();
  const token = session?.access_token;
  const navigate = useNavigate();
  const client = useQueryClient();
  const getState = useServerFn(getServerGame);
  const perform = useServerFn(actOnServerGame);
  const fetchSettings = useServerFn(getSiteSettings);
  const [message, setMessage] = useState("");
  const [predictionOpen, setPredictionOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [betTab, setBetTab] = useState("All Bets");
  const [muted, setMuted] = useState(true);
  const [retry, setRetry] = useState<GameAction | null>(null);
  const key = ["server-game", token ?? "guest"];
  const mutation = useMutation({ mutationFn: perform });
  const query = useQuery({
    queryKey: key,
    queryFn: () => getState({ data: token ? { accessToken: token } : {} }),
    enabled: !loading,
    refetchInterval: 500,
    retry: false,
    gcTime: 0,
  });
  const settings = useQuery({ queryKey: ["site-settings"], queryFn: () => fetchSettings(), refetchInterval: 15_000, retry: false });
  const state = query.data;

  useEffect(() => {
    const target = window.location.hash === "#my-bets" ? "my-bets" : window.location.hash === "#game-help" ? "game-help" : "";
    if (state && target) document.getElementById(target)?.scrollIntoView();
  }, [state]);

  const phase = state?.round.phase;
  const roundId = state?.round.id;
  const soundUrl = phase === "FLYING" ? settings.data?.flightSoundUrl : phase === "CRASHED" ? settings.data?.crashSoundUrl : "";
  const soundEnabled = phase === "FLYING" ? settings.data?.flightSoundEnabled : settings.data?.crashSoundEnabled;
  useEffect(() => {
    if (muted || !soundUrl || !soundEnabled || (phase !== "FLYING" && phase !== "CRASHED")) return;
    const audio = new Audio(soundUrl);
    audio.loop = phase === "FLYING";
    void audio.play().catch(() => undefined);
    return () => { audio.pause(); audio.src = ""; };
  }, [muted, phase, roundId, soundUrl, soundEnabled]);

  const send = async (action: GameAction) => {
    if (!token) {
      await navigate({ to: "/register" });
      return;
    }
    setMessage("");
    await client.cancelQueries({ queryKey: key });
    try {
      const result = await mutation.mutateAsync({ data: { ...action, accessToken: token } });
      client.setQueryData(key, result);
      setRetry(null);
      await client.invalidateQueries({ queryKey: ["dashboard"] });
    } catch (error) {
      setRetry(action);
      setMessage(`${error instanceof Error ? error.message : "Action haijakamilika."} Kagua historia; ukirudia, request ileile itatumika bila kukata salio mara mbili.`);
    } finally {
      await client.invalidateQueries({ queryKey: key });
    }
  };

  const act = (action: Omit<GameAction, "betId">, betId?: string) => {
    if (mutation.isPending || retry) return;
    if (!token) {
      void navigate({ to: "/register" });
      return;
    }
    if (action.action === "bet" && !state?.enabled) {
      setMessage("Dau zimesitishwa kwa sasa.");
      return;
    }
    if (action.action === "bet" && !state?.account?.canBet) {
      if (state?.account && !state.account.active) {
        setMessage("Akaunti yako imesitishwa. Wasiliana na admin.");
        return;
      }
      void navigate({ to: "/deposit" });
      return;
    }
    void send({ ...action, betId: betId ?? crypto.randomUUID() });
  };

  return <main className="mx-auto flex max-w-5xl flex-col gap-3 px-2.5 py-3 text-foreground sm:px-5">
    <header className="flex h-14 items-center justify-between gap-2 border-b border-border bg-card px-3">
      <div className="flex items-center gap-2"><h1 className="font-display text-3xl font-extrabold italic tracking-tight text-primary">Aviator<span className="ml-2 hidden text-[10px] not-italic tracking-widest text-muted-foreground sm:inline">CASH</span></h1><a href="#game-help" aria-label="Help & Rules" className="hidden sm:block"><CircleHelp className="size-4 text-muted-foreground" /></a></div>
      <div className="flex items-center gap-2 text-[11px]"><Link to="/dashboard" aria-label="Salio la wallet" className="whitespace-nowrap rounded-lg border border-border bg-background px-2 py-1.5 font-bold text-success">{state?.account ? formatMoney(state.account.balance) : "Salio: —"}</Link><Link to="/withdraw" className="rounded-lg border border-border bg-secondary px-2 py-1.5 font-bold text-secondary-foreground">Withdraw</Link><details className="relative"><summary aria-label="Open menu" className="flex size-8 cursor-pointer list-none items-center justify-center rounded-lg border border-border bg-secondary [&::-webkit-details-marker]:hidden"><Menu className="size-4" /></summary><nav aria-label="Game menu" className="absolute right-0 top-10 z-30 w-44 rounded-xl border border-border bg-card p-2 shadow-xl">{[{ to: "/dashboard", label: "Dashboard" }, { to: "/deposit", label: "Deposit" }, { to: "/withdraw", label: "Withdraw" }, { to: "/login", label: "Ingia" }, { to: "/register", label: "Jisajili" }].map((link) => <a key={link.label} href={link.to} className="block rounded-lg p-3 text-sm hover:bg-muted">{link.label}</a>)}</nav></details></div>
    </header>
    {(loading || query.isPending) && <p role="status" className="py-12 text-center text-muted-foreground">Inapakia mchezo wa server...</p>}
    {query.error && <><Notice message="Mchezo haupatikani kwa sasa. Jaribu tena." /><button onClick={() => void query.refetch()} className="flex gap-2 text-sm text-primary"><RefreshCw className="size-4" /> Jaribu tena</button></>}
    {message && <Notice message={message} />}
    {retry && <div className="panel flex flex-col gap-3 p-4"><p className="text-sm">Ombi halijathibitishwa. Kagua historia kabla ya kujaribu tena.</p><div className="flex flex-wrap gap-3"><button disabled={mutation.isPending || !token} onClick={() => void send(retry)} className="rounded-lg bg-primary px-4 py-2 font-bold text-primary-foreground">Kagua/rudia ombi lilelile</button><button disabled={mutation.isPending} onClick={() => { setRetry(null); setMessage(""); }} className="text-sm">Nimekagua historia</button></div></div>}
    {state && <>
      {!state.enabled && <Notice message="Dau zimesitishwa kwa sasa. Unaweza kutazama rounds." />}
      <div className="grid gap-2.5">
        <ClassicFlight round={state.round} />
        <button
          type="button"
          aria-label={predictionOpen ? "Funga Prediction" : "PREDICTION"}
          aria-expanded={predictionOpen}
          onClick={() => setPredictionOpen((open) => !open)}
          className="flex min-h-[4.1rem] items-center justify-center gap-2 rounded-2xl border border-fuchsia-300/50 bg-gradient-to-b from-fuchsia-500 via-purple-600 to-purple-700 px-4 py-3 text-sm font-extrabold tracking-wide text-white shadow-[0_5px_22px_rgba(168,35,255,0.28)] transition active:scale-[0.98]"
        >
          <Eye className="size-5" />
          {predictionOpen ? "FICHA PREDICTION" : "PREDICTION"}
        </button>
      </div>
      {predictionOpen && (() => {
        const recent = state.history.slice(0, 10).map((round) => round.multiplier).filter((value) => Number.isFinite(value) && value >= 1);
        const sorted = [...recent].sort((a, b) => a - b);
        const middle = Math.floor(sorted.length / 2);
        const estimate = sorted.length === 0 ? null : sorted.length % 2
          ? sorted[middle]
          : (sorted[middle - 1] + sorted[middle]) / 2;
        return (
          <section className="rounded-2xl border border-fuchsia-400/30 bg-[#17101f] p-4 shadow-[0_8px_24px_rgba(168,85,247,0.12)]" aria-live="polite">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-fuchsia-300">Historical estimate</p>
                <p className="mt-1 text-sm text-slate-300">Makadirio kutoka rounds 10 za mwisho</p>
              </div>
              <div className="text-right">
                <p className="text-2xl font-extrabold tabular-nums text-white">{estimate === null ? "—" : `${estimate.toFixed(2)}x`}</p>
                <p className="text-[11px] text-slate-400">{recent.length} rounds</p>
              </div>
            </div>
            <p className="mt-3 border-t border-white/10 pt-3 text-xs leading-relaxed text-slate-400">
              Haya ni makadirio ya wastani wa kati wa historia iliyopita tu. Hayatabiri wala kuthibitisha matokeo ya round ijayo; multiplier halisi hutolewa na server.
            </p>
          </section>
        );
      })()}
      <div className="flex items-center gap-2 rounded-xl border border-border bg-card px-2.5 py-1.5">
        <div className="flex flex-1 gap-1.5 overflow-x-auto" aria-label="Historia ya rounds">{state.history.map((round) => <button type="button" onClick={() => setHistoryOpen(!historyOpen)} key={round.id} className="shrink-0 rounded-full border border-border bg-secondary px-2.5 py-0.5 text-xs font-bold">{round.multiplier.toFixed(2)}x</button>)}</div>
        <button aria-label={muted ? "Washa sauti" : "Zima sauti"} onClick={() => setMuted(!muted)} className="flex size-8 shrink-0 items-center justify-center rounded-full border border-emerald-700/50 bg-emerald-950/60 text-emerald-400">{muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}</button><button aria-label="Round history" onClick={() => setHistoryOpen(!historyOpen)} className="flex size-8 shrink-0 items-center justify-center rounded-full border border-border bg-secondary"><History className="size-4" /></button>
      </div>
      {historyOpen && <section className="panel p-4"><h2 className="mb-3 font-bold">Round History</h2><div className="grid grid-cols-3 gap-2 text-xs">{state.history.map((round) => <p key={round.id}>#{round.id} · {round.multiplier.toFixed(2)}x</p>)}</div>{!state.history.length && <p className="text-sm text-muted-foreground">Hakuna rounds zilizokwisha bado.</p>}</section>}
      <section className="rounded-2xl border border-border bg-card px-3.5 py-3">
        <p className="text-sm font-extrabold">Dau halisi · Round #{state.round.id}</p>
        <p className="mt-1 text-sm text-foreground">{state.round.phase === "COUNTDOWN" ? `Dau zinafungwa baada ya ${state.round.countdown}s · 1.00x` : state.round.phase === "FLYING" ? `Ndege inapaa · ${state.round.multiplier.toFixed(2)}x` : `Round imefungwa · ${state.round.multiplier.toFixed(2)}x`}</p>
        <p className="text-xs text-muted-foreground">Dau na cashout hutumia round hii; matokeo yake yanathibitishwa na server.</p>
      </section>
      <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">{[1, 2].map((slot) => <ServerBetPanel key={slot} slot={slot} state={state} disabled={mutation.isPending || Boolean(query.error) || Boolean(retry) || loading} onAction={act} />)}</div>
      <section id="my-bets" className="panel scroll-mt-4 p-4"><div role="tablist" aria-label="Bet history" className="mb-4 grid grid-cols-3 rounded-full border border-border bg-background p-1">{["All Bets", "My Bets", "Top"].map((tab) => <button key={tab} role="tab" aria-selected={betTab === tab} onClick={() => setBetTab(tab)} className={`rounded-full py-1 text-xs font-bold ${betTab === tab ? "bg-muted text-foreground" : "text-muted-foreground"}`}>{tab}</button>)}</div><h2 className="font-bold">{betTab}</h2>
        {betTab === "My Bets" && !state.account && <p className="mt-4 text-sm"><Link to="/register" className="font-bold text-primary">Jisajili</Link> au <Link to="/login" className="font-bold text-primary">Ingia</Link> kuona dau zako.</p>}
        {betTab !== "My Bets" ? <PlayerBets round={state.round} roundId={state.round.id} top={betTab === "Top"} /> : <div className="mt-4 divide-y divide-border">{state.bets.map((bet) => <article key={bet.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"><div><p className="font-bold">#{bet.round_id} · Dau {bet.slot} · {formatMoney(bet.amount)}</p><p className="text-xs text-muted-foreground">{bet.status} {bet.cashout_multiplier ? `· ${bet.cashout_multiplier}x` : ""}</p></div><p className="font-bold text-success">{formatMoney(bet.payout)}</p></article>)}{!state.bets.length && <p className="py-4 text-sm text-muted-foreground">Bado hujaweka dau.</p>}</div>}
      </section>
    </>}
    <p id="game-help" className="text-xs leading-relaxed text-muted-foreground">18+ · Cheza kwa uwajibikaji. Hakuna ushindi unaohakikishwa. Dau TZS 500–1,000,000; auto cashout 1.10x–19.99x. Matokeo ya raundi na malipo huthibitishwa na server; makadirio ya mchoro ni ya kuonyesha tu.</p>
    {settings.data?.whatsappChannel && <a href={settings.data.whatsappChannel} target="_blank" rel="noopener noreferrer" className="fixed bottom-20 right-3 z-30 rounded-full bg-success px-4 py-4 text-sm font-bold text-background shadow-xl">WhatsApp</a>}
  </main>;
}
