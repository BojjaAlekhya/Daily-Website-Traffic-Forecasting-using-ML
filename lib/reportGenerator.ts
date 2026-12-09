import {
  DatasetState,
  ModelForecastResult,
  TrafficDataPoint,
} from "@/types/traffic";

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildForecastCsvReport(
  forecast: ModelForecastResult,
  dataset: DatasetState
): string {
  const lines: string[] = [
    `# Daily Website Traffic Forecast Report`,
    `# Dataset,${escapeCsvCell(dataset.name)} (${dataset.isDemo ? "Synthetic Demo Data" : "Uploaded CSV"})`,
    `# Date Range,${dataset.cleaningReport.startDate} to ${dataset.cleaningReport.endDate}`,
    `# Model,${escapeCsvCell(forecast.modelLabel)}`,
    `# Horizon,${forecast.horizon} days`,
    `# Test MAE,${forecast.metrics.mae}`,
    `# Test RMSE,${forecast.metrics.rmse}`,
    `# Test R2,${forecast.metrics.r2}`,
    `# Generated At,${forecast.trainedAt}`,
    "",
    "date,day_of_week,predicted_visitors,lower_bound_80pct,upper_bound_80pct,model",
  ];

  for (const row of forecast.futureForecasts) {
    lines.push(
      [
        row.date,
        row.dayOfWeek,
        row.predicted,
        row.lowerBound,
        row.upperBound,
        escapeCsvCell(forecast.modelLabel),
      ].join(",")
    );
  }

  return lines.join("\n");
}

export function buildFullSummaryCsvReport(
  dataset: DatasetState,
  forecast: ModelForecastResult | null
): string {
  const data: TrafficDataPoint[] = dataset.data;
  const totalVisitors = data.reduce((acc, pt) => acc + pt.visitors, 0);
  const avgVisitors = data.length > 0 ? Math.round(totalVisitors / data.length) : 0;
  const peak = data.reduce(
    (best, pt) => (pt.visitors > best.visitors ? pt : best),
    data[0] ?? { date: "-", visitors: 0 }
  );

  const lines: string[] = [
    "section,metric_or_date,value,notes",
    `Summary,Dataset Name,${escapeCsvCell(dataset.name)},${dataset.isDemo ? "Synthetic Demo Data" : "User Uploaded CSV"}`,
    `Summary,Total Days,${data.length},${dataset.cleaningReport.startDate} to ${dataset.cleaningReport.endDate}`,
    `Summary,Total Visitors,${totalVisitors},Cumulative historical visitors`,
    `Summary,Average Daily Visitors,${avgVisitors},Mean daily visitors`,
    `Summary,Highest Traffic Day,${peak.visitors},Occurred on ${peak.date}`,
  ];

  if (forecast) {
    lines.push(
      `Model Performance,Selected Model,${escapeCsvCell(forecast.modelLabel)},Chronological 80/20 split (split ${forecast.splitDate})`,
      `Model Performance,MAE,${forecast.metrics.mae},Mean Absolute Error (visitors)`,
      `Model Performance,RMSE,${forecast.metrics.rmse},Root Mean Squared Error (visitors)`,
      `Model Performance,R2 Score,${forecast.metrics.r2},Coefficient of Determination`,
      `Model Performance,MAPE (%),${forecast.metrics.mape},Mean Absolute Percentage Error`
    );

    for (const pt of forecast.testComparison) {
      lines.push(
        `Test Actual vs Predicted,${pt.date},${pt.predicted},Actual: ${pt.actual} | Residual: ${pt.residual}`
      );
    }

    for (const pt of forecast.futureForecasts) {
      lines.push(
        `Future Forecast,${pt.date} (${pt.dayOfWeek}),${pt.predicted},Range: ${pt.lowerBound} - ${pt.upperBound}`
      );
    }
  }

  for (const pt of data) {
    lines.push(
      `Historical Data,${pt.date},${pt.visitors},${pt.imputed ? "Imputed/Interpolated" : "Observed"}`
    );
  }

  return lines.join("\n");
}

export function triggerCsvDownload(filename: string, csvContent: string): void {
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
