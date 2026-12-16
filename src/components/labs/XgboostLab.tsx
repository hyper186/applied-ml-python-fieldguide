"use client";

import React, { useMemo, useState } from "react";
import { runXgboostLab } from "@/lib/mlMath";
import { BugSwitches, Feedback, LabFrame, Metric, type FeedbackItem } from "./LabKit";

const DEFAULTS = { threshold: 0.42, maxDepth: 4 };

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
  const clean = useMemo(
    () => runXgboostLab({ ...DEFAULTS, includeLeakage: false, randomSplitInsteadOfTime: false }),
    []
  );
  const dirty = includeLeakage || randomSplit || threshold !== DEFAULTS.threshold || maxDepth !== DEFAULTS.maxDepth;
  const reset = () => {
    setThreshold(DEFAULTS.threshold);
    setMaxDepth(DEFAULTS.maxDepth);
    setIncludeLeakage(false);
    setRandomSplit(false);
  };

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

  const flaggedNothing = res.tp + res.fp === 0;
  const saved = clean.totalDollarCost - res.totalDollarCost;
  const feedback: FeedbackItem[] = [
    includeLeakage && {
      title: "A leaked column faked perfection",
      text: "chargeback_review_flag is only filled in after the fact. At checkout it's always 0, so this score would collapse in production.",
    },
    randomSplit && {
      title: "Shuffling hid the drift",
      text: "Mixing later weeks into training hides new fraud patterns, so the test score looks better than reality.",
    },
    maxDepth > 6 && {
      title: "Trees are memorizing noise",
      text: `At max_depth ${maxDepth}, test scores fall and the cost climbs. Stay at 6 or below.`,
    },
    flaggedNothing && {
      title: "Nothing gets flagged",
      text: `At threshold ${threshold.toFixed(2)} every fraud slips through and precision can't be calculated (0 ÷ 0).`,
    },
    !flaggedNothing && threshold >= 0.85 && {
      title: "The accuracy trap",
      text: `Accuracy is ${(res.accuracy * 100).toFixed(1)}%, yet ${res.fn} of ${res.tp + res.fn} frauds slip through, costing $${(res.fn * 180).toLocaleString()}.`,
    },
    !includeLeakage && !randomSplit && maxDepth <= 6 && saved > 0 && {
      tone: "good" as const,
      title: "Cheaper threshold found",
      text: `This setting saves $${saved.toLocaleString()} per 1,000 transactions compared with the default.`,
    },
    !includeLeakage && !randomSplit && maxDepth <= 6 && !flaggedNothing && threshold < 0.85 && saved < 0 && {
      title: "This setting costs more",
      text: `$${(-saved).toLocaleString()} more than the default. A missed fraud costs 22 times a false alarm, so find the sweet spot.`,
    },
  ].filter(Boolean) as FeedbackItem[];

  return (
    <LabFrame accent="amber" title="Catch the most fraud for the least money" dirty={dirty} onReset={reset}>
      <p className="-mt-2 text-sm text-slate-400">A missed fraud costs $180. A false alarm costs $8.</p>
      <BugSwitches
        items={[
          { label: "Leave the leaked column in", active: includeLeakage, onToggle: () => setIncludeLeakage((v) => !v) },
          { label: "Shuffle instead of time split", active: randomSplit, onToggle: () => setRandomSplit((v) => !v) },
          { label: "Accuracy trap (threshold 0.92)", active: threshold === 0.92, onToggle: () => setThreshold((t) => (t === 0.92 ? DEFAULTS.threshold : 0.92)) },
        ]}
      />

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

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Metric label="Dollar cost (1,000 tx)" value={res.totalDollarCost} clean={clean.totalDollarCost} format={(n) => `$${n.toLocaleString()}`} better={includeLeakage ? "none" : "lower"} note="Missed × $180 + alarms × $8" />
        <Metric label="Fraud caught (recall)" value={res.recall} clean={clean.recall} format={(n) => `${(n * 100).toFixed(1)}%`} better={includeLeakage ? "none" : "higher"} note={`Precision ${res.precision === null ? "n/a" : `${(res.precision * 100).toFixed(1)}%`}`} />
        <Metric label="PR-AUC (honest score)" value={res.prAuc} clean={clean.prAuc} format={(n) => n.toFixed(3)} better={includeLeakage ? "none" : "higher"} note={`ROC-AUC ${res.rocAuc.toFixed(3)}`} />
        <Metric label="Accuracy (misleading)" value={res.accuracy} clean={clean.accuracy} format={(n) => `${(n * 100).toFixed(1)}%`} note={`Flag nothing: ${(res.naiveAllZeroAccuracy * 100).toFixed(1)}%`} />
      </div>

      <Feedback dirty={dirty} items={feedback} />
      {includeLeakage && (
        <p className="-mt-2 text-xs text-amber-300/90">Amber numbers: too good to be true. They only look this way because of the leak.</p>
      )}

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

    </LabFrame>
  );
}
