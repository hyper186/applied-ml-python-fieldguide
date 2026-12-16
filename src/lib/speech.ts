"use client";

import { useSyncExternalStore } from "react";

/**
 * Tiny read-aloud manager on top of the browser's built-in speech synthesis.
 * Only one passage speaks at a time; components subscribe to know which one.
 */
let activeId: string | null = null;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

export function speechSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

export function stopSpeaking() {
  if (!speechSupported()) return;
  window.speechSynthesis.cancel();
  if (activeId !== null) {
    activeId = null;
    emit();
  }
}

export function speak(id: string, text: string, rate = 1) {
  if (!speechSupported()) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = rate;
  utterance.lang = "en-US";
  const finish = () => {
    if (activeId === id) {
      activeId = null;
      emit();
    }
  };
  utterance.onend = finish;
  utterance.onerror = finish;
  activeId = id;
  emit();
  window.speechSynthesis.speak(utterance);
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function useSpeakingId(): string | null {
  return useSyncExternalStore(
    subscribe,
    () => activeId,
    () => null
  );
}
