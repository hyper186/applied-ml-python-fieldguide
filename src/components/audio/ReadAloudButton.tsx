"use client";

import React, { useEffect, useState } from "react";
import { Square, Volume2 } from "lucide-react";
import { speak, speechSupported, stopSpeaking, useSpeakingId } from "@/lib/speech";
import { useAudio } from "./AudioProvider";

/** Reads a passage aloud with the device's built-in voice (free, works offline). */
export function ReadAloudButton({ id, text, label = "Read aloud" }: { id: string; text: string; label?: string }) {
  const speakingId = useSpeakingId();
  const { pause, rate } = useAudio();
  const [supported, setSupported] = useState(false);
  useEffect(() => setSupported(speechSupported()), []);
  if (!supported) return null;

  const active = speakingId === id;
  return (
    <button
      type="button"
      onClick={() => {
        if (active) {
          stopSpeaking();
        } else {
          pause();
          speak(id, text, rate);
        }
      }}
      aria-pressed={active}
      title="Uses your device's built-in voice"
      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition cursor-pointer ${
        active
          ? "border-emerald-400/60 bg-emerald-500/15 text-emerald-200"
          : "border-slate-700 bg-slate-900/70 text-slate-300 hover:border-slate-500 hover:text-slate-100"
      }`}
    >
      {active ? <Square className="h-3 w-3 fill-current" /> : <Volume2 className="h-3.5 w-3.5" />}
      {active ? "Stop" : label}
    </button>
  );
}
