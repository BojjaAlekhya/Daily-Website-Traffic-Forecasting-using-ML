"""
Offline Model Training & Chronological Benchmarking Script
-----------------------------------------------------------
Trains Linear Regression, Random Forest Regressor, and Gradient Boosting Regressor
using scikit-learn on daily website traffic CSV data.

Note: The production Next.js deployment on Vercel runs an equivalent pure-TypeScript
serverless ML engine in `lib/ml/` so no persistent Python runtime is required.
"""

from __future__ import annotations

import argparse
from pathlib import Path
from typing import Dict, Tuple

import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import GradientBoostingRegressor, RandomForestRegressor
from sklearn.linear_model import Ridge
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

FEATURE_COLUMNS = [
    "day",
    "month",
    "day_of_week",
    "is_weekend",
    "trend_index",
    "lag_1",
    "lag_7",
    "lag_14",
    "rolling_avg_7",
    "rolling_avg_14",
]


def load_and_clean_csv(csv_path: Path) -> pd.DataFrame:
    df = pd.read_csv(csv_path)
    df.columns = [c.strip().lower() for c in df.columns]

    if "date" not in df.columns or "visitors" not in df.columns:
        raise ValueError("CSV must contain 'date' and 'visitors' columns.")

    df["date"] = pd.to_datetime(df["date"], errors="coerce")
    df["visitors"] = pd.to_numeric(df["visitors"], errors="coerce")
    df = df.dropna(subset=["date"]).sort_values("date")

    # Merge duplicate dates by averaging valid readings
    df = df.groupby("date", as_index=False)["visitors"].mean()

    # Reindex to continuous daily frequency and linearly interpolate missing gaps
    full_range = pd.date_range(df["date"].min(), df["date"].max(), freq="D")
    df = df.set_index("date").reindex(full_range).rename_axis("date").reset_index()
    df["visitors"] = df["visitors"].interpolate(method="linear").bfill().ffill().round()
    return df


def engineer_features(df: pd.DataFrame) -> pd.DataFrame:
    """
    Creates strictly causal time-based features (no target leakage).
    Rolling averages use `.shift(1)` so day t never sees y[t].
    """
    feat = df.copy()
    feat["day"] = feat["date"].dt.day
    feat["month"] = feat["date"].dt.month
    # Align day_of_week with JS UTC day convention (0=Sun..6=Sat) or standard Python (0=Mon..6=Sun)
    feat["day_of_week"] = (feat["date"].dt.dayofweek + 1) % 7
    feat["is_weekend"] = feat["day_of_week"].isin([0, 6]).astype(int)
    feat["trend_index"] = np.arange(len(feat))

    feat["lag_1"] = feat["visitors"].shift(1)
    feat["lag_7"] = feat["visitors"].shift(7)
    feat["lag_14"] = feat["visitors"].shift(14)

    shifted = feat["visitors"].shift(1)
    feat["rolling_avg_7"] = shifted.rolling(window=7).mean()
    feat["rolling_avg_14"] = shifted.rolling(window=14).mean()

    return feat.dropna().reset_index(drop=True)


def evaluate_predictions(y_true: np.ndarray, y_pred: np.ndarray) -> Dict[str, float]:
    mae = float(mean_absolute_error(y_true, y_pred))
    rmse = float(np.sqrt(mean_squared_error(y_true, y_pred)))
    r2 = float(r2_score(y_true, y_pred))
    return {"mae": round(mae, 2), "rmse": round(rmse, 2), "r2": round(r2, 4)}


def train_and_benchmark(
    csv_path: Path, output_dir: Path
) -> Tuple[str, Dict[str, Dict[str, float]]]:
    raw_df = load_and_clean_csv(csv_path)
    feat_df = engineer_features(raw_df)

    # Strictly chronological 80/20 split (preventing time-series data leakage)
    split_idx = int(len(feat_df) * 0.8)
    train_df = feat_df.iloc[:split_idx]
    test_df = feat_df.iloc[split_idx:]

    X_train = train_df[FEATURE_COLUMNS].values
    y_train = train_df["visitors"].values
    X_test = test_df[FEATURE_COLUMNS].values
    y_test = test_df["visitors"].values

    models = {
        "linear_regression": Pipeline(
            [("scaler", StandardScaler()), ("model", Ridge(alpha=1.2))]
        ),
        "random_forest": RandomForestRegressor(
            n_estimators=100, max_depth=8, min_samples_leaf=2, random_state=42
        ),
        "gradient_boosting": GradientBoostingRegressor(
            n_estimators=120, learning_rate=0.06, max_depth=3, random_state=42
        ),
    }

    results: Dict[str, Dict[str, float]] = {}
    output_dir.mkdir(parents=True, exist_ok=True)

    best_name = ""
    best_rmse = float("inf")

    for name, estimator in models.items():
        estimator.fit(X_train, y_train)
        preds = np.clip(estimator.predict(X_test), 0, None)
        metrics = evaluate_predictions(y_test, preds)
        results[name] = metrics

        print(
            f"[{name}] MAE={metrics['mae']} | RMSE={metrics['rmse']} | R2={metrics['r2']}"
        )

        if metrics["rmse"] < best_rmse:
            best_rmse = metrics["rmse"]
            best_name = name

        # Refit on full historical dataset before saving artifact
        estimator.fit(feat_df[FEATURE_COLUMNS].values, feat_df["visitors"].values)
        joblib.dump(estimator, output_dir / f"{name}.joblib")

    print(f"\nBest model on chronological test split: {best_name} (RMSE={best_rmse})")
    return best_name, results


if __name__ == "__main__":
    parser = argparse.ArgumentParser(
        description="Train and evaluate traffic forecasting models."
    )
    parser.add_argument(
        "--csv",
        type=Path,
        default=Path(__file__).resolve().parent.parent / "public" / "sample-traffic.csv",
        help="Path to CSV with date,visitors columns",
    )
    parser.add_argument(
        "--out",
        type=Path,
        default=Path(__file__).resolve().parent / "artifacts",
        help="Output directory for trained .joblib models",
    )
    args = parser.parse_args()
    train_and_benchmark(args.csv, args.out)
