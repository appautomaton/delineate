/**
 * The font as stored: its quadratic outlines, between masters.
 *
 *   storer(bench, glyph)(own)          a glyph's stored outline anywhere, from any masters of its own
 *   compiled(face, design?, target?)   each glyph's stored outline anywhere, read from the compiled font
 *   contours, measure, storedFaults    one stored outline: read, set against the code, checked
 *
 * fidelity.ts interpolates the code's cubics; the font stores quadratics, converted master by
 * master (cu2qu), and conversion is not linear, so the two may part between masters. Here the
 * stored outline is interpolated as a renderer does: each layer glyph's rounded points through
 * its rounded deltas, its own model's or the font's (gvar.ts). The outline that results is
 * checked for faults (folds.ts, on its exact cubic form) and set against the code. `compiled`
 * reads it from the font compile.ts makes; `storer` makes it as compile.ts and gvar.ts do, for
 * masters a glyph does not have yet, point for point the same.
 *
 * cu2qu splits each cubic at equal steps of its parameter and fits a quadratic to each piece,
 * so piece k of n stands for the cubic between k/n and (k+1)/n; the two are compared on that
 * shared parameter, as cu2qu measures its own error, which bounds the distance between them.
 */

import type { Built, Face, Location, Target } from '../face.ts';
import { cubicToQuadratic, zeroSegments } from '../outline/convert.ts';
import { otRound } from '../sfnt/binary.ts';
import { prepareGlyphs, type PreparedGlyph } from '../sfnt/glyphs.ts';
import { GlyphModels, type Variation } from '../sfnt/tables/gvar.ts';
import type { CubicContour, CubicSegment, Point } from '../sfnt/types.ts';
import { supportScalar, VariationModel } from '../variation/model.ts';
import type { Rib } from '../glyph/stroke.ts';
import { compile, defaultTarget, type Master } from './compile.ts';
import { interpolator, RELATIVE, TOLERANCE, type Bench, type GlyphBench } from './fidelity.ts';
import { faults } from './folds.ts';

/** A stored glyph's points at a location, as gvar moves them; phantom points left out. */
function pointsAt(g: PreparedGlyph, variations: readonly Variation[], normal: Location): Float64Array {
  const out = Float64Array.from(g.coords[0]);
  for (const { support, deltas } of variations) {
    const s = supportScalar(normal, support);
    if (s !== 0) for (let k = 0; k < out.length; k++) out[k] += s * deltas[k];
  }
  return out;
}

/** A contour as TrueType draws it: per segment of the code, its line or its run of quadratic pieces. */
export type Run = { line: Point } | { pieces: [Point, Point, Point][] };

/** A stored contour: its start, its runs, and optional mask of zero-length segments elided across all masters. */
export interface Stored {
  start: Point;
  runs: Run[];
  elided?: Uint8Array;
}

/** A stored glyph's contours from its points: its on/off pattern, and where each contour ends. */
export function contours(g: { endPts: readonly number[]; onCurve: readonly boolean[] }, v: ArrayLike<number>, elided?: readonly Uint8Array[]): Stored[] {
  const out: Stored[] = [];
  let first = 0;
  for (let ci = 0; ci < g.endPts.length; ci++) {
    const last = g.endPts[ci];
    const pt = (i: number): Point => ({ x: v[2 * i], y: v[2 * i + 1] });
    const n = last - first + 1;
    const contour: Run[] = [];
    let from = pt(first);
    let offs: Point[] = [];
    for (let k = 1; k <= n; k++) {
      const i = first + (k % n);
      if (!g.onCurve[i]) {
        offs.push(pt(i));
        continue;
      }
      const to = pt(i);
      if (!offs.length) contour.push({ line: to });
      else {
        // Between two off-curve points lies their midpoint, on the curve.
        const ends = [from, ...offs.slice(1).map((q, j) => ({ x: (offs[j].x + q.x) / 2, y: (offs[j].y + q.y) / 2 })), to];
        contour.push({ pieces: offs.map((q, j) => [ends[j], q, ends[j + 1]]) });
      }
      from = to;
      offs = [];
    }
    const mask = elided?.[ci];
    out.push(mask ? { start: pt(first), runs: contour, elided: mask } : { start: pt(first), runs: contour });
    first = last + 1;
  }
  return out;
}

/** The runs as cubics, exactly: each quadratic piece raised a degree. */
function cubics(start: Point, contour: readonly Run[]): CubicContour {
  const segments: CubicSegment[] = contour.flatMap((r): CubicSegment[] =>
    'line' in r
      ? [{ type: 'line', to: r.line }]
      : r.pieces.map(([p0, q, p1]) => ({
          type: 'cubic',
          c1: { x: p0.x + ((q.x - p0.x) * 2) / 3, y: p0.y + ((q.y - p0.y) * 2) / 3 },
          c2: { x: p1.x + ((q.x - p1.x) * 2) / 3, y: p1.y + ((q.y - p1.y) * 2) / 3 },
          to: p1,
        })),
  );
  return { start, segments };
}

const STEPS = 8;

/** The farthest a contour's runs stray from the code's contour, on the parameters they share. */
function apart(start: Point, contour: readonly Run[], code: CubicContour, elided?: Uint8Array): number {
  let worst = Math.hypot(start.x - code.start.x, start.y - code.start.y);
  let p = code.start;
  let rIdx = 0;
  const skip = elided && contour.length < code.segments.length;
  for (let j = 0; j < code.segments.length; j++) {
    const s = code.segments[j];
    if (skip && elided[j]) {
      p = s.to;
      continue;
    }
    const r = contour[rIdx++];
    if (s.type === 'line' || 'line' in r) {
      const to = 'line' in r ? r.line : r.pieces.at(-1)![2];
      worst = Math.max(worst, Math.hypot(to.x - s.to.x, to.y - s.to.y));
    } else {
      const n = r.pieces.length;
      r.pieces.forEach(([a, q, b], k) => {
        for (let i = 0; i <= STEPS; i++) {
          const u = i / STEPS;
          const t = (k + u) / n;
          const [w0, w1, w2] = [(1 - u) ** 2, 2 * u * (1 - u), u * u];
          const [c0, c1, c2, c3] = [(1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3];
          const x = w0 * a.x + w1 * q.x + w2 * b.x - (c0 * p.x + c1 * s.c1.x + c2 * s.c2.x + c3 * s.to.x);
          const y = w0 * a.y + w1 * q.y + w2 * b.y - (c0 * p.y + c1 * s.c1.y + c2 * s.c2.y + c3 * s.to.y);
          worst = Math.max(worst, Math.hypot(x, y));
        }
      });
    }
    p = s.to;
  }
  return worst;
}

const median = (ribs: Rib[]): number => {
  const w = ribs.map((r) => Math.hypot(r.l.x - r.r.x, r.l.y - r.r.y)).sort((x, y) => x - y);
  return w[Math.floor(w.length / 2)] ?? 0;
};

/**
 * How far a stored outline strays from the code's drawing: its largest distance, in font units
 * and as a fraction of its stroke's width, and as a fraction of what it may stray under the
 * policy, alone (`excess`) and with cu2qu's tolerance added (`widened`).
 */
export interface Measure {
  absolute: number;
  relative: number;
  excess: number;
  widened: number;
}

export function measure(stored: readonly Stored[], code: Built): Measure {
  const width = code.strokes.flatMap((s) => Array<number>(s.closed ? 2 : 1).fill(median(s.ribs)));
  const out = { absolute: 0, relative: 0, excess: 0, widened: 0 };
  stored.forEach(({ start, runs, elided }, c) => {
    const d = apart(start, runs, code.contours[c], elided);
    const allowed = Math.max(TOLERANCE, RELATIVE * width[c]);
    out.absolute = Math.max(out.absolute, d);
    if (width[c] > 0) out.relative = Math.max(out.relative, d / width[c]);
    out.excess = Math.max(out.excess, d / allowed);
    out.widened = Math.max(out.widened, d / (allowed + CONVERSION));
  });
  return out;
}

/** The faults of a stored outline that the code does not draw: `drawn` is the code's own. */
export const storedFaults = (stored: readonly Stored[], code: Built, drawn: readonly string[]): string[] =>
  faults(stored.map((s) => cubics(s.start, s.runs)), code.strokes).filter((x) => !drawn.includes(x));

/** How far cu2qu may move a curve when it converts it, font units (compile.ts converts at this). */
export const CONVERSION = 1;

/** A glyph's stored outline anywhere, with `own` masters of its own: as compile.ts and gvar.ts make it. */
export function storer(b: Bench, g: GlyphBench) {
  const tags = b.sp.axes.map((a) => a.tag);
  return (own: readonly Master[]): ((normal: Location) => Stored[]) => {
    const all = [...b.ms, ...own];
    const contourLists = all.map((m) => g.code(m).built.contours);
    const masks = zeroSegments(contourLists);
    const quads = cubicToQuadratic(contourLists);
    const endPts: number[] = [];
    const onCurve: boolean[] = [];
    for (const c of quads[0]) {
      for (const q of c) onCurve.push(q.on);
      endPts.push(onCurve.length - 1);
    }
    const coords = quads.map((q) => Float64Array.from(q.flat().flatMap((p) => [otRound(p.x), otRound(p.y)])));
    const model = own.length ? new VariationModel(all.map((m) => m.normal), tags) : b.model;
    const at = interpolator(model, model.getDeltas(coords, otRound));
    return (normal) => contours({ endPts, onCurve }, at(normal), masks);
  };
}

/** Each glyph's stored outline anywhere, by name, as the font a face compiles to for a target stores it. */
export function compiled<D>(face: Face<D, any>, design: D = face.design, target: Target = defaultTarget(face)): (name: string) => (normal: Location) => Stored[] {
  const compiledFont = compile(face, design, target);
  const src = compiledFont.source;
  const locations = src.masters.map((m) => m.location);
  const prepared = prepareGlyphs(src.glyphs, locations);
  const models = new GlyphModels(
    locations,
    src.axes.map((a) => a.tag),
  );
  const index = new Map(src.glyphs.map((g, i) => [g.name, i]));
  return (name) => {
    const record = src.glyphs[index.get(name)!];
    const glyphMasks = compiledFont.elided?.[name];
    // A glyph with layers is stored in them, one stroke each, in order; otherwise directly on the base glyph.
    const parts = (record.components ?? [record.name]).map((n) => prepared[index.get(n)!]);
    const varied = parts.map((g) => ({ g, variations: models.variations(g) }));
    return (normal) => {
      let cOff = 0;
      return varied.flatMap(({ g, variations }) => {
        const res = contours(g, pointsAt(g, variations, normal), glyphMasks?.slice(cOff, cOff + g.endPts.length));
        cOff += g.endPts.length;
        return res;
      });
    };
  };
}
