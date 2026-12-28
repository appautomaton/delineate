// The cloth. A net of threads that will bend and shear but hardly stretch, moved by its own weight and by what
// strikes it, and stopped by what lies under it (extended position-based dynamics, one pass to each small step:
// Macklin et al., "Small Steps in Physics Simulation", 2019). Centimetres, grams of nothing, seconds.
//
// A cloth is settled coarse first, then refined: the great folds find their place while the net is wide, and the small
// ones grow within them.

import type { Relief } from "./head.ts";
import type { V3 } from "../film/space.ts";

export type Make = {
  /** How far each kind of thread gives: along itself, across the weave's squares, and in bending. 0 is iron. */
  stretch: number;
  shear: number;
  bend: number;
  /** How much its threads rub on each other: of the difference in speed between neighbours, the share lost in a step. */
  rub?: number;
};

export type Air = {
  gravity: V3;
  /** What share of its speed is left after a second. */
  keep: number;
  /** What lies under the cloth, how thick the cloth is on it, and how it holds: by friction, and as wet linen does. */
  under?: Relief;
  /** How far what lies under has risen since it was taken down. */
  raised?: number;
  /** The flat ground behind it all, if there is one; the cloth slides on it. */
  floor?: number;
  thick?: number;
  grip?: number;
  cling?: number;
  reach?: number;
  /** Where it is wet, node by node, 0 to 1; without this, everywhere. */
  wet?: Float32Array;
  /** A push on each node, added to gravity: (x, y, z, node) to an acceleration. */
  push?: (p: V3, out: V3, i: number, j: number) => void;
};

export class Cloth {
  cols: number;
  rows: number;
  /** The rest length between neighbours. */
  gap: number;
  at: Float32Array;
  speed: Float32Array;
  /** 1 where a node is free, 0 where it is held. */
  free: Float32Array;
  make: Make;
  #was: Float32Array;
  #turn = 0;

  constructor(cols: number, rows: number, gap: number, place: (u: number, v: number) => V3, make: Make) {
    this.cols = cols;
    this.rows = rows;
    this.gap = gap;
    this.make = make;
    this.at = new Float32Array(cols * rows * 3);
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) this.at.set(place(i / (cols - 1), j / (rows - 1)), (j * cols + i) * 3);
    this.speed = new Float32Array(this.at.length);
    this.#was = new Float32Array(this.at.length);
    this.free = new Float32Array(cols * rows).fill(1);
  }

  /** The same cloth with a net twice as fine, each new node on the smooth surface through the old. */
  refined(): Cloth {
    const { cols, rows, at } = this;
    const [c, r] = [cols * 2 - 1, rows * 2 - 1];
    const pull = (src: Float32Array, w: number, h: number, stride: number, step: number, out: Float32Array, k: (i: number, j: number) => number) => {
      for (let j = 0; j < h; j++)
        for (let i = 0; i < w; i++)
          for (let a = 0; a < 3; a++) {
            const s = (n: number) => src[(j * stride + Math.min(w - 1, Math.max(0, n)) * step) * 3 + a];
            out[k(i * 2, j) + a] = s(i);
            if (i < w - 1) out[k(i * 2 + 1, j) + a] = (9 * (s(i) + s(i + 1)) - s(i - 1) - s(i + 2)) / 16;
          }
    };
    const grow = (src: Float32Array) => {
      const wide = new Float32Array(c * rows * 3);
      pull(src, cols, rows, cols, 1, wide, (i, j) => (j * c + i) * 3);
      // The other way: read as if turned on its side.
      const turned = new Float32Array(c * rows * 3);
      for (let j = 0; j < rows; j++) for (let i = 0; i < c; i++) for (let a = 0; a < 3; a++) turned[(i * rows + j) * 3 + a] = wide[(j * c + i) * 3 + a];
      const out = new Float32Array(c * r * 3);
      pull(turned, rows, c, rows, 1, out, (j, i) => (j * c + i) * 3);
      return out;
    };
    const fine = new Cloth(c, r, this.gap / 2, () => [0, 0, 0], this.make);
    fine.at = grow(at) as Float32Array<ArrayBuffer>;
    fine.speed = grow(this.speed) as Float32Array<ArrayBuffer>;
    for (let j = 0; j < r; j++) for (let i = 0; i < c; i++) fine.free[j * c + i] = this.free[Math.round(j / 2) * cols + Math.round(i / 2)];
    return fine;
  }

  /** Every link that joins nodes `di`, `dj` apart, drawn toward its own length. */
  #links(di: number, dj: number, rest: number, give: number, back: boolean, slack = false): void {
    const { cols, rows, at, free } = this;
    const [i0, i1] = [Math.max(0, -di), Math.min(cols, cols - di)];
    const to = (dj * cols + di) * 3;
    for (let row = 0; row < rows - dj; row++) {
      const j = back ? rows - dj - 1 - row : row;
      for (let col = i0; col < i1; col++) {
        const i = back ? i1 - 1 - (col - i0) : col;
        const n = j * cols + i;
        const m = n + dj * cols + di;
        const w = free[n] + free[m];
        if (w === 0) continue;
        const a = n * 3;
        const b = a + to;
        const x = at[b] - at[a];
        const y = at[b + 1] - at[a + 1];
        const z = at[b + 2] - at[a + 2];
        const l = Math.sqrt(x * x + y * y + z * z) + 1e-9;
        if (slack && l > rest) continue;
        const k = (l - rest) / (l * (w + give));
        const p = k * free[n];
        const q = k * free[m];
        at[a] += x * p;
        at[a + 1] += y * p;
        at[a + 2] += z * p;
        at[b] -= x * q;
        at[b + 1] -= y * q;
        at[b + 2] -= z * q;
      }
    }
  }

  /** Rubs down what is small, `times` over, as far as `soft` says at each node, 0 to 1. */
  smoothed(times: number, soft: Float32Array): void {
    const { cols, rows, at } = this;
    for (let k = 0; k < times; k++) {
      const was = at.slice();
      for (let j = 1; j < rows - 1; j++)
        for (let i = 1; i < cols - 1; i++) {
          const n = j * cols + i;
          if (soft[n] < 0.01) continue;
          for (let a = n * 3; a < n * 3 + 3; a++) at[a] += soft[n] * ((was[a - 3] + was[a + 3] + was[a - cols * 3] + was[a + cols * 3]) / 4 - was[a]);
        }
    }
  }

  step(dt: number, air: Air): void {
    const { cols, rows, at, speed, free, gap, make } = this;
    const was = this.#was;
    const { gravity: g, push } = air;
    const keep = air.keep ** dt;
    const here: V3 = [0, 0, 0];
    const by: V3 = [0, 0, 0];
    was.set(at);
    for (let n = 0, a = 0; n < cols * rows; n++, a += 3) {
      if (!free[n]) continue;
      by[0] = by[1] = by[2] = 0;
      if (push) {
        here[0] = at[a];
        here[1] = at[a + 1];
        here[2] = at[a + 2];
        push(here, by, n % cols, (n / cols) | 0);
      }
      for (let k = 0; k < 3; k++) {
        speed[a + k] = (speed[a + k] + (g[k] + by[k]) * dt) * keep;
        at[a + k] += speed[a + k] * dt;
      }
    }
    // Each kind of give is measured against the step, so the cloth is the same cloth at any step.
    const soft = (c: number) => c / (dt * dt);
    const back = (this.#turn++ & 1) === 1;
    const d = Math.SQRT2 * gap;
    this.#links(2, 0, 2 * gap, soft(make.bend), back);
    this.#links(0, 2, 2 * gap, soft(make.bend), back);
    this.#links(1, 1, d, soft(make.shear), back);
    this.#links(-1, 1, d, soft(make.shear), back);
    this.#links(1, 0, gap, soft(make.stretch), back);
    this.#links(0, 1, gap, soft(make.stretch), back);
    if (air.under) this.#rest(air.under, air, dt);
    for (let a = 0; a < at.length; a++) speed[a] = (at[a] - was[a]) / dt;
    if (make.rub) {
      const up = cols * 3;
      for (let row = 1; row < rows - 1; row++) {
        const j = back ? rows - 1 - row : row;
        for (let i = 1; i < cols - 1; i++) {
          const a = (j * cols + (back ? cols - 1 - i : i)) * 3;
          for (let e = a; e < a + 3; e++) speed[e] += make.rub * ((speed[e - 3] + speed[e + 3] + speed[e - up] + speed[e + up]) / 4 - speed[e]);
        }
      }
    }
  }

  /** Nothing passes into what lies under the cloth; what touches it is held there. */
  #rest(r: Relief, { thick = 0.12, grip = 0.4, cling: most = 0, reach = 0.6, wet, raised = 0, floor = -1e3 }: Air, dt: number): void {
    const { at, free } = this;
    const was = this.#was;
    for (let n = 0, a = 0; n < free.length; n++, a += 3) {
      if (!free[n]) continue;
      const fx = Math.min(r.cols - 1.001, Math.max(0, (at[a] - r.x0) / r.step));
      const fy = Math.min(r.rows - 1.001, Math.max(0, (at[a + 1] - r.y0) / r.step));
      const i = fx | 0;
      const j = fy | 0;
      const [tx, ty] = [fx - i, fy - j];
      const q = j * r.cols + i;
      const [h00, h10, h01, h11] = [r.z[q], r.z[q + 1], r.z[q + r.cols], r.z[q + r.cols + 1]];
      const own = raised + (h00 * (1 - tx) + h10 * tx) * (1 - ty) + (h01 * (1 - tx) + h11 * tx) * ty;
      const h = Math.max(own, floor);
      const up = at[a + 2] - h;
      if (up > reach + thick + 3) continue;
      const sx = own < floor ? 0 : ((h10 - h00) * (1 - ty) + (h11 - h01) * ty) / r.step;
      const sy = own < floor ? 0 : ((h01 - h00) * (1 - tx) + (h11 - h10) * tx) / r.step;
      const nz = 1 / Math.sqrt(1 + sx * sx + sy * sy);
      const cling = wet ? most * wet[n] : most;
      const off = up * nz - thick;
      if (off < 0) {
        const d = Math.min(-off, 0.5);
        at[a] -= sx * nz * d;
        at[a + 1] -= sy * nz * d;
        at[a + 2] += nz * d;
        // Friction: what it slid since the last step is taken back, as far as the pressure allows.
        const [mx, my, mz] = [at[a] - was[a], at[a + 1] - was[a + 1], at[a + 2] - was[a + 2]];
        const along = mx * -sx * nz + my * -sy * nz + mz * nz;
        const [qx, qy, qz] = [mx + sx * nz * along, my + sy * nz * along, mz - nz * along];
        const l = Math.sqrt(qx * qx + qy * qy + qz * qz) + 1e-9;
        const hold = Math.min(1, ((own < floor ? 0 : grip) * (d + cling * dt * dt)) / l);
        at[a] -= qx * hold;
        at[a + 1] -= qy * hold;
        at[a + 2] -= qz * hold;
      } else if (cling > 0 && off < reach) {
        const pull = Math.min(off, cling * dt * dt * (1 - off / reach));
        at[a] += sx * nz * pull;
        at[a + 1] += sy * nz * pull;
        at[a + 2] -= nz * pull;
      }
    }
  }
}
