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

export interface RandomForestOptions {
  nEstimators?: number;
  maxDepth?: number;
  minSamplesLeaf?: number;
  maxFeatures?: number;
  seed?: number;
}

/**
 * Pure TypeScript Random Forest Regressor.
 * Uses bootstrap aggregating (bagging) and random feature subsampling across CART trees.
 * Models residuals relative to the causal 7-day rolling mean (feature index 8) so trees
 * generalize smoothly across upward/downward traffic trends without ceiling saturation.
 */
export class RandomForestRegressor {
  private trees: DecisionTreeRegressor[] = [];
  private importances: number[] = [];
  private readonly nEstimators: number;
  private readonly maxDepth: number;
  private readonly minSamplesLeaf: number;
  private readonly maxFeatures?: number;
  private readonly seed: number;

  // Feature index 8 corresponds to rolling_avg_7 (strictly causal t-7..t-1 average)
  private static readonly BASELINE_COL = 8;

  constructor(options: RandomForestOptions = {}) {
    this.nEstimators = options.nEstimators ?? 35;
    this.maxDepth = options.maxDepth ?? 7;
    this.minSamplesLeaf = options.minSamplesLeaf ?? 2;
    this.maxFeatures = options.maxFeatures;
    this.seed = options.seed ?? 1337;
  }

  fit(X: number[][], y: number[]): void {
    const n = X.length;
    const p = X[0]?.length ?? 0;
    if (n === 0 || p === 0) {
      throw new Error("Cannot fit Random Forest on empty dataset.");
    }

    const rng = createSeededRng(this.seed);
    const maxFeat = this.maxFeatures ?? Math.max(3, Math.ceil(p * 0.6));
    this.trees = [];
    this.importances = new Array(p).fill(0);

    // Target transformation: y - rolling_avg_7 (causal baseline differencing)
    const yDelta = y.map(
      (target, idx) => target - X[idx][RandomForestRegressor.BASELINE_COL]
    );

    for (let t = 0; t < this.nEstimators; t++) {
      const bootX: number[][] = new Array(n);
      const bootY: number[] = new Array(n);
      for (let i = 0; i < n; i++) {
        const sampleIdx = Math.floor(rng() * n);
        bootX[i] = X[sampleIdx];
        bootY[i] = yDelta[sampleIdx];
      }

      const tree = new DecisionTreeRegressor({
        maxDepth: this.maxDepth,
        minSamplesSplit: 4,
        minSamplesLeaf: this.minSamplesLeaf,
        maxFeatures: maxFeat,
        seed: this.seed + t * 31 + 7,
      });

      tree.fit(bootX, bootY);
      this.trees.push(tree);

      const treeImp = tree.getRawImportances();
      for (let j = 0; j < p; j++) {
        this.importances[j] += treeImp[j];
      }
    }
  }

  predictOne(x: number[]): number {
    if (this.trees.length === 0) return 0;
    let deltaSum = 0;
    for (let t = 0; t < this.trees.length; t++) {
      deltaSum += this.trees[t].predictOne(x);
    }
    const avgDelta = deltaSum / this.trees.length;
    return x[RandomForestRegressor.BASELINE_COL] + avgDelta;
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
