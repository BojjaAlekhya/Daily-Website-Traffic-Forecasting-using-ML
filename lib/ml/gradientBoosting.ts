import { DecisionTreeRegressor } from "./decisionTree";

function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface GradientBoostingOptions {
  nEstimators?: number;
  learningRate?: number;
  maxDepth?: number;
  minSamplesLeaf?: number;
  subsample?: number;
  seed?: number;
}

/**
 * Pure TypeScript Gradient Boosting Regressor (Friedman's Stochastic GBRT).
 * Sequentially fits shallow regression trees to negative MSE gradients (residuals)
 * over the causal 7-day rolling baseline so predictions adapt cleanly to growth trends.
 */
export class GradientBoostingRegressor {
  private baseDelta = 0;
  private trees: DecisionTreeRegressor[] = [];
  private importances: number[] = [];
  private readonly nEstimators: number;
  private readonly learningRate: number;
  private readonly maxDepth: number;
  private readonly minSamplesLeaf: number;
  private readonly subsample: number;
  private readonly seed: number;

  private static readonly BASELINE_COL = 8; // rolling_avg_7

  constructor(options: GradientBoostingOptions = {}) {
    this.nEstimators = options.nEstimators ?? 55;
    this.learningRate = options.learningRate ?? 0.08;
    this.maxDepth = options.maxDepth ?? 3;
    this.minSamplesLeaf = options.minSamplesLeaf ?? 3;
    this.subsample = options.subsample ?? 0.85;
    this.seed = options.seed ?? 2026;
  }

  fit(X: number[][], y: number[]): void {
    const n = X.length;
    const p = X[0]?.length ?? 0;
    if (n === 0 || p === 0) {
      throw new Error("Cannot fit Gradient Boosting on empty dataset.");
    }

    const rng = createSeededRng(this.seed);
    this.trees = [];
    this.importances = new Array(p).fill(0);

    // Compute causal baseline-differenced target
    const yDelta = y.map(
      (target, idx) => target - X[idx][GradientBoostingRegressor.BASELINE_COL]
    );

    const meanDelta = yDelta.reduce((acc, v) => acc + v, 0) / n;
    this.baseDelta = meanDelta;

    const currentPred = new Array(n).fill(meanDelta);
    const sampleSize = Math.max(10, Math.floor(n * this.subsample));

    for (let m = 0; m < this.nEstimators; m++) {
      // Negative gradient for squared error loss is (yDelta - F_{m-1}(x))
      const residuals = new Array(n);
      for (let i = 0; i < n; i++) {
        residuals[i] = yDelta[i] - currentPred[i];
      }

      // Stochastic subsampling without replacement
      const indices = Array.from({ length: n }, (_, i) => i);
      for (let i = n - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        const tmp = indices[i];
        indices[i] = indices[j];
        indices[j] = tmp;
      }
      const subIndices = indices.slice(0, sampleSize);
      const subX = subIndices.map((idx) => X[idx]);
      const subR = subIndices.map((idx) => residuals[idx]);

      const tree = new DecisionTreeRegressor({
        maxDepth: this.maxDepth,
        minSamplesSplit: 4,
        minSamplesLeaf: this.minSamplesLeaf,
        seed: this.seed + m * 17,
      });

      tree.fit(subX, subR);
      this.trees.push(tree);

      const treeImp = tree.getRawImportances();
      for (let j = 0; j < p; j++) {
        this.importances[j] += treeImp[j];
      }

      // Update additive predictions across all training points
      for (let i = 0; i < n; i++) {
        currentPred[i] += this.learningRate * tree.predictOne(X[i]);
      }
    }
  }

  predictOne(x: number[]): number {
    let delta = this.baseDelta;
    for (let m = 0; m < this.trees.length; m++) {
      delta += this.learningRate * this.trees[m].predictOne(x);
    }
    return x[GradientBoostingRegressor.BASELINE_COL] + delta;
  }

  predict(X: number[][]): number[] {
    return X.map((row) => this.predictOne(row));
  }

  getFeatureImportances(): number[] {
    const total = this.importances.reduce((acc, v) => acc + v, 0);
    if (total <= 1e-12) {
      return this.importances.map(
        () => 100 / Math.max(1, this.importances.length)
      );
    }
    return this.importances.map((v) => (v / total) * 100);
  }
}
