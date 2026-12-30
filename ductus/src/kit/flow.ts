/**
 * Flow: the handles of a curve, found instead of filled in.
 *
 *   flow(stroke, o?): Stroke     the stroke with its curves faired: same points, handles that turn evenly
 *   bendAt(stroke, i): Bend      how tightly both sides turn where they reach rib i, for a stroke that carries on from there
 *   reach(p, q)                  how long the handles of a curve from p to q are at tensions of 1
 *
 * An eye reads a curve by how its bend changes. A bend that jumps at a point shows as a dent, one that swells and sinks between
 * two points as a corner with its edge taken off, however right each handle looks on its own. So a stroke says where its
 * curves pass and which way they run there, and the handles are solved: on each side, the ones over which the curvature
 * changes least and agrees where two curves meet (a minimum variation curve). A side's own tensions say how square it
 * would like to be, and hold as far as that costs no dent. A rib may let its points slide:
 *
 *   slide: how far, in units, its two points may move along their own direction (an extreme along its edge)
 *   swing: how far, in degrees, its two points may turn (where an S changes sides)
 *
 * The solve is smooth in everything it is given, so what it finds interpolates between masters as the points do.
 */

import type { Rib, Side, Stroke } from '../glyph/stroke.ts';

export interface Flow {
  /** How firmly a handle keeps the tension it was given: at 0 each curve grows as round as it can; the default gives way only to a dent. */
  hold?: number;
  /** Ribs whose points may move, by index: [slide, swing]. */
  free?: Record<number, readonly [slide: number, swing: number]>;
  /** The bend an open end carries on from, or into: where a stroke lies on another's edge and must part from it, or meet it, unseen. */
  start?: Partial<Bend>;
  end?: Partial<Bend>;
  /**
   * Curves of one side that carry on from another than the one before them, by index: where a stroke comes round to itself, as a
   * 6's does, its counter runs on from the bowl's end, and what came down the back before it is out of sight.
   */
  after?: { l?: Record<number, number>; r?: Record<number, number> };
  /** How far the two sides move as one, 0 to 1: a hairline whose sides were each solved alone would swell and thin along its way. */
  together?: number;
}

/** Curvature of a stroke's two sides at a point, in turns to the left per unit of travel. */
export interface Bend {
  l: number;
  r: number;
}

const RAD = Math.PI / 180;
/** Where each curve's bend is read. */
const AT = [0, 0.08, 0.18, 0.3, 0.42, 0.5, 0.58, 0.7, 0.82, 0.92, 1];
const N = AT.length;
const BASIS = AT.map((t) => {
  const u = 1 - t;
  return [3 * u * u, 6 * u * t, 3 * t * t, 6 * u, 6 * t];
});
/** A jump in the bend where two curves meet costs as much as the same change over this share of the letter. */
const JUMP = 0.012;

/** The distances the two tensions of a span are shares of, as an outline measures them (src/glyph/stroke.ts). */
export function reach(p: Side, q: Side): [number, number] {
  const wx = q.x - p.x;
  const wy = q.y - p.y;
  const chord = Math.hypot(wx, wy);
  const dx = Math.cos(p.a * RAD);
  const dy = Math.sin(p.a * RAD);
  const ex = -Math.cos(q.a * RAD);
  const ey = -Math.sin(q.a * RAD);
  const den = dx * ey - dy * ex;
  if (Math.abs(den) < 1e-9) return [chord, chord];
  const held = (v: number) => Math.min(chord, Math.max(Math.abs(v), chord / 3));
  return [held((wx * ey - wy * ex) / den), held((wx * dy - wy * dx) / den)];
}

/** One side of a stroke, its handles solved. */
function side(points: Side[], line: boolean[], closed: boolean, t: number, hold: number, free: Flow['free'] = {}, start0?: number, end0?: number, follows: Record<number, number> = {}): Side[] {
  const n = points.length;
  const spans = closed ? n : n - 1;
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const size = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));

  // What may change: each curve's two handles, as the log of their tension; then each free rib's slide and swing.
  type Free = { set: (v: number) => void; soft: number; bent: number[]; spans: number[] };
  const P = points.map((p) => ({ ...p, tout: p.tout ?? t, tin: p.tin ?? t }));
  const start = P.map((p) => ({ ...p }));
  const vars: Free[] = [];
  const touching = (i: number) => [i - 1, i].map((k) => (closed ? (k + spans) % spans : k)).filter((k) => k >= 0 && k < spans && !line[k]);
// The spans whose cost a change of these spans' bend moves: themselves, and the next, which reads its jump from them.
  const heirs = Object.entries(follows).map(([k, b]) => [Number(k), b]);
  const after = (ks: number[]) => [...new Set(ks.flatMap((k) => [k, closed ? (k + 1) % spans : k + 1, ...heirs.filter(([, b]) => b === k).map(([h]) => h)]))].filter((k) => k < spans);
  for (let k = 0; k < spans; k++) {
    if (line[k]) continue;
    const q = (k + 1) % n;
    vars.push({ set: (v) => (P[k].tout = start[k].tout * Math.exp(v)), soft: hold, bent: [k], spans: after([k]) });
    vars.push({ set: (v) => (P[q].tin = start[q].tin * Math.exp(v)), soft: hold, bent: [k], spans: after([k]) });
  }
  for (const [key, [slide, swing]] of Object.entries(free)) {
    const i = Number(key);
    if (slide) {
      const dx = Math.cos(start[i].a * RAD) * slide;
      const dy = Math.sin(start[i].a * RAD) * slide;
      vars.push({ set: (v) => ((P[i].x = start[i].x + dx * v), (P[i].y = start[i].y + dy * v)), soft: 1, bent: touching(i), spans: after(touching(i)) });
    }
    if (swing) vars.push({ set: (v) => (P[i].a = start[i].a + swing * v), soft: 1, bent: touching(i), spans: after(touching(i)) });
  }

  const nv = vars.length;
  const m = spans * N + nv;
  const r = new Float64Array(m);
  const bend = new Float64Array(spans * N);
  const at = new Float64Array(spans * N);

  /** The bend along span k, times the letter's size, and the distance at which each is read. */
  const read = (k: number) => {
    const p = P[k];
    const q = P[(k + 1) % n];
    const [d0, d1] = reach(p, q);
    const ax = Math.cos(p.a * RAD) * d0 * p.tout;
    const ay = Math.sin(p.a * RAD) * d0 * p.tout;
    const cx = Math.cos(q.a * RAD) * d1 * q.tin;
    const cy = Math.sin(q.a * RAD) * d1 * q.tin;
    const bx = q.x - cx - (p.x + ax);
    const by = q.y - cy - (p.y + ay);
    let s = 0;
    let was = 0;
    for (let i = 0; i < N; i++) {
      const w = BASIS[i];
      const vx = w[0] * ax + w[1] * bx + w[2] * cx;
      const vy = w[0] * ay + w[1] * by + w[2] * cy;
      const ux = w[3] * (bx - ax) + w[4] * (cx - bx);
      const uy = w[3] * (by - ay) + w[4] * (cy - by);
      const v = Math.max(1e-6, Math.hypot(vx, vy));
      if (i) s += ((v + was) / 2) * (AT[i] - AT[i - 1]);
      was = v;
      bend[k * N + i] = ((vx * uy - vy * ux) / (v * v * v)) * size;
      at[k * N + i] = s / size;
    }
  };
  /** What a span costs: how its bend changes along it, and its jump from the span before. */
  const cost = (k: number, to: Float64Array) => {
    const o = k * N;
    if (line[k]) return void to.fill(0, o, o + N);
    for (let i = 1; i < N; i++) to[o + i] = (bend[o + i] - bend[o + i - 1]) / Math.sqrt(Math.max(1e-4, at[o + i] - at[o + i - 1]));
    const b = follows[k] ?? (closed ? (k + spans - 1) % spans : k - 1);
    // A curve that runs into a straight should bend as little as it can where they meet.
    const before = b < 0 ? (start0 === undefined ? bend[o] : start0 * size) : line[b] ? bend[o] * 0.5 : bend[b * N + N - 1];
    to[o] = (bend[o] - before) / Math.sqrt(JUMP);
    const after = k + 1 < spans ? k + 1 : closed ? 0 : -1;
    if (after < 0 && end0 !== undefined) to[o + N - 1] += (bend[o + N - 1] - end0 * size) / Math.sqrt(JUMP);
    if (after >= 0 && line[after]) to[o + N - 1] += (bend[o + N - 1] * 0.5) / Math.sqrt(JUMP);
  };

  const v = new Float64Array(nv);
  const total = (q: Float64Array) => q.reduce((a, b) => a + b * b, 0);
  const all = () => {
    for (let k = 0; k < spans; k++) if (!line[k]) read(k);
    for (let k = 0; k < spans; k++) cost(k, r);
    for (let i = 0; i < nv; i++) r[spans * N + i] = v[i] * vars[i].soft * 10;
    return total(r);
  };
  let best = all();
  let damp = 1e-3;
  const J = Array.from({ length: nv }, () => new Float64Array(m));
  const H = Array.from({ length: nv }, () => new Float64Array(nv + 1));
  const A = Array.from({ length: nv }, () => new Float64Array(nv + 1));
  const tmp = new Float64Array(m);
  for (let pass = 0; pass < 40; pass++) {
    for (let i = 0; i < nv; i++) {
      const e = 1e-4;
      vars[i].set(v[i] + e);
      const bent = vars[i].bent;
      for (const k of bent) read(k);
      for (const k of vars[i].spans) {
        cost(k, tmp);
        for (let q = k * N; q < k * N + N; q++) J[i][q] = (tmp[q] - r[q]) / e;
      }
      J[i][spans * N + i] = vars[i].soft * 10;
      vars[i].set(v[i]);
      for (const k of bent) read(k);
    }
    // Only the spans two handles share tie them to each other.
    for (let i = 0; i < nv; i++) {
      for (let j = i; j < nv; j++) {
        let s = i === j ? (vars[i].soft * 10) ** 2 : 0;
        for (const k of vars[i].spans) {
          if (i !== j && !vars[j].spans.includes(k)) continue;
          for (let q = k * N; q < k * N + N; q++) s += J[i][q] * J[j][q];
        }
        H[i][j] = H[j][i] = s;
      }
      let s = J[i][spans * N + i] * r[spans * N + i];
      for (const k of vars[i].spans) for (let q = k * N; q < k * N + N; q++) s += J[i][q] * r[q];
      H[i][nv] = s;
    }
    let moved = false;
    for (let tries = 0; tries < 8 && !moved; tries++) {
      for (let i = 0; i < nv; i++) {
        for (let j = 0; j < nv; j++) A[i][j] = i === j ? H[i][i] * (1 + damp) + 1e-9 : H[i][j];
        A[i][nv] = -H[i][nv];
      }
      const step = solve(A, nv);
      const was = v.slice();
      const kept = r.slice();
      for (let i = 0; i < nv; i++) {
        v[i] += Math.max(-0.4, Math.min(0.4, step[i]));
        vars[i].set(v[i]);
      }
      const now = all();
      if (now < best) {
        moved = best - now > best * 1e-8;
        best = now;
        damp = Math.max(1e-9, damp / 8);
        if (!moved) return P;
      } else {
        v.set(was);
        r.set(kept);
        for (let i = 0; i < nv; i++) vars[i].set(v[i]);
        for (let k = 0; k < spans; k++) if (!line[k]) read(k);
        damp *= 12;
      }
    }
    if (!moved) break;
  }
  return P;
}

/** Gaussian elimination with pivots; the last column is the right-hand side. */
function solve(A: Float64Array[], n: number): Float64Array {
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let i = c + 1; i < n; i++) if (Math.abs(A[i][c]) > Math.abs(A[p][c])) p = i;
    [A[c], A[p]] = [A[p], A[c]];
    for (let i = c + 1; i < n; i++) {
      const f = A[i][c] / A[c][c];
      if (f) for (let j = c; j <= n; j++) A[i][j] -= f * A[c][j];
    }
  }
  const x = new Float64Array(n);
  for (let i = n - 1; i >= 0; i--) {
    let s = A[i][n];
    for (let j = i + 1; j < n; j++) s -= A[i][j] * x[j];
    x[i] = s / A[i][i];
  }
  return x;
}

export function flow(s: Stroke, o: Flow = {}): Stroke {
  const line = s.ribs.map((r) => !!r.line);
  const run = (which: 'l' | 'r') => side(s.ribs.map((r) => r[which]), line, !!s.closed, s.t ?? 0.6, o.hold ?? 3, o.free, o.start?.[which], o.end?.[which], o.after?.[which]);
  const [l, r] = [run('l'), run('r')];
  const k = (o.together ?? 0) / 2;
  if (k) {
    s.ribs.forEach((rib, i) => {
      // How far each side slid along its own direction, turned, and set its handles; each goes part of the way to the other.
      const slid = (p: Side, q: Side) => (p.x - q.x) * Math.cos(q.a * RAD) + (p.y - q.y) * Math.sin(q.a * RAD);
      const [a, b] = [l[i], r[i]];
      const [da, db] = [slid(a, rib.l), slid(b, rib.r)];
      const [ta, tb] = [a.a - rib.l.a, b.a - rib.r.a];
      const to = (p: Side, d: number, turned: number, other: Side) => {
        p.x += Math.cos(p.a * RAD) * d * k;
        p.y += Math.sin(p.a * RAD) * d * k;
        p.a += turned * k;
        return { tin: p.tin! + (other.tin! - p.tin!) * k, tout: p.tout! + (other.tout! - p.tout!) * k };
      };
      const [ha, hb] = [to(a, db - da, tb - ta, b), to(b, da - db, ta - tb, a)];
      Object.assign(a, ha);
      Object.assign(b, hb);
    });
  }
  return { ...s, fair: false, ribs: s.ribs.map((rib, i): Rib => ({ ...rib, l: l[i], r: r[i] })) };
}

/** How tightly each side of a stroke turns where it arrives at rib `i`. */
export function bendAt(s: Stroke, i: number): Bend {
  const n = s.ribs.length;
  const k = (which: 'l' | 'r') => {
    const p = s.ribs[(i + n - 1) % n][which];
    const q = s.ribs[i % n][which];
    const [d0, d1] = reach(p, q);
    const c1 = { x: p.x + Math.cos(p.a * RAD) * d0 * (p.tout ?? 0.6), y: p.y + Math.sin(p.a * RAD) * d0 * (p.tout ?? 0.6) };
    const h = d1 * (q.tin ?? 0.6);
    const u = { x: Math.cos(q.a * RAD), y: Math.sin(q.a * RAD) };
    const m = { x: q.x - u.x * h - c1.x, y: q.y - u.y * h - c1.y };
    return ((2 / 3) * (m.x * u.y - m.y * u.x)) / (h * h);
  };
  return { l: k('l'), r: k('r') };
}
