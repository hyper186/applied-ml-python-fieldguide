"use client";

import React, { useMemo, useState } from "react";
import { ChevronDown, ListMusic, Pause, Play } from "lucide-react";
import { COURSE_PLAYLIST, PLAYBACK_RATES, fmtTime, transcriptSegments, useAudio, type Track } from "./audio/AudioProvider";
import { BRIEFING_SCENES } from "./visuals/briefingScenes";

/**
 * The video-style briefing: animated scenes that change with the narration, a chapter bar, live
 * captions and the full transcript. Audio runs through the app-wide player, so it keeps going in the
 * docked mini player when the learner scrolls or navigates away.
 */
export function VisualBriefing({ track, offerCoursePlaylist }: { track: Track; offerCoursePlaylist?: boolean }) {
  const a = useAudio();
  const [showTranscript, setShowTranscript] = useState(false);
  const scenes = BRIEFING_SCENES[track.id] ?? [];
  const segments = useMemo(() => transcriptSegments(track.transcript), [track.transcript]);

  const isCurrent = a.track?.id === track.id;
  const playing = isCurrent && a.playing;
  const frac = isCurrent && a.duration > 0 ? a.currentTime / a.duration : 0;
  const sentenceIdx = isCurrent ? Math.max(0, segments.findIndex((s) => frac >= s.start && frac < s.end)) : 0;
  const activeSentence = isCurrent && frac >= 0.999 ? segments.length - 1 : sentenceIdx;
  const sceneIdx = Math.max(0, scenes.reduce((best, sc, i) => (sc.at <= activeSentence ? i : best), 0));
  const scene = scenes[sceneIdx];

  // Each chapter spans from its first sentence to the next chapter's first sentence
  const chapters = scenes.map((sc, i) => {
    const start = segments[sc.at]?.start ?? 0;
    const end = i + 1 < scenes.length ? (segments[scenes[i + 1].at]?.start ?? 1) : 1;
    return { ...sc, start, end };
  });

  const onMain = () => (isCurrent ? a.toggle() : a.play(track));
  const jump = (at: number) => a.play(track, at);

  return (
    <section aria-label="Video briefing" className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-950 shadow-lg shadow-black/30">
      {/* Stage */}
      <div
        onClick={onMain}
        className="relative aspect-[4/3] w-full cursor-pointer select-none overflow-hidden bg-gradient-to-br from-slate-900 via-[#0b1220] to-emerald-950/40 sm:aspect-video lg:aspect-[2/1]"
      >
        <div className="bg-studio-grid absolute inset-0 opacity-60" aria-hidden="true" />
        <div className="absolute left-3 top-3 z-10 flex items-center gap-2">
          <span className="rounded-full border border-slate-700 bg-slate-950/80 px-2.5 py-1 text-xs font-semibold text-slate-200">
            {sceneIdx + 1} / {scenes.length} · {scene?.chapter}
          </span>
          {playing && (
            <span className="inline-flex h-3 items-end gap-0.5" aria-hidden="true">
              {[0, 180, 340].map((dl) => (
                <span key={dl} className="eq-bar h-full w-0.5 rounded-full bg-emerald-400" style={{ animationDelay: `${dl}ms` }} />
              ))}
            </span>
          )}
        </div>
        <div key={`${track.id}-${sceneIdx}`} className="absolute inset-x-0 bottom-2 top-11">
          {scene?.render()}
        </div>
        {!playing && (
          <div className={`absolute inset-0 z-10 flex items-center justify-center ${isCurrent ? "bg-slate-950/20" : "bg-slate-950/40"}`}>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onMain();
              }}
              aria-label={isCurrent ? "Resume the video briefing" : "Play the video briefing"}
              className={`flex items-center justify-center rounded-full bg-emerald-500 text-slate-950 shadow-xl shadow-emerald-500/30 transition hover:scale-105 hover:bg-emerald-400 cursor-pointer ${isCurrent ? "h-12 w-12 opacity-90" : "h-16 w-16"}`}
            >
              <Play className="ml-1 h-7 w-7 fill-current" />
            </button>
          </div>
        )}
      </div>

      {/* Caption: the sentence being spoken */}
      <p className="min-h-[3.5rem] border-t border-slate-800 px-4 py-2.5 text-sm leading-relaxed text-slate-200 sm:text-base" aria-live="off">
        {isCurrent ? segments[activeSentence]?.text : <span className="text-slate-400">{track.title}</span>}
      </p>

      {/* Controls */}
      <div className="flex items-center gap-3 border-t border-slate-800 px-3 py-2.5">
        <button
          type="button"
          onClick={onMain}
          aria-label={playing ? "Pause" : "Play"}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-800 text-white transition hover:bg-slate-700 cursor-pointer"
        >
          {playing ? <Pause className="h-4 w-4 fill-current" /> : <Play className="ml-0.5 h-4 w-4 fill-current" />}
        </button>
        <ol className="flex h-2.5 flex-1 gap-1" aria-label="Chapters">
          {chapters.map((c, i) => {
            const fill = !isCurrent ? 0 : frac >= c.end ? 1 : frac <= c.start ? 0 : (frac - c.start) / (c.end - c.start);
            return (
              <li key={c.chapter} className="h-full" style={{ flexGrow: Math.max(0.05, c.end - c.start), flexBasis: 0 }}>
                <button
                  type="button"
                  onClick={() => jump(c.start)}
                  aria-label={`Chapter ${i + 1}: ${c.chapter}`}
                  aria-current={i === sceneIdx && isCurrent ? "step" : undefined}
                  title={c.chapter}
                  className="relative block h-full w-full overflow-hidden rounded-full bg-slate-800 hover:bg-slate-700 cursor-pointer"
                >
                  <span className="absolute inset-y-0 left-0 bg-gradient-to-r from-emerald-500 to-cyan-400" style={{ width: `${fill * 100}%` }} />
                </button>
              </li>
            );
          })}
        </ol>
        <span className="hidden w-20 shrink-0 text-right font-mono text-xs tabular-nums text-slate-400 sm:inline">
          {fmtTime(isCurrent ? a.currentTime : 0)} / {fmtTime(isCurrent ? a.duration : 0)}
        </span>
        <button
          type="button"
          onClick={() => a.setRate(PLAYBACK_RATES[(PLAYBACK_RATES.indexOf(a.rate) + 1) % PLAYBACK_RATES.length])}
          aria-label={`Playback speed ${a.rate}x`}
          className="w-12 shrink-0 rounded-md border border-slate-700 bg-slate-800/80 py-1 text-xs font-mono text-slate-200 hover:border-emerald-500/60 cursor-pointer"
        >
          {a.rate}x
        </button>
      </div>

      {/* Title, transcript, playlist */}
      <div className="space-y-2 border-t border-slate-800 px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setShowTranscript((v) => !v)}
            aria-expanded={showTranscript}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 transition hover:text-white cursor-pointer"
          >
            <ChevronDown className={`h-3.5 w-3.5 transition ${showTranscript ? "" : "-rotate-90"}`} />
            {showTranscript ? "Hide transcript" : "Show transcript"}
          </button>
          {offerCoursePlaylist && (
            <button
              type="button"
              onClick={() => a.playCourse(0)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900/80 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-emerald-500/60 hover:text-white cursor-pointer"
            >
              <ListMusic className="h-3.5 w-3.5 text-emerald-400" />
              Listen to all {COURSE_PLAYLIST.length} briefings in a row
            </button>
          )}
        </div>
        {showTranscript && (
          <p className="text-sm leading-7 text-slate-300">
            {segments.map((s, i) => (
              <React.Fragment key={i}>
                <span
                  role="button"
                  tabIndex={0}
                  aria-current={isCurrent && i === activeSentence ? "true" : undefined}
                  onClick={() => jump(s.start)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      jump(s.start);
                    }
                  }}
                  className={`-mx-0.5 box-decoration-clone rounded px-0.5 transition-colors cursor-pointer ${
                    isCurrent && i === activeSentence ? "bg-emerald-500/20 text-white" : "hover:bg-slate-800/80 hover:text-slate-100"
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
