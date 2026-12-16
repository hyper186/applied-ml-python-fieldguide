"use client";

import React from "react";
import { Pause, Play, RotateCcw, RotateCw, SkipBack, SkipForward, X } from "lucide-react";
import { COURSE_PLAYLIST, PLAYBACK_RATES, useAudio } from "./AudioProvider";
import { Scrubber } from "./Scrubber";

/** Docked player that keeps audio going while the learner moves around the course. */
export function MiniPlayer({ onOpenModule }: { onOpenModule: (id: string) => void }) {
  const a = useAudio();
  if (!a.track) return null;

  const inQueue = a.queueIndex !== null;
  const nextRate = PLAYBACK_RATES[(PLAYBACK_RATES.indexOf(a.rate) + 1) % PLAYBACK_RATES.length];

  return (
    <div
      role="region"
      aria-label="Audio player"
      className="fixed bottom-0 inset-x-0 lg:left-72 z-40 border-t border-slate-700/70 bg-[#0B1120]/95 backdrop-blur-md shadow-[0_-12px_30px_rgba(0,0,0,0.45)]"
    >
      <div className="max-w-5xl mx-auto px-3 sm:px-6 py-2.5 flex items-center gap-3">
        <button
          type="button"
          onClick={a.toggle}
          aria-label={a.playing ? "Pause" : "Play"}
          title={a.playing ? "Pause (K)" : "Play (K)"}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-slate-950 hover:bg-emerald-400 active:scale-95 transition cursor-pointer"
        >
          {a.playing ? <Pause className="h-4 w-4 fill-current" /> : <Play className="h-4 w-4 fill-current ml-0.5" />}
        </button>

        <div className="flex-1 min-w-0">
          <div className="flex items-baseline gap-2 min-w-0">
            <button
              type="button"
              onClick={() => a.track?.moduleId && onOpenModule(a.track.moduleId)}
              disabled={!a.track.moduleId}
              className="text-sm font-semibold text-slate-100 truncate text-left enabled:hover:text-emerald-300 enabled:cursor-pointer"
            >
              {a.track.title}
            </button>
            <span className="hidden sm:inline text-xs text-slate-400 shrink-0">
              {inQueue ? `Course playlist · ${a.queueIndex! + 1}/${COURSE_PLAYLIST.length}` : a.track.subtitle}
            </span>
          </div>
          <Scrubber currentTime={a.currentTime} duration={a.duration} onSeek={a.seek} label="Seek audio" />
        </div>

        <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
          {inQueue && (
            <button type="button" onClick={a.prev} disabled={a.queueIndex === 0} aria-label="Previous clip" title="Previous clip" className="hidden sm:inline-flex p-2 rounded-lg text-slate-300 hover:bg-slate-800 disabled:opacity-30 cursor-pointer">
              <SkipBack className="h-4 w-4" />
            </button>
          )}
          <button type="button" onClick={() => a.skip(-10)} aria-label="Back 10 seconds" title="Back 10s (J)" className="hidden sm:inline-flex p-2 rounded-lg text-slate-300 hover:bg-slate-800 cursor-pointer">
            <RotateCcw className="h-4 w-4" />
          </button>
          <button type="button" onClick={() => a.skip(10)} aria-label="Forward 10 seconds" title="Forward 10s (L)" className="hidden sm:inline-flex p-2 rounded-lg text-slate-300 hover:bg-slate-800 cursor-pointer">
            <RotateCw className="h-4 w-4" />
          </button>
          {inQueue && (
            <button type="button" onClick={a.next} disabled={a.queueIndex === COURSE_PLAYLIST.length - 1} aria-label="Next clip" title="Next clip" className="p-2 rounded-lg text-slate-300 hover:bg-slate-800 disabled:opacity-30 cursor-pointer">
              <SkipForward className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => a.setRate(nextRate)}
            aria-label={`Playback speed ${a.rate}x, change to ${nextRate}x`}
            title="Playback speed"
            className="ml-1 w-12 rounded-md border border-slate-700 bg-slate-800/80 py-1 text-xs font-mono text-slate-200 hover:border-emerald-500/60 cursor-pointer"
          >
            {a.rate}x
          </button>
          <button type="button" onClick={a.close} aria-label="Close player" title="Close player" className="p-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-slate-200 cursor-pointer">
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
