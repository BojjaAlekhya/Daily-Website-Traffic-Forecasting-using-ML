import {
  ActualVsPredictedPoint,
  CompareModelsResponse,
  FeatureImportanceItem,
  ForecastHorizon,
  FuturePredictionPoint,
  ModelBenchmarkItem,
  ModelForecastResult,
  ModelType,
  TrafficDataPoint,
} from "@/types/traffic";
import {
  addDaysIso,
  buildFeatureMatrix,
  buildFeatureVector,
  FEATURE_LABELS,
  FEATURE_NAMES,
  getDayOfWeekName,
} from "./features";
import { GradientBoostingRegressor } from "./gradientBoosting";
import { LinearRegressionModel } from "./linearRegression";
import { computeRegressionMetrics } from "./metrics";
import { RandomForestRegressor } from "./randomForest";

export const MODEL_LABELS: Record<ModelType, string> = {
  linear_regression: "Linear Regression",
  random_forest: "Random Forest Regressor",
  gradient_boosting: "Gradient Boosting Regressor",
};

interface RegressorModel {
  fit(X: number[][], y: number[]): void;
  predict(X: number[][]): number[];
  predictOne(x: number[]): number;
  getFeatureImportances(): number[];
}

function createModelInstance(modelType: ModelType): RegressorModel {
  switch (modelType) {
    case "linear_regression":
      return new LinearRegressionModel(1.2);
    case "random_forest":
      return new RandomForestRegressor({
        nEstimators: 35,
        maxDepth: 7,
        minSamplesLeaf: 2,
      });
    case "gradient_boosting":
      return new GradientBoostingRegressor({
        nEstimators: 55,
        learningRate: 0.08,
        maxDepth: 3,
        minSamplesLeaf: 3,
      });
  }
}

function generatePlainLanguageExplanation(
  modelLabel: string,
  metrics: { mae: number; rmse: number; r2: number; mape: number },
  avgTraffic: number
): string {
  const r2Pct = Math.round(metrics.r2 * 100);
  const accuracyQuality =
    metrics.r2 >= 0.85
      ? "strong predictive accuracy"
      : metrics.r2 >= 0.65
      ? "good predictive accuracy"
      : metrics.r2 >= 0.4
      ? "moderate predictive accuracy"
      : "limited predictive fit (traffic may have irregular spikes)";

  const errorShare =
    avgTraffic > 0 ? ((metrics.mae / avgTraffic) * 100).toFixed(1) : "0";

  return (
    `${modelLabel} demonstrates ${accuracyQuality} on the chronological out-of-sample test period. ` +
    `On average, daily predictions differ from actual visitor counts by about ${Math.round(metrics.mae).toLocaleString()} visitors ` +
    `(roughly ${errorShare}% of average daily traffic, MAPE ${metrics.mape}%). ` +
    `The R² score of ${metrics.r2.toFixed(2)} means the time-based and lag features explain approximately ${Math.max(0, r2Pct)}% of the day-to-day traffic variation. ` +
    `Because RMSE (${Math.round(metrics.rmse).toLocaleString()}) penalizes larger misses more heavily than MAE, a small gap between RMSE and MAE indicates stable predictions without extreme forecast misses.`
  );
}

/**
 * Trains, evaluates chronologically (no data leakage), and autoregressively forecasts
 * website traffic for the specified model and horizon.
 */
export function runForecastPipeline(
  rawSeries: TrafficDataPoint[],
  modelType: ModelType,
  horizon: ForecastHorizon
): ModelForecastResult {
  const startTime = Date.now();

  if (rawSeries.length < 30) {
    throw new Error(
      "At least 30 days of historical data are required to compute lag-14 features and evaluate the model."
    );
  }

  // Ensure strictly chronological ordering
  const sortedSeries = [...rawSeries].sort((a, b) =>
    a.date.localeCompare(b.date)
  );

  // Build supervised feature matrix starting from day index 14 (zero data leakage)
  const { dates, X, y } = buildFeatureMatrix(sortedSeries);
  const totalSamples = X.length;

  // Chronological 80/20 train/test split — never shuffle time series!
  const testCount = Math.max(6, Math.floor(totalSamples * 0.2));
  const trainCount = totalSamples - testCount;

  if (trainCount < 10) {
    throw new Error(
      "Insufficient training samples after chronological split. Provide at least 30 daily records."
    );
  }

  const XTrain = X.slice(0, trainCount);
  const yTrain = y.slice(0, trainCount);
  const XTest = X.slice(trainCount);
  const yTest = y.slice(trainCount);
  const testDates = dates.slice(trainCount);

  // 1. Evaluate model honestly on held-out chronological test window
  const evalModel = createModelInstance(modelType);
  evalModel.fit(XTrain, yTrain);
  const rawTestPreds = evalModel.predict(XTest);
  const testPreds = rawTestPreds.map((v) => Math.max(0, Math.round(v)));

  const metrics = computeRegressionMetrics(yTest, testPreds);
  const testComparison: ActualVsPredictedPoint[] = testDates.map((d, i) => ({
    date: d,
    actual: yTest[i],
    predicted: testPreds[i],
    residual: yTest[i] - testPreds[i],
  }));

  // 2. Refit on 100% of available history before projecting into future dates
  const fullModel = createModelInstance(modelType);
  fullModel.fit(X, y);

  const rawImportances = fullModel.getFeatureImportances();
  const featureImportances: FeatureImportanceItem[] = FEATURE_NAMES.map(
    (name, idx) => ({
      feature: name,
      label: FEATURE_LABELS[name],
      importance: Number((rawImportances[idx] ?? 0).toFixed(1)),
    })
  ).sort((a, b) => b.importance - a.importance);

  // 3. Autoregressive multi-step future forecasting
  const historyBuffer = sortedSeries.map((pt) => pt.visitors);
  const lastDate = sortedSeries[sortedSeries.length - 1].date;
  const baseIndex = sortedSeries.length;

  const futureForecasts: FuturePredictionPoint[] = [];
  for (let step = 1; step <= horizon; step++) {
    const nextDate = addDaysIso(lastDate, step);
    const targetIdx = baseIndex + (step - 1);
    const featVec = buildFeatureVector(historyBuffer, nextDate, targetIdx);
    const rawPred = fullModel.predictOne(featVec);
    const predicted = Math.max(0, Math.round(rawPred));

    // Confidence interval expands slightly with forecast horizon using test RMSE
    const margin = Math.round(metrics.rmse * 1.28 * Math.sqrt(1 + step * 0.035));
    const lowerBound = Math.max(0, predicted - margin);
    const upperBound = predicted + margin;

    futureForecasts.push({
      date: nextDate,
      dayOfWeek: getDayOfWeekName(nextDate),
      predicted,
      lowerBound,
      upperBound,
    });

    // Feed prediction into autoregressive lag buffer for subsequent steps
    historyBuffer.push(predicted);
  }

  const avgTraffic =
    sortedSeries.reduce((acc, pt) => acc + pt.visitors, 0) /
    sortedSeries.length;

  const durationMs = Math.max(1, Date.now() - startTime);

  return {
    model: modelType,
    modelLabel: MODEL_LABELS[modelType],
    horizon,
    trainedAt: new Date().toISOString(),
    trainCount,
    testCount,
    splitDate: testDates[0],
    metrics,
    testComparison,
    futureForecasts,
    featureImportances,
    explanation: generatePlainLanguageExplanation(
      MODEL_LABELS[modelType],
      metrics,
      avgTraffic
    ),
    trainingDurationMs: durationMs,
  };
}

/**
 * Benchmarks all three ML algorithms on the exact same chronological split
 * and identifies the highest-performing model (lowest RMSE / highest R2).
 */
export function compareAllModels(
  rawSeries: TrafficDataPoint[]
): CompareModelsResponse {
  const models: ModelType[] = [
    "linear_regression",
    "random_forest",
    "gradient_boosting",
  ];

  const results = models.map((m) => runForecastPipeline(rawSeries, m, 7));

  const benchmarks: ModelBenchmarkItem[] = results.map((res) => ({
    model: res.model,
    modelLabel: res.modelLabel,
    metrics: res.metrics,
    trainingDurationMs: res.trainingDurationMs,
    tomorrowPrediction: res.futureForecasts[0]?.predicted ?? 0,
  }));

  // Pick lowest RMSE as best model
  const sortedByRmse = [...benchmarks].sort(
    (a, b) => a.metrics.rmse - b.metrics.rmse
  );

  return {
    bestModel: sortedByRmse[0].model,
    benchmarks,
    trainCount: results[0].trainCount,
    testCount: results[0].testCount,
    splitDate: results[0].splitDate,
  };
}
