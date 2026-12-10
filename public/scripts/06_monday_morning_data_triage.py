"""
Module 6: The Monday-Morning 15-Minute Messy Data Triage Script
Run this on ANY new CSV before fitting your first model.
"""

import sys
import numpy as np
import pandas as pd


def triage_csv(csv_path: str, target_col: str, time_col: str | None = None):
    df = pd.read_csv(csv_path)
    print(f"=== DATA TRIAGE REPORT: {csv_path} ===")
    print(f"Shape: {df.shape[0]:,} rows x {df.shape[1]} cols")

    # 1. Duplicate rows & ID checks
    dupes = df.duplicated().sum()
    print(f"Exact duplicate rows: {dupes}")

    # 2. Target distribution & imbalance
    if target_col in df.columns:
        vc = df[target_col].value_counts(dropna=False, normalize=True)
        print(f"\nTarget '{target_col}' distribution:\n{vc.round(4)}")

    # 3. Missingness audit + MNAR check against target!
    print("\nMissing values (>0%) and target-rate shift when missing:")
    for col in df.columns:
        miss = df[col].isna()
        if miss.any():
            pct = miss.mean()
            msg = f"  {col:26s}: {pct:5.1%} missing"
            if target_col in df.columns and pd.api.types.is_numeric_dtype(df[target_col]):
                y_miss = df.loc[miss, target_col].mean()
                y_pres = df.loc[~miss, target_col].mean()
                msg += f" | target mean when missing={y_miss:.3f} vs present={y_pres:.3f}"
            print(msg)

    # 4. Suspiciously high single-feature correlation (Target Leakage detector!)
    num_df = df.select_dtypes(include=[np.number])
    if target_col in num_df.columns:
        corrs = num_df.corr()[target_col].drop(target_col).abs().sort_values(ascending=False)
        print("\nTop numeric correlations with target (watch for >0.75 leakage suspects!):")
        for col, c in corrs.head(5).items():
            flag = "  <-- POSSIBLE TARGET LEAKAGE!" if c > 0.70 else ""
            print(f"  {col:26s}: |r| = {c:.3f}{flag}")

    # 5. Heavy tail / outlier check (99th percentile vs median)
    print("\nHeavy-tail & outlier check (p99 / median):")
    for col in num_df.columns:
        if col == target_col:
            continue
        med = num_df[col].median()
        p99 = num_df[col].quantile(0.99)
        if med > 0 and p99 / med > 10:
            print(f"  {col:26s}: median={med:.2f}, p99={p99:.2f} (ratio {p99/med:.1f}x -> consider log1p/clipping)")

    # 6. Time ordering check
    if time_col and time_col in df.columns:
        ts = pd.to_datetime(df[time_col])
        print(f"\nTime range: {ts.min()} -> {ts.max()} (use time-based split, NOT random shuffle!)")


if __name__ == "__main__":
    if len(sys.argv) < 3:
        print("Usage: python 06_monday_morning_data_triage.py <file.csv> <target_col> [time_col]")
        sys.exit(1)
    triage_csv(sys.argv[1], sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else None)
