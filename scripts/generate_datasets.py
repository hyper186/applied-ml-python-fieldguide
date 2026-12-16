#!/usr/bin/env python3
"""
Generate realistic, intentionally messy synthetic CSV datasets for the
Applied Machine Learning in Python interactive course.

Every dataset includes authentic real-world quirks (outliers, MNAR missingness,
target leakage columns, class imbalance, temporal drift, sensor gaps) so learners
can practice catching and fixing them in Python.
"""

import csv
import datetime
import json
import math
import os
import random

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_DIR = os.path.join(ROOT, "public", "data")
SRC_DATA_DIR = os.path.join(ROOT, "src", "data")
os.makedirs(DATA_DIR, exist_ok=True)
os.makedirs(SRC_DATA_DIR, exist_ok=True)


def clamp(v, lo, hi):
    return max(lo, min(hi, v))


def write_csv(filename, fieldnames, rows):
    path = os.path.join(DATA_DIR, filename)
    with open(path, "w", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(rows)
    return path


def summarize_dataset(name, filename, fieldnames, rows, anomalies):
    total = len(rows)
    missing_cells = 0
    missing_by_col = {}
    for col in fieldnames:
        miss = sum(1 for r in rows if r[col] == "" or r[col] is None)
        if miss > 0:
            missing_by_col[col] = round(100.0 * miss / total, 1)
            missing_cells += miss

    return {
        "id": name,
        "filename": filename,
        "downloadUrl": f"/data/{filename}",
        "rowCount": total,
        "columnCount": len(fieldnames),
        "columns": fieldnames,
        "missingByColumn": missing_by_col,
        "anomalies": anomalies,
        "previewRows": rows[:8],
    }


def gen_bayesian_ab():
    rng = random.Random(42)
    rows = []
    start = datetime.datetime(2026, 1, 5, 8, 0, 0)
    bot_count = 0
    for i in range(1200):
        day_offset = i // 85
        dt = start + datetime.timedelta(days=day_offset, minutes=rng.randint(0, 1439))
        is_weekend = 1 if dt.weekday() >= 5 else 0
        # Variant gets slightly more mobile traffic on week 2 (Simpson's paradox seed!)
        variant = "variant" if rng.random() < 0.5 else "control"
        mobile_prob = 0.62 if (variant == "variant" and day_offset >= 7) else 0.45
        device = "mobile" if rng.random() < mobile_prob else "desktop"

        # 3.5% bot burst mostly hitting control with 0% real conversion
        is_bot = 1 if (variant == "control" and rng.random() < 0.055) or rng.random() < 0.01 else 0
        if is_bot:
            bot_count += 1

        # True underlying conversion rates: desktop higher than mobile; variant +1.8% lift
        base_rate = 0.145 if device == "desktop" else 0.075
        if variant == "variant":
            base_rate += 0.022
        if is_weekend:
            base_rate -= 0.015

        converted = 0 if is_bot else (1 if rng.random() < clamp(base_rate, 0.01, 0.95) else 0)
        order_val = ""
        if converted:
            # Log-normal SaaS/checkout order value
            val = math.exp(rng.gauss(4.25 if variant == "variant" else 4.18, 0.42))
            order_val = round(val, 2)

        rows.append(
            {
                "session_id": f"SES-{10001 + i}",
                "timestamp": dt.strftime("%Y-%m-%d %H:%M"),
                "variant": variant,
                "device_type": device,
                "is_weekend": is_weekend,
                "page_load_ms": int(rng.gauss(420 if not is_bot else 85, 95 if not is_bot else 15)),
                "bot_suspected": is_bot,
                "converted": converted,
                "order_value_usd": order_val,
            }
        )

    fields = list(rows[0].keys())
    write_csv("bayesian_ab_checkout.csv", fields, rows)
    ctrl_conv = sum(r["converted"] for r in rows if r["variant"] == "control")
    ctrl_n = sum(1 for r in rows if r["variant"] == "control")
    var_conv = sum(r["converted"] for r in rows if r["variant"] == "variant")
    var_n = sum(1 for r in rows if r["variant"] == "variant")
    return summarize_dataset(
        "bayesian",
        "bayesian_ab_checkout.csv",
        fields,
        rows,
        [
            f"{bot_count} bot-suspected sessions ({round(100*bot_count/len(rows),1)}%) skewed toward control with 0% conversion",
            "Traffic mix shifts toward mobile for Variant in week 2 (classic Simpson's Paradox)",
            f"Raw conversion: Control {round(100*ctrl_conv/ctrl_n,2)}% vs Variant {round(100*var_conv/var_n,2)}%",
        ],
    )


def gen_gmm_customers():
    rng = random.Random(101)
    rows = []
    outlier_count = 0
    missing_count = 0

    for i in range(900):
        u = rng.random()
        if u < 0.032:
            # Extreme whale / scraping outlier
            seg = "outlier_whale"
            spend = round(rng.uniform(4200, 12500), 2)
            sessions = rng.randint(140, 320)
            avg_min = round(rng.uniform(0.5, 4.0), 1)
            tickets = rng.randint(6, 18)
            days_last = rng.randint(0, 3)
            outlier_count += 1
        elif u < 0.43:
            # Segment 0: Window Shoppers (low spend, sporadic visits)
            seg = "window_shopper"
            spend = round(math.exp(rng.gauss(3.1, 0.45)), 2)
            sessions = max(1, int(rng.gauss(4.5, 2.2)))
            avg_min = round(max(1.2, rng.gauss(5.8, 2.1)), 1)
            tickets = 1 if rng.random() < 0.12 else 0
            days_last = max(1, int(rng.gauss(28, 12)))
        elif u < 0.80:
            # Segment 1: Steady Subscribers (medium correlated spend & sessions)
            seg = "steady_subscriber"
            z = rng.gauss(0, 1)
            spend = round(math.exp(4.85 + 0.35 * z + rng.gauss(0, 0.18)), 2)
            sessions = max(4, int(18 + 5.5 * z + rng.gauss(0, 3.0)))
            avg_min = round(max(3.0, rng.gauss(14.5, 3.5)), 1)
            tickets = rng.choices([0, 1, 2, 3], weights=[0.55, 0.28, 0.12, 0.05])[0]
            days_last = max(0, int(rng.gauss(7, 4)))
        else:
            # Segment 2: Power Buyers (high spend, elongated correlation)
            seg = "power_buyer"
            z = rng.gauss(0, 1)
            spend = round(math.exp(6.15 + 0.42 * z + rng.gauss(0, 0.22)), 2)
            sessions = max(15, int(44 + 10 * z + rng.gauss(0, 4.5)))
            avg_min = round(max(6.0, rng.gauss(26.0, 5.5)), 1)
            tickets = rng.choices([0, 1, 2, 3, 4], weights=[0.35, 0.30, 0.20, 0.10, 0.05])[0]
            days_last = max(0, int(rng.gauss(2.5, 2.0)))

        # 6% missing avg_session_min (mobile SDK tracking bug)
        if rng.random() < 0.06:
            avg_min = ""
            missing_count += 1

        rows.append(
            {
                "customer_id": f"CUS-{20001 + i}",
                "monthly_spend_usd": spend,
                "sessions_per_month": sessions,
                "avg_session_min": avg_min,
                "support_tickets_90d": tickets,
                "days_since_last_order": days_last,
                "segment_label_hidden": seg,
            }
        )

    fields = list(rows[0].keys())
    write_csv("gmm_customer_segments.csv", fields, rows)
    return summarize_dataset(
        "gmm",
        "gmm_customer_segments.csv",
        fields,
        rows,
        [
            f"{outlier_count} extreme whale/scraper outliers ($4k–$12k spend) that collapse unclipped GMM covariances",
            f"Right-skewed monthly_spend_usd spans 3 orders of magnitude (needs log1p + StandardScaler)",
            f"{missing_count} missing avg_session_min values ({round(100*missing_count/len(rows),1)}%) from mobile SDK drop",
        ],
    )


def gen_gp_sensors():
    rng = random.Random(202)
    rows = []
    rogue_count = 0

    def true_power_kw(temp_c, load_pct):
        # Nonlinear HVAC + thermal load curve, plus a shorter compressor-staging
        # ripple: the kind of local structure a sensor blind spot can hide.
        return (
            18.5
            + 0.045 * (temp_c - 18.0) ** 2
            + 2.8 * math.sin((temp_c - 5.0) / 6.5)
            + 2.5 * math.sin(temp_c / 1.5)
            + 0.14 * load_pct
        )

    for i in range(180):
        # Deliberate blind spot gap between 22°C and 29°C!
        if rng.random() < 0.55:
            temp = round(rng.uniform(-2.0, 21.8), 2)
        else:
            temp = round(rng.uniform(29.2, 41.5), 2)

        load_pct = round(rng.uniform(25.0, 92.0), 1)
        humidity = round(clamp(rng.gauss(52, 16), 15, 95), 1)

        # Heteroscedastic noise: noisier at extreme heat (>34°C)
        noise_sd = 1.45 if temp > 34.0 else 0.55
        power = true_power_kw(temp, load_pct) + rng.gauss(0, noise_sd)
        status = "ok"

        # 4 rogue malfunctioning sensor spikes
        if i in (24, 71, 118, 152):
            power += rng.choice([-16.5, 22.0, 19.4, -14.0])
            status = "uncalibrated_spike"
            rogue_count += 1

        rows.append(
            {
                "reading_id": f"SNS-{3001 + i}",
                "ambient_temp_c": temp,
                "load_pct": load_pct,
                "humidity_pct": humidity,
                "power_kw": round(max(4.0, power), 2),
                "sensor_status_hidden": status,
            }
        )

    rows.sort(key=lambda r: r["ambient_temp_c"])
    fields = list(rows[0].keys())
    write_csv("gp_sensor_telemetry.csv", fields, rows)
    return summarize_dataset(
        "gp",
        "gp_sensor_telemetry.csv",
        fields,
        rows,
        [
            "Intentional observation gap between 22.0°C and 29.0°C (watch GP ±2σ uncertainty bands widen)",
            f"{rogue_count} rogue sensor spikes (+20 kW / -15 kW) that warp smooth RBF kernels if unfiltered",
            "Heteroscedastic noise: measurement variance nearly 3× higher above 34°C",
        ],
    )


def gen_xgboost_fraud():
    rng = random.Random(303)
    rows = []
    start = datetime.datetime(2026, 2, 1, 0, 0, 0)
    categories = ["groceries", "electronics", "travel", "digital_goods", "dining", "fuel"]
    fraud_count = 0
    missing_device = 0

    # 5,000 rows over the same ~30-day window: enough fraud in the time-based
    # val/test slices to tune a threshold and estimate PR-AUC with some stability.
    for i in range(5000):
        dt = start + datetime.timedelta(minutes=i * 8.5 + rng.randint(0, 6))
        day_num = (dt - start).days
        cat = rng.choices(categories, weights=[0.28, 0.16, 0.12, 0.15, 0.19, 0.10])[0]
        acct_age = max(1, int(math.exp(rng.gauss(5.1, 1.3))))
        tx_1h = rng.choices([1, 2, 3, 4, 5, 6, 8], weights=[0.55, 0.22, 0.10, 0.06, 0.03, 0.02, 0.02])[0]
        dist_km = round(math.exp(rng.gauss(1.9, 1.45)), 1)
        amt = round(math.exp(rng.gauss(3.85 if cat != "electronics" else 5.1, 0.95)), 2)

        # Log-odds of true fraud (~2.6% overall), with drift in last week (small-amount card testing)
        logit = -4.55
        if amt > 450:
            logit += 1.65
        if day_num >= 21 and amt < 25 and tx_1h >= 4:
            # Concept drift in week 4: card-testing micro-transactions!
            logit += 3.1
        if acct_age < 14:
            logit += 1.45
        if tx_1h >= 4:
            logit += 1.35
        if dist_km > 250:
            logit += 1.2
        if cat in ("digital_goods", "electronics"):
            logit += 0.85

        prob = 1.0 / (1.0 + math.exp(-logit))
        is_fraud = 1 if rng.random() < prob else 0
        if is_fraud:
            fraud_count += 1

        # MNAR missingness: fraudsters strip device fingerprint 42% of the time vs 7% for legit users!
        miss_prob = 0.42 if is_fraud else 0.07
        if rng.random() < miss_prob:
            device_trust = ""
            missing_device += 1
        else:
            mean_trust = 0.34 if is_fraud else 0.82
            device_trust = round(clamp(rng.gauss(mean_trust, 0.16), 0.01, 0.99), 3)

        # SNEAKY TARGET LEAKAGE COLUMN: set AFTER a chargeback investigation starts!
        leak_prob = 0.86 if is_fraud else 0.004
        chargeback_review_flag = 1 if rng.random() < leak_prob else 0

        rows.append(
            {
                "tx_id": f"TX-{500001 + i}",
                "timestamp": dt.strftime("%Y-%m-%d %H:%M"),
                "amount_usd": amt,
                "account_age_days": acct_age,
                "tx_count_1h": tx_1h,
                "distance_from_home_km": dist_km,
                "merchant_category": cat,
                "device_trust_score": device_trust,
                "chargeback_review_flag": chargeback_review_flag,
                "is_fraud": is_fraud,
            }
        )

    fields = list(rows[0].keys())
    write_csv("xgboost_fraud_transactions.csv", fields, rows)
    return summarize_dataset(
        "xgboost",
        "xgboost_fraud_transactions.csv",
        fields,
        rows,
        [
            f"Severe class imbalance: only {fraud_count}/{len(rows)} rows ({round(100*fraud_count/len(rows),2)}%) are fraud",
            "Target leakage trap: `chargeback_review_flag` is populated AFTER fraud happens (inflates offline AUC to ~0.99)",
            f"MNAR missingness: `device_trust_score` is missing in {missing_device} rows (42% of fraud vs 7% of legit)",
            "Temporal concept drift: week 4 introduces low-dollar high-velocity card-testing fraud",
        ],
    )


def gen_baseline_renewals():
    rng = random.Random(404)
    rows = []
    missing_nps = 0
    renewed_count = 0

    for i in range(1500):
        seats = rng.choice([10, 25, 50, 100, 250, 500])
        arr = int(seats * rng.uniform(180, 320))
        util = clamp(rng.gauss(0.64, 0.22), 0.05, 1.0)
        active_users = max(1, int(round(seats * util)))
        # Strongly multicollinear with active_users!
        weekly_logins = max(1, int(active_users * rng.gauss(4.2, 0.35)))
        escalations = rng.choices([0, 1, 2, 3, 4, 5], weights=[0.48, 0.24, 0.13, 0.08, 0.04, 0.03])[0]

        # True churn propensity
        health_logit = -0.3 + 2.6 * util - 0.55 * escalations + 0.000004 * arr
        # Disengaged customers ignore NPS surveys (MNAR!)
        survey_miss_prob = 0.52 if util < 0.45 else 0.12
        if rng.random() < survey_miss_prob:
            nps = ""
            missing_nps += 1
            health_logit -= 0.75  # Missing NPS itself predicts churn!
        else:
            nps = int(clamp(round(rng.gauss(45 * util + 35 - 7 * escalations, 14)), 0, 100))
            health_logit += 0.022 * (nps - 55)

        renew_prob = 1.0 / (1.0 + math.exp(-health_logit))
        renewed = 1 if rng.random() < renew_prob else 0
        if renewed:
            renewed_count += 1

        rows.append(
            {
                "account_id": f"ACC-{7001 + i}",
                "arr_usd": arr,
                "seats_purchased": seats,
                "active_users_30d": active_users,
                "weekly_logins": weekly_logins,
                "utilization_pct": round(util * 100, 1),
                "nps_score": nps,
                "support_escalations_90d": escalations,
                "renewed": renewed,
            }
        )

    fields = list(rows[0].keys())
    write_csv("baseline_saas_renewals.csv", fields, rows)
    return summarize_dataset(
        "baseline",
        "baseline_saas_renewals.csv",
        fields,
        rows,
        [
            f"Informative missingness (MNAR): {missing_nps} accounts ({round(100*missing_nps/len(rows),1)}%) skipped NPS — and non-responders churn far more",
            "Severe multicollinearity: `active_users_30d`, `weekly_logins`, and `seats_purchased` move together (correlation > 0.94)",
            f"Renewal base rate: {round(100*renewed_count/len(rows),1)}% renewed (raw tree scores often miscalibrate this)",
        ],
    )


def main():
    summaries = {
        "bayesian": gen_bayesian_ab(),
        "gmm": gen_gmm_customers(),
        "gp": gen_gp_sensors(),
        "xgboost": gen_xgboost_fraud(),
        "baseline": gen_baseline_renewals(),
    }
    out_path = os.path.join(SRC_DATA_DIR, "datasetSummaries.json")
    with open(out_path, "w") as f:
        json.dump(summaries, f, indent=2)
    print(f"Generated 5 CSV datasets in {DATA_DIR} and summaries in {out_path}")
    for k, s in summaries.items():
        print(f"  - {s['filename']}: {s['rowCount']} rows, {s['columnCount']} cols, missing={s['missingByColumn']}")


if __name__ == "__main__":
    main()
