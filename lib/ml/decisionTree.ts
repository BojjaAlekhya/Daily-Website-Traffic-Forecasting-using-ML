export interface TreeNode {
  isLeaf: boolean;
  value: number;
  featureIndex?: number;
  threshold?: number;
  left?: TreeNode;
  right?: TreeNode;
}

export interface DecisionTreeOptions {
  maxDepth?: number;
  minSamplesSplit?: number;
  minSamplesLeaf?: number;
  maxFeatures?: number;
  seed?: number;
}

function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Pure TypeScript CART Decision Tree Regressor using variance (MSE) reduction.
 */
export class DecisionTreeRegressor {
  private root: TreeNode | null = null;
  private importances: number[] = [];
  private readonly maxDepth: number;
  private readonly minSamplesSplit: number;
  private readonly minSamplesLeaf: number;
  private readonly maxFeatures?: number;
  private readonly rng: () => number;

  constructor(options: DecisionTreeOptions = {}) {
    this.maxDepth = options.maxDepth ?? 6;
    this.minSamplesSplit = options.minSamplesSplit ?? 4;
    this.minSamplesLeaf = options.minSamplesLeaf ?? 2;
    this.maxFeatures = options.maxFeatures;
    this.rng = createRng(options.seed ?? 42);
  }

  fit(X: number[][], y: number[]): void {
    const numFeatures = X[0]?.length ?? 0;
    this.importances = new Array(numFeatures).fill(0);
    const indices = Array.from({ length: X.length }, (_, i) => i);
    this.root = this.buildNode(X, y, indices, 0, numFeatures);
  }

  private buildNode(
    X: number[][],
    y: number[],
    indices: number[],
    depth: number,
    numFeatures: number
  ): TreeNode {
    const n = indices.length;
    let sum = 0;
    for (let i = 0; i < n; i++) sum += y[indices[i]];
    const mean = sum / n;

    if (
      depth >= this.maxDepth ||
      n < this.minSamplesSplit ||
      n < this.minSamplesLeaf * 2
    ) {
      return { isLeaf: true, value: mean };
    }

    // Compute parent variance * n (SSE)
    let parentSse = 0;
    for (let i = 0; i < n; i++) {
      const diff = y[indices[i]] - mean;
      parentSse += diff * diff;
    }

    if (parentSse <= 1e-9) {
      return { isLeaf: true, value: mean };
    }

    // Select candidate features (all or random subset without replacement)
    let featureCandidates = Array.from({ length: numFeatures }, (_, f) => f);
    if (this.maxFeatures && this.maxFeatures < numFeatures) {
      for (let i = featureCandidates.length - 1; i > 0; i--) {
        const j = Math.floor(this.rng() * (i + 1));
        const tmp = featureCandidates[i];
        featureCandidates[i] = featureCandidates[j];
        featureCandidates[j] = tmp;
      }
      featureCandidates = featureCandidates.slice(0, this.maxFeatures);
    }

    let bestGain = 0;
    let bestFeature = -1;
    let bestThreshold = 0;
    let bestLeft: number[] = [];
    let bestRight: number[] = [];

    for (const f of featureCandidates) {
      // Sort indices by feature f value for O(n log n) split scan
      const sorted = [...indices].sort((a, b) => X[a][f] - X[b][f]);

      let leftSum = 0;
      let leftSqSum = 0;
      let rightSum = sum;
      let rightSqSum = 0;
      for (let i = 0; i < n; i++) {
        const val = y[sorted[i]];
        rightSqSum += val * val;
      }

      for (let i = 0; i < n - 1; i++) {
        const idx = sorted[i];
        const nextIdx = sorted[i + 1];
        const yi = y[idx];

        leftSum += yi;
        leftSqSum += yi * yi;
        rightSum -= yi;
        rightSqSum -= yi * yi;

        const leftCount = i + 1;
        const rightCount = n - leftCount;

        if (
          leftCount < this.minSamplesLeaf ||
          rightCount < this.minSamplesLeaf
        ) {
          continue;
        }

        const v1 = X[idx][f];
        const v2 = X[nextIdx][f];
        if (Math.abs(v2 - v1) <= 1e-12) continue;

        const leftSse = leftSqSum - (leftSum * leftSum) / leftCount;
        const rightSse = rightSqSum - (rightSum * rightSum) / rightCount;
        const gain = parentSse - (leftSse + rightSse);

        if (gain > bestGain) {
          bestGain = gain;
          bestFeature = f;
          bestThreshold = (v1 + v2) / 2;
          bestLeft = sorted.slice(0, leftCount);
          bestRight = sorted.slice(leftCount);
        }
      }
    }

    if (bestFeature === -1 || bestGain <= 1e-9) {
      return { isLeaf: true, value: mean };
    }

    this.importances[bestFeature] += bestGain;

    return {
      isLeaf: false,
      value: mean,
      featureIndex: bestFeature,
      threshold: bestThreshold,
      left: this.buildNode(X, y, bestLeft, depth + 1, numFeatures),
      right: this.buildNode(X, y, bestRight, depth + 1, numFeatures),
    };
  }

  predictOne(x: number[]): number {
    let node = this.root;
    while (node && !node.isLeaf) {
      if (x[node.featureIndex!] <= node.threshold!) {
        node = node.left!;
      } else {
        node = node.right!;
      }
    }
    return node ? node.value : 0;
  }

  predict(X: number[][]): number[] {
    return X.map((row) => this.predictOne(row));
  }

  getRawImportances(): number[] {
    return this.importances;
  }
}
