// The geometry the flood and what comes after it need: vectors, one camera, and curves with weight.

export type V3 = [number, number, number];
export const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

/** `lens` is the angle the picture's height takes in, in degrees; `roll` tips the camera over, in degrees. */
export type Camera = { eye: V3; at: V3; lens: number; roll?: number; near: number; far: number };
/** The camera's matrix (column-major), its own directions, and how long its lens is in halves of the picture's height. */
export type View = { matrix: Float32Array; eye: V3; x: V3; y: V3; z: V3; long: number };
export function view({ eye, at, lens, roll = 0, near: n, far: f }: Camera, aspect: number, [sx, sy]: [number, number], [w, h]: [number, number]): View {
  const z = unit(add(eye, at, -1)), side = unit(cross([0, 1, 0], z)), up = cross(z, side), a = (roll * Math.PI) / 180;
  const x = add([side[0] * Math.cos(a), side[1] * Math.cos(a), side[2] * Math.cos(a)], up, Math.sin(a)), y = cross(z, x);
  const long = 1 / Math.tan((lens * Math.PI) / 360), m = new Float32Array(16);
  const rows = [[...x, -dot(x, eye)], [...y, -dot(y, eye)], [...z, -dot(z, eye)]];
  const dx = (2 * sx) / w, dy = (2 * sy) / h;
  for (let c = 0; c < 4; c++) {
    m[c * 4] = (long / aspect) * rows[0][c] - dx * rows[2][c];
    m[c * 4 + 1] = long * rows[1][c] - dy * rows[2][c];
    m[c * 4 + 2] = ((f + n) / (n - f)) * rows[2][c] + (c === 3 ? (2 * f * n) / (n - f) : 0);
    m[c * 4 + 3] = -rows[2][c];
  }
  return { matrix: m, eye, x, y, z, long };
}

/** A smooth curve through points of rising x (a natural cubic spline), level past its ends. */
export function curve(points: readonly (readonly [number, number])[]): (x: number) => number {
  const n = points.length, h = Array.from({ length: n - 1 }, (_, i) => points[i + 1][0] - points[i][0]);
  const [m, c, d] = [new Float64Array(n), new Float64Array(n), new Float64Array(n)];
  for (let i = 1; i < n - 1; i++) {
    const rhs = 6 * ((points[i + 1][1] - points[i][1]) / h[i] - (points[i][1] - points[i - 1][1]) / h[i - 1]);
    const den = 2 * (h[i - 1] + h[i]) - h[i - 1] * c[i - 1];
    c[i] = h[i] / den;
    d[i] = (rhs - h[i - 1] * d[i - 1]) / den;
  }
  for (let i = n - 2; i > 0; i--) m[i] = d[i] - c[i] * m[i + 1];
  return (x) => {
    if (x <= points[0][0]) return points[0][1];
    if (x >= points[n - 1][0]) return points[n - 1][1];
    let i = 0;
    while (x > points[i + 1][0]) i++;
    const [a, b] = [points[i + 1][0] - x, x - points[i][0]];
    return (m[i] * a ** 3 + m[i + 1] * b ** 3) / (6 * h[i]) + (points[i][1] / h[i] - (m[i] * h[i]) / 6) * a + (points[i + 1][1] / h[i] - (m[i + 1] * h[i]) / 6) * b;
  };
}
/** A curve that never swings past its points: where they are level, it is level. */
export function level(points: readonly (readonly [number, number])[]): (x: number) => number {
  const n = points.length, rise = points.slice(1).map((p, i) => (p[1] - points[i][1]) / (p[0] - points[i][0]));
  const m = points.map((_, i) => (i === 0 || i === n - 1 || rise[i - 1] * rise[i] <= 0 ? 0 : (2 * rise[i - 1] * rise[i]) / (rise[i - 1] + rise[i])));
  return (x) => {
    if (x <= points[0][0]) return points[0][1];
    if (x >= points[n - 1][0]) return points[n - 1][1];
    let i = 0;
    while (x > points[i + 1][0]) i++;
    const h = points[i + 1][0] - points[i][0], t = (x - points[i][0]) / h, [a, b] = [points[i][1], points[i + 1][1]];
    return a * (1 + 2 * t) * (1 - t) ** 2 + b * t * t * (3 - 2 * t) + h * (m[i] * t * (1 - t) ** 2 - m[i + 1] * t * t * (1 - t));
  };
}
/** The same as `curve`, for a thing that goes from an arm's length to the size of a galaxy: each step of the curve is a multiple of
    the last one, and it may cross zero. */
export function reach(points: readonly (readonly [number, number])[]): (x: number) => number {
  const f = curve(points.map(([x, y]) => [x, Math.asinh(y)] as const));
  return (x) => Math.sinh(f(x));
}

/** Repeatable chance: the same film every time. */
export function chance(seed: number): () => number {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
