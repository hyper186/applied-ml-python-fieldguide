"use client";

import React, { useMemo, useState } from "react";
import { runGmmSimulation } from "@/lib/mlMath";
import { BugSwitches, Feedback, LabFrame, Metric, type FeedbackItem } from "./LabKit";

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
  const clean = useMemo(
    () => runGmmSimulation({ k: 3, covType: "full", injectOutliers: false, skipLogScale: false }),
    []
  );
  const minWeight = (r: typeof res) => Math.min(...r.ellipses.map((e) => e.weight));
  const dirty = k !== 3 || covType !== "full" || injectOutliers || skipLogScale;
  const reset = () => {
    setK(3);
    setCovType("full");
    setInjectOutliers(false);
    setSkipLogScale(false);
  };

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

  const feedback: FeedbackItem[] = [
    injectOutliers && {
      title: "Whales hijacked a segment",
      text: "7 extreme customers grab a whole segment or stretch one across empty space. Fence them off before fitting.",
    },
    skipLogScale && {
      title: "Skewed dollars squash everyone",
      text: "Without log1p, almost every customer piles up on the left while a few big spenders own the axis.",
    },
    covType === "spherical" && {
      title: "Circles can't follow the tilt",
      text: "Round clusters behave like K-Means and miss the link between spend and sessions.",
    },
  ].filter(Boolean) as FeedbackItem[];

  return (
    <LabFrame accent="violet" title="Can the model find real customer segments?" dirty={dirty} onReset={reset}>
      <BugSwitches
        items={[
          { label: "Add 7 whale outliers", active: injectOutliers, onToggle: () => setInjectOutliers((v) => !v) },
          { label: "Skip log1p on spend", active: skipLogScale, onToggle: () => setSkipLogScale((v) => !v) },
          {
            label: "Force round clusters",
            active: covType === "spherical",
            onToggle: () => setCovType((c) => (c === "full" ? "spherical" : "full")),
          },
        ]}
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="col-span-2 lg:col-span-1 rounded-xl border border-slate-800 bg-slate-950/70 p-3">
          <div className="text-xs text-slate-400 mb-1.5">Number of segments (K)</div>
          <div className="flex gap-1.5">
            {[2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                aria-pressed={k === n}
                onClick={() => setK(n)}
                className={`flex-1 rounded-md py-1 text-xs font-mono font-semibold border cursor-pointer transition ${
                  k === n
                    ? "bg-violet-500/25 border-violet-400 text-violet-200"
                    : "bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200"
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        </div>
        <Metric label="BIC score" value={res.bic} clean={clean.bic} format={(n) => n.toFixed(1)} better="lower" note="Lower is better" />
        <Metric label="Borderline customers" value={res.borderlinePct / 100} clean={clean.borderlinePct / 100} format={(n) => `${(n * 100).toFixed(1)}%`} note="Under 72% sure of their segment" />
        <Metric label="Smallest segment" value={minWeight(res)} clean={minWeight(clean)} format={(n) => `${(n * 100).toFixed(1)}%`} better="higher" note={res.collapsedCluster ? "Hijacked: under 8%" : "Healthy if over 8%"} />
      </div>

      <Feedback dirty={dirty} items={feedback} />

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

    </LabFrame>
  );
}
