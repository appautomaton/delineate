/**
 * Cubic-to-quadratic approximation: a faithful port of fontTools.cu2qu.cu2qu.
 *
 * API: curveToQuadratic(curve, maxErr, allQuadratic = true) and
 * curvesToQuadratic(curves, maxErrors, allQuadratic = true) port curve_to_quadratic and
 * curves_to_quadratic. A cubic is [p0, c1, c2, p3]; a result is the spline [p0, q1..qn, p3] whose
 * consecutive off-curve points imply on-curve midpoints, or with allQuadratic false a single
 * quadratic (3 points) or the cubic itself (4 points). curvesToQuadratic cycles across curves
 * until one n fits all, so the splines are point-compatible. Throws when no n up to 100 fits.
 * Contract: the same floating-point operation order as fontTools, points matching it to ~1e-12.
 */

import type { Point, QuadContour } from '../sfnt/types.ts';

export type Cubic = readonly [Point, Point, Point, Point];

const MAX_N = 100;
const STRIDE = MAX_N + 2;

// Module-level scratch buffers so candidate testing allocates zero heap objects.
const splitX = new Float64Array(MAX_N * 4);
const splitY = new Float64Array(MAX_N * 4);
const candX = new Float64Array(STRIDE);
const candY = new Float64Array(STRIDE);
let winX = new Float64Array(128 * STRIDE);
let winY = new Float64Array(128 * STRIDE);
let winLen = new Int32Array(128);

function ensureWinCapacity(count: number): void {
  if (count <= winLen.length) return;
  let cap = winLen.length * 2;
  while (cap < count) cap *= 2;
  winX = new Float64Array(cap * STRIDE);
  winY = new Float64Array(cap * STRIDE);
  winLen = new Int32Array(cap);
}

/** Dot product, snapped to 0 below 1e-15 as fontTools does for perpendicular vectors. */
function dot(x1: number, y1: number, x2: number, y2: number): number {
  const result = x1 * x2 + y1 * y2;
  return Math.abs(result) < 1e-15 ? 0 : result;
}

function splitTwoInto(
  p0x: number, p0y: number,
  p1x: number, p1y: number,
  p2x: number, p2y: number,
  p3x: number, p3y: number,
  dst: number,
): void {
  const midX = (p0x + (p1x + p2x) * 3 + p3x) * 0.125;
  const midY = (p0y + (p1y + p2y) * 3 + p3y) * 0.125;
  const deriv3X = (p3x + p2x - p1x - p0x) * 0.125;
  const deriv3Y = (p3y + p2y - p1y - p0y) * 0.125;
  splitX[dst] = p0x;
  splitY[dst] = p0y;
  splitX[dst + 1] = (p0x + p1x) * 0.5;
  splitY[dst + 1] = (p0y + p1y) * 0.5;
  splitX[dst + 2] = midX - deriv3X;
  splitY[dst + 2] = midY - deriv3Y;
  splitX[dst + 3] = midX;
  splitY[dst + 3] = midY;
  splitX[dst + 4] = midX;
  splitY[dst + 4] = midY;
  splitX[dst + 5] = midX + deriv3X;
  splitY[dst + 5] = midY + deriv3Y;
  splitX[dst + 6] = (p2x + p3x) * 0.5;
  splitY[dst + 6] = (p2y + p3y) * 0.5;
  splitX[dst + 7] = p3x;
  splitY[dst + 7] = p3y;
}

function splitThreeInto(
  p0x: number, p0y: number,
  p1x: number, p1y: number,
  p2x: number, p2y: number,
  p3x: number, p3y: number,
  dst: number,
): void {
  const k = 1 / 27;
  const mid1X = (p0x * 8 + p1x * 12 + p2x * 6 + p3x) * k;
  const mid1Y = (p0y * 8 + p1y * 12 + p2y * 6 + p3y) * k;
  const deriv1X = (p3x + p2x * 3 - p0x * 4) * k;
  const deriv1Y = (p3y + p2y * 3 - p0y * 4) * k;
  const mid2X = (p0x + p1x * 6 + p2x * 12 + p3x * 8) * k;
  const mid2Y = (p0y + p1y * 6 + p2y * 12 + p3y * 8) * k;
  const deriv2X = (p3x * 4 - p1x * 3 - p0x) * k;
  const deriv2Y = (p3y * 4 - p1y * 3 - p0y) * k;

  splitX[dst] = p0x;
  splitY[dst] = p0y;
  splitX[dst + 1] = (p0x * 2 + p1x) / 3;
  splitY[dst + 1] = (p0y * 2 + p1y) / 3;
  splitX[dst + 2] = mid1X - deriv1X;
  splitY[dst + 2] = mid1Y - deriv1Y;
  splitX[dst + 3] = mid1X;
  splitY[dst + 3] = mid1Y;

  splitX[dst + 4] = mid1X;
  splitY[dst + 4] = mid1Y;
  splitX[dst + 5] = mid1X + deriv1X;
  splitY[dst + 5] = mid1Y + deriv1Y;
  splitX[dst + 6] = mid2X - deriv2X;
  splitY[dst + 6] = mid2Y - deriv2Y;
  splitX[dst + 7] = mid2X;
  splitY[dst + 7] = mid2Y;

  splitX[dst + 8] = mid2X;
  splitY[dst + 8] = mid2Y;
  splitX[dst + 9] = mid2X + deriv2X;
  splitY[dst + 9] = mid2Y + deriv2Y;
  splitX[dst + 10] = (p2x + p3x * 2) / 3;
  splitY[dst + 10] = (p2y + p3y * 2) / 3;
  splitX[dst + 11] = p3x;
  splitY[dst + 11] = p3y;
}

function splitCubicIntoN(
  p0x: number, p0y: number,
  p1x: number, p1y: number,
  p2x: number, p2y: number,
  p3x: number, p3y: number,
  n: number,
): void {
  if (n === 2) {
    splitTwoInto(p0x, p0y, p1x, p1y, p2x, p2y, p3x, p3y, 0);
    return;
  }
  if (n === 3) {
    splitThreeInto(p0x, p0y, p1x, p1y, p2x, p2y, p3x, p3y, 0);
    return;
  }
  if (n === 4) {
    const midX = (p0x + (p1x + p2x) * 3 + p3x) * 0.125;
    const midY = (p0y + (p1y + p2y) * 3 + p3y) * 0.125;
    const deriv3X = (p3x + p2x - p1x - p0x) * 0.125;
    const deriv3Y = (p3y + p2y - p1y - p0y) * 0.125;
    splitTwoInto(p0x, p0y, (p0x + p1x) * 0.5, (p0y + p1y) * 0.5, midX - deriv3X, midY - deriv3Y, midX, midY, 0);
    splitTwoInto(midX, midY, midX + deriv3X, midY + deriv3Y, (p2x + p3x) * 0.5, (p2y + p3y) * 0.5, p3x, p3y, 8);
    return;
  }
  if (n === 6) {
    const midX = (p0x + (p1x + p2x) * 3 + p3x) * 0.125;
    const midY = (p0y + (p1y + p2y) * 3 + p3y) * 0.125;
    const deriv3X = (p3x + p2x - p1x - p0x) * 0.125;
    const deriv3Y = (p3y + p2y - p1y - p0y) * 0.125;
    splitThreeInto(p0x, p0y, (p0x + p1x) * 0.5, (p0y + p1y) * 0.5, midX - deriv3X, midY - deriv3Y, midX, midY, 0);
    splitThreeInto(midX, midY, midX + deriv3X, midY + deriv3Y, (p2x + p3x) * 0.5, (p2y + p3y) * 0.5, p3x, p3y, 12);
    return;
  }
  const cx = (p1x - p0x) * 3;
  const cy = (p1y - p0y) * 3;
  const bx = (p2x - p1x) * 3 - cx;
  const by = (p2y - p1y) * 3 - cy;
  const dx = p0x;
  const dy = p0y;
  const ax = p3x - dx - cx - bx;
  const ay = p3y - dy - cy - by;

  const dt = 1 / n;
  const delta2 = dt * dt;
  const delta3 = dt * delta2;
  for (let i = 0; i < n; i++) {
    const t1 = i * dt;
    const t1_2 = t1 * t1;
    const a1x = ax * delta3;
    const a1y = ay * delta3;
    const b1x = (ax * 3 * t1 + bx) * delta2;
    const b1y = (ay * 3 * t1 + by) * delta2;
    const c1x = (bx * 2 * t1 + cx + ax * 3 * t1_2) * dt;
    const c1y = (by * 2 * t1 + cy + ay * 3 * t1_2) * dt;
    const d1x = ax * t1 * t1_2 + bx * t1_2 + cx * t1 + dx;
    const d1y = ay * t1 * t1_2 + by * t1_2 + cy * t1 + dy;
    const off = i * 4;
    const _2x = c1x / 3 + d1x;
    const _2y = c1y / 3 + d1y;
    const _3x = (b1x + c1x) / 3 + _2x;
    const _3y = (b1y + c1y) / 3 + _2y;
    const _4x = a1x + d1x + c1x + b1x;
    const _4y = a1y + d1y + c1y + b1y;
    splitX[off] = d1x;
    splitY[off] = d1y;
    splitX[off + 1] = _2x;
    splitY[off + 1] = _2y;
    splitX[off + 2] = _3x;
    splitY[off + 2] = _3y;
    splitX[off + 3] = _4x;
    splitY[off + 3] = _4y;
  }
}

/** Whether a cubic lies within `tolerance` of the origin, checking only its interior. */
function cubicFarthestFitInside(
  p0x: number, p0y: number,
  p1x: number, p1y: number,
  p2x: number, p2y: number,
  p3x: number, p3y: number,
  tolerance: number,
): boolean {
  if (Math.sqrt(p2x * p2x + p2y * p2y) <= tolerance && Math.sqrt(p1x * p1x + p1y * p1y) <= tolerance) return true;
  const midX = (p0x + (p1x + p2x) * 3 + p3x) * 0.125;
  const midY = (p0y + (p1y + p2y) * 3 + p3y) * 0.125;
  if (Math.sqrt(midX * midX + midY * midY) > tolerance) return false;
  const deriv3X = (p3x + p2x - p1x - p0x) * 0.125;
  const deriv3Y = (p3y + p2y - p1y - p0y) * 0.125;
  return (
    cubicFarthestFitInside(p0x, p0y, (p0x + p1x) * 0.5, (p0y + p1y) * 0.5, midX - deriv3X, midY - deriv3Y, midX, midY, tolerance) &&
    cubicFarthestFitInside(midX, midY, midX + deriv3X, midY + deriv3Y, (p2x + p3x) * 0.5, (p2y + p3y) * 0.5, p3x, p3y, tolerance)
  );
}

/** Writes candidate spline into `outX/outY` at `outOff` and returns point count, or 0 if not within tolerance. */
function cubicApproxSplineInto(
  cubic: Cubic,
  n: number,
  tolerance: number,
  allQuadratic: boolean,
  outX: Float64Array,
  outY: Float64Array,
  outOff: number,
): number {
  const p0 = cubic[0];
  const p1 = cubic[1];
  const p2 = cubic[2];
  const p3 = cubic[3];

  if (n === 1) {
    const abX = p1.x - p0.x;
    const abY = p1.y - p0.y;
    const cdX = p3.x - p2.x;
    const cdY = p3.y - p2.y;
    const px = -abY;
    const py = abX;
    const denominator = dot(px, py, cdX, cdY);
    let q1x: number;
    let q1y: number;
    if (denominator === 0) {
      if (p1.x === p2.x && p1.y === p2.y && ((p0.x === p1.x && p0.y === p1.y) || (p2.x === p3.x && p2.y === p3.y))) {
        q1x = p1.x;
        q1y = p1.y;
      } else {
        return 0;
      }
    } else {
      const h = dot(px, py, p0.x - p2.x, p0.y - p2.y) / denominator;
      q1x = p2.x + cdX * h;
      q1y = p2.y + cdY * h;
    }
    const c1x = p0.x + (q1x - p0.x) * (2 / 3);
    const c1y = p0.y + (q1y - p0.y) * (2 / 3);
    const c2x = p3.x + (q1x - p3.x) * (2 / 3);
    const c2y = p3.y + (q1y - p3.y) * (2 / 3);
    if (!cubicFarthestFitInside(0, 0, c1x - p1.x, c1y - p1.y, c2x - p2.x, c2y - p2.y, 0, 0, tolerance)) return 0;
    outX[outOff] = p0.x;
    outY[outOff] = p0.y;
    outX[outOff + 1] = q1x;
    outY[outOff + 1] = q1y;
    outX[outOff + 2] = p3.x;
    outY[outOff + 2] = p3.y;
    return 3;
  }

  if (n === 2 && !allQuadratic) {
    outX[outOff] = p0.x;
    outY[outOff] = p0.y;
    outX[outOff + 1] = p1.x;
    outY[outOff + 1] = p1.y;
    outX[outOff + 2] = p2.x;
    outY[outOff + 2] = p2.y;
    outX[outOff + 3] = p3.x;
    outY[outOff + 3] = p3.y;
    return 4;
  }

  splitCubicIntoN(p0.x, p0.y, p1.x, p1.y, p2.x, p2.y, p3.x, p3.y, n);

  const s0x = splitX[0];
  const s0y = splitY[0];
  const s1x = splitX[1];
  const s1y = splitY[1];
  const s2x = splitX[2];
  const s2y = splitY[2];
  const s3x = splitX[3];
  const s3y = splitY[3];

  const _p1x0 = s0x + (s1x - s0x) * 1.5;
  const _p1y0 = s0y + (s1y - s0y) * 1.5;
  const _p2x0 = s3x + (s2x - s3x) * 1.5;
  const _p2y0 = s3y + (s2y - s3y) * 1.5;
  let nextQ1x = _p1x0 + (_p2x0 - _p1x0) * 0;
  let nextQ1y = _p1y0 + (_p2y0 - _p1y0) * 0;
  let q2x = p0.x;
  let q2y = p0.y;
  let d1x = 0;
  let d1y = 0;
  let c1x = s1x;
  let c1y = s1y;
  let c2x = s2x;
  let c2y = s2y;
  let c3x = s3x;
  let c3y = s3y;

  outX[outOff] = p0.x;
  outY[outOff] = p0.y;
  outX[outOff + 1] = nextQ1x;
  outY[outOff + 1] = nextQ1y;

  for (let i = 1; i <= n; i++) {
    const q0x = q2x;
    const q0y = q2y;
    const q1x = nextQ1x;
    const q1y = nextQ1y;
    const curC1x = c1x;
    const curC1y = c1y;
    const curC2x = c2x;
    const curC2y = c2y;
    const curC3x = c3x;
    const curC3y = c3y;

    if (i < n) {
      const off = i * 4;
      const np0x = splitX[off];
      const np0y = splitY[off];
      c1x = splitX[off + 1];
      c1y = splitY[off + 1];
      c2x = splitX[off + 2];
      c2y = splitY[off + 2];
      c3x = splitX[off + 3];
      c3y = splitY[off + 3];
      const _p1x = np0x + (c1x - np0x) * 1.5;
      const _p1y = np0y + (c1y - np0y) * 1.5;
      const _p2x = c3x + (c2x - c3x) * 1.5;
      const _p2y = c3y + (c2y - c3y) * 1.5;
      const t = i / (n - 1);
      nextQ1x = _p1x + (_p2x - _p1x) * t;
      nextQ1y = _p1y + (_p2y - _p1y) * t;
      outX[outOff + 1 + i] = nextQ1x;
      outY[outOff + 1 + i] = nextQ1y;
      q2x = (q1x + nextQ1x) * 0.5;
      q2y = (q1y + nextQ1y) * 0.5;
    } else {
      q2x = curC3x;
      q2y = curC3y;
    }

    const d0x = d1x;
    const d0y = d1y;
    d1x = q2x - curC3x;
    d1y = q2y - curC3y;
    if (
      Math.sqrt(d1x * d1x + d1y * d1y) > tolerance ||
      !cubicFarthestFitInside(
        d0x, d0y,
        q0x + (q1x - q0x) * (2 / 3) - curC1x,
        q0y + (q1y - q0y) * (2 / 3) - curC1y,
        q2x + (q1x - q2x) * (2 / 3) - curC2x,
        q2y + (q1y - q2y) * (2 / 3) - curC2y,
        d1x, d1y,
        tolerance,
      )
    ) {
      return 0;
    }
  }
  outX[outOff + n + 1] = p3.x;
  outY[outOff + n + 1] = p3.y;
  return n + 2;
}

export function curveToQuadratic(curve: Cubic, maxErr: number, allQuadratic = true): Point[] {
  for (let n = 1; n <= MAX_N; n++) {
    const len = cubicApproxSplineInto(curve, n, maxErr, allQuadratic, candX, candY, 0);
    if (len > 0) {
      const out = new Array<Point>(len);
      for (let k = 0; k < len; k++) out[k] = { x: candX[k], y: candY[k] };
      return out;
    }
  }
  throw new Error(`cu2qu: no approximation within ${maxErr} found for ${JSON.stringify(curve)}`);
}

function solveCurvesIntoWin(curves: readonly Cubic[], maxErrors: readonly number[], allQuadratic = true): void {
  const count = curves.length;
  ensureWinCapacity(count);
  let lastI = 0;
  let i = 0;
  let n = 1;
  for (;;) {
    const len = cubicApproxSplineInto(curves[i], n, maxErrors[i], allQuadratic, winX, winY, i * STRIDE);
    if (len === 0) {
      if (n === MAX_N) break;
      n++;
      lastI = i;
      continue;
    }
    winLen[i] = len;
    i = (i + 1) % count;
    if (i === lastI) return;
  }
  throw new Error(`cu2qu: no compatible approximation found for ${JSON.stringify(curves)}`);
}

export function curvesToQuadratic(curves: readonly Cubic[], maxErrors: readonly number[], allQuadratic = true): Point[][] {
  if (maxErrors.length !== curves.length) throw new Error('maxErrors must match the number of curves');
  if (curves.length === 0) return [];
  solveCurvesIntoWin(curves, maxErrors, allQuadratic);
  const out = new Array<Point[]>(curves.length);
  for (let m = 0; m < curves.length; m++) {
    const len = winLen[m];
    const off = m * STRIDE;
    const pts = new Array<Point>(len);
    for (let k = 0; k < len; k++) pts[k] = { x: winX[off + k], y: winY[off + k] };
    out[m] = pts;
  }
  return out;
}

/** Fast path for convert.ts: appends only the interior off-curve points directly to each master contour. */
export function appendCurvesOffPoints(curves: readonly Cubic[], maxErrors: readonly number[], quads: QuadContour[]): void {
  if (maxErrors.length !== curves.length) throw new Error('maxErrors must match the number of curves');
  if (curves.length === 0) return;
  solveCurvesIntoWin(curves, maxErrors, true);
  for (let m = 0; m < curves.length; m++) {
    const end = winLen[m] - 1;
    const off = m * STRIDE;
    const q = quads[m];
    for (let k = 1; k < end; k++) q.push({ x: winX[off + k], y: winY[off + k], on: false });
  }
}
