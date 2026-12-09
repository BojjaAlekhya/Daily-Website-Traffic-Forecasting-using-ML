import { TrafficDataPoint } from "@/types/traffic";

export const FEATURE_NAMES = [
  "day",
  "month",
  "day_of_week",
  "is_weekend",
  "trend_index",
  "lag_1",
  "lag_7",
  "lag_14",
  "rolling_avg_7",
  "rolling_avg_14",
] as const;

export const FEATURE_LABELS: Record<(typeof FEATURE_NAMES)[number], string> = {
  day: "Day of Month",
  month: "Month of Year",
  day_of_week: "Day of Week",
  is_weekend: "Weekend Indicator",
  trend_index: "Long-Term Trend Index",
  lag_1: "1-Day Lag (Yesterday)",
  lag_7: "7-Day Lag (Last Week)",
  lag_14: "14-Day Lag (2 Weeks Ago)",
  rolling_avg_7: "7-Day Rolling Average",
  rolling_avg_14: "14-Day Rolling Average",
};

export interface EngineeredDataset {
  dates: string[];
  X: number[][];
  y: number[];
}

const DAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

export function getDayOfWeekName(isoDate: string): string {
  const dt = new Date(`${isoDate}T00:00:00Z`);
  return DAY_NAMES[dt.getUTCDay()];
}

export function addDaysIso(isoDate: string, daysToAdd: number): string {
  const ms = Date.parse(`${isoDate}T00:00:00Z`) + daysToAdd * 86400000;
  return new Date(ms).toISOString().slice(0, 10);
}

/**
 * Computes strictly causal (zero-leakage) time-series features for a target date
 * given historical visitor values up to t - 1.
 */
export function buildFeatureVector(
  historyVisitors: number[],
  targetIsoDate: string,
  targetIndex: number
): number[] {
  const n = historyVisitors.length;
  const dt = new Date(`${targetIsoDate}T00:00:00Z`);
  const day = dt.getUTCDate();
  const month = dt.getUTCMonth() + 1;
  const dayOfWeek = dt.getUTCDay();
  const isWeekend = dayOfWeek === 0 || dayOfWeek === 6 ? 1 : 0;

  // Strictly past lags (t - 1, t - 7, t - 14)
  const lag1 = historyVisitors[n - 1];
  const lag7 = historyVisitors[n - 7];
  const lag14 = historyVisitors[n - 14];

  // Strictly past rolling averages (excluding target day t)
  let sum7 = 0;
  for (let i = n - 7; i < n; i++) sum7 += historyVisitors[i];
  const rollingAvg7 = sum7 / 7;

  let sum14 = 0;
  for (let i = n - 14; i < n; i++) sum14 += historyVisitors[i];
  const rollingAvg14 = sum14 / 14;

  return [
    day,
    month,
    dayOfWeek,
    isWeekend,
    targetIndex,
    lag1,
    lag7,
    lag14,
    rollingAvg7,
    rollingAvg14,
  ];
}

/**
 * Transforms a chronologically sorted daily traffic series into supervised
 * ML feature matrix X and target vector y starting at index 14.
 */
export function buildFeatureMatrix(
  data: TrafficDataPoint[]
): EngineeredDataset {
  const dates: string[] = [];
  const X: number[][] = [];
  const y: number[] = [];

  if (data.length <= 14) {
    return { dates, X, y };
  }

  const values = data.map((d) => d.visitors);

  for (let i = 14; i < data.length; i++) {
    const historySlice = values.slice(0, i);
    const features = buildFeatureVector(historySlice, data[i].date, i);
    dates.push(data[i].date);
    X.push(features);
    y.push(data[i].visitors);
  }

  return { dates, X, y };
}
