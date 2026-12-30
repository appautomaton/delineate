/**
 * Braces: masters of single glyphs, where the shared masters cannot interpolate a letter.
 *
 *   chooseBraces(face, design?, target?, options?)   per glyph, the braces it needs in one target, and how it ends
 *   chooseAll(face, design?, options?)               every target's, until none adds a brace another has not judged
 *
 * Between masters, the font holds a letter to a sum of terms, one per master, each a product
 * over the axes that master moves. A letter whose code couples axes the shared masters do not
 * sample together, or bends between their levels, strays there. A glyph that strays is given
 * masters of its own, a grid at a time, in rounds:
 *
 *   1. Take its worst probe: one with a fault first, else the one furthest past the policy.
 *   2. Find the axes that carry the error there. For each set S of the axes the probe moves,
 *      a brace at the probe's projection onto S makes the font exact there and, where the
 *      shared masters sample S on a full grid, moves the font at the probe by just the error
 *      at that projection; the probe's error less that one is what S leaves.
 *   3. Each S implies a grid in the probe's orthant: on each of its axes the default, the
 *      probe's value, and the shared levels on the probe's side. A grid holds the default on
 *      every axis, so it holds every projection of each location it holds, and no region of
 *      the glyph's model stands without its faces. The cheapest grids that would bring the
 *      probe within the policy, then those that leave the least, are tried on every probe;
 *      should none help, the rest are, and the likeliest extended across the axes the probe
 *      holds at their default, and across the far side of those it moves, so that a correction
 *      made at an axis's default does not reach its other levels unchecked.
 *   4. Keep the grid that takes the most off the glyph's cost per master it adds; failing that,
 *      try the next worst probes; failing those, stop.
 *
 * A glyph keeps the rounds up to its best state, and never more than a cap of braces. Rounds
 * are judged at every probe as the check judges them (judge.ts): the code's cubics
 * interpolated, and the outline the font stores. The prediction in 2, made on the cubics
 * alone, only has to rank the grids. What braces cannot mend, an advance or a fault the code
 * draws, counts in how a glyph ends but not in its cost.
 *
 * Every target compiles every brace of a face, projected onto its axes, so a brace one target
 * chooses is a master of the others too. chooseAll takes the targets in turn, each from the
 * braces chosen so far, and judges a glyph again in any target where another's brace projects
 * to a location it has not judged, until no target adds one.
 */

import type { Face, GlyphDef, Location, Target } from '../face.ts';
import type { Rib } from '../glyph/stroke.ts';
import { cubicToQuadratic, zeroSegments } from '../outline/convert.ts';
import { otRound } from '../sfnt/binary.ts';
import type { CubicContour } from '../sfnt/types.ts';
import { noRound, VariationModel } from '../variation/model.ts';
import { braces, changing, master, masters, space, type Master } from './compile.ts';
import { bench, glyphBench, RELATIVE, TOLERANCE, type Bench, type GlyphBench } from './fidelity.ts';
import { where } from './folds.ts';
import { excess, fails, faulty, judge, type Verdict } from './judge.ts';

const keyOf = (m: Master) => JSON.stringify(m.normal);

/** How a glyph ends: within the policy everywhere, or as close as its rounds came. */
export interface Chosen {
  /** Its new braces, in user units: the axes the space varies, and any it pins away from their default. */
  braces: Location[];
  /**
   * As the check judges it, before and after: its worst excess on either outline (1 is the
   * policy) and the probes with a fault; after, whether it passes, and if not, its worst probe.
   */
  before: { excess: number; faults: number };
  after: { excess: number; faults: number; passes: boolean; where: string };
}

/**
 * What a glyph costs: at each probe, each outline's excess past the policy, and a quarter for a
 * fault braces could mend. A fault is the first thing a round mends, but weighs little when rounds are compared:
 * a grid that mends many strays may fold a few probes, which the next round mends. The glyph
 * keeps the rounds up to its best state, fewest faults first.
 */
const FAULT = 0.25;
/** The least part of that cost a round must take off per master it adds. */
const GAIN = 0.01;

interface SurveyState {
  failing: { p: Master; score: number }[];
  faults: number;
  penalty: number;
}

/** What braces could mend of a glyph's verdict: its cost, the probes with a fault between masters, and its failing probes, worst first. */
function survey(verdict: Verdict): SurveyState {
  const failing: { p: Master; score: number }[] = [];
  let penalty = 0;
  let faults = 0;
  for (const j of verdict.probes) {
    const over = Math.max(0, j.cubic.excess - 1) + Math.max(0, j.stored.excess - 1);
    penalty += over + (j.mendable ? FAULT : 0);
    if (j.mendable) faults++;
    if (over > 0 || j.mendable) failing.push({ p: j.p, score: (j.mendable ? 1e3 : 0) + excess(j) });
  }
  failing.sort((x, y) => y.score - x.score);
  return { failing, faults, penalty };
}

/** How a verdict ends, as the check sees it: its worst failing probe, a fault first. */
function ending(v: Verdict): Chosen['after'] {
  const worst = v.probes.filter(fails).sort((x, y) => Number(faulty(y)) - Number(faulty(x)) || excess(y) - excess(x))[0];
  const open = v.unclosed[0];
  return { excess: v.excess, faults: v.faults, passes: v.passes, where: worst ? where(worst.p) : open ? `${where(open)}, a projection no master holds` : '' };
}

const interpolated = (g: GlyphBench, v: Float64Array, p: Master) => g.faults(v, p).some((x) => x.endsWith('(from interpolation)'));

/** The tag sets a probe moves. */
function subsets(tags: readonly string[]): string[][] {
  const out: string[][] = [];
  for (let mask = 1; mask < 1 << tags.length; mask++) out.push(tags.filter((_, i) => mask & (1 << i)));
  return out;
}

/** How many candidates of a probe are tried on every probe first; the rest only if none of them helps. */
const TRIED = 6;
/** How many of the likeliest are extended across the levels of the axes a probe holds or moves to one side. */
const EXTENDED = 12;
/** How many of the worst probes a round may look at before the glyph is left as it is. */
const PROBES = 4;

// Precomputed Bernstein basis tables matching fidelity.ts (16 steps) and quadratic.ts / folds.ts (8 steps).
const C16_0 = new Float64Array(17);
const C16_1 = new Float64Array(17);
const C16_2 = new Float64Array(17);
const C16_3 = new Float64Array(17);
for (let k = 0; k <= 16; k++) {
  const t = k / 16;
  const u = 1 - t;
  C16_0[k] = u * u * u;
  C16_1[k] = 3 * u * u * t;
  C16_2[k] = 3 * u * t * t;
  C16_3[k] = t * t * t;
}

const Q8_0 = new Float64Array(9);
const Q8_1 = new Float64Array(9);
const Q8_2 = new Float64Array(9);
const C8_0 = new Float64Array(9);
const C8_1 = new Float64Array(9);
const C8_2 = new Float64Array(9);
const C8_3 = new Float64Array(9);
for (let i = 0; i <= 8; i++) {
  const u = i / 8;
  const v = 1 - u;
  Q8_0[i] = v * v;
  Q8_1[i] = 2 * u * v;
  Q8_2[i] = u * u;
  C8_0[i] = v * v * v;
  C8_1[i] = 3 * u * v * v;
  C8_2[i] = 3 * u * u * v;
  C8_3[i] = u * u * u;
}

const pieceBasisCache = new Map<number, { q0: Float64Array; q1: Float64Array; q2: Float64Array; c0: Float64Array; c1: Float64Array; c2: Float64Array; c3: Float64Array }>();
function pieceBasis(n: number) {
  let entry = pieceBasisCache.get(n);
  if (entry) return entry;
  const total = n * 9;
  const q0 = new Float64Array(total);
  const q1 = new Float64Array(total);
  const q2 = new Float64Array(total);
  const c0 = new Float64Array(total);
  const c1 = new Float64Array(total);
  const c2 = new Float64Array(total);
  const c3 = new Float64Array(total);
  for (let k = 0; k < n; k++) {
    for (let i = 0; i <= 8; i++) {
      const idx = k * 9 + i;
      const u = i / 8;
      const t = (k + u) / n;
      const mu = 1 - u;
      const mt = 1 - t;
      q0[idx] = mu * mu;
      q1[idx] = 2 * u * mu;
      q2[idx] = u * u;
      c0[idx] = mt * mt * mt;
      c1[idx] = 3 * t * mt * mt;
      c2[idx] = 3 * t * t * mt;
      c3[idx] = t * t * t;
    }
  }
  entry = { q0, q1, q2, c0, c1, c2, c3 };
  pieceBasisCache.set(n, entry);
  return entry;
}

const median = (ribs: Rib[]): number => {
  const w = ribs.map((r) => Math.hypot(r.l.x - r.r.x, r.l.y - r.r.y)).sort((x, y) => x - y);
  return w[Math.floor(w.length / 2)] ?? 0;
};

interface FlatRun {
  isLine: boolean;
  toIdx: number;
  // Each piece: [a0, a1, q, b0, b1] where a1 < 0 => exact point a0, else midpoint (a0 + a1) / 2.
  pieces: Int32Array;
}

interface FlatContour {
  startIdx: number;
  runs: FlatRun[];
}

function buildRunPlan(endPts: readonly number[], onCurve: readonly boolean[]): FlatContour[] {
  const out: FlatContour[] = [];
  let first = 0;
  for (const last of endPts) {
    const n = last - first + 1;
    const runs: FlatRun[] = [];
    let from = first;
    const offs: number[] = [];
    for (let k = 1; k <= n; k++) {
      const i = first + (k % n);
      if (!onCurve[i]) {
        offs.push(i);
        continue;
      }
      if (!offs.length) {
        runs.push({ isLine: true, toIdx: i, pieces: new Int32Array(0) });
      } else {
        const m = offs.length;
        const pieces = new Int32Array(m * 5);
        for (let j = 0; j < m; j++) {
          const p = j * 5;
          if (j === 0) {
            pieces[p] = from;
            pieces[p + 1] = -1;
          } else {
            pieces[p] = offs[j - 1];
            pieces[p + 1] = offs[j];
          }
          pieces[p + 2] = offs[j];
          if (j === m - 1) {
            pieces[p + 3] = i;
            pieces[p + 4] = -1;
          } else {
            pieces[p + 3] = offs[j];
            pieces[p + 4] = offs[j + 1];
          }
        }
        runs.push({ isLine: false, toIdx: i, pieces });
        offs.length = 0;
      }
      from = i;
    }
    out.push({ startIdx: first, runs });
    first = last + 1;
  }
  return out;
}

// Reusable flat chunk buffers for zero-allocation folds / crossings / area checks.
class ChunkArena {
  ptsX = new Float64Array(4096);
  ptsY = new Float64Array(4096);
  cStart = new Int32Array(256);
  cLen = new Int32Array(256);
  x0 = new Float64Array(256);
  y0 = new Float64Array(256);
  x1 = new Float64Array(256);
  y1 = new Float64Array(256);
  ptCount = 0;
  chunkCount = 0;
  contourStart = new Int32Array(32);
  contourCount = new Int32Array(32);

  reset(): void {
    this.ptCount = 0;
    this.chunkCount = 0;
  }

  private ensurePts(need: number): void {
    if (this.ptCount + need <= this.ptsX.length) return;
    let cap = this.ptsX.length * 2;
    while (cap < this.ptCount + need) cap *= 2;
    const nx = new Float64Array(cap);
    const ny = new Float64Array(cap);
    nx.set(this.ptsX);
    ny.set(this.ptsY);
    this.ptsX = nx;
    this.ptsY = ny;
  }

  private ensureChunk(): void {
    if (this.chunkCount < this.cStart.length) return;
    const cap = this.cStart.length * 2;
    const growI = (a: Int32Array) => { const n = new Int32Array(cap); n.set(a); return n; };
    const growF = (a: Float64Array) => { const n = new Float64Array(cap); n.set(a); return n; };
    this.cStart = growI(this.cStart);
    this.cLen = growI(this.cLen);
    this.x0 = growF(this.x0);
    this.y0 = growF(this.y0);
    this.x1 = growF(this.x1);
    this.y1 = growF(this.y1);
  }

  pushLine(ax: number, ay: number, bx: number, by: number): void {
    const x0 = ax < bx ? ax : bx;
    const x1 = ax > bx ? ax : bx;
    const y0 = ay < by ? ay : by;
    const y1 = ay > by ? ay : by;
    if (x1 - x0 + y1 - y0 <= 1e-6) return;
    this.ensureChunk();
    this.ensurePts(2);
    const s = this.ptCount;
    this.ptsX[s] = ax;
    this.ptsY[s] = ay;
    this.ptsX[s + 1] = bx;
    this.ptsY[s + 1] = by;
    this.ptCount = s + 2;
    const c = this.chunkCount++;
    this.cStart[c] = s;
    this.cLen[c] = 2;
    this.x0[c] = x0;
    this.y0[c] = y0;
    this.x1[c] = x1;
    this.y1[c] = y1;
  }

  pushCubic(p0x: number, p0y: number, c1x: number, c1y: number, c2x: number, c2y: number, p1x: number, p1y: number): void {
    this.ensurePts(9);
    const s = this.ptCount;
    this.ptsX[s] = p0x;
    this.ptsY[s] = p0y;
    let x0 = p0x, x1 = p0x, y0 = p0y, y1 = p0y;
    for (let i = 1; i <= 8; i++) {
      const w0 = C8_0[i], w1 = C8_1[i], w2 = C8_2[i], w3 = C8_3[i];
      const x = w0 * p0x + w1 * c1x + w2 * c2x + w3 * p1x;
      const y = w0 * p0y + w1 * c1y + w2 * c2y + w3 * p1y;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
      this.ptsX[s + i] = x;
      this.ptsY[s + i] = y;
    }
    if (x1 - x0 + y1 - y0 <= 1e-6) return;
    this.ptCount = s + 9;
    this.ensureChunk();
    const c = this.chunkCount++;
    this.cStart[c] = s;
    this.cLen[c] = 9;
    this.x0[c] = x0;
    this.y0[c] = y0;
    this.x1[c] = x1;
    this.y1[c] = y1;
  }

  pushQuad(p0x: number, p0y: number, qx: number, qy: number, p1x: number, p1y: number): void {
    this.ensurePts(9);
    const s = this.ptCount;
    this.ptsX[s] = p0x;
    this.ptsY[s] = p0y;
    let x0 = p0x, x1 = p0x, y0 = p0y, y1 = p0y;
    for (let i = 1; i <= 8; i++) {
      const w0 = Q8_0[i], w1 = Q8_1[i], w2 = Q8_2[i];
      const x = w0 * p0x + w1 * qx + w2 * p1x;
      const y = w0 * p0y + w1 * qy + w2 * p1y;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
      this.ptsX[s + i] = x;
      this.ptsY[s + i] = y;
    }
    if (x1 - x0 + y1 - y0 <= 1e-6) return;
    this.ptCount = s + 9;
    this.ensureChunk();
    const c = this.chunkCount++;
    this.cStart[c] = s;
    this.cLen[c] = 9;
    this.x0[c] = x0;
    this.y0[c] = y0;
    this.x1[c] = x1;
    this.y1[c] = y1;
  }

  areaOf(fromChunk: number, endChunk: number): number {
    let sum = 0;
    const px = this.ptsX;
    const py = this.ptsY;
    for (let c = fromChunk; c < endChunk; c++) {
      const s = this.cStart[c];
      const end = s + this.cLen[c] - 1;
      for (let k = s; k < end; k++) sum += px[k] * py[k + 1] - py[k] * px[k + 1];
    }
    return sum / 2;
  }

  hasCrossings(aFrom: number, aEnd: number, bFrom: number, bEnd: number, self: boolean): boolean {
    const px = this.ptsX;
    const py = this.ptsY;
    for (let i = aFrom; i < aEnd; i++) {
      const ax0 = this.x0[i], ay0 = this.y0[i], ax1 = this.x1[i], ay1 = this.y1[i];
      const aStart = this.cStart[i];
      const aSegs = this.cLen[i] - 1;
      for (let j = self ? i : bFrom; j < bEnd; j++) {
        if (ax1 < this.x0[j] || this.x1[j] < ax0 || ay1 < this.y0[j] || this.y1[j] < ay0) continue;
        const bStart = this.cStart[j];
        const bSegs = this.cLen[j] - 1;
        for (let k = 0; k < aSegs; k++) {
          const ax = px[aStart + k], ay = py[aStart + k];
          const bx = px[aStart + k + 1], by = py[aStart + k + 1];
          const abx = bx - ax, aby = by - ay;
          for (let l = self && i === j ? k + 2 : 0; l < bSegs; l++) {
            const cx = px[bStart + l], cy = py[bStart + l];
            const dx = px[bStart + l + 1], dy = py[bStart + l + 1];
            const cdx = dx - cx, cdy = dy - cy;
            const d1 = cdx * (ay - cy) - cdy * (ax - cx);
            const d2 = cdx * (by - cy) - cdy * (bx - cx);
            if (d1 * d2 >= -1e-6) continue;
            const d3 = abx * (cy - ay) - aby * (cx - ax);
            const d4 = abx * (dy - ay) - aby * (dx - ax);
            if (d3 * d4 < -1e-6) return true;
          }
        }
      }
    }
    return false;
  }
}

interface FastJudger {
  survey(own: readonly Master[], pruneLimit?: number): SurveyState | null;
}

function createFastJudger(b: Bench, g: GlyphBench): FastJudger {
  const ps = g.ps;
  const psCount = ps.length;
  const ms = b.ms;
  const msCount = ms.length;
  const tags = b.sp.axes.map((a) => a.tag);
  const tagIdx = new Map(tags.map((t, i) => [t, i]));
  const nAxes = tags.length;

  const probeCoords = new Float64Array(psCount * nAxes);
  for (let pi = 0; pi < psCount; pi++) {
    const n = ps[pi].normal;
    const base = pi * nAxes;
    for (let a = 0; a < nAxes; a++) probeCoords[base + a] = n[tags[a]] ?? 0;
  }

  const code0 = g.code(ps[0]);
  const built0 = code0.built;
  const strokeCount = built0.strokes.length;
  const strokeClosed = new Uint8Array(strokeCount);
  const contourCount = built0.contours.length;
  const contourSegTypes: Uint8Array[] = built0.contours.map((c) => {
    const arr = new Uint8Array(c.segments.length);
    for (let i = 0; i < c.segments.length; i++) arr[i] = c.segments[i].type === 'cubic' ? 1 : 0;
    return arr;
  });

  // Stroke index per pair and per contour (shared across all probes by point-compatible topology).
  const pairStroke: number[] = [-1];
  const contourStroke = new Int32Array(contourCount);
  let ci = 0;
  for (let sIdx = 0; sIdx < strokeCount; sIdx++) {
    const s = built0.strokes[sIdx];
    strokeClosed[sIdx] = s.closed ? 1 : 0;
    const end = ci + (s.closed ? 2 : 1);
    for (; ci < end; ci++) {
      contourStroke[ci] = sIdx;
      const c = built0.contours[ci];
      let pairs = 1;
      for (let j = 0; j < c.segments.length; j++) pairs += c.segments[j].type === 'cubic' ? 3 : 1;
      for (let k = 0; k < pairs; k++) pairStroke.push(sIdx);
    }
  }
  const vecLen = code0.v.length;
  const nPairs = vecLen / 2;

  const codeVs = new Array<Float64Array>(psCount);
  const codeContours = new Array<CubicContour[]>(psCount);
  const pointAllowed = new Array<Float64Array>(psCount);
  const contourAllowed = new Array<Float64Array>(psCount);
  const drawnFaultSets = new Array<Set<string> | null>(psCount);

  for (let pi = 0; pi < psCount; pi++) {
    const c = g.code(ps[pi]);
    codeVs[pi] = c.v;
    codeContours[pi] = c.built.contours;
    drawnFaultSets[pi] = c.faults.length ? new Set(c.faults) : null;
    const widths = new Float64Array(strokeCount);
    for (let si = 0; si < strokeCount; si++) widths[si] = median(c.built.strokes[si].ribs);
    const pAllow = new Float64Array(nPairs);
    for (let p = 1; p < nPairs; p++) {
      const w = widths[pairStroke[p]];
      pAllow[p] = w * RELATIVE > TOLERANCE ? w * RELATIVE : TOLERANCE;
    }
    pointAllowed[pi] = pAllow;
    const cAllow = new Float64Array(contourCount);
    for (let cIdx = 0; cIdx < contourCount; cIdx++) {
      const w = widths[contourStroke[cIdx]];
      cAllow[cIdx] = w * RELATIVE > TOLERANCE ? w * RELATIVE : TOLERANCE;
    }
    contourAllowed[pi] = cAllow;
  }

  const masterVecs = ms.map((m) => g.code(m).v);
  const masterContours = ms.map((m) => g.code(m).built.contours);
  const sharedFunc = g.font([]);

  let cubicWork: Float64Array[] = [];
  let storedWork: Float64Array[] = [];
  const ensureWork = (work: Float64Array[], rows: number, size: number) => {
    if (work.length === rows && (rows === 0 || work[0].length >= size)) return work;
    const out = new Array<Float64Array>(rows);
    for (let i = 0; i < rows; i++) out[i] = new Float64Array(size);
    return out;
  };

  const vBuf = new Float64Array(vecLen);
  let sBuf = new Float64Array(256);
  const cExcessArr = new Float64Array(psCount);
  const sExcessArr = new Float64Array(psCount);
  const arena = new ChunkArena();

  return {
    survey(own: readonly Master[], pruneLimit?: number): SurveyState | null {
      const ownCount = own.length;
      const totalMasters = msCount + ownCount;
      const allNormals = new Array<Location>(totalMasters);
      for (let i = 0; i < msCount; i++) allNormals[i] = ms[i].normal;
      for (let j = 0; j < ownCount; j++) allNormals[msCount + j] = own[j].normal;
      const model = ownCount ? new VariationModel(allNormals, tags) : b.model;

      // Compile flat region descriptors for zero-alloc support evaluation across probes.
      const supports = model.supports;
      const rAxesList: number[] = [];
      const rLoList: number[] = [];
      const rPeakList: number[] = [];
      const rHiList: number[] = [];
      const rStart = new Int32Array(totalMasters + 1);
      for (let r = 0; r < totalMasters; r++) {
        rStart[r] = rAxesList.length;
        const sup = supports[r];
        for (const axis of Object.keys(sup)) {
          const [lo, peak, hi] = sup[axis];
          if (peak === 0) continue;
          rAxesList.push(tagIdx.get(axis)!);
          rLoList.push(lo);
          rPeakList.push(peak);
          rHiList.push(hi);
        }
      }
      rStart[totalMasters] = rAxesList.length;
      const rAxes = Int32Array.from(rAxesList);
      const rLo = Float64Array.from(rLoList);
      const rPeak = Float64Array.from(rPeakList);
      const rHi = Float64Array.from(rHiList);

      const cubicInputs = new Array<Float64Array>(totalMasters);
      for (let i = 0; i < msCount; i++) cubicInputs[i] = masterVecs[i];
      const allContours = new Array<CubicContour[]>(totalMasters);
      for (let i = 0; i < msCount; i++) allContours[i] = masterContours[i];
      for (let j = 0; j < ownCount; j++) {
        const m = own[j];
        const c = g.code(m);
        const v = Float64Array.from(c.v);
        v[0] = sharedFunc(m.normal)[0];
        cubicInputs[msCount + j] = v;
        allContours[msCount + j] = c.built.contours;
      }

      cubicWork = ensureWork(cubicWork, totalMasters, vecLen);
      model.getDeltasInto(cubicInputs, noRound, cubicWork, vecLen);

      const zeroMasks = zeroSegments(allContours);
      const quads = cubicToQuadratic(allContours);
      const endPts: number[] = [];
      const onCurve: boolean[] = [];
      for (const c of quads[0]) {
        for (const q of c) onCurve.push(q.on);
        endPts.push(onCurve.length - 1);
      }
      const ptCount = onCurve.length;
      const sLen = ptCount * 2;
      if (sBuf.length < sLen) sBuf = new Float64Array(sLen);
      const quadCoords = new Array<Float64Array>(totalMasters);
      for (let m = 0; m < totalMasters; m++) {
        const arr = new Float64Array(sLen);
        let k = 0;
        for (const c of quads[m]) {
          for (const pt of c) {
            arr[k++] = otRound(pt.x);
            arr[k++] = otRound(pt.y);
          }
        }
        quadCoords[m] = arr;
      }
      storedWork = ensureWork(storedWork, totalMasters, sLen);
      model.getDeltasInto(quadCoords, otRound, storedWork, sLen);
      const runPlan = buildRunPlan(endPts, onCurve);

      let excessPenalty = 0;
      for (let pi = 0; pi < psCount; pi++) {
        const pBase = pi * nAxes;
        vBuf.fill(0);
        sBuf.fill(0, 0, sLen);

        for (let r = 0; r < totalMasters; r++) {
          let s = 1;
          const a0 = rStart[r];
          const a1 = rStart[r + 1];
          for (let a = a0; a < a1; a++) {
            const v = probeCoords[pBase + rAxes[a]];
            const pk = rPeak[a];
            if (v === pk) continue;
            const lo = rLo[a];
            const hi = rHi[a];
            if (v <= lo || hi <= v) {
              s = 0;
              break;
            }
            s *= v < pk ? (v - lo) / (pk - lo) : (v - hi) / (pk - hi);
          }
          if (s === 0) continue;
          const cd = cubicWork[r];
          const sd = storedWork[r];
          if (s === 1) {
            for (let k = 0; k < vecLen; k++) vBuf[k] += cd[k];
            for (let k = 0; k < sLen; k++) sBuf[k] += sd[k];
          } else {
            for (let k = 0; k < vecLen; k++) vBuf[k] += s * cd[k];
            for (let k = 0; k < sLen; k++) sBuf[k] += s * sd[k];
          }
        }

        // Exact cubic deviation excess (fidelity.ts:138-186).
        const cV = codeVs[pi];
        const pAllow = pointAllowed[pi];
        let cExcess = 0;
        let pt = 1;
        for (let cIdx = 0; cIdx < contourCount; cIdx++) {
          const types = contourSegTypes[cIdx];
          let prev = pt;
          {
            const dx = vBuf[2 * pt] - cV[2 * pt];
            const dy = vBuf[2 * pt + 1] - cV[2 * pt + 1];
            const e = Math.hypot(dx, dy) / pAllow[pt];
            if (e > cExcess) cExcess = e;
          }
          pt++;
          for (let j = 0; j < types.length; j++) {
            if (types[j] === 0) {
              const dx = vBuf[2 * pt] - cV[2 * pt];
              const dy = vBuf[2 * pt + 1] - cV[2 * pt + 1];
              const e = Math.hypot(dx, dy) / pAllow[pt];
              if (e > cExcess) cExcess = e;
              prev = pt;
              pt += 1;
            } else {
              const d0x = vBuf[2 * prev] - cV[2 * prev];
              const d0y = vBuf[2 * prev + 1] - cV[2 * prev + 1];
              const d1x = vBuf[2 * pt] - cV[2 * pt];
              const d1y = vBuf[2 * pt + 1] - cV[2 * pt + 1];
              const d2x = vBuf[2 * (pt + 1)] - cV[2 * (pt + 1)];
              const d2y = vBuf[2 * (pt + 1) + 1] - cV[2 * (pt + 1) + 1];
              const d3x = vBuf[2 * (pt + 2)] - cV[2 * (pt + 2)];
              const d3y = vBuf[2 * (pt + 2) + 1] - cV[2 * (pt + 2) + 1];
              let worst = 0;
              for (let k = 0; k <= 16; k++) {
                const w0 = C16_0[k], w1 = C16_1[k], w2 = C16_2[k], w3 = C16_3[k];
                const x = w0 * d0x + w1 * d1x + w2 * d2x + w3 * d3x;
                const y = w0 * d0y + w1 * d1y + w2 * d2y + w3 * d3y;
                const d = Math.hypot(x, y);
                if (d > worst) worst = d;
              }
              const e = worst / pAllow[pt + 2];
              if (e > cExcess) cExcess = e;
              prev = pt + 2;
              pt += 3;
            }
          }
        }
        cExcessArr[pi] = cExcess;

        // Exact stored quadratic deviation excess (quadratic.ts:102-158).
        const cContours = codeContours[pi];
        const cAllow = contourAllowed[pi];
        let sExcess = 0;
        for (let cIdx = 0; cIdx < contourCount; cIdx++) {
          const fc = runPlan[cIdx];
          const codeC = cContours[cIdx];
          let worst = Math.hypot(sBuf[2 * fc.startIdx] - codeC.start.x, sBuf[2 * fc.startIdx + 1] - codeC.start.y);
          let px = codeC.start.x;
          let py = codeC.start.y;
          const segs = codeC.segments;
          const zeroMask = zeroMasks[cIdx];
          let rIdx = 0;
          const useMask = fc.runs.length < segs.length;
          for (let j = 0; j < segs.length; j++) {
            const seg = segs[j];
            if (useMask && zeroMask[j]) {
              px = seg.to.x;
              py = seg.to.y;
              continue;
            }
            const run = fc.runs[rIdx++];
            if (seg.type === 'line' || run.isLine) {
              const toIdx = run.toIdx;
              const tx = sBuf[2 * toIdx];
              const ty = sBuf[2 * toIdx + 1];
              const d = Math.hypot(tx - seg.to.x, ty - seg.to.y);
              if (d > worst) worst = d;
            } else {
              const pieces = run.pieces;
              const n = pieces.length / 5;
              const pb = pieceBasis(n);
              const { q0, q1, q2, c0, c1, c2, c3 } = pb;
              const c1x = seg.c1.x, c1y = seg.c1.y;
              const c2x = seg.c2.x, c2y = seg.c2.y;
              const tox = seg.to.x, toy = seg.to.y;
              for (let k = 0; k < n; k++) {
                const p = k * 5;
                const a0 = pieces[p], a1 = pieces[p + 1], qi = pieces[p + 2], b0 = pieces[p + 3], b1 = pieces[p + 4];
                const ax = a1 < 0 ? sBuf[2 * a0] : (sBuf[2 * a0] + sBuf[2 * a1]) / 2;
                const ay = a1 < 0 ? sBuf[2 * a0 + 1] : (sBuf[2 * a0 + 1] + sBuf[2 * a1 + 1]) / 2;
                const qx = sBuf[2 * qi];
                const qy = sBuf[2 * qi + 1];
                const bx = b1 < 0 ? sBuf[2 * b0] : (sBuf[2 * b0] + sBuf[2 * b1]) / 2;
                const by = b1 < 0 ? sBuf[2 * b0 + 1] : (sBuf[2 * b0 + 1] + sBuf[2 * b1 + 1]) / 2;
                const kBase = k * 9;
                for (let i = 0; i <= 8; i++) {
                  const bi = kBase + i;
                  const x = q0[bi] * ax + q1[bi] * qx + q2[bi] * bx - (c0[bi] * px + c1[bi] * c1x + c2[bi] * c2x + c3[bi] * tox);
                  const y = q0[bi] * ay + q1[bi] * qy + q2[bi] * by - (c0[bi] * py + c1[bi] * c1y + c2[bi] * c2y + c3[bi] * toy);
                  const d = Math.hypot(x, y);
                  if (d > worst) worst = d;
                }
              }
            }
            px = seg.to.x;
            py = seg.to.y;
          }
          const e = worst / cAllow[cIdx];
          if (e > sExcess) sExcess = e;
        }
        sExcessArr[pi] = sExcess;

        excessPenalty += (cExcess > 1 ? cExcess - 1 : 0) + (sExcess > 1 ? sExcess - 1 : 0);
        if (pruneLimit !== undefined && excessPenalty >= pruneLimit) return null;
      }

      // Candidate survived pruning (or no prune limit): evaluate exact mendable faults across all probes.
      const failing: { p: Master; score: number }[] = [];
      let penalty = excessPenalty;
      let faults = 0;

      for (let pi = 0; pi < psCount; pi++) {
        const pBase = pi * nAxes;
        vBuf.fill(0);
        sBuf.fill(0, 0, sLen);

        for (let r = 0; r < totalMasters; r++) {
          let s = 1;
          const a0 = rStart[r];
          const a1 = rStart[r + 1];
          for (let a = a0; a < a1; a++) {
            const v = probeCoords[pBase + rAxes[a]];
            const pk = rPeak[a];
            if (v === pk) continue;
            const lo = rLo[a];
            const hi = rHi[a];
            if (v <= lo || hi <= v) {
              s = 0;
              break;
            }
            s *= v < pk ? (v - lo) / (pk - lo) : (v - hi) / (pk - hi);
          }
          if (s === 0) continue;
          const cd = cubicWork[r];
          const sd = storedWork[r];
          if (s === 1) {
            for (let k = 0; k < vecLen; k++) vBuf[k] += cd[k];
            for (let k = 0; k < sLen; k++) sBuf[k] += sd[k];
          } else {
            for (let k = 0; k < vecLen; k++) vBuf[k] += s * cd[k];
            for (let k = 0; k < sLen; k++) sBuf[k] += s * sd[k];
          }
        }

        const drawn = drawnFaultSets[pi];
        let mendable = 0;

        // 1. Cubic interpolation faults (folds, area, crossings not in `drawn`).
        arena.reset();
        let pt = 1;
        for (let cIdx = 0; cIdx < contourCount; cIdx++) {
          arena.contourStart[cIdx] = arena.chunkCount;
          let ax = vBuf[2 * pt];
          let ay = vBuf[2 * pt + 1];
          pt++;
          const types = contourSegTypes[cIdx];
          for (let j = 0; j < types.length; j++) {
            if (types[j] === 0) {
              const bx = vBuf[2 * pt];
              const by = vBuf[2 * pt + 1];
              arena.pushLine(ax, ay, bx, by);
              ax = bx;
              ay = by;
              pt += 1;
            } else {
              const c1x = vBuf[2 * pt], c1y = vBuf[2 * pt + 1];
              const c2x = vBuf[2 * (pt + 1)], c2y = vBuf[2 * (pt + 1) + 1];
              const bx = vBuf[2 * (pt + 2)], by = vBuf[2 * (pt + 2) + 1];
              arena.pushCubic(ax, ay, c1x, c1y, c2x, c2y, bx, by);
              ax = bx;
              ay = by;
              pt += 3;
            }
          }
          arena.contourCount[cIdx] = arena.chunkCount - arena.contourStart[cIdx];
        }
        let cIdx = 0;
        for (let sIdx = 0; sIdx < strokeCount; sIdx++) {
          const closed = strokeClosed[sIdx] === 1;
          const cnt = closed ? 2 : 1;
          let folded = false;
          for (let m = 0; m < cnt; m++) {
            const f = arena.contourStart[cIdx + m];
            if (arena.hasCrossings(f, f + arena.contourCount[cIdx + m], f, f + arena.contourCount[cIdx + m], true)) {
              folded = true;
              break;
            }
          }
          if (folded && !drawn?.has(`stroke ${sIdx} folds`)) mendable++;
          const f0 = arena.contourStart[cIdx];
          const e0 = f0 + arena.contourCount[cIdx];
          if (arena.areaOf(f0, e0) > 0) {
            const msg = `stroke ${sIdx} ${closed ? 'outer contour' : 'contour'} runs counter-clockwise`;
            if (!drawn?.has(msg)) mendable++;
          }
          if (closed) {
            const f1 = arena.contourStart[cIdx + 1];
            const e1 = f1 + arena.contourCount[cIdx + 1];
            if (arena.areaOf(f1, e1) < 0 && !drawn?.has(`stroke ${sIdx} counter runs clockwise`)) mendable++;
            if (arena.hasCrossings(f0, e0, f1, e1, false) && !drawn?.has(`stroke ${sIdx} counter crosses its outer contour`)) mendable++;
          }
          cIdx += cnt;
        }

        // 2. Stored quadratic faults (folds, area, crossings not in `drawn`).
        arena.reset();
        for (let k = 0; k < contourCount; k++) {
          const fc = runPlan[k];
          arena.contourStart[k] = arena.chunkCount;
          let ax = sBuf[2 * fc.startIdx];
          let ay = sBuf[2 * fc.startIdx + 1];
          for (let r = 0; r < fc.runs.length; r++) {
            const run = fc.runs[r];
            if (run.isLine) {
              const bx = sBuf[2 * run.toIdx];
              const by = sBuf[2 * run.toIdx + 1];
              arena.pushLine(ax, ay, bx, by);
              ax = bx;
              ay = by;
            } else {
              const pieces = run.pieces;
              const n = pieces.length / 5;
              for (let q = 0; q < n; q++) {
                const p = q * 5;
                const a0 = pieces[p], a1 = pieces[p + 1], qi = pieces[p + 2], b0 = pieces[p + 3], b1 = pieces[p + 4];
                const pax = a1 < 0 ? sBuf[2 * a0] : (sBuf[2 * a0] + sBuf[2 * a1]) / 2;
                const pay = a1 < 0 ? sBuf[2 * a0 + 1] : (sBuf[2 * a0 + 1] + sBuf[2 * a1 + 1]) / 2;
                const qx = sBuf[2 * qi];
                const qy = sBuf[2 * qi + 1];
                const bx = b1 < 0 ? sBuf[2 * b0] : (sBuf[2 * b0] + sBuf[2 * b1]) / 2;
                const by = b1 < 0 ? sBuf[2 * b0 + 1] : (sBuf[2 * b0 + 1] + sBuf[2 * b1 + 1]) / 2;
                arena.pushQuad(pax, pay, qx, qy, bx, by);
              }
              const lastP = (n - 1) * 5;
              const b0 = pieces[lastP + 3], b1 = pieces[lastP + 4];
              ax = b1 < 0 ? sBuf[2 * b0] : (sBuf[2 * b0] + sBuf[2 * b1]) / 2;
              ay = b1 < 0 ? sBuf[2 * b0 + 1] : (sBuf[2 * b0 + 1] + sBuf[2 * b1 + 1]) / 2;
            }
          }
          arena.contourCount[k] = arena.chunkCount - arena.contourStart[k];
        }
        cIdx = 0;
        for (let sIdx = 0; sIdx < strokeCount; sIdx++) {
          const closed = strokeClosed[sIdx] === 1;
          const cnt = closed ? 2 : 1;
          let folded = false;
          for (let m = 0; m < cnt; m++) {
            const f = arena.contourStart[cIdx + m];
            if (arena.hasCrossings(f, f + arena.contourCount[cIdx + m], f, f + arena.contourCount[cIdx + m], true)) {
              folded = true;
              break;
            }
          }
          if (folded && !drawn?.has(`stroke ${sIdx} folds`)) mendable++;
          const f0 = arena.contourStart[cIdx];
          const e0 = f0 + arena.contourCount[cIdx];
          if (arena.areaOf(f0, e0) > 0) {
            const msg = `stroke ${sIdx} ${closed ? 'outer contour' : 'contour'} runs counter-clockwise`;
            if (!drawn?.has(msg)) mendable++;
          }
          if (closed) {
            const f1 = arena.contourStart[cIdx + 1];
            const e1 = f1 + arena.contourCount[cIdx + 1];
            if (arena.areaOf(f1, e1) < 0 && !drawn?.has(`stroke ${sIdx} counter runs clockwise`)) mendable++;
            if (arena.hasCrossings(f0, e0, f1, e1, false) && !drawn?.has(`stroke ${sIdx} counter crosses its outer contour`)) mendable++;
          }
          cIdx += cnt;
        }

        const cEx = cExcessArr[pi];
        const sEx = sExcessArr[pi];
        const maxEx = cEx > sEx ? cEx : sEx;
        if (mendable) {
          faults++;
          penalty += FAULT;
        }
        if (maxEx > 1 || mendable) {
          failing.push({ p: ps[pi], score: (mendable ? 1e3 : 0) + maxEx });
        }
      }

      failing.sort((x, y) => y.score - x.score);
      return { failing, faults, penalty };
    },
  };
}

function chooseFor<M>(b: Bench<unknown, M>, def: GlyphDef<M>, start: readonly Master[], cap: number): { own: Master[]; chosen: Omit<Chosen, 'braces'> } {
  const g = glyphBench(b, def);
  const levels = Object.fromEntries(b.sp.axes.map((a) => [a.tag, [...new Set(b.ms.map((m) => m.user[a.tag]))]]));
  // A letter that changes its form has masters on both sides of the step wherever it has any, so a grid that crosses it holds both.
  if (def.changes && levels[def.changes.axis]) levels[def.changes.axis].push(def.changes.from, def.changes.to);
  const dflt = Object.fromEntries(b.sp.axes.map((a) => [a.tag, a.default]));
  const own = [...start];
  const initialVerdict = judge(b, g, own);
  let state = survey(initialVerdict);
  const before = { excess: initialVerdict.excess, faults: initialVerdict.faults };
  if (!state.failing.length) {
    return { own, chosen: { before, after: ending(initialVerdict) } };
  }

  const fast = createFastJudger(b, g);
  const rank = (s: SurveyState) => s.faults * 1e6 + s.penalty;
  let kept = { n: own.length, state };

  /**
   * The grids that could bring probe p within the policy: first the likeliest, then, should
   * none of them help, the rest, and the likeliest extended across the levels of each axis p
   * holds at its default or moves only to one side of it.
   */
  const candidates = (p: Master): { main: Master[][][]; fallback: () => Master[][] } => {
    const font = g.font(own);
    const have = new Set([...b.ms, ...own].map(keyOf));
    const fresh = (grid: Location[]) => {
      const add = [...new Map(grid.map((l) => master(b.sp, l)).filter((m) => !have.has(keyOf(m))).map((m) => [keyOf(m), m])).values()];
      return add.length && own.length + add.length <= cap ? add : null;
    };
    const cross = (grid: Location[], t: string, vs: number[]) => grid.flatMap((l) => [...new Set(vs)].map((v) => ({ ...l, [t]: v })));
    const fp = font(p.normal);
    const found: { S: string[]; grid: Location[]; add: Master[]; left: number; fixes: boolean }[] = [];
    for (const S of subsets(Object.keys(p.normal))) {
      // The grid S implies, in the probe's orthant: on each of its axes the default, the
      // probe's value, and the shared levels on the probe's side.
      const side = (t: string) => levels[t].filter((v) => Math.sign(v - dflt[t]) === Math.sign(p.user[t] - dflt[t]));
      const grid = S.reduce<Location[]>((locs, t) => cross(locs, t, [dflt[t], p.user[t], ...side(t)]), [{}]);
      const add = fresh(grid);
      if (!add) continue;
      // What S leaves at the probe: its error, less the error at its projection onto S.
      const pS = master(b.sp, Object.fromEntries(S.map((t) => [t, p.user[t]])));
      const fS = font(pS.normal);
      const cS = g.code(pS).v;
      const predicted = Float64Array.from(fp, (x, k) => (k < 2 ? x : x - (fS[k] - cS[k])));
      const left = g.deviation(predicted, p).excess;
      found.push({ S, grid, add, left, fixes: left <= 1 && !interpolated(g, predicted, p) });
    }
    // The cheapest that would fix the probe, then those that would leave the least.
    const fixing = found.filter((c) => c.fixes).sort((x, y) => x.add.length - y.add.length || x.left - y.left);
    const closest = found.toSorted((x, y) => x.left - y.left || x.add.length - y.add.length);
    const ranked = [...new Set([...fixing.slice(0, TRIED / 2), ...closest])];
    // A brace acts on both sides of each axis it holds at the default: a grid corrects the
    // probe's orthant and leaks into the extremes of each axis the probe holds, and into the far
    // side of each axis it moves. So the likeliest are extended across those, an axis at a time
    // and all at once.
    const held = b.sp.axes.map((a) => a.tag).filter((t) => !(t in p.normal));
    const across = (E: string[]) => [...E.map((t) => [t]), ...(E.length > 1 ? [E] : [])];
    const extended = ranked.slice(0, EXTENDED).flatMap((c) => {
      const far = c.S.filter((t) => levels[t].some((v) => Math.sign(v - dflt[t]) === -Math.sign(p.user[t] - dflt[t])));
      return [
        ...across(held).map((E) => fresh(E.reduce((grid, t) => cross(grid, t, levels[t]), c.grid))),
        ...across(far).map((E) => fresh(E.reduce((grid, t) => cross(grid, t, [...levels[t], p.user[t]]), c.grid))),
      ];
    });
    const dedup = (list: (Master[] | null)[], seen: Set<string>): Master[][] => {
      const out: Master[][] = [];
      for (const add of list) {
        if (!add) continue;
        const k = add.map(keyOf).sort().join('|');
        if (seen.has(k)) continue;
        seen.add(k);
        out.push(add);
      }
      return out;
    };
    const seen = new Set<string>();
    const batch0 = dedup(ranked.slice(0, TRIED).map((c) => c.add), seen);
    const batch1 = dedup([...extended, ...ranked.slice(TRIED).map((c) => c.add)], seen);

    // Fallback when main batches stall: combine already-chosen `own` intermediate levels on `c.S`
    // with one-sided/full `held` extensions (and `far`), avoiding opposite-side leaks.
    const fallback = (): Master[][] => {
      const ownSide = (t: string) => {
        const s = Math.sign(p.user[t] - dflt[t]);
        return [...new Set(own.map((m) => m.user[t]).filter((v) => Math.sign(v - dflt[t]) === s && !levels[t].includes(v)))];
      };
      const heldSides = (t: string): number[][] => {
        const pos = levels[t].filter((v) => v > dflt[t]);
        const neg = levels[t].filter((v) => v < dflt[t]);
        return pos.length && neg.length ? [[dflt[t], ...pos], [dflt[t], ...neg], levels[t]] : [levels[t]];
      };
      const side = (t: string) => levels[t].filter((v) => Math.sign(v - dflt[t]) === Math.sign(p.user[t] - dflt[t]));
      const grids: (Master[] | null)[] = [];
      for (const c of ranked.slice(0, TRIED)) {
        const ownAxes = c.S.filter((t) => ownSide(t).length > 0);
        const bases = [
          c.grid,
          ...(ownAxes.length
            ? across(ownAxes).map((O) => O.reduce((g, t) => cross(g, t, [dflt[t], p.user[t], ...side(t), ...ownSide(t)]), c.grid))
            : []),
        ];
        const far = c.S.filter((t) => levels[t].some((v) => Math.sign(v - dflt[t]) === -Math.sign(p.user[t] - dflt[t])));
        for (const base of bases) {
          if (base !== c.grid) grids.push(fresh(base));
          for (const E of across(held)) {
            let gs = [base];
            for (const ht of E) gs = gs.flatMap((g) => heldSides(ht).map((vs) => cross(g, ht, vs)));
            for (const g of gs) {
              grids.push(fresh(g));
              for (const F of across(far)) {
                grids.push(fresh(F.reduce((gg, ft) => cross(gg, ft, [...levels[ft], p.user[ft], ...ownSide(ft)]), g)));
              }
            }
          }
        }
      }
      return dedup(grids, seen).sort((a, b) => a.length - b.length);
    };

    return { main: [batch0, batch1], fallback };
  };

  const minRate = b.sp.axes.length >= 4 ? 0.0005 : GAIN;
  const maxProbes = b.sp.axes.length >= 4 ? 8 : PROBES;

  const tryBatch = (batch: Master[][], tested: Set<string>): boolean => {
    let best: { add: Master[]; state: SurveyState; gain: number } | null = null;
    for (const add of batch) {
      const addKey = add.map(keyOf).sort().join('|');
      if (tested.has(addKey)) continue;
      tested.add(addKey);
      if (best && ((best.state.penalty === 0 && add.length >= best.add.length) || state.penalty / add.length <= best.gain)) continue;
      const minGain = Math.max(minRate * state.penalty, best ? best.gain : 0);
      const pruneLimit = state.penalty - minGain * add.length;
      if (pruneLimit < 0) continue;
      const next = fast.survey([...own, ...add], pruneLimit);
      if (!next) continue;
      const gain = (state.penalty - next.penalty) / add.length;
      if (gain >= minRate * state.penalty && gain > 0 && (!best || gain > best.gain)) best = { add, state: next, gain };
    }
    if (!best) return false;
    own.push(...best.add);
    state = best.state;
    if (rank(state) < rank(kept.state)) kept = { n: own.length, state };
    return true;
  };

  // Each round keeps the grid that removes the most excess and faults per master, over every probe.
  round: while (state.failing.length) {
    const tested = new Set<string>();
    const fallbacks: (() => Master[][])[] = [];
    for (const { p } of state.failing.slice(0, maxProbes)) {
      const { main, fallback } = candidates(p);
      fallbacks.push(fallback);
      for (const batch of main) {
        if (tryBatch(batch, tested)) continue round;
      }
    }
    for (const fallback of fallbacks) {
      const batch = fallback();
      if (batch.length && tryBatch(batch, tested)) continue round;
    }
    break;
  }
  const finalOwn = own.slice(0, kept.n);
  const finalVerdict = judge(b, g, finalOwn);
  return { own: finalOwn, chosen: { before, after: ending(finalVerdict) } };
}

export interface Options {
  /** The most braces one glyph may have in this target's space. */
  cap?: number;
  /** Braces to start from, in user units, by glyph: those chosen so far. */
  from?: Record<string, Location[]>;
  /** The glyphs to judge, by name; by default, every one. */
  only?: ReadonlySet<string>;
  /** Optional precomputed Bench for this target (reused by check/braces.ts workers). */
  bench?: Bench<unknown, any>;
}

/** Per glyph judged, the braces that bring it within the policy and free of faults between masters, and how it ends. */
export function chooseBraces<D, M>(face: Face<D, M>, design: D = face.design, target?: Target, { cap, from = {}, only, bench: prebuilt }: Options = {}): Record<string, Chosen> {
  const limit = cap ?? (face.axes.length >= 4 ? 240 : 48);
  const b = (prebuilt ?? bench(face, design, target)) as Bench<unknown, M>;
  const pinned = Object.keys(b.sp.pin).filter((t) => b.sp.pin[t] !== face.axes.find((a) => a.tag === t)!.default);
  const out: Record<string, Chosen> = {};
  for (const def of face.glyphs as GlyphDef<M>[]) {
    if (only && !only.has(def.name)) continue;
    const start = braces(b.sp, b.ms, from[def.name]);
    const { own, chosen } = chooseFor(b, def, start, limit);
    const user = (m: Master) => Object.fromEntries([...Object.keys(m.normal), ...pinned].map((t) => [t, m.user[t]]));
    out[def.name] = { braces: own.slice(start.length).map(user), ...chosen };
  }
  return out;
}

/** The braces every search starts from: those of the letters that change their form. */
export const seeds = (face: Face<any, any>): Record<string, Location[]> => Object.fromEntries(face.glyphs.filter((g) => g.changes).map((g) => [g.name, changing(face, g)]));

/**
 * A face's braces for all its targets, in user units by glyph, and per target how each glyph
 * ends there, with every brace it gained there. Each target starts from the braces chosen so
 * far; a glyph is judged again in a target only where another's brace projects to a location
 * new to it.
 */
export function chooseAll<D, M>(face: Face<D, M>, design: D = face.design, { cap }: { cap?: number } = {}) {
  const limit = cap ?? (face.axes.length >= 4 ? 240 : 48);
  const targets = Object.entries(face.targets);
  const spaces = new Map(targets.map(([k, t]) => [k, (sp => ({ sp, ms: masters(sp, face.masters) }))(space(face, t))]));
  const all = seeds(face);
  const held = (k: string, glyph: string) => braces(spaces.get(k)!.sp, spaces.get(k)!.ms, all[glyph]).length;
  const chosen = new Map<string, Record<string, Chosen>>(targets.map(([k]) => [k, {}]));
  // Per target, the glyphs to judge there next: at first, every one.
  const pending = new Map<string, Set<string> | undefined>(targets.map(([k]) => [k, undefined]));
  while ([...pending.values()].some((s) => !s || s.size)) {
    for (const [k, target] of targets) {
      const only = pending.get(k);
      if (only && !only.size) continue;
      pending.set(k, new Set());
      for (const [glyph, c] of Object.entries(chooseBraces({ ...face, braces: {} }, design, target, { cap: limit, from: all, only }))) {
        const was = chosen.get(k)![glyph];
        chosen.get(k)![glyph] = { braces: [...(was?.braces ?? []), ...c.braces], before: was?.before ?? c.before, after: c.after };
        if (!c.braces.length) continue;
        const before = targets.map(([o]) => held(o, glyph));
        (all[glyph] ??= []).push(...c.braces);
        targets.forEach(([o], i) => o !== k && held(o, glyph) > before[i] && pending.get(o)?.add(glyph));
      }
    }
  }
  return { braces: all, chosen };
}
