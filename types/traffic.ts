export type ModelType =
  | "linear_regression"
  | "random_forest"
  | "gradient_boosting";

export type ForecastHorizon = 7 | 30;

export interface TrafficDataPoint {
  date: string; // YYYY-MM-DD
  visitors: number;
  imputed?: boolean;
}

export interface DatasetCleaningReport {
  originalRows: number;
  validRows: number;
  missingValuesHandled: number;
  duplicateDatesMerged: number;
  gapsFilled: number;
  droppedRows: number;
  startDate: string;
  endDate: string;
  warnings: string[];
}

export interface DatasetState {
  id: string;
  name: string;
  isDemo: boolean;
  data: TrafficDataPoint[];
  cleaningReport: DatasetCleaningReport;
  loadedAt: string;
}

export interface ModelMetrics {
  mae: number;
  rmse: number;
  r2: number;
  mape: number;
}

export interface ActualVsPredictedPoint {
  date: string;
  actual: number;
  predicted: number;
  residual: number;
}

export interface FuturePredictionPoint {
  date: string;
  dayOfWeek: string;
  predicted: number;
  lowerBound: number;
  upperBound: number;
}

export interface FeatureImportanceItem {
  feature: string;
  label: string;
  importance: number; // normalized 0..100
}

export interface ModelForecastResult {
  model: ModelType;
  modelLabel: string;
  horizon: ForecastHorizon;
  trainedAt: string;
  trainCount: number;
  testCount: number;
  splitDate: string;
  metrics: ModelMetrics;
  testComparison: ActualVsPredictedPoint[];
  futureForecasts: FuturePredictionPoint[];
  featureImportances: FeatureImportanceItem[];
  explanation: string;
  trainingDurationMs: number;
}

export interface ModelBenchmarkItem {
  model: ModelType;
  modelLabel: string;
  metrics: ModelMetrics;
  trainingDurationMs: number;
  tomorrowPrediction: number;
}

export interface CompareModelsResponse {
  bestModel: ModelType;
  benchmarks: ModelBenchmarkItem[];
  trainCount: number;
  testCount: number;
  splitDate: string;
}

export interface ToastMessage {
  id: string;
  type: "success" | "error" | "info" | "warning";
  title: string;
  description?: string;
}
