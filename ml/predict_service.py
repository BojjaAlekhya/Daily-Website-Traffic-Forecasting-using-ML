"""
Optional Local FastAPI ML Prediction Service
--------------------------------------------
Provides an HTTP endpoint using scikit-learn if you wish to run local Python
inference via `ML_SERVICE_URL=http://127.0.0.1:8000`.

Production Vercel deployments do NOT need this server running; Next.js API routes
automatically use the built-in serverless TypeScript ML engine (`lib/ml/`).
"""

from __future__ import annotations

from datetime import timedelta
from typing import List, Literal

import numpy as np
import pandas as pd
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from sklearn.ensemble import GradientBoostingRegressor, RandomForestRegressor
from sklearn.linear_model import Ridge
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

from train_models import FEATURE_COLUMNS, engineer_features

app = FastAPI(title="Website Traffic Forecasting ML Service", version="1.0.0")


class DataPoint(BaseModel):
    date: str
    visitors: int


class PredictRequest(BaseModel):
    data: List[DataPoint]
    model: Literal["linear_regression", "random_forest", "gradient_boosting"] = (
        "gradient_boosting"
    )
    horizon: Literal[7, 30] = 7


def make_estimator(model_name: str):
    if model_name == "linear_regression":
        return Pipeline([("scaler", StandardScaler()), ("model", Ridge(alpha=1.2))])
    if model_name == "random_forest":
        return RandomForestRegressor(
            n_estimators=100, max_depth=8, min_samples_leaf=2, random_state=42
        )
    return GradientBoostingRegressor(
        n_estimators=120, learning_rate=0.06, max_depth=3, random_state=42
    )


@app.get("/health")
def health():
    return {"status": "ok", "runtime": "python-fastapi-sklearn"}


@app.post("/predict")
def predict(payload: PredictRequest):
    if len(payload.data) < 30:
        raise HTTPException(
            status_code=400, detail="At least 30 daily points are required."
        )

    df = pd.DataFrame([pt.model_dump() for pt in payload.data])
    df["date"] = pd.to_datetime(df["date"])
    df = df.sort_values("date").reset_index(drop=True)

    feat_df = engineer_features(df)
    split_idx = max(10, int(len(feat_df) * 0.8))
    train_df = feat_df.iloc[:split_idx]
    test_df = feat_df.iloc[split_idx:]

    eval_model = make_estimator(payload.model)
    eval_model.fit(train_df[FEATURE_COLUMNS].values, train_df["visitors"].values)
    test_preds = np.clip(
        np.round(eval_model.predict(test_df[FEATURE_COLUMNS].values)), 0, None
    )
    y_test = test_df["visitors"].values

    mae = float(mean_absolute_error(y_test, test_preds))
    rmse = float(np.sqrt(mean_squared_error(y_test, test_preds)))
    r2 = float(r2_score(y_test, test_preds))

    full_model = make_estimator(payload.model)
    full_model.fit(feat_df[FEATURE_COLUMNS].values, feat_df["visitors"].values)

    history = df["visitors"].tolist()
    last_date = df["date"].iloc[-1]
    base_idx = len(df)

    forecasts = []
    for step in range(1, payload.horizon + 1):
        target_dt = last_date + timedelta(days=step)
        dow = (target_dt.dayofweek + 1) % 7
        vec = np.array(
            [
                [
                    target_dt.day,
                    target_dt.month,
                    dow,
                    1 if dow in (0, 6) else 0,
                    base_idx + step - 1,
                    history[-1],
                    history[-7],
                    history[-14],
                    float(np.mean(history[-7:])),
                    float(np.mean(history[-14:])),
                ]
            ]
        )
        pred = max(0, int(round(float(full_model.predict(vec)[0]))))
        margin = int(round(rmse * 1.28 * np.sqrt(1 + step * 0.035)))
        forecasts.append(
            {
                "date": target_dt.strftime("%Y-%m-%d"),
                "dayOfWeek": target_dt.strftime("%A"),
                "predicted": pred,
                "lowerBound": max(0, pred - margin),
                "upperBound": pred + margin,
            }
        )
        history.append(pred)

    return {
        "model": payload.model,
        "horizon": payload.horizon,
        "metrics": {
            "mae": round(mae, 2),
            "rmse": round(rmse, 2),
            "r2": round(r2, 4),
        },
        "futureForecasts": forecasts,
    }
