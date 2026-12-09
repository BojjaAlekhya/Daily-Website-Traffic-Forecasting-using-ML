"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  BrainCircuit,
  CalendarDays,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Users,
} from "lucide-react";
import { DateRangeFilter } from "@/components/DateRangeFilter";
import { EmptyState } from "@/components/EmptyState";
import { KpiCard } from "@/components/KpiCard";
import { useTraffic } from "@/components/TrafficContext";
import {
  ActualVsPredictedChart,
  ForecastTimelineChart,
} from "@/components/charts/TrafficCharts";
import { ModelType } from "@/types/traffic";

const MODEL_OPTIONS: { id: ModelType; label: string }[] = [
  { id: "linear_regression", label: "Linear Regression" },
  { id: "random_forest", label: "Random Forest" },
  { id: "gradient_boosting", label: "Gradient Boosting" },
];

export default function HomeDashboardPage() {
  const {
    dataset,
    filteredData,
    forecastResult,
    selectedModel,
    horizon,
    isForecasting,
    setSelectedModel,
    setHorizon,
  } = useTraffic();

  const stats = useMemo(() => {
    if (filteredData.length === 0) {
      return {
        totalVisitors: 0,
        avgDaily: 0,
        peakDay: { date: "-", visitors: 0 },
        growthPct: 0,
        latestVisitors: 0,
      };
    }

    const totalVisitors = filteredData.reduce((acc, pt) => acc + pt.visitors, 0);
    const avgDaily = Math.round(totalVisitors / filteredData.length);
    const peakDay = filteredData.reduce(
      (best, pt) => (pt.visitors > best.visitors ? pt : best),
      filteredData[0]
    );

    // Compare second half vs first half of the filtered date range
    const mid = Math.floor(filteredData.length / 2);
    let growthPct = 0;
    if (mid > 0) {
      const firstHalf = filteredData.slice(0, mid);
      const secondHalf = filteredData.slice(mid);
      const avgFirst =
        firstHalf.reduce((acc, p) => acc + p.visitors, 0) / firstHalf.length;
      const avgSecond =
        secondHalf.reduce((acc, p) => acc + p.visitors, 0) / secondHalf.length;
      if (avgFirst > 0) {
        growthPct = ((avgSecond - avgFirst) / avgFirst) * 100;
      }
    }

    const latestVisitors =
      filteredData[filteredData.length - 1]?.visitors ?? 0;

    return {
      totalVisitors,
      avgDaily,
      peakDay,
      growthPct,
      latestVisitors,
    };
  }, [filteredData]);

  if (!dataset) {
    return (
      <div className="space-y-6">
        <EmptyState />
      </div>
    );
  }

  const tomorrowForecast = forecastResult?.futureForecasts[0];
  const lastActual = dataset.data[dataset.data.length - 1]?.visitors ?? 0;
  const tomorrowDeltaPct =
    tomorrowForecast && lastActual > 0
      ? ((tomorrowForecast.predicted - lastActual) / lastActual) * 100
      : 0;

  return (
    <div className="space-y-6">
      {/* Synthetic Demo Notice Banner */}
      {dataset.isDemo && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-purple-200 bg-gradient-to-r from-purple-50 via-white to-blue-50 px-4 py-3 text-xs sm:text-sm">
          <div className="flex items-center gap-2.5 text-slate-700">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-purple-600 text-white">
              <Sparkles className="h-4 w-4" />
            </span>
            <span>
              Viewing{" "}
              <strong className="font-semibold text-purple-900">
                Synthetic Demo Data
              </strong>{" "}
              ({dataset.data.length} days). Upload your own CSV anytime to
              forecast real site traffic.
            </span>
          </div>
          <Link
            href="/upload"
            className="inline-flex items-center gap-1 font-semibold text-blue-600 hover:text-blue-700"
          >
            Upload CSV <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      {/* Date Range Filter */}
      <DateRangeFilter />

      {/* 5 Core KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <KpiCard
          title="Total Visitors"
          value={stats.totalVisitors.toLocaleString()}
          subtitle={`${filteredData.length} day window`}
          accent="blue"
          icon={<Users className="h-5 w-5" />}
        />

        <KpiCard
          title="Avg Daily Visitors"
          value={stats.avgDaily.toLocaleString()}
          subtitle="Mean daily traffic"
          accent="navy"
          icon={<CalendarDays className="h-5 w-5" />}
        />

        <KpiCard
          title="Highest Traffic Day"
          value={stats.peakDay.visitors.toLocaleString()}
          subtitle={`Peak on ${stats.peakDay.date}`}
          accent="purple"
          icon={<Award className="h-5 w-5" />}
        />

        <KpiCard
          title="Predicted Tomorrow"
          value={
            isForecasting
              ? "..."
              : tomorrowForecast
              ? tomorrowForecast.predicted.toLocaleString()
              : "—"
          }
          subtitle={
            tomorrowForecast
              ? `${tomorrowForecast.date} (${tomorrowForecast.dayOfWeek.slice(0, 3)})`
              : "Training model..."
          }
          badge={
            tomorrowForecast
              ? `${tomorrowDeltaPct >= 0 ? "+" : ""}${tomorrowDeltaPct.toFixed(1)}% vs last day`
              : undefined
          }
          badgeTone={tomorrowDeltaPct >= 0 ? "positive" : "negative"}
          accent="purple"
          icon={<BrainCircuit className="h-5 w-5" />}
        />

        <KpiCard
          title="Traffic Growth"
          value={`${stats.growthPct >= 0 ? "+" : ""}${stats.growthPct.toFixed(1)}%`}
          subtitle="Period-over-period shift"
          badge={stats.growthPct >= 0 ? "Upward Trend" : "Softening"}
          badgeTone={stats.growthPct >= 0 ? "positive" : "negative"}
          accent="emerald"
          icon={
            stats.growthPct >= 0 ? (
              <TrendingUp className="h-5 w-5" />
            ) : (
              <TrendingDown className="h-5 w-5" />
            )
          }
        />
      </div>

      {/* Main Forecast + Quick Controls Card */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-4 md:flex-row md:items-center">
          <div>
            <h2 className="text-base font-bold text-slate-900 sm:text-lg">
              Traffic Trajectory & {horizon}-Day ML Forecast
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Historical actuals (solid blue) vs autoregressive{" "}
              {forecastResult?.modelLabel ?? "ML"} projections (dashed purple).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Model Quick Switcher */}
            <div className="inline-flex rounded-xl bg-slate-100 p-1">
              {MODEL_OPTIONS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelectedModel(m.id)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all ${
                    selectedModel === m.id
                      ? "bg-[#0F172A] text-white shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {/* Horizon Switcher */}
            <div className="inline-flex rounded-xl bg-slate-100 p-1">
              {([7, 30] as const).map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => setHorizon(h)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all ${
                    horizon === h
                      ? "bg-purple-600 text-white shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {h}D
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-4">
          {isForecasting && !forecastResult ? (
            <div className="flex h-80 items-center justify-center text-sm text-slate-500">
              Training model and computing autoregressive forecast...
            </div>
          ) : forecastResult ? (
            <ForecastTimelineChart
              historical={filteredData.length >= 14 ? filteredData : dataset.data}
              forecasts={forecastResult.futureForecasts}
              historyWindowDays={Math.min(90, filteredData.length || 60)}
              height={340}
            />
          ) : null}
        </div>
      </div>

      {/* Bottom Grid: Model Validation Snapshot + Upcoming Predictions */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Test Set Actual vs Predicted */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Chronological Validation Fit
              </h3>
              <p className="text-xs text-slate-500">
                Held-out test window (R²:{" "}
                <strong className="text-slate-800">
                  {forecastResult ? forecastResult.metrics.r2.toFixed(3) : "—"}
                </strong>{" "}
                | MAE:{" "}
                <strong className="text-slate-800">
                  {forecastResult
                    ? Math.round(forecastResult.metrics.mae).toLocaleString()
                    : "—"}
                </strong>
                )
              </p>
            </div>
            <Link
              href="/performance"
              className="text-xs font-semibold text-blue-600 hover:text-blue-700"
            >
              Full Metrics →
            </Link>
          </div>

          {forecastResult ? (
            <ActualVsPredictedChart
              data={forecastResult.testComparison}
              height={260}
            />
          ) : (
            <div className="flex h-64 items-center justify-center text-xs text-slate-400">
              Waiting for model evaluation...
            </div>
          )}
        </div>

        {/* Next 7 Days Forecast Table Preview */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Upcoming Daily Forecast
              </h3>
              <p className="text-xs text-slate-500">
                Next 7 days projected by {forecastResult?.modelLabel ?? "ML"}
              </p>
            </div>
            <Link
              href="/forecast"
              className="text-xs font-semibold text-purple-600 hover:text-purple-700"
            >
              View All {horizon} Days →
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs font-semibold text-slate-500 uppercase">
                  <th className="py-2.5 pr-3">Date</th>
                  <th className="py-2.5 px-3">Day</th>
                  <th className="py-2.5 px-3 text-right">Predicted</th>
                  <th className="py-2.5 pl-3 text-right">80% Range</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(forecastResult?.futureForecasts.slice(0, 7) ?? []).map(
                  (row) => (
                    <tr key={row.date} className="hover:bg-slate-50/80">
                      <td className="py-2.5 pr-3 font-medium tabular-nums text-slate-800">
                        {row.date}
                      </td>
                      <td className="py-2.5 px-3 text-xs text-slate-600">
                        {row.dayOfWeek}
                      </td>
                      <td className="py-2.5 px-3 text-right font-bold tabular-nums text-purple-700">
                        {row.predicted.toLocaleString()}
                      </td>
                      <td className="py-2.5 pl-3 text-right text-xs tabular-nums text-slate-500">
                        {row.lowerBound.toLocaleString()} –{" "}
                        {row.upperBound.toLocaleString()}
                      </td>
                    </tr>
                  )
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
