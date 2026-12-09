"use client";

import React from "react";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Info,
  X,
} from "lucide-react";
import { ToastMessage } from "@/types/traffic";

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

const STYLES: Record<
  ToastMessage["type"],
  { border: string; iconBg: string; icon: React.ReactNode }
> = {
  success: {
    border: "border-emerald-200 bg-white",
    iconBg: "bg-emerald-50 text-emerald-600",
    icon: <CheckCircle2 className="h-4 w-4" />,
  },
  error: {
    border: "border-rose-200 bg-white",
    iconBg: "bg-rose-50 text-rose-600",
    icon: <AlertCircle className="h-4 w-4" />,
  },
  warning: {
    border: "border-amber-200 bg-white",
    iconBg: "bg-amber-50 text-amber-600",
    icon: <AlertTriangle className="h-4 w-4" />,
  },
  info: {
    border: "border-blue-200 bg-white",
    iconBg: "bg-blue-50 text-blue-600",
    icon: <Info className="h-4 w-4" />,
  },
};

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0"
    >
      {toasts.map((toast) => {
        const cfg = STYLES[toast.type];
        return (
          <div
            key={toast.id}
            className={`flex items-start gap-3 rounded-xl border p-3.5 shadow-lg shadow-slate-900/10 transition-all ${cfg.border}`}
          >
            <div className={`mt-0.5 rounded-lg p-1.5 ${cfg.iconBg}`}>
              {cfg.icon}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-slate-900">
                {toast.title}
              </p>
              {toast.description && (
                <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                  {toast.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              className="rounded-lg p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
              aria-label="Dismiss notification"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
