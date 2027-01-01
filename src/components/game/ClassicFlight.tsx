import { useFlightAnimation } from "@/hooks/use-flight-animation";
import type { GameState } from "@/lib/server-game";
import { memo } from "react";

const FlightAxes = memo(function FlightAxes() {
  return <>
    <path d="M22 8 V240 H590" fill="none" stroke="white" strokeOpacity=".08" />
    {Array.from({ length: 13 }, (_, i) => <circle key={i} cx="14" cy={20 + i * 17} r="1.8" fill="#38bdf8" opacity=".7" />)}
    {Array.from({ length: 22 }, (_, i) => <circle key={i} cx={42 + i * 25} cy="250" r="1.8" fill="white" opacity=".7" />)}
  </>;
});

// Rendering only: callers supply either the folder visual or the wallet snapshot.
export function ClassicFlight({ round, interpolate = true }: { round: GameState["round"]; interpolate?: boolean }) {
  const visualPosition = useFlightAnimation(round, interpolate);
  const progress = Math.min(1, Math.max(0, Math.log(Math.max(1, visualPosition)) / Math.log(10)));
  const x = 22 + 510 * (0.14 + progress * 0.84);
  const y = 240 - 195 * progress ** 0.8;
  const controlX = 22 + (x - 22) * 0.54;
  const controlY = 240 - (240 - y) * 0.14;
  const angle = Math.atan2(y - controlY, x - controlX) * 180 / Math.PI;
  const curve = `M22 240 Q${controlX} ${controlY} ${x} ${y}`;
  return <section aria-label="Ndege na multiplier" className="relative h-60 overflow-hidden rounded-2xl border border-white/10 bg-[#090A0D] sm:h-[295px] lg:h-[340px]">
    <div className="pointer-events-none absolute -inset-full origin-bottom-left bg-[repeating-conic-gradient(from_0deg_at_25%_75%,transparent_0deg_12deg,rgba(255,255,255,0.025)_12deg_18deg)]" />
    <svg aria-hidden="true" viewBox="0 0 600 270" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
      <defs><linearGradient id="classic-flight-fill" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#e11d48" stopOpacity=".45" /><stop offset="1" stopColor="#e11d48" stopOpacity=".08" /></linearGradient></defs>
      <FlightAxes />
      {round.phase !== "COUNTDOWN" && <><path d={`${curve} L${x} 240 Z`} fill="url(#classic-flight-fill)" /><path d={curve} fill="none" stroke="#ff1e42" strokeWidth="3.5" /></>}
      <g data-testid="flight-position" transform={`translate(${round.phase === "COUNTDOWN" ? 65 : x},${round.phase === "COUNTDOWN" ? 224 : y}) rotate(${round.phase === "COUNTDOWN" ? -3 : angle})`} opacity={round.phase === "CRASHED" ? .5 : 1}>
        <path d="M-25 3 L-33 -13 L-20 -11 L-15 -2 Q4 -12 22 -5 L30 -1 L28 6 Q2 13 -25 6Z" fill="#f21b3f" />
        <path d="M-7 -6 L13 -16 L19 -10 L-1 -2Z" fill="#ff385c" /><path d="M-4 5 L11 16 L16 10 L3 3Z" fill="#b9102e" />
        <ellipse cx="3" cy="-4" rx="6" ry="3" fill="#18181f" /><path d="M5 8 L9 15" stroke="#94a3b8" /><circle cx="9" cy="16" r="3" fill="#111318" /><path d="M31 -12 V13" stroke="white" strokeWidth="2" className={round.phase === "FLYING" ? "origin-[31px_0px] animate-[pulse_0.12s_linear_infinite]" : ""} />
      </g>
    </svg>
    <span className="absolute right-3 top-2 text-[11px] text-slate-500">#{round.id}</span>
    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
      {round.phase === "COUNTDOWN" ? <><p className="text-sm font-semibold">WAITING FOR NEXT ROUND</p><p className="mt-3 text-3xl font-bold text-[#ff1e42]">{round.countdown}s</p><div className="mt-3 h-1.5 w-40 overflow-hidden rounded-full bg-[#23262f]"><div className="h-full bg-[#e11d48] transition-all" style={{ width: `${Math.min(100, round.countdown * 20)}%` }} /></div></> : <><p className="mb-1 text-base font-bold tracking-wide">{round.phase === "CRASHED" ? "FLEW AWAY!" : ""}</p><p className={`text-5xl font-extrabold tracking-tight sm:text-6xl lg:text-7xl ${round.phase === "CRASHED" ? "text-[#ff1e42]" : "text-white"}`}>{round.multiplier.toFixed(2)}x</p></>}
    </div>
  </section>;
}
