/**
 * Pure TypeScript Ridge-Regularized Multiple Linear Regression.
 * Fits y = b0 + sum(w_j * z_j) where z_j are z-score standardized features,
 * solved directly via Gauss-Jordan elimination on the normal equations.
 */
export class LinearRegressionModel {
  private means: number[] = [];
  private stds: number[] = [];
  private weights: number[] = [];
  private intercept = 0;
  private readonly l2Lambda: number;

  constructor(l2Lambda = 1.0) {
    this.l2Lambda = l2Lambda;
  }

  fit(X: number[][], y: number[]): void {
    const n = X.length;
    const p = X[0]?.length ?? 0;
    if (n === 0 || p === 0) {
      throw new Error("Cannot fit Linear Regression on empty dataset.");
    }

    // 1. Compute feature means & standard deviations for numerical stability
    this.means = new Array(p).fill(0);
    this.stds = new Array(p).fill(0);

    for (let i = 0; i < n; i++) {
      for (let j = 0; j < p; j++) {
        this.means[j] += X[i][j];
      }
    }
    for (let j = 0; j < p; j++) {
      this.means[j] /= n;
    }

    for (let i = 0; i < n; i++) {
      for (let j = 0; j < p; j++) {
        const diff = X[i][j] - this.means[j];
        this.stds[j] += diff * diff;
      }
    }
    for (let j = 0; j < p; j++) {
      const variance = this.stds[j] / Math.max(1, n);
      const sd = Math.sqrt(Math.max(0, variance));
      this.stds[j] = sd > 1e-8 ? sd : 1;
    }

    // 2. Build standardized design matrix with bias column [1, z_1, ..., z_p]
    const cols = p + 1;
    const A: number[][] = Array.from({ length: cols }, () =>
      new Array(cols).fill(0)
    );
    const b: number[] = new Array(cols).fill(0);

    for (let i = 0; i < n; i++) {
      const row = new Array(cols);
      row[0] = 1;
      for (let j = 0; j < p; j++) {
        row[j + 1] = (X[i][j] - this.means[j]) / this.stds[j];
      }

      const target = y[i];
      for (let r = 0; r < cols; r++) {
        b[r] += row[r] * target;
        for (let c = r; c < cols; c++) {
          A[r][c] += row[r] * row[c];
        }
      }
    }

    // Mirror symmetric upper triangle and add Ridge penalty to non-intercept weights
    for (let r = 0; r < cols; r++) {
      for (let c = 0; c < r; c++) {
        A[r][c] = A[c][r];
      }
      if (r > 0) {
        A[r][r] += this.l2Lambda;
      }
    }

    // 3. Solve A * theta = b via Gauss-Jordan elimination with partial pivoting
    const aug = A.map((row, r) => [...row, b[r]]);

    for (let col = 0; col < cols; col++) {
      let pivotRow = col;
      let maxVal = Math.abs(aug[col][col]);
      for (let r = col + 1; r < cols; r++) {
        const val = Math.abs(aug[r][col]);
        if (val > maxVal) {
          maxVal = val;
          pivotRow = r;
        }
      }

      if (pivotRow !== col) {
        const tmp = aug[col];
        aug[col] = aug[pivotRow];
        aug[pivotRow] = tmp;
      }

      const pivot = Math.abs(aug[col][col]) < 1e-10 ? 1e-10 : aug[col][col];
      for (let c = col; c <= cols; c++) {
        aug[col][c] /= pivot;
      }

      for (let r = 0; r < cols; r++) {
        if (r === col) continue;
        const factor = aug[r][col];
        if (factor === 0) continue;
        for (let c = col; c <= cols; c++) {
          aug[r][c] -= factor * aug[col][c];
        }
      }
    }

    this.intercept = aug[0][cols];
    this.weights = [];
    for (let j = 0; j < p; j++) {
      this.weights.push(aug[j + 1][cols]);
    }
  }

  predictOne(x: number[]): number {
    let pred = this.intercept;
    for (let j = 0; j < this.weights.length; j++) {
      const z = (x[j] - this.means[j]) / this.stds[j];
      pred += this.weights[j] * z;
    }
    return pred;
  }

  predict(X: number[][]): number[] {
    return X.map((row) => this.predictOne(row));
  }

  /**
   * Returns normalized feature importances based on absolute standardized weights.
   */
  getFeatureImportances(): number[] {
    const absWeights = this.weights.map((w) => Math.abs(w));
    const total = absWeights.reduce((acc, v) => acc + v, 0);
    if (total <= 1e-12) {
      return absWeights.map(() => 100 / Math.max(1, absWeights.length));
    }
    return absWeights.map((w) => (w / total) * 100);
  }
}
