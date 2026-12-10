"""
Module 5: Regularized Linear Baselines, MNAR Indicators & Probability Calibration
Use Case: B2B SaaS Enterprise Renewal Probability
Dataset:  baseline_saas_renewals.csv
"""

import numpy as np
import pandas as pd
from sklearn.calibration import CalibratedClassifierCV, calibration_curve
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import brier_score_loss, log_loss, roc_auc_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

df = pd.read_csv("baseline_saas_renewals.csv")
features = [
    "arr_usd",
    "seats_purchased",
    "active_users_30d",
    "weekly_logins",
    "utilization_pct",
    "nps_score",
    "support_escalations_90d",
]

X = df[features]
y = df["renewed"].values

# --- PITFALL FIX #1: Split BEFORE ANY imputation or scaling! ---
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.25, stratify=y, random_state=42
)

# --- PITFALL FIX #2: Preserve Missing-Not-At-Random (MNAR) signal with add_indicator=True ---
# Accounts that ignore NPS surveys churn at much higher rates!
baseline_pipe = Pipeline([
    ("imputer", SimpleImputer(strategy="median", add_indicator=True)),
    ("scaler", StandardScaler()),
    ("clf", LogisticRegression(C=0.5, max_iter=1000)),  # L2 tames multicollinearity!
])

# --- PITFALL FIX #3: Wrap in CalibratedClassifierCV if probabilities drive pricing/forecasts ---
calibrated = CalibratedClassifierCV(baseline_pipe, method="isotonic", cv=5)
calibrated.fit(X_train, y_train)

probs = calibrated.predict_proba(X_test)[:, 1]
print(f"ROC-AUC:     {roc_auc_score(y_test, probs):.3f}")
print(f"Brier Score: {brier_score_loss(y_test, probs):.4f} (lower = better calibrated)")
print(f"Log Loss:    {log_loss(y_test, probs):.4f}")

# Reliability check: when the model says 70%, does it actually renew ~70% of the time?
frac_pos, mean_pred = calibration_curve(y_test, probs, n_bins=5, strategy="quantile")
print("\nCalibration Reliability Table (Predicted vs Actual Renewal Rate):")
for p_hat, actual in zip(mean_pred, frac_pos):
    print(f"  Predicted {p_hat:5.1%}  |  Actual {actual:5.1%}  (gap {actual - p_hat:+.1%})")
