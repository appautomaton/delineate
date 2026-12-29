/**
 * Renocrypt's symbols: money, the marks of an editor and a lawyer, quotation in French, and the signs that go with them.
 *
 * Each borrows its gesture from a letter or a figure it stands beside: ¢ and € are c's round, § an S said twice, £ a hook that
 * lands on a foot as the 2 does, ¥ the Y. Money is as wide as the figures. What stands in a ring is a capital drawn small, with
 * a pen of its own, so it is as dark as the ring and not a letter that has been shrunk.
 */

import type { Rib, Side, Stroke } from '../../src/glyph/stroke.ts';
import { S, bar, cut, ends, rib, shift, stem, turn, type Box } from '../../src/kit/shapes.ts';
import { across, diagonal, inset, ovals } from '../../src/kit/anatomy.ts';
import type { Body, Draw, Glyph } from '../../src/kit/spacing.ts';
import { C, M, R, T, capWidth } from './capitals.ts';
import { after, bowlEnd, diagW, fair, loop, openRound, pointThin, small, toPoint } from './parts.ts';
import { arm, arrowleft, half, mStem, mThin, mathAxis } from './signs.ts';
import { heavier, type Metrics } from './space.ts';

const top = (m: Metrics) => m.cap + m.capO;
/** A share of a figure's width, `more` of it at Black. */
const share = (m: Metrics, k: number, more = 0) => heavier(m, (q) => q.figure, k, more);
/** The bars that cross money: lighter than a capital's, for they cross what is already dark. */
const crossbar = (m: Metrics) => heavier(m, (k) => k.capThin, 0.82, -0.24);

// Money ———————————————————————————————————————————————————————————————————

/** ¢: a c as tall as the lowercase, raised to the middle of the figures, a slim bar through it as through the $. */
function cent(m: Metrics, x0: number): Body {
  const w = share(m, 0.86, 0.03);
  const lift = (m.cap - m.xh) / 2;
  const box: Box = { x0, x1: x0 + w, y0: lift - m.o, y1: lift + m.xh + m.o };
  const v = heavier(m, (k) => k.capStem, 0.54, -0.16) + 4 * m.light;
  const x = x0 + w * 0.53;
  const past = 72;
  return { strokes: [openRound(m, box, heavier(m, (k) => k.bowl, 0.96, -0.06), heavier(m, (k) => k.thin, 0.98, -0.06)), stem(x - v / 2, box.y0 - past, box.y1 + past, v)], x1: x0 + w };
}

/** £: a hook over the top that comes straight down and turns out onto its foot. */
function sterling(m: Metrics, x0: number): Body {
  const w = share(m, 0.98);
  const x1 = x0 + w;
  const sd = heavier(m, (k) => k.capStem, 0.96, -0.08);
  const th = heavier(m, (k) => k.capThin, 0.98, -0.06);
  const t = heavier(m, (k) => k.capThin, 1, -0.06);
  const xl = x0 + w * (0.215 - 0.02 * m.heavy);
  const { outer, inner } = ovals(m, { x0: xl, x1: x1 - w * 0.02, y0: top(m) - m.cap * 0.66, y1: top(m) }, sd, th);
  const yTurn = m.cap * 0.3;
  const hook = fair(
    m,
    {
      role: 'hook',
      ribs: [
        bowlEnd(m, inner, outer, { kind: 'figure', at: [1, 1], side: sd, innerLeft: true }),
        { l: S(inner.cx, top(m) - th, 180, m.ti), r: S(outer.cx, top(m), 180, m.t) },
        { l: S(xl + sd, m.cap * 0.68, 270, m.ti), r: S(xl, m.cap * 0.68, 270, m.t), line: true },
        { l: S(xl + sd, yTurn, 270, 0.55), r: S(xl, yTurn, 270, 0.55) },
        { l: S(x0 + w * 0.03 + sd * 0.92, t * 0.5, 232, 0.55), r: S(x0 + w * 0.03, t * 0.62, 226, 0.55), round: 0, joint: 'buried', meets: 1 },
      ],
    },
    { free: { 1: [w * 0.04, 0] } },
  );
  return { strokes: [hook, bar(x0, x1, t / 2, t), bar(x0 + w * 0.03, x0 + w * 0.74, m.cap * 0.42, crossbar(m))], x1 };
}

/** ¥: the Y as wide as a figure, its two bars on the stem. */
function yen(m: Metrics, x0: number): Body {
  const w = share(m, 1.1, 0.02);
  const wd = diagW(m, 0.94);
  const s = heavier(m, (k) => k.capStem, 0.96, -0.06);
  const cx = x0 + w / 2;
  const fork = m.cap * (0.44 + 0.02 * m.heavy);
  const hw = across(wd, w / 2, m.cap - fork);
  const t = crossbar(m);
  const apart = t + 34 + 14 * (1 - m.heavy);
  const low = m.cap * 0.16;
  const side = (x: number) => toPoint(ends(diagonal(x, m.cap, cx, fork, wd, { end: 'square' }), 'free', ['buried', 2]), 1, pointThin(m, 0.94));
  const across2 = (y: number) => bar(cx - w * 0.39, cx + w * 0.39, y, t);
  return { strokes: [side(x0 + hw / 2), side(x0 + w - hw / 2), ends(stem(cx - s / 2, 0, fork + s * 0.3, s), 'free', ['buried', 0]), across2(low), across2(low + apart)], x1: x0 + w };
}

/** €: the C's round as wide as a figure, two bars across its back that stand out on the left and stop short of its mouth. */
function euro(m: Metrics, x0: number): Body {
  const w = share(m, 1.06, 0.04);
  const x1 = x0 + w;
  const box: Box = { x0: x0 + w * 0.13, x1, y0: -m.capO, y1: top(m) };
  const t = crossbar(m);
  const apart = t + 38 - 8 * m.heavy + 22 * m.light;
  const mid = m.cap * 0.5;
  return {
    strokes: [
      openRound(m, box, heavier(m, (k) => k.capStem, 1, -0.1), heavier(m, (k) => k.capThin, 0.98, -0.08)),
      bar(x0, x0 + w * 0.76, mid + apart / 2, t),
      bar(x0, x0 + w * 0.71, mid - apart / 2, t),
    ],
    x1,
  };
}

// Marks ———————————————————————————————————————————————————————————————————

/**
 * §: an S said twice, the second the first turned half round, and an eye between them. Each comes over its bowl, down its
 * spine, round the eye's far side, and home into the other's spine.
 */
function section(m: Metrics, x0: number): Body {
  const w = share(m, 0.8, 0.04);
  const x1 = x0 + w;
  const [y0, y1] = [m.desc * 0.42, top(m)];
  const h = y1 - y0;
  const [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2];
  const sd = heavier(m, (k) => k.capStem, 0.86, -0.24);
  const th = heavier(m, (k) => k.capThin, 0.86, -0.24);
  const sp = heavier(m, (k) => k.capStem, 0.84, -0.26);
  const { t, ti } = small(m);
  const xb = x0 + w * 0.05;
  const { outer, inner } = ovals(m, { x0: xb, x1: x1 - w * 0.05, y0: y1 - h * 0.46, y1 }, sd, th);
  const lift = h * 0.165;
  const slant = -31 + 3 * m.heavy;
  const one = fair(
    m,
    {
      role: 'spine',
      ribs: [
        bowlEnd(m, inner, outer, { kind: 's', at: [1, 1], side: sd, innerLeft: true }),
        { l: S(inner.cx, y1 - th, 180, ti), r: S(outer.cx, y1, 180, t) },
        { l: S(xb + sd, y1 - h * 0.185, 270, ti), r: S(xb, y1 - h * 0.195, 270, t) },
        rib(cx, cy + lift, slant, sp, { t: 0.5 }),
        rib(x1 - sd / 2, cy - h * 0.02, 270, sd, { tl: t, tr: ti }),
        rib(cx + w * 0.1, cy - lift - w * (0.02 + 0.036 * m.light), 180 + 24, th * 0.8, { t: 0.6, round: 0, joint: 'buried', meets: 1 }),
      ],
    },
    { free: { 1: [w * 0.04, 0], 2: [h * 0.02, 0], 3: [0, 5], 4: [h * 0.03, 0] } },
  );
  const two = turn({ strokes: [ends(one, undefined, ['buried', 0])], advance: 0 }, cx, cy).strokes[0];
  return { strokes: [one, two], x1 };
}

/** °: the ring, at the top of the figures. */
function degree(m: Metrics, x0: number): Body {
  const w = heavier(m, (k) => k.stem, 0.74, -0.27);
  const d = m.cap * 0.235 + 2 * w - 14 * m.heavy;
  const box: Box = { x0, x1: x0 + d, y0: top(m) - d, y1: top(m) };
  return { strokes: [loop({ ...m, t: 0.565, ti: 0.565 }, box, inset(box, w, w * 0.95))], x1: box.x1 };
}

/** The place at which a capital is drawn `size` of its height with a pen `pen` wide, at every weight. */
function little(m: Metrics, size: number, pen: (m: Metrics) => number): Metrics {
  const at = (k: Metrics): Metrics => {
    const s = pen(k);
    return { ...k, cap: k.cap * size, capO: k.capO * size * 0.8, stem: s, capStem: s, capThin: s * 0.95, capBar: s * 0.95, capCounter: capWidth(k) * size - 2 * s };
  };
  return { ...at(m), black: at(m.black) };
}

/** A capital in a ring as tall as the capitals and a little more. */
const ringed = (letter: Draw<Metrics>, size: number, dx: number): Draw<Metrics> => (m, x0) => {
  const d = m.cap * (1.07 + 0.05 * m.heavy);
  const w = heavier(m, (k) => k.stem, 0.56, -0.24);
  const box: Box = { x0, x1: x0 + d * 1.01, y0: m.cap / 2 - d / 2, y1: m.cap / 2 + d / 2 };
  const k = little(m, size, (q) => heavier(q, (p) => p.stem, 0.68, -0.24));
  const inner = letter(k, 0);
  const at = shift({ strokes: inner.strokes, advance: 0 }, (box.x0 + box.x1 - inner.x1) / 2 + d * dx, (m.cap - k.cap) / 2);
  return { strokes: [loop({ ...m, t: 0.57, ti: 0.57 }, box, inset(box, w, w * 0.96)), ...after(1, at.strokes)], x1: box.x1 };
};

/** ™: a small T and M, hung from the top of the capitals. */
function trademark(m: Metrics, x0: number): Body {
  const k = little(m, 0.485, (q) => heavier(q, (p) => p.stem, 0.62, -0.22));
  const first = T(k, x0);
  const second = M(k, first.x1 + 34 - 8 * m.heavy);
  const at = shift({ strokes: [...first.strokes, ...after(first.strokes.length, second.strokes)], advance: 0 }, 0, m.cap - k.cap);
  return { strokes: at.strokes, x1: second.x1 };
}

/** •: the point, grown, at the middle of the lowercase. */
function bullet(m: Metrics, x0: number): Body {
  const w = 156 + 62 * m.heavy - 40 * m.light;
  const y = m.xh * 0.5;
  const at = { joint: 'free', terminal: 'stem' } as const;
  return { strokes: [{ role: 'dot', ribs: [rib(x0, y, 0, w, { line: true, ...at }), rib(x0 + w, y, 0, w, at)] }], x1: x0 + w };
}

// Quotation, math, arrows ————————————————————————————————————————————————————

/** One guillemet's stroke: the < small and steep, at the middle of the lowercase. */
function angle(m: Metrics, x0: number, y: number, first: number): Body {
  const w = heavier(m, (k) => k.stem, 0.8, -0.18);
  const rise = m.xh * (0.29 + 0.01 * m.heavy);
  const run = rise * 0.74;
  const tip = across(w, run, rise);
  const xt = x0 + tip / 2;
  return { strokes: [ends(arm(xt, y, xt + run, y + rise, w, 0), ['mitre', first + 1]), ends(arm(xt, y, xt + run, y - rise, w, 0), ['mitre', first])], x1: xt + run + (w / 2) * (rise / Math.hypot(run, rise)) };
}
const middle = (m: Metrics) => m.xh * 0.49;
const guil = (y: (m: Metrics) => number): Draw<Metrics> => (m, x0) => angle(m, x0, y(m), 0);
const guillemet = (y: (m: Metrics) => number): Draw<Metrics> => (m, x0) => {
  const a = angle(m, x0, y(m), 0);
  const b = angle(m, x0 + heavier(m, (k) => k.stem, 0.98, -0.12) + 78 - 16 * m.heavy, y(m), 2);
  return { strokes: [...a.strokes, ...b.strokes], x1: b.x1 };
};
const capMiddle = (m: Metrics) => m.cap * 0.5;

/** ÷: the minus between two points. */
function divide(m: Metrics, x0: number): Body {
  const h = half(m);
  const [cx, y] = [x0 + h, mathAxis(m)];
  const w = heavier(m, (k) => k.point, 0.92, -0.14);
  const off = mThin(m) / 2 + w / 2 + 50 - 8 * m.heavy;
  const at = { joint: 'free', terminal: 'stem' } as const;
  const dot = (cy: number): Stroke => ({ role: 'dot', ribs: [rib(cx - w / 2, cy, 0, w, { line: true, ...at }), rib(cx + w / 2, cy, 0, w, at)] });
  return { strokes: [bar(x0, x0 + 2 * h, y, mThin(m)), dot(y + off), dot(y - off)], x1: x0 + 2 * h };
}

/** ±: a plus raised over a minus. */
function plusminus(m: Metrics, x0: number): Body {
  const h = half(m);
  const cx = x0 + h;
  const t = heavier(m, mThin, 1, -0.12);
  const up = h * 0.86;
  const y = mathAxis(m) + h * 0.3;
  const s = heavier(m, mStem, 1, -0.1);
  const foot = y - up - 46 + 10 * m.heavy - t / 2;
  return { strokes: [bar(x0, x0 + 2 * h, y, t), stem(cx - s / 2, y - up, y + up, s), bar(x0, x0 + 2 * h, foot, t)], x1: x0 + 2 * h };
}

/** ↑: the ← turned a quarter, as tall as it is wide. */
function arrowup(m: Metrics, x0: number): Body {
  const a = arrowleft(m, 0);
  const y = mathAxis(m);
  const reach = m.cap * 0.29 + heavier(m, (k) => k.stem, 0.84, -0.14) * 0.36;
  // (x, y) about its own middle goes to (y, −x): what pointed left points up.
  const q = (p: Side): Side => ({ ...p, x: x0 + reach + (p.y - y), y: y + a.x1 / 2 - p.x, a: p.a - 90 });
  return { strokes: a.strokes.map((s) => ({ ...s, ribs: s.ribs.map((r): Rib => ({ ...r, l: q(r.l), r: q(r.r) })) })), x1: x0 + 2 * reach };
}

const DRAWN: [name: string, ch: string | undefined, draw: Glyph<Metrics>['draw']][] = [
  ['cent', '¢', cent],
  ['sterling', '£', sterling],
  ['yen', '¥', yen],
  ['Euro', '€', euro],
  ['section', '§', section],
  ['degree', '°', degree],
  ['copyright', '©', ringed(C, 0.57, -0.01)],
  ['registered', '®', ringed(R, 0.55, 0.02)],
  ['trademark', '™', trademark],
  ['bullet', '•', bullet],
  ['plusminus', '±', plusminus],
  ['divide', '÷', divide],
  ['arrowup', '↑', arrowup],
  ['arrowdown', '↓', { from: 'arrowup', move: 'turn', cy: mathAxis }],
  ['exclamdown', '¡', { from: 'exclam', move: 'turn', cy: (m) => m.xh / 2 }],
  ['questiondown', '¿', { from: 'question', move: 'turn', cy: (m) => m.xh / 2 }],
  ['guilsinglleft', '‹', guil(middle)],
  ['guilsinglright', '›', { from: 'guilsinglleft', move: 'flip' }],
  ['guillemotleft', '«', guillemet(middle)],
  ['guillemotright', '»', { from: 'guillemotleft', move: 'flip' }],
  ['guilsinglleft.case', undefined, guil(capMiddle)],
  ['guilsinglright.case', undefined, { from: 'guilsinglleft.case', move: 'flip' }],
  ['guillemotleft.case', undefined, guillemet(capMiddle)],
  ['guillemotright.case', undefined, { from: 'guillemotleft.case', move: 'flip' }],
];

/** The symbols and their case-sensitive alternates, in the font's order. */
export const SYMBOLS: Glyph<Metrics>[] = DRAWN.map(([name, ch, draw]) => ({ name, ...(ch ? { unicode: ch.codePointAt(0) } : {}), draw }));
