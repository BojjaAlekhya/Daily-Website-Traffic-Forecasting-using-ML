"use client";

import React from "react";
import Link from "next/link";
import { BarChart3, Sparkles, UploadCloud } from "lucide-react";
import { useTraffic } from "./TrafficContext";

interface EmptyStateProps {
  title?: string;
  description?: string;
}

export function EmptyState({
  title = "No Website Traffic Dataset Loaded",
  description = "Upload a historical daily traffic CSV file (with date and visitors columns) or load our 400-day synthetic demo dataset to train ML models and forecast future traffic.",
}: EmptyStateProps) {
  const { loadDemoData, isLoadingDemo } = useTraffic();

  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center shadow-xs sm:p-12">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-50 to-purple-50 text-blue-600 ring-1 ring-blue-100">
        <BarChart3 className="h-8 w-8" />
      </div>
      <h2 className="mt-5 text-xl font-bold text-slate-900">{title}</h2>
      <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-slate-600">
        {description}
      </p>

      <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
        <button
          type="button"
          onClick={() => void loadDemoData()}
          disabled={isLoadingDemo}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-5 py-3 text-sm font-semibold text-white shadow-md shadow-blue-600/20 transition-all hover:from-blue-700 hover:to-purple-700 disabled:opacity-60 sm:w-auto"
        >
          <Sparkles className="h-4 w-4" />
          <span>{isLoadingDemo ? "Loading Demo Data..." : "Load Demo Data"}</span>
        </button>

        <Link
          href="/upload"
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 shadow-xs transition-all hover:border-blue-300 hover:bg-slate-50 sm:w-auto"
        >
          <UploadCloud className="h-4 w-4 text-blue-600" />
          <span>Upload CSV File</span>
        </Link>
      </div>

      <p className="mt-5 text-xs text-slate-500">
        Note: The demo dataset contains 400 days of{" "}
        <span className="font-semibold text-purple-700">
          realistic synthetic website traffic
        </span>{" "}
        for testing and model benchmarking.
      </p>
    </div>
  );
}
