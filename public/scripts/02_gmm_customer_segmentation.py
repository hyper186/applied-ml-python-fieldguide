"""
Module 2: Gaussian Mixture Models (GMM) in Python
Use Case: Soft Customer Segmentation on Messy Behavioral Data
Dataset:  gmm_customer_segments.csv
"""

import numpy as np
import pandas as pd
from sklearn.impute import SimpleImputer
from sklearn.mixture import GaussianMixture
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import FunctionTransformer, RobustScaler

df = pd.read_csv("gmm_customer_segments.csv")
feature_cols = [
    "monthly_spend_usd",
    "sessions_per_month",
    "avg_session_min",
    "support_tickets_90d",
    "days_since_last_order",
]
X_raw = df[feature_cols].copy()

# --- PITFALL FIX #1: Flag & isolate extreme whale/scraper outliers ---
# A handful of bot-like accounts will steal an entire Gaussian component!
# Use a robust IQR fence on a behavioral column (scrapers hit the site 100s of times/month)
# rather than a fixed "top 3%" cut, which assumes you already know how many outliers exist.
sess = X_raw["sessions_per_month"]
q1, q3 = sess.quantile([0.25, 0.75])
sess_fence = q3 + 3.0 * (q3 - q1)
is_whale = sess > sess_fence
print(f"Isolated {is_whale.sum()} extreme whale/scraper rows (> {sess_fence:.0f} sessions/mo) into VIP/audit bucket")
X_core = X_raw.loc[~is_whale].copy()

# --- PITFALL FIX #2: Dequantize integer counts, then log1p heavy tails + RobustScaler ---
# GMM assumes smooth, continuous features. Integer counts pile up on exact values
# (e.g. most customers have exactly 0 support tickets), and BIC will happily spend
# extra components fitting those spikes. Adding U(0, 1) jitter spreads each integer
# over its unit interval without changing the underlying information.
COUNT_COLS = ["sessions_per_month", "support_tickets_90d", "days_since_last_order"]
rng = np.random.default_rng(0)
for col in COUNT_COLS:
    X_core[col] = X_core[col] + rng.uniform(0.0, 1.0, len(X_core))

def log_skewed_cols(arr: np.ndarray) -> np.ndarray:
    out = arr.copy()
    # Columns 0 (spend), 1 (sessions), 3 (tickets), 4 (days_since_last_order) are right-skewed
    for col_idx in [0, 1, 3, 4]:
        out[:, col_idx] = np.log1p(np.maximum(0.0, out[:, col_idx]))
    return out

prep = Pipeline([
    ("imputer", SimpleImputer(strategy="median")),
    ("log_skew", FunctionTransformer(log_skewed_cols)),
    ("scaler", RobustScaler()),
])
X_scaled = prep.fit_transform(X_core.values)

# --- PITFALL FIX #3: Pick n_components and covariance_type with BIC + n_init=10 ---
results = []
for cov_type in ["spherical", "diag", "full"]:
    for k in range(2, 7):
        gmm = GaussianMixture(
            n_components=k,
            covariance_type=cov_type,
            n_init=10,          # Avoid EM local minima!
            reg_covar=1e-5,     # Prevent singular covariance matrices
            random_state=42,
        )
        gmm.fit(X_scaled)
        results.append((gmm.bic(X_scaled), k, cov_type, gmm))

results.sort(key=lambda r: r[0])
print("\nTop 5 configurations by BIC (lower = better):")
for bic, k, cov_type, _ in results[:5]:
    print(f"  K={k}, {cov_type:9s}: BIC={bic:,.1f}  (+{bic - results[0][0]:.1f})")

# Parsimony rule: a BIC gap under ~10 is not strong evidence for a more complex model,
# so take the SMALLEST K whose BIC is within 10 of the best.
best_bic = results[0][0]
contenders = [r for r in results if r[0] - best_bic < 10.0]
best_bic, best_k, best_cov, best_gmm = min(contenders, key=lambda r: (r[1], r[0]))
print(f"\nChosen GMM: K={best_k}, covariance_type='{best_cov}' (BIC={best_bic:,.1f})")

# Soft cluster probabilities (responsibilities) — key advantage over K-Means!
probs = best_gmm.predict_proba(X_scaled)
max_prob = probs.max(axis=1)
borderline = (max_prob < 0.70).mean()
print(f"Borderline customers (max cluster probability < 70%): {borderline:.1%}")

core_df = df.loc[~is_whale].copy()
core_df["cluster"] = best_gmm.predict(X_scaled)
core_df["cluster_confidence"] = max_prob.round(3)

pd.set_option("display.width", 120)
pd.set_option("display.max_columns", None)
print("\nCluster Medians (interpretable business profiles):")
print(core_df.groupby("cluster")[["monthly_spend_usd", "sessions_per_month", "avg_session_min", "days_since_last_order"]].median().round(1))
print("\nCluster sizes:", core_df["cluster"].value_counts().sort_index().to_dict())
