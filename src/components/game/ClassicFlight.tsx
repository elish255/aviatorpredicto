import { useFlightAnimation } from "@/hooks/use-flight-animation";
import type { GameState } from "@/lib/server-game";

export function ClassicFlight({ round }: { round: GameState["round"] }) {
  const visualPosition = useFlightAnimation(round);
  const progress = Math.min(1, Math.max(0, Math.log(Math.max(1, visualPosition)) / Math.log(10)));
  const x = 22 + 510 * (0.14 + progress * 0.84);
  const y = 240 - 195 * progress ** 0.8;
  const curve = `M22 240 Q${22 + (x - 22) * 0.54} ${240 - (240 - y) * 0.14} ${x} ${y}`;
  return <section aria-label="Ndege na multiplier" className="relative h-60 overflow-hidden rounded-2xl border border-border bg-[repeating-linear-gradient(150deg,#0c0d12_0px,#0c0d12_62px,#101116_63px,#101116_126px)] sm:h-[295px] lg:h-[340px]">
    <svg aria-hidden="true" viewBox="0 0 600 270" preserveAspectRatio="none" className="absolute inset-0 size-full">
      <path d="M22 8 V240 H590" fill="none" stroke="currentColor" strokeOpacity=".12" />
      {Array.from({ length: 13 }, (_, index) => <circle key={`vertical-${index}`} cx="14" cy={20 + index * 17} r="1.8" fill="currentColor" opacity=".35" />)}
      {Array.from({ length: 22 }, (_, index) => <circle key={`horizontal-${index}`} cx={42 + index * 25} cy="250" r="1.8" fill="currentColor" opacity=".35" />)}
      {round.phase !== "COUNTDOWN" && <><path d={`${curve} L${x} 240 Z`} fill="currentColor" fillOpacity=".08" /><path d={curve} fill="none" stroke="var(--primary)" strokeWidth="3.5" /></>}
      <g data-testid="flight-position" transform={`translate(${round.phase === "COUNTDOWN" ? 65 : x},${round.phase === "COUNTDOWN" ? 224 : y}) rotate(${round.phase === "COUNTDOWN" ? -3 : -14})`} opacity={round.phase === "CRASHED" ? .5 : 1}>
        <path d="M-25 3 L-33 -13 L-20 -11 L-15 -2 Q4 -12 22 -5 L30 -1 L28 6 Q2 13 -25 6Z" fill="hsl(var(--primary))" />
        <path d="M-7 -6 L13 -16 L19 -10 L-1 -2Z" fill="hsl(var(--primary))" /><path d="M-4 5 L11 16 L16 10 L3 3Z" fill="currentColor" opacity=".55" />
        <ellipse cx="3" cy="-4" rx="6" ry="3" fill="currentColor" /><path d="M5 8 L9 15" stroke="currentColor" /><circle cx="9" cy="16" r="3" fill="currentColor" /><path d="M31 -12 V13" stroke="currentColor" strokeWidth="2" className={round.phase === "FLYING" ? "origin-[31px_0px] animate-[pulse_0.12s_linear_infinite]" : ""} />
      </g>
    </svg>
    <span className="absolute right-3 top-2 text-[11px] text-muted-foreground">#{round.id}</span>
    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
      {round.phase === "COUNTDOWN" ? <><p className="text-sm font-semibold">WAITING FOR NEXT ROUND</p><p className="mt-3 text-3xl font-bold text-primary">{round.countdown}s</p><div className="mt-3 h-1.5 w-40 overflow-hidden rounded-full bg-muted"><div className="h-full bg-primary transition-all" style={{ width: `${Math.min(100, round.countdown * 20)}%` }} /></div></> : <><p className="mb-1 text-base font-bold tracking-wide">{round.phase === "CRASHED" ? "FLEW AWAY!" : ""}</p><p className={`text-5xl font-extrabold tracking-tight sm:text-6xl lg:text-7xl ${round.phase === "CRASHED" ? "text-primary" : "text-foreground"}`}>{round.multiplier.toFixed(2)}x</p></>}
    </div>
  </section>;
}
