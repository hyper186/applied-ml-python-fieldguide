"use client";

import React, { useMemo, useState } from "react";
import { runBayesianSimulation } from "@/lib/mlMath";
import { BugSwitches, Feedback, LabFrame, Metric, type FeedbackItem } from "./LabKit";

const DEFAULTS = { nPerArm: 500, trueLiftPct: 2.2, priorStrength: 20 };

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
  const clean = useMemo(
    () => runBayesianSimulation({ ...DEFAULTS, injectBots: false, stubbornPrior: false, earlyPeek: false }),
    []
  );
  const dirty =
    injectBots || stubbornPrior || earlyPeek ||
    nPerArm !== DEFAULTS.nPerArm || trueLiftPct !== DEFAULTS.trueLiftPct || priorStrength !== DEFAULTS.priorStrength;
  const reset = () => {
    setNPerArm(DEFAULTS.nPerArm);
    setTrueLiftPct(DEFAULTS.trueLiftPct);
    setPriorStrength(DEFAULTS.priorStrength);
    setInjectBots(false);
    setStubbornPrior(false);
    setEarlyPeek(false);
  };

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

  const feedback: FeedbackItem[] = [
    injectBots && {
      title: "Bots faked a winner",
      text: "18% of Control's visits are bots that never buy, so Control looks worse and the new page looks better than it is.",
    },
    stubbornPrior && {
      title: "The prior is drowning the data",
      text: "380 imaginary visitors at 22% drag both curves right, away from what was actually observed.",
    },
    earlyPeek && {
      title: "Too early to call",
      text: "With 45 visitors per page the curves overlap heavily. Wait for more data before deciding.",
    },
  ].filter(Boolean) as FeedbackItem[];

  const pct = (d: number) => (n: number) => `${(n * 100).toFixed(d)}%`;

  return (
    <LabFrame accent="sky" title="Is the new checkout page really better?" dirty={dirty} onReset={reset}>
      <BugSwitches
        items={[
          { label: "Bot traffic on Control", active: injectBots, onToggle: () => setInjectBots((v) => !v) },
          { label: "Stubborn wrong prior", active: stubbornPrior, onToggle: () => setStubbornPrior((v) => !v) },
          { label: "Peek early (45 per page)", active: earlyPeek, onToggle: () => setEarlyPeek((v) => !v) },
        ]}
      />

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

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Metric label="Chance new page wins" value={res.probVariantBeatsControl} clean={clean.probVariantBeatsControl} format={pct(1)} note="Ship at 95% or more" />
        <Metric label="Expected loss if wrong" value={res.expectedLoss} clean={clean.expectedLoss} format={pct(3)} better="lower" note="Keep under 0.2%" />
        <Metric label="Control conversion" value={res.controlMean} clean={clean.controlMean} format={pct(2)} note={`Observed ${res.kControl}/${res.nPerArm}`} />
        <Metric label="New page conversion" value={res.variantMean} clean={clean.variantMean} format={pct(2)} note={`Observed ${res.kVariant}/${res.nPerArm}`} />
      </div>

      <Feedback dirty={dirty} items={feedback} />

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

    </LabFrame>
  );
}
