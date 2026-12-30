/**
 * Renocrypt's accents, and the seventy-two letters that carry one: western Latin's sixty, and Czech's dozen more.
 *
 *   accented(glyphs)   every accented letter, from the spaced glyphs they stand on: the letter's own drawing, advance and
 *                      sides, with its mark over or under it
 *
 * An accent is one even stroke, lighter than a stem and lighter still with weight, so it keeps its shape in the little room it
 * has. The dieresis is two of the i's dots, on the i's own line, so `ï` beside `i` reads as one more dot and not as another
 * height. Over a capital every mark is flatter and stands nearer, for the line above. Every point is a sum of terms linear in
 * weight, so a mark needs no drawing of its own anywhere on the axes.
 */

import type { Drawn, GlyphDef } from '../../src/face.ts';
import type { Rib, Stroke } from '../../src/glyph/stroke.ts';
import { WESTERN_LATIN_DIACRITICS, type DiacriticSpec, type MarkKind } from '../../src/kit/diacritics.ts';
import { S, cut, ends, rib, type Box } from '../../src/kit/shapes.ts';
import { inset } from '../../src/kit/anatomy.ts';
import { disc, fair, loop, blend } from './parts.ts';
import { squared } from './serifs.ts';
import { heavier, type Metrics } from './space.ts';

type Mark = MarkKind | 'tick';
/** Czech, beside what western Latin has. Its d and t take their caron as a tick at the shoulder, for a hat would not clear their stems. */
const CZECH: [string, string, string, Mark][] = [
  ['Ecaron', 'Ě', 'E', 'caron'], ['ecaron', 'ě', 'e', 'caron'],
  ['Rcaron', 'Ř', 'R', 'caron'], ['rcaron', 'ř', 'r', 'caron'],
  ['Ncaron', 'Ň', 'N', 'caron'], ['ncaron', 'ň', 'n', 'caron'],
  ['Uring', 'Ů', 'U', 'ring'], ['uring', 'ů', 'u', 'ring'],
  ['Dcaron', 'Ď', 'D', 'caron'], ['dcaron', 'ď', 'd', 'tick'],
  ['Tcaron', 'Ť', 'T', 'caron'], ['tcaron', 'ť', 't', 'tick'],
];
type Spec = Omit<DiacriticSpec, 'mark' | 'kernBase'> & { mark: Mark };
const ACCENTED: Spec[] = [
  ...WESTERN_LATIN_DIACRITICS,
  ...CZECH.map(([name, ch, base, mark]): Spec => ({ name, unicode: ch.codePointAt(0)!, base, mark, placement: 'top', upper: base < 'a' })),
];

/** Where a mark stands: its middle, the top of the letter under it, and what kind of letter that is. */
interface Seat {
  cx: number;
  y: number;
  upper: boolean;
  /** On a stem alone (i, I): narrower, for its neighbours stand close. */
  narrow: boolean;
  /** How much narrower a mark stands on each side of a letter that ends in an open arm (r), so as not to reach past it. */
  trim: number;
  /** The right edge of the letter's stem, where a tick stands beside it. */
  stem: number;
}

const RAD = Math.PI / 180;
const free = { joint: 'free', terminal: 'diagonal' } as const;

/** An accent's stroke. */
const pen = (m: Metrics) => heavier(m, (k) => k.stem, 0.84, -0.25);
/** How tall a mark stands from its foot to the i's dot's top, or over a capital. */
const tall = (m: Metrics, upper: boolean) => (upper ? 132 + 14 * m.heavy : 164 + 12 * m.heavy - 6 * m.light);
/** The white under it. */
const gap = (m: Metrics, upper: boolean) => (upper ? 62 - 12 * m.heavy : 88 - 16 * m.heavy);

/** ´ and `: a stroke at 54°, a little heavier where it is entered, its ends cut as every end is, nearly square. Over an i it stands steeper. */
function acute(m: Metrics, at: Seat, way: 1 | -1): Stroke[] {
  const h = tall(m, at.upper);
  const a = at.upper ? 46 : at.narrow ? 59 : 54;
  const run = h / Math.tan(a * RAD);
  const w = pen(m);
  const y = at.y + gap(m, at.upper);
  // Its middle leans over the letter's, toward the side it falls from.
  const x = at.cx - way * run * (at.narrow ? 0.5 : 0.4);
  const turn = (deg: number) => (way > 0 ? deg : 180 - deg);
  const square = turn(a - 90 + 18);
  return [
    {
      role: 'diagonal',
      ribs: [
        { ...cut(x, y, turn(a), w * 0.74, square, free), line: true },
        cut(x + way * run, y + h, turn(a), w, square, free),
      ],
    },
  ];
}

/** ˆ and ˇ: one stroke bent to a point, its two ends cut as the acute's. */
function chevron(m: Metrics, at: Seat, up: boolean): Stroke[] {
  const w = heavier(m, (k) => k.stem, 0.76, -0.27);
  const wide = at.narrow ? (at.upper ? 84 + 12 * m.heavy : 73 - 4 * m.display + 23 * m.heavy) : 118 + 30 * m.heavy - at.trim;
  const half = wide - 10 * m.light;
  const a = at.upper ? 34 : 39 - 3 * m.heavy;
  const [c, s] = [Math.cos(a * RAD), Math.sin(a * RAD)];
  // As steep at every weight, or at Black it would lie down into a macron.
  const h = (half * s + w) / c;
  const y = at.y + gap(m, at.upper) + (at.upper ? 0 : 6);
  // Drawn as a roof from left to right, its ends cut back from square by a fifth, then turned over for the caron.
  const lean = w * 0.32;
  const end = (side: 1 | -1): Rib => {
    const [ox, oy] = [side * half - side * lean * c * 0.5, 0];
    const upperPt = S(at.cx + ox + side * w * s * 0.5 + side * lean * c * 0.5, oy + w * c - lean * s * 0.5, -side * a);
    const lowerPt = S(at.cx + ox - side * w * s * 0.5, oy, -side * a);
    return { l: upperPt, r: lowerPt, ...free };
  };
  const roof: Rib[] = [{ ...end(-1), line: true }, { l: S(at.cx, h, 0), r: S(at.cx, h - w / c, 0), line: true }, end(1)];
  const place = (p: Rib['l']) => (up ? { ...p, y: y + p.y } : { ...p, y: y + h - p.y, a: -p.a });
  return [{ role: 'diagonal', fair: false, ribs: roof.map((r) => (up ? { ...r, l: place(r.l), r: place(r.r) } : { ...r, l: place(r.r), r: place(r.l) })) }];
}

/** ¨: two of the i's dots, a little smaller, on its line. */
function dieresis(m: Metrics, at: Seat): Stroke[] {
  const small = at.narrow && !at.upper;
  const w = heavier(m, (k) => k.dotW, small ? 0.64 : at.narrow ? 0.8 : 0.92, small ? -0.13 : at.narrow ? -0.29 : -0.16);
  const h = m.dotH;
  const y = at.upper ? at.y + gap(m, true) + 14 : m.dotTop - m.dotH;
  const white = (small ? 45 - 11 * m.display - 11 * m.heavy : at.narrow ? 50 - 16 * m.heavy : 76 - 14 * m.heavy) + 14 * m.light;
  const dot = (cx: number): Stroke => disc(cx, y + h / 2, w, h * (small ? 0.68 : 0.96));
  return [dot(at.cx - (white + w) / 2), dot(at.cx + (white + w) / 2)];
}

/** ˜: the math tilde's wave, small. */
function tilde(m: Metrics, at: Seat): Stroke[] {
  const h = 122 + 32 * m.heavy - 6 * m.light;
  const amp = 27 + 5 * m.heavy;
  const w = heavier(m, (k) => k.thin, 0.86, -0.2);
  const y = at.y + gap(m, at.upper) + (at.upper ? 44 : 64) + 10 * m.heavy;
  const end = { t: 0.62, round: m.round * 0.6, joint: 'free', terminal: 'curve' } as const;
  const wave: Stroke = {
    role: 'spine',
    ribs: [
      cut(at.cx - h, y - amp * 0.62, 52, w * 0.98, 118, end),
      rib(at.cx - h * 0.44, y + amp, 0, w, { tin: 0.62, tout: 0.95 }),
      rib(at.cx, y, -30, w * 1.04, { t: 0.35 }),
      rib(at.cx + h * 0.44, y - amp, 0, w, { tin: 0.95, tout: 0.62 }),
      cut(at.cx + h, y + amp * 0.62, 52, w * 0.98, 118, end),
    ],
  };
  return [fair(m, wave, { free: { 1: [h * 0.1, 0], 2: [0, 6], 3: [h * 0.1, 0] } })];
}

/** ˚: a small o, as round as it is tall. */
function ring(m: Metrics, at: Seat): Stroke[] {
  const w = heavier(m, (k) => k.stem, 0.6, -0.26);
  const d = 88 + 2 * w - 6 * m.heavy;
  const y = at.y + (at.upper ? 16 : 44) - (at.upper ? -8 : 12) * m.heavy + 8 * m.light;
  const box: Box = { x0: at.cx - d / 2, x1: at.cx + d / 2, y0: y, y1: y + d };
  return [loop({ ...m, t: 0.56, ti: 0.56 }, box, inset(box, w, w * 0.95))];
}

/** ¸: a short stem out of the round's foot into a hook that turns under it, its end cut as c's is. `at.y` is the round's foot. */
function cedilla(m: Metrics, at: Seat): Stroke[] {
  const w = heavier(m, (k) => k.stem, 0.66, -0.2);
  const neck = heavier(m, (k) => k.stem, 0.62, -0.2);
  const top = at.y - 26 + 10 * m.heavy;
  const foot = m.desc - 10 - 12 * m.heavy;
  const right = at.cx + 74 + 20 * m.heavy - 6 * m.light;
  const left = at.cx - 88 - 26 * m.heavy;
  const xn = at.cx - 22;
  return [
    ends({ role: 'stem', ribs: [rib(xn, at.y + m.thin * 0.5, 270, neck, { line: true }), rib(xn, top - w * 0.5, 270, neck)] }, ['buried', 0], ['buried', 2]),
    fair(m, {
      role: 'tail',
      ribs: [
        rib(xn - neck / 2, top - w / 2, 0, w, { t: 0.6, joint: 'buried', meets: 1, round: 0 }),
        rib(right - w / 2, (top + foot) / 2, 270, w, { t: 0.58 }),
        rib(at.cx - 14, foot + w * 0.47, 180, w * 0.94, { t: 0.58 }),
        cut(left, foot + w * 0.62 + 10, 158, w * 0.94, 84, { t: 0.6, joint: 'free', terminal: 'curve' }),
      ],
    }),
  ];
}

/** The caron of d and t: a tick beside the stem, hung from the ascender and narrowing to its foot as the straight quote's does. */
const beside = (m: Metrics, at: Seat) => ({ x: at.stem + 38 - 14 * m.heavy, w: heavier(m, (k) => k.stem, 0.84, -0.22) });
function tick(m: Metrics, at: Seat): Stroke[] {
  const { x, w } = beside(m, at);
  const h = 158 + 14 * m.heavy;
  const end = { joint: 'free', terminal: 'stem' } as const;
  return [{ role: 'stem', ribs: [{ l: S(x + w, m.asc, 270), r: S(x, m.asc, 270), line: true, ...end }, { l: S(x + w * 0.62, m.asc - h, 270), r: S(x + w * 0.06, m.asc - h, 270), ...end }] }];
}

const DRAW: Record<Mark, (m: Metrics, at: Seat) => Stroke[]> = {
  acute: (m, at) => acute(m, at, 1),
  grave: (m, at) => acute(m, at, -1),
  circumflex: (m, at) => chevron(m, at, true),
  caron: (m, at) => chevron(m, at, false),
  dieresis, tilde, ring, cedilla, tick,
};

/** What an eye takes for the middle of a letter's top, against the middle of its ink there: an open side weighs less. The italic's i leans to its stroke out. */
const LEAN: Record<string, number> = { a: -6, C: 10, c: 6, E: -8, n: 4, r: -4 };

/** Where a mark stands on a letter: over the middle of what stands in its upper part, or under the foot of its round. A serif is no part of that. */
function seat(base: Drawn, m: Metrics, spec: Spec): Seat {
  const height = spec.upper ? m.cap : m.xh;
  const over = /^[aceosCOS]$/.test(spec.base) ? (spec.upper ? m.capO : m.o) : 0;
  const ribs = base.strokes.filter((s) => !s.ungraded).flatMap((s) => s.ribs.map((r) => [r.l, r.r]));
  const narrow = spec.base === 'dotlessi' || spec.base === 'I';
  const trim = spec.base === 'r' ? 8 : 0;
  const tall = ribs.reduce((a, b) => (Math.max(b[0].y, b[1].y) > Math.max(a[0].y, a[1].y) ? b : a));
  const stem = Math.max(tall[0].x, tall[1].x);
  if (spec.placement === 'bottom') {
    const low = ribs.reduce((a, b) => (Math.min(b[0].y, b[1].y) < Math.min(a[0].y, a[1].y) ? b : a));
    return { cx: low[0].y < low[1].y ? low[0].x : low[1].x, y: -over, upper: spec.upper, narrow, trim, stem };
  }
  const xs = ribs.filter((r) => Math.max(r[0].y, r[1].y) > height * 0.4).flatMap((r) => [r[0].x, r[1].x]);
  return { cx: (Math.min(...xs) + Math.max(...xs)) / 2 + (LEAN[spec.base] ?? 0) + (spec.base === 'dotlessi' ? 7 * m.italic : 0), y: height + over, upper: spec.upper, narrow, trim, stem };
}

/** Every accented letter, each its letter as spaced, with its mark; only the ď is wider than its d, by the tick that stands outside it. */
export function accented(glyphs: readonly GlyphDef<Metrics>[]): GlyphDef<Metrics>[] {
  const byName = new Map(glyphs.map((g) => [g.name, g]));
  return ACCENTED.map((spec) => {
    const base = byName.get(spec.base);
    if (!base) throw new Error(`Renocrypt has no ${spec.base} for ${spec.name} to stand on`);
    return {
      name: spec.name,
      unicode: spec.unicode,
      draw: (m) => {
        const letter = base.draw(m);
        // Drawn where the letter is solved, and run between: see `settled`.
        const places = m.corners().map(([k, share]) => ({ k, share, base: k === m ? letter : base.draw(k) }));
        const mark = squared(blend(places.map(({ k, share, base }) => [DRAW[spec.mark](k, seat(base, k, spec)), share])), m);
        // A mark's strokes count from the letter's own.
        const n = letter.strokes.length;
        const meets = (r: Rib): Rib => (r.meets ? { ...r, meets: r.meets + n - 1 } : r);
        const past = (k: Metrics, on: Drawn) => {
          const { x, w } = beside(k, seat(on, k, spec));
          return x + w + k.sb * 0.55;
        };
        const advance = spec.name === 'dcaron' ? places.reduce((n, { k, share, base }) => n + past(k, base) * share, 0) : letter.advance;
        return { advance, strokes: [...letter.strokes, ...mark.map((s) => ({ ...s, ribs: s.ribs.map(meets) }))] };
      },
    };
  });
}
