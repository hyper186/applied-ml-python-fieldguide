"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { COURSE_INTRO_AUDIO, COURSE_MODULES, type ModuleId } from "@/data/courseData";
import { stopSpeaking } from "@/lib/speech";

export interface Track {
  id: string; // "intro" or a module id
  src: string;
  title: string;
  subtitle: string;
  transcript: string;
  moduleId: ModuleId | null;
}

export const COURSE_PLAYLIST: Track[] = [
  {
    id: "intro",
    src: COURSE_INTRO_AUDIO.audioUrl,
    title: COURSE_INTRO_AUDIO.title,
    subtitle: "Course kickoff",
    transcript: COURSE_INTRO_AUDIO.transcript,
    moduleId: null,
  },
  ...COURSE_MODULES.map((m) => ({
    id: m.id,
    src: m.audioUrl,
    title: m.audioTitle,
    subtitle: `Module ${m.number} · ${m.shortTitle}`,
    transcript: m.transcript,
    moduleId: m.id,
  })),
];

export const PLAYBACK_RATES = [0.75, 1, 1.25, 1.5, 1.75, 2];
const RATE_KEY = "applied-ml-audio-rate";

interface AudioState {
  track: Track | null;
  playing: boolean;
  currentTime: number;
  duration: number;
  rate: number;
  /** Index into COURSE_PLAYLIST when playing the whole course, otherwise null. */
  queueIndex: number | null;
  /** Play a track; `at` optionally starts at a fraction (0–1) of its length. */
  play: (track: Track, at?: number) => void;
  playCourse: (fromIndex?: number) => void;
  toggle: () => void;
  pause: () => void;
  seek: (t: number) => void;
  skip: (delta: number) => void;
  setRate: (r: number) => void;
  next: () => void;
  prev: () => void;
  close: () => void;
}

const AudioCtx = createContext<AudioState | null>(null);

export function useAudio() {
  const ctx = useContext(AudioCtx);
  if (!ctx) throw new Error("useAudio must be used inside <AudioProvider>");
  return ctx;
}

function isTypingTarget(el: EventTarget | null) {
  if (!(el instanceof HTMLElement)) return false;
  const tag = el.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || el.isContentEditable;
}

export function AudioProvider({ children }: { children: React.ReactNode }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [track, setTrack] = useState<Track | null>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [rate, setRateState] = useState(1);
  const [queueIndex, setQueueIndex] = useState<number | null>(null);
  const pendingSeek = useRef<number | null>(null);

  // Restore preferred speed
  useEffect(() => {
    const saved = Number(localStorage.getItem(RATE_KEY));
    if (PLAYBACK_RATES.includes(saved)) setRateState(saved);
  }, []);

  const load = useCallback(
    (t: Track, at?: number) => {
      const el = audioRef.current;
      if (!el) return;
      stopSpeaking();
      const sameTrack = !!track && track.src === t.src && el.src !== "";
      if (!sameTrack) {
        el.src = t.src;
        setCurrentTime(0);
        setDuration(0);
        pendingSeek.current = at ?? null;
      } else if (at !== undefined && el.duration) {
        el.currentTime = at * el.duration;
      }
      el.playbackRate = rate;
      setTrack(t);
      el.play().catch(() => setPlaying(false));
    },
    [track, rate]
  );

  const play = useCallback(
    (t: Track, at?: number) => {
      setQueueIndex(null);
      load(t, at);
    },
    [load]
  );

  const playCourse = useCallback(
    (fromIndex = 0) => {
      const i = Math.max(0, Math.min(COURSE_PLAYLIST.length - 1, fromIndex));
      setQueueIndex(i);
      load(COURSE_PLAYLIST[i]);
    },
    [load]
  );

  const toggle = useCallback(() => {
    const el = audioRef.current;
    if (!el || !track) return;
    if (el.paused) {
      stopSpeaking();
      el.play().catch(() => setPlaying(false));
    } else {
      el.pause();
    }
  }, [track]);

  const pause = useCallback(() => audioRef.current?.pause(), []);

  const seek = useCallback((t: number) => {
    const el = audioRef.current;
    if (!el) return;
    el.currentTime = Math.max(0, Math.min(el.duration || 0, t));
    setCurrentTime(el.currentTime);
  }, []);

  const skip = useCallback((delta: number) => {
    const el = audioRef.current;
    if (el) seek(el.currentTime + delta);
  }, [seek]);

  const setRate = useCallback((r: number) => {
    setRateState(r);
    if (audioRef.current) audioRef.current.playbackRate = r;
    try {
      localStorage.setItem(RATE_KEY, String(r));
    } catch {
      // ignore
    }
  }, []);

  const step = useCallback(
    (dir: 1 | -1) => {
      if (queueIndex === null) return;
      const i = queueIndex + dir;
      if (i < 0 || i >= COURSE_PLAYLIST.length) return;
      setQueueIndex(i);
      load(COURSE_PLAYLIST[i]);
    },
    [queueIndex, load]
  );
  const next = useCallback(() => step(1), [step]);
  const prev = useCallback(() => step(-1), [step]);

  const close = useCallback(() => {
    const el = audioRef.current;
    if (el) {
      el.pause();
      el.removeAttribute("src");
      el.load();
    }
    setTrack(null);
    setQueueIndex(null);
    setPlaying(false);
    setCurrentTime(0);
    setDuration(0);
  }, []);

  const onEnded = () => {
    setPlaying(false);
    if (queueIndex !== null && queueIndex < COURSE_PLAYLIST.length - 1) {
      next();
    } else {
      setQueueIndex(null);
    }
  };

  // Keyboard shortcuts: K play/pause, J back 10s, L forward 10s
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!track || e.metaKey || e.ctrlKey || e.altKey || isTypingTarget(e.target)) return;
      const key = e.key.toLowerCase();
      if (key === "k") {
        e.preventDefault();
        toggle();
      } else if (key === "j") {
        e.preventDefault();
        skip(-10);
      } else if (key === "l") {
        e.preventDefault();
        skip(10);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [track, toggle, skip]);

  // Lock-screen / headphone controls
  useEffect(() => {
    if (!track || typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
    const ms = navigator.mediaSession;
    ms.metadata = new MediaMetadata({
      title: track.title,
      artist: "Applied ML in Python — Field Guide",
      album: track.subtitle,
    });
    const handlers: [MediaSessionAction, MediaSessionActionHandler | null][] = [
      ["play", () => toggle()],
      ["pause", () => toggle()],
      ["seekbackward", () => skip(-10)],
      ["seekforward", () => skip(10)],
      ["previoustrack", queueIndex !== null ? () => prev() : null],
      ["nexttrack", queueIndex !== null ? () => next() : null],
    ];
    for (const [action, handler] of handlers) {
      try {
        ms.setActionHandler(action, handler);
      } catch {
        // unsupported action
      }
    }
  }, [track, queueIndex, toggle, skip, next, prev]);

  const value = useMemo<AudioState>(
    () => ({
      track,
      playing,
      currentTime,
      duration,
      rate,
      queueIndex,
      play,
      playCourse,
      toggle,
      pause,
      seek,
      skip,
      setRate,
      next,
      prev,
      close,
    }),
    [track, playing, currentTime, duration, rate, queueIndex, play, playCourse, toggle, pause, seek, skip, setRate, next, prev, close]
  );

  return (
    <AudioCtx.Provider value={value}>
      {children}
      <audio
        ref={audioRef}
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onLoadedMetadata={(e) => {
          const el = e.currentTarget;
          setDuration(el.duration);
          el.playbackRate = rate;
          if (pendingSeek.current !== null) {
            el.currentTime = pendingSeek.current * el.duration;
            pendingSeek.current = null;
          }
        }}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onEnded={onEnded}
      />
    </AudioCtx.Provider>
  );
}

/** Splits a transcript into sentences, each with the fraction of audio where it starts and ends. */
export function transcriptSegments(transcript: string) {
  const sentences = transcript.match(/[^.!?]+[.!?]+["')\]]*\s*|[^.!?]+$/g) ?? [transcript];
  const total = sentences.reduce((s, x) => s + x.length, 0) || 1;
  let acc = 0;
  return sentences.map((text) => {
    const start = acc / total;
    acc += text.length;
    return { text: text.trim(), start, end: acc / total };
  });
}

export function fmtTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}
