/**
 * Real numerical ML math helpers running live in the browser for our interactive labs:
 * - Deterministic PRNG + Gaussian sampler
 * - Exact log-gamma & Beta PDF / Monte Carlo Beta sampler (Bayesian Lab)
 * - 2D Gaussian Mixture EM solver + eigen-ellipse decomposition (GMM Lab)
 * - Cholesky-solved Gaussian Process Regression with RBF & Matérn 3/2 kernels (GP Lab)
 * - Precision-Recall curve, Confusion Matrix, & Calibration Reliability metrics (XGBoost & Baseline Labs)
 */

export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randNormal(rng: () => number): number {
  const u1 = Math.max(1e-12, rng());
  const u2 = rng();
  return Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
}

// Lanczos approximation for ln(Gamma(z))
export function logGamma(z: number): number {
  const p = [
    676.5203681218851,
    -1259.1392167224028,
    771.32342877765313,
    -176.61502916214059,
    12.507343278686905,
    -0.13857109526572012,
    9.9843695780195716e-6,
    1.5056327351493116e-7,
  ];
  if (z < 0.5) {
    return Math.log(Math.PI / Math.sin(Math.PI * z)) - logGamma(1 - z);
  }
  const zm = z - 1;
  let x = 0.99999999999980993;
  for (let i = 0; i < p.length; i++) {
    x += p[i] / (zm + i + 1);
  }
  const t = zm + p.length - 0.5;
  return 0.5 * Math.log(2 * Math.PI) + (zm + 0.5) * Math.log(t) - t + Math.log(x);
}

export function betaPdf(x: number, a: number, b: number): number {
  if (x <= 0 || x >= 1) return 0;
  const logB = logGamma(a) + logGamma(b) - logGamma(a + b);
  return Math.exp((a - 1) * Math.log(x) + (b - 1) * Math.log(1 - x) - logB);
}

// Marsaglia & Tsang Gamma sampler for accurate Beta draws
function randGamma(rng: () => number, shape: number): number {
  if (shape < 1) {
    return randGamma(rng, shape + 1) * Math.pow(Math.max(1e-12, rng()), 1 / shape);
  }
  const d = shape - 1 / 3;
  const c = 1 / Math.sqrt(9 * d);
  for (;;) {
    let x = 0;
    let v = 0;
    do {
      x = randNormal(rng);
      v = 1 + c * x;
    } while (v <= 0);
    v = v * v * v;
    const u = rng();
    if (u < 1 - 0.0331 * x * x * x * x) return d * v;
    if (Math.log(u) < 0.5 * x * x + d * (1 - v + Math.log(v))) return d * v;
  }
}

export function randBeta(rng: () => number, a: number, b: number): number {
  const x = randGamma(rng, Math.max(0.05, a));
  const y = randGamma(rng, Math.max(0.05, b));
  return x / (x + y);
}

export interface BayesianResult {
  controlMean: number;
  variantMean: number;
  controlCI: [number, number];
  variantCI: [number, number];
  probVariantBeatsControl: number;
  expectedLoss: number;
  controlCurve: { x: number; y: number }[];
  variantCurve: { x: number; y: number }[];
  observedControlRate: number;
  observedVariantRate: number;
  nPerArm: number;
  kControl: number;
  kVariant: number;
}

export function runBayesianSimulation(opts: {
  nPerArm: number;
  trueLiftPct: number;
  priorStrength: number; // pseudo-observations
  injectBots: boolean;
  stubbornPrior: boolean;
  earlyPeek: boolean;
}): BayesianResult {
  const effectiveN = opts.earlyPeek ? 45 : opts.nPerArm;
  const baseControl = 0.11;
  const baseVariant = Math.max(0.02, Math.min(0.45, baseControl + opts.trueLiftPct / 100));

  // Deterministic counts given parameters
  const botFracControl = opts.injectBots ? 0.18 : 0.0;
  const kControl = Math.round(effectiveN * (1 - botFracControl) * baseControl);
  const kVariant = Math.round(effectiveN * baseVariant);

  // Stubborn wrong prior: centered at 22% with 400 pseudo-observations!
  const priorMean = opts.stubbornPrior ? 0.22 : 0.10;
  const effectivePriorN = opts.stubbornPrior ? 380 : opts.priorStrength;
  const alpha0 = Math.max(0.5, priorMean * effectivePriorN);
  const beta0 = Math.max(0.5, (1 - priorMean) * effectivePriorN);

  const aC = alpha0 + kControl;
  const bC = beta0 + (effectiveN - kControl);
  const aV = alpha0 + kVariant;
  const bV = beta0 + (effectiveN - kVariant);

  const rng = mulberry32(9001 + effectiveN * 7);
  const draws = 4000;
  const cSamples: number[] = [];
  const vSamples: number[] = [];
  let wins = 0;
  let lossSum = 0;

  for (let i = 0; i < draws; i++) {
    const c = randBeta(rng, aC, bC);
    const v = randBeta(rng, aV, bV);
    cSamples.push(c);
    vSamples.push(v);
    if (v > c) wins++;
    if (c > v) lossSum += c - v;
  }

  cSamples.sort((x, y) => x - y);
  vSamples.sort((x, y) => x - y);

  const xMin = 0.02;
  const xMax = 0.28;
  const steps = 120;
  const controlCurve: { x: number; y: number }[] = [];
  const variantCurve: { x: number; y: number }[] = [];
  for (let i = 0; i <= steps; i++) {
    const x = xMin + ((xMax - xMin) * i) / steps;
    controlCurve.push({ x, y: betaPdf(x, aC, bC) });
    variantCurve.push({ x, y: betaPdf(x, aV, bV) });
  }

  return {
    controlMean: aC / (aC + bC),
    variantMean: aV / (aV + bV),
    controlCI: [cSamples[Math.floor(draws * 0.025)], cSamples[Math.floor(draws * 0.975)]],
    variantCI: [vSamples[Math.floor(draws * 0.025)], vSamples[Math.floor(draws * 0.975)]],
    probVariantBeatsControl: wins / draws,
    expectedLoss: lossSum / draws,
    controlCurve,
    variantCurve,
    observedControlRate: kControl / effectiveN,
    observedVariantRate: kVariant / effectiveN,
    nPerArm: effectiveN,
    kControl,
    kVariant,
  };
}

// =========================================================================
// 2D GAUSSIAN MIXTURE MODEL (REAL EM ALGORITHM + EIGEN ELLIPSES)
// =========================================================================
export interface GmmPoint {
  x: number;
  y: number;
  cluster: number;
  confidence: number;
  isOutlier: boolean;
}

export interface GmmEllipse {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  angleDeg: number;
  weight: number;
}

export interface GmmResult {
  points: GmmPoint[];
  ellipses: GmmEllipse[];
  bic: number;
  borderlinePct: number;
  collapsedCluster: boolean;
}

export function runGmmSimulation(opts: {
  k: number;
  covType: "full" | "spherical";
  injectOutliers: boolean;
  skipLogScale: boolean;
}): GmmResult {
  const rng = mulberry32(4242);
  const rawPts: { x: number; y: number; isOutlier: boolean }[] = [];

  // 3 natural tilted customer groups in (log-spend, sessions) space
  const pushCluster = (n: number, mx: number, my: number, sx: number, sy: number, rho: number) => {
    for (let i = 0; i < n; i++) {
      const z1 = randNormal(rng);
      const z2 = randNormal(rng);
      const x = mx + sx * z1;
      const y = my + sy * (rho * z1 + Math.sqrt(1 - rho * rho) * z2);
      rawPts.push({ x, y, isOutlier: false });
    }
  };

  pushCluster(55, 2.2, 2.0, 0.55, 0.5, 0.3); // Window shoppers
  pushCluster(60, 4.6, 5.2, 0.85, 1.0, 0.78); // Steady subscribers (tilted!)
  pushCluster(45, 7.1, 7.4, 0.95, 0.85, 0.72); // Power buyers

  if (opts.injectOutliers) {
    // 7 extreme whale/scraper points
    const whales = [
      [11.4, 1.6],
      [11.8, 2.1],
      [11.1, 1.4],
      [12.0, 2.3],
      [11.6, 1.9],
      [10.9, 1.7],
      [11.5, 2.4],
    ];
    for (const [wx, wy] of whales) {
      rawPts.push({ x: wx, y: wy, isOutlier: true });
    }
  }

  // Simulate unscaled / un-logged distortion on x axis (spend in raw $)
  const pts = rawPts.map((p) => {
    if (opts.skipLogScale) {
      // Exponential blowup compressed back into plot coords [0..12] so user sees severe right-skew!
      const skewed = Math.exp(p.x * 0.42) / Math.exp(12 * 0.42) * 11.5 + 0.4;
      return { x: skewed, y: p.y, isOutlier: p.isOutlier };
    }
    return { ...p };
  });

  const N = pts.length;
  const K = opts.k;

  // Deterministic K-means++-like initialization spread across sorted x
  const sortedIdx = pts
    .map((p, idx) => ({ v: p.x + p.y * 0.4, idx }))
    .sort((a, b) => a.v - b.v);

  const means: [number, number][] = [];
  for (let j = 0; j < K; j++) {
    const pick = sortedIdx[Math.floor(((j + 0.5) / K) * N)].idx;
    means.push([pts[pick].x, pts[pick].y]);
  }
  // If outliers exist and K >= 3, give one init near outliers as EM often does
  if (opts.injectOutliers && K >= 3) {
    means[K - 1] = [pts[N - 1].x, pts[N - 1].y];
  }

  const covs: [number, number, number][] = Array.from({ length: K }, () => [1.2, 0.0, 1.2]); // [xx, xy, yy]
  const weights: number[] = Array.from({ length: K }, () => 1 / K);
  const resp: number[][] = Array.from({ length: N }, () => Array(K).fill(1 / K));

  const gauss2D = (x: number, y: number, mx: number, my: number, cxx: number, cxy: number, cyy: number) => {
    const det = Math.max(1e-4, cxx * cyy - cxy * cxy);
    const dx = x - mx;
    const dy = y - my;
    const maha = (cyy * dx * dx - 2 * cxy * dx * dy + cxx * dy * dy) / det;
    return Math.exp(-0.5 * Math.min(60, maha)) / (2 * Math.PI * Math.sqrt(det));
  };

  let logLik = 0;
  for (let iter = 0; iter < 28; iter++) {
    logLik = 0;
    // E-step
    for (let i = 0; i < N; i++) {
      let sum = 0;
      for (let j = 0; j < K; j++) {
        const val = weights[j] * gauss2D(pts[i].x, pts[i].y, means[j][0], means[j][1], covs[j][0], covs[j][1], covs[j][2]);
        resp[i][j] = val;
        sum += val;
      }
      const denom = Math.max(1e-30, sum);
      logLik += Math.log(denom);
      for (let j = 0; j < K; j++) {
        resp[i][j] /= denom;
      }
    }

    // M-step
    for (let j = 0; j < K; j++) {
      let nk = 1e-6;
      let mx = 0;
      let my = 0;
      for (let i = 0; i < N; i++) {
        nk += resp[i][j];
        mx += resp[i][j] * pts[i].x;
        my += resp[i][j] * pts[i].y;
      }
      mx /= nk;
      my /= nk;
      means[j] = [mx, my];
      weights[j] = nk / N;

      let cxx = 0.06;
      let cxy = 0;
      let cyy = 0.06;
      for (let i = 0; i < N; i++) {
        const dx = pts[i].x - mx;
        const dy = pts[i].y - my;
        cxx += (resp[i][j] * dx * dx) / nk;
        cxy += (resp[i][j] * dx * dy) / nk;
        cyy += (resp[i][j] * dy * dy) / nk;
      }
      if (opts.covType === "spherical") {
        const iso = 0.5 * (cxx + cyy);
        covs[j] = [iso, 0, iso];
      } else {
        covs[j] = [cxx, cxy, cyy];
      }
    }
  }

  // Eigen decomposition of 2x2 symmetric covariance matrix for ellipse rendering
  const ellipses: GmmEllipse[] = [];
  let collapsedCluster = false;
  for (let j = 0; j < K; j++) {
    const [a, b, d] = covs[j];
    const trace = a + d;
    const disc = Math.sqrt(Math.max(0, (a - d) * (a - d) + 4 * b * b));
    const l1 = Math.max(0.04, 0.5 * (trace + disc));
    const l2 = Math.max(0.04, 0.5 * (trace - disc));
    const angleRad = Math.abs(b) < 1e-6 ? (a >= d ? 0 : Math.PI / 2) : Math.atan2(l1 - a, b);
    if (weights[j] < 0.08) collapsedCluster = true;
    ellipses.push({
      cx: means[j][0],
      cy: means[j][1],
      rx: Math.sqrt(l1) * 1.85,
      ry: Math.sqrt(l2) * 1.85,
      angleDeg: (angleRad * 180) / Math.PI,
      weight: weights[j],
    });
  }

  let borderline = 0;
  const outPoints: GmmPoint[] = pts.map((p, i) => {
    let bestJ = 0;
    let bestP = -1;
    for (let j = 0; j < K; j++) {
      if (resp[i][j] > bestP) {
        bestP = resp[i][j];
        bestJ = j;
      }
    }
    if (bestP < 0.72) borderline++;
    return {
      x: p.x,
      y: p.y,
      cluster: bestJ,
      confidence: bestP,
      isOutlier: p.isOutlier,
    };
  });

  // BIC = -2 * logLik + p * ln(N)
  const paramsPerCluster = opts.covType === "full" ? 5 : 3;
  const numParams = K * paramsPerCluster + (K - 1);
  const bic = -2 * logLik + numParams * Math.log(N);

  return {
    points: outPoints,
    ellipses,
    bic,
    borderlinePct: (100 * borderline) / N,
    collapsedCluster,
  };
}

// =========================================================================
// GAUSSIAN PROCESS REGRESSION (CHOLESKY SOLVER WITH RBF & MATERN 3/2)
// =========================================================================
export interface GpObsPoint {
  x: number;
  y: number;
  isSpike: boolean;
}

export interface GpCurvePoint {
  x: number;
  trueY: number;
  mean: number;
  upper: number;
  lower: number;
  std: number;
}

export interface GpResult {
  observations: GpObsPoint[];
  curve: GpCurvePoint[];
  avgGapUncertainty: number;
  rmseClean: number;
}

function trueThermalFn(temp: number): number {
  return 24.0 + 0.036 * (temp - 18) * (temp - 18) + 2.6 * Math.sin((temp - 6) / 6.0);
}

function choleskyDecompose(A: number[][]): number[][] {
  const n = A.length;
  const L: number[][] = Array.from({ length: n }, () => Array(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let sum = 0;
      for (let k = 0; k < j; k++) sum += L[i][k] * L[j][k];
      if (i === j) {
        L[i][j] = Math.sqrt(Math.max(1e-8, A[i][i] - sum));
      } else {
        L[i][j] = (A[i][j] - sum) / L[j][j];
      }
    }
  }
  return L;
}

function solveLower(L: number[][], b: number[]): number[] {
  const n = L.length;
  const x = Array(n).fill(0);
  for (let i = 0; i < n; i++) {
    let sum = b[i];
    for (let k = 0; k < i; k++) sum -= L[i][k] * x[k];
    x[i] = sum / L[i][i];
  }
  return x;
}

function solveUpperTranspose(L: number[][], b: number[]): number[] {
  const n = L.length;
  const x = Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let sum = b[i];
    for (let k = i + 1; k < n; k++) sum -= L[k][i] * x[k];
    x[i] = sum / L[i][i];
  }
  return x;
}

export function runGpSimulation(opts: {
  lengthScale: number;
  kernelType: "rbf" | "matern32";
  omitWhiteKernel: boolean;
  includeBlindSpotGap: boolean;
  injectRogueSpikes: boolean;
  showExtrapolation: boolean;
}): GpResult {
  const rng = mulberry32(777);
  const obs: GpObsPoint[] = [];

  const xs = [
    0, 2.2, 4.5, 6.8, 9.1, 11.4, 13.7, 16.0, 18.2, 20.4,
    22.8, 25.1, 27.4,
    29.8, 32.0, 34.1, 36.4, 38.6, 40.5,
  ];

  for (let i = 0; i < xs.length; i++) {
    const x = xs[i];
    if (opts.includeBlindSpotGap && x > 21.5 && x < 29.0) continue;
    const noise = randNormal(rng) * (x > 34 ? 1.45 : 0.75);
    let y = trueThermalFn(x) + noise;
    let isSpike = false;
    if (opts.injectRogueSpikes && (i === 5 || i === 15)) {
      y += i === 5 ? 14.5 : -13.0;
      isSpike = true;
    }
    obs.push({ x, y, isSpike });
  }

  const n = obs.length;
  const yMean = obs.reduce((s, o) => s + o.y, 0) / n;
  const yCentered = obs.map((o) => o.y - yMean);

  const signalVar = 42.0;
  const noiseVar = opts.omitWhiteKernel ? 0.02 : 1.4;
  const ell = opts.lengthScale;

  const kernel = (x1: number, x2: number) => {
    const d = Math.abs(x1 - x2) / ell;
    if (opts.kernelType === "matern32") {
      const s = Math.sqrt(3) * d;
      return signalVar * (1 + s) * Math.exp(-s);
    }
    return signalVar * Math.exp(-0.5 * d * d);
  };

  // Build K + noiseVar * I
  const K: number[][] = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => kernel(obs[i].x, obs[j].x) + (i === j ? noiseVar : 0))
  );

  const L = choleskyDecompose(K);
  const alpha = solveUpperTranspose(L, solveLower(L, yCentered));

  const xMin = -2;
  const xMax = opts.showExtrapolation ? 58 : 42;
  const gridSteps = 110;
  const curve: GpCurvePoint[] = [];
  let gapStdSum = 0;
  let gapCount = 0;
  let sqErrSum = 0;
  let sqErrCount = 0;

  for (let g = 0; g <= gridSteps; g++) {
    const xStar = xMin + ((xMax - xMin) * g) / gridSteps;
    const kStar = obs.map((o) => kernel(o.x, xStar));
    let mean = yMean;
    for (let i = 0; i < n; i++) mean += kStar[i] * alpha[i];

    const v = solveLower(L, kStar);
    let vDot = 0;
    for (let i = 0; i < n; i++) vDot += v[i] * v[i];
    const variance = Math.max(0.02, kernel(xStar, xStar) + (opts.omitWhiteKernel ? 0 : noiseVar) - vDot);
    const std = Math.sqrt(variance);
    const trueY = trueThermalFn(xStar);

    if (xStar >= 22 && xStar <= 29) {
      gapStdSum += std;
      gapCount++;
    }
    if (xStar >= 0 && xStar <= 40) {
      sqErrSum += (mean - trueY) * (mean - trueY);
      sqErrCount++;
    }

    curve.push({
      x: xStar,
      trueY,
      mean,
      upper: mean + 1.96 * std,
      lower: mean - 1.96 * std,
      std,
    });
  }

  return {
    observations: obs,
    curve,
    avgGapUncertainty: gapCount > 0 ? gapStdSum / gapCount : 0,
    rmseClean: Math.sqrt(sqErrSum / Math.max(1, sqErrCount)),
  };
}

// =========================================================================
// XGBOOST FRAUD LAB (IMBALANCE, LEAKAGE, TIME-DRIFT, DOLLAR COST)
// =========================================================================
export interface XgboostLabResult {
  tp: number;
  fp: number;
  fn: number;
  tn: number;
  accuracy: number;
  /** null when the threshold flags no transactions, so precision is undefined */
  precision: number | null;
  recall: number;
  prAuc: number;
  rocAuc: number;
  totalDollarCost: number;
  naiveAllZeroAccuracy: number;
  prCurve: { recall: number; precision: number }[];
  importances: { feature: string; gain: number; permutation: number }[];
}

export function runXgboostLab(opts: {
  threshold: number;
  includeLeakage: boolean;
  randomSplitInsteadOfTime: boolean;
  maxDepth: number;
}): XgboostLabResult {
  const rng = mulberry32(3030);
  const N = 1000;
  const rows: { y: number; score: number }[] = [];

  // Overfitting past max_depth 6: 0 at depth <= 6, rising to 1 at depth 12. Deeper trees memorize
  // training noise, so on test data the fraud and legit score distributions drift closer together
  // and get noisier. They never swap places, so the model degrades toward random (ROC-AUC 0.5)
  // but never below it: at depth 12, ROC-AUC is about 0.68 versus 0.95 at depth 4-6.
  const overfit = Math.max(0, opts.maxDepth - 6) / 6;
  // Concept drift degrades recall slightly on honest time-split, whereas random split hides drift!
  const driftPenalty = opts.randomSplitInsteadOfTime ? 0.0 : 0.14;

  for (let i = 0; i < N; i++) {
    const isFraud = rng() < 0.027 ? 1 : 0; // matches the ~2.7% fraud rate in the CSV
    let score: number;
    if (opts.includeLeakage) {
      // Leakage column gives unrealistically clean separation
      score = isFraud
        ? Math.min(0.995, Math.max(0.05, 0.92 + randNormal(rng) * 0.06))
        : Math.min(0.95, Math.max(0.002, 0.03 + Math.abs(randNormal(rng)) * 0.04));
    } else if (isFraud) {
      const base = 0.68 - driftPenalty - overfit * 0.1;
      score = Math.min(0.99, Math.max(0.03, base + randNormal(rng) * (0.21 + overfit * 0.06)));
    } else {
      const base = 0.11 + overfit * 0.035;
      score = Math.min(0.97, Math.max(0.005, base + Math.abs(randNormal(rng)) * (0.14 + overfit * 0.04)));
    }
    rows.push({ y: isFraud, score });
  }

  let tp = 0,
    fp = 0,
    fn = 0,
    tn = 0;
  for (const r of rows) {
    const pred = r.score >= opts.threshold ? 1 : 0;
    if (pred === 1 && r.y === 1) tp++;
    else if (pred === 1 && r.y === 0) fp++;
    else if (pred === 0 && r.y === 1) fn++;
    else tn++;
  }

  const totalPos = tp + fn;
  const accuracy = (tp + tn) / N;
  // Precision is undefined when nothing is flagged (0 / 0), so report null rather than a fake 100%
  const precision = tp + fp > 0 ? tp / (tp + fp) : null;
  const recall = totalPos > 0 ? tp / totalPos : 0;
  const totalDollarCost = fn * 180 + fp * 8;
  const naiveAllZeroAccuracy = (N - totalPos) / N;

  // Build PR curve & PR-AUC + ROC-AUC
  const sorted = [...rows].sort((a, b) => b.score - a.score);
  let cumTp = 0;
  let cumFp = 0;
  const prCurve: { recall: number; precision: number }[] = [{ recall: 0, precision: 1 }];
  let prAuc = 0;
  let rocAuc = 0;
  let prevRec = 0;
  let prevFpr = 0;
  const totalNeg = N - totalPos;

  for (let i = 0; i < sorted.length; i++) {
    if (sorted[i].y === 1) cumTp++;
    else cumFp++;
    const rec = cumTp / Math.max(1, totalPos);
    const prec = cumTp / (cumTp + cumFp);
    const fpr = cumFp / Math.max(1, totalNeg);

    prAuc += (rec - prevRec) * prec;
    rocAuc += (fpr - prevFpr) * rec;
    prevRec = rec;
    prevFpr = fpr;

    if (i % 6 === 0 || sorted[i].y === 1) {
      prCurve.push({ recall: rec, precision: prec });
    }
  }

  const importances = opts.includeLeakage
    ? [
        { feature: "chargeback_review_flag (LEAK!)", gain: 0.71, permutation: 0.68 },
        { feature: "device_trust_score (NaN=signal)", gain: 0.11, permutation: 0.12 },
        { feature: "tx_count_1h", gain: 0.08, permutation: 0.09 },
        { feature: "amount_usd", gain: 0.06, permutation: 0.07 },
        { feature: "account_age_days", gain: 0.04, permutation: 0.04 },
      ]
    : [
        { feature: "device_trust_score (NaN=signal)", gain: 0.24, permutation: 0.34 },
        { feature: "tx_count_1h", gain: 0.27, permutation: 0.26 },
        { feature: "amount_usd", gain: 0.22, permutation: 0.19 },
        { feature: "account_age_days", gain: 0.16, permutation: 0.14 },
        { feature: "merchant_category (noisy)", gain: 0.11, permutation: 0.02 },
      ];

  return {
    tp,
    fp,
    fn,
    tn,
    accuracy,
    precision,
    recall,
    prAuc,
    rocAuc,
    totalDollarCost,
    naiveAllZeroAccuracy,
    prCurve,
    importances,
  };
}

// =========================================================================
// REGULARIZED BASELINE & CALIBRATION LAB
// =========================================================================
export interface CalibrationBin {
  predicted: number;
  actual: number;
  count: number;
}

export interface BaselineLabResult {
  bins: CalibrationBin[];
  brierScore: number;
  rocAuc: number;
  coefficients: { feature: string; weight: number; stable: boolean }[];
}

export function runBaselineLab(opts: {
  regularizationStrength: number; // 0.05 (weak) to 10 (strong)
  uncalibrated: boolean;
  dropMnarIndicator: boolean;
  multicollinearNoise: boolean;
}): BaselineLabResult {
  const centers = [0.1, 0.28, 0.48, 0.68, 0.88];
  const counts = [62, 74, 88, 92, 59];

  const bins: CalibrationBin[] = centers.map((p, idx) => {
    // Uncalibrated models push probabilities toward extremes (S-curve distortion)
    let actual = p;
    if (opts.uncalibrated) {
      const distorted = [0.22, 0.39, 0.51, 0.57, 0.68];
      actual = distorted[idx];
    } else {
      const gentle = [0.11, 0.27, 0.49, 0.66, 0.86];
      actual = gentle[idx];
    }
    if (opts.dropMnarIndicator && idx <= 1) {
      actual -= 0.04;
    }
    return {
      predicted: p,
      actual: Math.max(0.02, Math.min(0.98, actual)),
      count: counts[idx],
    };
  });

  // Brier score approximation reflecting calibration error + missing MNAR signal
  const calErr = bins.reduce((s, b) => s + (b.predicted - b.actual) ** 2, 0) / bins.length;
  const brierScore = 0.142 + calErr * 1.45 + (opts.dropMnarIndicator ? 0.024 : 0);
  const rocAuc = 0.842 - (opts.dropMnarIndicator ? 0.048 : 0) - (opts.regularizationStrength > 8 ? 0.015 : 0);

  // Multicollinearity blows up correlated feature weights when L2 regularization is weak!
  const blowup = opts.multicollinearNoise ? Math.max(0.4, 3.8 / (opts.regularizationStrength + 0.25)) : 1.0;

  const coefficients = [
    { feature: "utilization_pct", weight: +(1.32 / (1 + opts.regularizationStrength * 0.05)).toFixed(2), stable: true },
    {
      feature: "active_users_30d",
      weight: +(opts.multicollinearNoise ? 1.85 * blowup : 0.48).toFixed(2),
      stable: !(opts.multicollinearNoise && blowup > 1.4),
    },
    {
      feature: "weekly_logins (corr 0.96)",
      weight: +(opts.multicollinearNoise ? -1.62 * blowup : 0.44).toFixed(2),
      stable: !(opts.multicollinearNoise && blowup > 1.4),
    },
    { feature: "support_escalations_90d", weight: -0.78, stable: true },
    {
      feature: "nps_score_missing (MNAR)",
      weight: opts.dropMnarIndicator ? 0.0 : -0.68,
      stable: !opts.dropMnarIndicator,
    },
  ];

  return { bins, brierScore, rocAuc, coefficients };
}
