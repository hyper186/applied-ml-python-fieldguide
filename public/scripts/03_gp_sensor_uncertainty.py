"""
Module 3: Gaussian Process Regression (GP) in Python
Use Case: Warehouse Sensor Calibration & Demand Forecasting WITH Uncertainty Bands
Dataset:  gp_sensor_telemetry.csv
"""

import numpy as np
import pandas as pd
from sklearn.gaussian_process import GaussianProcessRegressor
from sklearn.gaussian_process.kernels import ConstantKernel, Matern, WhiteKernel
from sklearn.preprocessing import StandardScaler

df = pd.read_csv("gp_sensor_telemetry.csv")
print(f"Loaded {len(df)} sensor readings")

# --- PITFALL FIX #1: Catch rogue sensor spikes via robust MAD on a trend residual before fitting GP ---
# A smooth GP kernel cannot ignore a +22 kW glitch; it will warp nearby predictions!
# Compare against a rough trend residual to catch local spikes cleanly.
# Detrend on EVERY known driver (quadratic in temp AND linear in load): load alone
# swings power by ~±5 kW, which inflates the MAD and lets real spikes slip through.
t, load = df["ambient_temp_c"].values, df["load_pct"].values
A = np.column_stack([np.ones_like(t), t, t**2, load])
beta, *_ = np.linalg.lstsq(A, df["power_kw"].values, rcond=None)
resid = df["power_kw"].values - A @ beta
resid_mad = 1.4826 * np.median(np.abs(resid - np.median(resid)))
is_spike = np.abs(resid) > 4.0 * resid_mad
print(f"Flagged {is_spike.sum()} rogue sensor spikes (|residual| > 4 MAD)")

clean = df.loc[~is_spike].copy()

# Scale features so kernel length-scales are well-conditioned
scaler = StandardScaler()
X = scaler.fit_transform(clean[["ambient_temp_c", "load_pct"]].values)
y = clean["power_kw"].values

# --- PITFALL FIX #2: ALWAYS include WhiteKernel for real-world sensor noise! ---
# Matern(nu=1.5 or 2.5) is more realistic than infinitely-smooth RBF for physical telemetry.
kernel = (
    ConstantKernel(10.0, (1e-2, 1e4))
    * Matern(length_scale=[1.0, 1.0], length_scale_bounds=(1e-2, 1e2), nu=2.5)
    + WhiteKernel(noise_level=1.0, noise_level_bounds=(1e-3, 1e2))
)

gp = GaussianProcessRegressor(
    kernel=kernel,
    normalize_y=True,          # Centers y so extrapolation reverts to mean(y), not 0!
    n_restarts_optimizer=5,    # Avoid poor local optima in marginal likelihood
    random_state=42,
)
gp.fit(X, y)
print(f"\nLearned kernel: {gp.kernel_}")
print(f"Log Marginal Likelihood: {gp.log_marginal_likelihood_value_:.2f}")

# --- PITFALL CHECK #3: Inspect uncertainty inside the 22°C–29°C blind spot & outside range ---
probe_temps = [10.0, 25.5, 36.0, 55.0]  # 25.5 = gap center; 55.0 = far extrapolation!
probe_X = scaler.transform(np.column_stack([probe_temps, np.full(len(probe_temps), 60.0)]))
pred_mean, pred_std = gp.predict(probe_X, return_std=True)

print("\nPredictions at 60% load across observed, gap, and extrapolated temperatures:")
for t, m, s in zip(probe_temps, pred_mean, pred_std):
    zone = "GAP (blind spot)" if 22 <= t <= 29 else ("EXTRAPOLATION!" if t > 42 else "observed")
    print(f"  Temp {t:4.1f}°C [{zone:16s}]: {m:5.2f} kW  ± {1.96*s:4.2f} kW (95% band)")
