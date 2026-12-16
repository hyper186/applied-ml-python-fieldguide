"use client";

import React from "react";
import { fmtTime } from "./AudioProvider";

interface ScrubberProps {
  currentTime: number;
  duration: number;
  onSeek: (t: number) => void;
  label: string;
  compact?: boolean;
}

/** Accessible progress bar: a real range input (keyboard + screen reader) drawn over a styled track. */
export function Scrubber({ currentTime, duration, onSeek, label, compact }: ScrubberProps) {
  const pct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  return (
    <div className="flex items-center gap-3 w-full">
      {!compact && <span className="text-xs font-mono tabular-nums text-slate-400 w-9 shrink-0">{fmtTime(currentTime)}</span>}
      <div className="group relative flex-1 h-4 flex items-center rounded-full has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-emerald-400/70">
        <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-cyan-400"
            style={{ width: `${pct}%` }}
          />
        </div>
        <div
          className="pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-3 w-3 rounded-full bg-white shadow opacity-0 group-hover:opacity-100 transition"
          style={{ left: `${pct}%` }}
        />
        <input
          type="range"
          min={0}
          max={duration || 1}
          step={0.1}
          value={Math.min(currentTime, duration || 1)}
          aria-label={label}
          aria-valuetext={`${fmtTime(currentTime)} of ${fmtTime(duration)}`}
          onChange={(e) => onSeek(Number(e.target.value))}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        />
      </div>
      <span className="text-xs font-mono tabular-nums text-slate-400 w-9 shrink-0 text-right">{fmtTime(duration)}</span>
    </div>
  );
}
