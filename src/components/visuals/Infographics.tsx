"use client";

import React, { useEffect, useRef, useState } from "react";
import { Bot, CalendarClock, CircleHelp, Copy, KeyRound, Scale, Users } from "lucide-react";
import summaries from "@/data/datasetSummaries.json";
import {
  BarsScene,
  BoostedTreesScene,
  CalibrationScene,
  CardsScene,
  KmeansVsGmmScene,
  PriorPosteriorScene,
  UncertaintyBandScene,
  WaffleScene,
} from "./Scenes";

/** Mounts its children the first time they scroll into view, so their entrance animation is seen. */
function PlayWhenVisible({ children, className }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  const [run, setRun] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setSeen(true);
          io.disconnect();
        }
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [seen]);
  return (
    <div ref={ref} className={`group relative ${className ?? ""}`}>
      {seen && <div key={run} className="h-full w-full">{children}</div>}
      {seen && (
        <button
          type="button"
          onClick={() => setRun((r) => r + 1)}
          className="absolute right-2 top-2 rounded-md border border-slate-700 bg-slate-950/80 px-2 py-0.5 text-[11px] font-semibold text-slate-400 opacity-0 transition hover:text-white focus:opacity-100 group-hover:opacity-100 cursor-pointer"
        >
          Replay
        </button>
      )}
    </div>
  );
}

function Figure({ children, caption, tall }: { children: React.ReactNode; caption: string; tall?: boolean }) {
  return (
    <figure className="overflow-hidden rounded-xl border border-slate-800 bg-gradient-to-br from-slate-950 to-[#0b1220]">
      <PlayWhenVisible className={`mx-auto w-full max-w-2xl ${tall ? "aspect-[4/3] sm:aspect-[640/300]" : "aspect-[640/300]"}`}>{children}</PlayWhenVisible>
      <figcaption className="border-t border-slate-800 px-4 py-2.5 text-sm text-slate-300">{caption}</figcaption>
    </figure>
  );
}

const CONCEPTS: Record<string, { caption: string; tall?: boolean; render: () => React.ReactNode }> = {
  bayesian: {
    caption: "Start with a belief, add data, end with a sharper belief. The narrower the curve, the more sure you are.",
    render: () => <PriorPosteriorScene />,
  },
  gmm: {
    caption: "K-Means forces round groups. A Gaussian mixture fits tilted, overlapping shapes and gives each customer a probability per group.",
    render: () => <KmeansVsGmmScene />,
  },
  gp: {
    caption: "Near real readings the band is tight. In the gap with no readings it widens: the model is telling you it is guessing.",
    render: () => <UncertaintyBandScene />,
  },
  xgboost: {
    caption: "Each small tree fixes what the trees before it got wrong, so the leftover error shrinks round after round.",
    render: () => <BoostedTreesScene />,
  },
  baseline: {
    caption: "On the gray line, a model's 80% really means 80%. The red model says 80% when the truth is closer to 50%.",
    render: () => <CalibrationScene />,
  },
  triage: {
    caption: "Five checks to run on any new CSV before you call .fit(). Each one has sunk a real project.",
    tall: true,
    render: () => (
      <CardsScene
        tone="info"
        items={[
          { icon: <Copy />, title: "Duplicate IDs" },
          { icon: <Scale />, title: "Class imbalance" },
          { icon: <CircleHelp />, title: "Telling missingness" },
          { icon: <KeyRound />, title: "Leaky correlations" },
          { icon: <CalendarClock />, title: "Time order" },
        ]}
      />
    ),
  },
};

/** The one picture that sums up the module, shown in the Understand step. */
export function ConceptFigure({ moduleId }: { moduleId: string }) {
  const c = CONCEPTS[moduleId];
  if (!c) return null;
  return (
    <Figure caption={c.caption} tall={c.tall}>
      {c.render()}
    </Figure>
  );
}

// ---------- dataset snapshots ----------

type DatasetKey = keyof typeof summaries;

/** Spend per customer on a log scale: most customers spend $10 to $1k, a few whales spend 10–100× more. */
function SpendSpreadChart() {
  const bins = [
    { label: "$1–10", n: 10 },
    { label: "$10–100", n: 415 },
    { label: "$100–1k", n: 434 },
    { label: "$1k–10k", n: 32, whale: true },
    { label: "$10k+", n: 9, whale: true },
  ];
  const max = 434;
  return (
    <svg viewBox="0 0 640 300" className="h-full w-full" role="img" aria-label="Customers by monthly spend: most between $10 and $1,000, with 41 customers above $1,000 including 35 whales above $4,000">
      {bins.map((b, i) => {
        const h = Math.max(4, (b.n / max) * 190);
        const x = 60 + i * 110;
        return (
          <g key={b.label}>
            <g transform={`translate(0 ${240 - h})`}>
              <rect x={x} y={0} width={80} height={h} rx={6} fill={b.whale ? "#f43f5e" : "#38bdf8"} className="vb-grow-y" style={{ animationDelay: `${i * 0.15}s` }} />
            </g>
            <text x={x + 40} y={232 - h} textAnchor="middle" fontSize={15} fontWeight={700} fill={b.whale ? "#fb7185" : "#e2e8f0"} className="vb-fade" style={{ animationDelay: `${0.5 + i * 0.15}s` }}>
              {b.n}
            </text>
            <text x={x + 40} y={265} textAnchor="middle" fontSize={14} fill="#94a3b8">{b.label}</text>
          </g>
        );
      })}
      <text x={60} y={292} fontSize={13} fill="#94a3b8">Customers by monthly spend (each bar is 10× wider than the last)</text>
      <text x={455} y={110} fontSize={15} fontWeight={700} fill="#fb7185" className="vb-fade" style={{ animationDelay: "1.2s" }}>35 whales spend $4k+</text>
    </svg>
  );
}

/** When the sensor readings were taken, with the 22–29°C gap and the four rogue spikes. */
function SensorCoverageChart() {
  const counts: Record<number, number> = { [-2]: 1, [-1]: 3, 0: 8, 1: 3, 2: 6, 3: 2, 4: 3, 5: 2, 6: 6, 7: 4, 8: 4, 9: 3, 10: 4, 11: 5, 12: 2, 13: 3, 14: 6, 15: 7, 16: 3, 17: 1, 18: 2, 19: 4, 20: 1, 21: 1, 22: 2, 29: 3, 30: 11, 31: 3, 32: 7, 33: 10, 34: 10, 35: 1, 36: 4, 37: 7, 38: 9, 39: 7, 40: 8, 41: 10 };
  const spikes = [-1.5, 1.7, 18.4, 35.5];
  const sx = (t: number) => 50 + ((t + 3) / 46) * 550;
  return (
    <svg viewBox="0 0 640 300" className="h-full w-full" role="img" aria-label="176 sensor readings from about -2 to 41 degrees, none between 22 and 29 degrees, plus 4 rogue spikes">
      <rect x={sx(22.5)} y={40} width={sx(28.5) - sx(22.5)} height={180} fill="#f59e0b" fillOpacity={0.1} className="vb-fade" style={{ animationDelay: "0.8s" }} />
      <text x={sx(25.5)} y={62} textAnchor="middle" fontSize={14} fontWeight={700} fill="#fbbf24" className="vb-fade" style={{ animationDelay: "1s" }}>no readings</text>
      <text x={sx(25.5)} y={80} textAnchor="middle" fontSize={13} fill="#fbbf24" className="vb-fade" style={{ animationDelay: "1s" }}>22–29°C</text>
      {Object.entries(counts).map(([t, n], i) => (
        <g key={t} transform={`translate(0 ${220 - n * 12})`}>
          <rect x={sx(+t) - 4.5} y={0} width={9} height={n * 12} rx={2} fill="#10b981" className="vb-grow-y" style={{ animationDelay: `${i * 0.02}s` }} />
        </g>
      ))}
      <line x1={40} x2={610} y1={220} y2={220} stroke="#334155" strokeWidth={1.5} />
      {[0, 10, 20, 30, 40].map((t) => (
        <text key={t} x={sx(t)} y={242} textAnchor="middle" fontSize={13} fill="#94a3b8">{t}°C</text>
      ))}
      {spikes.map((t, i) => (
        <g key={t} className="vb-pop" style={{ animationDelay: `${1.3 + i * 0.15}s` }}>
          <path d={`M${sx(t)} 255 l-7 12 h14 z`} fill="#f43f5e" />
        </g>
      ))}
      <text x={50} y={290} fontSize={13} fill="#94a3b8">Readings per degree (green) · <tspan fill="#fb7185">▲ rogue sensor spikes (4)</tspan></text>
    </svg>
  );
}

const HEADLINES: Record<DatasetKey, { title: string; render: () => React.ReactNode }[]> = {
  bayesian: [
    {
      title: "Raw conversion looks like a clear win…",
      render: () => (
        <BarsScene
          title="Conversion rate, before any cleaning"
          bars={[
            { label: "Control (old page)", value: 9.47, color: "#38bdf8", display: "9.47%" },
            { label: "Variant (new page)", value: 12.71, color: "#10b981", display: "12.71%" },
          ]}
        />
      ),
    },
    {
      title: "…but bots are hiding in it",
      render: () => (
        <CardsScene
          items={[
            { icon: <Bot />, title: "41 bot sessions", text: "3.4% of traffic, 0% conversion, mostly in Control" },
            { icon: <Users />, title: "Device mix shifts", text: "Variant gets more mobile traffic in week 2" },
          ]}
        />
      ),
    },
  ],
  gmm: [{ title: "Spend is wildly skewed", render: () => <SpendSpreadChart /> }],
  gp: [{ title: "Where the sensor actually has data", render: () => <SensorCoverageChart /> }],
  xgboost: [
    { title: "Fraud is rare", render: () => <WaffleScene highlight={3} label="2.68% fraud" sub="134 of 5,000 transactions" /> },
    {
      title: "Missing data is a clue",
      render: () => (
        <BarsScene
          title="device_trust_score is missing for…"
          bars={[
            { label: "Fraud transactions", value: 38.1, color: "#f43f5e", display: "38%" },
            { label: "Legit transactions", value: 7.3, color: "#38bdf8", display: "7%" },
          ]}
        />
      ),
    },
  ],
  baseline: [
    {
      title: "Skipping the survey predicts churn",
      render: () => (
        <BarsScene
          title="Churn rate by NPS survey response"
          bars={[
            { label: "Answered (1,194 accounts)", value: 28.7, color: "#38bdf8", display: "29%" },
            { label: "Skipped (306 accounts)", value: 51.6, color: "#f43f5e", display: "52%" },
          ]}
        />
      ),
    },
  ],
};

/** Big-number tiles plus the dataset's headline facts as charts, shown above the raw table. */
export function DataSnapshot({ datasetKey }: { datasetKey: DatasetKey }) {
  const ds = summaries[datasetKey];
  const missing = Object.entries(ds.missingByColumn as Record<string, number>);
  const heads = HEADLINES[datasetKey] ?? [];
  return (
    <div className="space-y-3">
      <dl className="grid grid-cols-3 gap-3">
        <div className="rounded-xl border border-slate-800 bg-slate-900/55 px-4 py-3">
          <dd className="font-mono text-xl font-bold text-white sm:text-2xl">{ds.rowCount.toLocaleString()}</dd>
          <dt className="text-xs text-slate-400">rows</dt>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/55 px-4 py-3">
          <dd className="font-mono text-xl font-bold text-white sm:text-2xl">{ds.columnCount}</dd>
          <dt className="text-xs text-slate-400">columns</dt>
        </div>
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 px-4 py-3">
          <dd className="font-mono text-xl font-bold text-amber-300 sm:text-2xl">{ds.anomalies.length}</dd>
          <dt className="text-xs text-slate-400">landmines</dt>
        </div>
      </dl>
      <div className={`grid gap-3 ${heads.length > 1 ? "md:grid-cols-2" : ""}`}>
        {heads.map((h) => (
          <Figure key={h.title} caption={h.title}>
            {h.render()}
          </Figure>
        ))}
      </div>
      {missing.length > 0 && (
        <div className="rounded-xl border border-slate-800 bg-slate-900/55 px-4 py-3">
          <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">Missing values</div>
          <ul className="space-y-2">
            {missing.map(([col, pct]) => (
              <li key={col} className="grid grid-cols-[minmax(0,10rem)_1fr_3.5rem] items-center gap-3 text-sm">
                <span className="truncate font-mono text-slate-300">{col}</span>
                <span className="h-2.5 overflow-hidden rounded-full bg-slate-800">
                  <span className="block h-full rounded-full bg-amber-400" style={{ width: `${pct}%` }} />
                </span>
                <span className="text-right font-mono text-amber-300">{pct}%</span>
              </li>
            ))}
          </ul>
          {datasetKey === "bayesian" && <p className="mt-2 text-xs text-slate-400">Expected: sessions that didn&apos;t buy have no order value.</p>}
        </div>
      )}
    </div>
  );
}
