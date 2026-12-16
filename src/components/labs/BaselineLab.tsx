"use client";

import React, { useMemo, useState } from "react";
import { runBaselineLab } from "@/lib/mlMath";
import { BugSwitches, Feedback, LabFrame, Metric, type FeedbackItem } from "./LabKit";

export function BaselineLab() {
  const [regStrength, setRegStrength] = useState(2.0);
  const [uncalibrated, setUncalibrated] = useState(false);
  const [dropMnar, setDropMnar] = useState(false);
  const [multicollinear, setMulticollinear] = useState(false);

  const res = useMemo(
    () =>
      runBaselineLab({
        regularizationStrength: regStrength,
        uncalibrated,
        dropMnarIndicator: dropMnar,
        multicollinearNoise: multicollinear,
      }),
    [regStrength, uncalibrated, dropMnar, multicollinear]
  );
  const clean = useMemo(
    () =>
      runBaselineLab({ regularizationStrength: 2.0, uncalibrated: false, dropMnarIndicator: false, multicollinearNoise: false }),
    []
  );
  const biggestWeight = (r: typeof res) => Math.max(...r.coefficients.map((c) => Math.abs(c.weight)));
  const dirty = regStrength !== 2.0 || uncalibrated || dropMnar || multicollinear;
  const reset = () => {
    setRegStrength(2.0);
    setUncalibrated(false);
    setDropMnar(false);
    setMulticollinear(false);
  };

  // Reliability SVG
  const W = 340;
  const H = 230;
  const padL = 42;
  const padR = 16;
  const padT = 16;
  const padB = 34;
  const sx = (p: number) => padL + p * (W - padL - padR);
  const sy = (a: number) => H - padB - a * (H - padT - padB);

  const curvePath = res.bins
    .map((b, i) => `${i === 0 ? "M" : "L"} ${sx(b.predicted).toFixed(1)} ${sy(b.actual).toFixed(1)}`)
    .join(" ");

  const feedback: FeedbackItem[] = [
    uncalibrated && {
      title: "Probabilities overpromise",
      text: "When the model says 88%, only about 68% actually renew, so revenue forecasts come out too high.",
    },
    dropMnar && {
      title: "A churn signal was erased",
      text: "Customers who skipped the survey were likely to leave. Filling their score with the median hides that, and both scores get worse.",
    },
    multicollinear && regStrength < 2.2 && {
      title: "Weights exploded",
      text: "Two features that are 96% correlated fight each other with huge opposite weights. Slide regularization up to calm them.",
    },
    multicollinear && regStrength >= 2.2 && {
      tone: "good" as const,
      title: "Regularization tamed it",
      text: "Stronger L2 keeps the two correlated weights small and steady.",
    },
  ].filter(Boolean) as FeedbackItem[];

  return (
    <LabFrame accent="rose" title="Can you trust the model's probabilities?" dirty={dirty} onReset={reset}>
      <BugSwitches
        items={[
          { label: "Skip calibration", active: uncalibrated, onToggle: () => setUncalibrated((v) => !v) },
          { label: "Drop the missing-survey flag", active: dropMnar, onToggle: () => setDropMnar((v) => !v) },
          {
            label: "Correlated features, weak L2",
            active: multicollinear,
            onToggle: () => {
              setMulticollinear((v) => !v);
              if (!multicollinear) setRegStrength(0.2);
            },
          },
        ]}
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <label className="col-span-2 lg:col-span-1 rounded-xl border border-slate-800 bg-slate-950/70 p-3 block space-y-1.5">
          <div className="flex justify-between text-xs">
            <span className="text-slate-400">Regularization (L2)</span>
            <span className="font-mono text-emerald-300 font-semibold">{regStrength.toFixed(1)}</span>
          </div>
          <input
            type="range"
            min={0.1}
            max={10.0}
            step={0.1}
            value={regStrength}
            onChange={(e) => setRegStrength(Number(e.target.value))}
            className="w-full"
          />
        </label>
        <Metric label="Brier score" value={res.brierScore} clean={clean.brierScore} format={(n) => n.toFixed(4)} better="lower" note="Probability honesty: lower is better" />
        <Metric label="Test ROC-AUC" value={res.rocAuc} clean={clean.rocAuc} format={(n) => n.toFixed(3)} better="higher" note="Ranking quality" />
        <Metric label="Biggest weight" value={biggestWeight(res)} clean={biggestWeight(clean)} format={(n) => n.toFixed(2)} better="lower" note="Huge weights mean instability" />
      </div>

      <Feedback dirty={dirty} items={feedback} />

      {/* Reliability Diagram + Coefficient Stability */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl border border-slate-800 bg-[#070B12] p-3.5">
          <div className="text-xs font-semibold text-slate-300 mb-2">
            Reliability Diagram (Predicted Prob vs Actual Renewal Rate)
          </div>
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto">
            {/* Perfect diagonal */}
            <line x1={sx(0)} y1={sy(0)} x2={sx(1)} y2={sy(1)} stroke="#475569" strokeDasharray="5 4" strokeWidth={1.5} />
            {[0, 0.25, 0.5, 0.75, 1].map((t) => (
              <g key={t}>
                <text x={padL - 6} y={sy(t) + 3} textAnchor="end" fill="#64748b" fontSize={9.5} fontFamily="monospace">
                  {(t * 100).toFixed(0)}%
                </text>
                <text x={sx(t)} y={H - 12} textAnchor="middle" fill="#64748b" fontSize={9.5} fontFamily="monospace">
                  {(t * 100).toFixed(0)}%
                </text>
              </g>
            ))}
            <path d={curvePath} fill="none" stroke={uncalibrated ? "#f43f5e" : "#10b981"} strokeWidth={2.5} />
            {res.bins.map((b, i) => (
              <circle
                key={i}
                cx={sx(b.predicted)}
                cy={sy(b.actual)}
                r={4.5}
                fill={uncalibrated ? "#f43f5e" : "#10b981"}
                stroke="#080c14"
                strokeWidth={1.2}
              />
            ))}
            <text x={W / 2} y={H - 1} textAnchor="middle" fill="#94a3b8" fontSize={10}>
              Predicted Renewal Probability (dashed = perfectly honest)
            </text>
          </svg>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#070B12] p-3.5 space-y-3">
          <div className="text-xs font-semibold text-slate-300">
            Standardized Logistic Coefficients (Watch Correlated Features!)
          </div>
          <div className="space-y-3 pt-1">
            {res.coefficients.map((c) => {
              const mag = Math.min(100, (Math.abs(c.weight) / 4.5) * 100);
              const isPos = c.weight >= 0;
              return (
                <div key={c.feature} className="space-y-1">
                  <div className="flex justify-between text-xs font-mono">
                    <span className={!c.stable ? "text-rose-400 font-semibold" : "text-slate-300"}>
                      {c.feature}
                    </span>
                    <span className={!c.stable ? "text-rose-300 font-bold" : isPos ? "text-emerald-300" : "text-amber-300"}>
                      {c.weight > 0 ? "+" : ""}
                      {c.weight.toFixed(2)}
                      {!c.stable && " (UNSTABLE!)"}
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-slate-900 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-200 ${
                        !c.stable ? "bg-rose-500" : isPos ? "bg-emerald-500" : "bg-amber-400"
                      }`}
                      style={{ width: `${Math.max(4, mag)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

    </LabFrame>
  );
}
