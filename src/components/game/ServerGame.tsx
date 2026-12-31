import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Plane, RefreshCw, Volume2, VolumeX } from "lucide-react";
import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { actOnServerGame, getServerGame } from "@/lib/server-game.functions";
import type { GameAction } from "@/lib/server-game";
import { getSiteSettings } from "@/lib/site-settings.functions";
import { formatMoney } from "@/lib/format";
import { Notice } from "@/components/account/Notice";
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
  return <main className="mx-auto max-w-5xl space-y-4 px-3 py-4 sm:px-5">
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
      <h1 className="font-display text-3xl font-extrabold italic text-primary">Aviator</h1>
      <div className="flex items-center gap-3 text-xs"><Link to="/dashboard" aria-label="Salio la wallet" className="rounded-lg border border-border px-3 py-2 font-bold text-success">{state?.account ? formatMoney(state.account.balance) : "Salio: —"}</Link><Link to="/withdraw" className="font-bold">Withdraw</Link><button aria-label={muted ? "Washa sauti" : "Zima sauti"} onClick={() => setMuted(!muted)}>{muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}</button></div>
    </header>
    {(loading || query.isPending) && <p role="status" className="py-12 text-center">Inapakia mchezo wa server...</p>}
    {query.error && <Notice message={query.error instanceof Error ? query.error.message : "Mchezo haupatikani."} />}
    {query.error && <button onClick={() => void query.refetch()} className="flex gap-2 text-sm text-primary"><RefreshCw className="size-4" /> Jaribu tena</button>}
    {message && <Notice message={message} />}
    {retry && <div className="panel space-y-3 p-4"><p className="text-sm">Request haijathibitishwa. Historia inaweza tayari kuonyesha matokeo yake.</p><button disabled={mutation.isPending || !token} onClick={() => void send(retry)} className="rounded-lg bg-primary px-4 py-2 font-bold text-white">Kagua/rudia request ileile</button><button disabled={mutation.isPending} onClick={() => { setRetry(null); setMessage(""); }} className="ml-3 text-sm">Nimekagua historia</button></div>}
    {state && <>
      {!state.enabled && <Notice message="Dau zimesitishwa hadi usanidi na ukaguzi wa wallet ukamilike. Unaweza kutazama rounds." />}
      <div className="flex gap-2 overflow-x-auto pb-1" aria-label="Historia ya rounds">{state.history.map((round) => <span key={round.id} className="shrink-0 rounded-full bg-surface px-3 py-1 text-xs font-bold text-primary">{round.multiplier.toFixed(2)}x</span>)}</div>
      <section aria-label="Ndege na multiplier" className="panel relative flex min-h-64 flex-col items-center justify-center overflow-hidden bg-gradient-to-tr from-background via-card to-primary/10 sm:min-h-80">
        <p className="absolute right-4 top-3 text-xs text-muted-foreground">#{state.round.id} · server</p>
        <svg aria-hidden="true" viewBox="0 0 600 260" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full opacity-30"><path d="M0 250 Q 360 240 570 25" fill="none" stroke="currentColor" strokeWidth="4" className="text-primary" /></svg>
        <Plane aria-hidden="true" className={`mb-4 size-14 text-primary ${phase === "FLYING" ? "animate-pulse" : ""}`} />
        <p className={`font-display text-6xl font-extrabold ${phase === "CRASHED" ? "text-primary" : "text-foreground"}`}>{phase === "COUNTDOWN" ? `${state.round.countdown}s` : `${state.round.multiplier.toFixed(2)}x`}</p>
        <p className="mt-3 text-sm font-bold">{phase === "COUNTDOWN" ? "Weka dau kabla ya kupaa" : phase === "FLYING" ? "INAPAA" : "FLEW AWAY!"}</p>
      </section>
      <div className="grid gap-3 sm:grid-cols-2">{[1,2].map((slot) => <ServerBetPanel key={slot} slot={slot} state={state} disabled={mutation.isPending || Boolean(query.error) || Boolean(retry) || loading} onAction={act} />)}</div>
      <section id="my-bets" className="panel scroll-mt-4 p-4"><h2 className="font-bold">My Bets</h2><p className="mt-1 text-xs text-muted-foreground">Dau, salio na cashout huthibitishwa na server. Cashout hutumia muda wa kupokelewa na server, si multiplier uliyoiona kwenye simu. Auto cashout huhesabiwa kwenye database hata ukifunga ukurasa.</p>
        {!state.account && <p className="mt-4 text-sm"><Link to="/register" className="font-bold text-primary">Jisajili</Link> au <Link to="/login" className="font-bold text-primary">Ingia</Link> kuona dau zako.</p>}
        <div className="mt-4 divide-y divide-border">{state.bets.map((bet) => <article key={bet.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"><div><p className="font-bold">#{bet.round_id} · Dau {bet.slot} · {formatMoney(bet.amount)}</p><p className="text-xs text-muted-foreground">{bet.status} {bet.cashout_multiplier ? `· ${bet.cashout_multiplier}x` : ""}</p></div><p className="font-bold text-success">{formatMoney(bet.payout)}</p></article>)}</div>
      </section>
    </>}
    <p id="game-help" className="text-xs leading-relaxed text-muted-foreground">18+ · Cheza kwa uwajibikaji. Hakuna ushindi unaohakikishwa. Dau TZS 500–1,000,000; auto cashout 1.10x–19.99x. Mchezo mpya hutumia matokeo ya server, si sequence ya zamani. Malipo huzungushwa chini kwa desimali mbili.</p>
    {settings.data?.whatsappChannel && <a href={settings.data.whatsappChannel} target="_blank" rel="noopener noreferrer" className="inline-block rounded-xl bg-success px-4 py-3 text-sm font-bold text-success-foreground">WhatsApp</a>}
  </main>;
}
