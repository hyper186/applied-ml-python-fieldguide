"use client";

import React, { useMemo } from "react";
import { transcriptSegments, useAudio } from "./AudioProvider";

/** The sentence being spoken right now, shown like a subtitle while a given track is loaded. */
export function LiveCaption({ trackId, transcript, className = "" }: { trackId: string; transcript: string; className?: string }) {
  const a = useAudio();
  const segments = useMemo(() => transcriptSegments(transcript), [transcript]);
  if (a.track?.id !== trackId || a.duration <= 0) return null;
  const frac = a.currentTime / a.duration;
  const seg = segments.find((s) => frac >= s.start && frac < s.end) ?? segments[segments.length - 1];
  return (
    <p
      aria-hidden="true"
      className={`rounded-lg border-l-2 border-emerald-400 bg-emerald-500/[0.06] px-3 py-2 text-base leading-relaxed text-slate-100 ${
        a.playing ? "" : "opacity-60"
      } ${className}`}
    >
      {seg.text}
    </p>
  );
}
