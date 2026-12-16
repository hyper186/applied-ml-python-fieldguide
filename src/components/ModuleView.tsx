"use client";

import React, { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, ChevronDown, Clock, Download, FlaskConical, Info } from "lucide-react";
import { COURSE_MODULES, type CourseModule, type ModuleId } from "@/data/courseData";
import { QUIZZES, PASS_SCORE } from "@/data/quizzes";
import type { Progress } from "@/lib/useProgress";
import { COURSE_PLAYLIST } from "./audio/AudioProvider";
import { ReadAloudButton } from "./audio/ReadAloudButton";
import { GuideButton } from "./audio/GuideButton";
import { LiveCaption } from "./audio/LiveCaption";
import { LAB_GUIDES } from "@/data/labGuides";
import { KEY_IDEAS } from "@/data/keyIdeas";
import { VisualBriefing } from "./VisualBriefing";
import { CodeBlock } from "./CodeBlock";
import { DatasetExplorer } from "./DatasetExplorer";
import { ConceptFigure, DataSnapshot } from "./visuals/Infographics";
import { KnowledgeCheck } from "./KnowledgeCheck";
import { PitfallCard } from "./PitfallCard";
import { accentBadge } from "./ui";
import { BayesianLab } from "./labs/BayesianLab";
import { GmmLab } from "./labs/GmmLab";
import { GpLab } from "./labs/GpLab";
import { XgboostLab } from "./labs/XgboostLab";
import { BaselineLab } from "./labs/BaselineLab";
import { TriageLab } from "./labs/TriageLab";

interface ModuleViewProps {
  module: CourseModule;
  progress: Progress;
  onToggleDone: (id: string) => void;
  onTogglePitfall: (id: string) => void;
  onQuizFinish: (id: ModuleId, score: number, passed: boolean) => void;
  onNavigateModule: (id: ModuleId) => void;
  onOverview: () => void;
  onPitfalls: () => void;
}

interface Step {
  id: string;
  label: string;
}

/**
 * Tells learners honestly what each experiment is: real model math run on small simulated data,
 * or an illustration whose numbers are preset to show a pitfall's typical effect.
 */
const LAB_NOTES: Partial<Record<string, { kind: "live" | "illustration"; title: string; body: string }>> = {
  bayesian: {
    kind: "live",
    title: "Real math, simulated data",
    body: "Results are calculated exactly in your browser. The Python script uses the full dataset.",
  },
  gmm: {
    kind: "live",
    title: "Real model, simulated data",
    body: "The mixture is fitted live in your browser. The Python script uses the full dataset.",
  },
  gp: {
    kind: "live",
    title: "Real model, simulated data",
    body: "The bands are calculated exactly in your browser. The Python script uses the full dataset.",
  },
  xgboost: {
    kind: "illustration",
    title: "Illustration, not a trained model",
    body: "The scores mimic how a real model behaves. Run the Python script for real numbers.",
  },
  baseline: {
    kind: "illustration",
    title: "Illustration, not a trained model",
    body: "The effects are preset to show each pitfall. Run the Python script for real numbers.",
  },
};

function LabNote({ moduleId }: { moduleId: string }) {
  const note = LAB_NOTES[moduleId];
  if (!note) return null;
  const live = note.kind === "live";
  const Icon = live ? FlaskConical : Info;
  return (
    <div
      className={`mb-4 flex items-start gap-3 rounded-xl border px-4 py-3 text-sm ${
        live ? "border-sky-500/30 bg-sky-500/5" : "border-amber-500/30 bg-amber-500/5"
      }`}
    >
      <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${live ? "text-sky-300" : "text-amber-300"}`} aria-hidden="true" />
      <p className="text-slate-300">
        <span className={`font-semibold ${live ? "text-sky-200" : "text-amber-200"}`}>{note.title}.</span> {note.body}
      </p>
    </div>
  );
}

function StepHeader({ n, title, blurb, action }: { n: number; title: string; blurb?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-emerald-500/40 bg-emerald-500/10 font-mono text-sm font-bold text-emerald-300">
          {n}
        </span>
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">{title}</h2>
          {blurb && <p className="text-sm text-slate-400 mt-0.5 max-w-2xl">{blurb}</p>}
        </div>
      </div>
      {action}
    </div>
  );
}

export function ModuleView({
  module: m,
  progress,
  onToggleDone,
  onTogglePitfall,
  onQuizFinish,
  onNavigateModule,
  onOverview,
  onPitfalls,
}: ModuleViewProps) {
  const [activeCodeTab, setActiveCodeTab] = useState(0);
  const idx = COURSE_MODULES.findIndex((x) => x.id === m.id);
  const prev = COURSE_MODULES[idx - 1];
  const next = COURSE_MODULES[idx + 1];
  const track = COURSE_PLAYLIST.find((t) => t.id === m.id)!;
  const isDone = progress.completedModules.includes(m.id);
  const reviewed = m.pitfalls.filter((p) => progress.masteredPitfalls.includes(p.id)).length;
  const quizBest = progress.quizScores[m.id];

  useEffect(() => setActiveCodeTab(0), [m.id]);

  const steps: Step[] = useMemo(
    () => [
      { id: "listen", label: "Watch" },
      { id: "understand", label: "Understand" },
      { id: "lab", label: "Experiment" },
      ...(m.datasetKey ? [{ id: "data", label: "Data" }] : []),
      { id: "code", label: "Code" },
      { id: "pitfalls", label: "Pitfalls" },
      { id: "quiz", label: "Check" },
    ],
    [m.datasetKey]
  );
  const stepNo = (id: string) => steps.findIndex((s) => s.id === id) + 1;

  // Scroll-spy: the active step is the last section whose top has passed below the sticky step bar
  const [activeStep, setActiveStep] = useState("listen");
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      let current = steps[0]?.id ?? "listen";
      for (const s of steps) {
        const el = document.getElementById(`step-${s.id}`);
        if (el && el.getBoundingClientRect().top <= 180) current = s.id;
      }
      // At the very bottom of the page, the last step is active even if it is short
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
        current = steps[steps.length - 1].id;
      }
      setActiveStep(current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [steps]);

  // On narrow screens, keep the highlighted step visible in the horizontally scrolling bar
  useEffect(() => {
    const pill = document.querySelector<HTMLElement>('nav[aria-label="Module steps"] [aria-current="step"]');
    const bar = pill?.closest("ol");
    if (pill && bar && bar.scrollWidth > bar.clientWidth) {
      bar.scrollTo({ left: pill.offsetLeft - bar.clientWidth / 2 + pill.clientWidth / 2, behavior: "smooth" });
    }
  }, [activeStep]);

  const stepDone: Record<string, boolean> = {
    pitfalls: reviewed === m.pitfalls.length,
    quiz: (quizBest ?? 0) >= PASS_SCORE,
  };

  const jump = (id: string) => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById(`step-${id}`)?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  };

  const renderLab = () => {
    switch (m.id) {
      case "bayesian":
        return <BayesianLab />;
      case "gmm":
        return <GmmLab />;
      case "gp":
        return <GpLab />;
      case "xgboost":
        return <XgboostLab />;
      case "baseline":
        return <BaselineLab />;
      case "triage":
        return <TriageLab onSelectModule={onNavigateModule} />;
    }
  };

  const understandText = [m.intuition.hook, ...m.intuition.plainEnglish].join(" ");

  return (
    <article className="space-y-12" aria-labelledby="module-title">
      {/* Header */}
      <header className="space-y-4">
        <nav aria-label="Breadcrumb" className="text-sm text-slate-400">
          <button type="button" onClick={onOverview} className="hover:text-white cursor-pointer">
            Course
          </button>
          <span className="mx-2 text-slate-600">/</span>
          <span className="text-slate-300">Module {m.number}</span>
        </nav>
        <div className="flex flex-wrap items-center gap-2.5">
          <span className={`inline-flex items-center rounded-full border px-3 py-0.5 text-xs font-mono font-semibold ${accentBadge(m.accent)}`}>
            Module {m.number} of {COURSE_MODULES.length}
          </span>
          <span className="inline-flex items-center gap-1 text-sm text-slate-400">
            <Clock className="h-3.5 w-3.5" /> {m.readMinutes} min hands-on
          </span>
          {isDone && (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" /> Completed
            </span>
          )}
        </div>
        <div>
          <h1 id="module-title" className="text-3xl sm:text-4xl font-bold text-white tracking-tight leading-tight">
            {m.title}
          </h1>
          <p className="text-base sm:text-lg text-slate-300 mt-2">{m.subtitle}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {m.pythonPackages.map((pkg) => (
            <span key={pkg} className="rounded-lg border border-slate-800 bg-slate-900/90 px-2.5 py-1 text-xs font-mono text-emerald-300">
              {pkg}
            </span>
          ))}
        </div>
      </header>

      {/* Sticky step navigator */}
      <nav
        aria-label="Module steps"
        className="sticky top-[57px] lg:top-0 z-20 -mx-4 sm:-mx-8 px-4 sm:px-8 py-2.5 bg-[#080C14]/90 backdrop-blur-md border-b border-slate-800/80"
      >
        <ol className="flex gap-1.5 overflow-x-auto no-scrollbar">
          {steps.map((s, i) => {
            const active = activeStep === s.id;
            return (
              <li key={s.id} className="shrink-0">
                <button
                  type="button"
                  onClick={() => jump(s.id)}
                  aria-current={active ? "step" : undefined}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium transition cursor-pointer ${
                    active ? "bg-emerald-500 text-slate-950" : "text-slate-300 hover:bg-slate-800 hover:text-white"
                  }`}
                >
                  {stepDone[s.id] ? (
                    <CheckCircle2 className={`h-3.5 w-3.5 ${active ? "" : "text-emerald-400"}`} />
                  ) : (
                    <span className={`font-mono text-xs ${active ? "" : "text-slate-400"}`}>{i + 1}</span>
                  )}
                  {s.label}
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      {/* 1. Listen */}
      <section id="step-listen" className="scroll-mt-32">
        <StepHeader n={stepNo("listen")} title="Watch the briefing" blurb="The big idea in under a minute. The audio keeps playing while you scroll." />
        <VisualBriefing track={track} />
      </section>

      {/* 2. Understand */}
      <section id="step-understand" className="scroll-mt-32">
        <StepHeader
          n={stepNo("understand")}
          title="The mental model"
          blurb="Plain English first, jargon later."
          action={<ReadAloudButton id={`understand-${m.id}`} text={understandText} />}
        />
        <div className="rounded-2xl border border-slate-800 bg-slate-900/45 p-5 sm:p-6 space-y-5">
          <p className="text-lg sm:text-xl font-medium text-white leading-snug">{m.intuition.hook}</p>
          <ConceptFigure moduleId={m.id} />
          <ol className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {KEY_IDEAS[m.id].map((idea, i) => (
              <li key={idea.title} className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">
                <div className="flex items-center gap-2">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-xs font-bold text-emerald-300" aria-hidden="true">
                    {i + 1}
                  </span>
                  <h3 className="font-semibold text-slate-100">{idea.title}</h3>
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-400">{idea.text}</p>
              </li>
            ))}
          </ol>
          <details className="group rounded-xl border border-slate-800 bg-slate-950/30 px-4 py-3">
            <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-semibold text-slate-300 hover:text-white [&::-webkit-details-marker]:hidden">
              <ChevronDown className="h-4 w-4 -rotate-90 transition group-open:rotate-0" aria-hidden="true" />
              Read the full explanation
            </summary>
            <div className="mt-3 space-y-3 text-base text-slate-300 leading-relaxed max-w-3xl">
              {m.intuition.plainEnglish.map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>
          </details>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-4">
              <h3 className="text-sm font-semibold text-emerald-300 mb-2">Reach for it when</h3>
              <ul className="space-y-1.5 text-sm text-slate-200">
                {m.intuition.reachForItWhen.map((r, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="text-emerald-400" aria-hidden>+</span>
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl border border-rose-500/25 bg-rose-500/5 p-4">
              <h3 className="text-sm font-semibold text-rose-300 mb-2">Skip it when</h3>
              <ul className="space-y-1.5 text-sm text-slate-200">
                {m.intuition.avoidItWhen.map((r, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="text-rose-400" aria-hidden>&minus;</span>
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="rounded-xl border border-cyan-500/30 bg-cyan-950/20 p-4">
            <div className="text-xs font-semibold uppercase tracking-wider text-cyan-300 mb-1">
              Real-world case · {m.useCase.scenario}
            </div>
            <p className="text-base font-medium text-white mb-1.5">{m.useCase.businessQuestion}</p>
            <p className="text-sm text-slate-300">
              <span className="text-amber-300 font-semibold">Messy data reality: </span>
              {m.useCase.dataReality}
            </p>
          </div>
        </div>
      </section>

      {/* 3. Experiment */}
      <section id="step-lab" className="scroll-mt-32">
        <StepHeader
          n={stepNo("lab")}
          title="Break it on purpose"
          blurb="Flip a switch, watch what breaks."
          action={<GuideButton module={m} />}
        />
        <LiveCaption trackId={`guide-${m.id}`} transcript={LAB_GUIDES[m.id].transcript} className="mb-4" />
        <LabNote moduleId={m.id} />
        {renderLab()}
      </section>

      {/* 4. Data */}
      {m.datasetKey && (
        <section id="step-data" className="scroll-mt-32">
          <StepHeader n={stepNo("data")} title="Meet the messy dataset" blurb="Download it and run the script locally: every landmine below is baked in on purpose." />
          <div className="space-y-4">
            <DataSnapshot datasetKey={m.datasetKey} />
            <DatasetExplorer datasetKey={m.datasetKey} scriptUrl={m.scriptUrl} scriptName={m.scriptName} />
          </div>
        </section>
      )}

      {/* 5. Code */}
      <section id="step-code" className="scroll-mt-32">
        <StepHeader
          n={stepNo("code")}
          title="Build it in Python"
          blurb="The production workflow, step by step."
          action={
            <a
              href={m.scriptUrl}
              download={m.scriptName}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-sm font-medium text-slate-200 hover:border-emerald-400 transition"
            >
              <Download className="h-4 w-4 text-emerald-400" />
              {m.scriptName}
            </a>
          }
        />
        <div className="rounded-2xl border border-slate-800 bg-slate-900/55 p-4 sm:p-5 space-y-4">
          <div role="tablist" aria-label="Code steps" className="flex flex-wrap gap-2">
            {m.codeTabs.map((tab, i) => (
              <button
                key={tab.label}
                type="button"
                role="tab"
                aria-selected={activeCodeTab === i}
                onClick={() => setActiveCodeTab(i)}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium border transition cursor-pointer ${
                  activeCodeTab === i
                    ? "bg-emerald-500/20 border-emerald-400 text-emerald-100"
                    : "bg-slate-950/70 border-slate-800 text-slate-300 hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          {m.codeTabs[activeCodeTab] && (
            <div role="tabpanel" className="space-y-3">
              <p className="text-sm text-slate-200 bg-slate-950/70 border border-slate-800 rounded-xl px-4 py-3">
                <span className="font-semibold text-emerald-300">Key idea: </span>
                {m.codeTabs[activeCodeTab].takeaway}
              </p>
              <CodeBlock code={m.codeTabs[activeCodeTab].code} filename={m.codeTabs[activeCodeTab].filename} />
            </div>
          )}
        </div>
      </section>

      {/* 6. Pitfalls */}
      <section id="step-pitfalls" className="scroll-mt-32">
        <StepHeader
          n={stepNo("pitfalls")}
          title="Avoid the traps"
          blurb="How this model fails on real data, with the broken code next to the fix."
          action={
            <span className="text-sm text-slate-400">
              {reviewed}/{m.pitfalls.length} reviewed
            </span>
          }
        />
        <div className="space-y-4">
          {m.pitfalls.map((p) => (
            <PitfallCard key={p.id} pitfall={p} mastered={progress.masteredPitfalls.includes(p.id)} onToggleMastered={onTogglePitfall} />
          ))}
        </div>
      </section>

      {/* 7. Check */}
      <section id="step-quiz" className="scroll-mt-32">
        <StepHeader n={stepNo("quiz")} title="Check yourself" blurb={`${QUIZZES[m.id].length} quick questions. Get ${PASS_SCORE} right to complete the module.`} />
        <KnowledgeCheck
          key={m.id}
          moduleId={m.id}
          bestScore={quizBest}
          onFinish={(score, passed) => onQuizFinish(m.id, score, passed)}
          onNext={next ? () => onNavigateModule(next.id) : onPitfalls}
          nextLabel={next ? `Next: ${next.shortTitle}` : "Open the Pitfall Encyclopedia"}
        />
      </section>

      {/* Footer navigation */}
      <footer className="flex flex-wrap items-center justify-between gap-3 pt-6 border-t border-slate-800">
        <button
          type="button"
          onClick={prev ? () => onNavigateModule(prev.id) : onOverview}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900 px-4 py-2.5 text-sm font-medium text-slate-300 hover:border-slate-600 hover:text-white transition cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          {prev ? prev.shortTitle : "Overview"}
        </button>
        <button
          type="button"
          onClick={() => onToggleDone(m.id)}
          className="text-sm text-slate-400 hover:text-slate-200 underline-offset-4 hover:underline cursor-pointer"
        >
          {isDone ? "Mark as not complete" : "Mark complete without the quiz"}
        </button>
        <button
          type="button"
          onClick={next ? () => onNavigateModule(next.id) : onPitfalls}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 transition cursor-pointer"
        >
          {next ? `Next: ${next.shortTitle}` : "Pitfall Encyclopedia"}
          <ArrowRight className="h-4 w-4" />
        </button>
      </footer>
    </article>
  );
}
