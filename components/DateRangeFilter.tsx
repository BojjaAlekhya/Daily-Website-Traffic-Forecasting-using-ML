"use client";

import React from "react";
import { Calendar } from "lucide-react";
import { DatePreset, useTraffic } from "./TrafficContext";

const PRESETS: { id: DatePreset; label: string }[] = [
  { id: "30d", label: "Last 30D" },
  { id: "90d", label: "Last 90D" },
  { id: "180d", label: "Last 180D" },
  { id: "all", label: "All Data" },
  { id: "custom", label: "Custom" },
];

export function DateRangeFilter() {
  const {
    dataset,
    datePreset,
    customStartDate,
    customEndDate,
    setDatePreset,
    setCustomDateRange,
  } = useTraffic();

  if (!dataset) return null;

  const minDate = dataset.cleaningReport.startDate;
  const maxDate = dataset.cleaningReport.endDate;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white px-4 py-3 shadow-xs">
      <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
        <Calendar className="h-4 w-4 text-blue-600" />
        <span>Date Range Filter</span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex flex-wrap rounded-xl bg-slate-100 p-1">
          {PRESETS.map((p) => {
            const active = datePreset === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setDatePreset(p.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                  active
                    ? "bg-[#0F172A] text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>

        {datePreset === "custom" && (
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              min={minDate}
              max={customEndDate || maxDate}
              value={customStartDate || minDate}
              onChange={(e) =>
                setCustomDateRange(e.target.value, customEndDate || maxDate)
              }
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-blue-500 focus:outline-none"
              aria-label="Start date"
            />
            <span className="text-xs text-slate-400">to</span>
            <input
              type="date"
              min={customStartDate || minDate}
              max={maxDate}
              value={customEndDate || maxDate}
              onChange={(e) =>
                setCustomDateRange(customStartDate || minDate, e.target.value)
              }
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-blue-500 focus:outline-none"
              aria-label="End date"
            />
          </div>
        )}
      </div>
    </div>
  );
}
