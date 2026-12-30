/**
 * Fidelity: the bench the font is measured on, and how far its interpolated cubics stray.
 *
 *   probes(axes): Location[]                    where the space is measured
 *   bench(face, design?, target?): Bench        a target's space, its shared masters and probes
 *   glyphBench(bench, glyph): GlyphBench        one glyph there: its code, and the font from any masters
 *
 * The font is the code sampled at the masters and interpolated between them, and a letter is
 * what its code draws only where the two agree. At every probe the outline the font renders
 * is interpolated from the glyph's masters through its variation model, as gvar does: the
 * shared masters, and its braces if it has any. It is set point by point against the code's
 * own drawing there, and checked for folds, contour direction and counters crossing their
 * outer contours (folds.ts). judge.ts judges it so, and the stored quadratics beside it.
 *
 * Outlines are compared here as cubics, before the quadratic conversion. The cubics of every
 * location share one point structure by construction; the quadratics do not, since cu2qu
 * converts the masters jointly and a probe converted alongside them could take more points
 * than the font has. Two Béziers on the same parameters differ by the Bézier of their control
 * points' differences; it is sampled at 17 parameters, an estimate within about 1% of its
 * maximum. quadratic.ts measures the quadratics the font stores in the same way.
 *
 * A unit astray is nothing on a Black stem and a visible kink on a Thin hairline, so a point
 * may stray by TOLERANCE units or by RELATIVE of its stroke's width there, whichever is more.
 * A stroke's width is the median of its ribs' (the distance from `l` to `r`): contrast is
 * drawn between strokes (stems against bowls, arches and bars), so a hairline keeps its own
 * measure in a letter of stems, and the median holds still where a stroke thins to a joint
 * or a terminal. The advance is held to TOLERANCE alone: spacing errors add up along a line.
 */

import type { CubicContour, CubicSegment } from '../sfnt/types.ts';
import { VariationModel, type Location } from '../variation/model.ts';
import { build, type AxisSpec, type Built, type Face, type GlyphDef, type Target } from '../face.ts';
import type { Rib } from '../glyph/stroke.ts';
import { beside, master, masters, space, type Master, type Space } from './compile.ts';
import { faults } from './folds.ts';

/** How far, in font units, the font may always stray from the code. */
export const TOLERANCE = 2;
/** How far beyond that it may stray on a wide stroke: this fraction of the stroke's width. */
export const RELATIVE = 0.08;

/**
 * Every axis at its min, default and max, in every combination (the corners and every face
 * between them); each of those with one axis moved to a midpoint between its default and an
 * extreme; and the centre of every orthant, where all axes are at midpoints at once.
 */
export function probes(axes: readonly AxisSpec[]): Location[] {
  const ends = axes.map((a) => [...new Set([a.min, a.default, a.max])]);
  const mids = axes.map((a) => [a.min, a.max].filter((v) => v !== a.default).map((v) => (v + a.default) / 2));
  const product = (levels: number[][]): Location[] =>
    levels.reduce<Location[]>((locs, vs, i) => locs.flatMap((l) => vs.map((v) => ({ ...l, [axes[i].tag]: v }))), [{}]);
  const grid = product(ends);
  const out = new Map<string, Location>();
  const add = (l: Location) => out.set(JSON.stringify(l), l);
  grid.forEach(add);
  for (const g of grid) axes.forEach((a, i) => mids[i].forEach((v) => add({ ...g, [a.tag]: v })));
  product(mids.map((m, i) => (m.length ? m : [axes[i].default]))).forEach(add);
  return [...out.values()];
}

/**
 * Every glyph of a face at one location as a single vector of coordinate pairs: per glyph its
 * advance (as a pair with 0), then each contour's start and every segment's points in order.
 */
interface Layout {
  names: string[];
  /** Per glyph, its first pair; one more at the end. */
  at: number[];
  /** Per glyph, per contour, its segment types. */
  types: ('line' | 'cubic')[][][];
  /** Per pair, the stroke it belongs to within its glyph; -1 for the advance. */
  stroke: Int32Array;
}

const pairs = (c: CubicContour) => 1 + c.segments.reduce((s, g) => s + (g.type === 'cubic' ? 3 : 1), 0);

function layout(built: Built[], names: string[]): Layout {
  const at: number[] = [];
  const stroke: number[] = [];
  for (const b of built) {
    at.push(stroke.length);
    stroke.push(-1);
    // A closed stroke draws two contours, an open one one; in order.
    let c = 0;
    b.strokes.forEach((s, i) => {
      for (const end = c + (s.closed ? 2 : 1); c < end; c++) for (let k = pairs(b.contours[c]); k > 0; k--) stroke.push(i);
    });
  }
  at.push(stroke.length);
  return { names, at, types: built.map((b) => b.contours.map((c) => c.segments.map((s) => s.type))), stroke: Int32Array.from(stroke) };
}

function flatten(built: Built[], size: number): Float64Array {
  const v = new Float64Array(2 * size);
  let k = 0;
  const put = (x: number, y: number) => ((v[k++] = x), (v[k++] = y));
  for (const b of built) {
    put(b.advance, 0);
    for (const c of b.contours) {
      put(c.start.x, c.start.y);
      for (const s of c.segments) {
        if (s.type === 'cubic') put(s.c1.x, s.c1.y), put(s.c2.x, s.c2.y);
        put(s.to.x, s.to.y);
      }
    }
  }
  return v;
}

/** Glyph g's contours back from a vector. */
function contoursOf(v: Float64Array, lay: Layout, g: number): CubicContour[] {
  let k = 2 * (lay.at[g] + 1);
  const pt = () => ({ x: v[k++], y: v[k++] });
  return lay.types[g].map((types) => {
    const start = pt();
    const segments = types.map((t): CubicSegment => (t === 'cubic' ? { type: 'cubic', c1: pt(), c2: pt(), to: pt() } : { type: 'line', to: pt() }));
    return { start, segments };
  });
}

const median = (ribs: Rib[]): number => {
  const w = ribs.map((r) => Math.hypot(r.l.x - r.r.x, r.l.y - r.r.y)).sort((x, y) => x - y);
  return w[Math.floor(w.length / 2)] ?? 0;
};

export interface Deviation {
  /** The largest distance between corresponding points of the outline, font units. */
  absolute: number;
  /** The largest as a fraction of its stroke's width. */
  relative: number;
  /** The largest as a fraction of what that point may stray: past 1, it strays too far. */
  excess: number;
  /** How far the advance strays, font units: held to TOLERANCE alone, since spacing errors add up along a line. */
  advance: number;
}

/** Per glyph, how far vector `a` strays from the code `b` drawn as `built`. */
function deviations(a: Float64Array, b: Float64Array, built: Built[], lay: Layout): Deviation[] {
  // The difference of two cubics on the same parameters is the cubic of their control
  // points' differences: sampled along it, it is how far the rendered outline strays, where
  // the control points alone would overstate it at a handle.
  const diff = (i: number) => [a[2 * i] - b[2 * i], a[2 * i + 1] - b[2 * i + 1]];
  const along = (i0: number, i1: number, i2: number, i3: number) => {
    const [d0, d1, d2, d3] = [diff(i0), diff(i1), diff(i2), diff(i3)];
    let worst = 0;
    for (let k = 0; k <= 16; k++) {
      const t = k / 16;
      const u = 1 - t;
      const w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
      const x = w[0] * d0[0] + w[1] * d1[0] + w[2] * d2[0] + w[3] * d3[0];
      const y = w[0] * d0[1] + w[1] * d1[1] + w[2] * d2[1] + w[3] * d3[1];
      worst = Math.max(worst, Math.hypot(x, y));
    }
    return worst;
  };
  return built.map((glyph, g) => {
    // Per stroke its own width; the advance, the glyph's.
    const width = glyph.strokes.map((s) => median(s.ribs));
    const d: Deviation = { absolute: 0, relative: 0, excess: 0, advance: 0 };
    const note = (dist: number, at: number) => {
      const w = width[lay.stroke[at]];
      d.absolute = Math.max(d.absolute, dist);
      if (w > 0) d.relative = Math.max(d.relative, dist / w);
      d.excess = Math.max(d.excess, dist / Math.max(TOLERANCE, RELATIVE * w));
    };
    let p = lay.at[g];
    d.advance = Math.hypot(...diff(p));
    p++;
    for (const types of lay.types[g]) {
      let prev = p;
      note(Math.hypot(...diff(p)), p);
      p++;
      for (const type of types) {
        if (type === 'line') {
          note(Math.hypot(...diff(p)), p);
          prev = p;
          p += 1;
        } else {
          note(along(prev, p, p + 1, p + 2), p + 2);
          prev = p + 2;
          p += 3;
        }
      }
    }
    return d;
  });
}

/** A face in one target's space: the masters every glyph shares, the probes, and the face's metrics there. */
export interface Bench<D = unknown, M = unknown> {
  face: Face<D, M>;
  sp: Space;
  /** The font's masters, shared by every glyph, and their model. */
  ms: Master[];
  model: VariationModel;
  /** Where the font is measured: the masters and the probes of the space, each once. */
  ps: Master[];
  /** The face's metrics at a location, kept for every location asked for. */
  metrics(m: Master): M;
}

const keyOf = (m: Master) => JSON.stringify(m.normal);

export function bench<D, M>(face: Face<D, M>, design: D = face.design, target?: Target): Bench<D, M> {
  const sp = space(face, target);
  const ms = masters(sp, face.masters);
  const ps = [...new Map([...ms, ...probes(sp.axes).map((l) => master(sp, l))].map((m) => [keyOf(m), m])).values()];
  const model = new VariationModel(
    ms.map((m) => m.normal),
    sp.axes.map((a) => a.tag),
  );
  const kept = new Map<string, M>();
  const metrics = (m: Master) => {
    const k = keyOf(m);
    let v = kept.get(k);
    if (v === undefined) kept.set(k, (v = face.resolve(m.user, design)));
    return v;
  };
  return { face, sp, ms, model, ps, metrics };
}

/** One glyph on a bench: its code anywhere, and the font's interpolation of it from any set of its masters. */
export interface GlyphBench {
  name: string;
  /** Where it is measured: the bench's places, and beside its change of form if it has one. */
  ps: Master[];
  /** The code at a location: as built, as a vector of its advance and every control point, and its own faults. */
  code(m: Master): { built: Built; v: Float64Array; faults: string[] };
  /**
   * The font's outline anywhere, as gvar interpolates it: from the shared masters alone, or
   * with `own` masters of this glyph, its model then built over both. The advance is always the
   * shared masters', as HVAR keeps it.
   */
  font(own?: readonly Master[]): (normal: Location) => Float64Array;
  /** How far a vector of the font strays from the code at a location. */
  deviation(v: Float64Array, m: Master): Deviation;
  /** The faults of a vector of the font, and of the code's own drawing there, each saying which. */
  faults(v: Float64Array, m: Master): string[];
}

/** A model's deltas applied anywhere, as gvar applies them. */
export function interpolator(model: VariationModel, deltas: readonly Float64Array[]): (normal: Location) => Float64Array {
  const supports = model.supports.map((s) => Object.entries(s));
  return (normal) => {
    const out = new Float64Array(deltas[0].length);
    supports.forEach((support, i) => {
      let s = 1;
      // supportScalar, for supports the model built: each axis's peak lies within its range.
      for (const [axis, [lower, peak, upper]] of support) {
        if (peak === 0) continue;
        const v = normal[axis] ?? 0;
        if (v === peak) continue;
        if (v <= lower || upper <= v) return;
        s *= v < peak ? (v - lower) / (peak - lower) : (v - upper) / (peak - upper);
      }
      const d = deltas[i];
      for (let k = 0; k < out.length; k++) out[k] += s * d[k];
    });
    return out;
  };
}

export function glyphBench<M>(b: Bench<unknown, M>, def: GlyphDef<M>): GlyphBench {
  const face = b.face as Face<unknown, M>;
  const drawn = new Map<string, { built: Built; v: Float64Array; faults: string[] }>();
  let lay: Layout | undefined;
  const code = (m: Master) => {
    const k = keyOf(m);
    let c = drawn.get(k);
    if (!c) {
      const built = build(face, def, b.metrics(m));
      lay ??= layout([built], [def.name]);
      drawn.set(k, (c = { built, v: flatten([built], lay.at[1]), faults: faults(built.contours, built.strokes) }));
    }
    return c;
  };
  const shared = interpolator(b.model, b.model.getDeltas(b.ms.map((m) => code(m).v)));
  const advance = interpolator(b.model, b.model.getDeltas(b.ms.map((m) => code(m).v.slice(0, 1))));
  const font = (own: readonly Master[] = []) => {
    if (!own.length) return shared;
    const model = new VariationModel(
      [...b.ms, ...own].map((m) => m.normal),
      b.sp.axes.map((a) => a.tag),
    );
    const outline = interpolator(model, model.getDeltas([...b.ms, ...own].map((m) => code(m).v)));
    return (normal: Location) => {
      const v = outline(normal);
      v[0] = advance(normal)[0];
      return v;
    };
  };
  const deviation = (v: Float64Array, m: Master) => {
    const c = code(m);
    return deviations(v, c.v, [c.built], lay!)[0];
  };
  const faultsOf = (v: Float64Array, m: Master) => {
    const { built, faults: own } = code(m);
    const rendered = faults(contoursOf(v, lay!, 0), built.strokes);
    return [
      ...rendered.map((x) => `${x} (${own.includes(x) ? 'as drawn' : 'from interpolation'})`),
      ...own.filter((x) => !rendered.includes(x)).map((x) => `${x} (as drawn, not in the font)`),
    ];
  };
  const ps = def.changes ? [...new Map([...b.ps, ...beside(b.face, def).map((l) => master(b.sp, l))].map((m) => [keyOf(m), m])).values()] : b.ps;
  return { name: def.name, ps, code, font, deviation, faults: faultsOf };
}
