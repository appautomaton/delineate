// Solids from surfaces: every thing in the cabinet is a few sheets of points, each sheet one function of (u, v).

import { FLOATS } from "./gl.ts";

export type V3 = [number, number, number];

export const clamp = (v: number, lo = 0, hi = 1): number => Math.min(hi, Math.max(lo, v));
export const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
export const smooth = (a: number, b: number, v: number): number => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const unit = (v: V3): V3 => {
  const l = Math.hypot(...v) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];

/** Random numbers that are the same each time. */
export function dice(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Sheet = {
  part?: number;
  spare?: number;
  /** Turns the sheet's face over, where (u, v) runs the other way round. */
  flip?: boolean;
};

export class Solid {
  readonly #v: number[] = [];
  readonly #i: number[] = [];

  point(p: V3, n: V3, u: number, v: number, part: number, spare: number): number {
    this.#v.push(...p, ...n, u, v, part, spare);
    return this.#v.length / FLOATS - 1;
  }

  /** A sheet of nu by nv cells over the unit square, its normals taken from the surface itself. */
  sheet(nu: number, nv: number, at: (u: number, v: number) => V3, { part = 0, spare = 0, flip = false }: Sheet = {}): this {
    const first = this.#v.length / FLOATS;
    const h = 1e-3;
    for (let j = 0; j <= nv; j++) {
      for (let i = 0; i <= nu; i++) {
        const u = i / nu, v = j / nv;
        const p = at(u, v);
        // At a pole one of the tangents vanishes; a step inward finds it.
        const uu = clamp(u, h, 1 - h), vv = clamp(v, 4 * h, 1 - 4 * h);
        const du = add(at(uu + h, vv), at(uu - h, vv), -1), dv = add(at(uu, vv + h), at(uu, vv - h), -1);
        const n = unit(flip ? cross(dv, du) : cross(du, dv));
        this.point(p, n, u, v, part, spare);
      }
    }
    for (let j = 0; j < nv; j++) {
      for (let i = 0; i < nu; i++) {
        const a = first + j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1;
        this.#i.push(a, b, d, a, d, c);
      }
    }
    return this;
  }

  /** A profile of [radius, height] turned about the y axis. */
  lathe(profile: Array<[number, number]>, round: number, options: Sheet = {}): this {
    const n = profile.length - 1;
    const at = (v: number): [number, number] => {
      const k = Math.min(n - 1, Math.floor(v * n)), t = v * n - k;
      return [mix(profile[k][0], profile[k + 1][0], t), mix(profile[k][1], profile[k + 1][1], t)];
    };
    return this.sheet(round, n, (u, v) => {
      const [r, y] = at(v), a = u * Math.PI * 2;
      return [r * Math.sin(a), y, r * Math.cos(a)];
    }, options);
  }

  /** A tube along a line of points, its radius given at each. */
  tube(line: V3[], radius: (t: number) => number, round: number, options: Sheet = {}): this {
    const n = line.length - 1;
    const along = (t: number): V3 => {
      const k = Math.min(n - 1, Math.floor(clamp(t) * n)), f = clamp(t) * n - k;
      return [mix(line[k][0], line[k + 1][0], f), mix(line[k][1], line[k + 1][1], f), mix(line[k][2], line[k + 1][2], f)];
    };
    const frames = line.map((_, k) => {
      const d = unit(add(line[Math.min(n, k + 1)], line[Math.max(0, k - 1)], -1));
      const side = unit(cross(d, Math.abs(d[2]) > 0.9 ? [0, 1, 0] : [0, 0, 1]));
      return [side, cross(side, d)] as const;
    });
    return this.sheet(round, n, (u, v) => {
      const k = Math.min(n, Math.round(clamp(v) * n)), [a, b] = frames[k];
      const r = radius(clamp(v)), c = Math.cos(u * Math.PI * 2) * r, s = Math.sin(u * Math.PI * 2) * r, p = along(v);
      return [p[0] + a[0] * c + b[0] * s, p[1] + a[1] * c + b[1] * s, p[2] + a[2] * c + b[2] * s];
    }, options);
  }

  /** A box with softened edges, from its middle and half its sides. */
  box([x, y, z]: V3, [a, b, c]: V3, r: number, options: Sheet = {}): this {
    const faces: Array<[V3, V3, V3]> = [
      [[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 1, 0], [0, 0, -1]], [[0, 0, -1], [0, 1, 0], [1, 0, 0]],
      [[0, 0, 1], [0, 1, 0], [-1, 0, 0]], [[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[1, 0, 0], [0, 0, 1], [0, -1, 0]],
    ];
    const half: V3 = [a, b, c];
    faces.forEach(([right, up, out], face) => {
      const first = this.#v.length / FLOATS, steps = [-1, -0.94, -0.72, 0.72, 0.94, 1];
      const reach = (d: V3) => Math.abs(d[0] * half[0] + d[1] * half[1] + d[2] * half[2]);
      const [ru, rv] = [reach(right), reach(up)];
      const ease = (s: number, by: number) => {
        // The outer steps lie on the round of the edge, the inner ones where the flat begins.
        const inner = by - r, m = Math.abs(s);
        return Math.sign(s) * (m >= 1 ? inner + r * Math.SQRT1_2 : m > 0.9 ? inner + r * 0.38 : inner);
      };
      for (const sv of steps) for (const su of steps) {
        const pu = ease(su, ru), pv = ease(sv, rv);
        const p0: V3 = add(add([0, 0, 0], right, pu), add([0, 0, 0], up, pv));
        const q = add(p0, out, reach(out) - r);
        const inner: V3 = [clamp(q[0], -half[0] + r, half[0] - r), clamp(q[1], -half[1] + r, half[1] - r), clamp(q[2], -half[2] + r, half[2] - r)];
        const n = unit(add(add(q, inner, -1), out, r * 0.7 + 1e-6));
        const p = add(inner, n, r);
        this.point([p[0] + x, p[1] + y, p[2] + z], n, (pu / ru) * 0.5 + 0.5, (pv / rv) * 0.5 + 0.5, options.part ?? 0, (options.spare ?? 0) + face);
      }
      for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) {
        const k = first + j * 6 + i;
        this.#i.push(k, k + 1, k + 7, k, k + 7, k + 6);
      }
    });
    return this;
  }

  mesh(): { vertices: Float32Array; indices: Uint32Array } {
    return { vertices: new Float32Array(this.#v), indices: new Uint32Array(this.#i) };
  }
}
