"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  BarChart3,
  BrainCircuit,
  Database,
  FileDown,
  Gauge,
  LayoutDashboard,
  Menu,
  Sparkles,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import { ToastContainer } from "./ToastContainer";
import { useTraffic } from "./TrafficContext";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Overview", icon: LayoutDashboard },
  { href: "/upload", label: "Data Upload", icon: UploadCloud },
  { href: "/analytics", label: "Visualizations", icon: BarChart3 },
  { href: "/forecast", label: "ML Forecasting", icon: BrainCircuit },
  { href: "/performance", label: "Model Performance", icon: Gauge },
  { href: "/reports", label: "Reports & Export", icon: FileDown },
];

const MODEL_SHORT_NAMES = {
  linear_regression: "Linear Regression",
  random_forest: "Random Forest",
  gradient_boosting: "Gradient Boosting",
} as const;

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const {
    dataset,
    selectedModel,
    isLoadingDemo,
    isForecasting,
    loadDemoData,
    clearDataset,
    toasts,
    dismissToast,
  } = useTraffic();

  const currentPage =
    NAV_ITEMS.find((item) => item.href === pathname)?.label ?? "Dashboard";

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#0B1120] text-slate-200">
      {/* Brand Header */}
      <div className="flex items-center gap-3 border-b border-slate-800/80 px-5 py-5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 text-white shadow-lg shadow-blue-600/25">
          <Activity className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-bold tracking-tight text-white">
            TrafficPulse ML
          </p>
          <p className="truncate text-[11px] font-medium text-slate-400">
            Daily Visitor Forecasting
          </p>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 space-y-1.5 overflow-y-auto px-3 py-5">
        <p className="px-3 pb-1 text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
          Analytics & ML
        </p>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileMenuOpen(false)}
              className={`group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                isActive
                  ? "bg-gradient-to-r from-blue-600/90 to-purple-600/80 text-white shadow-md shadow-blue-950/50"
                  : "text-slate-300 hover:bg-slate-800/70 hover:text-white"
              }`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 transition-transform group-hover:scale-105 ${
                  isActive ? "text-white" : "text-slate-400 group-hover:text-blue-400"
                }`}
              />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Sidebar Dataset Status Footer */}
      <div className="border-t border-slate-800/80 p-4">
        <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
              <Database className="h-3.5 w-3.5 text-blue-400" />
              Active Dataset
            </span>
            {dataset && (
              <button
                type="button"
                onClick={clearDataset}
                className="rounded p-1 text-slate-400 transition-colors hover:bg-slate-800 hover:text-rose-400"
                title="Clear loaded dataset"
                aria-label="Clear loaded dataset"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {dataset ? (
            <div className="mt-2 space-y-1.5">
              <p className="truncate text-xs font-medium text-white">
                {dataset.name}
              </p>
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    dataset.isDemo
                      ? "bg-purple-500/20 text-purple-300 ring-1 ring-purple-500/30"
                      : "bg-blue-500/20 text-blue-300 ring-1 ring-blue-500/30"
                  }`}
                >
                  {dataset.isDemo ? "Synthetic Demo" : "Uploaded CSV"}
                </span>
                <span className="text-[11px] tabular-nums text-slate-400">
                  {dataset.data.length} days
                </span>
              </div>
              <p className="text-[11px] tabular-nums text-slate-400">
                {dataset.cleaningReport.startDate} →{" "}
                {dataset.cleaningReport.endDate}
              </p>
            </div>
          ) : (
            <p className="mt-1.5 text-xs text-slate-400">
              No dataset loaded yet.
            </p>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-800 lg:block">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 h-full w-72 max-w-[82vw] shadow-2xl">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="absolute right-3 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
              aria-label="Close navigation menu"
            >
              <X className="h-5 w-5" />
            </button>
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Navigation Bar */}
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="inline-flex rounded-lg border border-slate-200 p-2 text-slate-600 transition-colors hover:bg-slate-100 lg:hidden"
                aria-label="Open navigation menu"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <h1 className="truncate text-base font-bold tracking-tight text-slate-900 sm:text-lg">
                  {currentPage}
                </h1>
                <p className="hidden truncate text-xs text-slate-500 sm:block">
                  Daily Website Traffic Forecasting Using Machine Learning
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2.5">
              {/* Active Model Status Pill */}
              <div className="hidden items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 md:flex">
                <span
                  className={`h-2 w-2 rounded-full ${
                    isForecasting
                      ? "animate-pulse bg-purple-500"
                      : "bg-emerald-500"
                  }`}
                />
                <span>
                  {isForecasting
                    ? "Training ML Model..."
                    : MODEL_SHORT_NAMES[selectedModel]}
                </span>
              </div>

              {/* Load Demo Data Quick Button */}
              <button
                type="button"
                onClick={() => void loadDemoData()}
                disabled={isLoadingDemo}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm shadow-blue-600/20 transition-all hover:from-blue-700 hover:to-purple-700 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
              >
                <Sparkles className="h-4 w-4" />
                <span>{isLoadingDemo ? "Loading..." : "Load Demo Data"}</span>
              </button>
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
