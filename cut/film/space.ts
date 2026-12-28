// The little geometry the film needs: vectors, the camera's matrix, and the smooth curves the forms are cut from.

export type V3 = [number, number, number];

export const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const sub = (a: V3, b: V3): V3 => add(a, b, -1);
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (a: V3): V3 => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** Column-major, as WebGL reads it. */
export type M4 = Float32Array;
export function times(a: M4, b: M4): M4 {
  const m = new Float32Array(16);
  for (let c = 0; c < 4; c++)
    for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) m[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
  return m;
}

/** Where the picture is taken from. `lens` is the angle the picture's height takes in, in degrees; `slide` moves the
    picture on the plate without turning the camera, as a view camera does, in halves of the frame. */
export type Camera = { eye: V3; at: V3; up: V3; lens: number; slide?: [number, number] };

/** The camera's own directions: back toward us, to the right, and up. */
export function frameOf({ eye, at, up }: Pick<Camera, "eye" | "at" | "up">): [V3, V3, V3] {
  const z = unit(sub(eye, at));
  const x = unit(cross(up, z));
  return [z, x, cross(z, x)];
}
function look(eye: V3, at: V3, up: V3): M4 {
  const [z, x, y] = frameOf({ eye, at, up });
  return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1]);
}

export function view({ eye, at, up, lens, slide = [0, 0] }: Camera, aspect: number): M4 {
  const far = Math.hypot(...sub(eye, at));
  const [n, f] = [far * 0.05, far * 12];
  const k = 1 / Math.tan((lens * Math.PI) / 360);
  const lensed = new Float32Array([k / aspect, 0, 0, 0, 0, k, 0, 0, -slide[0], -slide[1], (f + n) / (n - f), -1, 0, 0, (2 * f * n) / (n - f), 0]);
  return times(lensed, look(eye, at, up));
}

/** The light's own view: parallel rays along `from`, taking in a ball of `radius` round `at`. */
export function rays(from: V3, at: V3, radius: number): M4 {
  const up: V3 = Math.abs(from[2]) > 0.9 ? [0, 1, 0] : [0, 0, 1];
  const k = 1 / radius;
  const flat = new Float32Array([k, 0, 0, 0, 0, k, 0, 0, 0, 0, -k / 2, 0, 0, 0, -1, 1]);
  return times(flat, look(add(at, unit(from), radius), at, up));
}

/** A smooth curve through points of rising `x` (a natural cubic spline), held level past its ends. */
export function curve(points: readonly (readonly [number, number])[]): (x: number) => number {
  const n = points.length;
  const h = Array.from({ length: n - 1 }, (_, i) => points[i + 1][0] - points[i][0]);
  const m = new Float64Array(n);
  const c = new Float64Array(n);
  const d = new Float64Array(n);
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

/** Repeatable chance: the same film every time. */
export function chance(seed: number): () => number {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The sky, laid out from a strip of cloth: `from` is the place on it right above us. There it is as it was hung,
    `near` times `rate` as large; farther off each step along it is longer than the last, and it grows as broad, so that a
    fold is as wide to the eye all the way out; but not as high (`flat`), so that it comes down to a level line. */
export const FAR = { near: 60, from: 40, rate: 0.0172, flat: 0.3 };

/** One direction turned toward another. */
export function swing(a: V3, b: V3, t: number): V3 {
  const angle = Math.acos(clamp(dot(a, b), -1, 1));
  if (angle < 1e-4) return b;
  const [p, q] = [Math.sin((1 - t) * angle) / Math.sin(angle), Math.sin(t * angle) / Math.sin(angle)];
  return [a[0] * p + b[0] * q, a[1] * p + b[1] * q, a[2] * p + b[2] * q];
}
