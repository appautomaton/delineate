/**
 * The letters that cannot grow from the sans into the serif: the roman g, and the italic's a, æ and f. Their two forms are built
 * of other strokes. Each such glyph carries both, and at SERF 30, where the others have begun to show their serifs, goes over
 * from the one to the other: the strokes of the form it is not in are tucked into the ink of the one it is.
 */

import type { Rib, Stroke } from '../../src/glyph/stroke.ts';
import type { Body } from '../../src/kit/spacing.ts';
import { N, S, shifted } from './parts.ts';
import { DESIGN, ITALIC, mix, resolve, type Metrics } from './space.ts';

type Draw = (m: Metrics) => Body;
/** The step, in units of SERF: between two whole numbers, and so short that no hand and no frame of a movement stops in it. */
export const STEP = { axis: 'SERF', from: 29.65, to: 29.7 };

/** Where a form has ink enough to hide in: the middle of a straight run between two ribs of a stroke. */
export type Seat = (strokes: readonly Stroke[]) => [Rib, Rib];

/** Each stroke as a short upright bar about (x, y), or a small ring, keeping its ribs: small enough to lie inside a Thin stem. */
const tuck = (strokes: readonly Stroke[], [a, b]: [Rib, Rib]): Stroke[] => {
  const of = (k: 'x' | 'y') => (a.l[k] + a.r[k] + b.l[k] + b.r[k]) / 4, [x, y] = [of('x'), of('y')], half = 7, gap = 9;
  return strokes.map((s) => {
    const n = s.ribs.length;
    const ribs = s.ribs.map((r, i): Rib => {
      const { line, joint, terminal, meets } = r, tags = { ...(line ? { line } : {}), ...(joint ? { joint } : {}), ...(terminal ? { terminal } : {}), ...(meets === undefined ? {} : { meets }) };
      if (!s.closed) { const at = y + ((n - 1) / 2 - i) * gap; return { ...N(S(x + half, at, 270), S(x - half, at, 270)), round: 0, ...tags }; }
      const t = (r.r.a * Math.PI) / 180, [ux, uy] = [Math.sin(t), -Math.cos(t)];
      return { ...N(S(x + ux * 5, y + uy * 5, r.l.a), S(x + ux * 12, y + uy * 12, r.r.a)), ...tags };
    });
    return { ...s, ribs, round: 0, fair: false, ungraded: true, tucked: true };
  });
};

/** One glyph of two forms, and where each has room for the other. Its width runs evenly from the sans's to the serif's, and either form stands in the middle of it. */
export const changing = (sans: Draw, serif: Draw, inSans: Seat, inSerif: Seat): Draw => (m) => {
  const end = (SERF: number) => resolve({ wght: 100 + 600 * m.w, SERF, GRAD: 0 }, m.italic ? ITALIC : DESIGN);
  const a = sans(m), b = serif(m), x1 = mix(sans(end(0)).x1, serif(end(100)).x1, m.f), late = m.into || m.f * 100 > (STEP.from + STEP.to) / 2;
  const [u, v] = [shifted(a.strokes, (x1 - a.x1) / 2), shifted(b.strokes, (x1 - b.x1) / 2)];
  return { strokes: late ? [...tuck(u, inSerif(v)), ...v] : [...u, ...tuck(v, inSans(u))], x1 };
};
