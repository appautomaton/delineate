/**
 * Delineate's accents, and the letters that carry one. Every mark is a cut of the chisel: broad where it is entered, narrow
 * where it leaves, its ends level. The dieresis is the i's own two dots on the i's own line.
 */

import type { Drawn, GlyphDef } from '../../src/face.ts';
import type { Stroke } from '../../src/glyph/stroke.ts';
import { WESTERN_LATIN_DIACRITICS, type DiacriticSpec, type MarkKind } from '../../src/kit/diacritics.ts';
import type { Glyph } from '../../src/kit/spacing.ts';
import { N, S, at, dot, leg, quad, ring } from './parts.ts';
import type { Metrics } from './space.ts';

type Mark = MarkKind | 'tick';
type Spec = Omit<DiacriticSpec, 'mark' | 'kernBase'> & { mark: Mark };
/** Czech, beside western Latin; its d and t take their caron as a tick at the shoulder. */
const CZECH: [string, string, string, Mark][] = [
  ['Ecaron', 'Ě', 'E', 'caron'], ['ecaron', 'ě', 'e', 'caron'], ['Rcaron', 'Ř', 'R', 'caron'], ['rcaron', 'ř', 'r', 'caron'], ['Ncaron', 'Ň', 'N', 'caron'], ['ncaron', 'ň', 'n', 'caron'],
  ['Uring', 'Ů', 'U', 'ring'], ['uring', 'ů', 'u', 'ring'], ['Dcaron', 'Ď', 'D', 'caron'], ['dcaron', 'ď', 'd', 'tick'], ['Tcaron', 'Ť', 'T', 'caron'], ['tcaron', 'ť', 't', 'tick'],
];
const ACCENTED: Spec[] = [...WESTERN_LATIN_DIACRITICS, ...CZECH.map(([name, ch, base, mark]): Spec => ({ name, unicode: ch.codePointAt(0)!, base, mark, placement: 'top', upper: base < 'a' }))];

/** Where a mark stands: over x, its foot at y; and whether its letter is a capital, or a bare stem, whose neighbours stand close. */
interface Seat { x: number; y: number; upper: boolean; narrow: boolean }

const acute = (m: Metrics, { x, y, upper, narrow }: Seat, way: 1 | -1): Stroke[] => {
  const { q } = m, h = upper ? 128 : 150, slim = narrow ? 0.84 : 1, wt = q(38, 146, 44, 148) * slim, wb = q(22, 74, 16, 50) * slim, run = narrow ? 44 : 84, X = (v: number) => x + way * v;
  const t = [X(run - wt * 0.42), X(run + wt * 0.58)].sort((a, b) => a - b), f = [X(-run * 0.62 - wb * 0.4), X(-run * 0.62 + wb * 0.6)].sort((a, b) => a - b);
  return [leg(t[0], t[1], y + h, f[0], f[1], y)];
};
const hat = (m: Metrics, { x, y, upper, narrow }: Seat, up: boolean): Stroke[] => {
  const { q } = m, h = upper ? 118 : 138, half = narrow ? q(82, 98, 86, 104) : q(128, 162, 128, 156), w = q(30, 112, 24, 78) * (narrow ? 0.82 : 1), pt = q(34, 116, 26, 72) * (narrow ? 0.9 : 1), a: [number, number] = [x - pt / 2, x + pt / 2], y1 = y + h;
  return up ? [leg(...a, y1, x - half, x - half + w, y), leg(...a, y1, x + half - w, x + half, y)] : [leg(x - half, x - half + w, y1, ...a, y), leg(x + half - w, x + half, y1, ...a, y)];
};
const dieresis = (m: Metrics, { x, upper, narrow, y }: Seat): Stroke[] => {
  const { q, f } = m, w = q(32, 112, 48, 118), h = q(66, 104, 48, 118), d = q(98, 92, 92, 88) * (narrow ? 0.77 : 1), cy = upper ? y + h / 2 + 8 : q(655, 641, 622, 625);
  return [-1, 1].map((k) => dot(x + k * d, cy, w, h, f));
};
const tilde = (m: Metrics, { x, y, upper, narrow }: Seat): Stroke[] => {
  const { q } = m, W = q(272, 330, 272, 320) * (narrow ? 0.84 : 1), t = q(25, 88, 22, 66), h = q(28, 22, 28, 24), c = y + (upper ? 54 : 66), k = 0.6, X = (v: number) => x - W / 2 + v;
  return [{ role: 'spine', ribs: [
    N(S(X(0), c - h + t * 0.05, 58, k), S(X(t * 0.84), c - h - t * 0.48, 58, k)), N(S(X(W * 0.29), c + h + t / 2, 0, k), S(X(W * 0.31), c + h - t / 2, 0, k)),
    N(S(X(W * 0.69), c - h + t / 2, 0, k), S(X(W * 0.71), c - h - t / 2, 0, k)), N(S(X(W - t * 0.84), c + h + t * 0.48, 58, k), S(X(W), c + h - t * 0.05, 58, k)),
  ] }];
};
const circle = (m: Metrics, { x, y, upper }: Seat): Stroke[] => { const D = m.q(150, 214, 150, 204), y0 = y - (upper ? 34 : 6); return [ring(m, x - D / 2, D, y0, y0 + D, m.q(22, 62, 26, 60), m.q(21, 58, 18, 36), 0.56, 0.56)]; };
/** One slanted cut under the letter. */
const cedilla = (m: Metrics, { x, y }: Seat): Stroke[] => { const w = m.q(34, 120, 38, 112), b = m.q(20, 66, 14, 44); return [quad([x + w * 0.62, y + 8], [x - w * 0.38, y + 8], [x - 66 + b, y - 176], [x - 66, y - 176])]; };
const tick = (m: Metrics, { x }: Seat): Stroke[] => { const w = m.q(32, 108, 36, 104), b = m.q(20, 60, 14, 42), y = m.asc - 4; return [leg(x, x + w, y, x - 6, x - 6 + b, y - 190)]; };
const DRAW: Record<Mark, (m: Metrics, at: Seat) => Stroke[]> = { acute: (m, s) => acute(m, s, 1), grave: (m, s) => acute(m, s, -1), circumflex: (m, s) => hat(m, s, true), caron: (m, s) => hat(m, s, false), dieresis, tilde, ring: circle, cedilla, tick };

/** Marks that stand alone. */
export const SPACING_MARKS: Glyph<Metrics>[] = ([['grave', 0x60], ['acute', 0xb4], ['circumflex', 0x2c6], ['caron', 0x2c7], ['dieresis', 0xa8], ['tilde', 0x2dc]] as const).map(([name, unicode]) => ({
  name, unicode, draw: at((m) => ({ strokes: DRAW[name](m, { x: 150, y: m.xh + 72, upper: false, narrow: false }), x1: 300 })),
}));

/** Where a letter's middle is, as a share of its body's width: open sides weigh less, and a stem at one side more. */
const MIDDLE: Record<string, number> = { a: 0.5, c: 0.54, C: 0.54, e: 0.51, E: 0.52, r: 0.44, R: 0.46, D: 0.46, n: 0.5 };

/** Every accented letter: its letter as spaced, with its mark; only ď and ť are wider, by the tick that stands outside them. */
export function accented(glyphs: readonly GlyphDef<Metrics>[], bodies: readonly Glyph<Metrics>[]): GlyphDef<Metrics>[] {
  const spaced = new Map(glyphs.map((g) => [g.name, g])), plain = new Map(bodies.map((g) => [g.name, g]));
  // Where the font has a written a, its accented letters are written too.
  const all = spaced.has('a.serif') ? [...ACCENTED, ...ACCENTED.filter((s) => s.base === 'a').map((s) => ({ ...s, name: `${s.name}.serif`, unicode: undefined, base: 'a.serif' }))] : ACCENTED;
  return all.map((spec) => ({
    name: spec.name,
    ...(spec.unicode === undefined ? {} : { unicode: spec.unicode }),
    draw: (m): Drawn => {
      const letter = spaced.get(spec.base)!.draw(m), draw = plain.get(spec.base)!.draw;
      if (typeof draw !== 'function') throw new Error(`${spec.name}: ${spec.base} has no body of its own`);
      const body = draw(m, 0), left = letter.strokes[0].ribs[0].l.x - body.strokes[0].ribs[0].l.x, tall = spec.upper ? m.cap : m.xh;
      const x = spec.mark === 'tick' ? left + body.x1 + (spec.base === 't' ? -m.q(20, 10, 40, 40) : m.q(44, 34, 40, 30)) : left + body.x1 * (MIDDLE[spec.base] ?? 0.5);
      const seat: Seat = { x, y: spec.placement === 'bottom' ? 0 : tall + (spec.upper ? 46 : m.q(84, 74, 84, 78)), upper: spec.upper, narrow: spec.base === 'dotlessi' || spec.base === 'I' };
      return { advance: spec.mark === 'tick' ? letter.advance + m.q(70, 96, 70, 80) : letter.advance, strokes: [...letter.strokes, ...DRAW[spec.mark](m, seat)] };
    },
  }));
}
