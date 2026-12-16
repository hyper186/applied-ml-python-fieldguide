"use client";

import React, { useState } from "react";
import { CheckSquare, Compass, Square, ArrowRight } from "lucide-react";
import type { ModuleId } from "@/data/courseData";

interface TriageLabProps {
  onSelectModule: (id: ModuleId) => void;
}

const AUDIT_CHECKS = [
  "Checked df.duplicated().sum() and unique primary/entity IDs (prevent entity leakage!)",
  "Inspected min, 1%, 50%, 99%, max for sentinel missing values (-1, 0, 9999, 1970-01-01)",
  "Tested if missingness shifts target mean (MNAR check -> use add_indicator=True or native XGBoost NaN)",
  "Audited top correlations with target (|r| > 0.70?) to rule out post-event Target Leakage",
  "Locked split strategy BEFORE scaling/imputing (Time split if timestamped, Group split if repeated users)",
  "Benchmarked a Dummy + Regularized Linear baseline before tuning complex ensembles",
];

type ProblemType = "ab_small" | "segment" | "sensor_uncertainty" | "tabular_predict" | "calibrated_forecast";

const RECOMMENDATIONS: Record<
  ProblemType,
  {
    title: string;
    model: string;
    pythonClass: string;
    why: string;
    watchOut: string;
    moduleId: ModuleId;
  }
> = {
  ab_small: {
    title: "Small-Sample Decisions & A/B Tests",
    model: "Bayesian Beta-Binomial / BayesianRidge",
    pythonClass: "scipy.stats.beta / sklearn.linear_model.BayesianRidge",
    why: "Gives exact P(B > A), credible intervals, and expected loss instead of brittle small-n point estimates.",
    watchOut: "Check Sample Ratio Mismatch (bots/device skew) and don't let a stubborn prior overpower fresh data.",
    moduleId: "bayesian",
  },
  segment: {
    title: "Unsupervised Customer Personas & Soft Clusters",
    model: "Gaussian Mixture Models (GMM)",
    pythonClass: "sklearn.mixture.GaussianMixture(covariance_type='full', n_init=10)",
    why: "Fits tilted, overlapping elliptical clusters and exposes borderline customers via predict_proba().",
    watchOut: "Fence off extreme whales first (e.g. above Q3 + 3×IQR), apply log1p() to money columns, and pick the smallest K whose BIC is near the best.",
    moduleId: "gmm",
  },
  sensor_uncertainty: {
    title: "Continuous Curves / Sensors Needing Honest ±95% Bands",
    model: "Gaussian Process Regression (GP)",
    pythonClass: "GaussianProcessRegressor(ConstantKernel * Matern(nu=2.5) + WhiteKernel)",
    why: "Uncertainty bands automatically widen inside missing observation gaps so engineers know where it's guessing.",
    watchOut: "Always include WhiteKernel, scrub rogue spikes, keep N <= 2,500, and watch out for extrapolation mean-reversion.",
    moduleId: "gp",
  },
  tabular_predict: {
    title: "Messy Tabular Fraud, Churn, Risk & Interactions",
    model: "XGBoost (Gradient Boosted Trees)",
    pythonClass: "xgboost.XGBClassifier(eval_metric='aucpr', early_stopping_rounds=30)",
    why: "Handles nonlinear feature interactions, mixed scales, and MNAR missing values natively with top accuracy.",
    watchOut: "Drop target leakage, use chronological splits on timestamped rows, tune threshold by dollar cost, never trust raw accuracy.",
    moduleId: "xgboost",
  },
  calibrated_forecast: {
    title: "Interpretable Baseline & Dollar-Weighted Probability Forecast",
    model: "Regularized Logistic/Ridge + CalibratedClassifierCV",
    pythonClass: "CalibratedClassifierCV(Pipeline([SimpleImputer(add_indicator=True), StandardScaler(), LogisticRegression()]))",
    why: "Fast, auditable, tames multicollinearity with L2, preserves MNAR signals, and ensures predicted 70% = actual 70%.",
    watchOut: "Always split BEFORE scaling/imputing and verify your reliability diagram before multiplying probabilities by ARR.",
    moduleId: "baseline",
  },
};

export function TriageLab({ onSelectModule }: TriageLabProps) {
  const [selected, setSelected] = useState<ProblemType>("tabular_predict");
  const [checked, setChecked] = useState<Record<number, boolean>>({ 0: true });

  const rec = RECOMMENDATIONS[selected];
  const checkedCount = Object.values(checked).filter(Boolean).length;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      {/* Interactive Model Selector */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/65 p-5 space-y-4">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-400">
          <Compass className="h-3.5 w-3.5" />
          Interactive Decision Matrix: Which Model Do I Pick?
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              ["ab_small", "Small Sample / A/B Test"],
              ["segment", "Soft Customer Segments"],
              ["sensor_uncertainty", "Sensors + Uncertainty Bands"],
              ["tabular_predict", "Messy Tabular Fraud / Churn"],
              ["calibrated_forecast", "Calibrated ARR Forecast"],
            ] as [ProblemType, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setSelected(key)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold border transition cursor-pointer ${
                selected === key
                  ? "bg-cyan-500/20 border-cyan-400 text-cyan-200"
                  : "bg-slate-950/70 border-slate-800 text-slate-400 hover:text-slate-200"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="rounded-xl border border-cyan-500/30 bg-slate-950/80 p-4 space-y-3">
          <div>
            <div className="text-xs uppercase tracking-wider text-slate-400">Recommended Model</div>
            <div className="text-lg font-bold text-slate-100 mt-0.5">{rec.model}</div>
            <div className="text-xs font-mono text-emerald-300 mt-1 break-all">{rec.pythonClass}</div>
          </div>

          <p className="text-sm text-slate-300 leading-relaxed">
            <span className="font-semibold text-slate-100">Why: </span>
            {rec.why}
          </p>

          <p className="text-xs sm:text-sm text-amber-200/90 bg-amber-500/10 border border-amber-500/30 rounded-lg p-2.5">
            <span className="font-semibold text-amber-300">Watch out for: </span>
            {rec.watchOut}
          </p>

          <button
            type="button"
            onClick={() => onSelectModule(rec.moduleId)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-300 hover:text-cyan-200 cursor-pointer"
          >
            Jump to full interactive module &amp; dataset
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Interactive Monday-Morning Data Triage Checklist */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/65 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
            Monday-Morning Pre-Fit Audit Checklist
          </div>
          <span className="text-xs font-mono text-slate-400">
            {checkedCount}/{AUDIT_CHECKS.length} verified
          </span>
        </div>

        <div className="space-y-2">
          {AUDIT_CHECKS.map((item, idx) => {
            const isOn = !!checked[idx];
            return (
              <button
                key={idx}
                type="button"
                onClick={() => setChecked((prev) => ({ ...prev, [idx]: !prev[idx] }))}
                className={`w-full text-left flex items-start gap-2.5 rounded-xl border p-3 text-xs sm:text-sm transition cursor-pointer ${
                  isOn
                    ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-100"
                    : "border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700"
                }`}
              >
                {isOn ? (
                  <CheckSquare className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <Square className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                )}
                <span>{item}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
