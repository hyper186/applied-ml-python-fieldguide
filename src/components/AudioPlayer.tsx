"use client";

import React, { useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw, Volume2, FileText, ChevronDown, ChevronUp } from "lucide-react";

interface AudioPlayerProps {
  src: string;
  title: string;
  transcript: string;
  accentClass?: string;
}

function fmtTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function AudioPlayer({ src, title, transcript }: AudioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [rate, setRate] = useState(1);
  const [showTranscript, setShowTranscript] = useState(false);

  // Reset when track switches between modules
  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    el.pause();
    el.currentTime = 0;
    setPlaying(false);
    setCurrentTime(0);
    setDuration(0);
  }, [src]);

  useEffect(() => {
    const el = audioRef.current;
    if (el) el.playbackRate = rate;
  }, [rate]);

  const togglePlay = async () => {
    const el = audioRef.current;
    if (!el) return;
    if (playing) {
      el.pause();
      setPlaying(false);
    } else {
      try {
        await el.play();
        setPlaying(true);
      } catch {
        setPlaying(false);
      }
    }
  };

  const skip = (delta: number) => {
    const el = audioRef.current;
    if (!el) return;
    el.currentTime = Math.max(0, Math.min(duration || 0, el.currentTime + delta));
  };

  const cycleRate = () => {
    const next = rate === 1 ? 1.25 : rate === 1.25 ? 1.5 : 1;
    setRate(next);
  };

  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div className="rounded-2xl border border-slate-800/90 bg-gradient-to-br from-slate-900/95 via-slate-900/80 to-slate-950/90 p-4 sm:p-5 shadow-lg shadow-black/30">
      <audio
        ref={audioRef}
        src={src}
        preload="metadata"
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onEnded={() => setPlaying(false)}
      />

      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        {/* Play / Pause Button */}
        <button
          type="button"
          onClick={togglePlay}
          aria-label={playing ? "Pause lecture audio" : "Play lecture audio"}
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/25 transition hover:bg-emerald-400 active:scale-95 cursor-pointer"
        >
          {playing ? <Pause className="h-5 w-5 fill-current" /> : <Play className="h-5 w-5 fill-current ml-0.5" />}
        </button>

        {/* Track info + scrubber */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <div className="flex items-center gap-2 min-w-0">
              <Volume2 className="h-4 w-4 text-emerald-400 shrink-0" />
              <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400 shrink-0">
                ElevenLabs Audio Briefing
              </span>
              {playing && (
                <span className="inline-flex items-end gap-0.5 h-3 ml-1" aria-hidden>
                  <span className="eq-bar w-0.5 h-full bg-emerald-400 rounded-full" style={{ animationDelay: "0ms" }} />
                  <span className="eq-bar w-0.5 h-full bg-emerald-400 rounded-full" style={{ animationDelay: "180ms" }} />
                  <span className="eq-bar w-0.5 h-full bg-emerald-400 rounded-full" style={{ animationDelay: "340ms" }} />
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => skip(-10)}
                title="Rewind 10s"
                className="rounded-md px-1.5 py-0.5 text-xs text-slate-400 hover:bg-slate-800 hover:text-slate-200 transition cursor-pointer inline-flex items-center gap-1"
              >
                <RotateCcw className="h-3 w-3" /> 10s
              </button>
              <button
                type="button"
                onClick={cycleRate}
                title="Playback speed"
                className="rounded-md border border-slate-700/80 bg-slate-800/70 px-2 py-0.5 text-xs font-mono text-slate-200 hover:border-emerald-500/50 transition cursor-pointer"
              >
                {rate}x
              </button>
            </div>
          </div>

          <p className="text-sm font-medium text-slate-100 truncate mb-2">{title}</p>

          <div className="flex items-center gap-3">
            <span className="text-xs font-mono text-slate-400 w-9 shrink-0">{fmtTime(currentTime)}</span>
            <div className="relative flex-1 flex items-center">
              <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 to-cyan-400 transition-[width] duration-150"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <input
                type="range"
                min={0}
                max={duration || 100}
                step={0.1}
                value={currentTime}
                aria-label="Audio progress"
                onChange={(e) => {
                  const t = Number(e.target.value);
                  if (audioRef.current) audioRef.current.currentTime = t;
                  setCurrentTime(t);
                }}
                className="absolute inset-0 w-full opacity-0 cursor-pointer"
              />
            </div>
            <span className="text-xs font-mono text-slate-400 w-9 text-right shrink-0">{fmtTime(duration)}</span>
          </div>
        </div>
      </div>

      {/* Expandable transcript */}
      <div className="mt-3 pt-3 border-t border-slate-800/70">
        <button
          type="button"
          onClick={() => setShowTranscript((v) => !v)}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-slate-200 transition cursor-pointer"
        >
          <FileText className="h-3.5 w-3.5" />
          {showTranscript ? "Hide spoken transcript" : "Read spoken transcript"}
          {showTranscript ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </button>
        {showTranscript && (
          <p className="mt-2.5 text-sm leading-relaxed text-slate-300 bg-slate-950/60 rounded-xl p-3.5 border border-slate-800/70">
            {transcript}
          </p>
        )}
      </div>
    </div>
  );
}
