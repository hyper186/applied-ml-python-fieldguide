"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Code2,
  Cpu,
  Download,
  FlaskConical,
  Headphones,
  Home,
  Menu,
  ShieldAlert,
  Sparkles,
  X,
} from "lucide-react";
import { COURSE_INTRO_AUDIO, COURSE_MODULES, type CourseModule, type ModuleId } from "@/data/courseData";
import { AudioPlayer } from "./AudioPlayer";
import { CodeBlock } from "./CodeBlock";
import { DatasetExplorer } from "./DatasetExplorer";
import { PitfallCard } from "./PitfallCard";
import { BayesianLab } from "./labs/BayesianLab";
import { GmmLab } from "./labs/GmmLab";
import { GpLab } from "./labs/GpLab";
import { XgboostLab } from "./labs/XgboostLab";
import { BaselineLab } from "./labs/BaselineLab";
import { TriageLab } from "./labs/TriageLab";

type ActiveView = "overview" | "pitfalls" | ModuleId;

const STORAGE_KEY = "applied-ml-python-progress-v1";

function accentBadge(accent: CourseModule["accent"]) {
  switch (accent) {
    case "sky":
      return "text-sky-300 bg-sky-500/15 border-sky-500/35";
    case "violet":
      return "text-violet-300 bg-violet-500/15 border-violet-500/35";
    case "emerald":
      return "text-emerald-300 bg-emerald-500/15 border-emerald-500/35";
    case "amber":
      return "text-amber-300 bg-amber-500/15 border-amber-500/35";
    case "rose":
      return "text-rose-300 bg-rose-500/15 border-rose-500/35";
    case "cyan":
      return "text-cyan-300 bg-cyan-500/15 border-cyan-500/35";
  }
}

export function CourseApp() {
  const [view, setView] = useState<ActiveView>("overview");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [completedModules, setCompletedModules] = useState<string[]>([]);
  const [masteredPitfalls, setMasteredPitfalls] = useState<string[]>([]);
  const [activeCodeTab, setActiveCodeTab] = useState<number>(0);
  const [pitfallFilter, setPitfallFilter] = useState<"All" | "Silent Killer" | "Production Trap" | "Classic Gotcha">("All");

  // Load persisted progress
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.completedModules)) setCompletedModules(parsed.completedModules);
        if (Array.isArray(parsed.masteredPitfalls)) setMasteredPitfalls(parsed.masteredPitfalls);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ completedModules, masteredPitfalls })
      );
    } catch {
      // ignore
    }
  }, [completedModules, masteredPitfalls]);

  const navigate = (next: ActiveView) => {
    setView(next);
    setActiveCodeTab(0);
    setMobileNavOpen(false);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const toggleModuleDone = (id: string) => {
    setCompletedModules((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const togglePitfallMastered = (id: string) => {
    setMasteredPitfalls((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const allPitfalls = useMemo(
    () =>
      COURSE_MODULES.flatMap((m) =>
        m.pitfalls.map((p) => ({ ...p, moduleTitle: m.shortTitle, moduleId: m.id, moduleNumber: m.number }))
      ),
    []
  );

  const totalItems = COURSE_MODULES.length + allPitfalls.length;
  const doneItems = completedModules.length + masteredPitfalls.length;
  const progressPct = Math.round((doneItems / Math.max(1, totalItems)) * 100);

  const currentModule = COURSE_MODULES.find((m) => m.id === view) ?? null;
  const currentIdx = currentModule ? COURSE_MODULES.findIndex((m) => m.id === currentModule.id) : -1;

  const renderLab = (id: ModuleId) => {
    switch (id) {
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
        return <TriageLab onSelectModule={(mid) => navigate(mid)} />;
    }
  };

  const sidebarContent = (
    <div className="flex flex-col h-full">
      {/* Brand */}
      <div className="p-5 border-b border-slate-800/80">
        <button
          type="button"
          onClick={() => navigate("overview")}
          className="text-left group cursor-pointer"
        >
          <div className="flex items-center gap-2 text-emerald-400 text-xs font-mono font-semibold uppercase tracking-wider">
            <Cpu className="h-4 w-4" />
            Python ML Field Guide
          </div>
          <div className="text-base font-bold text-slate-100 mt-1 group-hover:text-emerald-300 transition">
            Applied ML &amp; Messy Data
          </div>
        </button>

        {/* Progress bar */}
        <div className="mt-4 space-y-1.5">
          <div className="flex justify-between text-[11px] text-slate-400">
            <span>Course Mastery</span>
            <span className="font-mono text-emerald-400">{progressPct}%</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-cyan-400 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="text-[10px] text-slate-500">
            {completedModules.length}/{COURSE_MODULES.length} modules &middot; {masteredPitfalls.length}/{allPitfalls.length} pitfalls
          </div>
        </div>
      </div>

      {/* Nav links */}
      <nav className="flex-1 overflow-y-auto p-3 space-y-1">
        <button
          type="button"
          onClick={() => navigate("overview")}
          className={`w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition cursor-pointer ${
            view === "overview"
              ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
              : "text-slate-300 hover:bg-slate-800/70"
          }`}
        >
          <Home className="h-4 w-4 shrink-0" />
          Course Overview
        </button>

        <button
          type="button"
          onClick={() => navigate("pitfalls")}
          className={`w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm font-medium transition cursor-pointer ${
            view === "pitfalls"
              ? "bg-amber-500/15 text-amber-300 border border-amber-500/30"
              : "text-slate-300 hover:bg-slate-800/70"
          }`}
        >
          <span className="flex items-center gap-2.5">
            <ShieldAlert className="h-4 w-4 shrink-0 text-amber-400" />
            Pitfall Encyclopedia
          </span>
          <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-mono text-amber-300">
            {allPitfalls.length}
          </span>
        </button>

        <div className="pt-4 pb-1.5 px-3 text-[10px] font-semibold uppercase tracking-widest text-slate-500">
          Hands-On Modules
        </div>

        {COURSE_MODULES.map((m) => {
          const isActive = view === m.id;
          const isDone = completedModules.includes(m.id);
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => navigate(m.id)}
              className={`w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-sm transition cursor-pointer ${
                isActive
                  ? "bg-slate-800/95 text-white border border-slate-700"
                  : "text-slate-400 hover:bg-slate-900 hover:text-slate-200"
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className={`font-mono text-xs ${isActive ? "text-emerald-400 font-bold" : "text-slate-500"}`}>
                  {m.number}
                </span>
                <span className="truncate font-medium">{m.shortTitle}</span>
              </div>
              {isDone && <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />}
            </button>
          );
        })}
      </nav>

      {/* Footer Note */}
      <div className="p-4 border-t border-slate-800/80 text-[11px] text-slate-500 space-y-1">
        <div className="flex items-center gap-1.5 text-slate-400">
          <Headphones className="h-3.5 w-3.5 text-emerald-400" />
          7 ElevenLabs Audio Briefings
        </div>
        <div>100% Python (NumPy, Pandas, scikit-learn, XGBoost)</div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#080C14] bg-studio-grid text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-72 shrink-0 border-r border-slate-800/90 bg-[#0A0F1A]/95 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-72 bg-[#0A0F1A] border-r border-slate-800 h-full shadow-2xl">
            <div className="flex justify-end p-2 border-b border-slate-800">
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="p-2 text-slate-400 hover:text-white cursor-pointer"
                aria-label="Close navigation"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {sidebarContent}
          </div>
          <div className="flex-1 bg-black/60 backdrop-blur-xs" onClick={() => setMobileNavOpen(false)} />
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile Top Bar */}
        <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-3 border-b border-slate-800 bg-[#0A0F1A]/95 backdrop-blur-md">
          <button
            type="button"
            onClick={() => setMobileNavOpen(true)}
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-100 cursor-pointer"
          >
            <Menu className="h-5 w-5 text-emerald-400" />
            Applied ML in Python
          </button>
          <span className="text-xs font-mono text-emerald-400">{progressPct}%</span>
        </header>

        <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-8 py-8 sm:py-10">
          {/* ================= OVERVIEW VIEW ================= */}
          {view === "overview" && (
            <div className="space-y-10">
              {/* Hero */}
              <section className="rounded-3xl border border-slate-800/90 bg-gradient-to-br from-slate-900/95 via-[#0C1322] to-slate-950 p-6 sm:p-10 shadow-2xl shadow-black/40 relative overflow-hidden">
                <div className="relative z-10 space-y-5">
                  <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
                    <Sparkles className="h-3.5 w-3.5" />
                    Zero R &middot; Pure Python &middot; Real-World Messy Datasets
                  </div>

                  <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-white leading-[1.12]">
                    Applied Machine Learning{" "}
                    <span className="bg-gradient-to-r from-emerald-400 via-cyan-300 to-sky-400 bg-clip-text text-transparent">
                      in the Real World
                    </span>
                  </h1>

                  <p className="text-base sm:text-lg text-slate-300 max-w-2xl leading-relaxed">
                    Skip the 40-minute chalkboard derivations. Learn <strong className="text-white">Bayesian models</strong>,{" "}
                    <strong className="text-white">Gaussian Mixture Models</strong>,{" "}
                    <strong className="text-white">Gaussian Processes</strong>,{" "}
                    <strong className="text-white">XGBoost</strong>, and{" "}
                    <strong className="text-white">Calibrated Baselines</strong> by running real Python workflows on messy synthetic datasets — and breaking them live to master every production pitfall.
                  </p>

                  {/* Stats Strip */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                    {[
                      { num: "6", label: "Interactive Labs" },
                      { num: "5 CSVs", label: "Messy Synthetic Data" },
                      { num: `${allPitfalls.length}`, label: "Real-World Pitfalls" },
                      { num: "7 Clips", label: "ElevenLabs Voiceovers" },
                    ].map((s) => (
                      <div key={s.label} className="rounded-xl border border-slate-800 bg-slate-950/70 px-3.5 py-2.5">
                        <div className="text-lg sm:text-xl font-mono font-bold text-emerald-400">{s.num}</div>
                        <div className="text-xs text-slate-400">{s.label}</div>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => navigate("bayesian")}
                      className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-500/20 hover:bg-emerald-400 transition cursor-pointer"
                    >
                      Start Module 01: Bayesian Models
                      <ArrowRight className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate("pitfalls")}
                      className="inline-flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-5 py-3 text-sm font-semibold text-amber-200 hover:bg-amber-500/20 transition cursor-pointer"
                    >
                      <AlertTriangle className="h-4 w-4 text-amber-400" />
                      Browse All {allPitfalls.length} Production Pitfalls
                    </button>
                  </div>
                </div>
              </section>

              {/* Intro ElevenLabs Audio */}
              <AudioPlayer
                src={COURSE_INTRO_AUDIO.audioUrl}
                title={COURSE_INTRO_AUDIO.title}
                transcript={COURSE_INTRO_AUDIO.transcript}
              />

              {/* Curriculum Roadmap Grid */}
              <section className="space-y-4">
                <div className="flex items-end justify-between">
                  <div>
                    <h2 className="text-xl sm:text-2xl font-bold text-white">Course Modules</h2>
                    <p className="text-sm text-slate-400 mt-0.5">
                      Each module pairs a 45-second audio briefing with a live messy-data bug lab, downloadable CSV, runnable Python script, and failure-mode playbook.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {COURSE_MODULES.map((m) => {
                    const isDone = completedModules.includes(m.id);
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => navigate(m.id)}
                        className="group text-left rounded-2xl border border-slate-800 bg-slate-900/55 p-5 hover:border-emerald-500/50 hover:bg-slate-900/90 transition flex flex-col justify-between gap-4 cursor-pointer"
                      >
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-mono font-semibold ${accentBadge(m.accent)}`}>
                              Module {m.number}
                            </span>
                            <div className="flex items-center gap-2 text-xs text-slate-500">
                              <span>{m.pitfalls.length} pitfalls</span>
                              <span>&middot;</span>
                              <span>{m.readMinutes} min</span>
                              {isDone && <CheckCircle2 className="h-4 w-4 text-emerald-400" />}
                            </div>
                          </div>
                          <h3 className="text-lg font-bold text-slate-100 group-hover:text-emerald-300 transition">
                            {m.title}
                          </h3>
                          <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                            {m.useCase.dataReality}
                          </p>
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-slate-800/70">
                          <div className="flex flex-wrap gap-1.5">
                            {m.pythonPackages.slice(0, 2).map((pkg) => (
                              <span key={pkg} className="rounded bg-slate-950 px-2 py-0.5 text-[11px] font-mono text-slate-400 border border-slate-800">
                                {pkg}
                              </span>
                            ))}
                          </div>
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400 group-hover:translate-x-0.5 transition">
                            Open Lab <ArrowRight className="h-3.5 w-3.5" />
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            </div>
          )}

          {/* ================= PITFALL ENCYCLOPEDIA VIEW ================= */}
          {view === "pitfalls" && (
            <div className="space-y-6">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-400">
                  <ShieldAlert className="h-4 w-4" />
                  Production Debugging Field Manual
                </div>
                <h1 className="text-2xl sm:text-4xl font-bold text-white">
                  What Goes Wrong in Real-World ML ({allPitfalls.length} Traps)
                </h1>
                <p className="text-sm sm:text-base text-slate-400 max-w-3xl">
                  Real datasets are never clean. Filter every data bug, leakage trap, and modeling gotcha across the entire course — with side-by-side broken vs. fixed Python code.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {(["All", "Silent Killer", "Production Trap", "Classic Gotcha"] as const).map((sev) => (
                  <button
                    key={sev}
                    type="button"
                    onClick={() => setPitfallFilter(sev)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold border transition cursor-pointer ${
                      pitfallFilter === sev
                        ? "bg-amber-500/20 border-amber-400 text-amber-200"
                        : "bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    {sev}
                  </button>
                ))}
              </div>

              <div className="space-y-5">
                {allPitfalls
                  .filter((p) => pitfallFilter === "All" || p.severity === pitfallFilter)
                  .map((p) => (
                    <div key={p.id} className="space-y-1.5">
                      <button
                        type="button"
                        onClick={() => navigate(p.moduleId)}
                        className="text-xs font-mono text-sky-400 hover:underline cursor-pointer"
                      >
                        From Module {p.moduleNumber}: {p.moduleTitle} &rarr;
                      </button>
                      <PitfallCard
                        pitfall={p}
                        mastered={masteredPitfalls.includes(p.id)}
                        onToggleMastered={togglePitfallMastered}
                      />
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* ================= INDIVIDUAL MODULE VIEW ================= */}
          {currentModule && (
            <div className="space-y-8">
              {/* Module Header */}
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className={`inline-flex items-center rounded-full border px-3 py-0.5 text-xs font-mono font-semibold ${accentBadge(currentModule.accent)}`}>
                      Module {currentModule.number}
                    </span>
                    <span className="text-xs text-slate-400">{currentModule.readMinutes} min hands-on</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleModuleDone(currentModule.id)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold border transition cursor-pointer ${
                      completedModules.includes(currentModule.id)
                        ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-300"
                        : "border-slate-700 bg-slate-900 text-slate-300 hover:border-emerald-500/50"
                    }`}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    {completedModules.includes(currentModule.id) ? "Module Completed" : "Mark Module Complete"}
                  </button>
                </div>

                <div>
                  <h1 className="text-2xl sm:text-4xl font-bold text-white tracking-tight">
                    {currentModule.title}
                  </h1>
                  <p className="text-base text-slate-400 mt-1.5">{currentModule.subtitle}</p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {currentModule.pythonPackages.map((pkg) => (
                    <span
                      key={pkg}
                      className="rounded-lg border border-slate-800 bg-slate-900/90 px-2.5 py-1 text-xs font-mono text-emerald-300"
                    >
                      {pkg}
                    </span>
                  ))}
                </div>
              </div>

              {/* 1. ElevenLabs Audio Lecture */}
              <AudioPlayer
                src={currentModule.audioUrl}
                title={currentModule.audioTitle}
                transcript={currentModule.transcript}
              />

              {/* 2. Compact Intuition (Little Jargon, Fast to Action) */}
              <section className="rounded-2xl border border-slate-800 bg-slate-900/45 p-5 sm:p-6 space-y-4">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-400">
                  <BookOpen className="h-4 w-4" />
                  The 60-Second Mental Model (Low Jargon)
                </div>
                <p className="text-base sm:text-lg font-medium text-white leading-snug">
                  {currentModule.intuition.hook}
                </p>
                <div className="space-y-2.5 text-sm text-slate-300 leading-relaxed">
                  {currentModule.intuition.plainEnglish.map((para, idx) => (
                    <p key={idx}>{para}</p>
                  ))}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                  <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-3.5">
                    <div className="text-xs font-semibold uppercase tracking-wider text-emerald-400 mb-2">
                      Reach for this model when
                    </div>
                    <ul className="space-y-1.5 text-xs sm:text-sm text-slate-200">
                      {currentModule.intuition.reachForItWhen.map((r, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="text-emerald-400">+</span>
                          <span>{r}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="rounded-xl border border-rose-500/25 bg-rose-500/5 p-3.5">
                    <div className="text-xs font-semibold uppercase tracking-wider text-rose-300 mb-2">
                      Skip it when
                    </div>
                    <ul className="space-y-1.5 text-xs sm:text-sm text-slate-200">
                      {currentModule.intuition.avoidItWhen.map((r, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="text-rose-400">&minus;</span>
                          <span>{r}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </section>

              {/* Real Use Case Banner */}
              <section className="rounded-2xl border border-cyan-500/30 bg-gradient-to-r from-cyan-950/30 via-slate-900/70 to-slate-900/70 p-5">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-300 mb-1">
                  <FlaskConical className="h-4 w-4" />
                  Real-World Application: {currentModule.useCase.scenario}
                </div>
                <p className="text-sm sm:text-base font-medium text-white mb-1.5">
                  {currentModule.useCase.businessQuestion}
                </p>
                <p className="text-xs sm:text-sm text-slate-300">
                  <span className="text-amber-300 font-semibold">Messy Data Reality: </span>
                  {currentModule.useCase.dataReality}
                </p>
              </section>

              {/* 3. Interactive Live Model & Bug-Injector Lab */}
              <section>{renderLab(currentModule.id)}</section>

              {/* 4. Real Synthetic Dataset Preview & Download */}
              {currentModule.datasetKey && (
                <section>
                  <DatasetExplorer
                    datasetKey={currentModule.datasetKey}
                    scriptUrl={currentModule.scriptUrl}
                    scriptName={currentModule.scriptName}
                  />
                </section>
              )}

              {/* 5. Production Python Playbook (3 Tabs) */}
              <section className="rounded-2xl border border-slate-800 bg-slate-900/55 p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-400">
                      <Code2 className="h-4 w-4" />
                      Production Python Playbook
                    </div>
                    <h3 className="text-lg font-semibold text-white mt-0.5">
                      Step-by-Step Runnable Python Implementation
                    </h3>
                  </div>
                  <a
                    href={currentModule.scriptUrl}
                    download={currentModule.scriptName}
                    className="self-start sm:self-auto inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-emerald-400 transition"
                  >
                    <Download className="h-3.5 w-3.5 text-emerald-400" />
                    Full Script ({currentModule.scriptName})
                  </a>
                </div>

                {/* Tabs */}
                <div className="flex flex-wrap gap-2">
                  {currentModule.codeTabs.map((tab, idx) => (
                    <button
                      key={tab.label}
                      type="button"
                      onClick={() => setActiveCodeTab(idx)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold border transition cursor-pointer ${
                        activeCodeTab === idx
                          ? "bg-emerald-500/20 border-emerald-400 text-emerald-200"
                          : "bg-slate-950/70 border-slate-800 text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {currentModule.codeTabs[activeCodeTab] && (
                  <div className="space-y-3">
                    <p className="text-xs sm:text-sm text-slate-300 bg-slate-950/70 border border-slate-800 rounded-xl px-3.5 py-2.5">
                      <span className="font-semibold text-emerald-400">Key Consideration: </span>
                      {currentModule.codeTabs[activeCodeTab].takeaway}
                    </p>
                    <CodeBlock
                      code={currentModule.codeTabs[activeCodeTab].code}
                      filename={currentModule.codeTabs[activeCodeTab].filename}
                    />
                  </div>
                )}
              </section>

              {/* 6. Real-World Pitfalls & Debugging Field Manual */}
              <section className="space-y-4">
                <div>
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-400">
                    <AlertTriangle className="h-4 w-4" />
                    What Goes Wrong in the Real World
                  </div>
                  <h3 className="text-xl font-bold text-white mt-0.5">
                    Pitfalls, Silent Killers &amp; Production Fixes
                  </h3>
                  <p className="text-sm text-slate-400 mt-1">
                    Every trap below happens constantly on messy business datasets. Compare the broken code to the production fix and mark each one reviewed.
                  </p>
                </div>

                <div className="space-y-4">
                  {currentModule.pitfalls.map((p) => (
                    <PitfallCard
                      key={p.id}
                      pitfall={p}
                      mastered={masteredPitfalls.includes(p.id)}
                      onToggleMastered={togglePitfallMastered}
                    />
                  ))}
                </div>
              </section>

              {/* Bottom Module Navigation */}
              <div className="flex items-center justify-between pt-6 border-t border-slate-800">
                {currentIdx > 0 ? (
                  <button
                    type="button"
                    onClick={() => navigate(COURSE_MODULES[currentIdx - 1].id)}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900 px-4 py-2.5 text-sm font-medium text-slate-300 hover:border-slate-600 hover:text-white transition cursor-pointer"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    {COURSE_MODULES[currentIdx - 1].shortTitle}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => navigate("overview")}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900 px-4 py-2.5 text-sm font-medium text-slate-300 hover:border-slate-600 hover:text-white transition cursor-pointer"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Overview
                  </button>
                )}

                {currentIdx < COURSE_MODULES.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => navigate(COURSE_MODULES[currentIdx + 1].id)}
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 transition cursor-pointer"
                  >
                    Next: {COURSE_MODULES[currentIdx + 1].shortTitle}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => navigate("pitfalls")}
                    className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-amber-300 transition cursor-pointer"
                  >
                    Open Pitfall Encyclopedia
                    <ArrowRight className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
