import { DatasetCleaningReport, TrafficDataPoint } from "@/types/traffic";

export interface CsvParseResult {
  ok: true;
  data: TrafficDataPoint[];
  cleaningReport: DatasetCleaningReport;
}

export interface CsvParseError {
  ok: false;
  error: string;
  details?: string;
}

const DATE_ALIASES = new Set(["date", "day", "ds", "timestamp", "datetime"]);
const VISITOR_ALIASES = new Set([
  "visitors",
  "visitor",
  "visits",
  "visit",
  "traffic",
  "users",
  "sessions",
  "pageviews",
  "count",
  "y",
]);

const MISSING_TOKENS = new Set(["", "na", "n/a", "null", "nan", "none", "-"]);

function parseCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      cells.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

/**
 * Parses common date formats into canonical YYYY-MM-DD (UTC).
 */
export function normalizeDateString(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Match YYYY-MM-DD or YYYY/MM/DD (optionally with trailing time)
  const isoMatch = trimmed.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:[T\s].*)?$/);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]);
    const day = Number(isoMatch[3]);
    const dt = new Date(Date.UTC(year, month - 1, day));
    if (
      dt.getUTCFullYear() === year &&
      dt.getUTCMonth() === month - 1 &&
      dt.getUTCDate() === day
    ) {
      return dt.toISOString().slice(0, 10);
    }
    return null;
  }

  // Match MM/DD/YYYY or MM-DD-YYYY
  const usMatch = trimmed.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (usMatch) {
    const month = Number(usMatch[1]);
    const day = Number(usMatch[2]);
    const year = Number(usMatch[3]);
    const dt = new Date(Date.UTC(year, month - 1, day));
    if (
      dt.getUTCFullYear() === year &&
      dt.getUTCMonth() === month - 1 &&
      dt.getUTCDate() === day
    ) {
      return dt.toISOString().slice(0, 10);
    }
    return null;
  }

  // Fallback Date.parse for textual dates like "Jan 15, 2026"
  const parsed = Date.parse(trimmed);
  if (!Number.isNaN(parsed)) {
    const dt = new Date(parsed);
    const utc = new Date(
      Date.UTC(dt.getFullYear(), dt.getMonth(), dt.getDate())
    );
    return utc.toISOString().slice(0, 10);
  }

  return null;
}

/**
 * Validates, cleans, deduplicates, gap-fills, and chronologically sorts CSV traffic data.
 */
export function parseAndCleanTrafficCsv(
  csvContent: string
): CsvParseResult | CsvParseError {
  const cleanedText = csvContent.replace(/^\uFEFF/, "").trim();
  if (!cleanedText) {
    return {
      ok: false,
      error: "The uploaded CSV file is empty.",
      details: "Please upload a CSV file containing 'date' and 'visitors' columns.",
    };
  }

  const lines = cleanedText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length < 2) {
    return {
      ok: false,
      error: "CSV file must contain a header row and at least one data row.",
    };
  }

  const headers = parseCsvLine(lines[0]).map((h) =>
    h.toLowerCase().replace(/[^a-z0-9_]/g, "")
  );

  const dateColIdx = headers.findIndex((h) => DATE_ALIASES.has(h));
  const visitorColIdx = headers.findIndex((h) => VISITOR_ALIASES.has(h));

  if (dateColIdx === -1 || visitorColIdx === -1) {
    return {
      ok: false,
      error: "Missing required columns in CSV header.",
      details: `Expected columns like 'date' and 'visitors'. Found headers: [${headers.join(", ") || "none"}].`,
    };
  }

  const warnings: string[] = [];
  const originalRows = lines.length - 1;
  let droppedRows = 0;
  let missingValuesInInput = 0;
  let negativeOrInvalidValues = 0;

  // Map date -> array of valid visitor numbers (or null if missing)
  const grouped = new Map<string, (number | null)[]>();

  for (let i = 1; i < lines.length; i++) {
    const cells = parseCsvLine(lines[i]);
    const rawDate = cells[dateColIdx] ?? "";
    const rawVisitors = cells[visitorColIdx] ?? "";

    const isoDate = normalizeDateString(rawDate);
    if (!isoDate) {
      droppedRows++;
      continue;
    }

    const token = rawVisitors.toLowerCase().replace(/,/g, "").trim();
    if (MISSING_TOKENS.has(token)) {
      missingValuesInInput++;
      const list = grouped.get(isoDate) ?? [];
      list.push(null);
      grouped.set(isoDate, list);
      continue;
    }

    const num = Number(token);
    if (!Number.isFinite(num) || num < 0) {
      negativeOrInvalidValues++;
      const list = grouped.get(isoDate) ?? [];
      list.push(null);
      grouped.set(isoDate, list);
      continue;
    }

    const list = grouped.get(isoDate) ?? [];
    list.push(Math.round(num));
    grouped.set(isoDate, list);
  }

  if (grouped.size === 0) {
    return {
      ok: false,
      error: "No valid dates could be parsed from the CSV file.",
      details: "Ensure dates use YYYY-MM-DD or MM/DD/YYYY format.",
    };
  }

  // Merge duplicate dates by averaging valid numeric readings on the same date
  let duplicateDatesMerged = 0;
  const sortedDates = Array.from(grouped.keys()).sort();

  const dailyMap = new Map<string, number | null>();
  for (const date of sortedDates) {
    const values = grouped.get(date)!;
    if (values.length > 1) {
      duplicateDatesMerged += values.length - 1;
    }
    const validNums = values.filter((v): v is number => v !== null);
    if (validNums.length > 0) {
      const avg = validNums.reduce((acc, v) => acc + v, 0) / validNums.length;
      dailyMap.set(date, Math.round(avg));
    } else {
      dailyMap.set(date, null);
    }
  }

  // Check if enough valid non-null points exist
  const validNonNullCount = Array.from(dailyMap.values()).filter(
    (v) => v !== null
  ).length;
  if (validNonNullCount < 30) {
    return {
      ok: false,
      error: `Insufficient valid data rows (${validNonNullCount} valid days found).`,
      details:
        "Time-series forecasting with 14-day lag features requires at least 30 valid daily traffic records.",
    };
  }

  // Fill calendar gaps between start and end date so lag_1, lag_7, lag_14 stay exact
  const startMs = Date.parse(`${sortedDates[0]}T00:00:00Z`);
  const endMs = Date.parse(`${sortedDates[sortedDates.length - 1]}T00:00:00Z`);
  const totalSpanDays = Math.round((endMs - startMs) / 86400000) + 1;

  if (totalSpanDays > 3650) {
    return {
      ok: false,
      error: "Date span exceeds maximum supported range (10 years / 3,650 days).",
      details: `Detected range from ${sortedDates[0]} to ${sortedDates[sortedDates.length - 1]}.`,
    };
  }

  const continuousSeries: { date: string; visitors: number | null; imputed: boolean }[] = [];
  let gapsFilled = 0;

  for (let i = 0; i < totalSpanDays; i++) {
    const iso = new Date(startMs + i * 86400000).toISOString().slice(0, 10);
    if (dailyMap.has(iso)) {
      const val = dailyMap.get(iso)!;
      continuousSeries.push({ date: iso, visitors: val, imputed: val === null });
    } else {
      gapsFilled++;
      continuousSeries.push({ date: iso, visitors: null, imputed: true });
    }
  }

  // Linearly interpolate missing values and calendar gaps
  const missingValuesHandled = missingValuesInInput + negativeOrInvalidValues;
  for (let i = 0; i < continuousSeries.length; i++) {
    if (continuousSeries[i].visitors !== null) continue;

    let prevIdx = i - 1;
    while (prevIdx >= 0 && continuousSeries[prevIdx].visitors === null) {
      prevIdx--;
    }

    let nextIdx = i + 1;
    while (
      nextIdx < continuousSeries.length &&
      continuousSeries[nextIdx].visitors === null
    ) {
      nextIdx++;
    }

    let imputedValue = 0;
    if (prevIdx >= 0 && nextIdx < continuousSeries.length) {
      const prevVal = continuousSeries[prevIdx].visitors!;
      const nextVal = continuousSeries[nextIdx].visitors!;
      const ratio = (i - prevIdx) / (nextIdx - prevIdx);
      imputedValue = Math.round(prevVal + ratio * (nextVal - prevVal));
    } else if (prevIdx >= 0) {
      imputedValue = continuousSeries[prevIdx].visitors!;
    } else if (nextIdx < continuousSeries.length) {
      imputedValue = continuousSeries[nextIdx].visitors!;
    }

    continuousSeries[i].visitors = imputedValue;
    continuousSeries[i].imputed = true;
  }

  const finalData: TrafficDataPoint[] = continuousSeries.map((pt) => ({
    date: pt.date,
    visitors: pt.visitors ?? 0,
    ...(pt.imputed ? { imputed: true } : {}),
  }));

  if (droppedRows > 0) {
    warnings.push(`${droppedRows} row(s) with invalid dates were skipped.`);
  }
  if (duplicateDatesMerged > 0) {
    warnings.push(
      `${duplicateDatesMerged} duplicate date entry/entries were merged by averaging.`
    );
  }
  if (missingValuesHandled > 0) {
    warnings.push(
      `${missingValuesHandled} missing or invalid visitor value(s) were imputed via linear interpolation.`
    );
  }
  if (gapsFilled > 0) {
    warnings.push(
      `${gapsFilled} missing calendar day(s) were interpolated to preserve continuous daily lag alignment.`
    );
  }

  return {
    ok: true,
    data: finalData,
    cleaningReport: {
      originalRows,
      validRows: finalData.length,
      missingValuesHandled,
      duplicateDatesMerged,
      gapsFilled,
      droppedRows,
      startDate: finalData[0].date,
      endDate: finalData[finalData.length - 1].date,
      warnings,
    },
  };
}
