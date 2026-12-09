"use client";

import React from "react";
import { DateRangeFilter } from "@/components/DateRangeFilter";
import { EmptyState } from "@/components/EmptyState";
import { useTraffic } from "@/components/TrafficContext";
import {
  ActualVsPredictedChart,
  HistoricalTrafficChart,
  MonthlyTrendsChart,
  TrafficDistributionChart,
  WeeklyComparisonChart,
} from "@/components/charts/TrafficCharts";

export default function AnalyticsPage() {
  const { dataset, filteredData, forecastResult } = useTraffic();

  if (!dataset) {
    return <EmptyState />;
  }

  return (
    <div className="space-y-6">
      <DateRangeFilter />

      {/* 1. Historical Daily Traffic Line Chart */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-6">
        <div className="mb-4">
          <h2 className="text-base font-bold text-slate-900 sm:text-lg">
            Historical Daily Website Traffic
          </h2>
          <p className="text-xs text-slate-500">
            Daily unique visitors alongside the 7-day rolling mean ({filteredData.length} days selected).
          </p>
        </div>
        <HistoricalTrafficChart data={filteredData} height={340} />
      </div>

      {/* 2. Weekly Comparison & 3. Monthly Trends */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-6">
          <div className="mb-4">
            <h3 className="text-base font-bold text-slate-900">
              Weekly Traffic Comparison (By Day of Week)
            </h3>
            <p className="text-xs text-slate-500">
              Weekdays (blue) vs weekends (purple) reveal strong weekly seasonality.
            </p>
          </div>
          <WeeklyComparisonChart data={filteredData} height={300} />
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-6">
          <div className="mb-4">
            <h3 className="text-base font-bold text-slate-900">
              Monthly Traffic Trends
            </h3>
            <p className="text-xs text-slate-500">
              Aggregated monthly visitor volume (bars) vs daily average (line).
            </p>
          </div>
          <MonthlyTrendsChart data={filteredData} height={300} />
        </div>
      </div>

      {/* 4. Actual vs Predicted & 5. Traffic Distribution */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-6">
          <div className="mb-4">
            <h3 className="text-base font-bold text-slate-900">
              Actual vs Predicted Traffic ({forecastResult?.modelLabel ?? "ML"})
            </h3>
            <p className="text-xs text-slate-500">
              Out-of-sample chronological test window predictions vs ground truth.
            </p>
          </div>
          {forecastResult ? (
            <ActualVsPredictedChart
              data={forecastResult.testComparison}
              height={300}
            />
          ) : (
            <div className="flex h-72 items-center justify-center text-xs text-slate-400">
              Training model...
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-6">
          <div className="mb-4">
            <h3 className="text-base font-bold text-slate-900">
              Daily Traffic Distribution
            </h3>
            <p className="text-xs text-slate-500">
              Histogram showing how frequently daily visitor counts fall within each range.
            </p>
          </div>
          <TrafficDistributionChart data={filteredData} height={300} />
        </div>
      </div>
    </div>
  );
}
