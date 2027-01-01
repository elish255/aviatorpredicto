import { useEffect, useRef } from "react";
import { useFlightAnimation } from "@/hooks/use-flight-animation";
import type { GameState } from "@/lib/server-game";
export function ClassicFlight({ round }: { round: GameState["round"] }) {
  const visualMultiplier = useFlightAnimation(round);
  const c = useRef<HTMLCanvasElement>(null);
  const d = useRef({
    phase: round.phase,
    multiplier: round.multiplier,
    propellerAngle: 0,
    rayRotation: 0,
  });
  useEffect(() => {
    d.current.phase = round.phase;
    d.current.multiplier = visualMultiplier;
  }, [round.phase, visualMultiplier]);
  useEffect(() => {
    const g = c.current;
    if (!g) return;
    const C = g.getContext("2d");
    if (!C) return;
    let y = 0;
    const D = () => {
      const G = g.getBoundingClientRect(),
        k = Math.min(window.devicePixelRatio || 1, 2);
      {
        g.width = Math.max(300, Math.floor(G.width * k));
        g.height = Math.max(220, Math.floor(G.height * k));
        C.setTransform(k, 0, 0, k, 0, 0);
      }
    };
    D();
    const observer = new ResizeObserver(D);
    observer.observe(g);
    window.addEventListener("resize", D);
    const N = (G: number, k: number, K: number, te: number, fe: boolean) => {
        {
          C.save();
          C.translate(G, k);
          C.rotate(K);
          if (fe) C.globalAlpha = 0.72;
          C.fillStyle = "#D91438";
          C.beginPath();
          C.moveTo(-24, 1);
          C.lineTo(-32, -13);
          C.lineTo(-19, -11);
          C.lineTo(-15, -2);
          C.closePath();
          C.fill();
          C.fillStyle = "#F21B3F";
          C.shadowColor = "rgba(242, 27, 63, 0.45)";
          C.shadowBlur = 10;
          C.beginPath();
          C.moveTo(-25, 3);
          C.quadraticCurveTo(-8, -9, 18, -5);
          C.lineTo(27, -2);
          C.lineTo(27, 5);
          C.quadraticCurveTo(4, 10, -25, 5);
          C.closePath();
          C.fill();
          C.shadowBlur = 0;
          C.fillStyle = "#FF385C";
          C.beginPath();
          C.moveTo(-6, -7);
          C.lineTo(14, -14);
          C.lineTo(18, -9);
          C.lineTo(-2, -3);
          C.closePath();
          C.fill();
          C.fillStyle = "#B9102E";
          C.beginPath();
          C.moveTo(-4, 4);
          C.lineTo(10, 12);
          C.lineTo(15, 7);
          C.lineTo(3, 2);
          C.closePath();
          C.fill();
          C.fillStyle = "#18181F";
          C.beginPath();
          C.ellipse(2, -4, 6, 3, -0.1, 0, Math.PI * 2);
          C.fill();
          C.strokeStyle = "rgba(255,255,255,0.75)";
          C.lineWidth = 1.6;
          C.beginPath();
          C.moveTo(9, -1);
          C.lineTo(15, 4);
          C.moveTo(15, -1);
          C.lineTo(9, 4);
          C.stroke();
          C.strokeStyle = "#94A3B8";
          C.lineWidth = 1.8;
          C.beginPath();
          C.moveTo(4, 7);
          C.lineTo(8, 13);
          C.stroke();
          C.fillStyle = "#111318";
          C.beginPath();
          C.arc(8, 14, 3.2, 0, Math.PI * 2);
          C.fill();
          C.fillStyle = "#F8FAFC";
          C.beginPath();
          C.arc(28, 1, 2.6, 0, Math.PI * 2);
          C.fill();
          C.strokeStyle = "rgba(255, 255, 255, 0.85)";
          C.lineWidth = 2.4;
        }
        const de = 13 * Math.abs(Math.sin(te));
        {
          C.beginPath();
          C.moveTo(29, 1 - de);
          C.lineTo(29, 1 + de);
          C.stroke();
          C.restore();
        }
      },
      v = () => {
        const G = g.getBoundingClientRect(),
          k = G.width,
          K = G.height,
          te = d.current;
        {
          te.propellerAngle += te.phase === "FLYING" ? 0.55 : 0.18;
          te.rayRotation += te.phase === "FLYING" ? 0.0028 : 8e-4;
          C.fillStyle = "#090A0D";
          C.fillRect(0, 0, k, K);
        }
        const fe = 18,
          de = K - 18,
          we = 22,
          he = Math.hypot(k, K) * 1.15;
        {
          C.save();
          C.translate(fe, de);
          C.rotate(te.rayRotation);
        }
        for (let A = 0; A < we; A++)
          if (A % 2 === 0) {
            const P = (A / we) * Math.PI * 2,
              L = ((A + 0.55) / we) * Math.PI * 2;
            {
              C.fillStyle = "rgba(255, 255, 255, 0.025)";
              C.beginPath();
              C.moveTo(0, 0);
              C.arc(0, 0, he, P, L);
              C.closePath();
              C.fill();
            }
          }
        if ((C.restore(), te.phase === "FLYING")) {
          const A = C.createRadialGradient(k * 0.5, K * 0.45, 10, k * 0.5, K * 0.45, k * 0.36);
          {
            A.addColorStop(0, "rgba(56, 189, 248, 0.22)");
            A.addColorStop(0.6, "rgba(37, 99, 235, 0.08)");
            A.addColorStop(1, "rgba(9, 10, 13, 0)");
            C.fillStyle = A;
            C.fillRect(0, 0, k, K);
          }
        } else if (te.phase === "CRASHED") {
          const A = C.createRadialGradient(k * 0.5, K * 0.45, 10, k * 0.5, K * 0.45, k * 0.35);
          {
            A.addColorStop(0, "rgba(239, 68, 68, 0.2)");
            A.addColorStop(1, "rgba(9, 10, 13, 0)");
            C.fillStyle = A;
            C.fillRect(0, 0, k, K);
          }
        }
        const S = 22,
          T = K - 20;
        {
          C.strokeStyle = "rgba(255, 255, 255, 0.08)";
          C.lineWidth = 1;
          C.beginPath();
          C.moveTo(S, 8);
          C.lineTo(S, T);
          C.lineTo(k - 10, T);
          C.stroke();
        }
        for (let A = T - 18; A >= 18; A -= 18) {
          C.fillStyle = "rgba(56, 189, 248, 0.75)";
          C.beginPath();
          C.arc(S - 8, A, 2, 0, Math.PI * 2);
          C.fill();
        }
        for (let A = S + 22; A <= k - 16; A += 26) {
          C.fillStyle = "rgba(255, 255, 255, 0.75)";
          C.beginPath();
          C.arc(A, T + 9, 2, 0, Math.PI * 2);
          C.fill();
        }
        if (te.phase === "COUNTDOWN") N(S + 36, T - 16, -0.04, te.propellerAngle, !1);
        else {
          const A = Math.min(1, Math.max(0, Math.log(te.multiplier) / Math.log(10))),
            P = S + (k - S - 54) * (0.14 + A * 0.84),
            L = T - (T - 46) * Math.pow(A, 0.8),
            H = S + (P - S) * 0.54,
            M = T - (T - L) * 0.14,
            Mt = C.createLinearGradient(0, L, 0, T);
          {
            Mt.addColorStop(0, "rgba(225, 29, 72, 0.55)");
            Mt.addColorStop(1, "rgba(225, 29, 72, 0.18)");
            C.fillStyle = Mt;
            C.beginPath();
            C.moveTo(S, T);
            C.quadraticCurveTo(H, M, P, L);
            C.lineTo(P, T);
            C.closePath();
            C.fill();
            C.strokeStyle = "#FF1E42";
            C.lineWidth = 3.5;
            C.lineCap = "round";
            C.beginPath();
            C.moveTo(S, T);
            C.quadraticCurveTo(H, M, P, L);
            C.stroke();
          }
          const gt = Math.atan2(L - M, P - H);
          if (te.phase === "FLYING") N(P, L, gt, te.propellerAngle, false);
          else N(P + 18, L - 14, gt - 0.25, te.propellerAngle, true);
        }
        y = requestAnimationFrame(v);
      };
    return (
      (y = requestAnimationFrame(v)),
      () => {
        {
          cancelAnimationFrame(y);
          observer.disconnect();
          window.removeEventListener("resize", D);
        }
      }
    );
  }, []);
  const progress = Math.min(100, Math.max(8, (round.countdown / 5) * 100));
  return (
    <section
      aria-label="Ndege na multiplier"
      className="relative h-[240px] w-full overflow-hidden rounded-2xl border border-white/10 bg-[#090A0D] sm:h-[295px] lg:h-[340px]"
    >
      <canvas ref={c} aria-hidden="true" className="block size-full" />
      <span className="pointer-events-none absolute right-3 top-2.5 text-[11px] font-mono tabular-nums text-slate-500">
        #{round.id}
      </span>
      <div
        className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-4 text-center"
        aria-live={round.phase === "FLYING" ? "off" : "polite"}
      >
        {round.phase === "COUNTDOWN" ? (
          <div className="w-full max-w-xs space-y-3">
            <svg
              aria-hidden="true"
              viewBox="0 0 48 48"
              className="mx-auto size-11 animate-spin text-[#E11D48]"
              style={{ animationDuration: "2.2s" }}
              fill="none"
            >
              <circle cx="24" cy="24" r="4" fill="currentColor" />
              <path
                d="M24 20C21 12 20 5 24 5C28 5 27 12 24 20ZM24 28C27 36 28 43 24 43C20 43 21 36 24 28ZM28 24C36 21 43 20 43 24C43 28 36 27 28 24ZM20 24C12 27 5 28 5 24C5 20 12 21 20 24Z"
                fill="currentColor"
                opacity=".85"
              />
            </svg>
            <p className="text-sm font-semibold uppercase tracking-wide text-white sm:text-base">
              WAITING FOR NEXT ROUND
            </p>
            <div className="mx-auto h-1.5 w-40 overflow-hidden rounded-full bg-[#23262F]">
              <div
                className="h-full rounded-full bg-[#E11D48] transition-all duration-700"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        ) : (
          <div className="space-y-1.5">
            {round.phase === "CRASHED" && (
              <p className="text-base font-bold uppercase tracking-wider text-white sm:text-lg">
                FLEW AWAY!
              </p>
            )}
            <p
              className={`text-5xl font-extrabold tracking-tight tabular-nums sm:text-6xl lg:text-7xl ${round.phase === "CRASHED" ? "text-[#FF1E42]" : "text-white drop-shadow-[0_4px_24px_rgba(56,189,248,0.35)]"}`}
            >
              {round.multiplier.toFixed(2)}x
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
