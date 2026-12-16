"use client";

import { useCallback, useEffect, useState } from "react";
import type { ModuleId } from "@/data/courseData";

const STORAGE_KEY = "applied-ml-python-progress-v1";

export interface Progress {
  completedModules: string[];
  masteredPitfalls: string[];
  /** Best knowledge-check score per module (number of correct answers). */
  quizScores: Record<string, number>;
  lastModule: ModuleId | null;
}

const EMPTY: Progress = {
  completedModules: [],
  masteredPitfalls: [],
  quizScores: {},
  lastModule: null,
};

function toggle(list: string[], id: string) {
  return list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
}

/** Learner progress, persisted to localStorage (backward compatible with v1 data). */
export function useProgress() {
  const [progress, setProgress] = useState<Progress>(EMPTY);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        setProgress({
          completedModules: Array.isArray(p.completedModules) ? p.completedModules : [],
          masteredPitfalls: Array.isArray(p.masteredPitfalls) ? p.masteredPitfalls : [],
          quizScores: p.quizScores && typeof p.quizScores === "object" ? p.quizScores : {},
          lastModule: typeof p.lastModule === "string" ? p.lastModule : null,
        });
      }
    } catch {
      // ignore storage errors
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // ignore
    }
  }, [progress, loaded]);

  const toggleModuleDone = useCallback(
    (id: string) => setProgress((p) => ({ ...p, completedModules: toggle(p.completedModules, id) })),
    []
  );

  const togglePitfall = useCallback(
    (id: string) => setProgress((p) => ({ ...p, masteredPitfalls: toggle(p.masteredPitfalls, id) })),
    []
  );

  const recordQuiz = useCallback((id: ModuleId, score: number, passed: boolean) => {
    setProgress((p) => ({
      ...p,
      quizScores: { ...p.quizScores, [id]: Math.max(score, p.quizScores[id] ?? 0) },
      completedModules:
        passed && !p.completedModules.includes(id) ? [...p.completedModules, id] : p.completedModules,
    }));
  }, []);

  const setLastModule = useCallback(
    (id: ModuleId) => setProgress((p) => (p.lastModule === id ? p : { ...p, lastModule: id })),
    []
  );

  return { progress, loaded, toggleModuleDone, togglePitfall, recordQuiz, setLastModule };
}
