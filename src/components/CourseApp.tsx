"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Code2,
  Cpu,
  FlaskConical,
  Headphones,
  Home,
  ListChecks,
  Menu,
  Play,
  ShieldAlert,
  Sparkles,
  X,
} from "lucide-react";
import { COURSE_MODULES, type ModuleId } from "@/data/courseData";
import { PASS_SCORE, QUIZZES } from "@/data/quizzes";
import { useHashRoute } from "@/lib/useHashRoute";
import { useProgress } from "@/lib/useProgress";
import { AudioProvider, COURSE_PLAYLIST, useAudio } from "./audio/AudioProvider";
import { MiniPlayer } from "./audio/MiniPlayer";
import { VisualBriefing } from "./VisualBriefing";
import { ModuleView } from "./ModuleView";
import { PitfallCard } from "./PitfallCard";
import { accentBadge, accentBar } from "./ui";

type Severity = "All" | "Silent Killer" | "Production Trap" | "Classic Gotcha";

export function CourseApp() {
  return (
    <AudioProvider>
      <CourseShell />
    </AudioProvider>
  );
}

function CourseShell() {
  const { route, navigate } = useHashRoute();
  const { progress, toggleModuleDone, togglePitfall, recordQuiz, setLastModule } = useProgress();
  const audio = useAudio();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [pitfallFilter, setPitfallFilter] = useState<Severity>("All");

  const goModule = (id: ModuleId) => navigate({ view: "module", id });
  const goOverview = () => navigate({ view: "overview" });
  const goPitfalls = () => navigate({ view: "pitfalls" });

  const currentModule = route.view === "module" ? COURSE_MODULES.find((m) => m.id === route.id) ?? null : null;

  useEffect(() => {
    setMobileNavOpen(false);
    if (currentModule) setLastModule(currentModule.id);
    const title = currentModule
      ? `${currentModule.shortTitle} — Applied ML in Python`
      : route.view === "pitfalls"
        ? "Pitfall Encyclopedia — Applied ML in Python"
        : "Applied ML in Python — Interactive Field Guide";
    document.title = title;
    // Next.js re-applies the static metadata title after hydration; set ours again once it has.
    const t = window.setTimeout(() => (document.title = title), 300);
    return () => window.clearTimeout(t);
  }, [route, currentModule, setLastModule]);

  // Close the mobile drawer with Escape
  useEffect(() => {
    if (!mobileNavOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMobileNavOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileNavOpen]);

  const allPitfalls = useMemo(
    () =>
      COURSE_MODULES.flatMap((m) =>
        m.pitfalls.map((p) => ({ ...p, moduleTitle: m.shortTitle, moduleId: m.id, moduleNumber: m.number }))
      ),
    []
  );

  const totalItems = COURSE_MODULES.length + allPitfalls.length;
  const doneItems = progress.completedModules.length + progress.masteredPitfalls.length;
  const progressPct = Math.round((doneItems / Math.max(1, totalItems)) * 100);

  const moduleStatus = (id: ModuleId) => {
    const m = COURSE_MODULES.find((x) => x.id === id)!;
    const reviewed = m.pitfalls.filter((p) => progress.masteredPitfalls.includes(p.id)).length;
    const quiz = progress.quizScores[id];
    const done = progress.completedModules.includes(id);
    const parts = m.pitfalls.length + QUIZZES[id].length;
    const pct = done ? 100 : Math.round(((reviewed + Math.min(quiz ?? 0, QUIZZES[id].length)) / parts) * 100);
    return { reviewed, quiz, done, pct, total: m.pitfalls.length };
  };

  const sidebar = (
    <div className="flex flex-col h-full">
      <div className="p-5 border-b border-slate-800/80">
        <button type="button" onClick={goOverview} className="text-left group cursor-pointer">
          <div className="flex items-center gap-2 text-emerald-400 text-xs font-mono font-semibold uppercase tracking-wider">
            <Cpu className="h-4 w-4" />
            Python ML Field Guide
          </div>
          <div className="text-base font-bold text-slate-100 mt-1 group-hover:text-emerald-300 transition">
            Applied ML &amp; Messy Data
          </div>
        </button>
        <div className="mt-4 space-y-1.5">
          <div className="flex justify-between text-xs text-slate-300">
            <span>Your progress</span>
            <span className="font-mono text-emerald-300">{progressPct}%</span>
          </div>
          <div
            className="h-2 w-full rounded-full bg-slate-800 overflow-hidden"
            role="progressbar"
            aria-valuenow={progressPct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Course progress"
          >
            <div className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-cyan-400 transition-all duration-300" style={{ width: `${progressPct}%` }} />
          </div>
          <div className="text-xs text-slate-400">
            {progress.completedModules.length}/{COURSE_MODULES.length} modules · {progress.masteredPitfalls.length}/{allPitfalls.length} pitfalls
          </div>
        </div>
      </div>

      <nav aria-label="Course" className="flex-1 overflow-y-auto p-3 space-y-1">
        <NavItem active={route.view === "overview"} onClick={goOverview} icon={<Home className="h-4 w-4" />}>
          Course overview
        </NavItem>
        <NavItem
          active={route.view === "pitfalls"}
          onClick={goPitfalls}
          icon={<ShieldAlert className="h-4 w-4 text-amber-400" />}
          trailing={<span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-xs font-mono text-amber-200">{allPitfalls.length}</span>}
        >
          Pitfall encyclopedia
        </NavItem>

        <div className="pt-5 pb-1.5 px-3 text-xs font-semibold uppercase tracking-widest text-slate-400">Modules</div>
        {COURSE_MODULES.map((m) => {
          const isActive = currentModule?.id === m.id;
          const st = moduleStatus(m.id);
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => goModule(m.id)}
              aria-current={isActive ? "page" : undefined}
              className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition cursor-pointer ${
                isActive ? "bg-slate-800 text-white ring-1 ring-slate-700" : "text-slate-300 hover:bg-slate-900 hover:text-white"
              }`}
            >
              <ProgressRing pct={st.pct} done={st.done} label={m.number} />
              <span className="truncate font-medium">{m.shortTitle}</span>
              {audio.track?.id === m.id && audio.playing && <Headphones className="ml-auto h-3.5 w-3.5 text-emerald-400 shrink-0" aria-label="Now playing" />}
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-800/80 text-xs text-slate-400 space-y-1.5">
        <div className="flex items-center gap-1.5 text-slate-300">
          <Headphones className="h-3.5 w-3.5 text-emerald-400" />
          Audio shortcuts
        </div>
        <div>
          <Kbd>K</Kbd> play/pause · <Kbd>J</Kbd> <Kbd>L</Kbd> skip 10s
        </div>
      </div>
    </div>
  );

  const lastModule = progress.lastModule ? COURSE_MODULES.find((m) => m.id === progress.lastModule) : null;
  const resumeTarget = lastModule ?? COURSE_MODULES[0];

  return (
    <div className="min-h-screen bg-[#080C14] bg-studio-grid text-slate-100 flex">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:rounded-lg focus:bg-emerald-500 focus:px-4 focus:py-2 focus:text-slate-950 focus:font-semibold"
      >
        Skip to content
      </a>

      <aside className="hidden lg:block w-72 shrink-0 border-r border-slate-800/90 bg-[#0A0F1A]/95 sticky top-0 h-screen">{sidebar}</aside>

      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex" role="dialog" aria-modal="true" aria-label="Course navigation">
          <div className="w-80 max-w-[85vw] bg-[#0A0F1A] border-r border-slate-800 h-full shadow-2xl flex flex-col">
            <div className="flex justify-end p-2 border-b border-slate-800">
              <button type="button" onClick={() => setMobileNavOpen(false)} className="p-2 text-slate-300 hover:text-white cursor-pointer" aria-label="Close navigation">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 min-h-0">{sidebar}</div>
          </div>
          <div className="flex-1 bg-black/60 backdrop-blur-xs" onClick={() => setMobileNavOpen(false)} />
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-3 h-[57px] border-b border-slate-800 bg-[#0A0F1A]/95 backdrop-blur-md">
          <button type="button" onClick={() => setMobileNavOpen(true)} className="inline-flex items-center gap-2 text-sm font-semibold text-slate-100 cursor-pointer" aria-label="Open navigation">
            <Menu className="h-5 w-5 text-emerald-400" />
            Applied ML in Python
          </button>
          <span className="text-xs font-mono text-emerald-300">{progressPct}% done</span>
        </header>

        <main id="main" tabIndex={-1} className={`flex-1 w-full max-w-5xl mx-auto px-4 sm:px-8 pt-8 sm:pt-10 ${audio.track ? "pb-32" : "pb-16"} outline-none`}>
          {route.view === "overview" && (
            <div className="space-y-12">
              {/* Hero */}
              <section className="rounded-3xl border border-slate-800/90 bg-gradient-to-br from-slate-900/95 via-[#0C1322] to-slate-950 p-6 sm:p-10 shadow-2xl shadow-black/40 relative overflow-hidden">
                <div aria-hidden className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-emerald-500/10 blur-3xl" />
                <div className="relative space-y-6">
                  <div className="grid gap-8 lg:grid-cols-[1fr_1.15fr] lg:items-center">
                  <div className="space-y-5">
                  <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
                    <Sparkles className="h-3.5 w-3.5" />
                    Pure Python · Messy real-world data · Audio narrated
                  </div>
                  <h1 className="text-3xl sm:text-5xl lg:text-4xl font-bold tracking-tight text-white leading-[1.1]">
                    Applied machine learning,{" "}
                    <span className="bg-gradient-to-r from-emerald-400 via-cyan-300 to-sky-400 bg-clip-text text-transparent">the way it really works</span>
                  </h1>
                  <p className="text-base sm:text-lg text-slate-300 max-w-2xl leading-relaxed">
                    Learn Bayesian models, Gaussian mixtures, Gaussian processes, XGBoost and calibrated baselines by listening, experimenting and
                    breaking real pipelines on purpose — then prove it with a quick check at the end of each module.
                  </p>
                  <div className="flex flex-wrap gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => goModule(resumeTarget.id)}
                      className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-500/20 hover:bg-emerald-400 transition cursor-pointer"
                    >
                      {lastModule ? `Continue: ${lastModule.shortTitle}` : "Start Module 01: Bayesian Models"}
                      <ArrowRight className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => audio.playCourse(0)}
                      className="inline-flex items-center gap-2 rounded-xl border border-slate-600 bg-slate-900/70 px-5 py-3 text-sm font-semibold text-slate-100 hover:border-emerald-400/60 transition cursor-pointer"
                    >
                      <Headphones className="h-4 w-4 text-emerald-400" />
                      Listen to the course
                    </button>
                  </div>
                  </div>
                  <VisualBriefing track={COURSE_PLAYLIST[0]} offerCoursePlaylist />
                  </div>
                  <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3">
                    {[
                      { num: `${COURSE_MODULES.length}`, label: "Hands-on modules" },
                      { num: `${COURSE_PLAYLIST.length}`, label: "Audio briefings" },
                      { num: `${allPitfalls.length}`, label: "Real-world pitfalls" },
                      { num: `${COURSE_MODULES.length * QUIZZES.bayesian.length}`, label: "Quiz questions" },
                    ].map((s) => (
                      <div key={s.label} className="rounded-xl border border-slate-800 bg-slate-950/70 px-4 py-3">
                        <dd className="text-xl sm:text-2xl font-mono font-bold text-emerald-300">{s.num}</dd>
                        <dt className="text-xs text-slate-400">{s.label}</dt>
                      </div>
                    ))}
                  </dl>
                </div>
              </section>

              {/* How it works */}
              <section aria-labelledby="how-title" className="space-y-4">
                <h2 id="how-title" className="text-xl sm:text-2xl font-bold text-white">How every module works</h2>
                <ol className="grid grid-cols-2 md:grid-cols-5 gap-3">
                  {[
                    { icon: Headphones, t: "Watch", d: "A 45-second animated briefing" },
                    { icon: BookOpen, t: "Understand", d: "The idea in plain English" },
                    { icon: FlaskConical, t: "Experiment", d: "Break a live model with bug toggles" },
                    { icon: Code2, t: "Code & data", d: "Run real Python on messy CSVs" },
                    { icon: ListChecks, t: "Check", d: "Avoid the traps, pass the quiz" },
                  ].map((s, i) => (
                    <li key={s.t} className="rounded-2xl border border-slate-800 bg-slate-900/50 p-4">
                      <div className="flex items-center gap-2 text-emerald-300">
                        <s.icon className="h-4 w-4" />
                        <span className="font-mono text-xs text-slate-400">0{i + 1}</span>
                      </div>
                      <div className="mt-2 font-semibold text-white">{s.t}</div>
                      <div className="text-sm text-slate-400">{s.d}</div>
                    </li>
                  ))}
                </ol>
              </section>

              {/* Learning path */}
              <section aria-labelledby="path-title" className="space-y-4">
                <div>
                  <h2 id="path-title" className="text-xl sm:text-2xl font-bold text-white">Your learning path</h2>
                  <p className="text-sm text-slate-400 mt-1">Go in order, or jump to whatever your project needs today.</p>
                </div>
                <ol className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {COURSE_MODULES.map((m) => {
                    const st = moduleStatus(m.id);
                    const track = COURSE_PLAYLIST.find((t) => t.id === m.id)!;
                    const nowPlaying = audio.track?.id === m.id && audio.playing;
                    return (
                      <li key={m.id} className="group relative rounded-2xl border border-slate-800 bg-slate-900/55 hover:border-emerald-500/50 hover:bg-slate-900/90 transition overflow-hidden">
                        <span aria-hidden className={`absolute inset-y-0 left-0 w-1 ${accentBar(m.accent)} opacity-70`} />
                        <div className="p-5 pl-6 flex flex-col gap-3 h-full">
                          <div className="flex items-center justify-between gap-2">
                            <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-mono font-semibold ${accentBadge(m.accent)}`}>
                              Module {m.number}
                            </span>
                            <span className="flex items-center gap-2 text-xs text-slate-400">
                              {m.readMinutes} min
                              {st.done && (
                                <span className="inline-flex items-center gap-1 text-emerald-300">
                                  <CheckCircle2 className="h-4 w-4" /> Done
                                </span>
                              )}
                            </span>
                          </div>
                          <h3 className="text-lg font-bold text-slate-100 leading-snug">
                            <button type="button" onClick={() => goModule(m.id)} className="text-left after:absolute after:inset-0 group-hover:text-emerald-300 transition cursor-pointer">
                              {m.title}
                            </button>
                          </h3>
                          <p className="text-sm text-slate-400 leading-relaxed line-clamp-3">{m.useCase.businessQuestion}</p>
                          <div className="mt-auto pt-3 border-t border-slate-800/70 space-y-2">
                            <div className="flex items-center justify-between text-xs text-slate-400">
                              <span>
                                {st.reviewed}/{st.total} pitfalls · quiz {st.quiz !== undefined ? `${st.quiz}/${QUIZZES[m.id].length}` : "not taken"}
                                {st.quiz !== undefined && st.quiz >= PASS_SCORE && " ✓"}
                              </span>
                              <button
                                type="button"
                                onClick={() => (audio.track?.id === m.id ? audio.toggle() : audio.play(track))}
                                className="relative z-10 inline-flex items-center gap-1 rounded-full border border-slate-700 bg-slate-950 px-2.5 py-1 text-xs font-medium text-slate-200 hover:border-emerald-400/60 cursor-pointer"
                                aria-label={nowPlaying ? `Pause ${m.shortTitle} briefing` : `Play ${m.shortTitle} briefing`}
                              >
                                {nowPlaying ? <Headphones className="h-3 w-3 text-emerald-400" /> : <Play className="h-3 w-3 fill-current" />}
                                {nowPlaying ? "Playing" : "Briefing"}
                              </button>
                            </div>
                            <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                              <div className="h-full rounded-full bg-emerald-400/80" style={{ width: `${st.pct}%` }} />
                            </div>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </section>
            </div>
          )}

          {route.view === "pitfalls" && (
            <div className="space-y-6">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-300">
                  <ShieldAlert className="h-4 w-4" />
                  Production debugging field manual
                </div>
                <h1 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">What goes wrong in real-world ML</h1>
                <p className="text-base text-slate-300 max-w-3xl">
                  Every data bug, leakage trap and modeling gotcha from the course, with the broken code next to the fix.
                </p>
              </div>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by severity">
                {(["All", "Silent Killer", "Production Trap", "Classic Gotcha"] as const).map((sev) => {
                  const count = sev === "All" ? allPitfalls.length : allPitfalls.filter((p) => p.severity === sev).length;
                  return (
                    <button
                      key={sev}
                      type="button"
                      onClick={() => setPitfallFilter(sev)}
                      aria-pressed={pitfallFilter === sev}
                      className={`rounded-lg px-3 py-1.5 text-sm font-medium border transition cursor-pointer ${
                        pitfallFilter === sev ? "bg-amber-500/20 border-amber-400 text-amber-100" : "bg-slate-900 border-slate-800 text-slate-300 hover:text-white"
                      }`}
                    >
                      {sev} <span className="ml-1 font-mono text-xs opacity-70">{count}</span>
                    </button>
                  );
                })}
              </div>
              <div className="space-y-5">
                {allPitfalls
                  .filter((p) => pitfallFilter === "All" || p.severity === pitfallFilter)
                  .map((p) => (
                    <div key={p.id} className="space-y-1.5">
                      <button type="button" onClick={() => goModule(p.moduleId)} className="text-sm font-mono text-sky-300 hover:underline cursor-pointer">
                        From Module {p.moduleNumber}: {p.moduleTitle} &rarr;
                      </button>
                      <PitfallCard pitfall={p} mastered={progress.masteredPitfalls.includes(p.id)} onToggleMastered={togglePitfall} />
                    </div>
                  ))}
              </div>
            </div>
          )}

          {currentModule && (
            <ModuleView
              key={currentModule.id}
              module={currentModule}
              progress={progress}
              onToggleDone={toggleModuleDone}
              onTogglePitfall={togglePitfall}
              onQuizFinish={recordQuiz}
              onNavigateModule={goModule}
              onOverview={goOverview}
              onPitfalls={goPitfalls}
            />
          )}

          {route.view === "overview" || route.view === "pitfalls" ? (
            <div className="mt-12 flex items-center gap-2 text-sm text-slate-400">
              <AlertTriangle className="h-4 w-4 text-amber-400" />
              Progress is saved in this browser only.
            </div>
          ) : null}
        </main>
      </div>

      <MiniPlayer onOpenModule={(id) => goModule(id as ModuleId)} />
    </div>
  );
}

function NavItem({
  active,
  onClick,
  icon,
  trailing,
  children,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  trailing?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={`w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm font-medium transition cursor-pointer ${
        active ? "bg-emerald-500/15 text-emerald-200 ring-1 ring-emerald-500/30" : "text-slate-300 hover:bg-slate-800/70 hover:text-white"
      }`}
    >
      <span className="flex items-center gap-2.5">
        {icon}
        {children}
      </span>
      {trailing}
    </button>
  );
}

function ProgressRing({ pct, done, label }: { pct: number; done: boolean; label: string }) {
  const r = 11;
  const c = 2 * Math.PI * r;
  return (
    <span className="relative inline-flex h-7 w-7 shrink-0 items-center justify-center" aria-hidden>
      <svg viewBox="0 0 28 28" className="absolute inset-0 -rotate-90">
        <circle cx="14" cy="14" r={r} fill="none" stroke="#1e293b" strokeWidth="2.5" />
        <circle cx="14" cy="14" r={r} fill="none" stroke="#34d399" strokeWidth="2.5" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)} />
      </svg>
      {done ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" /> : <span className="font-mono text-[0.65rem] text-slate-300">{label}</span>}
    </span>
  );
}

function Kbd({ children }: { children: React.ReactNode }) {
  return <kbd className="rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 font-mono text-[0.7rem] text-slate-200">{children}</kbd>;
}
