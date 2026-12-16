"use client";

import React, { useState } from "react";
import { AlertOctagon, CheckCircle2, ChevronDown, ShieldAlert, Wrench } from "lucide-react";
import type { PitfallItem } from "@/data/courseData";
import { CodeBlock } from "./CodeBlock";
import { ReadAloudButton } from "./audio/ReadAloudButton";

interface PitfallCardProps {
  pitfall: PitfallItem;
  mastered: boolean;
  onToggleMastered: (id: string) => void;
}

export function PitfallCard({ pitfall, mastered, onToggleMastered }: PitfallCardProps) {
  const [view, setView] = useState<"split" | "broken" | "fixed">("split");
  const [open, setOpen] = useState(false);
  const detailsId = `pitfall-details-${pitfall.id}`;

  const badgeStyle =
    pitfall.severity === "Silent Killer"
      ? "bg-rose-500/15 text-rose-300 border-rose-500/40"
      : pitfall.severity === "Production Trap"
        ? "bg-amber-500/15 text-amber-300 border-amber-500/40"
        : "bg-sky-500/15 text-sky-300 border-sky-500/40";

  return (
    <div
      className={`rounded-2xl border transition ${
        mastered
          ? "border-emerald-500/40 bg-emerald-950/10"
          : "border-slate-800 bg-slate-900/55"
      } p-5`}
    >
      {/* Top row */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-3">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badgeStyle}`}>
              <AlertOctagon className="h-3 w-3" />
              {pitfall.severity}
            </span>
            {mastered && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 text-xs font-medium text-emerald-300">
                <CheckCircle2 className="h-3 w-3" /> Reviewed
              </span>
            )}
          </div>
          <h3 className="text-base sm:text-lg font-semibold text-slate-100">{pitfall.title}</h3>
        </div>

        <div className="flex shrink-0 items-center gap-2">
        <ReadAloudButton
          id={`pitfall-${pitfall.id}`}
          text={`${pitfall.title}. What you'll see: ${pitfall.symptom} Why it breaks: ${pitfall.whyItHappens} Sanity check: ${pitfall.sanityCheck}`}
          label="Listen"
        />
        <button
          type="button"
          onClick={() => onToggleMastered(pitfall.id)}
          aria-pressed={mastered}
          className={`shrink-0 inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium border transition cursor-pointer ${
            mastered
              ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"
              : "border-slate-700 bg-slate-800/70 text-slate-300 hover:border-slate-500"
          }`}
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          {mastered ? "Reviewed" : "Mark reviewed"}
        </button>
        </div>
      </div>

      {/* What you'll see: always visible */}
      <div className="flex items-start gap-2 rounded-xl border border-rose-500/25 bg-rose-950/15 p-3.5">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" aria-hidden="true" />
        <p className="text-sm text-slate-200 leading-relaxed">
          <span className="font-semibold text-rose-200">What you&apos;ll see: </span>
          {pitfall.symptom}
        </p>
      </div>

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={detailsId}
        className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-300 hover:text-emerald-200 transition cursor-pointer"
      >
        <ChevronDown className={`h-4 w-4 transition ${open ? "" : "-rotate-90"}`} aria-hidden="true" />
        {open ? "Hide the fix" : "Why it happens and the fix"}
      </button>

      {open && (
      <div id={detailsId} className="mt-3">
      <div className="mb-4 rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
        <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-300 mb-1">
          <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
          Why it breaks
        </div>
        <p className="text-sm text-slate-300 leading-relaxed">{pitfall.whyItHappens}</p>
      </div>

      {/* Toggle View */}
      <div className="flex items-center gap-1.5 mb-3">
        {(["split", "broken", "fixed"] as const).map((mode) => (
          <button
            key={mode}
            type="button"
            onClick={() => setView(mode)}
            className={`rounded-md px-2.5 py-1 text-xs font-medium transition cursor-pointer ${
              view === mode
                ? "bg-slate-700 text-white"
                : "bg-slate-900 text-slate-400 hover:text-slate-200"
            }`}
          >
            {mode === "split" ? "Side by side" : mode === "broken" ? "Broken" : "Fixed"}
          </button>
        ))}
      </div>

      {/* Broken vs Fixed Code */}
      <div className={`grid gap-3 ${view === "split" ? "grid-cols-1 lg:grid-cols-2" : "grid-cols-1"}`}>
        {(view === "split" || view === "broken") && (
          <CodeBlock code={pitfall.brokenCode} filename="pitfall_bug.py" badge="Broken" tone="broken" />
        )}
        {(view === "split" || view === "fixed") && (
          <CodeBlock code={pitfall.fixedCode} filename="production_fix.py" badge="Fix" tone="fixed" />
        )}
      </div>

      {/* Pre-flight Sanity Check */}
      <div className="mt-4 rounded-xl border border-emerald-500/25 bg-emerald-500/5 px-3.5 py-2.5 text-xs sm:text-sm text-emerald-200">
        <span className="font-semibold text-emerald-400">Check before you ship: </span>
        {pitfall.sanityCheck}
      </div>
      </div>
      )}
    </div>
  );
}
