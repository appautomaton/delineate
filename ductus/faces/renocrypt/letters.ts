/**
 * Renocrypt's letters, each a few strokes drawn from the metrics of one place.
 *
 * Letters are built the way a type designer builds them: n and o first, the rest from their
 * stems, arches and bowls — u is n turned, b is d mirrored, p is q mirrored, f is t's pipe
 * turned over. Each draws its body from the left edge it is given and says where the body ends;
 * glyphs.ts gives them their serifs (serifs.ts) and has them spaced. The letters the italic
 * writes in its own way are in italics.ts.
 */

import type { Stroke } from '../../src/glyph/stroke.ts';
import { S, bar, cut, ends, flip, flop, oval, rib, shift, stem, turn, type Box } from '../../src/kit/shapes.ts';
import { across, diagonal, hook, inset, ovals } from '../../src/kit/anatomy.ts';
import { add, mul, sub, unit } from '../../src/glyph/geometry.ts';
import type { Point } from '../../src/sfnt/types.ts';
import type { Body, Draw, Glyph } from '../../src/kit/spacing.ts';
import { LEG, arch, arm, bend, bowlEnd, bowlRight, crossing, diagBody, diagW, dot, dotH, dotTop, fair, footed, loop, neck, nWidth, openRound, pipe, point, pointThin, pointW, serpentine, stub, toPoint } from './parts.ts';
import { gradeShift, heavier, type Metrics } from './space.ts';

/** A round letter's width, `k` of the n at Regular and a little less at Black, where the n widens to keep its counter. */
export const roundW = (m: Metrics, k: number) => heavier(m, nWidth, k, -0.06 * k);

// Arches ———————————————————————————————————————————————————————————————————

export function n(m: Metrics, x0: number): Body {
  const xr = x0 + m.stem + m.counter;
  return { strokes: [stem(x0, 0, m.xh, m.stem), ends(arch(m, x0, xr), ['spring', 0])], x1: xr + m.stem };
}

export function h(m: Metrics, x0: number): Body {
  const d = n(m, x0);
  d.strokes[0] = stem(x0, 0, m.asc, m.stem);
  return d;
}

/** Two arches, each counter 0.92 of n's, as Helvetica's and Geist's; heavy, the middle stem slims, so the m stays open. */
export function mm(m: Metrics, x0: number): Body {
  // Each a sum of terms linear in weight, so the advance interpolates exactly.
  const c = m.counter * 0.92;
  const mid = m.stem - 19 * m.heavy;
  const x1 = x0 + m.stem + c;
  const x2 = x1 + mid + c;
  // The middle stem stands straight up to where the second arch springs from it, and the first
  // arch's shoulder is what the second's neck is measured to.
  const first = arch(m, x0, x1, { leg: mid, legTop: m.crotch + m.xh * 0.04 });
  const second = arch(m, x1 + mid - m.stem, x2, { beside: first });
  return { strokes: [stem(x0, 0, m.xh, m.stem), ends(first, ['spring', 0]), ends(second, ['spring', 1])], x1: x2 + m.stem };
}

/** The n without its second leg: its arch, cut off past the crown. The body ends where the arm does. */
function r(m: Metrics, x0: number): Body {
  const shoulder = ends(arm(m, x0), ['spring', 0]);
  return { strokes: [stem(x0, 0, m.xh, m.stem), shoulder], x1: shoulder.ribs[2].l.x };
}

// Rounds ———————————————————————————————————————————————————————————————————

/** The o: 1.165 n wide, a little less at Black, its counter what its sides leave. */
export function o(m: Metrics, x0: number, w = roundW(m, 1.165)): Body {
  const box: Box = { x0, x1: x0 + w, y0: -m.o, y1: m.xh + m.o };
  return { strokes: [loop(m, box, inset(box, m.bowl, m.thin))], x1: box.x1 };
}

/** d's and q's bowl on a stem, 1.11 n wide, a little less at Black. */
function bowlStem(m: Metrics, x0: number, y0: number, y1: number): Body {
  const xs = x0 + roundW(m, 1.11) - m.stem;
  return { strokes: [stem(xs, y0, y1, m.stem), bowlRight(m, x0, xs)], x1: xs + m.stem };
}

const d = (m: Metrics, x0: number) => bowlStem(m, x0, 0, m.asc);
const q = (m: Metrics, x0: number) => bowlStem(m, x0, m.desc, m.xh);

/**
 * The c: an o opened on the right, 1.11 n wide, a little less at Black, near the o's proportion. Its
 * body is its box, not its terminals, so its advance is linear in weight and does not change
 * with aperture: animating APRT never reflows a line.
 */
function c(m: Metrics, x0: number): Body {
  const w = roundW(m, 1.11);
  const box = { x0, x1: x0 + w, y0: -m.o, y1: m.xh + m.o };
  return { strokes: [openRound(m, box, m.bowl, m.thin)], x1: box.x1 };
}

/**
 * e: 1.10 n wide, a little less at Black, near the o's proportion; its lower end at e's θ. Its bar is
 * centred at 0.525 of the x-height, falling to 0.51 at Black, and thins against the face's bar
 * as the weight rises (0.94 of it at Regular, 0.77 at Black, about 104, as Geist's and SF's), so
 * the eye above it stays open as the bowl thickens round it.
 */
export function e(m: Metrics, x0: number, w = roundW(m, 1.1)): Body {
  const box: Box = { x0, x1: x0 + w, y0: -m.o, y1: m.xh + m.o };
  const ib = inset(box, m.bowl, m.thin);
  const { outer, inner } = ovals(m, box, m.bowl, m.thin);
  const ring = loop(m, box, ib).ribs;
  const yb = m.xh * (0.525 - 0.015 * m.heavy);
  const barW = heavier(m, (k) => k.bar, 0.94, -0.17);
  const side = (y: number, line = false) => ({ l: S(ib.x1, y, 90, m.ti), r: S(box.x1, y, 90, m.t), ...(line ? { line: true, round: 0 } : {}) });
  // Outside, the shoulder starts its turn from the bar's own height, so it is as round as the o's however heavy the bar.
  const shoulder = side(yb + barW / 2);
  shoulder.r.y = yb - barW * 0.2;
  // Heavy, the lower end is cut nearer level, but never so near that its inner corner drops below the counter it leaves.
  const cut = 0.8 - (0.3 - 0.14 * (m.ap - 0.8)) * m.heavy;
  return {
    strokes: [
      ends(fair(m, { role: 'bowl', ribs: [side(yb - barW / 2, true), shoulder, ring[2], ring[3], ring[0], bowlEnd({ ...m, term: m.term * cut }, inner, outer, { kind: 'e', at: [1, -1], side: m.bowl, innerLeft: true })] }), ['buried', 1]),
      // Both its ends lie well inside the bowl: the outside turns in beside the bar, and would leave its corner standing.
      ends(bar(box.x0 + m.bowl * 0.45, box.x1 - m.bowl * 0.45, yb, barW, { left: 0, right: 0 }), ['buried', 0], ['buried', 0]),
    ],
    x1: box.x1,
  };
}

/** The a's belly, from x0 to a stem whose left edge is xs: it leaves the stem rising a little, so its top arches instead of sagging, and springs back into it at its foot. */
export function belly(m: Metrics, x0: number, xs: number, s = m.stem): Stroke {
  const bw = heavier(m, (k) => k.bowl, 0.92, -0.08);
  const thinB = heavier(m, (k) => k.thin, 0.88, -0.15);
  // Its middle line keeps its height at every weight, so the bar thickens up and down alike.
  const yTop = m.xh * (0.525 - 0.005 * m.heavy) + thinB / 2;
  const yMid = m.xh * (0.27 - 0.005 * m.heavy);
  const cxo = x0 + (xs - x0) * 0.48;
  const cxi = x0 + bw + (xs - x0 - bw) * 0.47;
  const bowl = footed(
    m,
    {
      role: 'bowl',
      ribs: [
        { l: S(xs + 0.5, yTop - thinB + m.xh * 0.03, 189, 0.5), r: S(xs + s * 0.25, yTop + m.xh * 0.045, 189, 0.5), round: 0, joint: 'buried', meets: 0 },
        { l: S(x0 + bw, yMid + m.xh * 0.01, 270, 0.6, 0.66), r: S(x0, yMid, 270, 0.6, 0.66) },
        { l: S(cxi, -m.o + thinB, 0, 0.62, 0.6), r: S(cxo, -m.o, 0, m.t, 0.62) },
      ],
    },
    xs,
    aFoot(m),
    s * 0.76,
  );
  return fair(m, bowl, { free: { 1: [m.xh * 0.03, 0], 2: [(xs + s - x0) * 0.05, 0] } });
}

/** Where the belly's foot meets the stem. */
export const aFoot = (m: Metrics) => m.xh * (0.33 - 0.03 * m.heavy);

/**
 * a: as wide as the n, and a small tail past it. One stroke comes in from the tail, up the stem and over a shoulder as round
 * as the belly, to c's upper end mirrored. The belly leaves the stem rising a little at a middle line that keeps its height,
 * 0.525 of the x-height, and its foot springs back into the stem by the bowl's neck.
 */
function a(m: Metrics, x0: number): Body {
  const s = m.stem;
  const w = roundW(m, 1.0);
  const xs = x0 + w - s;
  const top = m.xh + m.o;
  const thinTop = heavier(m, (k) => k.thin, 0.98, -0.06);
  const xU0 = x0 + w * 0.03;
  const outer = oval(xU0, xs + s, -m.o, top, m.t);
  const inner = oval(xU0 + m.bowl * 0.95, xs, -m.o + thinTop, top - thinTop, m.ti);
  const yTurn = m.xh * LEG;
  const tail = 30 + 0.16 * s;
  const tailW = m.thin * (0.86 - 0.12 * m.heavy);
  const shoulder = fair(m, {
    role: 'hook',
    ribs: [
      { l: S(xs + s + tail, 0, 180, 0.6), r: S(xs + s + tail * 0.82, tailW, 180, 0.6), joint: 'free', terminal: 'curve' },
      // Heavy, the turn gathers sooner, so the stem is straight again where the belly's foot meets it.
      { l: S(xs, tailW + tail * (1.3 - 0.48 * m.heavy), 90, 0.6), r: S(xs + s, tailW + tail * 0.62, 90, 0.6), line: true },
      // The bar hides the foot of the white above it, so that white turns higher and further right than the outside: what is seen is a whole arch, as round as the belly's. A hairline's two sides stay together.
      { l: S(xs, yTurn + m.xh * 0.1 * (1 - m.light), 90, 0.68 - 0.04 * m.light), r: S(xs + s, yTurn, 90, m.t) },
      { l: S(inner.cx + (xs - inner.cx) * 0.1 * (1 - m.light), top - thinTop, 180, m.ti, 0.68 - 0.04 * m.light), r: S(outer.cx, top, 180, m.t) },
      bowlEnd(m, inner, outer, { kind: 'a', at: [-1, 1], side: m.bowl * 0.95, innerLeft: true }),
    ],
  });
  return { strokes: [shoulder, belly(m, x0, xs)], x1: xs + s + tail * 0.7 };
}

/** a.ss02: one storey, a little narrower than d. */
function aSingle(m: Metrics, x0: number): Body {
  const xs = x0 + roundW(m, 1.07) - m.stem;
  return { strokes: [stem(xs, 0, m.xh, m.stem), bowlRight(m, x0, xs)], x1: xs + m.stem };
}

/** s: its ink 1.04 n wide, a little less at Black, its spine at 17°, 5° flatter at Black. */
function sLetter(m: Metrics, x0: number): Body {
  const w = roundW(m, 0.92);
  const stroke = serpentine(
    m,
    { x0, x1: x0 + w, y0: -m.o, y1: m.xh + m.o },
    heavier(m, (k) => k.bowl, 0.9, -0.03),
    heavier(m, (k) => k.thin, 0.95, -0.07),
    heavier(m, (k) => k.stem, 0.9, -0.23),
    { spine: 17 - 5 * m.heavy, waist: 0.522 - 0.005 * m.heavy, upper: 0.925 },
  );
  return { strokes: [stroke], x1: x0 + w };
}

/**
 * g: two storeys and an ear. A small bowl hung from the x-height, a wide loop lying below the line, and a link that swings out
 * to the left of the one and comes level on the crown of the other. Both storeys are whole rounds, so neither can be dented
 * by what joins them.
 */
function g(m: Metrics, x0: number): Body {
  const w = roundW(m, 1.03);
  const x1 = x0 + w;
  const sd = heavier(m, (k) => k.bowl, 0.9, -0.12);
  const th = heavier(m, (k) => k.thin, 0.86, -0.16);
  const yB = m.xh * (0.345 - 0.025 * m.heavy);
  const box: Box = { x0: x0 + w * 0.05, x1: x0 + w * 0.885, y0: yB, y1: m.xh + m.o };
  const bowl = loop(m, box, inset(box, sd, th));
  const low: Box = { x0: x0 - w * 0.01, x1: x1 + w * 0.02, y0: m.desc - m.o * 0.2, y1: m.xh * (0.17 + 0.02 * m.heavy) };
  const under = loop(m, low, inset(low, sd * 0.86, th));
  const link = heavier(m, (k) => k.thin, 0.82, -0.2);
  const swing: Stroke = fair(m, {
    role: 'tail',
    ribs: [
      rib(x0 + w * 0.32, yB + m.xh * 0.02 + th * 0.5, 205, link, { round: 0, joint: 'buried', meets: 0 }),
      rib(x0 + w * 0.125 + link / 2, (yB + low.y1) / 2 - th * 0.1, 270, link * 1.06),
      rib((low.x0 + low.x1) / 2, low.y1 - th / 2, 0, th, { round: 0, joint: 'buried', meets: 1 }),
    ],
  }, { hold: 2, free: { 1: [m.xh * 0.03, 0] } });
  const earW = heavier(m, (k) => k.thin, 0.86, -0.14);
  // Its underside starts at 0.64 of the width: inside the bowl's wall at every weight, so it leaves the bowl level.
  const ear: Stroke = {
    role: 'bar',
    ribs: [
      { l: S(x0 + w * 0.5, m.xh - 2, 0), r: S(x0 + w * 0.64, m.xh - earW, 0), line: true, round: 0, joint: 'buried', meets: 0 },
      { l: S(x1 + w * 0.07, m.xh - 2, 0), r: S(x1 + w * 0.07 - earW * 0.3 * m.term, m.xh - earW, 0), joint: 'free', terminal: 'bar' },
    ],
  };
  return { strokes: [bowl, under, swing, ear], x1: x1 + w * 0.06 };
}

// Stems and hooks ——————————————————————————————————————————————————————————

export function dotOver(m: Metrics, cx: number): Stroke {
  return dot(m, cx, dotTop(m) - dotH(m));
}

function i(m: Metrics, x0: number): Body {
  return { strokes: [stem(x0, 0, m.xh, m.stem), dotOver(m, x0 + m.stem / 2)], x1: x0 + m.stem };
}

/** ı: what an accent stands on in place of the dot. */
const dotless = (m: Metrics, x0: number): Body => ({ strokes: [stem(x0, 0, m.xh, m.stem)], x1: x0 + m.stem });

function l(m: Metrics, x0: number): Body {
  return { strokes: [stem(x0, 0, m.asc, m.stem)], x1: x0 + m.stem };
}

/**
 * The t's and f's bar: its arms fixed in units, not drawn from the counter, the right the
 * longer at every weight, the left a little longer heavy, where the stem's weight needs it.
 */
export const barLeft = (m: Metrics) => 70 + 15 * m.heavy;
export const barRight = 108;

/** t: a bent pipe from 665 down, its stub cut plumb under the bar's right end. */
function t(m: Metrics, xBar: number): Body {
  const xs = xBar + barLeft(m);
  const barEnd = xs + m.stem + barRight;
  const st = pipe(m, { xs, base: -m.o * 0.6, top: m.xh + (m.asc - m.xh) * 0.62, reach: barRight + 4 });
  const [head, ...rest] = st.ribs;
  // Its head is cut on the slant, falling to the bar's own height on the left.
  const drop = Math.min(m.stem * 0.62, (m.asc - m.xh) * 0.56);
  const [hi, lo] = head.l.x > head.r.x ? (['l', 'r'] as const) : (['r', 'l'] as const);
  const slant = { ...head, [hi]: head[hi], [lo]: { ...head[lo], y: head[lo].y - drop } };
  return { strokes: [{ ...st, ribs: [slant, ...rest] }, bar(xBar, barEnd, m.xh - m.bar / 2, m.bar)], x1: barEnd };
}

/** f: t's pipe turned over, its stub's top at the ascender's overshoot, cut just past the bar's end. */
function f(m: Metrics, xBar: number): Body {
  const xs = xBar + barLeft(m);
  const barEnd = xs + m.stem + barRight;
  const hung = pipe(m, { xs, base: -m.o, top: m.asc, reach: barRight + 5 });
  const head = flop({ strokes: [hung], advance: 0 }, m.asc / 2).strokes[0];
  // The body ends at the hook's plumb cut, its furthest reach.
  return {
    strokes: [head, bar(xBar, barEnd, m.xh - m.bar / 2, m.bar, { left: [m.round, m.round], right: [m.round, m.round] })],
    x1: barEnd + 5,
  };
}

/** j: t's pipe mirrored, its stub on the descender. */
function j(m: Metrics, xj: number): Body {
  return { strokes: [pipe(m, { xs: xj, base: m.desc, top: m.xh, left: true }), dotOver(m, xj + m.stem / 2)], x1: xj + m.stem };
}

/** fi ligature: f's overhanging hook absorbs i's dot while one crossbar bridges cleanly into i's stem. */
export function fiLig(m: Metrics, xBar: number): Body {
  const xs = xBar + barLeft(m);
  const gap = m.counter * 0.56 + m.stem * 0.34;
  const xi = xs + m.stem + gap;
  const thinHook = heavier(m, (k) => k.thin, 0.94, -0.14);
  const hung = pipe(m, { xs, base: -m.o, top: m.asc, reach: gap + m.stem, thin: thinHook });
  const head = flop({ strokes: [hung], advance: 0 }, m.asc / 2).strokes[0];
  return {
    strokes: [
      head,
      stem(xi, 0, m.xh, m.stem),
      ends(bar(xBar, xi + m.stem * 0.5, m.xh - m.bar / 2, m.bar, { left: [m.round, m.round], right: 0 }), 'free', ['buried', 1]),
    ],
    x1: xi + m.stem,
  };
}

/** fl ligature: f's top hook runs flush into l's ascender at the ascender line while one crossbar bridges both stems. */
export function flLig(m: Metrics, xBar: number): Body {
  const xs = xBar + barLeft(m);
  const gap = m.counter * 0.56 + m.stem * 0.34;
  const xl = xs + m.stem + gap;
  const thinHook = heavier(m, (k) => k.thin, 0.94, -0.14);
  const hung = pipe(m, { xs, base: 0, top: m.asc, reach: gap + m.stem * 0.5, thin: thinHook });
  const head = ends(flop({ strokes: [hung], advance: 0 }, m.asc / 2).strokes[0], undefined, ['buried', 1]);
  return {
    strokes: [
      head,
      stem(xl, 0, m.asc, m.stem),
      ends(bar(xBar, xl + m.stem * 0.5, m.xh - m.bar / 2, m.bar, { left: [m.round, m.round], right: 0 }), 'free', ['buried', 1]),
    ],
    x1: xl + m.stem,
  };
}

// Diagonals ————————————————————————————————————————————————————————————————

/** v: two diagonals meeting in a point a little wider than one, each thinning toward it. */
function v(m: Metrics, x0: number): Body {
  const wd = diagW(m, 0.93);
  const pt = pointThin(m, 0.93);
  const body = diagBody(m, 1.08);
  const hw = across(wd, body / 2, m.xh);
  const ax = x0 + body / 2;
  return {
    strokes: [
      toPoint(ends(diagonal(x0 + hw / 2, m.xh, ax - hw * 0.04, 0, wd, { end: 0 }), 'free', ['mitre', 1]), 1, pt),
      toPoint(ends(diagonal(ax + hw * 0.04, 0, x0 + body - hw / 2, m.xh, wd, { start: 0 }), ['mitre', 0]), 0, pt),
    ],
    x1: x0 + body,
  };
}

/** y: v whose right arm runs on past the baseline and bends into j's stub, at the same turn. */
function y(m: Metrics, x0: number): Body {
  const wd = diagW(m, 0.93);
  const body = diagBody(m, 1.05);
  const hw = across(wd, body / 2, m.xh);
  const ax = x0 + body / 2;
  const topR = x0 + body - hw / 2;
  const slope = (topR - (ax - hw * 0.08)) / m.xh;
  const meetY = wd * 0.5;
  const meetX = ax - hw * 0.08 + slope * meetY;
  const a = (Math.atan2(-1, -slope) * 180) / Math.PI;
  // Where each edge of the arm, outside (`side` 1) or in, crosses a level line.
  const d = { x: Math.cos((a * Math.PI) / 180), y: Math.sin((a * Math.PI) / 180) };
  const edge = (side: 1 | -1, yy: number) => {
    const qx = topR - side * d.y * (wd / 2);
    const qy = m.xh + side * d.x * (wd / 2);
    return { x: qx + ((yy - qy) / d.y) * d.x, y: yy };
  };
  const inner = edge(-1, m.desc + m.thin);
  const turn = bend(m);
  const arm = hook(m, {
    from: cut(topR, m.xh, a, wd, 0, { joint: 'free', terminal: 'diagonal' }),
    a,
    outer: edge(1, m.desc),
    inner,
    reach: [turn, turn - m.thin],
    end: inner.x - stub(m),
  });
  // The left arm thins toward the point it shares with the right, as v's do.
  const left = toPoint(ends(diagonal(x0 + hw / 2, m.xh, meetX, meetY, wd, { end: 'square' }), 'free', ['buried', 1]), 1, pointThin(m, 0.93));
  return { strokes: [left, { ...arm, role: 'tail' }], x1: x0 + body };
}

/** w: two v's sharing a middle point, every diagonal thinning toward each point it ends in. */
function w(m: Metrics, x0: number): Body {
  const wd = diagW(m, 0.86);
  const pt = pointThin(m, 0.86);
  const body = (2 * m.stem + m.counter) * 1.62 - 53 * m.heavy + 120 - m.stem * 0.5;
  const q4 = body / 4;
  const hw = across(wd, q4, m.xh);
  const ins = -hw * 0.04;
  const mid = x0 + body / 2;
  const both = (s: Stroke) => toPoint(toPoint(s, 0, pt), 1, pt);
  return {
    strokes: [
      toPoint(ends(diagonal(x0 + hw / 2, m.xh, x0 + q4 + ins, 0, wd, { end: 0 }), 'free', ['mitre', 1]), 1, pt),
      both(ends(diagonal(x0 + q4 - ins, 0, mid + ins * 0.5, m.xh, wd, { start: 0, end: [m.round, 0] }), ['mitre', 0], ['mitre', 2])),
      both(ends(diagonal(mid - ins * 0.5, m.xh, x0 + 3 * q4 + ins, 0, wd, { start: [0, m.round], end: 0 }), ['mitre', 1], ['mitre', 3])),
      toPoint(ends(diagonal(x0 + 3 * q4 - ins, 0, x0 + body - hw / 2, m.xh, wd, { start: 0 }), ['mitre', 2]), 0, pt),
    ],
    x1: x0 + body,
  };
}

/**
 * The level cut across a diagonal `w` wide whose outer corners span `span` across and `h` up,
 * less `pinch` at the top: its run is the span less its two cuts, so the ink spans `span` exactly.
 */
function spanCut(w: number, span: number, h: number, pinch: number): number {
  const c = w / (2 * h);
  const d = span - pinch;
  const a = 1 - 4 * c * c;
  return (-4 * c * c * d + Math.sqrt(16 * c ** 4 * d * d + 4 * a * c * c * (d * d + h * h))) / a;
}

/** The x: 1.16 n wide at every weight, its arms crossing a little above the middle, each thinning there as at a point. */
function x(m: Metrics, x0: number): Body {
  const wd = diagW(m, 0.92);
  const body = nWidth(m) * 1.16;
  const pinch = body * 0.03;
  const hw = spanCut(wd, body, m.xh, pinch);
  const yc = m.xh * (1 - (body / 2 - hw / 2 - pinch) / (body - hw - pinch));
  const cross = (s: Stroke) => crossing(s, yc, wd, pointThin(m, 0.92));
  return {
    strokes: [cross(diagonal(x0 + hw / 2 + pinch, m.xh, x0 + body - hw / 2, 0, wd)), cross(diagonal(x0 + body - hw / 2 - pinch, m.xh, x0 + hw / 2, 0, wd))],
    x1: x0 + body,
  };
}

export function z(m: Metrics, x0: number): Body {
  const body = diagBody(m, 0.92);
  const x1 = x0 + body;
  const w0 = heavier(m, (k) => diagW(k, 0.95), 1, -0.14);
  const t = m.thin;
  const yHi = m.xh - t - gradeShift(m) * 0.25;
  const yLo = t + gradeShift(m) * 0.25;
  const dy = yHi - yLo;
  const c = across(w0, body - w0, m.xh - t);
  const dx = body - c;
  const a = (Math.atan2(-dy, -dx) * 180) / Math.PI;
  const g = (gradeShift(m) * Math.hypot(dx, dy)) / dy;
  const inBar = (t * 0.5 * dx) / dy;
  const diag: Stroke = {
    role: 'diagonal',
    ribs: [
      { l: S(x1 - g, yHi, a), r: S(x1 - c - g + inBar, yHi + t * 0.5, a), line: true, round: 0, joint: 'buried', meets: 1 },
      { l: S(x0 + c + g - inBar, yLo - t * 0.5, a), r: S(x0 + g, yLo, a), round: 0, joint: 'buried', meets: 2 },
    ],
  };
  return {
    strokes: [
      diag,
      bar(x0, x1, m.xh - t / 2, t, { right: [m.round, 0] }),
      bar(x0, x1, t / 2, t, { left: [0, m.round] }),
    ],
    x1,
  };
}

/** Where the line through p along u meets the line through q along v. */
function meet(p: Point, u: Point, q: Point, v: Point): Point {
  const t = ((q.x - p.x) * v.y - (q.y - p.y) * v.x) / (u.x * v.y - u.y * v.x);
  return add(p, mul(u, t));
}

/**
 * k, as Helvetica's and Geist's: a stem, an arm run down into it, and a leg leaving the arm.
 * The arm's underside runs from the stem's edge at a third of the x-height up to its level-cut
 * top. The leg stands on a level-cut foot a little past the arm; its inner side rises at 56°
 * (59° at Black) until it meets the arm's underside, so the counter below rises to a short run
 * of that underside, never to a white wedge against the stem, and its outer side narrows the
 * leg to the leg's neck where it leaves. Every line is set by points that move with weight, and
 * nothing is solved, so the k interpolates.
 */
function k(m: Metrics, x0: number): Body {
  const s = m.stem;
  const xe = x0 + s;
  const wd = diagW(m, 0.9);
  const wl = wd * 0.98;
  // 1.07 n wide at every weight, to the foot's right corner; the arm's top ends a tenth of a stem short of it.
  const xFoot = x0 + roundW(m, 1.07);
  const armTop = xFoot - s * 0.1;
  // The arm: its underside from the stem's edge to the top cut's right corner, its cut `hw` across.
  const up = unit(sub({ x: armTop, y: m.xh }, { x: xe, y: m.xh * 0.32 }));
  const hw = wd / up.y;
  const top = { x: armTop - hw / 2, y: m.xh };
  const arm = ends(diagonal(top.x, top.y, x0 + s / 2, m.xh - (top.x - x0 - s / 2) * (up.y / up.x), wd, { end: 'square' }), 'free', ['buried', 0]);
  // The leg's inner side, from the foot's left corner to where it meets the arm's underside.
  const th = ((56 + 3 * m.heavy) * Math.PI) / 180;
  const rise = { x: -Math.cos(th), y: Math.sin(th) };
  const footL = { x: xFoot - wl / Math.sin(th), y: 0 };
  const leaves = meet(footL, rise, { x: xe, y: m.xh * 0.32 }, up);
  // The outer side, from the foot's right corner, passing the leg's neck from where it leaves.
  const to = sub(leaves, { x: xFoot, y: 0 });
  const t = Math.atan2(to.y, to.x) - Math.asin(neck(m, 'leg') / Math.hypot(to.x, to.y));
  const outer = { x: Math.cos(t), y: Math.sin(t) };
  // Both sides run on into the arm, to its centre line, where the leg begins.
  const l0 = meet({ x: xFoot, y: 0 }, outer, top, up);
  const r0 = meet(footL, rise, top, up);
  const a = (Math.atan2(-(l0.y + r0.y) / 2, (xFoot + footL.x - l0.x - r0.x) / 2) * 180) / Math.PI;
  const leg: Stroke = {
    role: 'diagonal',
    ribs: [
      { l: S(l0.x, l0.y, a), r: S(r0.x, r0.y, a), line: true, round: 0, joint: 'buried', meets: 1 },
      { l: S(xFoot, 0, a), r: S(footL.x, 0, a), joint: 'free', terminal: 'diagonal' },
    ],
  };
  return { strokes: [stem(x0, 0, m.asc, s), arm, leg], x1: xFoot };
}

// Signs ————————————————————————————————————————————————————————————————————

const notdef = (m: Metrics, x0: number): Body => {
  const w = 21 + m.stem * 0.45; // linear in the stem, as the font interpolates it
  const x1 = x0 + 0.5 * m.xh;
  return {
    // Every end flush with another stroke's edge: a closed box, the stems' ends in the bars, the bars' in the stems.
    strokes: [
      ends(stem(x0, 0, m.asc, w, { bottom: 0, top: 0 }), ['buried', 2], ['buried', 3]),
      ends(stem(x1 - w, 0, m.asc, w, { bottom: 0, top: 0 }), ['buried', 2], ['buried', 3]),
      ends(bar(x0, x1, w / 2, w, { left: 0, right: 0 }), ['buried', 0], ['buried', 1]),
      ends(bar(x0, x1, m.asc - w / 2, w, { left: 0, right: 0 }), ['buried', 0], ['buried', 1]),
    ],
    x1,
  };
};

function period(m: Metrics, x0: number): Body {
  return { strokes: [point(m, x0 + pointW(m) / 2, 0)], x1: x0 + pointW(m) };
}

/**
 * The comma: the point, and a smoothly tapering tail leaving flush with both of its sides (no
 * recessed 90° step-ledge when raised or turned for curly quotes ‘ ’ “ ”) and curving cleanly
 * down-left to a level cut. The tail reaches 0.6 of the descender and a quarter of the point
 * further, so it deepens far less than the point grows, as every reference's does.
 */
function comma(m: Metrics, x0: number, lift = 0): Body {
  const w = pointW(m);
  const cx = x0 + w / 2;
  const wt = w * 0.42;
  const xT = x0 + w * 0.2;
  const yT = lift + m.desc * 0.6 - w * 0.25;
  const a = (Math.atan2(yT - lift, xT - (x0 + w * 0.68)) * 180) / Math.PI;
  const tailStroke: Stroke = {
    role: 'tail',
    fair: false,
    ribs: [
      rib(cx, lift + w * 0.5, 270, w, { line: true, round: 0, joint: 'buried', meets: 0 }),
      { l: S(x0 + w, lift, 270, 0.56), r: S(x0, lift, 274, 0.48) },
      cut(xT, yT, a, wt, 0, { joint: 'free', terminal: 'diagonal' }),
    ],
  };
  return { strokes: [point(m, cx, lift), tailStroke], x1: x0 + w };
}

/** The colon: two points, the upper's top at the x-height. */
function colon(m: Metrics, x0: number): Body {
  const cx = x0 + pointW(m) / 2;
  return { strokes: [point(m, cx, 0), point(m, cx, m.xh - pointW(m))], x1: x0 + pointW(m) };
}

function semicolon(m: Metrics, x0: number): Body {
  const cm = comma(m, x0);
  return { strokes: [...cm.strokes, point(m, x0 + pointW(m) / 2, m.xh - pointW(m))], x1: cm.x1 };
}

function hyphen(m: Metrics, x0: number): Body {
  const len = (2 * m.stem + m.counter) * 0.62;
  return { strokes: [bar(x0, x0 + len, m.xh * 0.47, m.thin * 1.08)], x1: x0 + len };
}

function endash(m: Metrics, x0: number): Body {
  const len = 460;
  return { strokes: [bar(x0, x0 + len, m.xh * 0.47, m.thin * 1.04)], x1: x0 + len };
}

function emdash(m: Metrics, x0: number): Body {
  const len = 880;
  return { strokes: [bar(x0, x0 + len, m.xh * 0.47, m.thin * 1.02)], x1: x0 + len };
}

function periodcentered(m: Metrics, x0: number): Body {
  const w = pointW(m);
  return { strokes: [point(m, x0 + w / 2, m.xh * 0.5 - w / 2)], x1: x0 + w };
}

function ellipsis(m: Metrics, x0: number): Body {
  const w = heavier(m, pointW, 1, -0.06);
  const step = w + m.sb * 1.05 + 16 * m.heavy;
  const dot3 = (cx: number): Stroke => ({
    role: 'dot',
    ribs: [rib(cx - w / 2, w / 2, 0, w, { line: true, joint: 'free', terminal: 'stem' }), rib(cx + w / 2, w / 2, 0, w, { joint: 'free', terminal: 'stem' })],
  });
  return {
    strokes: [dot3(x0 + w / 2), dot3(x0 + step + w / 2), dot3(x0 + 2 * step + w / 2)],
    x1: x0 + 2 * step + w,
  };
}

/** Shifts any body vertically for all-caps (`case`) alignment without altering its horizontal metrics. */
const raised = (draw: (m: Metrics, x0: number) => Body, dy: (m: Metrics) => number) => (m: Metrics, x0: number): Body => {
  const b = draw(m, x0);
  return { strokes: shift({ strokes: b.strokes, advance: 0 }, 0, dy(m)).strokes, x1: b.x1 };
};

const dashCaseDy = (m: Metrics) => m.cap * 0.5 - m.xh * 0.47;
const midCaseDy = (m: Metrics) => m.cap * 0.5 - m.xh * 0.5;

/** The vertical midpoint of a raised curly quote, for turning right quotes into left quotes. */
const quoteMid = (m: Metrics) => {
  const top = dotTop(m);
  const w = pointW(m);
  const bot = top - w + m.desc * 0.6 - w * 0.25;
  return (top + bot) / 2;
};

/** The apostrophe / right single curly quote: the comma raised, its point's top at the i's dot's. */
const quoteright = (m: Metrics, x0: number): Body => comma(m, x0, dotTop(m) - pointW(m));

/** Two commas with weight-balanced spacing (~60u Thin, ~75u Reg, ~100u Black): raised, the right double quote; on the line, German's opening one. */
function quotedblright(m: Metrics, x0: number, lift = dotTop(m) - pointW(m)): Body {
  const step = pointW(m) + pointW(m) * 0.42 + m.sb * 0.4;
  const first = comma(m, x0, lift);
  const second = comma(m, x0 + step, lift);
  // Second comma's tail meets its own point (stroke index 2).
  const secondTail: Stroke = {
    ...second.strokes[1],
    ribs: second.strokes[1].ribs.map((r, i) => (i === 0 ? { ...r, meets: 2 } : r)),
  };
  return { strokes: [first.strokes[0], first.strokes[1], second.strokes[0], secondTail], x1: second.x1 };
}

/**
 * The straight quote's mark (' and "), its left edge at x: a stem from the ascender, 1.25 of
 * the ascender's rise above the x-height long, tapering to 0.55 of its width at Regular and
 * less as the weight rises. `w` is its width at the top, `mid` at its middle, where the white
 * between a sign's marks is measured.
 */
export function tick(m: Metrics, x: number): { stroke: Stroke; w: number; mid: number } {
  const w = heavier(m, (k) => k.stem, 1.02, -0.14);
  const foot = heavier(m, (k) => k.stem, 1.02 * 0.55, -0.12);
  const stroke: Stroke = {
    role: 'stem',
    ribs: [
      rib(x + w / 2, m.asc, 270, w, { line: true, joint: 'free', terminal: 'stem' }),
      rib(x + w / 2, m.asc - (m.asc - m.xh) * 1.25, 270, foot, { joint: 'free', terminal: 'stem' }),
    ],
  };
  return { stroke, w, mid: (w + foot) / 2 };
}

function quotesingle(m: Metrics, x0: number): Body {
  const t = tick(m, x0);
  return { strokes: [t.stroke], x1: x0 + t.w };
}

function exclam(m: Metrics, x0: number): Body {
  const cx = x0 + pointW(m) / 2;
  return {
    strokes: [{ role: 'stem', ribs: [rib(cx, m.asc, 270, m.stem * 1.04, { line: true, joint: 'free', terminal: 'stem' }), rib(cx, pointW(m) + m.xh * 0.3, 270, m.stem * 0.8, { joint: 'free', terminal: 'stem' })] }, point(m, cx, 0)],
    x1: x0 + pointW(m),
  };
}

// The glyphs ————————————————————————————————————————————————————————————————

/** b and p: the d and the q mirrored. */
const mirrored = (draw: Draw<Metrics>): Draw<Metrics> => (m, x0) => {
  const { strokes, x1 } = draw(m, 0);
  return { strokes: shift(flip({ strokes, advance: 0 }, x1 / 2), x0).strokes, x1: x0 + x1 };
};
const b = mirrored(d);
const p = mirrored(q);

/** u: the n turned half round. */
function u(m: Metrics, x0: number): Body {
  const { strokes, x1 } = n(m, x0);
  return { strokes: turn({ strokes, advance: 0 }, (x0 + x1) / 2, m.xh / 2).strokes, x1 };
}

const DRAWN: Record<string, Draw<Metrics>> = { a, b, c, d, e, f, g, h, i, j, k, l, m: mm, n, o, p, q, r, s: sLetter, t, u, v, w, x, y, z };

/** .notdef, the space, lowercase and unencoded letter alternates/ligatures, in the font's order. */
export const LETTERS: Glyph<Metrics>[] = [
  { name: '.notdef', draw: notdef },
  { name: 'space', unicode: 0x20, draw: (_m, x0) => ({ strokes: [], x1: x0 }) },
  { name: 'nbspace', unicode: 0xa0, draw: (_m, x0) => ({ strokes: [], x1: x0 }) },
  ...[...'abcdefghijklmnopqrstuvwxyz'].map((ch) => ({ name: ch, unicode: ch.codePointAt(0), draw: DRAWN[ch] })),
  { name: 'dotlessi', unicode: 0x131, draw: dotless },
  { name: 'a.ss02', draw: aSingle },
  { name: 'f_i', draw: fiLig },
  { name: 'f_l', draw: flLig },
];

/** The lowercase's punctuation, drawn from its point and hyphen, plus case-sensitive alternates. */
export const PUNCTUATION: Glyph<Metrics>[] = [
  { name: 'exclam', unicode: 0x21, draw: exclam },
  { name: 'quotesingle', unicode: 0x27, draw: quotesingle },
  { name: 'comma', unicode: 0x2c, draw: comma },
  { name: 'hyphen', unicode: 0x2d, draw: hyphen },
  { name: 'period', unicode: 0x2e, draw: period },
  { name: 'colon', unicode: 0x3a, draw: colon },
  { name: 'semicolon', unicode: 0x3b, draw: semicolon },
  { name: 'periodcentered', unicode: 0x00b7, draw: periodcentered },
  { name: 'endash', unicode: 0x2013, draw: endash },
  { name: 'emdash', unicode: 0x2014, draw: emdash },
  { name: 'quoteright', unicode: 0x2019, draw: quoteright },
  { name: 'quoteleft', unicode: 0x2018, draw: { from: 'quoteright', move: 'turn', cy: quoteMid } },
  { name: 'quotedblright', unicode: 0x201d, draw: quotedblright },
  { name: 'quotedblleft', unicode: 0x201c, draw: { from: 'quotedblright', move: 'turn', cy: quoteMid } },
  { name: 'quotesinglbase', unicode: 0x201a, draw: comma },
  { name: 'quotedblbase', unicode: 0x201e, draw: (m, x0) => quotedblright(m, x0, 0) },
  { name: 'ellipsis', unicode: 0x2026, draw: ellipsis },
  { name: 'hyphen.case', draw: raised(hyphen, dashCaseDy) },
  { name: 'endash.case', draw: raised(endash, dashCaseDy) },
  { name: 'emdash.case', draw: raised(emdash, dashCaseDy) },
  { name: 'periodcentered.case', draw: raised(periodcentered, midCaseDy) },
];
