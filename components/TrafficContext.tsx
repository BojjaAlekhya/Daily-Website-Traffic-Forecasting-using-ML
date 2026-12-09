"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { parseAndCleanTrafficCsv } from "@/lib/csvParser";
import {
  CompareModelsResponse,
  DatasetState,
  ForecastHorizon,
  ModelForecastResult,
  ModelType,
  ToastMessage,
  TrafficDataPoint,
} from "@/types/traffic";

export type DatePreset = "30d" | "90d" | "180d" | "all" | "custom";

interface TrafficContextValue {
  dataset: DatasetState | null;
  selectedModel: ModelType;
  horizon: ForecastHorizon;
  forecastResult: ModelForecastResult | null;
  benchmarkResult: CompareModelsResponse | null;
  isLoadingDemo: boolean;
  isForecasting: boolean;
  isBenchmarking: boolean;
  datePreset: DatePreset;
  customStartDate: string;
  customEndDate: string;
  filteredData: TrafficDataPoint[];
  toasts: ToastMessage[];
  setDatePreset: (preset: DatePreset) => void;
  setCustomDateRange: (start: string, end: string) => void;
  setSelectedModel: (model: ModelType) => void;
  setHorizon: (horizon: ForecastHorizon) => void;
  loadDemoData: () => Promise<void>;
  uploadCsvContent: (
    fileName: string,
    csvText: string
  ) => Promise<{ ok: boolean; error?: string; details?: string }>;
  clearDataset: () => void;
  runForecast: (
    overrideModel?: ModelType,
    overrideHorizon?: ForecastHorizon,
    overrideDataset?: DatasetState
  ) => Promise<void>;
  runModelComparison: (overrideDataset?: DatasetState) => Promise<void>;
  addToast: (toast: Omit<ToastMessage, "id">) => void;
  dismissToast: (id: string) => void;
}

const STORAGE_KEY_DATASET = "traffic_ml_dataset_v1";
const STORAGE_KEY_MODEL = "traffic_ml_model_v1";
const STORAGE_KEY_HORIZON = "traffic_ml_horizon_v1";

const TrafficContext = createContext<TrafficContextValue | undefined>(
  undefined
);

export function TrafficProvider({ children }: { children: React.ReactNode }) {
  const [dataset, setDataset] = useState<DatasetState | null>(null);
  const [selectedModel, setSelectedModelState] =
    useState<ModelType>("gradient_boosting");
  const [horizon, setHorizonState] = useState<ForecastHorizon>(7);
  const [forecastResult, setForecastResult] =
    useState<ModelForecastResult | null>(null);
  const [benchmarkResult, setBenchmarkResult] =
    useState<CompareModelsResponse | null>(null);

  const [isLoadingDemo, setIsLoadingDemo] = useState(false);
  const [isForecasting, setIsForecasting] = useState(false);
  const [isBenchmarking, setIsBenchmarking] = useState(false);

  const [datePreset, setDatePreset] = useState<DatePreset>("all");
  const [customStartDate, setCustomStartDate] = useState("");
  const [customEndDate, setCustomEndDate] = useState("");

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [hydrated, setHydrated] = useState(false);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (toast: Omit<ToastMessage, "id">) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
      setTimeout(() => {
        dismissToast(id);
      }, 4500);
    },
    [dismissToast]
  );

  const runForecast = useCallback(
    async (
      overrideModel?: ModelType,
      overrideHorizon?: ForecastHorizon,
      overrideDataset?: DatasetState
    ) => {
      const activeDataset = overrideDataset ?? dataset;
      if (!activeDataset || activeDataset.data.length < 30) return;

      const model = overrideModel ?? selectedModel;
      const targetHorizon = overrideHorizon ?? horizon;

      setIsForecasting(true);
      try {
        const res = await fetch("/api/forecast", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            data: activeDataset.data,
            model,
            horizon: targetHorizon,
          }),
        });
        const json = await res.json();
        if (!res.ok) {
          throw new Error(json.details || json.error || "Forecast failed");
        }
        setForecastResult(json as ModelForecastResult);
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Failed to run ML forecast.";
        addToast({
          type: "error",
          title: "Forecasting Error",
          description: msg,
        });
      } finally {
        setIsForecasting(false);
      }
    },
    [dataset, selectedModel, horizon, addToast]
  );

  const runModelComparison = useCallback(
    async (overrideDataset?: DatasetState) => {
      const activeDataset = overrideDataset ?? dataset;
      if (!activeDataset || activeDataset.data.length < 30) return;

      setIsBenchmarking(true);
      try {
        const res = await fetch("/api/compare", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ data: activeDataset.data }),
        });
        const json = await res.json();
        if (!res.ok) {
          throw new Error(json.details || json.error || "Comparison failed");
        }
        setBenchmarkResult(json as CompareModelsResponse);
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Failed to compare models.";
        addToast({
          type: "error",
          title: "Model Benchmark Error",
          description: msg,
        });
      } finally {
        setIsBenchmarking(false);
      }
    },
    [dataset, addToast]
  );

  // Restore saved browser dataset/preferences (stateless serverless friendly)
  useEffect(() => {
    try {
      const savedModel = localStorage.getItem(STORAGE_KEY_MODEL) as ModelType | null;
      const savedHorizon = localStorage.getItem(STORAGE_KEY_HORIZON);
      const savedDatasetRaw = localStorage.getItem(STORAGE_KEY_DATASET);

      const initialModel: ModelType =
        savedModel === "linear_regression" ||
        savedModel === "random_forest" ||
        savedModel === "gradient_boosting"
          ? savedModel
          : "gradient_boosting";

      const initialHorizon: ForecastHorizon = savedHorizon === "30" ? 30 : 7;

      setSelectedModelState(initialModel);
      setHorizonState(initialHorizon);

      if (savedDatasetRaw) {
        const parsed = JSON.parse(savedDatasetRaw) as DatasetState;
        if (parsed && Array.isArray(parsed.data) && parsed.data.length >= 30) {
          setDataset(parsed);
          setCustomStartDate(parsed.cleaningReport.startDate);
          setCustomEndDate(parsed.cleaningReport.endDate);
        }
      }
    } catch {
      // Ignore corrupt localStorage entries
    } finally {
      setHydrated(true);
    }
  }, []);

  // Automatically trigger forecast & benchmark once hydrated if dataset exists
  useEffect(() => {
    if (hydrated && dataset && !forecastResult && !isForecasting) {
      void runForecast(selectedModel, horizon, dataset);
      void runModelComparison(dataset);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, dataset]);

  const persistDataset = useCallback((next: DatasetState | null) => {
    try {
      if (next) {
        localStorage.setItem(STORAGE_KEY_DATASET, JSON.stringify(next));
      } else {
        localStorage.removeItem(STORAGE_KEY_DATASET);
      }
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const loadDemoData = useCallback(async () => {
    setIsLoadingDemo(true);
    try {
      const res = await fetch("/api/sample-data");
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Unable to load demo dataset.");
      }

      const nextDataset: DatasetState = {
        id: `demo-${Date.now()}`,
        name: json.name,
        isDemo: true,
        data: json.data,
        cleaningReport: json.cleaningReport,
        loadedAt: new Date().toISOString(),
      };

      setDataset(nextDataset);
      persistDataset(nextDataset);
      setDatePreset("all");
      setCustomStartDate(nextDataset.cleaningReport.startDate);
      setCustomEndDate(nextDataset.cleaningReport.endDate);
      setForecastResult(null);
      setBenchmarkResult(null);

      addToast({
        type: "info",
        title: "Synthetic Demo Data Loaded",
        description: `${nextDataset.data.length} days of realistic synthetic traffic (${nextDataset.cleaningReport.startDate} to ${nextDataset.cleaningReport.endDate}).`,
      });

      await Promise.all([
        runForecast(selectedModel, horizon, nextDataset),
        runModelComparison(nextDataset),
      ]);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to load sample data.";
      addToast({
        type: "error",
        title: "Load Failed",
        description: msg,
      });
    } finally {
      setIsLoadingDemo(false);
    }
  }, [
    addToast,
    horizon,
    persistDataset,
    runForecast,
    runModelComparison,
    selectedModel,
  ]);

  const uploadCsvContent = useCallback(
    async (
      fileName: string,
      csvText: string
    ): Promise<{ ok: boolean; error?: string; details?: string }> => {
      const parsed = parseAndCleanTrafficCsv(csvText);
      if (!parsed.ok) {
        addToast({
          type: "error",
          title: "Invalid CSV File",
          description: parsed.error,
        });
        return {
          ok: false,
          error: parsed.error,
          details: parsed.details,
        };
      }

      const nextDataset: DatasetState = {
        id: `csv-${Date.now()}`,
        name: fileName,
        isDemo: false,
        data: parsed.data,
        cleaningReport: parsed.cleaningReport,
        loadedAt: new Date().toISOString(),
      };

      setDataset(nextDataset);
      persistDataset(nextDataset);
      setDatePreset("all");
      setCustomStartDate(nextDataset.cleaningReport.startDate);
      setCustomEndDate(nextDataset.cleaningReport.endDate);
      setForecastResult(null);
      setBenchmarkResult(null);

      addToast({
        type: "success",
        title: "CSV Imported & Cleaned",
        description: `Loaded ${nextDataset.data.length} daily records from ${fileName}.`,
      });

      await Promise.all([
        runForecast(selectedModel, horizon, nextDataset),
        runModelComparison(nextDataset),
      ]);

      return { ok: true };
    },
    [
      addToast,
      horizon,
      persistDataset,
      runForecast,
      runModelComparison,
      selectedModel,
    ]
  );

  const clearDataset = useCallback(() => {
    setDataset(null);
    setForecastResult(null);
    setBenchmarkResult(null);
    persistDataset(null);
    addToast({
      type: "info",
      title: "Dataset Cleared",
      description: "Upload a CSV or load demo data to continue forecasting.",
    });
  }, [addToast, persistDataset]);

  const setSelectedModel = useCallback(
    (model: ModelType) => {
      setSelectedModelState(model);
      try {
        localStorage.setItem(STORAGE_KEY_MODEL, model);
      } catch {
        // ignore
      }
      if (dataset) {
        void runForecast(model, horizon, dataset);
      }
    },
    [dataset, horizon, runForecast]
  );

  const setHorizon = useCallback(
    (nextHorizon: ForecastHorizon) => {
      setHorizonState(nextHorizon);
      try {
        localStorage.setItem(STORAGE_KEY_HORIZON, String(nextHorizon));
      } catch {
        // ignore
      }
      if (dataset) {
        void runForecast(selectedModel, nextHorizon, dataset);
      }
    },
    [dataset, runForecast, selectedModel]
  );

  const setCustomDateRange = useCallback((start: string, end: string) => {
    setCustomStartDate(start);
    setCustomEndDate(end);
    setDatePreset("custom");
  }, []);

  const filteredData = useMemo(() => {
    if (!dataset) return [];
    const data = dataset.data;
    if (datePreset === "all" || data.length === 0) return data;

    if (datePreset === "custom") {
      return data.filter((pt) => {
        if (customStartDate && pt.date < customStartDate) return false;
        if (customEndDate && pt.date > customEndDate) return false;
        return true;
      });
    }

    const days = datePreset === "30d" ? 30 : datePreset === "90d" ? 90 : 180;
    return data.slice(-days);
  }, [dataset, datePreset, customStartDate, customEndDate]);

  return (
    <TrafficContext.Provider
      value={{
        dataset,
        selectedModel,
        horizon,
        forecastResult,
        benchmarkResult,
        isLoadingDemo,
        isForecasting,
        isBenchmarking,
        datePreset,
        customStartDate,
        customEndDate,
        filteredData,
        toasts,
        setDatePreset,
        setCustomDateRange,
        setSelectedModel,
        setHorizon,
        loadDemoData,
        uploadCsvContent,
        clearDataset,
        runForecast,
        runModelComparison,
        addToast,
        dismissToast,
      }}
    >
      {children}
    </TrafficContext.Provider>
  );
}

export function useTraffic(): TrafficContextValue {
  const ctx = useContext(TrafficContext);
  if (!ctx) {
    throw new Error("useTraffic must be used inside a TrafficProvider.");
  }
  return ctx;
}
