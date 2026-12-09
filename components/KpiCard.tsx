"use client";

import React from "react";

interface KpiCardProps {
  title: string;
  value: string;
  subtitle?: string;
  badge?: string;
  badgeTone?: "positive" | "negative" | "neutral";
  accent?: "blue" | "purple" | "navy" | "emerald";
  icon: React.ReactNode;
}

const ACCENT_CLASSES: Record<
  NonNullable<KpiCardProps["accent"]>,
  { iconBox: string; ring: string }
> = {
  blue: {
    iconBox: "bg-blue-50 text-blue-600 ring-1 ring-blue-100",
    ring: "hover:border-blue-200",
  },
  purple: {
    iconBox: "bg-purple-50 text-purple-600 ring-1 ring-purple-100",
    ring: "hover:border-purple-200",
  },
  navy: {
    iconBox: "bg-slate-900 text-white ring-1 ring-slate-800",
    ring: "hover:border-slate-300",
  },
  emerald: {
    iconBox: "bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100",
    ring: "hover:border-emerald-200",
  },
};

const BADGE_CLASSES = {
  positive: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
  negative: "bg-rose-50 text-rose-700 ring-1 ring-rose-200",
  neutral: "bg-slate-100 text-slate-700 ring-1 ring-slate-200",
};

export function KpiCard({
  title,
  value,
  subtitle,
  badge,
  badgeTone = "neutral",
  accent = "blue",
  icon,
}: KpiCardProps) {
  const accentStyle = ACCENT_CLASSES[accent];

  return (
    <div
      className={`group rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${accentStyle.ring}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
            {title}
          </p>
          <p className="mt-2 truncate text-2xl font-bold tracking-tight tabular-nums text-slate-900">
            {value}
          </p>
        </div>
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-transform group-hover:scale-105 ${accentStyle.iconBox}`}
        >
          {icon}
        </div>
      </div>

      {(subtitle || badge) && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
          {subtitle && (
            <span className="truncate text-xs text-slate-500">{subtitle}</span>
          )}
          {badge && (
            <span
              className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${BADGE_CLASSES[badgeTone]}`}
            >
              {badge}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
