"use client";

import React from "react";
import {
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Printer,
  Sparkles,
} from "lucide-react";
import { EmptyState } from "@/components/EmptyState";
import { useTraffic } from "@/components/TrafficContext";
import {
  buildForecastCsvReport,
  buildFullSummaryCsvReport,
  triggerCsvDownload,
} from "@/lib/reportGenerator";

export default function ReportsPage() {
  const { dataset, forecastResult, addToast } = useTraffic();

  if (!dataset) {
    return <EmptyState />;
  }

  const totalVisitors = dataset.data.reduce((acc, p) => acc + p.visitors, 0);
  const avgDaily = Math.round(totalVisitors / dataset.data.length);
  const peakDay = dataset.data.reduce(
    (best, p) => (p.visitors > best.visitors ? p : best),
    dataset.data[0]
  );

  const handleDownloadForecastCsv = () => {
    if (!forecastResult) return;
    const csv = buildForecastCsvReport(forecastResult, dataset);
    const filename = `traffic-forecast-${forecastResult.horizon}d-${forecastResult.model}.csv`;
    triggerCsvDownload(filename, csv);
    addToast({
      type: "success",
      title: "Forecast CSV Downloaded",
      description: `Saved ${filename}`,
    });
  };

  const handleDownloadFullReportCsv = () => {
    const csv = buildFullSummaryCsvReport(dataset, forecastResult);
    const filename = `traffic-full-report-${dataset.cleaningReport.endDate}.csv`;
    triggerCsvDownload(filename, csv);
    addToast({
      type: "success",
      title: "Full Analytics Report Downloaded",
      description: `Saved ${filename}`,
    });
  };

  return (
    <div className="space-y-6">
      {/* Export Actions Header */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Export Forecasts & Analytics Reports
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Download clean CSV reports for stakeholder sharing, BI imports, or offline modeling.
            </p>
          </div>

          <div className="no-print flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleDownloadForecastCsv}
              disabled={!forecastResult}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition-all hover:from-blue-700 hover:to-purple-700 disabled:opacity-50"
            >
              <Download className="h-4 w-4" />
              Download Forecast CSV ({forecastResult?.horizon ?? 7}D)
            </button>

            <button
              type="button"
              onClick={handleDownloadFullReportCsv}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 shadow-xs transition-colors hover:bg-slate-50"
            >
              <FileSpreadsheet className="h-4 w-4 text-blue-600" />
              Download Full Summary CSV
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <Printer className="h-4 w-4" />
              Print / PDF
            </button>
          </div>
        </div>
      </div>

      {/* Executive Summary Report Preview */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Traffic Summary Card */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-base font-bold text-slate-900">
              Historical Traffic Summary
            </h3>
            {dataset.isDemo && (
              <span className="inline-flex items-center gap-1 rounded-full bg-purple-50 px-2.5 py-0.5 text-[11px] font-semibold text-purple-700 ring-1 ring-purple-200">
                <Sparkles className="h-3 w-3" /> Synthetic Demo
              </span>
            )}
          </div>

          <dl className="mt-4 divide-y divide-slate-100 text-sm">
            <div className="flex justify-between py-2.5">
              <dt className="text-slate-500">Dataset Source</dt>
              <dd className="font-semibold text-slate-900">{dataset.name}</dd>
            </div>
            <div className="flex justify-between py-2.5">
              <dt className="text-slate-500">Date Span</dt>
              <dd className="font-medium tabular-nums text-slate-800">
                {dataset.cleaningReport.startDate} →{" "}
                {dataset.cleaningReport.endDate} ({dataset.data.length} days)
              </dd>
            </div>
            <div className="flex justify-between py-2.5">
              <dt className="text-slate-500">Cumulative Visitors</dt>
              <dd className="font-bold tabular-nums text-slate-900">
                {totalVisitors.toLocaleString()}
              </dd>
            </div>
            <div className="flex justify-between py-2.5">
              <dt className="text-slate-500">Average Daily Visitors</dt>
              <dd className="font-semibold tabular-nums text-slate-900">
                {avgDaily.toLocaleString()}
              </dd>
            </div>
            <div className="flex justify-between py-2.5">
              <dt className="text-slate-500">Highest Traffic Day</dt>
              <dd className="font-semibold tabular-nums text-blue-700">
                {peakDay.visitors.toLocaleString()} ({peakDay.date})
              </dd>
            </div>
          </dl>
        </div>

        {/* Model Performance Summary Card */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-base font-bold text-slate-900">
              Forecasting Model Summary
            </h3>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
              <CheckCircle2 className="h-3 w-3" /> Validated
            </span>
          </div>

          {forecastResult ? (
            <dl className="mt-4 divide-y divide-slate-100 text-sm">
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-500">Active ML Model</dt>
                <dd className="font-semibold text-slate-900">
                  {forecastResult.modelLabel}
                </dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-500">Forecast Horizon</dt>
                <dd className="font-medium text-slate-800">
                  Next {forecastResult.horizon} days
                </dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-500">Mean Absolute Error (MAE)</dt>
                <dd className="font-semibold tabular-nums text-slate-900">
                  {forecastResult.metrics.mae.toLocaleString()} visitors
                </dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-500">Root Mean Squared Error (RMSE)</dt>
                <dd className="font-semibold tabular-nums text-slate-900">
                  {forecastResult.metrics.rmse.toLocaleString()} visitors
                </dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-500">R² Score</dt>
                <dd className="font-bold tabular-nums text-purple-700">
                  {forecastResult.metrics.r2.toFixed(4)}
                </dd>
              </div>
            </dl>
          ) : (
            <p className="py-10 text-center text-xs text-slate-400">
              Model results will appear here once trained.
            </p>
          )}
        </div>
      </div>

      {/* Forecast Report Preview Table */}
      {forecastResult && (
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-6">
          <h3 className="mb-3 text-base font-bold text-slate-900">
            Forecast Report Preview ({forecastResult.futureForecasts.length} Days)
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase">
                  <th className="py-2.5 pr-4">Date</th>
                  <th className="py-2.5 px-4">Day</th>
                  <th className="py-2.5 px-4 text-right">Predicted Visitors</th>
                  <th className="py-2.5 px-4 text-right">Lower Bound (80%)</th>
                  <th className="py-2.5 pl-4 text-right">Upper Bound (80%)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {forecastResult.futureForecasts.map((row) => (
                  <tr key={row.date} className="hover:bg-slate-50">
                    <td className="py-2 pr-4 font-medium tabular-nums text-slate-800">
                      {row.date}
                    </td>
                    <td className="py-2 px-4 text-xs text-slate-600">
                      {row.dayOfWeek}
                    </td>
                    <td className="py-2 px-4 text-right font-bold tabular-nums text-purple-700">
                      {row.predicted.toLocaleString()}
                    </td>
                    <td className="py-2 px-4 text-right tabular-nums text-slate-600">
                      {row.lowerBound.toLocaleString()}
                    </td>
                    <td className="py-2 pl-4 text-right tabular-nums text-slate-600">
                      {row.upperBound.toLocaleString()}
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
