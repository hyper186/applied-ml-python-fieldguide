"use client";

import React from "react";
import { Headphones, Pause } from "lucide-react";
import type { CourseModule } from "@/data/courseData";
import { LAB_GUIDES } from "@/data/labGuides";
import { useAudio, type Track } from "./AudioProvider";

export function guideTrack(m: CourseModule): Track {
  const g = LAB_GUIDES[m.id];
  return {
    id: `guide-${m.id}`,
    src: g.src,
    title: "How to use this experiment",
    subtitle: `Module ${m.number} · ${m.shortTitle}`,
    transcript: g.transcript,
    moduleId: m.id,
  };
}

/** Plays the short narrated walkthrough of a module's experiment. */
export function GuideButton({ module: m }: { module: CourseModule }) {
  const a = useAudio();
  const track = guideTrack(m);
  const isCurrent = a.track?.id === track.id;
  const playing = isCurrent && a.playing;
  return (
    <button
      type="button"
      onClick={() => (isCurrent ? a.toggle() : a.play(track))}
      aria-pressed={playing}
      className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-semibold transition cursor-pointer ${
        playing
          ? "border-emerald-400 bg-emerald-500/20 text-emerald-100"
          : "border-emerald-500/40 bg-emerald-500/10 text-emerald-200 hover:border-emerald-400"
      }`}
    >
      {playing ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Headphones className="h-4 w-4" aria-hidden="true" />}
      {playing ? "Pause guide" : "Guide me through it"}
    </button>
  );
}
