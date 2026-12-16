# Applied Machine Learning in Python — Interactive Field Guide

An interactive, hands-on machine learning course built for Python practitioners. Minimal jargon, maximum application: real synthetic messy datasets, interactive in-browser bug-injector labs, runnable Python scripts, real-world production pitfalls, and ElevenLabs audio walkthroughs.

## Modules
1. **Bayesian Models** — Beta-Binomial A/B Testing & `BayesianRidge` regression under uncertainty (bots, stubborn priors, Simpson's Paradox)
2. **Gaussian Mixture Models (GMM)** — Soft elliptical customer segmentation (`GaussianMixture`, BIC, whale outliers, log-scaling)
3. **Gaussian Processes (GP)** — Sensor calibration with ±95% confidence bands (`Matern + WhiteKernel`, blind spots, rogue spikes, extrapolation)
4. **XGBoost on Messy Tabular Data** — Imbalanced fraud detection (~2.7% fraud, target leakage traps, chronological splits, dollar-cost thresholds)
5. **Regularized Baselines & Calibration** — Leak-free scikit-learn `Pipeline`, MNAR missingness indicators, L2 multicollinearity, and `CalibratedClassifierCV`
6. **Monday-Morning Data Triage & Model Selection** — 15-minute pre-fit audit script, interactive decision matrix, and entity-leakage safeguards

## Running Locally

```bash
npm install
npm run dev
```

To regenerate the synthetic messy CSV datasets in `public/data/`:

```bash
python3 scripts/generate_datasets.py
```

To run the standalone Python scripts locally:

```bash
pip install -r public/scripts/requirements.txt
cd public/data
python3 ../scripts/04_xgboost_fraud_detection.py
```
