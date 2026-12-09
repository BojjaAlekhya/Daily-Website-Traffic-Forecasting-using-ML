"use client";

import React from "react";
import {
  Activity,
  Award,
  CheckCircle2,
  HelpCircle,
  RefreshCw,
  Target,
  TrendingUp,
} from "lucide-react";
import { EmptyState } from "@/components/EmptyState";
import { KpiCard } from "@/components/KpiCard";
import { useTraffic } from "@/components/TrafficContext";
import {
  ActualVsPredictedChart,
  FeatureImportanceChart,
} from "@/components/charts/TrafficCharts";

export default function ModelPerformancePage() {
  const {
    dataset,
    forecastResult,
    benchmarkResult,
    selectedModel,
    isBenchmarking,
    setSelectedModel,
    runModelComparison,
  } = useTraffic();

  if (!dataset) {
    return <EmptyState />;
  }

  return (
    <div className="space-y-6">
      {/* Metrics Overview Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          title="Mean Absolute Error (MAE)"
          value={
            forecastResult
              ? Math.round(forecastResult.metrics.mae).toLocaleString()
              : "—"
          }
          subtitle="Avg visitor error per day"
          accent="blue"
          icon={<Target className="h-5 w-5" />}
        />

        <KpiCard
          title="Root Mean Squared Error"
          value={
            forecastResult
              ? Math.round(forecastResult.metrics.rmse).toLocaleString()
              : "—"
          }
          subtitle="Penalizes larger forecast misses"
          accent="purple"
          icon={<Activity className="h-5 w-5" />}
        />

        <KpiCard
          title="R-Squared (R² Score)"
          value={forecastResult ? forecastResult.metrics.r2.toFixed(3) : "—"}
          subtitle="Variance explained (max 1.000)"
          badge={
            forecastResult
              ? `${Math.max(0, Math.round(forecastResult.metrics.r2 * 100))}% fit`
              : undefined
          }
          badgeTone={
            forecastResult && forecastResult.metrics.r2 >= 0.7
              ? "positive"
              : "neutral"
          }
          accent="emerald"
          icon={<TrendingUp className="h-5 w-5" />}
        />

        <KpiCard
          title="MAPE (%)"
          value={
            forecastResult ? `${forecastResult.metrics.mape.toFixed(2)}%` : "—"
          }
          subtitle="Mean absolute percentage error"
          accent="navy"
          icon={<Award className="h-5 w-5" />}
        />
      </div>

      {/* Plain Language Explanation */}
      {forecastResult && (
        <div className="rounded-2xl border border-blue-200/80 bg-gradient-to-r from-blue-50/70 via-white to-purple-50/60 p-5 shadow-xs sm:p-6">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white">
              <HelpCircle className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                What These Metrics Mean in Simple Language
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                {forecastResult.explanation}
              </p>
              <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-500">
                <span>
                  <strong className="text-slate-700">Train Rows:</strong>{" "}
                  {forecastResult.trainCount}
                </span>
                <span>
                  <strong className="text-slate-700">Test Rows:</strong>{" "}
                  {forecastResult.testCount}
                </span>
                <span>
                  <strong className="text-slate-700">Chronological Split:</strong>{" "}
                  {forecastResult.splitDate}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Actual vs Predicted & Feature Importance */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-6">
          <div className="mb-4">
            <h3 className="text-base font-bold text-slate-900">
              Actual vs Predicted Comparison ({forecastResult?.modelLabel})
            </h3>
            <p className="text-xs text-slate-500">
              Out-of-sample chronological test evaluation without data shuffling.
            </p>
          </div>
          {forecastResult ? (
            <ActualVsPredictedChart
              data={forecastResult.testComparison}
              height={310}
            />
          ) : (
            <div className="flex h-72 items-center justify-center text-xs text-slate-400">
              Evaluating model...
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-6">
          <div className="mb-4">
            <h3 className="text-base font-bold text-slate-900">
              Top Predictive Feature Importances
            </h3>
            <p className="text-xs text-slate-500">
              Relative contribution of lag, rolling average, and calendar features.
            </p>
          </div>
          {forecastResult ? (
            <FeatureImportanceChart
              items={forecastResult.featureImportances}
              height={310}
            />
          ) : (
            <div className="flex h-72 items-center justify-center text-xs text-slate-400">
              Computing feature weights...
            </div>
          )}
        </div>
      </div>

      {/* All-Model Benchmark Comparison Table */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Side-by-Side ML Model Comparison
            </h3>
            <p className="text-xs text-slate-500">
              All three algorithms evaluated identically on the same chronological holdout window.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void runModelComparison()}
            disabled={isBenchmarking}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isBenchmarking ? "animate-spin" : ""}`}
            />
            Re-Benchmark All
          </button>
        </div>

        {benchmarkResult ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase">
                  <th className="py-3 pr-4">Model</th>
                  <th className="py-3 px-4 text-right">MAE</th>
                  <th className="py-3 px-4 text-right">RMSE</th>
                  <th className="py-3 px-4 text-right">R² Score</th>
                  <th className="py-3 px-4 text-right">MAPE</th>
                  <th className="py-3 px-4 text-right">Tomorrow Forecast</th>
                  <th className="py-3 pl-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {benchmarkResult.benchmarks.map((item) => {
                  const isBest = item.model === benchmarkResult.bestModel;
                  const isActive = item.model === selectedModel;
                  return (
                    <tr key={item.model} className="hover:bg-slate-50">
                      <td className="py-3 pr-4">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-900">
                            {item.modelLabel}
                          </span>
                          {isBest && (
                            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 ring-1 ring-emerald-200">
                              Best RMSE
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums text-slate-700">
                        {item.metrics.mae.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-right font-semibold tabular-nums text-slate-900">
                        {item.metrics.rmse.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums text-slate-700">
                        {item.metrics.r2.toFixed(3)}
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums text-slate-700">
                        {item.metrics.mape.toFixed(2)}%
                      </td>
                      <td className="py-3 px-4 text-right font-semibold tabular-nums text-purple-700">
                        {item.tomorrowPrediction.toLocaleString()}
                      </td>
                      <td className="py-3 pl-4 text-right">
                        {isActive ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600">
                            <CheckCircle2 className="h-3.5 w-3.5" /> Active
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setSelectedModel(item.model)}
                            className="rounded-lg bg-slate-900 px-3 py-1 text-xs font-semibold text-white hover:bg-blue-600"
                          >
                            Select
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="py-8 text-center text-xs text-slate-500">
            Running benchmark across all 3 models...
          </div>
        )}
      </div>

      {/* Test Set Residuals Table (Latest 15 Test Points) */}
      {forecastResult && (
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-6">
          <h3 className="mb-3 text-base font-bold text-slate-900">
            Recent Test Window Residuals (Actual vs Predicted)
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase">
                  <th className="py-2.5 pr-4">Date</th>
                  <th className="py-2.5 px-4 text-right">Actual</th>
                  <th className="py-2.5 px-4 text-right">Predicted</th>
                  <th className="py-2.5 pl-4 text-right">Error (Residual)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {[...forecastResult.testComparison]
                  .reverse()
                  .slice(0, 15)
                  .map((pt) => (
                    <tr key={pt.date} className="hover:bg-slate-50">
                      <td className="py-2 pr-4 font-medium tabular-nums text-slate-800">
                        {pt.date}
                      </td>
                      <td className="py-2 px-4 text-right tabular-nums text-slate-700">
                        {pt.actual.toLocaleString()}
                      </td>
                      <td className="py-2 px-4 text-right font-semibold tabular-nums text-purple-700">
                        {pt.predicted.toLocaleString()}
                      </td>
                      <td
                        className={`py-2 pl-4 text-right text-xs font-semibold tabular-nums ${
                          Math.abs(pt.residual) <= forecastResult.metrics.mae
                            ? "text-emerald-600"
                            : "text-amber-600"
                        }`}
                      >
                        {pt.residual >= 0 ? "+" : ""}
                        {pt.residual.toLocaleString()}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
