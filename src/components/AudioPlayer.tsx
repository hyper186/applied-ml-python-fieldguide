"use client";

import React, { useMemo, useState } from "react";
import { ChevronDown, ListMusic, Pause, Play, Headphones } from "lucide-react";
import { COURSE_PLAYLIST, PLAYBACK_RATES, transcriptSegments, useAudio, type Track } from "./audio/AudioProvider";
import { Scrubber } from "./audio/Scrubber";
import { LiveCaption } from "./audio/LiveCaption";

interface AudioPlayerProps {
  track: Track;
  /** Show the "play the whole course" option (used on the overview). */
  offerCoursePlaylist?: boolean;
}

/**
 * The audio briefing card. Playback runs through the app-wide player, so it keeps
 * going (in the docked mini player) when the learner navigates away.
 */
export function AudioPlayer({ track, offerCoursePlaylist }: AudioPlayerProps) {
  const a = useAudio();
  const [showTranscript, setShowTranscript] = useState(false);
  const isCurrent = a.track?.id === track.id;
  const playing = isCurrent && a.playing;
  const segments = useMemo(() => transcriptSegments(track.transcript), [track.transcript]);
  const frac = isCurrent && a.duration > 0 ? a.currentTime / a.duration : -1;
  const activeIdx = frac < 0 ? -1 : segments.findIndex((s) => frac >= s.start && frac < s.end);
  const totalCourseMin = Math.round(
    // ~45s per clip; shown as an estimate before metadata loads
    (COURSE_PLAYLIST.length * 45) / 60
  );

  const onMain = () => (isCurrent ? a.toggle() : a.play(track));

  return (
    <section
      aria-label="Audio briefing"
      className="rounded-2xl border border-emerald-500/20 bg-gradient-to-br from-emerald-950/40 via-slate-900/90 to-slate-950 p-4 sm:p-5 shadow-lg shadow-black/30"
    >
      <div className="flex items-start gap-4">
        <button
          type="button"
          onClick={onMain}
          aria-label={playing ? "Pause audio briefing" : "Play audio briefing"}
          className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/25 transition hover:bg-emerald-400 active:scale-95 cursor-pointer"
        >
          {playing && <span className="absolute inset-0 rounded-full animate-ping bg-emerald-400/30 motion-reduce:hidden" aria-hidden />}
          {playing ? <Pause className="h-6 w-6 fill-current" /> : <Play className="h-6 w-6 fill-current ml-0.5" />}
        </button>

        <div className="flex-1 min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-300">
              <Headphones className="h-3.5 w-3.5" />
              Audio briefing
            </span>
            {playing && (
              <span className="inline-flex items-end gap-0.5 h-3" aria-hidden>
                {[0, 180, 340].map((d) => (
                  <span key={d} className="eq-bar w-0.5 h-full bg-emerald-400 rounded-full" style={{ animationDelay: `${d}ms` }} />
                ))}
              </span>
            )}
            <span className="text-xs text-slate-400">Narrated by ElevenLabs</span>
          </div>
          <h3 className="text-base sm:text-lg font-semibold text-white leading-snug">{track.title}</h3>

          {isCurrent ? (
            <div className="flex items-center gap-3">
              <div className="flex-1">
                <Scrubber currentTime={a.currentTime} duration={a.duration} onSeek={a.seek} label="Seek audio briefing" />
              </div>
              <button
                type="button"
                onClick={() => a.setRate(PLAYBACK_RATES[(PLAYBACK_RATES.indexOf(a.rate) + 1) % PLAYBACK_RATES.length])}
                aria-label={`Playback speed ${a.rate}x`}
                className="w-12 rounded-md border border-slate-700 bg-slate-800/80 py-1 text-xs font-mono text-slate-200 hover:border-emerald-500/60 cursor-pointer"
              >
                {a.rate}x
              </button>
            </div>
          ) : (
            <p className="text-sm text-slate-400">
              About 45 seconds. Keeps playing in the bottom bar while you explore.
            </p>
          )}

          {offerCoursePlaylist && (
            <button
              type="button"
              onClick={() => a.playCourse(0)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900/80 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-emerald-500/60 hover:text-white transition cursor-pointer"
            >
              <ListMusic className="h-3.5 w-3.5 text-emerald-400" />
              Listen to the whole course (~{totalCourseMin} min, all {COURSE_PLAYLIST.length} briefings)
            </button>
          )}
        </div>
      </div>

      <LiveCaption trackId={track.id} transcript={track.transcript} className="mt-4" />

      <div className="mt-4 pt-3 border-t border-slate-800/70">
        <button
          type="button"
          onClick={() => setShowTranscript((v) => !v)}
          aria-expanded={showTranscript}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-white transition cursor-pointer"
        >
          <ChevronDown className={`h-3.5 w-3.5 transition ${showTranscript ? "" : "-rotate-90"}`} />
          {showTranscript ? "Hide transcript" : "Show transcript"}
          {showTranscript && <span className="font-normal text-slate-400">· click any sentence to jump there</span>}
        </button>
        {showTranscript && (
          <p className="mt-2.5 text-sm leading-7 text-slate-300">
            {segments.map((s, i) => (
              <React.Fragment key={i}>
                {/* A span (not a <button>) so sentences flow inline like a paragraph */}
                <span
                  role="button"
                  tabIndex={0}
                  aria-current={i === activeIdx ? "true" : undefined}
                  onClick={() => a.play(track, s.start)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      a.play(track, s.start);
                    }
                  }}
                  className={`rounded px-0.5 -mx-0.5 box-decoration-clone transition-colors cursor-pointer ${
                    i === activeIdx
                      ? "bg-emerald-500/20 text-white"
                      : "hover:bg-slate-800/80 hover:text-slate-100"
                  }`}
                >
                  {s.text}
                </span>{" "}
              </React.Fragment>
            ))}
          </p>
        )}
      </div>
    </section>
  );
}
