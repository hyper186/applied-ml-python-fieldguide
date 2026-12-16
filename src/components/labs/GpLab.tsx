"use client";

import React, { useMemo, useState } from "react";
import { runGpSimulation } from "@/lib/mlMath";
import { BugSwitches, Feedback, LabFrame, Metric, type FeedbackItem } from "./LabKit";

const DEFAULTS = { lengthScale: 9.5, kernelType: "matern32" as const };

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
  const clean = useMemo(
    () =>
      runGpSimulation({
        ...DEFAULTS,
        omitWhiteKernel: false,
        includeBlindSpotGap: true,
        injectRogueSpikes: false,
        showExtrapolation: false,
      }),
    []
  );
  const dirty =
    omitWhiteKernel || !includeBlindSpotGap || injectRogueSpikes || showExtrapolation ||
    lengthScale !== DEFAULTS.lengthScale || kernelType !== DEFAULTS.kernelType;
  const reset = () => {
    setLengthScale(DEFAULTS.lengthScale);
    setKernelType(DEFAULTS.kernelType);
    setOmitWhiteKernel(false);
    setIncludeBlindSpotGap(true);
    setInjectRogueSpikes(false);
    setShowExtrapolation(false);
  };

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

  const feedback: FeedbackItem[] = [
    omitWhiteKernel && {
      title: "No noise allowed",
      text: "Without WhiteKernel the curve chases every noisy reading and the band shrinks to almost nothing. That's false confidence.",
    },
    injectRogueSpikes && {
      title: "Broken readings bend the curve",
      text: "Two faulty spikes pull the smooth curve toward them. Filter spikes out before fitting.",
    },
    showExtrapolation && {
      title: "Guessing beyond the data",
      text: "Past 42°C the prediction sinks back toward average while the real curve keeps rising. Check pred_std before trusting it.",
    },
  ].filter(Boolean) as FeedbackItem[];

  const kw = (n: number) => `${n.toFixed(2)} kW`;

  return (
    <LabFrame accent="emerald" title="How sure is the model between sensor readings?" dirty={dirty} onReset={reset}>
      <BugSwitches
        items={[
          { label: "Remove WhiteKernel", active: omitWhiteKernel, onToggle: () => setOmitWhiteKernel((v) => !v) },
          { label: "Add 2 broken sensor spikes", active: injectRogueSpikes, onToggle: () => setInjectRogueSpikes((v) => !v) },
          { label: "Predict up to 58°C", active: showExtrapolation, onToggle: () => setShowExtrapolation((v) => !v) },
        ]}
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <label className="rounded-xl border border-slate-800 bg-slate-950/70 p-3 block space-y-1.5">
          <div className="flex justify-between text-xs">
            <span className="text-slate-400">Smoothness (length scale)</span>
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
          <div className="text-xs text-slate-400 mb-1.5">Kernel</div>
          <div className="flex gap-1.5">
            {(["matern32", "rbf"] as const).map((kt) => (
              <button
                key={kt}
                type="button"
                aria-pressed={kernelType === kt}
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
          <div className="text-xs text-slate-400 mb-1.5">Sensor gap at 22–29°C</div>
          <div className="flex gap-1.5">
            {([true, false] as const).map((on) => (
              <button
                key={String(on)}
                type="button"
                aria-pressed={includeBlindSpotGap === on}
                onClick={() => setIncludeBlindSpotGap(on)}
                className={`flex-1 rounded-md py-1 text-xs font-semibold border cursor-pointer transition ${
                  includeBlindSpotGap === on
                    ? "bg-emerald-500/20 border-emerald-400 text-emerald-200"
                    : "bg-slate-900 border-slate-800 text-slate-400"
                }`}
              >
                {on ? "Gap" : "No gap"}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Metric label="Error vs the true curve" value={res.rmseClean} clean={clean.rmseClean} format={kw} better="lower" note="Lower is closer to the truth" />
        <Metric label="Band width in the gap (±95%)" value={res.avgGapUncertainty * 1.96} clean={clean.avgGapUncertainty * 1.96} format={(n) => `±${kw(n)}`} note="Widens where there's no data" />
      </div>

      <Feedback
        dirty={dirty}
        items={feedback}
        idle="Clean setup. Notice the band widens in the 22–29°C gap: that's the model being honest about what it doesn't know."
      />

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

    </LabFrame>
  );
}
