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
# A single $12k outlier will steal an entire Gaussian component!
spend_cap = X_raw["monthly_spend_usd"].quantile(0.97)
is_whale = X_raw["monthly_spend_usd"] > spend_cap
print(f"Isolated {is_whale.sum()} extreme whale/scraper rows (> ${spend_cap:,.0f}/mo) into VIP/audit bucket")
X_core = X_raw.loc[~is_whale].copy()

# --- PITFALL FIX #2: Log-transform heavy-tailed monetary/count features + RobustScaler ---
def log_skewed_cols(arr: np.ndarray) -> np.ndarray:
    out = arr.copy()
    # Columns 0 (spend), 1 (sessions), 4 (days_since_last_order) are right-skewed
    for col_idx in [0, 1, 4]:
        out[:, col_idx] = np.log1p(np.maximum(0.0, out[:, col_idx]))
    return out

prep = Pipeline([
    ("imputer", SimpleImputer(strategy="median")),
    ("log_skew", FunctionTransformer(log_skewed_cols)),
    ("scaler", RobustScaler()),
])
X_scaled = prep.fit_transform(X_core.values)

# --- PITFALL FIX #3: Pick n_components and covariance_type with BIC + n_init=10 ---
best_bic = np.inf
best_cfg = None
best_gmm = None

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
        bic = gmm.bic(X_scaled)
        if bic < best_bic:
            best_bic = bic
            best_cfg = (k, cov_type)
            best_gmm = gmm

print(f"\nBest GMM by BIC: K={best_cfg[0]}, covariance_type='{best_cfg[1]}' (BIC={best_bic:,.1f})")

# Soft cluster probabilities (responsibilities) — key advantage over K-Means!
probs = best_gmm.predict_proba(X_scaled)
max_prob = probs.max(axis=1)
borderline = (max_prob < 0.70).mean()
print(f"Borderline customers (max cluster probability < 70%): {borderline:.1%}")

core_df = df.loc[~is_whale].copy()
core_df["cluster"] = best_gmm.predict(X_scaled)
core_df["cluster_confidence"] = max_prob.round(3)

print("\nCluster Medians (interpretable business profiles):")
print(core_df.groupby("cluster")[["monthly_spend_usd", "sessions_per_month", "avg_session_min", "days_since_last_order"]].median().round(1))
