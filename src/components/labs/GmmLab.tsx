"use client";

import React, { useMemo, useState } from "react";
import { AlertTriangle, Bug, Sparkles } from "lucide-react";
import { runGmmSimulation } from "@/lib/mlMath";

const COLORS = ["#38bdf8", "#10b981", "#a78bfa", "#f59e0b", "#f43f5e"];

export function GmmLab() {
  const [k, setK] = useState(3);
  const [covType, setCovType] = useState<"full" | "spherical">("full");
  const [injectOutliers, setInjectOutliers] = useState(false);
  const [skipLogScale, setSkipLogScale] = useState(false);

  const res = useMemo(
    () => runGmmSimulation({ k, covType, injectOutliers, skipLogScale }),
    [k, covType, injectOutliers, skipLogScale]
  );

  const W = 640;
  const H = 310;
  const padL = 48;
  const padR = 20;
  const padT = 18;
  const padB = 38;
  const xMin = 0;
  const xMax = 12.6;
  const yMin = 0;
  const yMax = 10.2;

  const sx = (x: number) => padL + ((x - xMin) / (xMax - xMin)) * (W - padL - padR);
  const sy = (y: number) => H - padB - ((y - yMin) / (yMax - yMin)) * (H - padT - padB);
  const scaleX = (W - padL - padR) / (xMax - xMin);
  const scaleY = (H - padT - padB) / (yMax - yMin);

  const warnings = [
    injectOutliers &&
      "Notice the extreme red whale dots on the far right: EM devotes an entire Gaussian cluster (or stretches an ellipse across empty space) just to absorb 7 outliers!",
    skipLogScale &&
      "Without log1p scaling on skewed monthly spend, almost all normal customers get squished to the left wall while a few high spenders dominate the axis!",
    covType === "spherical" &&
      "Spherical covariance forces rigid circles (just like K-Means) — failing to capture the tilted correlation between spend and sessions!",
  ].filter(Boolean) as string[];

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/65 p-5 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-violet-400">
            <Sparkles className="h-3.5 w-3.5" />
            Interactive Lab: Live 2D EM Gaussian Mixture Fitting
          </div>
          <h3 className="text-lg font-semibold text-slate-100 mt-0.5">
            Watch Elliptical Customer Clusters Collapse Under Messy Data
          </h3>
        </div>
        <button
          type="button"
          onClick={() => {
            setK(3);
            setCovType("full");
            setInjectOutliers(false);
            setSkipLogScale(false);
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
          Break the Dataset (Real-World Pitfall Toggles)
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setInjectOutliers((v) => !v)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold border transition cursor-pointer ${
              injectOutliers
                ? "bg-rose-500/25 border-rose-400 text-rose-100"
                : "bg-slate-900/80 border-slate-700 text-slate-300 hover:border-slate-500"
            }`}
          >
            {injectOutliers ? "● ACTIVE: " : "+ "}Inject 7 Extreme Whale Outliers
          </button>
          <button
            type="button"
            onClick={() => setSkipLogScale((v) => !v)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold border transition cursor-pointer ${
              skipLogScale
                ? "bg-rose-500/25 border-rose-400 text-rose-100"
                : "bg-slate-900/80 border-slate-700 text-slate-300 hover:border-slate-500"
            }`}
          >
            {skipLogScale ? "● ACTIVE: " : "+ "}Skip log1p() on Skewed Dollars
          </button>
          <button
            type="button"
            onClick={() => setCovType((c) => (c === "full" ? "spherical" : "full"))}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold border transition cursor-pointer ${
              covType === "spherical"
                ? "bg-amber-500/25 border-amber-400 text-amber-100"
                : "bg-slate-900/80 border-slate-700 text-slate-300 hover:border-slate-500"
            }`}
          >
            Covariance: {covType === "full" ? "full (tilted ellipses)" : "spherical (K-Means circles)"}
          </button>
        </div>
      </div>

      {/* Controls & Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-center">
        <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
          <div className="text-[11px] text-slate-400 mb-1.5">Components (n_components)</div>
          <div className="flex gap-1.5">
            {[2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setK(n)}
                className={`flex-1 rounded-md py-1 text-xs font-mono font-semibold border cursor-pointer transition ${
                  k === n
                    ? "bg-violet-500/25 border-violet-400 text-violet-200"
                    : "bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200"
                }`}
              >
                K={n}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
          <div className="text-[11px] text-slate-400">BIC Score (lower = better)</div>
          <div className="text-xl font-mono font-bold text-violet-300 mt-0.5">{res.bic.toFixed(1)}</div>
          <div className="text-[11px] text-slate-500">Optimal clean data: K=3, full</div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
          <div className="text-[11px] text-slate-400">Borderline Users (&lt;72% prob)</div>
          <div className="text-xl font-mono font-bold text-sky-300 mt-0.5">{res.borderlinePct.toFixed(1)}%</div>
          <div className="text-[11px] text-slate-500">Soft probabilities reveal overlap</div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
          <div className="text-[11px] text-slate-400">Component Health</div>
          <div
            className={`text-sm font-mono font-bold mt-1 ${
              res.collapsedCluster ? "text-rose-400" : "text-emerald-400"
            }`}
          >
            {res.collapsedCluster ? "HIJACKED (<8% weight!)" : "Balanced Segments"}
          </div>
          <div className="text-[11px] text-slate-500">
            Min weight: {(Math.min(...res.ellipses.map((e) => e.weight)) * 100).toFixed(1)}%
          </div>
        </div>
      </div>

      {/* SVG 2D Scatter + EM Ellipses */}
      <div className="rounded-xl border border-slate-800 bg-[#070B12] p-3 overflow-x-auto">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto min-w-[460px]">
          {/* Grid */}
          {[2, 4, 6, 8, 10].map((gx) => (
            <line key={gx} x1={sx(gx)} x2={sx(gx)} y1={padT} y2={H - padB} stroke="#1e293b" strokeWidth={0.7} />
          ))}
          {[2, 4, 6, 8].map((gy) => (
            <line key={gy} x1={padL} x2={W - padR} y1={sy(gy)} y2={sy(gy)} stroke="#1e293b" strokeWidth={0.7} />
          ))}

          {/* Fitted Gaussian Ellipses */}
          {res.ellipses.map((el, idx) => {
            const color = COLORS[idx % COLORS.length];
            const cx = sx(el.cx);
            const cy = sy(el.cy);
            const rx = el.rx * scaleX;
            const ry = el.ry * scaleY;
            // SVG y-axis is inverted, so negate angle
            return (
              <g key={idx} transform={`translate(${cx.toFixed(1)}, ${cy.toFixed(1)}) rotate(${(-el.angleDeg).toFixed(1)})`}>
                <ellipse rx={rx} ry={ry} fill={color} fillOpacity={0.13} stroke={color} strokeWidth={2} strokeDasharray="5 3" />
                <ellipse rx={rx * 0.52} ry={ry * 0.52} fill="none" stroke={color} strokeOpacity={0.7} strokeWidth={1.2} />
                <circle r={4} fill={color} />
              </g>
            );
          })}

          {/* Customer Points (faded = low confidence borderline user!) */}
          {res.points.map((p, idx) => (
            <circle
              key={idx}
              cx={sx(p.x)}
              cy={sy(p.y)}
              r={p.isOutlier ? 5.2 : p.confidence < 0.72 ? 4.2 : 3.2}
              fill={p.isOutlier ? "#f43f5e" : COLORS[p.cluster % COLORS.length]}
              fillOpacity={p.isOutlier ? 0.95 : 0.35 + 0.65 * p.confidence}
              stroke={p.isOutlier ? "#fff" : p.confidence < 0.72 ? "#fbbf24" : "none"}
              strokeWidth={p.isOutlier ? 1.5 : 1.2}
            />
          ))}

          {/* Axis Labels */}
          <text x={(padL + W - padR) / 2} y={H - 10} textAnchor="middle" fill="#94a3b8" fontSize={11}>
            {skipLogScale ? "Raw Monthly Spend ($ — Severely Right-Skewed)" : "log1p(Monthly Spend USD) — Scaled"}
          </text>
          <text
            x={15}
            y={(padT + H - padB) / 2}
            textAnchor="middle"
            fill="#94a3b8"
            fontSize={11}
            transform={`rotate(-90, 15, ${(padT + H - padB) / 2})`}
          >
            Sessions / Month (Scaled)
          </text>
        </svg>
      </div>

      {warnings.length > 0 && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5 space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-300">
            <AlertTriangle className="h-4 w-4" />
            Real-World Diagnosis:
          </div>
          {warnings.map((w, i) => (
            <p key={i} className="text-xs sm:text-sm text-amber-100/90">
              • {w}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}
