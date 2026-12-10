"use client";

import React, { useMemo, useState } from "react";
import { AlertTriangle, Bug, Sparkles } from "lucide-react";
import { runBaselineLab } from "@/lib/mlMath";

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

  const alerts = [
    uncalibrated &&
      "Uncalibrated S-curve distortion: When the model predicts 88% renewal probability, only ~68% actually renew — causing Finance's ARR forecast to overestimate by millions!",
    dropMnar &&
      "MNAR Indicator DROPPED: Blindly filling missing NPS scores with the median erases the strong churn signal of silent non-responders (notice ROC-AUC drops & Brier worsens!).",
    multicollinear &&
      regStrength < 2.2 &&
      "Multicollinear Explosion: Because active_users_30d and weekly_logins are 96% correlated and L2 regularization is weak, their weights blow up in opposite directions (+large / -large)! Slide L2 Regularization up to stabilize them!",
  ].filter(Boolean) as string[];

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/65 p-5 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-rose-400">
            <Sparkles className="h-3.5 w-3.5" />
            Interactive Lab: Calibration Curve, MNAR &amp; L2 Multicollinearity
          </div>
          <h3 className="text-lg font-semibold text-slate-100 mt-0.5">
            Verify Honest Probabilities &amp; Stable Linear Weights
          </h3>
        </div>
        <button
          type="button"
          onClick={() => {
            setRegStrength(2.0);
            setUncalibrated(false);
            setDropMnar(false);
            setMulticollinear(false);
          }}
          className="self-start sm:self-auto rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs text-slate-300 hover:border-slate-500 transition cursor-pointer"
        >
          Reset Clean State
        </button>
      </div>

      {/* Bug Toggles */}
      <div className="rounded-xl border border-rose-500/25 bg-rose-950/15 p-3.5">
        <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-rose-300 mb-2.5">
          <Bug className="h-3.5 w-3.5" />
          Break the Baseline Pipeline (Real-World Pitfall Toggles)
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setUncalibrated((v) => !v)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold border transition cursor-pointer ${
              uncalibrated
                ? "bg-rose-500/25 border-rose-400 text-rose-100"
                : "bg-slate-900/80 border-slate-700 text-slate-300 hover:border-slate-500"
            }`}
          >
            {uncalibrated ? "● ACTIVE: " : "+ "}Skip Probability Calibration
          </button>
          <button
            type="button"
            onClick={() => setDropMnar((v) => !v)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold border transition cursor-pointer ${
              dropMnar
                ? "bg-rose-500/25 border-rose-400 text-rose-100"
                : "bg-slate-900/80 border-slate-700 text-slate-300 hover:border-slate-500"
            }`}
          >
            {dropMnar ? "● ACTIVE: " : "+ "}Drop MNAR Indicator (Blind Median Fill)
          </button>
          <button
            type="button"
            onClick={() => {
              setMulticollinear((v) => !v);
              if (!multicollinear) setRegStrength(0.2);
            }}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold border transition cursor-pointer ${
              multicollinear
                ? "bg-rose-500/25 border-rose-400 text-rose-100"
                : "bg-slate-900/80 border-slate-700 text-slate-300 hover:border-slate-500"
            }`}
          >
            {multicollinear ? "● ACTIVE: " : "+ "}Unregularized Multicollinearity
          </button>
        </div>
      </div>

      {/* Slider + Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-center">
        <label className="rounded-xl border border-slate-800 bg-slate-950/70 p-3 block space-y-1.5">
          <div className="flex justify-between text-xs">
            <span className="text-slate-400">L2 Regularization (1 / C)</span>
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

        <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
          <div className="text-[11px] text-slate-400">Brier Score (lower = better)</div>
          <div className={`text-xl font-mono font-bold mt-0.5 ${res.brierScore > 0.16 ? "text-rose-400" : "text-emerald-400"}`}>
            {res.brierScore.toFixed(4)}
          </div>
          <div className="text-[11px] text-slate-500">Measures probability honesty</div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
          <div className="text-[11px] text-slate-400">Test ROC-AUC</div>
          <div className="text-xl font-mono font-bold text-sky-300 mt-0.5">{res.rocAuc.toFixed(3)}</div>
          <div className="text-[11px] text-slate-500">MNAR signal adds ~+0.05 AUC</div>
        </div>
      </div>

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

      {alerts.length > 0 && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5 space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-300">
            <AlertTriangle className="h-4 w-4" />
            Real-World Diagnosis:
          </div>
          {alerts.map((a, i) => (
            <p key={i} className="text-xs sm:text-sm text-amber-100/90">
              • {a}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}
