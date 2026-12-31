import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { CircleHelp, Eye, History, Menu, RefreshCw, Volume2, VolumeX } from "lucide-react";
import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { actOnServerGame, getServerGame } from "@/lib/server-game.functions";
import type { GameAction } from "@/lib/server-game";
import { getSiteSettings } from "@/lib/site-settings.functions";
import { formatMoney } from "@/lib/format";
import { Notice } from "@/components/account/Notice";
import { ClassicFlight } from "./ClassicFlight";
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
  const [betTab, setBetTab] = useState("My Bets");
  const [muted, setMuted] = useState(true);
  const [retry, setRetry] = useState<GameAction | null>(null);
  const key = ["server-game", token ?? "guest"];
  const mutation = useMutation({ mutationFn: perform });
  const query = useQuery({ queryKey: key, queryFn: () => getState({ data: token ? { accessToken: token } : {} }), enabled: !loading, refetchInterval: mutation.isPending ? false : 1000, retry: false, gcTime: 0 });
  const settings = useQuery({ queryKey: ["site-settings"], queryFn: () => fetchSettings(), refetchInterval: 15000, retry: false });
  const state = query.data;
  const hasState = Boolean(state);
  useEffect(() => {
    if (!hasState) return;
    const target = window.location.hash === "#my-bets" ? "my-bets" : window.location.hash === "#game-help" ? "game-help" : "";
    if (target) document.getElementById(target)?.scrollIntoView();
  }, [hasState]);
  const phase = state?.round.phase;
  const roundId = state?.round.id;
  const soundUrl = phase === "FLYING" ? settings.data?.flightSoundUrl : phase === "CRASHED" ? settings.data?.crashSoundUrl : "";
  const soundEnabled = phase === "FLYING" ? settings.data?.flightSoundEnabled : settings.data?.crashSoundEnabled;
  useEffect(() => {
    if (muted || !soundUrl || !soundEnabled || (phase !== "FLYING" && phase !== "CRASHED")) return;
    const audio = new Audio(soundUrl); audio.loop = phase === "FLYING";
    void audio.play().catch(() => { /* Browser requires an explicit interaction before sound. */ });
    return () => { audio.pause(); audio.src = ""; };
  }, [muted, phase, roundId, soundUrl, soundEnabled]);

  const send = async (action: GameAction) => {
    if (!token) { await navigate({ to: "/register" }); return; }
    setMessage("");
    // Pause polling so an older response cannot overwrite the action's balance.
    await client.cancelQueries({ queryKey: key });
    try {
      const result = await mutation.mutateAsync({ data: { ...action, accessToken: token } });
      client.setQueryData(key, result); setRetry(null);
      await client.invalidateQueries({ queryKey: ["dashboard"] });
    } catch (error) {
      setRetry(action);
      setMessage(`${error instanceof Error ? error.message : "Action haijakamilika."} Kagua historia; ukirudia, request ileile itatumika bila kukata salio mara mbili.`);
    } finally { await client.invalidateQueries({ queryKey: key }); }
  };
  const act = (action: Omit<GameAction, "betId">, betId?: string) => {
    if (mutation.isPending || retry) return;
    if (!token) { void navigate({ to: "/register" }); return; }
    if (action.action === "bet" && !state?.enabled) { setMessage("Dau zimesitishwa kwa sasa."); return; }
    if (action.action === "bet" && !state?.account?.canBet) {
      if (state?.account && !state.account.active) { setMessage("Akaunti yako imesitishwa. Wasiliana na admin."); return; }
      void navigate({ to: "/deposit" }); return;
    }
    void send({ ...action, betId: betId ?? crypto.randomUUID() });
  };
  return <main className="mx-auto max-w-5xl space-y-3 px-2.5 py-3 text-[#f5f7fa] sm:px-5">
    <header className="flex h-14 items-center justify-between gap-2 border-b border-white/10 bg-[#131418] px-3">
      <div className="flex items-center gap-2"><h1 className="font-display text-3xl font-extrabold italic tracking-tight text-[#ff1e42]">Aviator<span className="ml-2 hidden text-[10px] not-italic tracking-widest text-slate-400 sm:inline">CASH</span></h1><a href="#game-help" aria-label="Help & Rules" className="hidden sm:block"><CircleHelp className="size-4 text-slate-400" /></a></div>
      <div className="flex items-center gap-2 text-[11px]"><Link to="/dashboard" aria-label="Salio la wallet" className="whitespace-nowrap rounded-lg border border-white/10 bg-[#0d1016] px-2 py-1.5 font-bold text-[#22c55e]">{state?.account ? formatMoney(state.account.balance) : "Salio: —"}</Link><Link to="/withdraw" className="rounded-lg border border-purple-400/40 bg-[#1c1e26] px-2 py-1.5 font-bold text-purple-100">Withdraw</Link><details className="relative"><summary aria-label="Open menu" className="flex size-8 cursor-pointer list-none items-center justify-center rounded-lg border border-white/10 bg-[#1c1e26] [&::-webkit-details-marker]:hidden"><Menu className="size-4" /></summary><nav aria-label="Game menu" className="absolute right-0 top-10 z-30 w-44 space-y-1 rounded-xl border border-white/10 bg-[#131418] p-2 shadow-xl">{[{ to: "/dashboard", label: "Dashboard" }, { to: "/deposit", label: "Deposit" }, { to: "/withdraw", label: "Withdraw" }, { to: "/login", label: "Ingia" }, { to: "/register", label: "Jisajili" }].map((link) => <a key={link.label} href={link.to} className="block rounded-lg p-3 text-sm hover:bg-white/5">{link.label}</a>)}</nav></details></div>
    </header>
    {(loading || query.isPending) && <p role="status" className="py-12 text-center">Inapakia mchezo wa server...</p>}
    {query.error && <Notice message={query.error instanceof Error ? query.error.message : "Mchezo haupatikani."} />}
    {query.error && <button onClick={() => void query.refetch()} className="flex gap-2 text-sm text-primary"><RefreshCw className="size-4" /> Jaribu tena</button>}
    {message && <Notice message={message} />}
    {retry && <div className="panel space-y-3 p-4"><p className="text-sm">Request haijathibitishwa. Historia inaweza tayari kuonyesha matokeo yake.</p><button disabled={mutation.isPending || !token} onClick={() => void send(retry)} className="rounded-lg bg-primary px-4 py-2 font-bold text-white">Kagua/rudia request ileile</button><button disabled={mutation.isPending} onClick={() => { setRetry(null); setMessage(""); }} className="ml-3 text-sm">Nimekagua historia</button></div>}
    {state && <>
      {!state.enabled && <Notice message="Dau zimesitishwa hadi usanidi na ukaguzi wa wallet ukamilike. Unaweza kutazama rounds." />}
      <div className="flex items-center gap-2 rounded-xl border border-white/5 bg-[#131418] px-2.5 py-1.5">
        <div className="flex flex-1 gap-1.5 overflow-x-auto" aria-label="Historia ya rounds">{state.history.map((round) => <button type="button" onClick={() => setHistoryOpen(!historyOpen)} key={round.id} className={`shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-bold ${round.multiplier >= 10 ? "border-pink-500/20 bg-pink-500/10 text-pink-400" : round.multiplier >= 2 ? "border-purple-500/20 bg-purple-500/10 text-purple-400" : "border-white/5 bg-[#171921] text-sky-400"}`}>{round.multiplier.toFixed(2)}x</button>)}</div>
        <button aria-label={muted ? "Washa sauti" : "Zima sauti"} onClick={() => setMuted(!muted)} className="flex h-7 w-8 shrink-0 items-center justify-center rounded-full border border-green-500/30 bg-[#102618] text-green-400">{muted ? <VolumeX className="size-3.5" /> : <Volume2 className="size-3.5" />}</button><button aria-label="Round history" onClick={() => setHistoryOpen(!historyOpen)} className="flex h-7 w-8 shrink-0 items-center justify-center rounded-full border border-white/10 bg-[#1c1e26]"><History className="size-3.5" /></button>
      </div>
      {historyOpen && <section className="panel p-4"><h2 className="mb-3 font-bold">Round History</h2><div className="grid grid-cols-3 gap-2 text-xs">{state.history.map((round) => <p key={round.id}>#{round.id} · {round.multiplier.toFixed(2)}x</p>)}</div>{!state.history.length && <p className="text-sm text-slate-400">Hakuna rounds zilizokwisha bado.</p>}</section>}
      <div className="grid gap-2.5 sm:grid-cols-[1fr_144px]">
        <ClassicFlight round={state.round} />
        <button aria-label="PREDICTION" onClick={() => setPredictionOpen(!predictionOpen)} className="flex min-h-15 items-center justify-center gap-2 rounded-2xl border border-purple-200/40 bg-gradient-to-b from-[#a855f7] to-[#7e22ce] px-4 py-3 text-sm font-extrabold tracking-wide text-white shadow-[0_0_24px_rgba(168,85,247,0.25)] sm:flex-col"><Eye className="size-5" />PREDICTION</button>
      </div>
      {predictionOpen && <Notice message="Matokeo ya round ijayo hayaonyeshwi wala kutabirika. History inaonyesha rounds zilizokwisha tu; si ahadi ya ushindi." />}
      <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">{[1,2].map((slot) => <ServerBetPanel key={slot} slot={slot} state={state} disabled={mutation.isPending || Boolean(query.error) || Boolean(retry) || loading} onAction={act} />)}</div>
      <section id="my-bets" className="panel scroll-mt-4 p-4"><div role="tablist" aria-label="Bet history" className="mb-4 grid grid-cols-3 rounded-full border border-white/5 bg-[#0e0f13] p-1">{["All Bets", "My Bets", "Top"].map((tab) => <button key={tab} role="tab" aria-selected={betTab === tab} onClick={() => setBetTab(tab)} className={`rounded-full py-1 text-xs font-bold ${betTab === tab ? "bg-[#2c2f39] text-white" : "text-slate-400"}`}>{tab}</button>)}</div><h2 className="font-bold">{betTab}</h2>{betTab !== "My Bets" && <p className="mt-2 text-xs text-slate-400">Dau za akaunti yako pekee zinaonyeshwa hapa; si miamala ya watu wengine.</p>}<p className="mt-1 text-xs text-muted-foreground">Dau, salio na cashout huthibitishwa na server. Cashout hutumia muda wa kupokelewa na server, si multiplier uliyoiona kwenye simu. Auto cashout huhesabiwa kwenye database hata ukifunga ukurasa.</p>
        {!state.account && <p className="mt-4 text-sm"><Link to="/register" className="font-bold text-primary">Jisajili</Link> au <Link to="/login" className="font-bold text-primary">Ingia</Link> kuona dau zako.</p>}
        <div className="mt-4 divide-y divide-border">{(betTab === "Top" ? state.bets.toSorted((a, b) => b.payout - a.payout) : state.bets).map((bet) => <article key={bet.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"><div><p className="font-bold">#{bet.round_id} · Dau {bet.slot} · {formatMoney(bet.amount)}</p><p className="text-xs text-muted-foreground">{bet.status} {bet.cashout_multiplier ? `· ${bet.cashout_multiplier}x` : ""}</p></div><p className="font-bold text-success">{formatMoney(bet.payout)}</p></article>)}</div>
      </section>
    </>}
    <p id="game-help" className="text-xs leading-relaxed text-muted-foreground">18+ · Cheza kwa uwajibikaji. Hakuna ushindi unaohakikishwa. Dau TZS 500–1,000,000; auto cashout 1.10x–19.99x. Mchezo mpya hutumia matokeo ya server, si sequence ya zamani. Malipo huzungushwa chini kwa desimali mbili.</p>
    {settings.data?.whatsappChannel && <a href={settings.data.whatsappChannel} target="_blank" rel="noopener noreferrer" className="fixed bottom-20 right-3 z-30 rounded-full bg-[#22c55e] px-4 py-4 text-sm font-bold text-white shadow-xl">WhatsApp</a>}
  </main>;
}
