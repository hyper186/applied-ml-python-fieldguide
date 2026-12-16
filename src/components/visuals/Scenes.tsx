"use client";

import React, { useMemo } from "react";
import { Check } from "lucide-react";
import { mulberry32, randNormal } from "@/lib/mlMath";

/**
 * Animated, self-contained graphics for the visual briefings and infographics. Each scene animates in
 * when it mounts (CSS classes in globals.css), so remounting with a new key replays it. Charts are
 * drawn in a 640×300 SVG box; card scenes are plain HTML.
 */

const W = 640;
const H = 300;
const d = (s: number): React.CSSProperties => ({ animationDelay: `${s}s` });

// ---------- shared helpers ----------

function bellPath(mu: number, sigma: number, amp: number, x0: number, x1: number, sx: (x: number) => number, sy: (y: number) => number) {
  const pts: string[] = [];
  for (let i = 0; i <= 80; i++) {
    const x = x0 + ((x1 - x0) * i) / 80;
    const y = amp * Math.exp(-0.5 * ((x - mu) / sigma) ** 2);
    pts.push(`${i ? "L" : "M"}${sx(x).toFixed(1)} ${sy(y).toFixed(1)}`);
  }
  return pts.join(" ");
}

function Svg({ children, label }: { children: React.ReactNode; label: string }) {
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-full w-full" role="img" aria-label={label}>
      {children}
    </svg>
  );
}

function Axis({ y = 255 }: { y?: number }) {
  return <line x1={40} x2={600} y1={y} y2={y} stroke="#334155" strokeWidth={1.5} />;
}

const T = { fill: "#cbd5e1", fontSize: 15, fontFamily: "ui-sans-serif, system-ui" } as const;

// ---------- title & card scenes (HTML) ----------

export function TitleScene({ icon, title, subtitle, chips }: { icon?: React.ReactNode; title: string; subtitle?: string; chips?: string[] }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
      {icon && (
        <div className="vb-pop flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-400/30 [&>svg]:h-8 [&>svg]:w-8">
          {icon}
        </div>
      )}
      <div className="vb-fade-up text-2xl font-bold text-white sm:text-3xl" style={d(0.15)}>
        {title}
      </div>
      {subtitle && (
        <div className="vb-fade-up max-w-md text-sm text-slate-400 sm:text-base" style={d(0.35)}>
          {subtitle}
        </div>
      )}
      {chips && (
        <div className="mt-1 flex flex-wrap justify-center gap-2">
          {chips.map((c, i) => (
            <span key={c} className="vb-pop rounded-full border border-slate-700 bg-slate-900 px-3 py-1 text-xs font-semibold text-slate-200 sm:text-sm" style={d(0.6 + i * 0.15)}>
              {c}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export interface CardItem {
  icon: React.ReactNode;
  title: string;
  text?: string;
}

/** A grid of cards that appear one by one. `active` dims all but one card (for "first… second…" narration). */
export function CardsScene({ items, tone = "bad", active }: { items: CardItem[]; tone?: "bad" | "good" | "info"; active?: number }) {
  const ring = { bad: "border-rose-500/40 bg-rose-500/10 text-rose-300", good: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300", info: "border-sky-500/40 bg-sky-500/10 text-sky-300" }[tone];
  const cols = items.length === 2 || items.length === 4 ? "grid-cols-2" : "grid-cols-3";
  return (
    <div className={`grid h-full content-center gap-2 px-3 sm:gap-3 sm:px-8 ${cols}`}>
      {items.map((it, i) => (
        <div
          key={it.title}
          className={`vb-fade-up rounded-xl border p-2.5 transition-opacity duration-500 sm:p-4 ${ring} ${active !== undefined && active !== i ? "opacity-30" : ""}`}
          style={d(active === undefined ? 0.2 + i * 0.35 : 0)}
        >
          <div className="mb-1 [&>svg]:h-5 [&>svg]:w-5 sm:mb-1.5 sm:[&>svg]:h-6 sm:[&>svg]:w-6">{it.icon}</div>
          <div className="text-xs font-semibold leading-tight text-white sm:text-base">{it.title}</div>
          {it.text && <div className="mt-0.5 hidden text-xs text-slate-300 sm:block sm:text-sm">{it.text}</div>}
        </div>
      ))}
    </div>
  );
}

export function ChecklistScene({ items }: { items: string[] }) {
  return (
    <ul className="flex h-full flex-col justify-center gap-2 px-6 sm:gap-3 sm:px-16">
      {items.map((it, i) => (
        <li key={it} className="vb-fade-up flex items-center gap-3 text-sm text-slate-100 sm:text-lg" style={d(0.2 + i * 0.45)}>
          <span className="vb-pop flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-slate-950 sm:h-7 sm:w-7" style={d(0.45 + i * 0.45)}>
            <Check className="h-4 w-4" strokeWidth={3} />
          </span>
          {it}
        </li>
      ))}
    </ul>
  );
}

export function PipelineScene({ steps, caption }: { steps: string[]; caption?: string }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-5 px-4">
      <div className="vb-fade rounded-2xl border border-dashed border-emerald-500/40 p-3 sm:p-4">
        <div className="mb-2 font-mono text-xs text-emerald-300 sm:text-sm">Pipeline([...])</div>
        <div className="flex items-center gap-1.5 sm:gap-3">
          {steps.map((s, i) => (
            <React.Fragment key={s}>
              {i > 0 && (
                <span className="vb-fade text-lg text-slate-500" style={d(0.3 + i * 0.5)}>
                  →
                </span>
              )}
              <span className="vb-pop rounded-lg border border-slate-600 bg-slate-800 px-2.5 py-2 text-xs font-semibold text-white sm:px-4 sm:text-base" style={d(0.3 + i * 0.5)}>
                {s}
              </span>
            </React.Fragment>
          ))}
        </div>
      </div>
      {caption && (
        <div className="vb-fade-up text-sm text-slate-400 sm:text-base" style={d(0.4 + steps.length * 0.5)}>
          {caption}
        </div>
      )}
    </div>
  );
}

export function BarsScene({ bars, title }: { bars: { label: string; value: number; color: string; display: string }[]; title: string }) {
  const max = Math.max(...bars.map((b) => b.value));
  return (
    <div className="flex h-full flex-col justify-center gap-4 px-6 sm:px-14">
      <div className="vb-fade-up text-base font-semibold text-white sm:text-lg">{title}</div>
      {bars.map((b, i) => (
        <div key={b.label} className="space-y-1">
          <div className="flex justify-between text-sm text-slate-300 sm:text-base">
            <span>{b.label}</span>
            <span className="vb-fade font-mono font-bold" style={{ ...d(0.8 + i * 0.5), color: b.color }}>
              {b.display}
            </span>
          </div>
          <div className="h-4 w-full overflow-hidden rounded-full bg-slate-800 sm:h-5">
            <div className="vb-grow-x h-full rounded-full" style={{ width: `${(b.value / max) * 100}%`, background: b.color, ...d(0.3 + i * 0.5) }} />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Before/after mini tables: a spotless toy dataset next to a realistic messy one. */
export function MessyTableScene() {
  const clean = [
    ["42", "$120", "yes"],
    ["37", "$95", "no"],
    ["51", "$210", "yes"],
    ["29", "$60", "no"],
  ];
  const messy: { v: string; bad?: boolean }[][] = [
    [{ v: "42" }, { v: "$120" }, { v: "yes" }],
    [{ v: "-999", bad: true }, { v: "$95" }, { v: "no" }],
    [{ v: "51" }, { v: "$12,400", bad: true }, { v: "NaN", bad: true }],
    [{ v: "bot", bad: true }, { v: "$0", bad: true }, { v: "no" }],
  ];
  const Table = ({ rows, title, tone, delay }: { rows: { v: string; bad?: boolean }[][]; title: string; tone: string; delay: number }) => (
    <div className="vb-fade-up flex-1" style={d(delay)}>
      <div className={`mb-2 text-center text-sm font-semibold sm:text-base ${tone}`}>{title}</div>
      <div className="overflow-hidden rounded-lg border border-slate-700 font-mono text-xs sm:text-sm">
        {rows.map((r, i) => (
          <div key={i} className="grid grid-cols-3 border-b border-slate-800 last:border-0">
            {r.map((c, j) => (
              <span
                key={j}
                className={`px-2 py-1.5 text-center ${c.bad ? "vb-pop bg-rose-500/20 font-bold text-rose-300" : "text-slate-300"}`}
                style={c.bad ? d(delay + 0.6 + (i + j) * 0.12) : undefined}
              >
                {c.v}
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
  return (
    <div className="flex h-full items-center gap-4 px-6 sm:gap-8 sm:px-12">
      <Table rows={clean.map((r) => r.map((v) => ({ v })))} title="Textbook data" tone="text-emerald-300" delay={0.1} />
      <Table rows={messy} title="Real data" tone="text-rose-300" delay={0.5} />
    </div>
  );
}

// ---------- chart scenes (SVG) ----------

/** Bayesian updating: a wide prior, a few data points, then a tighter posterior. */
export function PriorPosteriorScene() {
  const sx = (x: number) => 40 + (x / 0.3) * 560;
  const sy = (y: number) => 255 - y * 190;
  const data = [0.09, 0.1, 0.105, 0.11, 0.115, 0.12, 0.125, 0.13, 0.095, 0.135, 0.112, 0.118];
  return (
    <Svg label="A wide prior curve, data points, and a narrower posterior curve">
      <Axis />
      <path d={bellPath(0.12, 0.06, 0.45, 0, 0.3, sx, sy)} pathLength={1} className="vb-draw" fill="none" stroke="#94a3b8" strokeWidth={3} strokeDasharray="1" />
      <text x={sx(0.22)} y={sy(0.42)} {...T} fill="#94a3b8" className="vb-fade">prior: what you believed</text>
      {data.map((x, i) => (
        <circle key={i} cx={sx(x)} cy={262} r={5} fill="#38bdf8" className="vb-pop" style={d(1 + i * 0.06)} />
      ))}
      <text x={sx(0.2)} y={282} {...T} fill="#38bdf8" className="vb-fade" style={d(1.2)}>data: what you saw</text>
      <path d={bellPath(0.114, 0.018, 1, 0, 0.3, sx, sy)} pathLength={1} className="vb-draw" style={d(1.9)} fill="none" stroke="#10b981" strokeWidth={4} />
      <text x={sx(0.14)} y={sy(0.95)} {...T} fill="#34d399" fontWeight={700} className="vb-fade" style={d(2.6)}>posterior: your updated belief</text>
    </Svg>
  );
}

/** A/B test: two posteriors and the probability the new page wins. */
export function AbTestScene({ probWin }: { probWin: number }) {
  const sx = (x: number) => 40 + ((x - 0.06) / 0.14) * 560;
  const sy = (y: number) => 230 - y * 170;
  return (
    <Svg label="Two overlapping curves for the old and new page, with the chance the new page wins">
      <Axis y={230} />
      <path d={bellPath(0.11, 0.011, 1, 0.06, 0.2, sx, sy)} pathLength={1} className="vb-draw" fill="none" stroke="#38bdf8" strokeWidth={4} />
      <path d={bellPath(0.128, 0.012, 1, 0.06, 0.2, sx, sy)} pathLength={1} className="vb-draw" style={d(0.5)} fill="none" stroke="#10b981" strokeWidth={4} />
      <text x={sx(0.083)} y={sy(0.9)} {...T} fill="#38bdf8" fontWeight={700} className="vb-fade">old page</text>
      <text x={sx(0.142)} y={sy(0.9)} {...T} fill="#34d399" fontWeight={700} className="vb-fade" style={d(0.5)}>new page</text>
      <g className="vb-fade-up" style={d(1.4)}>
        <text x={40} y={268} {...T}>Chance the new page wins</text>
        <rect x={250} y={254} width={300} height={18} rx={9} fill="#1e293b" />
        <rect x={250} y={254} width={300 * probWin} height={18} rx={9} fill="#10b981" className="vb-grow-x" style={d(1.6)} />
        <text x={562} y={269} {...T} fill="#34d399" fontWeight={700}>{Math.round(probWin * 100)}%</text>
      </g>
    </Svg>
  );
}

function useClusterPoints(seed: number) {
  return useMemo(() => {
    const rng = mulberry32(seed);
    const groups = [
      { mx: 225, my: 175, a: 60, b: 20, ang: -0.6, c: "#38bdf8" },
      { mx: 325, my: 120, a: 62, b: 22, ang: -0.3, c: "#a78bfa" },
      { mx: 430, my: 170, a: 52, b: 24, ang: 0.5, c: "#10b981" },
    ];
    const pts: { x: number; y: number; c: string }[] = [];
    groups.forEach((g) => {
      for (let i = 0; i < 26; i++) {
        const u = randNormal(rng) * g.a * 0.55;
        const v = randNormal(rng) * g.b * 0.55;
        pts.push({ x: g.mx + u * Math.cos(g.ang) - v * Math.sin(g.ang), y: g.my + u * Math.sin(g.ang) + v * Math.cos(g.ang), c: g.c });
      }
    });
    return { groups, pts };
  }, [seed]);
}

/** Overlapping customer groups, with one in-between customer who is 70% one segment and 30% another. */
export function SoftClusterScene() {
  const { groups, pts } = useClusterPoints(11);
  return (
    <Svg label="Three overlapping customer groups, and one customer who belongs 70% to one group and 30% to another">
      {groups.map((g, i) => (
        <g key={i} transform={`rotate(${(g.ang * 180) / Math.PI} ${g.mx} ${g.my})`}><ellipse cx={g.mx} cy={g.my} rx={g.a * 1.25} ry={g.b * 1.6} fill={g.c} fillOpacity={0.08} stroke={g.c} strokeOpacity={0.6} strokeWidth={2} className="vb-pop" style={d(0.3 + i * 0.2)} /></g>
      ))}
      {pts.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r={4} fill={p.c} className="vb-pop" style={d((i % 26) * 0.02)} />
      ))}
      <g className="vb-pop" style={d(1.4)}>
        <circle cx={272} cy={146} r={9} fill="#fbbf24" stroke="#fff" strokeWidth={2.5} />
      </g>
      <g className="vb-fade-up" style={d(1.8)}>
        <line x1={276} y1={154} x2={300} y2={236} stroke="#fbbf24" strokeWidth={1.5} strokeDasharray="4 3" />
        <rect x={170} y={240} width={300} height={22} rx={6} fill="#1e293b" />
        <rect x={170} y={240} width={210} height={22} rx={6} fill="#38bdf8" className="vb-grow-x" style={d(2)} />
        <rect x={380} y={240} width={90} height={22} rx={0} fill="#a78bfa" className="vb-grow-x" style={d(2.3)} />
        <text x={178} y={256} fontSize={13} fontWeight={700} fill="#0f172a">70% subscriber</text>
        <text x={386} y={256} fontSize={13} fontWeight={700} fill="#0f172a">30% power</text>
        <text x={170} y={285} {...T} fontSize={13}>One customer, soft membership</text>
      </g>
    </Svg>
  );
}

/** Same points: rigid K-Means circles versus tilted GMM ellipses. */
export function KmeansVsGmmScene() {
  const { groups, pts } = useClusterPoints(11);
  const panel = (dx: number, kind: "km" | "gmm", delay: number) => (
    <g transform={`translate(${dx} 50) scale(0.5 0.8)`}>
      {pts.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r={5.5} fill={kind === "km" ? "#64748b" : p.c} />
      ))}
      {groups.map((g, i) =>
        kind === "km" ? (
          <circle key={i} cx={g.mx} cy={g.my} r={62} fill="none" stroke="#f43f5e" strokeWidth={3.5} strokeDasharray="8 6" className="vb-pop" style={d(delay + i * 0.2)} />
        ) : (
          <g key={i} transform={`rotate(${(g.ang * 180) / Math.PI} ${g.mx} ${g.my})`}><ellipse cx={g.mx} cy={g.my} rx={g.a * 1.3} ry={g.b * 1.7} fill={g.c} fillOpacity={0.12} stroke={g.c} strokeWidth={3.5} className="vb-pop" style={d(delay + i * 0.2)} /></g>
        ),
      )}
    </g>
  );
  return (
    <Svg label="K-Means draws rigid circles; a Gaussian mixture draws tilted ellipses that follow the data">
      <text x={130} y={28} {...T} fontWeight={700} fill="#fda4af" textAnchor="middle">K-Means: rigid circles</text>
      <text x={470} y={28} {...T} fontWeight={700} fill="#6ee7b7" textAnchor="middle">GMM: tilted ellipses</text>
      <line x1={320} x2={320} y1={40} y2={280} stroke="#334155" />
      {panel(-40, "km", 0.3)}
      {panel(300, "gmm", 1.1)}
    </Svg>
  );
}

/** Gaussian process: tight band near readings, wide band in the gap with no readings. */
export function UncertaintyBandScene() {
  const xs = useMemo(() => {
    const obs: number[] = [];
    for (let t = 1; t <= 39; t += 2.2) if (t < 21 || t > 30) obs.push(t);
    return obs;
  }, []);
  const f = (t: number) => 5 + 0.08 * t * t * 0.1 + 2.2 * Math.sin(t / 3.2) + t * 0.12;
  const sx = (t: number) => 40 + (t / 40) * 560;
  const sy = (y: number) => 250 - y * 13;
  const sd = (t: number) => 0.5 + 0.55 * Math.min(...xs.map((o) => Math.abs(o - t))) ** 1.25;
  const grid = Array.from({ length: 81 }, (_, i) => (i / 80) * 40);
  const upper = grid.map((t, i) => `${i ? "L" : "M"}${sx(t).toFixed(1)} ${sy(f(t) + 2 * sd(t)).toFixed(1)}`).join(" ");
  const lower = [...grid].reverse().map((t) => `L${sx(t).toFixed(1)} ${sy(f(t) - 2 * sd(t)).toFixed(1)}`).join(" ");
  const mean = grid.map((t, i) => `${i ? "L" : "M"}${sx(t).toFixed(1)} ${sy(f(t)).toFixed(1)}`).join(" ");
  const rng = mulberry32(5);
  return (
    <Svg label="A smooth prediction curve with an uncertainty band that stays narrow near readings and balloons in a gap">
      <Axis y={265} />
      <rect x={sx(21)} y={20} width={sx(30) - sx(21)} height={245} fill="#f59e0b" fillOpacity={0.06} className="vb-fade" style={d(1.6)} />
      <text x={sx(25.5)} y={38} {...T} fontSize={13} fill="#fbbf24" textAnchor="middle" className="vb-fade" style={d(1.8)}>no readings here</text>
      <path d={upper + lower + "Z"} fill="#10b981" fillOpacity={0.18} className="vb-fade" style={d(1.1)} />
      <path d={mean} pathLength={1} fill="none" stroke="#10b981" strokeWidth={3.5} className="vb-draw" style={d(0.5)} />
      {xs.map((t, i) => (
        <circle key={t} cx={sx(t)} cy={sy(f(t) + randNormal(rng) * 0.45)} r={5} fill="#e2e8f0" className="vb-pop" style={d(i * 0.05)} />
      ))}
      <text x={sx(31)} y={sy(f(25.5) + 2 * sd(25.5)) - 8} {...T} fontSize={13} fill="#6ee7b7" className="vb-fade" style={d(2.2)}>band widens = honest doubt</text>
    </Svg>
  );
}

/** Boosting: small trees added one after another, each shrinking the remaining error. */
export function BoostedTreesScene() {
  const tree = (x: number, delay: number, color: string) => (
    <g transform={`translate(${x} 40)`}>
    <g className="vb-pop" style={d(delay)}>
      <line x1={0} y1={18} x2={-36} y2={70} stroke="#475569" strokeWidth={2.5} />
      <line x1={0} y1={18} x2={36} y2={70} stroke="#475569" strokeWidth={2.5} />
      <line x1={-36} y1={84} x2={-56} y2={128} stroke="#475569" strokeWidth={2.5} />
      <line x1={-36} y1={84} x2={-16} y2={128} stroke="#475569" strokeWidth={2.5} />
      <circle r={16} cy={12} fill={color} />
      <circle r={13} cx={-36} cy={78} fill={color} fillOpacity={0.8} />
      <circle r={13} cx={36} cy={78} fill={color} fillOpacity={0.8} />
      <circle r={10} cx={-56} cy={134} fill={color} fillOpacity={0.6} />
      <circle r={10} cx={-16} cy={134} fill={color} fillOpacity={0.6} />
    </g>
    </g>
  );
  const errors = [1, 0.55, 0.28];
  return (
    <Svg label="Three small decision trees added in sequence, with the remaining error shrinking after each">
      {tree(130, 0.2, "#f59e0b")}
      <text x={232} y={100} fontSize={32} fill="#64748b" className="vb-fade" style={d(0.9)}>+</text>
      {tree(330, 1.0, "#fb923c")}
      <text x={432} y={100} fontSize={32} fill="#64748b" className="vb-fade" style={d(1.7)}>+</text>
      {tree(530, 1.8, "#f97316")}
      {errors.map((e, i) => (
        <g key={i} className="vb-fade-up" style={d(0.6 + i * 0.8)}>
          <rect x={70 + i * 200} y={225} width={120 * e} height={16} rx={8} fill="#f43f5e" className="vb-grow-x" style={d(0.7 + i * 0.8)} />
          <text x={70 + i * 200} y={262} {...T} fontSize={13}>error left: {Math.round(e * 100)}%</text>
        </g>
      ))}
    </Svg>
  );
}

/** 100 squares with a handful highlighted, to make a small percentage feel real. */
export function WaffleScene({ highlight, label, sub }: { highlight: number; label: string; sub?: string }) {
  const cells = Array.from({ length: 100 }, (_, i) => i);
  const hot = new Set([23, 58, 81].slice(0, highlight));
  return (
    <Svg label={label}>
      {cells.map((i) => {
        const x = 70 + (i % 10) * 22;
        const y = 40 + Math.floor(i / 10) * 22;
        return <rect key={i} x={x} y={y} width={18} height={18} rx={3} fill={hot.has(i) ? "#f43f5e" : "#334155"} className={hot.has(i) ? "vb-pop" : "vb-fade"} style={d(hot.has(i) ? 1.2 : (i % 10) * 0.03)} />;
      })}
      <g className="vb-fade-up" style={d(1.5)}>
        <text x={330} y={130} fontSize={40} fontWeight={800} fill="#fb7185">{label}</text>
        {sub && <text x={332} y={165} {...T}>{sub}</text>}
      </g>
    </Svg>
  );
}

/** Calibration: a model that says 80% when reality is 50%, against the honest diagonal. */
export function CalibrationScene() {
  const sx = (p: number) => 70 + p * 230;
  const sy = (p: number) => 270 - p * 230;
  const curve = Array.from({ length: 41 }, (_, i) => i / 40)
    .map((p, i) => {
      const actual = 0.35 / (1 + Math.exp(-6 * (p - 0.5))) + 0.15 + 0.1 * p;
      return `${i ? "L" : "M"}${sx(p).toFixed(1)} ${sy(Math.min(0.98, actual)).toFixed(1)}`;
    })
    .join(" ");
  return (
    <Svg label="A calibration chart: the honest diagonal, and a model whose 80% predictions come true only half the time">
      <line x1={sx(0)} y1={sy(0)} x2={sx(1)} y2={sy(0)} stroke="#334155" strokeWidth={1.5} />
      <line x1={sx(0)} y1={sy(0)} x2={sx(0)} y2={sy(1)} stroke="#334155" strokeWidth={1.5} />
      <line x1={sx(0)} y1={sy(0)} x2={sx(1)} y2={sy(1)} stroke="#94a3b8" strokeWidth={2} strokeDasharray="6 5" pathLength={1} className="vb-draw" />
      <path d={curve} pathLength={1} fill="none" stroke="#f43f5e" strokeWidth={4} className="vb-draw" style={d(0.8)} />
      <g className="vb-fade-up" style={d(2)}>
        <line x1={sx(0.8)} y1={sy(0)} x2={sx(0.8)} y2={sy(0.53)} stroke="#fbbf24" strokeDasharray="4 3" />
        <line x1={sx(0)} y1={sy(0.53)} x2={sx(0.8)} y2={sy(0.53)} stroke="#fbbf24" strokeDasharray="4 3" />
        <circle cx={sx(0.8)} cy={sy(0.53)} r={7} fill="#fbbf24" />
      </g>
      <text x={sx(0.5)} y={292} {...T} fontSize={13} textAnchor="middle">model says</text>
      <text x={24} y={sy(0.5)} {...T} fontSize={13} textAnchor="middle" transform={`rotate(-90 24 ${sy(0.5)})`}>really happens</text>
      <g className="vb-fade-up" style={d(2.3)}>
        <text x={350} y={110} fontSize={30} fontWeight={800} fill="#fbbf24">says 80%</text>
        <text x={350} y={150} fontSize={30} fontWeight={800} fill="#fb7185">really ~50%</text>
        <text x={350} y={190} {...T}>Gray line = honest probabilities</text>
      </g>
    </Svg>
  );
}
