"use client";

import React from "react";
import {
  Activity,
  Anchor,
  Bot,
  CalendarClock,
  ChartColumn,
  CircleHelp,
  Copy,
  Crosshair,
  Database,
  FileSpreadsheet,
  Fish,
  Gauge,
  Hourglass,
  KeyRound,
  Layers,
  Ruler,
  Scale,
  Shuffle,
  Smartphone,
  Snail,
  Sigma,
  Thermometer,
  Timer,
  ToggleRight,
  TreePine,
  TrendingUp,
  Users,
  Zap,
} from "lucide-react";
import { runBayesianSimulation } from "@/lib/mlMath";
import {
  AbTestScene,
  BarsScene,
  BoostedTreesScene,
  CalibrationScene,
  CardsScene,
  ChecklistScene,
  KmeansVsGmmScene,
  MessyTableScene,
  PipelineScene,
  PriorPosteriorScene,
  SoftClusterScene,
  TitleScene,
  UncertaintyBandScene,
  WaffleScene,
} from "./Scenes";

/**
 * Storyboards for the visual briefings. Each scene starts at a sentence of the narration (`at` is the
 * sentence index in the transcript), so the picture changes as the narrator moves on.
 */
export interface BriefingScene {
  at: number;
  chapter: string;
  render: () => React.ReactNode;
}

// The lab's clean-setup result, so the briefing and the experiment show the same number
const AB_PROB = runBayesianSimulation({
  nPerArm: 500,
  trueLiftPct: 2.2,
  priorStrength: 20,
  injectBots: false,
  stubbornPrior: false,
  earlyPeek: false,
}).probVariantBeatsControl;

const TRY_IT = (what: string) => () => (
  <TitleScene icon={<ToggleRight />} title="Now break it yourself" subtitle={what} chips={["Flip a switch", "Watch the numbers", "Read what happened"]} />
);

export const BRIEFING_SCENES: Record<string, BriefingScene[]> = {
  intro: [
    { at: 0, chapter: "Welcome", render: () => <TitleScene icon={<Sigma />} title="Applied ML in Python" subtitle="Six models, real messy data, and the traps that break them." /> },
    { at: 1, chapter: "Textbook vs real", render: () => <MessyTableScene /> },
    {
      at: 3,
      chapter: "Real-world mess",
      render: () => (
        <CardsScene
          items={[
            { icon: <Ruler />, title: "Skewed dollars" },
            { icon: <Bot />, title: "Bot traffic" },
            { icon: <CircleHelp />, title: "Missing readings" },
            { icon: <KeyRound />, title: "Leaky columns" },
          ]}
        />
      ),
    },
    {
      at: 4,
      chapter: "How you'll learn",
      render: () => (
        <CardsScene
          tone="good"
          items={[
            { icon: <Database />, title: "Messy datasets" },
            { icon: <ToggleRight />, title: "Bug switches" },
            { icon: <FileSpreadsheet />, title: "Python scripts" },
            { icon: <Crosshair />, title: "Real pitfalls" },
          ]}
        />
      ),
    },
    { at: 5, chapter: "Start", render: () => <TitleScene icon={<Zap />} title="Pick a module and start breaking things" chips={["Bayesian", "GMM", "Gaussian Process", "XGBoost", "Baselines", "Triage"]} /> },
  ],
  bayesian: [
    { at: 0, chapter: "Small data", render: () => <TitleScene icon={<Users />} title="Small samples, real uncertainty" subtitle="When you only have hundreds of visitors, a single number lies." /> },
    { at: 1, chapter: "Prior + data", render: () => <PriorPosteriorScene /> },
    { at: 2, chapter: "Does B win?", render: () => <AbTestScene probWin={AB_PROB} /> },
    {
      at: 3,
      chapter: "Three traps",
      render: () => (
        <CardsScene
          items={[
            { icon: <Anchor />, title: "Stubborn priors", text: "Drown out fresh evidence" },
            { icon: <Bot />, title: "Bot bursts", text: "Poison one side of the test" },
            { icon: <Smartphone />, title: "Device mix shifts", text: "Simpson's paradox" },
          ]}
        />
      ),
    },
    { at: 4, chapter: "Try it", render: TRY_IT("Inject bots, a stubborn prior, or an early peek.") },
  ],
  gmm: [
    { at: 0, chapter: "Messy groups", render: () => <SoftClusterScene /> },
    { at: 2, chapter: "Why not K-Means", render: () => <KmeansVsGmmScene /> },
    { at: 3, chapter: "In Python", render: () => <TitleScene icon={<Layers />} title="GaussianMixture(n_components=3)" subtitle="One line to fit, and easy to wreck with messy data." /> },
    {
      at: 4,
      chapter: "What wrecks it",
      render: () => (
        <CardsScene
          items={[
            { icon: <Ruler />, title: "Unscaled dollars", text: "Swamp visit counts" },
            { icon: <TrendingUp />, title: "Skewed spend", text: "Stretches the bell curves" },
            { icon: <Fish />, title: "Whale outliers", text: "Hijack a whole cluster" },
          ]}
        />
      ),
    },
    { at: 5, chapter: "The fix", render: () => <ChecklistScene items={["Fence off extreme outliers", "log1p on money columns", "Scale robustly", "Let BIC pick K, with restarts"]} /> },
  ],
  gp: [
    { at: 0, chapter: "Small, costly data", render: () => <TitleScene icon={<Thermometer />} title="When knowing your doubt matters" subtitle="Sensors, lab tests, pricing: few points, each one expensive." /> },
    { at: 1, chapter: "Honest bands", render: () => <UncertaintyBandScene /> },
    ...[2, 3, 4, 5].map((at) => ({
      at,
      chapter: ["Three traps", "WhiteKernel", "Spikes", "Beyond the data"][at - 2],
      render: () => (
        <CardsScene
          active={at === 2 ? undefined : at - 3}
          items={[
            { icon: <Activity />, title: "Add a WhiteKernel", text: "Or it overfits sensor noise" },
            { icon: <Zap />, title: "Filter rogue spikes", text: "Before you fit" },
            { icon: <Snail />, title: "Mind the edges", text: "Reverts outside the data, slow past ~2,500 rows" },
          ]}
        />
      ),
    })),
  ],
  xgboost: [
    {
      at: 0,
      chapter: "The workhorse",
      render: () => <TitleScene icon={<TreePine />} title="XGBoost for tables" chips={["Fraud", "Churn", "Credit risk", "Demand"]} />,
    },
    { at: 1, chapter: "Trees fixing trees", render: () => <BoostedTreesScene /> },
    { at: 2, chapter: "Rare fraud", render: () => <WaffleScene highlight={3} label="~3 in 100" sub="134 of 5,000 transactions are fraud" /> },
    {
      at: 3,
      chapter: "Four killers",
      render: () => (
        <CardsScene
          items={[
            { icon: <Gauge />, title: "Raw accuracy", text: "All-zero scores 97%" },
            { icon: <KeyRound />, title: "Leaky column", text: "chargeback_review_flag" },
            { icon: <Shuffle />, title: "Random split", text: "On timestamped data" },
            { icon: <ChartColumn />, title: "Raw tree gain", text: "Use permutation importance" },
          ]}
        />
      ),
    },
  ],
  baseline: [
    { at: 0, chapter: "Baseline first", render: () => <PipelineScene steps={["Impute", "Scale", "Logistic"]} caption="Simple, regularized, all in one Pipeline." /> },
    {
      at: 1,
      chapter: "Two bugs",
      render: () => (
        <CardsScene
          items={[
            { icon: <CircleHelp />, title: "Missing means something", text: "Skipped surveys predict churn" },
            { icon: <Scale />, title: "Overconfident odds", text: "80% isn't really 80%" },
          ]}
        />
      ),
    },
    {
      at: 2,
      chapter: "Missing = signal",
      render: () => (
        <BarsScene
          title="Who churned? (from this course's dataset)"
          bars={[
            { label: "Answered the survey", value: 29, color: "#38bdf8", display: "29%" },
            { label: "Skipped the survey", value: 52, color: "#f43f5e", display: "52%" },
          ]}
        />
      ),
    },
    { at: 3, chapter: "Calibration", render: () => <CalibrationScene /> },
    { at: 4, chapter: "Checklist", render: () => <ChecklistScene items={["Check a reliability curve", "Split before any scaling", "Calibrate when money depends on it"]} /> },
  ],
  triage: [
    { at: 0, chapter: "Don't fit yet", render: () => <TitleScene icon={<Hourglass />} title="New CSV? Don't call .fit() yet" subtitle="Most ML failures start before training." /> },
    { at: 1, chapter: "15-minute triage", render: () => <TitleScene icon={<Timer />} title="15-minute triage first" /> },
    {
      at: 2,
      chapter: "The checks",
      render: () => (
        <CardsScene
          tone="info"
          items={[
            { icon: <Copy />, title: "Duplicate IDs" },
            { icon: <Scale />, title: "Class imbalance" },
            { icon: <CircleHelp />, title: "Telling missingness" },
            { icon: <KeyRound />, title: "Leaky correlations" },
            { icon: <CalendarClock />, title: "Time order" },
          ]}
        />
      ),
    },
    {
      at: 3,
      chapter: "Pick a model",
      render: () => (
        <CardsScene
          tone="good"
          items={[
            { icon: <Users />, title: "Bayesian", text: "Small data" },
            { icon: <Thermometer />, title: "Gaussian Process", text: "Smooth + uncertainty" },
            { icon: <Layers />, title: "GMM", text: "Soft clusters" },
            { icon: <Ruler />, title: "Baseline", text: "Always first" },
            { icon: <TreePine />, title: "XGBoost", text: "Tabular interactions" },
          ]}
        />
      ),
    },
  ],
};
