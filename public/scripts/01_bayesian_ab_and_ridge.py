"""
Module 1: Bayesian Modeling in Python
Use Case: SaaS Checkout Conversion Test (Beta-Binomial) + Bayesian Ridge LTV Regression
Dataset:  bayesian_ab_checkout.csv

Run:
    pip install -r requirements.txt
    python 01_bayesian_ab_and_ridge.py
"""

import numpy as np
import pandas as pd
from scipy import stats
from sklearn.linear_model import BayesianRidge
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import Pipeline

# 1. Load the messy synthetic checkout data
df = pd.read_csv("bayesian_ab_checkout.csv")
print(f"Loaded {len(df):,} sessions")

# --- PITFALL CHECK #1: Bot traffic skewing control ---
print("\n[Diagnostic] Bot-suspected share by variant:")
print(df.groupby("variant")["bot_suspected"].mean().round(4))

# --- PITFALL CHECK #2: Traffic mix shift (Simpson's Paradox) ---
print("\n[Diagnostic] Mobile share by variant:")
print(df.groupby("variant")["device_type"].apply(lambda s: (s == "mobile").mean()).round(4))

# Clean data: filter obvious bots BEFORE computing conversion posteriors
clean = df[df["bot_suspected"] == 0].copy()

# 2. Beta-Binomial Conjugate Updating (per-segment to avoid Simpson's Paradox!)
def bayesian_ab_test(frame: pd.DataFrame, alpha_prior: float = 2.0, beta_prior: float = 18.0):
    """
    Weakly informative Beta(2, 18) prior -> centered at 10% conversion,
    equivalent to 20 pseudo-observations so data quickly dominates.
    """
    rng = np.random.default_rng(42)
    stats_out = {}
    for arm in ["control", "variant"]:
        sub = frame[frame["variant"] == arm]
        k = int(sub["converted"].sum())
        n = len(sub)
        a_post = alpha_prior + k
        b_post = beta_prior + (n - k)
        samples = rng.beta(a_post, b_post, size=100_000)
        stats_out[arm] = {
            "n": n,
            "k": k,
            "post_mean": a_post / (a_post + b_post),
            "ci_95": np.quantile(samples, [0.025, 0.975]),
            "samples": samples,
        }

    diff = stats_out["variant"]["samples"] - stats_out["control"]["samples"]
    prob_b_beats_a = float(np.mean(diff > 0))
    # Expected loss if we ship Variant and it is actually worse
    expected_loss = float(np.mean(np.maximum(0.0, -diff)))
    return stats_out, prob_b_beats_a, expected_loss

print("\n=== Pooled Result (After Removing Bots) ===")
res, p_win, exp_loss = bayesian_ab_test(clean)
print(f"Control posterior mean: {res['control']['post_mean']:.4f} (95% CI: {res['control']['ci_95'].round(4)})")
print(f"Variant posterior mean: {res['variant']['post_mean']:.4f} (95% CI: {res['variant']['ci_95'].round(4)})")
print(f"P(Variant > Control) = {p_win:.3%}, Expected Loss = {exp_loss:.5f}")

print("\n=== Stratified by Device (Catches Simpson's Paradox!) ===")
for dev in ["desktop", "mobile"]:
    _, p_seg, loss_seg = bayesian_ab_test(clean[clean["device_type"] == dev])
    print(f"  {dev:8s}: P(Variant > Control) = {p_seg:.3%}, Expected Loss = {loss_seg:.5f}")

# 3. Bayesian Linear Regression on Order Value (Predicting with Uncertainty!)
orders = clean[clean["converted"] == 1].dropna(subset=["order_value_usd"]).copy()
orders["is_variant"] = (orders["variant"] == "variant").astype(float)
orders["is_desktop"] = (orders["device_type"] == "desktop").astype(float)

X = orders[["is_variant", "is_desktop", "is_weekend", "page_load_ms"]].values
# Log-transform skewed dollar amounts before Gaussian-error regression!
y = np.log(orders["order_value_usd"].values)

pipe = Pipeline([
    ("scaler", StandardScaler()),
    ("bayes_ridge", BayesianRidge(compute_score=True)),
])
pipe.fit(X, y)

# Predict log order value WITH predictive standard deviation
mean_log, std_log = pipe.named_steps["bayes_ridge"].predict(
    pipe.named_steps["scaler"].transform(X[:3]), return_std=True
)
print("\n=== BayesianRidge Order Value Predictions (first 3 orders) ===")
for idx, (m, s) in enumerate(zip(mean_log, std_log)):
    print(f"  Order {idx+1}: median=${np.exp(m):.2f}, 95% pred interval=[${np.exp(m-1.96*s):.2f}, ${np.exp(m+1.96*s):.2f}]")
