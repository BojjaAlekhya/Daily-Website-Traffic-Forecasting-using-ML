import { ModelMetrics } from "@/types/traffic";

/**
 * Calculates standard regression evaluation metrics on chronological test predictions.
 */
export function computeRegressionMetrics(
  actual: number[],
  predicted: number[]
): ModelMetrics {
  const n = actual.length;
  if (n === 0 || actual.length !== predicted.length) {
    return { mae: 0, rmse: 0, r2: 0, mape: 0 };
  }

  let absErrorSum = 0;
  let sqErrorSum = 0;
  let apeSum = 0;
  let validMapeCount = 0;
  let actualSum = 0;

  for (let i = 0; i < n; i++) {
    const y = actual[i];
    const yHat = predicted[i];
    const err = y - yHat;
    absErrorSum += Math.abs(err);
    sqErrorSum += err * err;
    actualSum += y;
    if (y > 0) {
      apeSum += Math.abs(err) / y;
      validMapeCount++;
    }
  }

  const meanActual = actualSum / n;
  let totalSumSquares = 0;
  for (let i = 0; i < n; i++) {
    const diff = actual[i] - meanActual;
    totalSumSquares += diff * diff;
  }

  const mae = absErrorSum / n;
  const rmse = Math.sqrt(sqErrorSum / n);
  const r2 =
    totalSumSquares > 1e-9 ? 1 - sqErrorSum / totalSumSquares : 0;
  const mape = validMapeCount > 0 ? (apeSum / validMapeCount) * 100 : 0;

  return {
    mae: Number(mae.toFixed(2)),
    rmse: Number(rmse.toFixed(2)),
    r2: Number(Math.max(-1, Math.min(1, r2)).toFixed(4)),
    mape: Number(mape.toFixed(2)),
  };
}
