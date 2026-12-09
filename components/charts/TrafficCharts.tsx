"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ActualVsPredictedPoint,
  FeatureImportanceItem,
  FuturePredictionPoint,
  TrafficDataPoint,
} from "@/types/traffic";

function useHasMounted(): boolean {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);
  return mounted;
}

function ChartSkeleton({ height = 300 }: { height?: number }) {
  return (
    <div
      style={{ height }}
      className="flex w-full animate-pulse items-center justify-center rounded-xl bg-slate-100 text-xs font-medium text-slate-400"
    >
      Rendering interactive chart...
    </div>
  );
}

const TOOLTIP_STYLE = {
  backgroundColor: "#0F172A",
  borderColor: "#1E293B",
  borderRadius: "12px",
  color: "#F8FAFC",
  fontSize: "12px",
  boxShadow: "0 10px 25px -5px rgba(15, 23, 42, 0.35)",
};

function formatCompactNum(val: number): string {
  if (val >= 1000000) return `${(val / 1000000).toFixed(1)}M`;
  if (val >= 1000) return `${(val / 1000).toFixed(1)}k`;
  return String(val);
}

/* 1. Historical Daily Traffic Chart (with 7-day rolling mean) */
export function HistoricalTrafficChart({
  data,
  height = 320,
}: {
  data: TrafficDataPoint[];
  height?: number;
}) {
  const mounted = useHasMounted();

  const chartData = useMemo(() => {
    return data.map((pt, idx) => {
      const start = Math.max(0, idx - 6);
      const slice = data.slice(start, idx + 1);
      const avg7 = Math.round(
        slice.reduce((acc, item) => acc + item.visitors, 0) / slice.length
      );
      return {
        date: pt.date,
        visitors: pt.visitors,
        rolling7: avg7,
      };
    });
  }, [data]);

  if (!mounted) return <ChartSkeleton height={height} />;

  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={chartData}
          margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
        >
          <defs>
            <linearGradient id="histBlueGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#2563EB" stopOpacity={0.28} />
              <stop offset="95%" stopColor="#2563EB" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
          <XAxis
            dataKey="date"
            tick={{ fontSize: 11, fill: "#64748B" }}
            tickLine={false}
            axisLine={{ stroke: "#E2E8F0" }}
            minTickGap={36}
          />
          <YAxis
            tickFormatter={formatCompactNum}
            tick={{ fontSize: 11, fill: "#64748B" }}
            tickLine={false}
            axisLine={false}
            width={48}
          />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            labelStyle={{ color: "#94A3B8", marginBottom: 4 }}
            formatter={(value: number, name: string) => [
              value.toLocaleString(),
              name === "visitors" ? "Daily Visitors" : "7-Day Rolling Avg",
            ]}
          />
          <Legend
            wrapperStyle={{ fontSize: 12, paddingTop: 8 }}
            formatter={(val) =>
              val === "visitors" ? "Daily Visitors" : "7-Day Rolling Average"
            }
          />
          <Area
            type="monotone"
            dataKey="visitors"
            stroke="#2563EB"
            strokeWidth={2}
            fill="url(#histBlueGrad)"
            dot={false}
            activeDot={{ r: 5, fill: "#2563EB", stroke: "#fff", strokeWidth: 2 }}
          />
          <Line
            type="monotone"
            dataKey="rolling7"
            stroke="#7C3AED"
            strokeWidth={2}
            dot={false}
            strokeDasharray="5 4"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

/* 2. Weekly Traffic Comparison (Average Visitors by Day of Week) */
export function WeeklyComparisonChart({
  data,
  height = 300,
}: {
  data: TrafficDataPoint[];
  height?: number;
}) {
  const mounted = useHasMounted();

  const weeklyData = useMemo(() => {
    const order = [1, 2, 3, 4, 5, 6, 0]; // Mon -> Sun
    const labels: Record<number, string> = {
      0: "Sun",
      1: "Mon",
      2: "Tue",
      3: "Wed",
      4: "Thu",
      5: "Fri",
      6: "Sat",
    };

    const sums: Record<number, number> = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
    const counts: Record<number, number> = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };

    for (const pt of data) {
      const dow = new Date(`${pt.date}T00:00:00Z`).getUTCDay();
      sums[dow] += pt.visitors;
      counts[dow] += 1;
    }

    return order.map((dow) => ({
      day: labels[dow],
      avgVisitors: counts[dow] > 0 ? Math.round(sums[dow] / counts[dow]) : 0,
      isWeekend: dow === 0 || dow === 6,
    }));
  }, [data]);

  if (!mounted) return <ChartSkeleton height={height} />;

  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={weeklyData}
          margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
          <XAxis
            dataKey="day"
            tick={{ fontSize: 12, fill: "#475569", fontWeight: 500 }}
            tickLine={false}
            axisLine={{ stroke: "#E2E8F0" }}
          />
          <YAxis
            tickFormatter={formatCompactNum}
            tick={{ fontSize: 11, fill: "#64748B" }}
            tickLine={false}
            axisLine={false}
            width={48}
          />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            cursor={{ fill: "rgba(37, 99, 235, 0.06)" }}
            formatter={(value: number) => [
              `${value.toLocaleString()} visitors/day`,
              "Average Traffic",
            ]}
          />
          <Bar dataKey="avgVisitors" radius={[8, 8, 0, 0]} maxBarSize={48}>
            {weeklyData.map((entry, idx) => (
              <Cell
                key={`dow-${idx}`}
                fill={entry.isWeekend ? "#7C3AED" : "#2563EB"}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/* 3. Monthly Traffic Trends Chart */
export function MonthlyTrendsChart({
  data,
  height = 300,
}: {
  data: TrafficDataPoint[];
  height?: number;
}) {
  const mounted = useHasMounted();

  const monthlyData = useMemo(() => {
    const map = new Map<string, { sum: number; count: number }>();
    for (const pt of data) {
      const monthKey = pt.date.slice(0, 7); // YYYY-MM
      const cur = map.get(monthKey) ?? { sum: 0, count: 0 };
      cur.sum += pt.visitors;
      cur.count += 1;
      map.set(monthKey, cur);
    }

    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, stats]) => ({
        month,
        totalVisitors: stats.sum,
        avgDaily: Math.round(stats.sum / stats.count),
      }));
  }, [data]);

  if (!mounted) return <ChartSkeleton height={height} />;

  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart
          data={monthlyData}
          margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
          <XAxis
            dataKey="month"
            tick={{ fontSize: 11, fill: "#64748B" }}
            tickLine={false}
            axisLine={{ stroke: "#E2E8F0" }}
          />
          <YAxis
            yAxisId="left"
            tickFormatter={formatCompactNum}
            tick={{ fontSize: 11, fill: "#64748B" }}
            tickLine={false}
            axisLine={false}
            width={50}
          />
          <YAxis
            yAxisId="right"
            orientation="right"
            tickFormatter={formatCompactNum}
            tick={{ fontSize: 11, fill: "#7C3AED" }}
            tickLine={false}
            axisLine={false}
            width={48}
          />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            formatter={(value: number, name: string) => [
              value.toLocaleString(),
              name === "totalVisitors" ? "Monthly Total" : "Avg Daily Visitors",
            ]}
          />
          <Legend
            wrapperStyle={{ fontSize: 12, paddingTop: 8 }}
            formatter={(val) =>
              val === "totalVisitors" ? "Monthly Total" : "Avg Daily Visitors"
            }
          />
          <Bar
            yAxisId="left"
            dataKey="totalVisitors"
            fill="#2563EB"
            radius={[6, 6, 0, 0]}
            maxBarSize={36}
          />
          <Line
            yAxisId="right"
            type="monotone"
            dataKey="avgDaily"
            stroke="#7C3AED"
            strokeWidth={2.5}
            dot={{ r: 3.5, fill: "#7C3AED" }}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

/* 4. Actual vs Predicted Chart (Chronological Test Set) */
export function ActualVsPredictedChart({
  data,
  height = 310,
}: {
  data: ActualVsPredictedPoint[];
  height?: number;
}) {
  const mounted = useHasMounted();

  if (!mounted) return <ChartSkeleton height={height} />;

  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={data}
          margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
          <XAxis
            dataKey="date"
            tick={{ fontSize: 11, fill: "#64748B" }}
            tickLine={false}
            axisLine={{ stroke: "#E2E8F0" }}
            minTickGap={24}
          />
          <YAxis
            tickFormatter={formatCompactNum}
            tick={{ fontSize: 11, fill: "#64748B" }}
            tickLine={false}
            axisLine={false}
            width={48}
          />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            formatter={(value: number, name: string) => [
              value.toLocaleString(),
              name === "actual" ? "Actual Visitors" : "Model Predicted",
            ]}
          />
          <Legend
            wrapperStyle={{ fontSize: 12, paddingTop: 8 }}
            formatter={(val) =>
              val === "actual" ? "Actual Visitors" : "Model Predicted"
            }
          />
          <Line
            type="monotone"
            dataKey="actual"
            stroke="#0F172A"
            strokeWidth={2.5}
            dot={false}
            activeDot={{ r: 5 }}
          />
          <Line
            type="monotone"
            dataKey="predicted"
            stroke="#7C3AED"
            strokeWidth={2.2}
            strokeDasharray="6 3"
            dot={false}
            activeDot={{ r: 5 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

/* 5. Traffic Distribution Histogram */
export function TrafficDistributionChart({
  data,
  height = 300,
}: {
  data: TrafficDataPoint[];
  height?: number;
}) {
  const mounted = useHasMounted();

  const bins = useMemo(() => {
    if (data.length === 0) return [];
    const values = data.map((d) => d.visitors);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const numBins = 10;
    const step = Math.max(1, Math.ceil((max - min + 1) / numBins));

    const buckets = Array.from({ length: numBins }, (_, i) => {
      const low = min + i * step;
      const high = low + step - 1;
      return {
        range: `${formatCompactNum(low)}–${formatCompactNum(high)}`,
        days: 0,
      };
    });

    for (const v of values) {
      const idx = Math.min(numBins - 1, Math.floor((v - min) / step));
      buckets[idx].days += 1;
    }

    return buckets;
  }, [data]);

  if (!mounted) return <ChartSkeleton height={height} />;

  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={bins}
          margin={{ top: 10, right: 12, left: 0, bottom: 10 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
          <XAxis
            dataKey="range"
            tick={{ fontSize: 10, fill: "#64748B" }}
            tickLine={false}
            axisLine={{ stroke: "#E2E8F0" }}
            interval={0}
            angle={-20}
            textAnchor="end"
            height={46}
          />
          <YAxis
            tick={{ fontSize: 11, fill: "#64748B" }}
            tickLine={false}
            axisLine={false}
            width={36}
            allowDecimals={false}
          />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            cursor={{ fill: "rgba(124, 58, 237, 0.08)" }}
            formatter={(value: number) => [`${value} days`, "Frequency"]}
          />
          <Bar dataKey="days" fill="#7C3AED" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/* 6. Combined Historical + Future Forecast Timeline Chart */
export function ForecastTimelineChart({
  historical,
  forecasts,
  historyWindowDays = 60,
  height = 360,
}: {
  historical: TrafficDataPoint[];
  forecasts: FuturePredictionPoint[];
  historyWindowDays?: number;
  height?: number;
}) {
  const mounted = useHasMounted();

  const { combined, boundaryDate } = useMemo(() => {
    const recent = historical.slice(-historyWindowDays);
    const lastHist = recent[recent.length - 1];

    const rows: {
      date: string;
      actual: number | null;
      predicted: number | null;
      upperBound: number | null;
      lowerBound: number | null;
    }[] = recent.map((pt, idx) => ({
      date: pt.date,
      actual: pt.visitors,
      // Connect forecast line smoothly from the last historical point
      predicted: idx === recent.length - 1 ? pt.visitors : null,
      upperBound: null,
      lowerBound: null,
    }));

    for (const f of forecasts) {
      rows.push({
        date: f.date,
        actual: null,
        predicted: f.predicted,
        upperBound: f.upperBound,
        lowerBound: f.lowerBound,
      });
    }

    return {
      combined: rows,
      boundaryDate: lastHist?.date ?? "",
    };
  }, [historical, forecasts, historyWindowDays]);

  if (!mounted) return <ChartSkeleton height={height} />;

  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart
          data={combined}
          margin={{ top: 14, right: 16, left: 0, bottom: 0 }}
        >
          <defs>
            <linearGradient id="forecastBand" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#7C3AED" stopOpacity={0.22} />
              <stop offset="95%" stopColor="#7C3AED" stopOpacity={0.04} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
          <XAxis
            dataKey="date"
            tick={{ fontSize: 11, fill: "#64748B" }}
            tickLine={false}
            axisLine={{ stroke: "#E2E8F0" }}
            minTickGap={28}
          />
          <YAxis
            tickFormatter={formatCompactNum}
            tick={{ fontSize: 11, fill: "#64748B" }}
            tickLine={false}
            axisLine={false}
            width={48}
          />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            formatter={(value: number, name: string) => {
              const labels: Record<string, string> = {
                actual: "Historical Actual",
                predicted: "ML Forecast",
                upperBound: "Upper Estimate (80%)",
                lowerBound: "Lower Estimate (80%)",
              };
              return [value.toLocaleString(), labels[name] ?? name];
            }}
          />
          <Legend
            wrapperStyle={{ fontSize: 12, paddingTop: 10 }}
            formatter={(val) => {
              const map: Record<string, string> = {
                actual: "Historical Actual Traffic",
                predicted: "Future ML Prediction",
                upperBound: "80% Forecast Ceiling",
              };
              return map[val] ?? val;
            }}
          />
          {boundaryDate && (
            <ReferenceLine
              x={boundaryDate}
              stroke="#0F172A"
              strokeDasharray="4 4"
              label={{
                value: "Forecast Start",
                position: "top",
                fill: "#0F172A",
                fontSize: 11,
                fontWeight: 600,
              }}
            />
          )}
          <Area
            type="monotone"
            dataKey="upperBound"
            stroke="none"
            fill="url(#forecastBand)"
            connectNulls={false}
          />
          <Line
            type="monotone"
            dataKey="lowerBound"
            stroke="#C4B5FD"
            strokeWidth={1}
            strokeDasharray="3 3"
            dot={false}
            legendType="none"
          />
          <Line
            type="monotone"
            dataKey="actual"
            stroke="#2563EB"
            strokeWidth={2.5}
            dot={false}
            activeDot={{ r: 5 }}
          />
          <Line
            type="monotone"
            dataKey="predicted"
            stroke="#7C3AED"
            strokeWidth={2.8}
            strokeDasharray="6 4"
            dot={{ r: 3, fill: "#7C3AED", strokeWidth: 1.5, stroke: "#fff" }}
            activeDot={{ r: 6 }}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

/* 7. Feature Importance Bar Chart */
export function FeatureImportanceChart({
  items,
  height = 300,
}: {
  items: FeatureImportanceItem[];
  height?: number;
}) {
  const mounted = useHasMounted();

  if (!mounted) return <ChartSkeleton height={height} />;

  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={items}
          layout="vertical"
          margin={{ top: 6, right: 20, left: 20, bottom: 6 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
          <XAxis
            type="number"
            domain={[0, "auto"]}
            unit="%"
            tick={{ fontSize: 11, fill: "#64748B" }}
            tickLine={false}
            axisLine={{ stroke: "#E2E8F0" }}
          />
          <YAxis
            type="category"
            dataKey="label"
            width={155}
            tick={{ fontSize: 11, fill: "#334155", fontWeight: 500 }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            formatter={(value: number) => [`${value}%`, "Relative Importance"]}
          />
          <Bar dataKey="importance" radius={[0, 6, 6, 0]} maxBarSize={20}>
            {items.map((_, idx) => (
              <Cell
                key={`imp-${idx}`}
                fill={idx < 3 ? "#2563EB" : "#7C3AED"}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
