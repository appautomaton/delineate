/**
 * Variation model: a faithful port of fontTools.varLib.models (the non-extrapolating path).
 *
 * API: normalizeValue(v, [min, default, max]); normalizeLocation(location, axes);
 * supportScalar(location, support) with OpenType semantics; new VariationModel(locations, axisOrder)
 * with sorted `locations`, `mapping` (input index → model index), `reverseMapping`, `supports`,
 * `deltaWeights` and getDeltas(masterVectors, round).
 * Contract: same master sort key, region splitting, delta weights and sequential rounding as
 * fontTools, with the same floating-point operation order, so results match it exactly.
 */

import type { Axis } from '../sfnt/types.ts';

export type Location = Record<string, number>;
export type Triple = [lower: number, peak: number, upper: number];
export type Support = Record<string, Triple>;

/** Maps a user value to −1..1 against [min, default, max], clamping to the axis range. */
export function normalizeValue(value: number, [lower, dflt, upper]: readonly [number, number, number]): number {
  if (!(lower <= dflt && dflt <= upper)) {
    throw new Error(`Invalid axis values, must be minimum, default, maximum: ${lower}, ${dflt}, ${upper}`);
  }
  const v = Math.max(Math.min(value, upper), lower);
  if (v === dflt || lower === upper) return 0;
  return v < dflt ? (v - dflt) / (dflt - lower) : (v - dflt) / (upper - dflt);
}

/** Normalizes a user-space location; every axis appears in the result, absent ones at 0. */
export function normalizeLocation(location: Location, axes: readonly Axis[]): Location {
  const out: Location = {};
  for (const axis of axes) {
    out[axis.tag] = normalizeValue(location[axis.tag] ?? axis.default, [axis.min, axis.default, axis.max]);
  }
  return out;
}

/** Scalar of a region at a location; a peak of 0 means the axis does not participate. */
export function supportScalar(location: Location, support: Support): number {
  let scalar = 1;
  for (const axis of Object.keys(support)) {
    const [lower, peak, upper] = support[axis];
    if (peak === 0) continue;
    if (lower > peak || peak > upper) continue;
    if (lower < 0 && upper > 0) continue;
    const v = location[axis] ?? 0;
    if (v === peak) continue;
    if (v <= lower || upper <= v) return 0;
    scalar *= v < peak ? (v - lower) / (peak - lower) : (v - upper) / (peak - upper);
  }
  return scalar;
}

export const noRound = (value: number): number => value;

type SortKey = [rank: number, onPoint: number, known: number[], axes: string[], signs: number[], magnitudes: number[]];

function compareSequences<T extends number | string>(a: readonly T[], b: readonly T[]): number {
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i++) if (a[i] !== b[i]) return a[i] < b[i] ? -1 : 1;
  return a.length - b.length;
}

function compareKeys(a: SortKey, b: SortKey): number {
  return (
    a[0] - b[0] ||
    a[1] - b[1] ||
    compareSequences(a[2], b[2]) ||
    compareSequences(a[3], b[3]) ||
    compareSequences(a[4], b[4]) ||
    compareSequences(a[5], b[5])
  );
}

/** VariationModel.getMasterLocationsSortKeyFunc. */
function masterSortKey(locations: readonly Location[], axisOrder: readonly string[]): (loc: Location) => SortKey {
  if (!locations.some((loc) => Object.keys(loc).length === 0)) throw new Error('Base master not found.');
  const axisPoints = new Map<string, Set<number>>();
  const orderIndex = new Map<string, number>();
  for (let i = 0; i < axisOrder.length; i++) orderIndex.set(axisOrder[i], i);
  for (const loc of locations) {
    const axes = Object.keys(loc);
    if (axes.length !== 1) continue;
    let points = axisPoints.get(axes[0]);
    if (!points) axisPoints.set(axes[0], (points = new Set([0])));
    points.add(loc[axes[0]]);
  }
  return (loc) => {
    const axes = Object.keys(loc);
    let onPoint = 0;
    for (let i = 0; i < axes.length; i++) {
      if (axisPoints.get(axes[i])?.has(loc[axes[i]])) onPoint++;
    }
    const ordered: string[] = [];
    for (let i = 0; i < axisOrder.length; i++) {
      if (Object.hasOwn(loc, axisOrder[i])) ordered.push(axisOrder[i]);
    }
    const extra: string[] = [];
    for (let i = 0; i < axes.length; i++) {
      if (!orderIndex.has(axes[i])) extra.push(axes[i]);
    }
    if (extra.length > 1) extra.sort();
    for (let i = 0; i < extra.length; i++) ordered.push(extra[i]);
    return [
      axes.length,
      -onPoint,
      ordered.map((axis) => orderIndex.get(axis) ?? 0x10000),
      ordered,
      ordered.map((axis) => Math.sign(loc[axis])),
      ordered.map((axis) => Math.abs(loc[axis])),
    ];
  };
}

export class VariationModel {
  readonly locations: Location[];
  readonly mapping: number[];
  readonly reverseMapping: number[];
  readonly supports: Support[];
  readonly deltaWeights: Map<number, number>[];
  readonly #weightIndices: Int32Array[];
  readonly #weightValues: Float64Array[];

  constructor(locations: readonly Location[], axisOrder: readonly string[] = []) {
    const locs = locations.map((loc) => Object.fromEntries(Object.entries(loc).filter(([, v]) => v !== 0)));
    const identities = locs.map((loc) =>
      [...Object.keys(loc)].sort().map((axis) => `${axis}=${loc[axis]}`).join(','),
    );
    if (new Set(identities).size !== locs.length) throw new Error('Locations must be unique.');

    const key = masterSortKey(locs, axisOrder);
    const keys = locs.map(key);
    this.reverseMapping = locs.map((_, i) => i).sort((i, j) => compareKeys(keys[i], keys[j]));
    this.mapping = new Array<number>(locs.length);
    this.reverseMapping.forEach((user, model) => (this.mapping[user] = model));
    this.locations = this.reverseMapping.map((i) => locs[i]);
    this.supports = this.#computeMasterSupports();
    this.deltaWeights = [];
    this.#weightIndices = [];
    this.#weightValues = [];
    for (let i = 0; i < this.locations.length; i++) {
      const loc = this.locations[i];
      const weights = new Map<number, number>();
      const indices: number[] = [];
      const values: number[] = [];
      for (let j = 0; j < i; j++) {
        const scalar = supportScalar(loc, this.supports[j]);
        if (scalar) {
          weights.set(j, scalar);
          indices.push(j);
          values.push(scalar);
        }
      }
      this.deltaWeights.push(weights);
      this.#weightIndices.push(Int32Array.from(indices));
      this.#weightValues.push(Float64Array.from(values));
    }
  }

  /** _locationsToRegions followed by _computeMasterSupports' box splitting. */
  #computeMasterSupports(): Support[] {
    // Each region reaches the axis's end on its side, as fontTools' non-extrapolating models
    // do: a model without a master at an extreme holds its last delta there, never snaps back.
    const regions = this.locations.map((loc) => {
      const region: Support = {};
      for (const axis of Object.keys(loc)) {
        const v = loc[axis];
        region[axis] = v > 0 ? [0, v, 1] : [-1, v, 0];
      }
      return region;
    });
    regions.forEach((region, i) => {
      const locAxes = Object.keys(region);
      for (const prev of regions.slice(0, i)) {
        const prevAxes = Object.keys(prev);
        if (prevAxes.length !== locAxes.length || !prevAxes.every((axis) => Object.hasOwn(region, axis))) continue;
        const relevant = locAxes.every((axis) => {
          const [lower, peak, upper] = region[axis];
          const p = prev[axis][1];
          return p === peak || (lower < p && p < upper);
        });
        if (!relevant) continue;

        // Split the box along the axes with the largest range ratio; ties cut across all of them.
        let bestAxes: Support = {};
        let bestRatio = -1;
        for (const axis of prevAxes) {
          const val = prev[axis][1];
          const [lower, locV, upper] = region[axis];
          let newLower = lower;
          let newUpper = upper;
          let ratio: number;
          if (val < locV) {
            newLower = val;
            ratio = (val - locV) / (lower - locV);
          } else if (locV < val) {
            newUpper = val;
            ratio = (val - locV) / (upper - locV);
          } else {
            continue;
          }
          if (ratio > bestRatio) {
            bestAxes = {};
            bestRatio = ratio;
          }
          if (ratio === bestRatio) bestAxes[axis] = [newLower, locV, newUpper];
        }
        Object.assign(region, bestAxes);
      }
    });
    return regions;
  }

  /**
   * Deltas per support (model order) from one equal-length vector per master (input order).
   * Each delta is computed from the already-rounded previous ones, so rounding stays exact at masters.
   */
  getDeltas(masterValues: readonly ArrayLike<number>[], round: (value: number) => number = noRound): Float64Array[] {
    const n = this.#weightIndices.length;
    const size = masterValues[0]?.length ?? 0;
    const out = new Array<Float64Array>(n);
    for (let i = 0; i < n; i++) out[i] = new Float64Array(size);
    this.getDeltasInto(masterValues, round, out, size);
    return out;
  }

  /** Reuses caller-provided buffer rows (`out[i].length >= size`) to avoid per-glyph typed-array allocations. */
  getDeltasInto(
    masterValues: readonly ArrayLike<number>[],
    round: (value: number) => number,
    out: readonly Float64Array[],
    size = masterValues[0]?.length ?? 0,
  ): void {
    const n = this.#weightIndices.length;
    if (masterValues.length !== n) {
      throw new Error(`Expected ${n} master values, got ${masterValues.length}`);
    }
    for (let i = 0; i < n; i++) {
      const master = masterValues[this.reverseMapping[i]];
      if (master.length !== size) throw new Error('Master value vectors differ in length');
      const delta = out[i];
      for (let k = 0; k < size; k++) delta[k] = master[k];
      const indices = this.#weightIndices[i];
      const weights = this.#weightValues[i];
      for (let m = 0; m < indices.length; m++) {
        const prev = out[indices[m]];
        const weight = weights[m];
        if (weight === 1) for (let k = 0; k < size; k++) delta[k] -= prev[k];
        else for (let k = 0; k < size; k++) delta[k] -= prev[k] * weight;
      }
      if (round !== noRound) for (let k = 0; k < size; k++) delta[k] = round(delta[k]);
    }
  }

  /** Scalar specialization of `getDeltas`, avoiding one-element array wrappers per master. */
  getScalarDeltas(masterValues: ArrayLike<number>, round: (value: number) => number = noRound): Float64Array {
    const n = this.#weightIndices.length;
    if (masterValues.length !== n) {
      throw new Error(`Expected ${n} master values, got ${masterValues.length}`);
    }
    const out = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      let delta = masterValues[this.reverseMapping[i]];
      const indices = this.#weightIndices[i];
      const weights = this.#weightValues[i];
      for (let m = 0; m < indices.length; m++) {
        const prev = out[indices[m]];
        const weight = weights[m];
        delta -= weight === 1 ? prev : prev * weight;
      }
      out[i] = round(delta);
    }
    return out;
  }
}
