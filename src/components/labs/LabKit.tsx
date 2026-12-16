"use client";

import React from "react";
import { CheckCircle2, RotateCcw, TriangleAlert } from "lucide-react";

/**
 * Shared building blocks for the interactive experiments, so every lab gives feedback the same way:
 * switches to break things, metrics that show how far they moved from the clean setup, and a short
 * "what just happened" panel right under the numbers (not buried below the chart).
 */

type Accent = "sky" | "violet" | "emerald" | "amber" | "rose";

const EYEBROW: Record<Accent, string> = {
  sky: "text-sky-400",
  violet: "text-violet-400",
  emerald: "text-emerald-400",
  amber: "text-amber-400",
  rose: "text-rose-400",
};

export function LabFrame({
  accent,
  title,
  dirty,
  onReset,
  children,
}: {
  accent: Accent;
  title: string;
  dirty: boolean;
  onReset: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/65 p-4 sm:p-5 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className={`text-xs font-semibold uppercase tracking-wider ${EYEBROW[accent]}`}>Experiment</div>
          <h3 className="text-lg font-semibold text-slate-100 mt-0.5">{title}</h3>
        </div>
        <button
          type="button"
          onClick={onReset}
          disabled={!dirty}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs text-slate-300 transition hover:border-slate-500 disabled:cursor-default disabled:opacity-40 cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Reset
        </button>
      </div>
      {children}
    </div>
  );
}

export interface BugSwitch {
  label: string;
  active: boolean;
  onToggle: () => void;
}

/** On/off switches for the deliberate bugs. Each one is a real switch for screen readers. */
export function BugSwitches({ items, label = "Break it" }: { items: BugSwitch[]; label?: string }) {
  return (
    <div>
      <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-rose-300">{label}</div>
      <div className="flex flex-wrap gap-2">
        {items.map((b) => (
          <button
            key={b.label}
            type="button"
            role="switch"
            aria-checked={b.active}
            onClick={b.onToggle}
            className={`inline-flex items-center gap-2 rounded-full border py-1.5 pl-1.5 pr-3 text-sm font-medium transition cursor-pointer ${
              b.active
                ? "border-rose-400/70 bg-rose-500/15 text-rose-100"
                : "border-slate-700 bg-slate-900/80 text-slate-300 hover:border-slate-500"
            }`}
          >
            <span
              aria-hidden="true"
              className={`relative h-4 w-7 rounded-full transition ${b.active ? "bg-rose-500" : "bg-slate-700"}`}
            >
              <span
                className={`absolute top-0.5 h-3 w-3 rounded-full bg-white transition-all ${b.active ? "left-3.5" : "left-0.5"}`}
              />
            </span>
            {b.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * A live number. When it differs from the clean setup it shows where it came from, colored by whether
 * the change is good or bad ("none" for numbers where up or down isn't simply better, shown in amber).
 */
export function Metric({
  label,
  value,
  clean,
  format,
  better = "none",
  note,
}: {
  label: string;
  value: number;
  clean: number;
  format: (n: number) => string;
  better?: "higher" | "lower" | "none";
  note?: string;
}) {
  const changed = format(value) !== format(clean);
  const good = better === "none" ? null : better === "higher" ? value > clean : value < clean;
  const tone = !changed ? "neutral" : good === null ? "moved" : good ? "good" : "bad";
  const valueColor = {
    neutral: "text-slate-100",
    moved: "text-amber-300",
    good: "text-emerald-300",
    bad: "text-rose-300",
  }[tone];
  const chipColor = {
    neutral: "",
    moved: "bg-amber-500/10 text-amber-300",
    good: "bg-emerald-500/10 text-emerald-300",
    bad: "bg-rose-500/10 text-rose-300",
  }[tone];

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
      <div className="text-xs text-slate-400">{label}</div>
      <div className={`mt-0.5 font-mono text-xl font-bold transition-colors ${valueColor}`}>{format(value)}</div>
      {changed ? (
        <div className={`mt-1 inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-xs ${chipColor}`}>
          <span aria-hidden="true">{value > clean ? "▲" : "▼"}</span> was {format(clean)}
        </div>
      ) : (
        note && <div className="mt-1 text-xs text-slate-500">{note}</div>
      )}
    </div>
  );
}

export interface FeedbackItem {
  title: string;
  text: string;
  /** "good" for a fix the learner just made; default is a problem */
  tone?: "bad" | "good";
}

/** The "what just happened" panel. Announced to screen readers when it changes. */
export function Feedback({ items, idle, dirty }: { items: FeedbackItem[]; idle?: string; dirty?: boolean }) {
  return (
    <div role="status" aria-live="polite">
      {items.length === 0 ? (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/5 px-3.5 py-2.5 text-sm text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
          {dirty
            ? "No bugs switched on. Each number shows what it was in the clean setup."
            : (idle ?? "Clean setup. Flip a switch above and watch the numbers react.")}
        </div>
      ) : (
        <ul className="space-y-2">
          {items.map((it) => {
            const good = it.tone === "good";
            const Icon = good ? CheckCircle2 : TriangleAlert;
            return (
              <li
                key={it.title}
                className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm ${
                  good ? "border-emerald-500/30 bg-emerald-500/[0.07]" : "border-rose-500/30 bg-rose-500/[0.07]"
                }`}
              >
                <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${good ? "text-emerald-400" : "text-rose-400"}`} aria-hidden="true" />
                <span className="text-slate-300">
                  <strong className={`font-semibold ${good ? "text-emerald-100" : "text-rose-100"}`}>{it.title}.</strong> {it.text}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
