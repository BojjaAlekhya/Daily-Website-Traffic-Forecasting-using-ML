"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  FileSpreadsheet,
  Search,
  Sparkles,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { useTraffic } from "@/components/TrafficContext";
import { getDayOfWeekName } from "@/lib/ml/features";

const PAGE_SIZE = 15;

export default function DataUploadPage() {
  const {
    dataset,
    isLoadingDemo,
    loadDemoData,
    uploadCsvContent,
    clearDataset,
    addToast,
  } = useTraffic();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadError, setUploadError] = useState<{
    error: string;
    details?: string;
  } | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [page, setPage] = useState(1);

  const handleFile = async (file: File) => {
    setUploadError(null);
    if (!file.name.toLowerCase().endsWith(".csv")) {
      const err = {
        error: `Unsupported file type: "${file.name}"`,
        details: "Please upload a comma-separated values (.csv) file.",
      };
      setUploadError(err);
      addToast({ type: "error", title: "Invalid File", description: err.error });
      return;
    }

    setIsProcessing(true);
    try {
      const text = await file.text();
      const result = await uploadCsvContent(file.name, text);
      if (!result.ok) {
        setUploadError({
          error: result.error ?? "Failed to parse CSV file.",
          details: result.details,
        });
      } else {
        setPage(1);
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const filteredRows = useMemo(() => {
    if (!dataset) return [];
    const reversed = [...dataset.data].reverse(); // newest first for inspection
    if (!searchTerm.trim()) return reversed;
    const q = searchTerm.trim().toLowerCase();
    return reversed.filter(
      (r) =>
        r.date.toLowerCase().includes(q) ||
        String(r.visitors).includes(q) ||
        getDayOfWeekName(r.date).toLowerCase().includes(q)
    );
  }, [dataset, searchTerm]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filteredRows.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  return (
    <div className="space-y-6">
      {/* Upload Dropzone & Actions */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Import Historical Traffic CSV
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Accepts <code className="rounded bg-slate-100 px-1 py-0.5">date</code> and{" "}
                <code className="rounded bg-slate-100 px-1 py-0.5">visitors</code> columns.
                Automatically handles missing values, duplicate dates, and calendar gaps.
              </p>
            </div>
            <a
              href="/sample-traffic.csv"
              download="sample-traffic.csv"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100"
            >
              <Download className="h-3.5 w-3.5 text-blue-600" />
              Sample CSV
            </a>
          </div>

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              const file = e.dataTransfer.files?.[0];
              if (file) void handleFile(file);
            }}
            onClick={() => fileInputRef.current?.click()}
            className={`mt-5 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 text-center transition-all ${
              isDragging
                ? "border-blue-500 bg-blue-50/70"
                : "border-slate-300 bg-slate-50/60 hover:border-blue-400 hover:bg-blue-50/30"
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleFile(file);
                e.target.value = "";
              }}
            />

            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
              <UploadCloud className="h-6 w-6" />
            </div>
            <p className="mt-3 text-sm font-semibold text-slate-800">
              {isProcessing
                ? "Validating and cleaning CSV..."
                : "Drag and drop your CSV file here, or click to browse"}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Minimum 30 days required • Stored locally in browser memory (serverless-safe)
            </p>
          </div>

          {uploadError && (
            <div className="mt-4 flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-rose-900">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
              <div className="text-xs leading-relaxed">
                <p className="font-bold">{uploadError.error}</p>
                {uploadError.details && (
                  <p className="mt-1 text-rose-700">{uploadError.details}</p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Demo & Data Format Guide Card */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-[#0F172A] p-6 text-white shadow-xs">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-500/20 px-2.5 py-1 text-[11px] font-semibold text-purple-300 ring-1 ring-purple-500/30">
              <Sparkles className="h-3.5 w-3.5" />
              Synthetic Test Data
            </span>
            <h3 className="mt-3 text-lg font-bold">Need Instant Test Data?</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
              Load 400 days of realistic{" "}
              <strong className="text-white">synthetic website traffic</strong>{" "}
              with weekday peaks, weekend dips, seasonal cycles, and organic
              growth trends.
            </p>

            <div className="mt-4 rounded-xl border border-slate-700/80 bg-slate-900/90 p-3 font-mono text-[11px] text-slate-300">
              <p className="text-slate-400"># Expected CSV Format</p>
              <p>date,visitors</p>
              <p>2026-12-01,3412</p>
              <p>2026-12-02,3890</p>
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-2">
            <button
              type="button"
              onClick={() => void loadDemoData()}
              disabled={isLoadingDemo}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-4 py-2.5 text-xs font-semibold text-white shadow-md transition-all hover:from-blue-700 hover:to-purple-700 disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4" />
              <span>{isLoadingDemo ? "Loading..." : "Load Demo Data"}</span>
            </button>

            {dataset && (
              <button
                type="button"
                onClick={clearDataset}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800/70 px-4 py-2 text-xs font-semibold text-slate-300 transition-colors hover:bg-slate-800 hover:text-white"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Clear Active Dataset</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Cleaning Summary & Data Table */}
      {dataset && (
        <>
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Dataset Validation & Cleaning Report
                  </h3>
                  <p className="text-xs text-slate-500">
                    {dataset.name} •{" "}
                    {dataset.isDemo
                      ? "Synthetic Demo Dataset"
                      : "User Uploaded CSV"}
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold tabular-nums text-slate-700">
                {dataset.cleaningReport.startDate} →{" "}
                {dataset.cleaningReport.endDate}
              </span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {[
                {
                  label: "Original Rows",
                  val: dataset.cleaningReport.originalRows,
                },
                {
                  label: "Clean Daily Rows",
                  val: dataset.cleaningReport.validRows,
                },
                {
                  label: "Missing Imputed",
                  val: dataset.cleaningReport.missingValuesHandled,
                },
                {
                  label: "Duplicates Merged",
                  val: dataset.cleaningReport.duplicateDatesMerged,
                },
                {
                  label: "Calendar Gaps Filled",
                  val: dataset.cleaningReport.gapsFilled,
                },
                {
                  label: "Invalid Dates Skipped",
                  val: dataset.cleaningReport.droppedRows,
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5"
                >
                  <p className="text-[11px] font-medium text-slate-500">
                    {stat.label}
                  </p>
                  <p className="mt-1 text-lg font-bold tabular-nums text-slate-900">
                    {stat.val.toLocaleString()}
                  </p>
                </div>
              ))}
            </div>

            {dataset.cleaningReport.warnings.length > 0 && (
              <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
                <p className="font-semibold">Automatic Cleaning Notes:</p>
                <ul className="mt-1 list-inside list-disc space-y-0.5 text-amber-800">
                  {dataset.cleaningReport.warnings.map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Interactive Dataset Table */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-6">
            <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="h-5 w-5 text-blue-600" />
                <h3 className="text-base font-bold text-slate-900">
                  Historical Traffic Records ({filteredRows.length.toLocaleString()})
                </h3>
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Filter by date, day, count..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase">
                    <th className="py-3 pr-4">Date</th>
                    <th className="py-3 px-4">Day of Week</th>
                    <th className="py-3 px-4 text-right">Daily Visitors</th>
                    <th className="py-3 pl-4 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pageRows.map((row) => (
                    <tr key={row.date} className="hover:bg-slate-50">
                      <td className="py-2.5 pr-4 font-medium tabular-nums text-slate-800">
                        {row.date}
                      </td>
                      <td className="py-2.5 px-4 text-xs text-slate-600">
                        {getDayOfWeekName(row.date)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-semibold tabular-nums text-slate-900">
                        {row.visitors.toLocaleString()}
                      </td>
                      <td className="py-2.5 pl-4 text-right">
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                            row.imputed
                              ? "bg-amber-50 text-amber-700 ring-1 ring-amber-200"
                              : "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                          }`}
                        >
                          {row.imputed ? "Imputed" : "Observed"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4 text-xs text-slate-600">
              <span>
                Page {safePage} of {totalPages}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                >
                  <ChevronLeft className="h-3.5 w-3.5" /> Prev
                </button>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                >
                  Next <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
