"use client";

import React from "react";
import {
  BrainCircuit,
  CalendarRange,
  CheckCircle2,
  Layers,
  Play,
  ShieldCheck,
} from "lucide-react";
import { EmptyState } from "@/components/EmptyState";
import { useTraffic } from "@/components/TrafficContext";
import { ForecastTimelineChart } from "@/components/charts/TrafficCharts";
import { ForecastHorizon, ModelType } from "@/types/traffic";

const MODEL_CARDS: {
  id: ModelType;
  name: string;
  tag: string;
  description: string;
}[] = [
  {
    id: "linear_regression",
    name: "Linear Regression",
    tag: "Ridge OLS",
    description:
      "Fast interpretable linear baseline capturing global growth trend and additive lag weights.",
  },
  {
    id: "random_forest",
    name: "Random Forest Regressor",
    tag: "Bagged Ensemble",
    description:
      "35 decorrelated CART trees modeling non-linear weekday/weekend and rolling-baseline interactions.",
  },
  {
    id: "gradient_boosting",
    name: "Gradient Boosting Regressor",
    tag: "Boosted Trees",
    description:
      "Sequential residual boosting for high-precision forecasting across seasonal and lag dynamics.",
  },
];

const ENGINEERED_FEATURES = [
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
];

export default function ForecastPage() {
  const {
    dataset,
    selectedModel,
    horizon,
    forecastResult,
    isForecasting,
    setSelectedModel,
    setHorizon,
    runForecast,
  } = useTraffic();

  if (!dataset) {
    return <EmptyState />;
  }

  const avgHistorical =
    dataset.data.reduce((acc, p) => acc + p.visitors, 0) / dataset.data.length;

  const forecastTotal =
    forecastResult?.futureForecasts.reduce((acc, p) => acc + p.predicted, 0) ??
    0;
  const forecastAvg =
    forecastResult && forecastResult.futureForecasts.length > 0
      ? Math.round(forecastTotal / forecastResult.futureForecasts.length)
      : 0;

  return (
    <div className="space-y-6">
      {/* Model & Horizon Selection Panel */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Machine Learning Forecasting Studio
            </h2>
            <p className="text-xs text-slate-500">
              Choose an algorithm and forecast horizon. Models train on strictly causal features with chronological splitting.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex items-center rounded-xl bg-slate-100 p-1">
              {([7, 30] as ForecastHorizon[]).map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => setHorizon(h)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                    horizon === h
                      ? "bg-purple-600 text-white shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <CalendarRange className="h-3.5 w-3.5" />
                  Next {h} Days
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => void runForecast()}
              disabled={isForecasting}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0F172A] px-4 py-2 text-xs font-semibold text-white shadow-xs transition-all hover:bg-slate-800 disabled:opacity-60"
            >
              <Play className="h-3.5 w-3.5" />
              {isForecasting ? "Training..." : "Retrain & Predict"}
            </button>
          </div>
        </div>

        {/* 3 Model Selector Cards */}
        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
          {MODEL_CARDS.map((card) => {
            const active = selectedModel === card.id;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => setSelectedModel(card.id)}
                className={`flex flex-col items-start rounded-2xl border p-4 text-left transition-all ${
                  active
                    ? "border-blue-600 bg-blue-50/50 ring-2 ring-blue-600/20"
                    : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/70"
                }`}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                      active
                        ? "bg-blue-600 text-white"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {card.tag}
                  </span>
                  {active && (
                    <CheckCircle2 className="h-4 w-4 text-blue-600" />
                  )}
                </div>
                <p className="mt-2.5 text-sm font-bold text-slate-900">
                  {card.name}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {card.description}
                </p>
              </button>
            );
          })}
        </div>

        {/* Leakage Prevention & Engineered Features Strip */}
        <div className="mt-5 flex flex-col gap-3 rounded-xl border border-slate-200/80 bg-slate-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            <div className="text-xs text-slate-700">
              <span className="font-semibold text-slate-900">
                Chronological Split (Zero Leakage):
              </span>{" "}
              {forecastResult
                ? `${forecastResult.trainCount} train rows / ${forecastResult.testCount} chronological test rows (split at ${forecastResult.splitDate}).`
                : "Evaluating chronological split..."}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <Layers className="mr-1 h-3.5 w-3.5 text-purple-600" />
            {ENGINEERED_FEATURES.map((feat) => (
              <span
                key={feat}
                className="rounded-md border border-slate-200 bg-white px-2 py-0.5 font-mono text-[10px] font-medium text-slate-700"
              >
                {feat}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Forecast Timeline Chart */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 text-base font-bold text-slate-900 sm:text-lg">
              <BrainCircuit className="h-5 w-5 text-purple-600" />
              Historical Actuals vs Next {horizon}-Day Prediction
            </h3>
            <p className="text-xs text-slate-500">
              Shaded purple region represents the 80% forecast uncertainty band calibrated from out-of-sample RMSE.
            </p>
          </div>

          {forecastResult && (
            <div className="flex items-center gap-4 rounded-xl bg-slate-50 px-3.5 py-2 text-xs">
              <div>
                <span className="text-slate-500">Predicted Total: </span>
                <strong className="tabular-nums text-slate-900">
                  {forecastTotal.toLocaleString()}
                </strong>
              </div>
              <div>
                <span className="text-slate-500">Forecast Avg/Day: </span>
                <strong className="tabular-nums text-purple-700">
                  {forecastAvg.toLocaleString()}
                </strong>
              </div>
            </div>
          )}
        </div>

        {isForecasting && !forecastResult ? (
          <div className="flex h-80 items-center justify-center text-sm text-slate-500">
            Generating multi-step autoregressive forecast...
          </div>
        ) : forecastResult ? (
          <ForecastTimelineChart
            historical={dataset.data}
            forecasts={forecastResult.futureForecasts}
            historyWindowDays={horizon === 30 ? 90 : 60}
            height={370}
          />
        ) : null}
      </div>

      {/* Future Predictions Table */}
      {forecastResult && (
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Generated Future Traffic Schedule ({forecastResult.horizon} Days)
              </h3>
              <p className="text-xs text-slate-500">
                Model: {forecastResult.modelLabel} • Computed in{" "}
                {forecastResult.trainingDurationMs}ms
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase">
                  <th className="py-3 pr-4">Step</th>
                  <th className="py-3 px-4">Forecast Date</th>
                  <th className="py-3 px-4">Day of Week</th>
                  <th className="py-3 px-4 text-right">Predicted Visitors</th>
                  <th className="py-3 px-4 text-right">80% Confidence Interval</th>
                  <th className="py-3 pl-4 text-right">vs Historical Mean</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {forecastResult.futureForecasts.map((row, idx) => {
                  const diffPct =
                    avgHistorical > 0
                      ? ((row.predicted - avgHistorical) / avgHistorical) * 100
                      : 0;
                  return (
                    <tr key={row.date} className="hover:bg-slate-50">
                      <td className="py-2.5 pr-4 text-xs font-semibold tabular-nums text-slate-400">
                        +{idx + 1}d
                      </td>
                      <td className="py-2.5 px-4 font-semibold tabular-nums text-slate-900">
                        {row.date}
                      </td>
                      <td className="py-2.5 px-4 text-xs text-slate-600">
                        {row.dayOfWeek}
                      </td>
                      <td className="py-2.5 px-4 text-right font-bold tabular-nums text-purple-700">
                        {row.predicted.toLocaleString()}
                      </td>
                      <td className="py-2.5 px-4 text-right text-xs tabular-nums text-slate-500">
                        {row.lowerBound.toLocaleString()} –{" "}
                        {row.upperBound.toLocaleString()}
                      </td>
                      <td className="py-2.5 pl-4 text-right">
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                            diffPct >= 0
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-amber-50 text-amber-700"
                          }`}
                        >
                          {diffPct >= 0 ? "+" : ""}
                          {diffPct.toFixed(1)}%
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
