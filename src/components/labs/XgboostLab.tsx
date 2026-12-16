"use client";

import React, { useMemo, useState } from "react";
import { AlertTriangle, Bug, Sparkles } from "lucide-react";
import { runXgboostLab } from "@/lib/mlMath";

export function XgboostLab() {
  const [threshold, setThreshold] = useState(0.42);
  const [maxDepth, setMaxDepth] = useState(4);
  const [includeLeakage, setIncludeLeakage] = useState(false);
  const [randomSplit, setRandomSplit] = useState(false);

  const res = useMemo(
    () =>
      runXgboostLab({
        threshold,
        maxDepth,
        includeLeakage,
        randomSplitInsteadOfTime: randomSplit,
      }),
    [threshold, maxDepth, includeLeakage, randomSplit]
  );

  // SVG PR curve
  const W = 360;
  const H = 220;
  const padL = 40;
  const padR = 16;
  const padT = 16;
  const padB = 34;
  const sx = (r: number) => padL + r * (W - padL - padR);
  const sy = (p: number) => H - padB - p * (H - padT - padB);

  const prPath = res.prCurve
    .map((pt, i) => `${i === 0 ? "M" : "L"} ${sx(pt.recall).toFixed(1)} ${sy(pt.precision).toFixed(1)}`)
    .join(" ");

  const alerts = [
    includeLeakage &&
      "TARGET LEAKAGE ACTIVE: `chargeback_review_flag` shoots PR-AUC up toward 0.99 — and hogs 71% of importance. In real-time checkout, that column is ALWAYS 0 and the model completely collapses!",
    randomSplit &&
      "RANDOM SHUFFLE SPLIT: Mixing Week 4 into training artificially hides concept drift from card-testing micro-transactions — giving you fake confidence before production!",
    maxDepth > 6 &&
      `max_depth=${maxDepth} overfits noisy splits on a ~2.7% fraud class: PR-AUC and ROC-AUC on the held-out test set fall steadily as depth grows, and the dollar cost climbs.`,
    res.tp + res.fp === 0 &&
      `Threshold ${threshold.toFixed(2)} flags no transactions at all, so precision is undefined (0 / 0) and every fraud is missed.`,
    threshold >= 0.85 &&
      `Threshold ${threshold.toFixed(2)} gives ${(res.accuracy * 100).toFixed(1)}% raw accuracy (Accuracy Paradox!) while missing almost ALL fraud (${res.fn} missed = $${(res.fn * 180).toLocaleString()} lost)!`,
  ].filter(Boolean) as string[];

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/65 p-5 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-400">
            <Sparkles className="h-3.5 w-3.5" />
            Interactive Lab: Imbalanced Fraud Detection &amp; Leakage Simulator
          </div>
          <h3 className="text-lg font-semibold text-slate-100 mt-0.5">
            Tune Thresholds by Dollar Cost ($180 Missed Fraud vs $8 False Alarm)
          </h3>
        </div>
        <button
          type="button"
          onClick={() => {
            setThreshold(0.42);
            setMaxDepth(4);
            setIncludeLeakage(false);
            setRandomSplit(false);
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
          Break the Fraud Pipeline (Real-World Pitfall Toggles)
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setIncludeLeakage((v) => !v)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold border transition cursor-pointer ${
              includeLeakage
                ? "bg-rose-500/25 border-rose-400 text-rose-100"
                : "bg-slate-900/80 border-slate-700 text-slate-300 hover:border-slate-500"
            }`}
          >
            {includeLeakage ? "● ACTIVE: " : "+ "}Leave Target Leakage Column In
          </button>
          <button
            type="button"
            onClick={() => setRandomSplit((v) => !v)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold border transition cursor-pointer ${
              randomSplit
                ? "bg-rose-500/25 border-rose-400 text-rose-100"
                : "bg-slate-900/80 border-slate-700 text-slate-300 hover:border-slate-500"
            }`}
          >
            {randomSplit ? "● ACTIVE: " : "+ "}Use Random Shuffle Split (Hide Drift)
          </button>
          <button
            type="button"
            onClick={() => setThreshold(0.92)}
            className="rounded-lg px-3 py-1.5 text-xs font-semibold border bg-slate-900/80 border-slate-700 text-amber-300 hover:border-amber-400 transition cursor-pointer"
          >
            Trigger Accuracy Paradox (t=0.92)
          </button>
        </div>
      </div>

      {/* Sliders */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <label className="block space-y-1.5">
          <div className="flex justify-between text-xs">
            <span className="text-slate-400">Decision Threshold (flag fraud if prob &ge; t)</span>
            <span className="font-mono text-amber-300 font-semibold">{threshold.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min={0.05}
            max={0.95}
            step={0.01}
            value={threshold}
            onChange={(e) => setThreshold(Number(e.target.value))}
            className="w-full"
          />
        </label>

        <label className="block space-y-1.5">
          <div className="flex justify-between text-xs">
            <span className="text-slate-400">Tree Depth (max_depth)</span>
            <span className={`font-mono font-semibold ${maxDepth > 6 ? "text-rose-400" : "text-emerald-300"}`}>
              {maxDepth} {maxDepth > 6 ? "(overfitting!)" : "(safe)"}
            </span>
          </div>
          <input
            type="range"
            min={2}
            max={12}
            step={1}
            value={maxDepth}
            onChange={(e) => setMaxDepth(Number(e.target.value))}
            className="w-full"
          />
        </label>
      </div>

      {/* Metric Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
          <div className="text-xs text-slate-400">PR-AUC (Honest Metric)</div>
          <div className={`text-xl font-mono font-bold mt-0.5 ${includeLeakage ? "text-rose-400" : "text-emerald-400"}`}>
            {res.prAuc.toFixed(3)}
          </div>
          <div className="text-xs text-slate-400">ROC-AUC: {res.rocAuc.toFixed(3)}</div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
          <div className="text-xs text-slate-400">Raw Accuracy (Trap!)</div>
          <div className="text-xl font-mono font-bold text-slate-300 mt-0.5">
            {(res.accuracy * 100).toFixed(1)}%
          </div>
          <div className="text-xs text-slate-400">All-zero dummy: {(res.naiveAllZeroAccuracy * 100).toFixed(1)}%</div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
          <div className="text-xs text-slate-400">Fraud Caught (Recall)</div>
          <div className="text-xl font-mono font-bold text-sky-300 mt-0.5">
            {(res.recall * 100).toFixed(1)}%
          </div>
          <div className="text-xs text-slate-400">
            Precision:{" "}
            {res.precision === null ? "n/a (nothing flagged)" : `${(res.precision * 100).toFixed(1)}%`}
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
          <div className="text-xs text-slate-400">Total Dollar Cost (1,000 tx)</div>
          <div className={`text-xl font-mono font-bold mt-0.5 ${res.totalDollarCost > 1600 ? "text-rose-400" : "text-amber-300"}`}>
            ${res.totalDollarCost.toLocaleString()}
          </div>
          <div className="text-xs text-slate-400">FN&times;$180 + FP&times;$8</div>
        </div>
      </div>

      {/* PR Curve + Confusion Matrix + Importance Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* PR Curve & Confusion Matrix */}
        <div className="rounded-xl border border-slate-800 bg-[#070B12] p-3.5 space-y-3">
          <div className="text-xs font-semibold text-slate-300">Precision-Recall Curve &amp; Operating Point</div>
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto">
            {[0.25, 0.5, 0.75, 1].map((v) => (
              <g key={v}>
                <line x1={padL} x2={W - padR} y1={sy(v)} y2={sy(v)} stroke="#1e293b" strokeDasharray="3 4" />
                <text x={padL - 6} y={sy(v) + 3} textAnchor="end" fill="#64748b" fontSize={9.5} fontFamily="monospace">
                  {v.toFixed(2)}
                </text>
              </g>
            ))}
            {[0, 0.25, 0.5, 0.75, 1].map((v) => (
              <text key={v} x={sx(v)} y={H - 12} textAnchor="middle" fill="#64748b" fontSize={9.5} fontFamily="monospace">
                {v.toFixed(2)}
              </text>
            ))}
            <path d={prPath} fill="none" stroke={includeLeakage ? "#f43f5e" : "#f59e0b"} strokeWidth={2.5} />
            {/* Current threshold operating point */}
            {res.precision !== null && (
              <circle cx={sx(res.recall)} cy={sy(res.precision)} r={5.5} fill="#10b981" stroke="#fff" strokeWidth={1.5} />
            )}
            <text x={W / 2} y={H - 1} textAnchor="middle" fill="#94a3b8" fontSize={10}>Recall (Fraud Caught)</text>
          </svg>

          {/* Compact 2x2 Confusion Matrix */}
          <div className="grid grid-cols-2 gap-2 text-xs font-mono">
            <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/30 p-2">
              <div className="text-emerald-300 font-bold">TP = {res.tp}</div>
              <div className="text-xs text-slate-400">Fraud caught</div>
            </div>
            <div className="rounded-lg bg-amber-500/10 border border-amber-500/30 p-2">
              <div className="text-amber-300 font-bold">FP = {res.fp} (${res.fp * 8})</div>
              <div className="text-xs text-slate-400">False alarms</div>
            </div>
            <div className="rounded-lg bg-rose-500/10 border border-rose-500/30 p-2">
              <div className="text-rose-300 font-bold">FN = {res.fn} (${res.fn * 180})</div>
              <div className="text-xs text-slate-400">Missed fraud!</div>
            </div>
            <div className="rounded-lg bg-slate-900 border border-slate-800 p-2">
              <div className="text-slate-300 font-bold">TN = {res.tn}</div>
              <div className="text-xs text-slate-400">Legit approved</div>
            </div>
          </div>
        </div>

        {/* Gain vs Permutation Importance */}
        <div className="rounded-xl border border-slate-800 bg-[#070B12] p-3.5 space-y-3">
          <div>
            <div className="text-xs font-semibold text-slate-300">Feature Importance: Raw Tree Gain vs Out-of-Sample Permutation</div>
            <p className="text-xs text-slate-400 mt-0.5">
              Notice how noisy high-cardinality IDs get inflated by raw Gain, while Permutation exposes what truly helps on Test!
            </p>
          </div>
          <div className="space-y-3 pt-1">
            {res.importances.map((imp) => (
              <div key={imp.feature} className="space-y-1">
                <div className="flex justify-between text-xs font-mono">
                  <span className={imp.feature.includes("LEAK") ? "text-rose-400 font-bold" : "text-slate-300"}>
                    {imp.feature}
                  </span>
                  <span className="text-slate-400">
                    gain {(imp.gain * 100).toFixed(0)}% / perm {(imp.permutation * 100).toFixed(0)}%
                  </span>
                </div>
                <div className="space-y-1">
                  <div className="h-2 w-full rounded-full bg-slate-900 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${imp.feature.includes("LEAK") ? "bg-rose-500" : "bg-slate-500"}`}
                      style={{ width: `${Math.min(100, imp.gain * 130)}%` }}
                    />
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-900 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${imp.feature.includes("LEAK") ? "bg-rose-400" : "bg-emerald-400"}`}
                      style={{ width: `${Math.min(100, imp.permutation * 130)}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="flex items-center gap-4 text-xs text-slate-400 pt-1">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-slate-500" /> Training Gain
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-400" /> Test Permutation Importance
            </span>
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
