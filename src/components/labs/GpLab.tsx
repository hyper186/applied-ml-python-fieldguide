"use client";

import React, { useMemo, useState } from "react";
import { AlertTriangle, Bug, Sparkles } from "lucide-react";
import { runGpSimulation } from "@/lib/mlMath";

export function GpLab() {
  const [lengthScale, setLengthScale] = useState(9.5);
  const [kernelType, setKernelType] = useState<"matern32" | "rbf">("matern32");
  const [omitWhiteKernel, setOmitWhiteKernel] = useState(false);
  const [includeBlindSpotGap, setIncludeBlindSpotGap] = useState(true);
  const [injectRogueSpikes, setInjectRogueSpikes] = useState(false);
  const [showExtrapolation, setShowExtrapolation] = useState(false);

  const res = useMemo(
    () =>
      runGpSimulation({
        lengthScale,
        kernelType,
        omitWhiteKernel,
        includeBlindSpotGap,
        injectRogueSpikes,
        showExtrapolation,
      }),
    [lengthScale, kernelType, omitWhiteKernel, includeBlindSpotGap, injectRogueSpikes, showExtrapolation]
  );

  const W = 640;
  const H = 290;
  const padL = 48;
  const padR = 20;
  const padT = 18;
  const padB = 38;
  const xMin = -2;
  const xMax = showExtrapolation ? 58 : 42;
  const yMin = 10;
  const yMax = 58;

  const sx = (x: number) => padL + ((x - xMin) / (xMax - xMin)) * (W - padL - padR);
  const sy = (y: number) => H - padB - ((y - yMin) / (yMax - yMin)) * (H - padT - padB);

  const bandPath = [
    ...res.curve.map((p, i) => `${i === 0 ? "M" : "L"} ${sx(p.x).toFixed(1)} ${sy(Math.min(yMax, p.upper)).toFixed(1)}`),
    ...[...res.curve].reverse().map((p) => `L ${sx(p.x).toFixed(1)} ${sy(Math.max(yMin, p.lower)).toFixed(1)}`),
    "Z",
  ].join(" ");

  const meanPath = res.curve
    .map((p, i) => `${i === 0 ? "M" : "L"} ${sx(p.x).toFixed(1)} ${sy(Math.max(yMin, Math.min(yMax, p.mean))).toFixed(1)}`)
    .join(" ");

  const truePath = res.curve
    .map((p, i) => `${i === 0 ? "M" : "L"} ${sx(p.x).toFixed(1)} ${sy(Math.max(yMin, Math.min(yMax, p.trueY))).toFixed(1)}`)
    .join(" ");

  const notes = [
    omitWhiteKernel &&
      "WhiteKernel REMOVED: The GP thinks sensor readings have zero noise, so the green curve frantically zig-zags through every noisy dot and error bars collapse falsely to ~0 at observed points!",
    injectRogueSpikes &&
      "2 Rogue Sensor Spikes injected: Because a GP assumes Gaussian noise, the smooth posterior bends sharply toward the malfunctioning sensor reading!",
    showExtrapolation &&
      "Extrapolation (>42°C): Watch the green GP mean silently droop back toward the dataset average while the true dashed thermal curve keeps climbing! Always gate on pred_std!",
  ].filter(Boolean) as string[];

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/65 p-5 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-400">
            <Sparkles className="h-3.5 w-3.5" />
            Interactive Lab: Real Cholesky Gaussian Process Regression
          </div>
          <h3 className="text-lg font-semibold text-slate-100 mt-0.5">
            Sensor Telemetry Posterior Mean &amp; ±95% Uncertainty Band
          </h3>
        </div>
        <button
          type="button"
          onClick={() => {
            setLengthScale(9.5);
            setKernelType("matern32");
            setOmitWhiteKernel(false);
            setIncludeBlindSpotGap(true);
            setInjectRogueSpikes(false);
            setShowExtrapolation(false);
          }}
          className="self-start sm:self-auto rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs text-slate-300 hover:border-slate-500 transition cursor-pointer"
        >
          Reset Clean State
        </button>
      </div>

      {/* Bug Injector */}
      <div className="rounded-xl border border-rose-500/25 bg-rose-950/15 p-3.5">
        <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-rose-300 mb-2.5">
          <Bug className="h-3.5 w-3.5" />
          Break the Gaussian Process (Real-World Pitfall Toggles)
        </div>
        <div className="flex flex-wrap gap-2">
          {[
            { label: "Omit WhiteKernel (Overfit Noise)", active: omitWhiteKernel, fn: () => setOmitWhiteKernel((v) => !v) },
            { label: "22°C–29°C Sensor Blind Spot", active: includeBlindSpotGap, fn: () => setIncludeBlindSpotGap((v) => !v) },
            { label: "Inject 2 Rogue Sensor Spikes", active: injectRogueSpikes, fn: () => setInjectRogueSpikes((v) => !v) },
            { label: "Extrapolate to 58°C", active: showExtrapolation, fn: () => setShowExtrapolation((v) => !v) },
          ].map((b) => (
            <button
              key={b.label}
              type="button"
              onClick={b.fn}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold border transition cursor-pointer ${
                b.active
                  ? "bg-rose-500/25 border-rose-400 text-rose-100"
                  : "bg-slate-900/80 border-slate-700 text-slate-300 hover:border-slate-500"
              }`}
            >
              {b.active ? "● ACTIVE: " : "+ "}
              {b.label}
            </button>
          ))}
        </div>
      </div>

      {/* Controls & Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-center">
        <label className="rounded-xl border border-slate-800 bg-slate-950/70 p-3 block space-y-1.5">
          <div className="flex justify-between text-xs">
            <span className="text-slate-400">Length Scale (ℓ)</span>
            <span className="font-mono text-emerald-300 font-semibold">{lengthScale.toFixed(1)}°C</span>
          </div>
          <input
            type="range"
            min={2.0}
            max={20.0}
            step={0.5}
            value={lengthScale}
            onChange={(e) => setLengthScale(Number(e.target.value))}
            className="w-full"
          />
        </label>

        <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
          <div className="text-[11px] text-slate-400 mb-1.5">Kernel Family</div>
          <div className="flex gap-1.5">
            {(["matern32", "rbf"] as const).map((kt) => (
              <button
                key={kt}
                type="button"
                onClick={() => setKernelType(kt)}
                className={`flex-1 rounded-md py-1 text-xs font-mono font-semibold border cursor-pointer transition ${
                  kernelType === kt
                    ? "bg-emerald-500/20 border-emerald-400 text-emerald-200"
                    : "bg-slate-900 border-slate-800 text-slate-400"
                }`}
              >
                {kt === "matern32" ? "Matérn 3/2" : "RBF"}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
          <div className="text-[11px] text-slate-400">In-Domain RMSE vs Truth</div>
          <div className={`text-xl font-mono font-bold mt-0.5 ${res.rmseClean > 2.2 ? "text-rose-400" : "text-emerald-300"}`}>
            {res.rmseClean.toFixed(2)} kW
          </div>
          <div className="text-[11px] text-slate-500">Lower = closer to true curve</div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
          <div className="text-[11px] text-slate-400">22–29°C Gap Avg ±1.96σ</div>
          <div className="text-xl font-mono font-bold text-sky-300 mt-0.5">
            ±{(res.avgGapUncertainty * 1.96).toFixed(2)} kW
          </div>
          <div className="text-[11px] text-slate-500">Auto-widens in blind spots</div>
        </div>
      </div>

      {/* SVG Plot */}
      <div className="rounded-xl border border-slate-800 bg-[#070B12] p-3 overflow-x-auto">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto min-w-[460px]">
          {/* Blind spot highlight */}
          {includeBlindSpotGap && (
            <rect
              x={sx(22)}
              y={padT}
              width={sx(29) - sx(22)}
              height={H - padT - padB}
              fill="rgba(56, 189, 248, 0.06)"
              stroke="rgba(56, 189, 248, 0.25)"
              strokeDasharray="4 4"
            />
          )}
          {/* Extrapolation highlight */}
          {showExtrapolation && (
            <rect
              x={sx(42)}
              y={padT}
              width={sx(58) - sx(42)}
              height={H - padT - padB}
              fill="rgba(244, 63, 94, 0.07)"
              stroke="rgba(244, 63, 94, 0.35)"
              strokeDasharray="4 4"
            />
          )}

          {/* Horizontal grid */}
          {[20, 30, 40, 50].map((gy) => (
            <g key={gy}>
              <line x1={padL} x2={W - padR} y1={sy(gy)} y2={sy(gy)} stroke="#1e293b" strokeWidth={0.8} />
              <text x={padL - 8} y={sy(gy) + 4} textAnchor="end" fill="#64748b" fontSize={10} fontFamily="monospace">
                {gy}
              </text>
            </g>
          ))}
          {[0, 10, 20, 30, 40, ...(showExtrapolation ? [50] : [])].map((gx) => (
            <text key={gx} x={sx(gx)} y={H - 12} textAnchor="middle" fill="#94a3b8" fontSize={10} fontFamily="monospace">
              {gx}°C
            </text>
          ))}

          {/* 95% Uncertainty Band */}
          <path d={bandPath} fill="rgba(16, 185, 129, 0.20)" />
          {/* True hidden curve */}
          <path d={truePath} fill="none" stroke="#94a3b8" strokeWidth={1.6} strokeDasharray="5 4" />
          {/* GP Posterior Mean */}
          <path d={meanPath} fill="none" stroke="#10b981" strokeWidth={2.5} />

          {/* Observed sensor points */}
          {res.observations.map((o, idx) => (
            <circle
              key={idx}
              cx={sx(o.x)}
              cy={sy(Math.max(yMin, Math.min(yMax, o.y)))}
              r={o.isSpike ? 5.5 : 3.6}
              fill={o.isSpike ? "#f43f5e" : "#38bdf8"}
              stroke="#080c14"
              strokeWidth={1.3}
            />
          ))}

          {/* Legend */}
          <g transform={`translate(${padL + 10}, ${padT + 8})`}>
            <line x1="0" y1="4" x2="16" y2="4" stroke="#10b981" strokeWidth={2.5} />
            <text x="22" y="8" fill="#cbd5e1" fontSize={10.5}>GP Posterior Mean ± 95% Band</text>
            <line x1="196" y1="4" x2="212" y2="4" stroke="#94a3b8" strokeWidth={1.6} strokeDasharray="4 3" />
            <text x="218" y="8" fill="#94a3b8" fontSize={10.5}>Hidden True Curve</text>
          </g>
        </svg>
      </div>

      {notes.length > 0 && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5 space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-300">
            <AlertTriangle className="h-4 w-4" />
            Real-World Diagnosis:
          </div>
          {notes.map((n, i) => (
            <p key={i} className="text-xs sm:text-sm text-amber-100/90">
              • {n}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}
