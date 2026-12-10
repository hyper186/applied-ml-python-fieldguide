"""
Module 4: XGBoost on Messy, Imbalanced Tabular Data
Use Case: Real-Time Payment Fraud Detection (~2.6% Fraud Rate)
Dataset:  xgboost_fraud_transactions.csv
"""

import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.inspection import permutation_importance
from sklearn.metrics import average_precision_score, confusion_matrix, precision_recall_curve, roc_auc_score
from sklearn.preprocessing import OneHotEncoder
from xgboost import XGBClassifier

df = pd.read_csv("xgboost_fraud_transactions.csv", parse_dates=["timestamp"])
df = df.sort_values("timestamp").reset_index(drop=True)

# --- PITFALL FIX #1: Drop Target Leakage column! ---
# `chargeback_review_flag` is only populated AFTER fraud happens.
LEAKY_COLS = ["chargeback_review_flag"]
ID_COLS = ["tx_id", "timestamp", "is_fraud"]

# --- PITFALL FIX #2: Time-based split (Train / Val / Test), NEVER random shuffle! ---
# Also keep a dedicated validation slice for early stopping so Test stays untouched.
n = len(df)
train_df = df.iloc[: int(0.65 * n)]
val_df   = df.iloc[int(0.65 * n) : int(0.80 * n)]
test_df  = df.iloc[int(0.80 * n) :]

num_cols = ["amount_usd", "account_age_days", "tx_count_1h", "distance_from_home_km", "device_trust_score"]
cat_cols = ["merchant_category"]

# Notice: We do NOT median-impute `device_trust_score` for XGBoost!
# Missingness is MNAR (fraudsters strip device IDs) and XGBoost learns optimal NaN splits natively.
pre = ColumnTransformer([
    ("num", "passthrough", num_cols),
    ("cat", OneHotEncoder(handle_unknown="ignore", sparse_output=False), cat_cols),
])

X_train = pre.fit_transform(train_df[num_cols + cat_cols])
X_val   = pre.transform(val_df[num_cols + cat_cols])
X_test  = pre.transform(test_df[num_cols + cat_cols])

y_train = train_df["is_fraud"].values
y_val   = val_df["is_fraud"].values
y_test  = test_df["is_fraud"].values

neg_to_pos = (y_train == 0).sum() / max(1, (y_train == 1).sum())
print(f"Train fraud rate: {y_train.mean():.2%} | scale_pos_weight={neg_to_pos:.1f}")

model = XGBClassifier(
    n_estimators=500,
    learning_rate=0.04,
    max_depth=4,
    subsample=0.8,
    colsample_bytree=0.8,
    min_child_weight=5,
    scale_pos_weight=neg_to_pos,
    eval_metric="aucpr",           # Optimize PR-AUC, NOT raw accuracy!
    early_stopping_rounds=30,
    random_state=42,
)
model.fit(X_train, y_train, eval_set=[(X_val, y_val)], verbose=False)

# --- PITFALL FIX #3: Evaluate with PR-AUC & business-cost threshold, NOT accuracy ---
probs_test = model.predict_proba(X_test)[:, 1]
print(f"\nTest PR-AUC  (Average Precision): {average_precision_score(y_test, probs_test):.3f}")
print(f"Test ROC-AUC:                     {roc_auc_score(y_test, probs_test):.3f}")

# Tune threshold on VALIDATION set by dollar cost ($180 missed fraud vs $8 false-alarm review)
probs_val = model.predict_proba(X_val)[:, 1]
best_t, best_cost = 0.5, np.inf
for t in np.linspace(0.05, 0.95, 91):
    preds = (probs_val >= t).astype(int)
    tn, fp, fn, tp = confusion_matrix(y_val, preds).ravel()
    cost = fn * 180 + fp * 8
    if cost < best_cost:
        best_cost, best_t = cost, t

test_preds = (probs_test >= best_t).astype(int)
tn, fp, fn, tp = confusion_matrix(y_test, test_preds).ravel()
print(f"Cost-optimal threshold (from val): {best_t:.2f} -> Test TP={tp}, FP={fp}, FN={fn}, TN={tn}")

# --- PITFALL FIX #4: Use Permutation Importance on Test, not raw gain ---
perm = permutation_importance(model, X_test, y_test, scoring="average_precision", n_repeats=10, random_state=42)
feat_names = pre.get_feature_names_out()
top = np.argsort(perm.importances_mean)[::-1][:5]
print("\nTop 5 Features by Out-of-Sample Permutation Importance (PR-AUC drop):")
for idx in top:
    print(f"  {feat_names[idx]:32s}: {perm.importances_mean[idx]:+.4f}")
