export type ModuleId = "bayesian" | "gmm" | "gp" | "xgboost" | "baseline" | "triage";

export interface PitfallItem {
  id: string;
  title: string;
  severity: "Silent Killer" | "Production Trap" | "Classic Gotcha";
  symptom: string;
  whyItHappens: string;
  brokenCode: string;
  fixedCode: string;
  sanityCheck: string;
}

export interface CodeTab {
  label: string;
  filename: string;
  code: string;
  takeaway: string;
}

export interface CourseModule {
  id: ModuleId;
  number: string;
  shortTitle: string;
  title: string;
  subtitle: string;
  accent: "sky" | "violet" | "emerald" | "amber" | "rose" | "cyan";
  readMinutes: number;
  audioUrl: string;
  audioTitle: string;
  transcript: string;
  pythonPackages: string[];
  datasetKey?: "bayesian" | "gmm" | "gp" | "xgboost" | "baseline";
  scriptUrl: string;
  scriptName: string;
  intuition: {
    hook: string;
    plainEnglish: string[];
    reachForItWhen: string[];
    avoidItWhen: string[];
  };
  useCase: {
    scenario: string;
    businessQuestion: string;
    dataReality: string;
  };
  codeTabs: CodeTab[];
  pitfalls: PitfallItem[];
}

export const COURSE_INTRO_AUDIO = {
  audioUrl: "/audio/intro.mp3",
  title: "Course Kickoff: Why Messy Data Breaks Textbook ML",
  transcript:
    "Welcome to the Field Guide to Applied Machine Learning in Python. Most courses hand you spotless toy datasets and spend hours on abstract proofs. Real life never works like that. On the job, you get skewed dollar amounts, bots skewing your experiments, missing sensor readings, and leaky columns that make a broken model look like a miracle. In this interactive course, we keep theory brief and jump straight into Python code, synthetic messy datasets, live bug toggles, and the exact pitfalls that trip up production models. Pick any module below and start breaking things.",
};

export const COURSE_MODULES: CourseModule[] = [
  {
    id: "bayesian",
    number: "01",
    shortTitle: "Bayesian Models",
    title: "Bayesian Models: Decisions Under Uncertainty",
    subtitle: "Beta-Binomial A/B Testing & Bayesian Ridge Regression in Python",
    accent: "sky",
    readMinutes: 12,
    audioUrl: "/audio/bayesian.mp3",
    audioTitle: "Audio Walkthrough: Bayesian Updating & Experiment Traps",
    transcript:
      "Bayesian modeling is your best friend when sample sizes are small and uncertainty matters. Instead of outputting a single brittle number, a Bayesian model combines what you already know, called your prior, with incoming data to produce a full probability distribution of plausible answers. In our checkout experiment example, you can ask directly: what is the probability that the new page actually beats the old one, and what is our expected loss if we ship it? Watch out for three real-world traps: stubborn priors that drown out fresh evidence, bot bursts that silently poison one arm, and shifting mobile versus desktop traffic creating Simpson's paradox. Toggle those bugs in the lab below and watch the posterior shift.",
    pythonPackages: ["scipy.stats", "sklearn.linear_model.BayesianRidge", "numpy", "pandas"],
    datasetKey: "bayesian",
    scriptUrl: "/scripts/01_bayesian_ab_and_ridge.py",
    scriptName: "01_bayesian_ab_and_ridge.py",
    intuition: {
      hook: "Instead of a single point estimate ('11.4% conversion'), get a probability curve of plausible values — and answer the exact business question: 'What is the chance B beats A?'",
      plainEnglish: [
        "Every Bayesian model starts with a Prior (your reasonable baseline belief before seeing today's data — e.g., checkout conversion is usually around 8%–15%, not 95%). As real rows arrive, Bayes' rule blends the Prior with the Data to form a Posterior distribution.",
        "When you only have 40 visitors, the Posterior stays wide and humble, preventing you from overreacting to luck. When you have 4,000 visitors, the Data overwhelms the Prior and the curve tightens.",
        "For regression problems (like predicting customer order value), scikit-learn's BayesianRidge gives you both a prediction AND a predictive standard deviation (return_std=True) with zero MCMC boilerplate.",
      ],
      reachForItWhen: [
        "Sample sizes are small (new product launch, B2B deals, rare cohorts)",
        "Stakeholders want 'P(Variant > Control)' or 'expected dollar downside' instead of cryptic p-values",
        "You have genuine domain knowledge (e.g., historical conversion rates) to stabilize noisy early estimates",
      ],
      avoidItWhen: [
        "You have 500,000 tabular rows with complex feature interactions (use XGBoost)",
        "You are guessing a strong, narrow prior just to confirm what leadership already wants",
      ],
    },
    useCase: {
      scenario: "SaaS Checkout Redesign Experiment & Order Value Estimation",
      businessQuestion:
        "Did our redesigned checkout increase conversion rate — and if we ship it today, what is our expected conversion loss if we're wrong?",
      dataReality:
        "1,200 sessions with two sneaky real-world flaws baked in: a 5.5% bot traffic burst hitting Control with 0% conversion, plus a Week 2 mobile traffic shift that creates Simpson's Paradox.",
    },
    codeTabs: [
      {
        label: "1. Triage & Clean",
        filename: "01_triage.py",
        takeaway: "Always check traffic balance and bot artifacts BEFORE computing posteriors — Bayes cannot fix corrupted inputs.",
        code: `import pandas as pd

df = pd.read_csv("bayesian_ab_checkout.csv")

# 1. Check for unequal bot contamination across arms
print(df.groupby("variant")["bot_suspected"].mean().round(4))
# Output: control 0.062 | variant 0.011  <-- Control is poisoned by bots!

# 2. Check for device-mix shift (Simpson's Paradox detector)
print(df.groupby("variant")["device_type"].value_counts(normalize=True).unstack().round(3))

# Filter known bots BEFORE modeling
clean = df[df["bot_suspected"] == 0].copy()`,
      },
      {
        label: "2. Beta-Binomial A/B",
        filename: "02_beta_binomial.py",
        takeaway: "Use a weakly informative prior like Beta(2, 18) (~10% mean, weight of 20 users) and sample from the posterior with NumPy.",
        code: `import numpy as np

def bayesian_ab(frame, alpha_prior=2.0, beta_prior=18.0):
    rng = np.random.default_rng(42)
    draws = {}
    for arm in ["control", "variant"]:
        sub = frame[frame["variant"] == arm]
        k = int(sub["converted"].sum())
        n = len(sub)
        # Conjugate update: just add successes to alpha, failures to beta!
        draws[arm] = rng.beta(alpha_prior + k, beta_prior + (n - k), size=100_000)

    diff = draws["variant"] - draws["control"]
    prob_win = float(np.mean(diff > 0))
    # Expected loss = average downside if Variant is actually worse
    expected_loss = float(np.mean(np.maximum(0.0, -diff)))
    return prob_win, expected_loss

# Run stratified by device so mobile/desktop mix shifts can't fool you!
for dev in ["desktop", "mobile"]:
    p_win, loss = bayesian_ab(clean[clean["device_type"] == dev])
    print(f"{dev:8s} -> P(Variant > Control) = {p_win:.1%}, Expected Loss = {loss:.4f}")`,
      },
      {
        label: "3. BayesianRidge LTV",
        filename: "03_bayesian_ridge.py",
        takeaway: "Log-transform heavy-tailed dollar targets before fitting BayesianRidge, then call predict(..., return_std=True) for uncertainty intervals.",
        code: `import numpy as np
from sklearn.linear_model import BayesianRidge
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

orders = clean[clean["converted"] == 1].dropna(subset=["order_value_usd"]).copy()
orders["is_variant"] = (orders["variant"] == "variant").astype(float)
orders["is_desktop"] = (orders["device_type"] == "desktop").astype(float)

X = orders[["is_variant", "is_desktop", "is_weekend", "page_load_ms"]].values
y_log = np.log(orders["order_value_usd"].values)  # Tame right-skewed dollars

pipe = Pipeline([
    ("scaler", StandardScaler()),
    ("model", BayesianRidge(compute_score=True)),
])
pipe.fit(X, y_log)

# Predict with 95% predictive intervals
X_new_scaled = pipe.named_steps["scaler"].transform(X[:3])
mu, std = pipe.named_steps["model"].predict(X_new_scaled, return_std=True)
for i, (m, s) in enumerate(zip(mu, std)):
    print(f"Order {i+1}: median=\${np.exp(m):.2f}, 95% range=[\${np.exp(m-1.96*s):.2f}, \${np.exp(m+1.96*s):.2f}]")`,
      },
    ],
    pitfalls: [
      {
        id: "bayes-stubborn-prior",
        title: "Stubborn Priors Drowning Out Real Evidence",
        severity: "Classic Gotcha",
        symptom:
          "Your new feature has 120 visitors and 8% conversion, yet your Bayesian dashboard confidently claims conversion is 19%.",
        whyItHappens:
          "Setting Beta(80, 320) injects 400 fake 'pseudo-visitors' into your math. With only 120 real users, your prior outvotes reality 3-to-1.",
        brokenCode: `# BAD: 400 pseudo-observations lock the posterior to an outdated belief
alpha_prior, beta_prior = 88, 312
a_post = alpha_prior + k_real
b_post = beta_prior + (n_real - k_real)`,
        fixedCode: `# GOOD: Weakly informative prior (equivalent to ~20 users)
# Stabilizes day-1 noise but lets real data win quickly
alpha_prior, beta_prior = 2.0, 18.0
a_post = alpha_prior + k_real
b_post = beta_prior + (n_real - k_real)`,
        sanityCheck:
          "Always run a prior sensitivity check: re-run with a flat Beta(1, 1) prior. If your decision flips completely, you don't have enough real data yet.",
      },
      {
        id: "bayes-simpsons",
        title: "Simpson's Paradox & Bot Skew Between Arms",
        severity: "Silent Killer",
        symptom:
          "Pooled conversion says Variant is losing (or wildly winning), even though Variant actually beats Control on BOTH mobile and desktop separately.",
        whyItHappens:
          "Bots disproportionately crawl one URL, or a marketing campaign sends cheaper mobile traffic to one arm mid-week. Pooling mixes unequal traffic proportions.",
        brokenCode: `# BAD: Blindly pooling all rows together
k_c = df[df.variant == "control"]["converted"].sum()
k_v = df[df.variant == "variant"]["converted"].sum()`,
        fixedCode: `# GOOD: Audit SRM (Sample Ratio Mismatch), drop bots, stratify by segment
clean = df[df["bot_suspected"] == 0]
for device, grp in clean.groupby("device_type"):
    p_win, loss = bayesian_ab(grp)
    print(device, round(p_win, 3), round(loss, 5))`,
        sanityCheck:
          "Check arm traffic balance by day and device (Sample Ratio Mismatch). If arm split isn't ~50/50 inside every major slice, stop and investigate telemetry first.",
      },
      {
        id: "bayes-peeking",
        title: "Stopping on Day 1 After 40 Users ('Early Victory')",
        severity: "Production Trap",
        symptom:
          "P(B > A) hits 94% on Tuesday morning after 45 visitors, you ship immediately, and the lift vanishes next week.",
        whyItHappens:
          "Bayesian updating handles continuous monitoring more gracefully than naive p-values ONLY if you also enforce a minimum expected-loss threshold and cover a full weekday/weekend cycle.",
        brokenCode: `# BAD: Stopping purely on P(B > A) > 0.90 with tiny n
if prob_variant_beats_control > 0.90:
    ship_to_all_users()`,
        fixedCode: `# GOOD: Require BOTH low expected loss AND full weekly cycle + min sample
if (n_per_arm >= 400 and days_elapsed >= 7
        and prob_win >= 0.95 and expected_loss < 0.002):
    ship_to_all_users()`,
        sanityCheck:
          "Never call a test before covering at least 1 full week (weekday + weekend behavior) and confirming expected_loss is below your business tolerance.",
      },
    ],
  },
  {
    id: "gmm",
    number: "02",
    shortTitle: "Gaussian Mixtures",
    title: "Gaussian Mixture Models: Soft Customer Segmentation",
    subtitle: "Overlapping Elliptical Clusters, BIC Selection & Outlier Immunity",
    accent: "violet",
    readMinutes: 13,
    audioUrl: "/audio/gmm.mp3",
    audioTitle: "Audio Walkthrough: Why GMM Beats K-Means (and How Messy Data Breaks It)",
    transcript:
      "When you segment real customers, groups are rarely neat, separate circles. One customer might be seventy percent steady subscriber and thirty percent power buyer. That is why Gaussian Mixture Models beat K-Means: they fit overlapping, tilted ellipses and output soft probabilities for every user. In Python, scikit-learn's GaussianMixture makes this easy, but messy data will wreck it fast. Unscaled dollar columns swamp visit counts, skewed spend stretches the bell curves, and just a handful of extreme whale outliers will hijack an entire cluster. Before fitting, clip or isolate extreme outliers, apply log1p to heavy-tailed money columns, scale robustly, and let BIC pick your component count across multiple random restarts.",
    pythonPackages: ["sklearn.mixture.GaussianMixture", "RobustScaler", "SimpleImputer", "pandas"],
    datasetKey: "gmm",
    scriptUrl: "/scripts/02_gmm_customer_segmentation.py",
    scriptName: "02_gmm_customer_segmentation.py",
    intuition: {
      hook: "K-Means forces every cluster into a rigid circle and forces every user into 1 hard bucket. GMM fits tilted, overlapping bell-curve ellipses and tells you 'this user is 68% Subscriber, 32% Power Buyer.'",
      plainEnglish: [
        "A Gaussian Mixture Model assumes your dataset was generated by K overlapping multivariate Gaussian (normal) distributions — each with its own center (mean), shape/tilt (covariance matrix), and share of customers (mixing weight).",
        "Python fits a GMM using Expectation-Maximization (EM): it alternates between guessing each point's cluster probabilities (E-step) and refitting each ellipse to match those weighted points (M-step).",
        "Because every point gets soft probabilities via predict_proba(), you can spot borderline customers (confidence < 70%) instead of treating a shaky assignment as gospel.",
      ],
      reachForItWhen: [
        "Customer spend, session count, and duration are correlated (forming diagonal ellipses, not spheres)",
        "You want soft membership probabilities or density-based anomaly scores (score_samples())",
        "You need a principled statistical score (BIC) to choose K instead of eyeballing an elbow plot",
      ],
      avoidItWhen: [
        "You have 50+ high-dimensional sparse columns (full covariance matrices explode in parameters: O(K * D^2))",
        "Clusters are non-convex crescent/ring shapes (use HDBSCAN instead)",
      ],
    },
    useCase: {
      scenario: "SaaS & E-Commerce Customer Persona Discovery",
      businessQuestion:
        "What natural behavioral tiers exist in our 900 customers — and which accounts sit on the boundary between 'Steady Subscriber' and 'Power Buyer'?",
      dataReality:
        "900 rows with 3 realistic headaches: 6% missing avg_session_min from an iOS SDK drop, monthly spend spanning $12 to $12,500 (log-normal skew), and 3% extreme whale/scraper outliers.",
    },
    codeTabs: [
      {
        label: "1. Isolate Whales & Log-Scale",
        filename: "01_prep_gmm.py",
        takeaway: "GMM assumes each cluster looks roughly Gaussian. Fence off extreme whales first, jitter integer counts so their spikes don't become fake clusters, and log-transform heavy tails.",
        code: `import numpy as np
import pandas as pd
from sklearn.impute import SimpleImputer
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import FunctionTransformer, RobustScaler

df = pd.read_csv("gmm_customer_segments.csv")
cols = ["monthly_spend_usd", "sessions_per_month", "avg_session_min",
        "support_tickets_90d", "days_since_last_order"]
X = df[cols].copy()

# 1. Fence off whale/scraper accounts BEFORE fitting Gaussians (robust IQR rule)
q1, q3 = X["sessions_per_month"].quantile([0.25, 0.75])
whale_mask = X["sessions_per_month"] > q3 + 3.0 * (q3 - q1)
X_core = X.loc[~whale_mask].copy()

# 2. Dequantize integer counts: most customers have EXACTLY 0 tickets, and GMM
#    will waste components fitting those spikes. U(0,1) jitter smooths them out.
rng = np.random.default_rng(0)
for c in ["sessions_per_month", "support_tickets_90d", "days_since_last_order"]:
    X_core[c] = X_core[c] + rng.uniform(0.0, 1.0, len(X_core))

# 3. Impute missing SDK rows, log1p skewed columns, and scale robustly
def log_skewed(arr):
    out = arr.copy()
    for idx in [0, 1, 3, 4]:  # spend, sessions, tickets, recency
        out[:, idx] = np.log1p(np.maximum(0.0, out[:, idx]))
    return out

prep = Pipeline([
    ("impute", SimpleImputer(strategy="median")),
    ("log", FunctionTransformer(log_skewed)),
    ("scale", RobustScaler()),
])
X_ready = prep.fit_transform(X_core.values)`,
      },
      {
        label: "2. Fit & Pick K with BIC",
        filename: "02_fit_bic.py",
        takeaway: "Use BIC (Bayesian Information Criterion) to penalize extra complexity, set n_init=10 so EM doesn't get trapped in a bad random start, and prefer the simplest K when BIC gaps are under ~10.",
        code: `from sklearn.mixture import GaussianMixture

results = []
for cov in ["spherical", "diag", "full"]:
    for k in range(2, 7):
        gmm = GaussianMixture(
            n_components=k,
            covariance_type=cov,
            n_init=10,        # Run 10 random restarts, keep best log-likelihood!
            reg_covar=1e-5,   # Safety floor against singular covariance matrices
            random_state=42,
        )
        gmm.fit(X_ready)
        results.append((gmm.bic(X_ready), k, cov, gmm))

lowest = min(r[0] for r in results)
# A BIC gap under ~10 isn't strong evidence for extra clusters: keep the simplest K
contenders = [r for r in results if r[0] - lowest < 10.0]
best_bic, best_k, best_cov, best_gmm = min(contenders, key=lambda r: (r[1], r[0]))
print(f"Winner: K={best_k}, covariance_type='{best_cov}', BIC={best_bic:,.1f}")  # K=3, full`,
      },
      {
        label: "3. Soft Probabilities & Profile",
        filename: "03_profile_clusters.py",
        takeaway: "Inspect cluster medians in ORIGINAL dollar/session units and flag low-confidence borderline users.",
        code: `probs = best_gmm.predict_proba(X_ready)
core_df = df.loc[~whale_mask].copy()
core_df["cluster"] = best_gmm.predict(X_ready)
core_df["confidence"] = probs.max(axis=1)

# Flag ambiguous accounts instead of forcing hard marketing emails
borderline = core_df[core_df["confidence"] < 0.70]
print(f"Borderline accounts needing soft handling: {len(borderline)} ({len(borderline)/len(core_df):.1%})")

# Always interpret segments in original human-readable units (medians resist skew)
print(core_df.groupby("cluster")[cols].median().round(1))`,
      },
    ],
    pitfalls: [
      {
        id: "gmm-outliers",
        title: "Extreme Outliers Hijacking an Entire Gaussian Component",
        severity: "Silent Killer",
        symptom:
          "You ask for K=3 customer segments, and GMM puts 97% of your customers into 2 giant mushy blobs while dedicating Cluster 3 to just 9 extreme accounts.",
        whyItHappens:
          "Gaussian tails decay exponentially fast (e^(-x^2)). A point 10 standard deviations away has near-zero likelihood under normal clusters, so EM devotes a whole component just to absorb those few outliers.",
        brokenCode: `# BAD: Feeding raw $12,000 whale/bot accounts straight into GMM
gmm = GaussianMixture(n_components=3, random_state=42)
gmm.fit(X_raw_imputed)`,
        fixedCode: `# GOOD: Isolate extreme tails first (robust IQR fence, or IsolationForest)
q1, q3 = df["sessions_per_month"].quantile([0.25, 0.75])
core_mask = df["sessions_per_month"] <= q3 + 3.0 * (q3 - q1)
gmm.fit(prep.fit_transform(df.loc[core_mask, cols]))
# Handle extreme whales in a dedicated VIP / fraud audit segment!`,
        sanityCheck:
          "Inspect gmm.weights_. If any component holds <5% of rows (e.g. 0.015), inspect those rows — you probably discovered outliers, not a real segment.",
      },
      {
        id: "gmm-unscaled-skew",
        title: "Unscaled & Un-Logged Money Columns Swamping Behavior Features",
        severity: "Production Trap",
        symptom:
          "Clusters slice purely by dollar spend while ignoring session frequency and retention completely.",
        whyItHappens:
          "Monthly spend ranges from $10 to $5,000 (variance ~1,000,000) while support tickets range 0–4. Plus, money is log-normal, not bell-shaped — raw dollars violate the Gaussian shape assumption.",
        brokenCode: `# BAD: Raw dollars + raw counts with no log transform or scaling
gmm = GaussianMixture(n_components=3, covariance_type="spherical")
gmm.fit(df[["monthly_spend_usd", "sessions_per_month"]].dropna())`,
        fixedCode: `# GOOD: log1p heavy-tailed columns + RobustScaler + full covariance
X_log = np.column_stack([np.log1p(df["monthly_spend_usd"]), np.log1p(df["sessions_per_month"])])
X_scaled = RobustScaler().fit_transform(X_log)
gmm = GaussianMixture(n_components=3, covariance_type="full", n_init=10).fit(X_scaled)`,
        sanityCheck:
          "Plot histograms of each column AFTER preprocessing. If any feature still has a single bar crammed on the left and a long tail to the right, apply np.log1p().",
      },
      {
        id: "gmm-local-minima",
        title: "Single Random Start (n_init=1) & Overfitting K",
        severity: "Classic Gotcha",
        symptom:
          "Re-running your notebook tomorrow with a different seed gives totally different business personas, or K=8 looks better on log-likelihood.",
        whyItHappens:
          "Raw log-likelihood ALWAYS increases as you add more clusters. And scikit-learn defaults to n_init=1, which frequently gets stuck in poor EM local optima.",
        brokenCode: `# BAD: Default n_init=1 and picking K by training score()
best_k = max(range(2, 10), key=lambda k: GaussianMixture(k).fit(X).score(X))`,
        fixedCode: `# GOOD: Minimize BIC (penalizes extra clusters) with n_init=10 restarts
best_k = min(
    range(2, 8),
    key=lambda k: GaussianMixture(k, covariance_type="full", n_init=10, random_state=42).fit(X).bic(X),
)`,
        sanityCheck:
          "Check cluster stability across 3 different random_state seeds (using Adjusted Rand Index). Real business segments stay stable; noise splits don't.",
      },
    ],
  },
  {
    id: "gp",
    number: "03",
    shortTitle: "Gaussian Processes",
    title: "Gaussian Processes: Curves With Honest Uncertainty Bands",
    subtitle: "Kernels, Blind-Spot Confidence Intervals & Scaling Limits in Python",
    accent: "emerald",
    readMinutes: 13,
    audioUrl: "/audio/gp.mp3",
    audioTitle: "Audio Walkthrough: GP Uncertainty Bands & The 3 Traps",
    transcript:
      "Gaussian Processes shine on smaller, expensive datasets like physical sensors, lab tests, or pricing surfaces where knowing how uncertain you are is just as critical as the prediction itself. A Gaussian Process places a smooth distribution over curves and gives you an exact ninety-five percent confidence band that stays tight near real measurements and widens automatically inside blind spots. Three traps catch almost everyone in Python. First, always add a WhiteKernel so the model does not overfit random sensor noise. Second, filter rogue sensor spikes before fitting. Third, remember that outside your observed range, a Gaussian Process quietly reverts toward its prior mean, and above a few thousand rows, cubic runtime will stall your machine.",
    pythonPackages: ["sklearn.gaussian_process", "Matern", "WhiteKernel", "StandardScaler"],
    datasetKey: "gp",
    scriptUrl: "/scripts/03_gp_sensor_uncertainty.py",
    scriptName: "03_gp_sensor_uncertainty.py",
    intuition: {
      hook: "Most ML models give you a confident-looking number even when they're totally guessing. A Gaussian Process draws an exact ±95% confidence envelope that balloons wherever you lack training data.",
      plainEnglish: [
        "Instead of committing to one rigid equation (like y = mx + b), a Gaussian Process defines a probability distribution over smooth functions using a Kernel — a similarity rule saying 'nearby inputs should have similar outputs.'",
        "The RBF kernel assumes infinitely smooth curves; the Matérn kernel (nu=1.5 or 2.5) allows realistic roughness for physical sensors and finance. Adding a WhiteKernel tells the GP that real measurements have random sensor noise.",
        "When you call gp.predict(X_new, return_std=True), points close to training data get tight error bars, while points inside missing gaps automatically get wide error bars — telling engineers exactly where to collect the next sample!",
      ],
      reachForItWhen: [
        "Small-to-medium continuous datasets (n = 30 to ~2,500 rows): sensors, hardware calibration, lab experiments, pricing curves, Bayesian Optimization",
        "Knowing WHERE the model is uncertain is essential for safety or active data collection",
      ],
      avoidItWhen: [
        "You have >5,000 rows (exact GP matrix inversion scales as O(n^3) time and O(n^2) RAM!)",
        "Data is high-dimensional categorical tabular data (use XGBoost or LightGBM with quantile loss)",
      ],
    },
    useCase: {
      scenario: "Warehouse Thermal & HVAC Power Telemetry Calibration",
      businessQuestion:
        "How much power (kW) will our facility draw across ambient temperatures — and how confident are we inside the 22°C–29°C spring weather blind spot where sensors haven't logged data yet?",
      dataReality:
        "180 irregular sensor readings with a complete observation gap between 22°C and 29°C, 4 rogue malfunctioning sensor spikes (+20 kW / -15 kW), and 3x noisier readings above 34°C.",
    },
    codeTabs: [
      {
        label: "1. Scrub Rogue Spikes",
        filename: "01_scrub_spikes.py",
        takeaway: "Standard GPs assume Gaussian noise — a single +22 kW malfunctioning sensor spike will bend the entire smooth curve nearby.",
        code: `import numpy as np
import pandas as pd

df = pd.read_csv("gp_sensor_telemetry.csv")

# Catch isolated rogue spikes via robust MAD on a rough trend.
# Detrend on EVERY known driver (temp curve AND load), or real load swings hide spikes.
t, load = df["ambient_temp_c"].values, df["load_pct"].values
A = np.column_stack([np.ones_like(t), t, t**2, load])
beta, *_ = np.linalg.lstsq(A, df["power_kw"].values, rcond=None)
residuals = df["power_kw"].values - A @ beta
mad = 1.4826 * np.median(np.abs(residuals - np.median(residuals)))

is_spike = np.abs(residuals) > 4.0 * mad
print(f"Flagged {is_spike.sum()} rogue sensor spikes for hardware inspection")
clean = df.loc[~is_spike].copy()`,
      },
      {
        label: "2. Build Kernel + Fit GP",
        filename: "02_fit_gp.py",
        takeaway: "ALWAYS pair your signal kernel (Constant * Matern) with a WhiteKernel, scale X, and set normalize_y=True.",
        code: `from sklearn.gaussian_process import GaussianProcessRegressor
from sklearn.gaussian_process.kernels import ConstantKernel, Matern, WhiteKernel
from sklearn.preprocessing import StandardScaler

scaler = StandardScaler()
X = scaler.fit_transform(clean[["ambient_temp_c", "load_pct"]].values)
y = clean["power_kw"].values

# Matérn (nu=2.5) + WhiteKernel handles realistic smoothness AND measurement noise
kernel = (
    ConstantKernel(10.0, (1e-2, 1e4))
    * Matern(length_scale=[1.0, 1.0], length_scale_bounds=(1e-2, 1e2), nu=2.5)
    + WhiteKernel(noise_level=1.0, noise_level_bounds=(1e-3, 1e2))
)

gp = GaussianProcessRegressor(
    kernel=kernel,
    normalize_y=True,       # Prevents reverting to 0 kW when extrapolating!
    n_restarts_optimizer=5, # Escapes poor hyperparameter local minima
    random_state=42,
)
gp.fit(X, y)
print("Learned kernel:", gp.kernel_)`,
      },
      {
        label: "3. Audit Gap & Extrapolation",
        filename: "03_audit_uncertainty.py",
        takeaway: "Inspect both the mean AND 1.96 * std across observed zones, blind spots, and out-of-range temperatures.",
        code: `probe_temps = [10.0, 25.5, 36.0, 55.0]  # 25.5°C = gap, 55°C = extrapolation!
probe_X = scaler.transform(np.column_stack([probe_temps, np.full(len(probe_temps), 60.0)]))

mean_kw, std_kw = gp.predict(probe_X, return_std=True)
for temp, m, s in zip(probe_temps, mean_kw, std_kw):
    print(f"Temp {temp:4.1f}°C -> {m:5.2f} kW  ± {1.96*s:4.2f} kW (95% band)")`,
      },
    ],
    pitfalls: [
      {
        id: "gp-no-whitekernel",
        title: "Forgetting WhiteKernel (Overfitting Random Sensor Noise)",
        severity: "Silent Killer",
        symptom:
          "The GP curve violently zig-zags through every noisy training dot and shrinks its length-scale near zero, creating wild predictions between points.",
        whyItHappens:
          "By default, GaussianProcessRegressor uses alpha=1e-10 — telling the math your measurements are noiseless to 10 decimal places! So the curve bends over backwards to hit every noisy speck.",
        brokenCode: `# BAD: No WhiteKernel — assumes zero sensor measurement noise!
from sklearn.gaussian_process.kernels import RBF
gp = GaussianProcessRegressor(kernel=RBF()).fit(X, y)`,
        fixedCode: `# GOOD: Explicitly model observation noise with WhiteKernel
from sklearn.gaussian_process.kernels import ConstantKernel, Matern, WhiteKernel
kernel = ConstantKernel(1.0) * Matern(nu=2.5) + WhiteKernel(noise_level=1.0)
gp = GaussianProcessRegressor(kernel=kernel, normalize_y=True, n_restarts_optimizer=5).fit(X, y)`,
        sanityCheck:
          "Always print gp.kernel_ after fitting! Check that length_scale didn't slam into its lower/upper bound and noise_level looks realistic for your sensor.",
      },
      {
        id: "gp-extrapolation",
        title: "The Extrapolation Illusion (Silent Reversion to Mean)",
        severity: "Production Trap",
        symptom:
          "At 55°C (far hotter than any training day), your power model predicts power DROPS back down toward average!",
        whyItHappens:
          "Stationary kernels like RBF and Matérn decay to 0 correlation far from training data. Without a linear trend kernel, predictions quietly snap back to y_mean (or 0 if normalize_y=False!).",
        brokenCode: `# BAD: Trusting an RBF GP 15°C outside training domain with normalize_y=False
gp = GaussianProcessRegressor(kernel=RBF() + WhiteKernel(), normalize_y=False)`,
        fixedCode: `# GOOD: Set normalize_y=True, gate on pred_std, or add a DotProduct trend kernel
mean, std = gp.predict(X_new, return_std=True)
if std[0] > 3.5:
    print("WARNING: Out-of-domain input — do not auto-execute control action!")`,
        sanityCheck:
          "In production, log pred_std alongside pred_mean and trigger an alert whenever pred_std exceeds 2× your in-domain median uncertainty.",
      },
      {
        id: "gp-cubic-wall",
        title: "Hitting the O(n³) Scaling Wall on Large Tables",
        severity: "Classic Gotcha",
        symptom:
          "Your prototype ran in 0.2 seconds on 300 rows, then froze your laptop and crashed with MemoryError when you loaded 30,000 rows.",
        whyItHappens:
          "Exact GP training builds an N × N kernel matrix (30,000² × 8 bytes = 7.2 GB RAM) and performs Cholesky decomposition costing O(n³) operations.",
        brokenCode: `# BAD: Passing 40,000 rows directly into exact scikit-learn GP
gp.fit(X_40k, y_40k)  # ~12.8 GB RAM + hours of CPU!`,
        fixedCode: `# GOOD: For n > 2,500 rows, switch to:
# Option A: Sparse/Variational GP in GPyTorch (inducing points)
# Option B: XGBoost / LightGBM Quantile Regression for prediction intervals
from xgboost import XGBRegressor
q05 = XGBRegressor(objective="reg:quantileerror", quantile_alpha=0.05).fit(X, y)
q95 = XGBRegressor(objective="reg:quantileerror", quantile_alpha=0.95).fit(X, y)`,
        sanityCheck:
          "Rule of thumb: exact scikit-learn GP for N <= 2,000; sparse GP (GPyTorch) or quantile gradient boosting above that.",
      },
    ],
  },
  {
    id: "xgboost",
    number: "04",
    shortTitle: "XGBoost (Tabular)",
    title: "XGBoost: Fraud & Churn on Messy Tabular Data",
    subtitle: "Class Imbalance, Target Leakage, Time Splits & Cost-Optimal Thresholds",
    accent: "amber",
    readMinutes: 15,
    audioUrl: "/audio/xgboost.mp3",
    audioTitle: "Audio Walkthrough: XGBoost & The 4 Tabular Production Killers",
    transcript:
      "XGBoost is the workhorse of real-world tabular machine learning: fraud detection, churn prediction, credit risk, and demand forecasting. It builds decision trees one at a time, each tree correcting the mistakes of the previous ones, and it handles nonlinear interactions and missing values natively. In our payment fraud dataset, only about two and a half percent of transactions are fraudulent. That immediately exposes four production killers: judging by raw accuracy when predicting all zeros already scores ninety-seven percent, accidentally leaving a post-event leakage column like chargeback review flag in your features, using a random split on timestamped data, and trusting raw tree gain instead of out-of-sample permutation importance.",
    pythonPackages: ["xgboost.XGBClassifier", "sklearn.metrics", "ColumnTransformer", "permutation_importance"],
    datasetKey: "xgboost",
    scriptUrl: "/scripts/04_xgboost_fraud_detection.py",
    scriptName: "04_xgboost_fraud_detection.py",
    intuition: {
      hook: "If you have structured rows and columns (SQL tables, CSVs, transactions), XGBoost is almost always the strongest practical workhorse — if you don't fool yourself with leaky features or bad splits.",
      plainEnglish: [
        "XGBoost trains a sequence of shallow decision trees (usually depth 3–6). Tree #1 makes rough predictions; Tree #2 predicts the errors of Tree #1; Tree #3 corrects the remaining errors — scaled down by a small learning_rate so it learns smoothly.",
        "Unlike linear models or GMMs, XGBoost doesn't care about feature scaling or log-transforms, and it handles missing values (NaN) natively by learning whether 'missing' should branch left or right at every split!",
        "Because XGBoost is so powerful, it will instantly exploit ANY data-pipeline bug — especially Target Leakage columns that accidentally sneak future information into training.",
      ],
      reachForItWhen: [
        "Mixed tabular data (numeric + categorical + missing values) with nonlinear interactions",
        "Fraud detection, churn prediction, lead scoring, credit risk, demand forecasting (n = 500 to millions)",
      ],
      avoidItWhen: [
        "You need smooth extrapolation beyond the min/max of training features (trees predict flat step functions outside the training range!)",
        "You only have 80 rows (deep trees will memorize noise; use Bayesian or Ridge regression)",
      ],
    },
    useCase: {
      scenario: "Real-Time Card Payment Fraud Detection",
      businessQuestion:
        "Which incoming transactions should be flagged for step-up review to minimize total dollar loss ($180 per missed fraud vs $8 per false-alarm friction)?",
      dataReality:
        "5,000 timestamped transactions with a ~2.7% fraud rate, MNAR missing device_trust_score (fraudsters strip device IDs 42% of the time!), a sneaky post-event leakage column (chargeback_review_flag), and Week 4 card-testing concept drift.",
    },
    codeTabs: [
      {
        label: "1. Time Split & Drop Leaks",
        filename: "01_time_split.py",
        takeaway: "Sort by timestamp, split into Train / Val / Test chronologically, drop post-event leakage columns, and leave NaNs intact for XGBoost!",
        code: `import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import OneHotEncoder

df = pd.read_csv("xgboost_fraud_transactions.csv", parse_dates=["timestamp"])
df = df.sort_values("timestamp").reset_index(drop=True)

# CRITICAL: Drop post-event leakage column ('chargeback_review_flag')!
num_cols = ["amount_usd", "account_age_days", "tx_count_1h",
            "distance_from_home_km", "device_trust_score"]  # Keep NaNs!
cat_cols = ["merchant_category"]

# Chronological 65% Train / 15% Val (early stopping & threshold) / 20% Untouched Test
n = len(df)
train_df = df.iloc[: int(0.65 * n)]
val_df   = df.iloc[int(0.65 * n) : int(0.80 * n)]
test_df  = df.iloc[int(0.80 * n) :]

pre = ColumnTransformer([
    ("num", "passthrough", num_cols),
    ("cat", OneHotEncoder(handle_unknown="ignore", sparse_output=False), cat_cols),
])
X_train = pre.fit_transform(train_df[num_cols + cat_cols])
X_val   = pre.transform(val_df[num_cols + cat_cols])
X_test  = pre.transform(test_df[num_cols + cat_cols])`,
      },
      {
        label: "2. Train XGBoost Safely",
        filename: "02_train_xgb.py",
        takeaway: "Use eval_metric='aucpr', scale_pos_weight, shallow max_depth (3–5), and early_stopping_rounds on VALIDATION (never Test).",
        code: `from xgboost import XGBClassifier

y_train = train_df["is_fraud"].values
y_val   = val_df["is_fraud"].values
y_test  = test_df["is_fraud"].values

neg_to_pos = (y_train == 0).sum() / max(1, (y_train == 1).sum())

model = XGBClassifier(
    n_estimators=500,
    learning_rate=0.04,
    max_depth=4,                  # Keep trees shallow to prevent memorizing noise
    subsample=0.8,
    colsample_bytree=0.8,
    min_child_weight=5,
    scale_pos_weight=neg_to_pos,  # Balance gradient weight for rare ~2.7% fraud
    eval_metric="aucpr",          # Precision-Recall AUC beats accuracy on rare events
    early_stopping_rounds=30,
    random_state=42,
)
model.fit(X_train, y_train, eval_set=[(X_val, y_val)], verbose=False)`,
      },
      {
        label: "3. Cost Threshold & Audit",
        filename: "03_evaluate_cost.py",
        takeaway: "Never blindly use threshold 0.50! Pick the threshold on Validation using real business dollar costs, and verify feature importance via Permutation Importance.",
        code: `import numpy as np
from sklearn.inspection import permutation_importance
from sklearn.metrics import average_precision_score, confusion_matrix

probs_val  = model.predict_proba(X_val)[:, 1]
probs_test = model.predict_proba(X_test)[:, 1]
print(f"Honest Test PR-AUC: {average_precision_score(y_test, probs_test):.3f}")

# Tune decision threshold on VALIDATION for $180 missed fraud vs $8 review cost
best_t = min(
    np.linspace(0.05, 0.95, 91),
    key=lambda t: (lambda tn, fp, fn, tp: fn * 180 + fp * 8)(
        *confusion_matrix(y_val, (probs_val >= t).astype(int)).ravel()
    ),
)
tn, fp, fn, tp = confusion_matrix(y_test, (probs_test >= best_t).astype(int)).ravel()
print(f"Threshold {best_t:.2f} -> Caught {tp}/{tp+fn} frauds, {fp} false alarms, cost=\${fn*180 + fp*8:,}")

# Out-of-sample permutation importance catches noisy features that raw gain overrates
perm = permutation_importance(model, X_test, y_test, scoring="average_precision", n_repeats=10, random_state=42)`,
      },
    ],
    pitfalls: [
      {
        id: "xgb-target-leakage",
        title: "Target Leakage ('0.99 AUC in Jupyter, 0.52 in Production')",
        severity: "Silent Killer",
        symptom:
          "Your first XGBoost model hits a breathtaking 0.994 ROC-AUC in 3 seconds — and one feature dominates 70%+ of total importance.",
        whyItHappens:
          "A column in the warehouse (like chargeback_review_flag, account_closed_reason, or refund_issued_at) was written AFTER the fraud occurred. At real-time checkout, that column is always empty or 0.",
        brokenCode: `# BAD: Dumping all columns from the SQL warehouse straight into X
X = df.drop(columns=["tx_id", "timestamp", "is_fraud"])
# Oops! 'chargeback_review_flag' is still inside X!`,
        fixedCode: `# GOOD: Explicitly whitelist ONLY features guaranteed to exist AT decision time
AT_CHECKOUT_FEATURES = [
    "amount_usd", "account_age_days", "tx_count_1h",
    "distance_from_home_km", "device_trust_score", "merchant_category",
]
X = df[AT_CHECKOUT_FEATURES]`,
        sanityCheck:
          "Whenever AUC jumps above ~0.95 on messy human behavior, be suspicious first, not celebratory. Audit the top 3 features and ask: 'Does this exact value exist 10 milliseconds before the event?'",
      },
      {
        id: "xgb-accuracy-paradox",
        title: "The Accuracy Paradox on Imbalanced Data",
        severity: "Production Trap",
        symptom:
          "Your team celebrates '97.3% accuracy' — while the model catches literally zero fraudulent transactions.",
        whyItHappens:
          "When only ~2.7% of rows are positive, a dumb classifier that outputs 0 every single time scores 97.3% accuracy! Even ROC-AUC can look deceptively rosy (~0.90) while Precision is terrible.",
        brokenCode: `# BAD: Checking accuracy at default 0.50 threshold
from sklearn.metrics import accuracy_score
print("Accuracy:", accuracy_score(y_test, model.predict(X_test)))  # 0.973!`,
        fixedCode: `# GOOD: Track PR-AUC (Average Precision) + cost-weighted threshold
from sklearn.metrics import average_precision_score, precision_recall_curve
probs = model.predict_proba(X_test)[:, 1]
print("PR-AUC:", average_precision_score(y_test, probs))
# Pick threshold from cost matrix ($180 FN vs $8 FP) on Validation set`,
        sanityCheck:
          "Compare your model's PR-AUC against the baseline positive rate (~0.027). Also compute dollar cost against a 'flag nothing' baseline.",
      },
      {
        id: "xgb-time-leakage",
        title: "Random Train/Test Split on Timestamped Data (Hiding Drift)",
        severity: "Silent Killer",
        symptom:
          "Offline CV looks great, but Week 4 production catches less than half the new card-testing fraud pattern.",
        whyItHappens:
          "train_test_split(..., shuffle=True) lets trees peek at fraudsters from Tuesday to predict Monday, hiding temporal concept drift completely.",
        brokenCode: `# BAD: Shuffling timestamped transactions across time
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, shuffle=True)`,
        fixedCode: `# GOOD: Chronological split + TimeSeriesSplit for cross-validation
df = df.sort_values("timestamp")
cutoff_val = int(len(df) * 0.65)
cutoff_test = int(len(df) * 0.80)
train, val, test = df.iloc[:cutoff_val], df.iloc[cutoff_val:cutoff_test], df.iloc[cutoff_test:]`,
        sanityCheck:
          "If your table has a timestamp column, ALWAYS test on the most recent future slice — never a random subset of the past.",
      },
      {
        id: "xgb-early-stopping-test",
        title: "Early Stopping on Test Set & Misleading Raw Gain Importance",
        severity: "Classic Gotcha",
        symptom:
          "Your reported Test AUC is subtly inflated, and a high-cardinality ID/category shows up as #2 most important even though it hurts generalization.",
        whyItHappens:
          "Passing eval_set=[(X_test, y_test)] leaks test performance into n_estimators. And raw tree split counts/gain favor continuous or high-cardinality noise columns.",
        brokenCode: `# BAD: Early stopping on X_test and trusting model.feature_importances_
model.fit(X_train, y_train, eval_set=[(X_test, y_test)])
print(model.feature_importances_)`,
        fixedCode: `# GOOD: Early stop on X_val; measure importance with permutation_importance on X_test
model.fit(X_train, y_train, eval_set=[(X_val, y_val)])
perm = permutation_importance(model, X_test, y_test, scoring="average_precision", n_repeats=10)`,
        sanityCheck:
          "If a feature has high training gain but <= 0 out-of-sample permutation importance, drop it — it's memorizing noise.",
      },
    ],
  },
  {
    id: "baseline",
    number: "05",
    shortTitle: "Baselines & Calibration",
    title: "Regularized Baselines, MNAR Signals & Probability Calibration",
    subtitle: "Scikit-Learn Pipelines, Ridge/Logistic L2 & Honest Probabilities",
    accent: "rose",
    readMinutes: 12,
    audioUrl: "/audio/baseline.mp3",
    audioTitle: "Audio Walkthrough: Why Strong Baselines & Calibration Beat Blind Complexity",
    transcript:
      "Before you reach for deep learning or a five-hundred-tree ensemble, always build a disciplined regularized linear or logistic baseline inside a scikit-learn Pipeline. In our B2B SaaS renewal example, two subtle data bugs show up constantly in production. First, missing values are often informative: accounts that ignore NPS surveys churn at far higher rates, so blindly filling the median destroys signal unless you set add_indicator equals True. Second, strong classifiers frequently output poorly calibrated probabilities, where a predicted eighty percent renewal rate only renews fifty percent of the time. Always inspect a reliability curve, split before any scaling, and calibrate probabilities when money depends on the numbers.",
    pythonPackages: ["LogisticRegression", "SimpleImputer", "CalibratedClassifierCV", "Pipeline"],
    datasetKey: "baseline",
    scriptUrl: "/scripts/05_baseline_calibration_pipeline.py",
    scriptName: "05_baseline_calibration_pipeline.py",
    intuition: {
      hook: "A clean Logistic Regression or Ridge baseline takes 10 lines of Python, catches pipeline bugs immediately, and tells you whether XGBoost's extra complexity is actually earning its keep.",
      plainEnglish: [
        "L2 Regularization (Ridge / LogisticRegression(C=...)) gently shrinks correlated feature weights so multicollinearity (like active_users_30d vs weekly_logins) doesn't make coefficients flip signs wildly.",
        "Always wrap imputation + scaling + model inside a single scikit-learn Pipeline. That guarantees test data is NEVER leaked into your scaler's mean/std.",
        "Finally, ranking well (high ROC-AUC) is NOT the same as outputting honest probabilities! If finance multiplies your renewal probability by ARR to forecast revenue, you MUST verify calibration via a Reliability Curve and CalibratedClassifierCV.",
      ],
      reachForItWhen: [
        "First hour of EVERY modeling project — your benchmark to beat",
        "Regulated industries, pricing elasticity, or executive dashboards needing clear coefficient direction",
        "Revenue forecasting where predicted probabilities must match actual observed frequencies",
      ],
      avoidItWhen: [
        "Relationships are heavily nonlinear with complex interaction thresholds (use XGBoost, then calibrate it!)",
      ],
    },
    useCase: {
      scenario: "B2B SaaS Enterprise Renewal Forecasting",
      businessQuestion:
        "What is the calibrated renewal probability for each enterprise account so Finance can forecast expected ARR accurately?",
      dataReality:
        "1,500 B2B accounts with 20.4% missing NPS scores — where non-responders churn far more often (Missing Not At Random!) — plus 0.96 collinearity between active users and weekly logins.",
    },
    codeTabs: [
      {
        label: "1. Leak-Free Pipeline + MNAR",
        filename: "01_pipeline_mnar.py",
        takeaway: "Set SimpleImputer(strategy='median', add_indicator=True) so your linear model automatically gets a binary 'nps_score_missing' feature!",
        code: `import pandas as pd
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

df = pd.read_csv("baseline_saas_renewals.csv")
features = [
    "arr_usd", "seats_purchased", "active_users_30d",
    "weekly_logins", "utilization_pct", "nps_score", "support_escalations_90d",
]
X_train, X_test, y_train, y_test = train_test_split(
    df[features], df["renewed"], test_size=0.25, stratify=df["renewed"], random_state=42
)

# add_indicator=True appends a binary column capturing MNAR missingness!
pipe = Pipeline([
    ("imputer", SimpleImputer(strategy="median", add_indicator=True)),
    ("scaler", StandardScaler()),
    ("clf", LogisticRegression(C=0.5, max_iter=1000)),  # L2 tames multicollinearity
])`,
      },
      {
        label: "2. Calibrate Probabilities",
        filename: "02_calibrate.py",
        takeaway: "Use CalibratedClassifierCV ('sigmoid' for smaller data, 'isotonic' for >1,000 rows) and check Brier Score.",
        code: `from sklearn.calibration import CalibratedClassifierCV, calibration_curve
from sklearn.metrics import brier_score_loss, roc_auc_score

# Calibrate via cross-validation so we don't leak test labels
cal_model = CalibratedClassifierCV(pipe, method="isotonic", cv=5)
cal_model.fit(X_train, y_train)

probs = cal_model.predict_proba(X_test)[:, 1]
print(f"ROC-AUC:     {roc_auc_score(y_test, probs):.3f}")
print(f"Brier Score: {brier_score_loss(y_test, probs):.4f}  (lower is better)")`,
      },
      {
        label: "3. Reliability Audit",
        filename: "03_reliability.py",
        takeaway: "Verify that when your model predicts 70% renewal, roughly 70% of those accounts actually renew!",
        code: `frac_pos, mean_pred = calibration_curve(y_test, probs, n_bins=5, strategy="quantile")

print("Predicted Prob  |  Actual Renewal Rate  |  Error")
for p_hat, actual in zip(mean_pred, frac_pos):
    print(f"    {p_hat:6.1%}      |        {actual:6.1%}         |  {actual - p_hat:+.1%}")

# Expected ARR forecast ONLY makes sense when probabilities are calibrated!
expected_arr = (probs * X_test["arr_usd"].values).sum()
print(f"\\nForecasted Renewed ARR: \${expected_arr:,.0f}")`,
      },
    ],
    pitfalls: [
      {
        id: "base-mnar",
        title: "Destroying Signal by Blindly Imputing Missing-Not-At-Random (MNAR)",
        severity: "Silent Killer",
        symptom:
          "You fill missing NPS scores with the median (65) — and suddenly disengaged silent accounts look just as healthy as happy responders!",
        whyItHappens:
          "In real businesses, missingness is rarely random. Customers who ignore surveys, leave phone numbers blank, or strip device fingerprints behave differently from people who fill them in.",
        brokenCode: `# BAD: Blind median fill erases the fact that the customer ignored NPS!
df["nps_score"] = df["nps_score"].fillna(df["nps_score"].median())`,
        fixedCode: `# GOOD: Keep a missingness indicator alongside median imputation
SimpleImputer(strategy="median", add_indicator=True)
# Now the model learns both the imputed value AND the churn risk of non-response!`,
        sanityCheck:
          "For every column with >2% missing values, compare df.loc[col.isna(), target].mean() vs df.loc[col.notna(), target].mean(). If they differ, it's MNAR!",
      },
      {
        id: "base-calibration",
        title: "Treating Uncalibrated Model Scores as True Probabilities",
        severity: "Production Trap",
        symptom:
          "Your Finance VP multiplies predict_proba() * ARR across 400 renewals and your forecast misses reality by $1.8M, even though ROC-AUC was 0.86.",
        whyItHappens:
          "SVMs, Naive Bayes, and boosted trees trained with scale_pos_weight rank outcomes nicely (high AUC) while pushing probabilities away from true frequencies.",
        brokenCode: `# BAD: Using scale_pos_weight XGBoost probabilities directly as dollar probabilities
expected_revenue = (xgb_weighted.predict_proba(X_test)[:, 1] * arr).sum()`,
        fixedCode: `# GOOD: Calibrate with CalibratedClassifierCV and verify with calibration_curve()
cal = CalibratedClassifierCV(base_estimator, method="sigmoid", cv=5).fit(X_train, y_train)
expected_revenue = (cal.predict_proba(X_test)[:, 1] * arr).sum()`,
        sanityCheck:
          "Check mean(predicted_prob) vs mean(y_test) and inspect a 5-bin calibration_curve before multiplying any model output by dollars.",
      },
      {
        id: "base-prep-leakage",
        title: "Preprocessing Leakage (Fitting Scaler/Imputer Before Train/Test Split)",
        severity: "Classic Gotcha",
        symptom:
          "Cross-validation scores beat production by 3–5% for no obvious reason.",
        whyItHappens:
          "Calling StandardScaler().fit_transform(X) on the full dataset leaks test-set mean, variance, and imputation medians into training.",
        brokenCode: `# BAD: Scaling the entire table BEFORE splitting!
X_scaled = StandardScaler().fit_transform(X)
X_train, X_test, y_train, y_test = train_test_split(X_scaled, y)`,
        fixedCode: `# GOOD: Split FIRST, then put every transform inside a Pipeline
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.25)
pipe = Pipeline([("imputer", SimpleImputer()), ("scaler", StandardScaler()), ("clf", LogisticRegression())])
pipe.fit(X_train, y_train)`,
        sanityCheck:
          "Never call .fit() or .fit_transform() outside a Pipeline or before train_test_split. No exceptions.",
      },
    ],
  },
  {
    id: "triage",
    number: "06",
    shortTitle: "Data Triage & Selection",
    title: "Monday-Morning Data Triage & Model Selection Playbook",
    subtitle: "Your 15-Minute Python Audit Before Calling .fit() + Model Decision Matrix",
    accent: "cyan",
    readMinutes: 10,
    audioUrl: "/audio/triage.mp3",
    audioTitle: "Audio Walkthrough: The 15-Minute Monday-Morning Data Audit",
    transcript:
      "Whenever someone hands you a brand-new CSV on Monday morning, resist the urge to call dot fit in the first five minutes. Run a fifteen-minute data triage first. Check duplicate IDs, inspect class imbalance, test whether missingness correlates with your target, scan for suspiciously high single-feature correlations that scream target leakage, and verify whether rows are ordered in time. Once the data is honest, pick the simplest model that fits the job: Bayesian when data is small, Gaussian Processes for smooth uncertainty, GMMs for soft clusters, regularized baselines first, and XGBoost when tabular interactions dominate.",
    pythonPackages: ["pandas", "numpy", "scikit-learn", "xgboost"],
    scriptUrl: "/scripts/06_monday_morning_data_triage.py",
    scriptName: "06_monday_morning_data_triage.py",
    intuition: {
      hook: "90% of real-world ML failures happen BEFORE model.fit() is ever called. This 15-minute triage routine catches data bugs before they embarrass you in production.",
      plainEnglish: [
        "Treat every fresh dataset like a crime scene until proven clean: duplicate primary keys, timezone mismatches, silent sentinel values (-999 or 0 meaning missing!), and post-event leakage columns are standard in company databases.",
        "Start with a 15-minute automated audit script, lock down your validation split strategy (chronological vs grouped by user ID vs stratified), build a fast regularized baseline, and ONLY THEN upgrade to Bayesian, Gaussian, or XGBoost models where they solve a real limitation.",
      ],
      reachForItWhen: [
        "Literally EVERY time you receive a new CSV, Parquet file, or SQL extract",
        "Reviewing a teammate's model that looks 'suspiciously accurate' before shipping to production",
      ],
      avoidItWhen: [
        "Never skip triage — even a 5-minute check saves days of debugging phantom lift.",
      ],
    },
    useCase: {
      scenario: "Fresh Company Data Dump — Zero Documentation",
      businessQuestion:
        "What hidden landmines are inside this CSV, how should I split train vs test, and which Python model family should I reach for first?",
      dataReality:
        "Use the interactive Model Selector & Data Triage Checklist below, and download our standalone Python audit script to run on any CSV in seconds.",
    },
    codeTabs: [
      {
        label: "1. 15-Min Triage Script",
        filename: "06_monday_morning_data_triage.py",
        takeaway: "Run this single script on any CSV to immediately surface duplicates, imbalance, MNAR missingness, leakage suspects, and extreme heavy tails.",
        code: `import numpy as np
import pandas as pd

def triage_csv(path: str, target: str):
    df = pd.read_csv(path)
    print(f"Shape: {df.shape} | Exact duplicates: {df.duplicated().sum()}")
    print("Target distribution:\\n", df[target].value_counts(dropna=False, normalize=True).round(4))

    # 1. MNAR Missingness Check: does target shift when column is NaN?
    for col in df.columns:
        miss = df[col].isna()
        if miss.any():
            print(f"  MISSING {col}: {miss.mean():.1%} | "
                  f"y(miss)={df.loc[miss, target].mean():.3f} vs y(present)={df.loc[~miss, target].mean():.3f}")

    # 2. Target Leakage Red Flag: single numeric |r| > 0.70
    num = df.select_dtypes(include=[np.number])
    corrs = num.corr()[target].drop(target).abs().sort_values(ascending=False)
    for col, r in corrs.head(5).items():
        flag = " <-- AUDIT FOR LEAKAGE!" if r > 0.70 else ""
        print(f"  CORR    {col}: |r|={r:.3f}{flag}")

    # 3. Heavy-tail / outlier detector (p99 / median > 10x)
    for col in num.columns:
        med, p99 = num[col].median(), num[col].quantile(0.99)
        if med > 0 and p99 / med > 10:
            print(f"  SKEWED  {col}: p99/median = {p99/med:.1f}x -> log1p or clip!")`,
      },
      {
        label: "2. Group / Entity Split",
        filename: "02_group_split.py",
        takeaway: "If the same user_id appears in 10 rows, a random split leaks that user into both Train and Test! Use GroupKFold or GroupShuffleSplit.",
        code: `from sklearn.model_selection import GroupShuffleSplit

# Prevent the same customer_id from appearing in BOTH train and test!
gss = GroupShuffleSplit(n_splits=1, test_size=0.2, random_state=42)
train_idx, test_idx = next(gss.split(df, df["target"], groups=df["customer_id"]))

train_df = df.iloc[train_idx]
test_df  = df.iloc[test_idx]
assert set(train_df["customer_id"]).isdisjoint(set(test_df["customer_id"]))`,
      },
      {
        label: "3. Model Comparison Harness",
        filename: "03_compare_models.py",
        takeaway: "Always benchmark your fancy model against a regularized baseline on the EXACT same split and business metric.",
        code: `from sklearn.dummy import DummyClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import average_precision_score
from xgboost import XGBClassifier

models = {
    "Dummy (Always Majority)": DummyClassifier(strategy="most_frequent"),
    "Logistic Baseline (L2)":  baseline_pipeline,
    "XGBoost (Tuned)":         xgb_model,
}
for name, m in models.items():
    m.fit(X_train, y_train)
    probs = m.predict_proba(X_test)[:, 1]
    print(f"{name:26s} | Test PR-AUC = {average_precision_score(y_test, probs):.3f}")`,
      },
    ],
    pitfalls: [
      {
        id: "triage-sentinel",
        title: "Hidden Sentinel Missing Values (-999, 0, 'N/A', 1970-01-01)",
        severity: "Silent Killer",
        symptom:
          "df.isna().sum() reports ZERO missing values — yet age has a massive spike at -1 and income has 400 rows at 999999.",
        whyItHappens:
          "Legacy SQL databases and upstream APIs often encode 'unknown' as -1, 0, 9999, or Unix epoch 1970-01-01 instead of NULL.",
        brokenCode: `# BAD: Assuming zero NaNs means clean data
assert df.isna().sum().sum() == 0`,
        fixedCode: `# GOOD: Inspect min/max/top-values and explicitly convert sentinels to np.nan
print(df.describe(percentiles=[0.01, 0.05, 0.5, 0.95, 0.99]).T[["min", "1%", "50%", "99%", "max"]])
df["age"] = df["age"].replace({-1: np.nan, 0: np.nan, 999: np.nan})`,
        sanityCheck:
          "Always inspect min, 1%, 50%, 99%, max AND value_counts().head(5) for every numeric column to catch fake zeros and sentinels.",
      },
      {
        id: "triage-entity-leak",
        title: "Entity Leakage (Same User or Device in Both Train and Test)",
        severity: "Production Trap",
        symptom:
          "Your churn/medical/fraud model scores 0.94 in cross-validation, then drops to 0.72 on brand-new customers.",
        whyItHappens:
          "Multiple rows belong to the same user_id, patient_id, or store_id. A standard random split lets the tree memorize that user's quirks in Train and 'predict' them again in Test.",
        brokenCode: `# BAD: Standard KFold on multi-row-per-user data
from sklearn.model_selection import KFold
cv = KFold(n_splits=5, shuffle=True)`,
        fixedCode: `# GOOD: Keep every user's rows strictly in either Train OR Test
from sklearn.model_selection import StratifiedGroupKFold
cv = StratifiedGroupKFold(n_splits=5)
# cv.split(X, y, groups=df["customer_id"])`,
        sanityCheck:
          "Check df['user_id'].nunique() < len(df). If rows repeat per entity, ALWAYS use Group splits!",
      },
    ],
  },
];
