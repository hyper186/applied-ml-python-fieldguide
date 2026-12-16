"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, RotateCcw, Trophy, XCircle } from "lucide-react";
import type { ModuleId } from "@/data/courseData";
import { PASS_SCORE, QUIZZES } from "@/data/quizzes";

interface KnowledgeCheckProps {
  moduleId: ModuleId;
  bestScore: number | undefined;
  onFinish: (score: number, passed: boolean) => void;
  onNext?: () => void;
  nextLabel?: string;
}

/** Three quick questions with instant feedback. Passing marks the module complete. */
export function KnowledgeCheck({ moduleId, bestScore, onFinish, onNext, nextLabel }: KnowledgeCheckProps) {
  const questions = QUIZZES[moduleId];
  const [picked, setPicked] = useState<(number | null)[]>(() => questions.map(() => null));
  const [reported, setReported] = useState(false);

  const answered = picked.filter((p) => p !== null).length;
  const score = picked.reduce<number>((s, p, i) => s + (p === questions[i].answer ? 1 : 0), 0);
  const done = answered === questions.length;
  const passed = score >= PASS_SCORE;

  const choose = (qi: number, oi: number) =>
    setPicked((prev) => {
      if (prev[qi] !== null) return prev;
      const next = [...prev];
      next[qi] = oi;
      return next;
    });

  // Report the result once, when the last question is answered
  useEffect(() => {
    if (done && !reported) {
      onFinish(score, passed);
      setReported(true);
    }
  }, [done, reported, score, passed, onFinish]);

  const reset = () => {
    setPicked(questions.map(() => null));
    setReported(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="text-slate-300">
          {answered}/{questions.length} answered · pass with {PASS_SCORE} correct to complete the module
        </span>
        {bestScore !== undefined && (
          <span className="rounded-full border border-slate-700 bg-slate-900 px-2.5 py-0.5 text-xs text-slate-300">
            Best: {bestScore}/{questions.length}
          </span>
        )}
      </div>

      <ol className="space-y-4">
        {questions.map((q, qi) => {
          const choice = picked[qi];
          const isAnswered = choice !== null;
          return (
            <li key={qi} className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 sm:p-5">
              <fieldset>
                <legend className="text-base font-semibold text-white leading-snug">
                  <span className="mr-2 font-mono text-emerald-400">Q{qi + 1}.</span>
                  {q.prompt}
                </legend>
                <div className="mt-3 grid gap-2">
                  {q.options.map((opt, oi) => {
                    const isCorrect = oi === q.answer;
                    const isChosen = choice === oi;
                    let tone = "border-slate-700 bg-slate-950/50 text-slate-200 hover:border-slate-500 hover:bg-slate-900";
                    if (isAnswered) {
                      if (isCorrect) tone = "border-emerald-500/60 bg-emerald-500/10 text-emerald-100";
                      else if (isChosen) tone = "border-rose-500/60 bg-rose-500/10 text-rose-100";
                      else tone = "border-slate-800 bg-slate-950/30 text-slate-400";
                    }
                    return (
                      <button
                        key={oi}
                        type="button"
                        onClick={() => choose(qi, oi)}
                        disabled={isAnswered}
                        aria-pressed={isChosen}
                        className={`flex items-start gap-3 rounded-xl border px-3.5 py-2.5 text-left text-sm transition enabled:cursor-pointer ${tone}`}
                      >
                        <span className="mt-0.5 shrink-0">
                          {isAnswered && isCorrect ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                          ) : isAnswered && isChosen ? (
                            <XCircle className="h-4 w-4 text-rose-400" />
                          ) : (
                            <span className="flex h-4 w-4 items-center justify-center rounded-full border border-slate-600 text-[0.65rem] font-mono text-slate-400">
                              {String.fromCharCode(65 + oi)}
                            </span>
                          )}
                        </span>
                        <span>{opt}</span>
                      </button>
                    );
                  })}
                </div>
                {isAnswered && (
                  <p
                    role="status"
                    className={`mt-3 rounded-xl px-3.5 py-2.5 text-sm leading-relaxed ${
                      choice === q.answer ? "bg-emerald-500/10 text-emerald-100" : "bg-amber-500/10 text-amber-100"
                    }`}
                  >
                    <strong className="font-semibold">{choice === q.answer ? "Correct. " : "Not quite. "}</strong>
                    {q.explanation}
                  </p>
                )}
              </fieldset>
            </li>
          );
        })}
      </ol>

      {done && (
        <div
          role="status"
          className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border p-4 sm:p-5 ${
            passed ? "border-emerald-500/50 bg-emerald-500/10" : "border-amber-500/40 bg-amber-500/10"
          }`}
        >
          <div className="flex items-center gap-3">
            <Trophy className={`h-7 w-7 shrink-0 ${passed ? "text-emerald-300" : "text-amber-300"}`} />
            <div>
              <div className="text-base font-semibold text-white">
                {score}/{questions.length} correct — {passed ? "module complete!" : "almost there"}
              </div>
              <div className="text-sm text-slate-300">
                {passed
                  ? "Nice work. Your progress is saved in this browser."
                  : "Review the explanations above, then try again."}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={reset}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-600 bg-slate-900 px-3.5 py-2 text-sm font-medium text-slate-200 hover:border-slate-400 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" /> Retake
            </button>
            {passed && onNext && (
              <button
                type="button"
                onClick={onNext}
                className="rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-400 cursor-pointer"
              >
                {nextLabel ?? "Next module"}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
