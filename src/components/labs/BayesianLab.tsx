"use client";

import React, { useMemo, useState } from "react";
import { AlertTriangle, Bug, Sparkles } from "lucide-react";
import { runBayesianSimulation } from "@/lib/mlMath";

export function BayesianLab() {
  const [nPerArm, setNPerArm] = useState(500);
  const [trueLiftPct, setTrueLiftPct] = useState(2.2);
  const [priorStrength, setPriorStrength] = useState(20);
  const [injectBots, setInjectBots] = useState(false);
  const [stubbornPrior, setStubbornPrior] = useState(false);
  const [earlyPeek, setEarlyPeek] = useState(false);

  const res = useMemo(
    () =>
      runBayesianSimulation({
        nPerArm,
        trueLiftPct,
        priorStrength,
        injectBots,
        stubbornPrior,
        earlyPeek,
      }),
    [nPerArm, trueLiftPct, priorStrength, injectBots, stubbornPrior, earlyPeek]
  );

  // SVG dimensions
  const W = 640;
  const H = 250;
  const padL = 44;
  const padR = 20;
  const padT = 18;
  const padB = 34;
  const xMin = 0.02;
  const xMax = 0.28;
  const maxY = Math.max(
    1,
    ...res.controlCurve.map((p) => p.y),
    ...res.variantCurve.map((p) => p.y)
  );

  const sx = (x: number) => padL + ((x - xMin) / (xMax - xMin)) * (W - padL - padR);
  const sy = (y: number) => H - padB - (y / (maxY * 1.1)) * (H - padT - padB);

  const toAreaPath = (pts: { x: number; y: number }[]) => {
    if (!pts.length) return "";
    const line = pts.map((p, i) => `${i === 0 ? "M" : "L"} ${sx(p.x).toFixed(1)} ${sy(p.y).toFixed(1)}`).join(" ");
    return `${line} L ${sx(pts[pts.length - 1].x).toFixed(1)} ${sy(0).toFixed(1)} L ${sx(pts[0].x).toFixed(1)} ${sy(0).toFixed(1)} Z`;
  };
  const toLinePath = (pts: { x: number; y: number }[]) =>
    pts.map((p, i) => `${i === 0 ? "M" : "L"} ${sx(p.x).toFixed(1)} ${sy(p.y).toFixed(1)}`).join(" ");

  const activeBugs = [
    injectBots && "18% bot sessions hit Control with 0% conversions -> Control artificially drops and Variant looks like a huge fake winner!",
    stubbornPrior && "Stubborn Beta(84, 296) prior (380 fake users at 22%) drags BOTH posteriors far right of observed reality!",
    earlyPeek && "Peeking at n=45 per arm leaves huge overlapping posteriors — don't ship on tiny noisy samples!",
  ].filter(Boolean) as string[];

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/65 p-5 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-400">
            <Sparkles className="h-3.5 w-3.5" />
            Interactive Lab: Beta-Binomial Posterior Updating
          </div>
          <h3 className="text-lg font-semibold text-slate-100 mt-0.5">
            Checkout Conversion Posterior — Inject Real-World Data Bugs Live
          </h3>
        </div>
        <button
          type="button"
          onClick={() => {
            setNPerArm(500);
            setTrueLiftPct(2.2);
            setPriorStrength(20);
            setInjectBots(false);
            setStubbornPrior(false);
            setEarlyPeek(false);
          }}
          className="self-start sm:self-auto rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs text-slate-300 hover:border-slate-500 transition cursor-pointer"
        >
          Reset Clean State
        </button>
      </div>

      {/* Bug Injector Switches */}
      <div className="rounded-xl border border-rose-500/25 bg-rose-950/15 p-3.5">
        <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-rose-300 mb-2.5">
          <Bug className="h-3.5 w-3.5" />
          Break the Dataset (Real-World Pitfall Toggles)
        </div>
        <div className="flex flex-wrap gap-2">
          {[
            { label: "Inject Bot Traffic on Control", active: injectBots, toggle: () => setInjectBots((v) => !v) },
            { label: "Use Stubborn Wrong Prior (22%)", active: stubbornPrior, toggle: () => setStubbornPrior((v) => !v) },
            { label: "Early Peek (n=45)", active: earlyPeek, toggle: () => setEarlyPeek((v) => !v) },
          ].map((b) => (
            <button
              key={b.label}
              type="button"
              onClick={b.toggle}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold border transition cursor-pointer ${
                b.active
                  ? "bg-rose-500/25 border-rose-400 text-rose-100 shadow-sm shadow-rose-500/20"
                  : "bg-slate-900/80 border-slate-700 text-slate-300 hover:border-slate-500"
              }`}
            >
              {b.active ? "● ACTIVE: " : "+ "}
              {b.label}
            </button>
          ))}
        </div>
      </div>

      {/* Sliders */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <label className="block space-y-1.5">
          <div className="flex justify-between text-xs">
            <span className="text-slate-400">Sessions per arm (n)</span>
            <span className="font-mono text-sky-300 font-semibold">{res.nPerArm}</span>
          </div>
          <input
            type="range"
            min={50}
            max={2000}
            step={50}
            disabled={earlyPeek}
            value={nPerArm}
            onChange={(e) => setNPerArm(Number(e.target.value))}
            className="w-full disabled:opacity-40"
          />
        </label>

        <label className="block space-y-1.5">
          <div className="flex justify-between text-xs">
            <span className="text-slate-400">True Variant Lift</span>
            <span className="font-mono text-emerald-300 font-semibold">
              {trueLiftPct >= 0 ? "+" : ""}
              {trueLiftPct.toFixed(1)}%
            </span>
          </div>
          <input
            type="range"
            min={-2}
            max={5}
            step={0.2}
            value={trueLiftPct}
            onChange={(e) => setTrueLiftPct(Number(e.target.value))}
            className="w-full"
          />
        </label>

        <label className="block space-y-1.5">
          <div className="flex justify-between text-xs">
            <span className="text-slate-400">Prior Strength (pseudo-users)</span>
            <span className="font-mono text-amber-300 font-semibold">{stubbornPrior ? "380 (Locked)" : priorStrength}</span>
          </div>
          <input
            type="range"
            min={2}
            max={200}
            step={2}
            disabled={stubbornPrior}
            value={priorStrength}
            onChange={(e) => setPriorStrength(Number(e.target.value))}
            className="w-full disabled:opacity-40"
          />
        </label>
      </div>

      {/* Live Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
          <div className="text-[11px] text-slate-400">P(Variant &gt; Control)</div>
          <div
            className={`text-xl font-mono font-bold mt-0.5 ${
              res.probVariantBeatsControl >= 0.95 ? "text-emerald-400" : "text-amber-300"
            }`}
          >
            {(res.probVariantBeatsControl * 100).toFixed(1)}%
          </div>
          <div className="text-[11px] text-slate-500">Ship target: &ge; 95%</div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
          <div className="text-[11px] text-slate-400">Expected Loss (if wrong)</div>
          <div className="text-xl font-mono font-bold text-sky-300 mt-0.5">
            {(res.expectedLoss * 100).toFixed(3)}%
          </div>
          <div className="text-[11px] text-slate-500">Tolerance: &lt; 0.200%</div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
          <div className="text-[11px] text-slate-400">Control Posterior Mean</div>
          <div className="text-xl font-mono font-bold text-slate-200 mt-0.5">
            {(res.controlMean * 100).toFixed(2)}%
          </div>
          <div className="text-[11px] text-slate-500">
            Observed: {(res.observedControlRate * 100).toFixed(1)}% ({res.kControl}/{res.nPerArm})
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
          <div className="text-[11px] text-slate-400">Variant Posterior Mean</div>
          <div className="text-xl font-mono font-bold text-emerald-300 mt-0.5">
            {(res.variantMean * 100).toFixed(2)}%
          </div>
          <div className="text-[11px] text-slate-500">
            Observed: {(res.observedVariantRate * 100).toFixed(1)}% ({res.kVariant}/{res.nPerArm})
          </div>
        </div>
      </div>

      {/* SVG Posterior Distribution Plot */}
      <div className="rounded-xl border border-slate-800 bg-[#070B12] p-3 overflow-x-auto">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto min-w-[460px]">
          {/* Horizontal grid */}
          {[0.25, 0.5, 0.75, 1].map((frac) => (
            <line
              key={frac}
              x1={padL}
              x2={W - padR}
              y1={sy(maxY * frac)}
              y2={sy(maxY * frac)}
              stroke="#1e293b"
              strokeDasharray="3 4"
            />
          ))}
          {/* X ticks */}
          {[0.04, 0.08, 0.12, 0.16, 0.2, 0.24].map((tick) => (
            <g key={tick}>
              <line x1={sx(tick)} x2={sx(tick)} y1={padT} y2={H - padB} stroke="#1e293b" strokeWidth={0.8} />
              <text x={sx(tick)} y={H - 12} textAnchor="middle" fill="#94a3b8" fontSize={11} fontFamily="monospace">
                {(tick * 100).toFixed(0)}%
              </text>
            </g>
          ))}

          {/* Control Posterior */}
          <path d={toAreaPath(res.controlCurve)} fill="rgba(56, 189, 248, 0.20)" />
          <path d={toLinePath(res.controlCurve)} fill="none" stroke="#38bdf8" strokeWidth={2.5} />

          {/* Variant Posterior */}
          <path d={toAreaPath(res.variantCurve)} fill="rgba(16, 185, 129, 0.22)" />
          <path d={toLinePath(res.variantCurve)} fill="none" stroke="#10b981" strokeWidth={2.5} />

          {/* Observed raw markers */}
          <line
            x1={sx(res.observedControlRate)}
            x2={sx(res.observedControlRate)}
            y1={padT + 8}
            y2={H - padB}
            stroke="#38bdf8"
            strokeDasharray="4 3"
            strokeWidth={1.2}
          />
          <line
            x1={sx(res.observedVariantRate)}
            x2={sx(res.observedVariantRate)}
            y1={padT + 8}
            y2={H - padB}
            stroke="#10b981"
            strokeDasharray="4 3"
            strokeWidth={1.2}
          />

          {/* Legend */}
          <g transform={`translate(${padL + 10}, ${padT + 6})`}>
            <rect width="10" height="10" rx="2" fill="#38bdf8" />
            <text x="16" y="9" fill="#cbd5e1" fontSize={11}>Control Posterior</text>
            <rect x="128" width="10" height="10" rx="2" fill="#10b981" />
            <text x="144" y="9" fill="#cbd5e1" fontSize={11}>Variant Posterior</text>
            <text x="262" y="9" fill="#64748b" fontSize={10}>(dashed = raw observed rate)</text>
          </g>
        </svg>
      </div>

      {/* Diagnostic Alert when bugs are active */}
      {activeBugs.length > 0 && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5 space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-300">
            <AlertTriangle className="h-4 w-4" />
            What Just Went Wrong:
          </div>
          {activeBugs.map((msg, i) => (
            <p key={i} className="text-xs sm:text-sm text-amber-100/90">
              • {msg}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}
