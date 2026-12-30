/**
 * Renocrypt's letters, each a few strokes drawn from the metrics of one place.
 *
 * Letters are built the way a type designer builds them: n and o first, the rest from their
 * stems, arches and bowls — u is n turned, d and q are b and p turned, f is t's pipe
 * turned over. Each draws its body from the left edge it is given and says where the body ends;
 * glyphs.ts gives them their serifs (serifs.ts) and has them spaced. The letters the italic
 * writes in its own way are in italics.ts.
 */

import { through, type Rib, type Stroke } from '../../src/glyph/stroke.ts';
import { S, bar, cut, ends, oval, rib, shift, stem, turn, type Box } from '../../src/kit/shapes.ts';
import { across, diagonal, inset, ovals } from '../../src/kit/anatomy.ts';
import { sub, unit } from '../../src/glyph/geometry.ts';
import type { Body, Draw, Glyph } from '../../src/kit/spacing.ts';
import { arm, ballR, belled, bend, bowlEnd, bulb, crossing, diagBody, diagW, disc, dot, dotH, dotTop, fair, flatW, hairEnd, hookLeft, hookOver, kick, kneed, limb, loop, nWidth, openRound, parted, parting, point, pointThin, pointW, planted, runOff, serpentine, stub, tagged, toPoint, turning, zigzag } from './parts.ts';
import { gradeShift, heavier, type Metrics } from './space.ts';

/** A round letter's width, `k` of the n at Regular and a little less at Black, where the n widens to keep its counter. */
export const roundW = (m: Metrics, k: number) => heavier(m, nWidth, k, -0.06 * k);

// Arches ———————————————————————————————————————————————————————————————————

/** The serif's straight slants, across: what falls to the right is thick, and what rises to it thin. */
const broad = (m: Metrics) => m.stem * 1.03;
const fine = (m: Metrics) => m.thin * (1.25 + 0.13 * m.heavy + 0.15 * m.display);

/** A stem as tall as the x-height that an arch leaves on its right. */
const headed = (m: Metrics, x: number, y0 = 0): Stroke => parted(m, x, y0, m.xh, 'head', 'r', parting(m).y + parting(m).gap);

export function n(m: Metrics, x0: number): Body {
  const xr = x0 + m.stem + m.counter;
  return { strokes: [headed(m, x0), ends(limb(m, x0, xr), ['spring', 0])], x1: xr + m.stem };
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
  const two = limb(m, x1 + mid - m.stem, x2);
  return { strokes: [headed(m, x0), ends(limb(m, x0, x1, mid), ['spring', 0]), ends(two, ['spring', 1])], x1: x2 + m.stem };
}

/** The n without its second leg: its arch, cut off past the crown. The body ends where the arm does. */
function r(m: Metrics, x0: number): Body {
  const shoulder = ends(arm(m, x0), ['spring', 0]);
  return { strokes: [headed(m, x0), shoulder], x1: shoulder.ribs[2].l.x };
}

// Rounds ———————————————————————————————————————————————————————————————————

/** The o: 1.105 n wide, a little less at Black, its counter what its sides leave. */
export function o(m: Metrics, x0: number, w = roundW(m, 1.105)): Body {
  const box: Box = { x0, x1: x0 + w, y0: -m.o, y1: m.xh + m.o };
  return { strokes: [loop(m, box, inset(box, m.bowl, m.thin))], x1: box.x1 };
}

/**
 * The c: an o opened on the right, 1.07 n wide, a little less at Black, near the o's proportion. Its
 * body is its box, not its terminals, so its advance is linear in weight and does not change
 * with aperture: animating APRT never reflows a line.
 */
function c(m: Metrics, x0: number): Body {
  const w = roundW(m, 1.07);
  const box = { x0, x1: x0 + w, y0: -m.o, y1: m.xh + m.o };
  return { strokes: [openRound(m, box, m.bowl, m.thin, 'c')], x1: box.x1 };
}

/**
 * e: 1.055 n wide, a little less at Black, near the o's proportion; its lower end at e's θ. Its bar is
 * centred at 0.525 of the x-height, falling to 0.51 at Black, and thins against the face's bar
 * as the weight rises (0.94 of it at Regular, 0.77 at Black, about 104, as Geist's and SF's), so
 * the eye above it stays open as the bowl thickens round it.
 */
export function e(m: Metrics, x0: number, w = roundW(m, 1.055)): Body {
  if (m.italic) return eWritten(m, x0, w);
  const box: Box = { x0, x1: x0 + w, y0: -m.o, y1: m.xh + m.o };
  const ib = inset(box, m.bowl, m.thin);
  const { outer, inner } = ovals(m, box, m.bowl, m.thin);
  const ring = loop(m, box, ib).ribs;
  const yb = m.xh * (0.543 - 0.02 * m.heavy + 0.086 * m.flare);
  const barW = heavier(m, (k) => k.bar, 0.86, -0.12);
  const side = (y: number, line = false) => ({ l: S(ib.x1, y, 90, m.ti), r: S(box.x1, y, 90, m.t), ...(line ? { line: true, round: 0 } : {}) });
  // Outside, the shoulder starts its turn from the bar's own height, so it is as round as the o's however heavy the bar.
  const shoulder = side(yb + barW / 2);
  shoulder.r.y = yb - barW * 0.2;
  // Heavy, the lower end is cut nearer level, but never so near that its inner corner drops below the counter it leaves.
  const cut = 1.2 - (0.2 - 0.14 * (m.ap - 0.8)) * m.heavy;
  return {
    strokes: [
      ends(fair(m, { role: 'bowl', ribs: [side(yb - barW / 2, true), shoulder, ring[2], ring[3], ring[0], m.flare ? hairEnd(m, box.x1 - w * 0.012, m.xh * 0.218) : bowlEnd({ ...m, term: m.term * cut }, inner, outer, { kind: 'e', at: [1, -1], side: m.bowl, innerLeft: true })] }), ['buried', 1]),
      // Both its ends lie well inside the bowl: the outside turns in beside the bar, and would leave its corner standing.
      ends(bar(box.x0 + m.bowl * 0.45, box.x1 - m.bowl * 0.45, yb, barW, { left: 0, right: 0 }), ['buried', 0], ['buried', 0]),
    ],
    x1: box.x1,
  };
}

/** The italic's e: one line, that sets out from its own left side, climbs to the right and goes round. */
function eWritten(m: Metrics, x0: number, w: number): Body {
  const [s, t, th] = [m.bowl * 0.98, m.thin * (m.flare ? 1 : 0.92), m.thin * (m.flare ? 0.9 : 0.93)];
  const [X, top] = [(k: number) => x0 + w * k, m.xh + m.o];
  const y = m.xh * (0.44 + 0.03 * m.flare);
  const right = m.flare ? s * 0.9 : s;
  const line = fair(m, {
    role: 'bowl',
    ribs: [
      { l: S(x0 + s * 0.62, y + th / 2, 13, 0.5), r: S(x0 + s * 0.62, y - th / 2, 13, 0.5), round: 0, joint: 'buried', meets: 0 },
      { l: S(X(0.968) - right, m.xh * 0.775, 90, 0.6), r: S(X(0.968), m.xh * 0.768, 90, 0.6) },
      { l: S(X(0.56), top - t, 180, 0.62), r: S(X(0.565), top, 180, 0.62) },
      { l: S(x0 + s, m.xh * 0.51, 270, 0.62), r: S(x0, m.xh * 0.51, 270, 0.62) },
      { l: S(X(0.555), t - m.o, 0, 0.62), r: S(X(0.555), -m.o, 0, 0.62) },
      m.flare ? hairEnd(m, X(0.99), m.xh * 0.26) : { l: S(X(0.918) - th * 0.56, m.xh * 0.262 + th * 0.21, 68), r: S(X(0.918) + th * 0.56, m.xh * 0.262 - th * 0.21, 62), joint: 'free', terminal: 'curve' },
    ],
  }, { free: { 1: [m.xh * 0.03, 0], 2: [w * 0.04, 0], 4: [w * 0.04, 0] } });
  // It comes home to its own beginning, so it is drawn as two, the second setting out from the first's shoulder.
  const { ribs } = line;
  const [l, r] = (['l', 'r'] as const).map((k) => through(ribs[1][k], ribs[2][k], 0.6));
  const rest: Rib[] = [{ l: l[1], r: r[1], round: 0, joint: 'buried', meets: 0 }, { ...ribs[2], l: l[2], r: r[2] }, ...ribs.slice(3)];
  return { strokes: [{ ...line, fair: false, ribs: [{ ...ribs[0], meets: 1 }, ribs[1], { ...ribs[2], round: 0, joint: 'buried', meets: 1 }] }, { ...line, fair: false, ribs: rest }], x1: x0 + w };
}

/**
 * The a's belly, from x0 to a stem whose left edge is xs. It leaves the stem downhill, nearly straight, and turns only at its far
 * side, as a broad pen would; its foot climbs straight back into the stem, `deep` into it, further where the stem turns away from it
 * sooner, so a deep notch parts the two.
 */
export function belly(m: Metrics, x0: number, xs: number, deep = m.stem * 0.2 + 26 * m.heavy): Stroke {
  const s = m.stem;
  const bw = heavier(m, (k) => k.bowl, 0.98, -0.1);
  const thinB = heavier(m, (k) => k.thin, 0.8, -0.1);
  const w = xs - x0;
  // Its middle line keeps its height at every weight, so the bar thickens up and down alike.
  const yBar = m.xh * (0.588 - 0.012 * m.heavy);
  const yMid = m.xh * (0.262 + 0.01 * m.heavy - 0.04 * m.flare);
  const foot = aFoot(m);
  // The serif's foot keeps a body of its own where its thins are at their finest.
  const neckW = Math.max(heavier(m, (k) => k.thin, 0.86, -0.32) * 1.3, m.flare * m.stem * 0.42);
  return fair(m, {
    role: 'bowl',
    ribs: [
      { l: S(xs + s * 0.3, yBar - thinB / 2 + s * 0.08, 195, 0.45), r: S(xs + s * 0.3, yBar + thinB / 2 + s * 0.08, 195, 0.52), round: 0, joint: 'buried', meets: 0 },
      { l: S(x0 + bw, yMid + m.xh * 0.012 * m.heavy, 270, 0.68, 0.62), r: S(x0, yMid + m.xh * 0.012 * m.heavy, 270, 0.76, 0.62) },
      { l: S(x0 + bw + (w - bw) * (0.4 - 0.12 * m.heavy * m.flare), m.thin * (0.95 - 0.08 * m.heavy) - m.o, 0, 0.7), r: S(x0 + w * 0.42, -m.o, 0, 0.64) },
      { l: S(xs + deep, foot + deep * 0.84, 40, 0.5), r: S(xs + deep, foot + deep * 0.84 - neckW, 40, 0.5), round: 0, joint: 'buried', meets: 0 },
    ],
  }, { hold: 6, free: { 1: [m.xh * 0.02, 0], 2: [w * 0.05, 0] } });
}

/** Where the belly's foot meets the stem. */
export const aFoot = (m: Metrics) => m.xh * (0.232 - 0.02 * m.heavy);

/**
 * a: as wide as the n, its tail past it. One stroke comes in from a low head, over a full shoulder, down the stem and off along the
 * line; the belly hangs on it.
 */
function a(m: Metrics, x0: number): Body {
  const s = m.stem;
  const w = roundW(m, 0.945);
  const xs = x0 + w - s;
  const top = m.xh + m.o - 4 * m.slab * m.heavy;
  const thinTop = heavier(m, (k) => k.thin, 0.94, -0.06);
  const xU0 = x0 + w * 0.015;
  const outer = oval(xU0, xs + s, m.xh * 0.18, top, m.t);
  const inner = oval(xU0 + m.bowl * 0.9, xs, m.xh * 0.18 + thinTop, top - thinTop, m.ti);
  const tail = m.flare ? 105 - 8 * m.heavy : 76 + 50 * m.light - 24 * m.heavy;
  const R = ballR(m);
  // The slab's head comes out as far as the belly nearly, and hangs a plumb end there.
  const xHead = x0 + 36;
  const [under, off] = runOff(m, xs + s, tail);
  const shoulder = fair(m, {
    role: 'hook',
    ribs: [
      m.slab
        ? { l: S(xHead, top - 34, 24, 0.5), r: S(xHead, top - thinTop - 18, 20, 0.5), joint: 'free', terminal: 'curve', round: [0, 0] }
        : m.flare
        ? bulb(S(x0 + 21 + 6 * m.heavy, m.xh * 0.78, 90, 0.6), S(x0 + 21 + 6 * m.heavy + 2 * R, m.xh * 0.78, 77, 0.6))
        : bowlEnd(m, inner, outer, { kind: 'a', at: [-1, 1], side: m.bowl * 0.9, innerLeft: false, cw: true }),
      { l: S(outer.cx - w * (0.01 - 0.03 * m.flare), top, 0, m.t, 0.7), r: S(inner.cx + (xs - inner.cx) * 0.02, top - thinTop, 0, m.ti, 0.7) },
      { l: S(xs + s, m.xh * 0.67, 270, 0.72), r: S(xs, m.xh * 0.62, 270, 0.72), line: true },
      turning(m, xs, s), under, off,
    ],
  }, { hold: 5, free: { 1: [w * 0.04, 0] } });
  // In the slab it stands on a flat foot instead of running off.
  if (m.slab) shoulder.ribs.splice(3, 3, ...planted(xs, xs + s, m.xh * 0.2));
  return { strokes: [shoulder, belly(m, x0, xs)], x1: xs + s + tail * 0.7 };
}

/** s: its ink 1.04 n wide, a little less at Black, its spine at 17°, 5° flatter at Black. */
function sLetter(m: Metrics, x0: number): Body {
  const w = roundW(m, 0.92);
  const stroke = serpentine(
    m,
    { x0, x1: x0 + w, y0: -m.o, y1: m.xh + m.o },
    heavier(m, (k) => k.bowl, m.flare ? 0.8 : 0.9, -0.03),
    heavier(m, (k) => k.thin, m.flare ? 1 : 0.95, -0.07),
    heavier(m, (k) => k.stem, m.flare ? 1.02 : 0.9, m.flare ? -0.08 : -0.23),
    { spine: 17 - 5 * m.heavy, waist: 0.522 - 0.005 * m.heavy - 0.012 * m.italic, upper: 0.925 + 0.035 * m.flare },
  );
  return { strokes: [stroke], x1: x0 + w };
}

/**
 * g: two storeys and an ear. A bowl hung from the x-height; under it one line that swings out to the left, runs across, turns round
 * the right and comes home below, and stops short, so the lower storey stands open on the left; and an ear that springs from the
 * bowl's shoulder and falls off like an r's arm.
 */
function g(m: Metrics, x0: number): Body {
  const w = roundW(m, 1.085);
  const X = (k: number) => x0 + w * k;
  const sd = heavier(m, (k) => k.bowl, m.flare ? 0.9 : 0.95, -0.14 - 0.12 * m.flare * m.italic);
  const th = heavier(m, (k) => k.thin, m.flare ? 0.98 : 0.86, -0.16);
  const yB = m.xh * (0.345 - 0.02 * m.heavy);
  const box: Box = { x0: X(0.02 + (0.025 + 0.025 * m.flare) * m.italic), x1: X(0.855), y0: yB, y1: m.xh + m.o };
  const bowl = loop(m, box, inset(box, sd, th));
  const low = m.desc - m.o * 0.4;
  const lt = heavier(m, (k) => k.thin, 0.84, -0.16);
  const side = heavier(m, (k) => k.bowl, m.flare ? 0.85 : 0.92, -0.18);
  // The serif's line is thick where it runs across, and ends in a ball; so does the ear.
  const lw = m.flare ? m.stem * (0.92 - 0.14 * m.heavy) : lt;
  const [R, Re] = [ballR(m), ballR(m, 0.78 + 0.12 * m.italic)];
  // Across the top of the lower storey, by its middle line; and where its right side turns.
  const across = m.xh * (0.118 - 0.006 * m.flare);
  const yR = (across + low + lt / 2) / 2;
  const right = 1 + 0.035 * Math.max(m.flare, m.italic);
  const start = rib(X(0.255), yB + th * 0.55 + 6 + 8 * m.light, 222, lt * 0.8, { round: 0, joint: 'buried', meets: 0 });
  // The serif's italic lets its line fall as it runs across, and turns it wide.
  const swung = (): Stroke => {
    const [s, wide] = [m.stem, 1.083];
    const [y1, y2] = [m.xh * 0.113, m.xh * 0.065];
    return fair(m, {
      role: 'tail',
      ribs: [
        start,
        { l: S(X(0.086) + s * (0.62 - 0.12 * m.heavy), m.xh * 0.28, 270), r: S(X(0.086), m.xh * 0.227, 270) },
        { l: S(X(0.42), y1 + s * (0.44 - 0.08 * m.heavy), 346), r: S(X(0.36), y1 - s * (0.44 - 0.08 * m.heavy), 346) },
        { l: S(X(0.72), y2 + s * (0.39 - 0.06 * m.heavy), 344), r: S(X(0.6), y2 - s * (0.39 - 0.06 * m.heavy), 345) },
        { l: S(X(wide), -m.xh * 0.138, 270), r: S(X(wide) - s * (0.87 - 0.12 * m.heavy), -m.xh * 0.176, 270) },
        { l: S(X(0.54), low, 180), r: S(X(0.54), low + m.thin, 180) },
        { l: S(X(0), -m.xh * 0.138, 90), r: S(X(0) + s * (0.85 - 0.3 * m.heavy), -m.xh * 0.19, 88) },
        bulb(S(X(0) + 7, -m.xh * 0.048, 78), S(X(0) + 7 + 2 * R, -m.xh * 0.048, 62)),
      ],
    }, { hold: 1.5 });
  };
  const line = m.flare && m.italic ? swung() : fair(m, {
    role: 'tail',
    ribs: [
      start,
      { l: S(X(0.075) + (m.flare ? m.stem * (0.62 - 0.22 * m.heavy) : lt * 1.12), Math.max(m.xh * (0.262 - 0.01 * m.heavy - 0.05 * m.light), m.flare * (across + lw / 2 + 26)), 270), r: S(X(0.075), m.xh * 0.2, 270) },
      { l: S(X(0.36), across + lw / 2, 358), r: S(X(0.3), across - lw / 2, 356) },
      { ...rib(X(0.6), across - 2, 359, lw) },
      { l: S(X(right), yR + lt * 0.12, 270), r: S(X(right) - side, yR - lt * 0.1, 270) },
      { l: S(X(0.49), low, 180), r: S(X(0.49), low + lt, 180) },
      { l: S(X(0), yR - lt * 0.06, 90), r: S(X(0) + side * 0.98, yR - lt * 0.16, 90) },
      m.flare ? bulb(S(X(0.02) + 8, yR + m.xh * 0.08, 78), S(X(0.02) + 8 + 2 * R, yR + m.xh * 0.08, 62)) : { l: S(X(0.03), yR + m.xh * 0.098, 72), r: S(X(0.03) + side * 0.93, yR + m.xh * 0.068, 64), joint: 'free', terminal: 'curve' },
    ],
  }, { hold: 1.5, free: { 4: [m.xh * 0.03, 0], 5: [w * 0.05, 0], 6: [m.xh * 0.02, 0] } });
  const ew = heavier(m, (k) => k.thin, 0.86, -0.12);
  const ear: Stroke = fair(m, {
    role: 'arch',
    ribs: [
      { ...rib(X(0.7), m.xh * 0.86, 58, ew * 0.9, { round: 0, joint: 'buried', meets: 0 }) },
      { l: S(X(0.915), m.xh + m.o, 0), r: S(X(0.92 - (0.02 + 0.03 * m.italic) * m.flare), m.xh + m.o - ew, 0) },
      m.flare ? bulb(S(X(1) + Re, m.xh + m.o - Re * (1.5 - 0.32 * m.italic), 270), S(X(1) - Re, m.xh + m.o - Re * (1.5 - 0.32 * m.italic), 295)) : { l: S(X(1.045), m.xh + m.o * 0.4 - 4, 346), r: S(X(1.045) - ew * 0.2, m.xh + m.o * 0.4 - 4 - ew, 348), joint: 'free', terminal: 'curve' },
    ],
  });
  return { strokes: [bowl, line, ear], x1: X(1) };
}

// Stems and hooks ——————————————————————————————————————————————————————————

export function dotOver(m: Metrics, cx: number): Stroke {
  return dot(m, cx, dotTop(m) - dotH(m));
}

/** How far the i's flag comes out to the left of its stem. */
const flagged = (m: Metrics) => (m.slab ? 61 + 6 * m.light - 2 * m.heavy : 84 - 6 * m.heavy);
/** ı: a stem with a flag at its head, as a pen comes in: it tells an i from an l and a 1. */
function dotless(m: Metrics, x0: number): Body {
  const xs = x0 + flagged(m);
  const t = m.slab ? m.serif : heavier(m, (k) => k.thin, 0.86, -0.04);
  // With serifs the i has its flag from them, and this one lies in the stem.
  if (m.slab || m.flare) return { strokes: [stem(xs, 0, m.xh, m.stem), ends(bar(xs + m.stem * 0.2, xs + m.stem * 0.6, m.xh - t, t * 0.4), 'free', ['buried', 0])], x1: xs + m.stem };
  return { strokes: [stem(xs, 0, m.xh, m.stem), ends(bar(x0, xs + m.stem * 0.5, m.xh - t / 2, t), 'free', ['buried', 0])], x1: xs + m.stem };
}

function i(m: Metrics, x0: number): Body {
  const d = dotless(m, x0);
  return { strokes: [...d.strokes, dotOver(m, d.x1 - m.stem / 2)], x1: d.x1 };
}

/** l: it runs off along the line, so that no one reads it for an I. */
function l(m: Metrics, x0: number): Body {
  const s = m.stem;
  const reach = 90;
  const [under, off] = runOff(m, x0 + s, reach);
  // The serif's stands on a foot instead.
  if (m.flare) return { strokes: [{ role: 'hook', fair: false, ribs: [rib(x0 + s / 2, m.asc, 270, s, { line: true, joint: 'free', terminal: 'stem' }), ...planted(x0, x0 + s, m.xh * 0.2)] }], x1: x0 + s + reach * 0.62 };
  return { strokes: [fair(m, { role: 'hook', ribs: [rib(x0 + s / 2, m.asc, 270, s, { line: true, joint: 'free', terminal: 'stem' }), turning(m, x0, s), under, off] })], x1: x0 + s + reach * 0.62 };
}

/**
 * The t's and f's bar: its arms fixed in units, not drawn from the counter, the right the
 * longer at every weight, the left a little longer heavy, where the stem's weight needs it.
 */
export const barLeft = (m: Metrics) => 70 + 15 * m.heavy;
export const barRight = 118;

/** t: its head is a stub that leans in as it rises; it turns under the bar in a wide bend and is cut square to its way. */
function t(m: Metrics, xBar: number): Body {
  const s = m.stem;
  const xs = xBar + barLeft(m);
  const xe = xs + s;
  const barEnd = xe + barRight;
  const th = heavier(m, (k) => k.thin, 0.95, -0.02);
  const top = m.xh + (m.asc - m.xh) * (0.58 + 0.03 * m.flare);
  const low = -m.o * 1.1;
  // The stub's left side bends in from the bar: how far it has to come, for how far it rises, says how steeply it may set out.
  const inward = s * (m.flare ? 0.58 : 0.42 - 0.24 * m.heavy - 0.05 * m.slab);
  const lean = (Math.atan((1.75 * inward) / (top - m.xh + m.bar * 0.3)) * 180) / Math.PI;
  return {
    strokes: [
      fair(m, {
        role: 'hook',
        ribs: [
          { l: S(xe, top, 270, 0.33), r: S(xs + inward, top, 270 - lean, 0.4), joint: 'free', terminal: 'stem' },
          { l: S(xe, m.xh, 270, 0.33), r: S(xs, m.xh - m.bar * 0.3 - 40 * m.flare, 270, 0.4), line: true },
          { l: S(xe, th + 70, 270), r: S(xs, th + 78, 270) },
          m.flare ? { l: S(xe + 58, low + th * 1.2 + 6 * (1 - m.italic), 0), r: S(xe + 14 + 22 * m.italic, low, 0) } : { l: S(xe + 50, low + th, 0), r: S(xe + 38, low, 0) },
          m.flare ? hairEnd(m, xe + 152, 72 + 48 * m.italic) : { l: S(xe + 119 + 20 * m.heavy - 6 * m.italic, low + 53 + 26 * m.heavy + th * 0.72 + 32 * m.italic, 40 + 8 * m.italic), r: S(xe + 119 - 12 * m.heavy + th * 0.6 - 3 * m.italic, low + 53 + 32 * m.italic, 37 + 8 * m.italic), joint: 'free', terminal: 'curve' },
        ],
      }, { hold: 3, free: { 3: [14, 0] } }),
      bar(xBar, barEnd, m.xh - m.bar / 2 - 14, m.bar),
    ],
    x1: barEnd,
  };
}

/** f: a stem that hooks over in one round bend and is cut square to its way, well past its bar. */
function f(m: Metrics, xBar: number): Body {
  const s = m.stem;
  const xs = xBar + barLeft(m);
  const barEnd = xs + s + barRight;
  const head = hookOver(m, { xs, foot: rib(xs + s / 2, 0, 90, s, { line: true, joint: 'free', terminal: 'stem' }), top: m.asc, reach: 226, th: heavier(m, (k) => k.thin, 0.94, -0.06) });
  return { strokes: [head, bar(xBar, barEnd, m.xh - m.bar / 2 - 14, m.bar, { left: [m.round, m.round], right: [m.round, m.round] })], x1: barEnd + 5 };
}

/** j: a stem that hooks left under the line. */
function j(m: Metrics, xj: number): Body {
  return {
    strokes: [hookLeft(m, { xs: xj, s: m.stem, top: m.xh, bot: m.desc - 2, reach: 188, th: heavier(m, (k) => k.thin, 0.94, -0.06) }), dotOver(m, xj + m.stem / 2)],
    x1: xj + m.stem,
  };
}

// Diagonals ————————————————————————————————————————————————————————————————

/** v: two diagonals meeting in a point a little wider than one, each thinning toward it. */
function v(m: Metrics, x0: number): Body {
  const wd = diagW(m, 0.93);
  const pt = pointThin(m, 0.93);
  const body = diagBody(m, 1.02);
  const hw = across(wd, body / 2, m.xh);
  const ax = x0 + body / 2;
  const strokes = [
    kneed(toPoint(ends(diagonal(x0 + hw / 2, m.xh, ax - hw * 0.04, 0, wd, { end: 0 }), 'free', ['mitre', 1]), 1, pt), true, false),
    kneed(toPoint(ends(diagonal(ax + hw * 0.04, 0, x0 + body - hw / 2, m.xh, wd, { start: 0 }), ['mitre', 0]), 0, pt), false, true),
  ];
  if (!m.flare) return { strokes, x1: x0 + body };
  const f = flatW(m, broad(m)) / 2;
  return { strokes: tagged(zigzag([{ y: m.xh, l: x0, r: x0 }, { y: 0, l: ax - f, r: ax + f }, { y: m.xh, l: x0 + body, r: x0 + body }], [broad(m), fine(m)]), strokes), x1: x0 + body };
}

/** y: v whose right arm runs on past the baseline and bends into j's stub, at the same turn. */
function y(m: Metrics, x0: number): Body {
  const body = diagBody(m, 0.99);
  // The serif's right arm is thin, and what it runs down into.
  const wd = m.flare ? fine(m) * 0.94 : diagW(m, 0.93);
  const hw = across(wd, body / 2, m.xh);
  const ax = x0 + body * (0.5 + 0.045 * m.flare);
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
  // The tail turns all the way to its end, which is cut nearly plumb.
  const end = inner.x - stub(m) * 0.72;
  const from = (side: 1 | -1, y: number) => { const p = edge(side, y); return S(p.x, p.y, a, 0.6); };
  const arm: Stroke = {
    role: 'tail',
    ribs: [
      { ...cut(topR, m.xh, a, wd, 0, { joint: 'free', terminal: 'diagonal' }), line: true },
      { l: from(1, m.desc + turn * 0.86), r: from(-1, m.desc + m.thin + turn * 0.46) },
      { l: S(end + 14, m.desc - 2, 188), r: S(end - 4, m.desc + m.thin * 0.94, 190), joint: 'free', terminal: 'curve' },
    ],
  };
  if (m.flare) {
    const R = ballR(m, 1.24);
    const bx = edge(-1, m.desc + R).x - R * 0.7;
    arm.ribs = [arm.ribs[0], { l: from(1, -46), r: from(-1, 0) }, bulb(S(bx, m.desc - 10, 176, 0.62), S(bx, m.desc - 10 + 2 * R, 190, 0.5))];
    const [f, g] = [edge(-1, 0).x, edge(1, 0).x];
    const thick = zigzag([{ y: m.xh, l: x0, r: x0 }, { y: 0, l: f, r: g - 2 }, { y: m.xh, l: x0 + body, r: x0 + body }], [broad(m), fine(m)])[0];
    const tags = kneed(ends(diagonal(x0, m.xh, meetX, 0, wd), 'free', ['buried', 1]), true, false);
    return { strokes: [...tagged([thick], [tags]), arm], x1: x0 + body };
  }
  // The left arm thins toward the point it shares with the right, as v's do.
  const left = kneed(toPoint(ends(diagonal(x0 + hw / 2, m.xh, meetX, meetY, wd, { end: 'square' }), 'free', ['buried', 1]), 1, pointThin(m, 0.93)), true, false);
  return { strokes: [left, arm], x1: x0 + body };
}

/** w: two v's sharing a middle point, every diagonal thinning toward each point it ends in. */
function w(m: Metrics, x0: number): Body {
  const wd = diagW(m, 0.86);
  const pt = pointThin(m, 0.86);
  const body = (2 * m.stem + m.counter) * 1.53 - 53 * m.heavy + 116 - m.stem * 0.5;
  const q4 = body / 4;
  const hw = across(wd, q4, m.xh);
  const ins = -hw * 0.04;
  const mid = x0 + body / 2;
  const both = (s: Stroke) => toPoint(toPoint(s, 0, pt), 1, pt);
  const strokes = [
    kneed(toPoint(ends(diagonal(x0 + hw / 2, m.xh, x0 + q4 + ins, 0, wd, { end: 0 }), 'free', ['mitre', 1]), 1, pt), true, false),
    kneed(both(ends(diagonal(x0 + q4 - ins, 0, mid + ins * 0.5, m.xh, wd, { start: 0, end: [m.round, 0] }), ['mitre', 0], ['mitre', 2])), false, false),
    kneed(both(ends(diagonal(mid - ins * 0.5, m.xh, x0 + 3 * q4 + ins, 0, wd, { start: [0, m.round], end: 0 }), ['mitre', 1], ['mitre', 3])), false, false),
    kneed(toPoint(ends(diagonal(x0 + 3 * q4 - ins, 0, x0 + body - hw / 2, m.xh, wd, { start: 0 }), ['mitre', 2]), 0, pt), false, true),
  ];
  if (!m.flare) return { strokes, x1: x0 + body };
  const [A, B] = [broad(m) * 0.97, fine(m) * 0.98];
  const f = flatW(m, A) / 2;
  const at = (k: number, y: number) => ({ y, l: x0 + body * k - f, r: x0 + body * k + f });
  return { strokes: tagged(zigzag([{ y: m.xh, l: x0, r: x0 }, at(0.272, 0), at(0.541, m.xh), at(0.728, 0), { y: m.xh, l: x0 + body, r: x0 + body }], [A, B, A, B]), strokes), x1: x0 + body };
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

/** The x: 1.13 n wide at every weight, its arms crossing a little above the middle, each thinning there as at a point. */
function x(m: Metrics, x0: number): Body {
  const wd = diagW(m, 0.92);
  const body = nWidth(m) * 1.13;
  const pinch = body * 0.03;
  const hw = spanCut(wd, body, m.xh, pinch);
  const yc = m.xh * (1 - (body / 2 - hw / 2 - pinch) / (body - hw - pinch));
  if (m.flare) {
    const [A, B] = [broad(m), fine(m)];
    const line = (xt: number, xb: number, w: number): Stroke => {
      const s = diagonal(xt, m.xh, xb, 0, w);
      const go = (y: number, x: number, t: Rib, k: { line?: boolean }): Rib => ({ ...t, ...k, l: { ...t.l, x: x + w / 2, y }, r: { ...t.r, x: x - w / 2, y } });
      const mid = m.xh * 0.52;
      return { ...s, ribs: [go(m.xh, xt, s.ribs[0], { line: true }), { ...go(mid, xb + (xt - xb) * 0.52, { l: s.ribs[0].l, r: s.ribs[0].r }, { line: true }) }, go(0, xb, s.ribs[1], {})] };
    };
    return { strokes: [line(x0 + A / 2 + pinch, x0 + body - A / 2, A), line(x0 + body - B / 2 - pinch * 1.4, x0 + B / 2 + pinch * 0.4, B)], x1: x0 + body };
  }
  const cross = (s: Stroke) => crossing(s, yc, wd, pointThin(m, 0.92));
  return {
    strokes: [cross(diagonal(x0 + hw / 2 + pinch, m.xh, x0 + body - hw / 2, 0, wd)), cross(diagonal(x0 + body - hw / 2 - pinch, m.xh, x0 + hw / 2, 0, wd))],
    x1: x0 + body,
  };
}

export function z(m: Metrics, x0: number): Body {
  const body = diagBody(m, 0.86);
  const x1 = x0 + body;
  const w0 = m.flare ? m.stem * 0.94 : heavier(m, (k) => diagW(k, 0.95), 1, -0.14);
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

/** k: a stem, an arm run down into it, and a leg that leaves the arm level, bends and runs off along the line (`kick`). */
export function k(m: Metrics, x0: number): Body {
  const s = m.stem;
  const xe = x0 + s;
  const wd = diagW(m, 0.9);
  const wide = roundW(m, 1.05);
  const armTop = x0 + wide * 0.89;
  const up = unit(sub({ x: armTop, y: m.xh }, { x: xe, y: m.xh * 0.35 }));
  const hw = wd / up.y;
  const top = { x: armTop - hw / 2, y: m.xh };
  const arm = ends(diagonal(top.x, top.y, x0 + s / 2, m.xh - (top.x - x0 - s / 2) * (up.y / up.x), wd, { end: 'square' }), 'free', ['buried', 0]);
  const th = heavier(m, (q) => q.thin, 0.86, -0.1);
  const from = rib(xe + (armTop - xe) * 0.3 - hw * 0.33, m.xh * 0.545, 350, th, { round: 0, joint: 'buried', meets: 1 });
  if (m.flare) {
    // The serif's arm is thin, and its leg a thick straight that stands on the line.
    const [A, B] = [broad(m) * 1.16, fine(m) * 1.34];
    const way = (dx: number, dy: number) => (Math.atan2(dy, dx) * 180) / Math.PI;
    const [xt, xj] = [xe + wide * 0.635, xe - s * 0.3];
    const yj = m.xh * 0.404;
    const up2 = way(xj - xt, yj - m.xh);
    const thin: Stroke = { role: 'diagonal', ribs: [{ l: S(xt, m.xh, up2), r: S(xt - B, m.xh, up2), line: true, joint: 'free', terminal: 'diagonal' }, { l: S(xj, yj - B * 0.43, up2), r: S(xj, yj + B * 0.43, up2), joint: 'buried', meets: 0, round: 0 }] };
    const [xa, xb, ya] = [xe + wide * 0.158, x0 + wide * 0.915 - A * 0.5, m.xh * 0.565];
    const down = way(xb - xa, -ya);
    const on = (y: number, k = 1): Rib => { const x = xb + ((xa - xb) * y) / ya; return { l: S(x + (A / 2) * k, y, down, 1 / 3), r: S(x - (A / 2) * k, y, down, 1 / 3) }; };
    const thick: Stroke = { role: 'diagonal', fair: false, ribs: [{ ...on(ya, 0.55), round: 0, joint: 'buried', meets: 1 }, { ...on(m.xh * 0.42), line: true }, on(m.xh * 0.22), on(m.xh * 0.1), { ...on(0), joint: 'free', terminal: 'curve', round: 0 }] };
    return { strokes: [stem(x0, 0, m.asc, s), thin, thick], x1: x0 + wide - 18 };
  }
  // The italic's leg stands nearer.
  const near = 24 * m.italic;
  const leg = kick(m, from, { a: { x: x0 + wide * 0.625 - near, y: m.xh * 0.385 }, b: { x: x0 + wide * 0.722 - near, y: m.xh * 0.19 }, w: wd * 0.96, end: x0 + wide - near * 1.3 });
  return { strokes: [stem(x0, 0, m.asc, s), arm, leg], x1: x0 + wide - 18 };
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

/** The comma: a point, and a tail that comes off its right side, turns under it and is cut square to its way. */
function comma(m: Metrics, x0: number, lift = 0): Body {
  const w = pointW(m);
  const y = lift - m.o * 0.5;
  const drop = m.desc * 0.5 - w * 0.36;
  const tail: Stroke = fair(m, {
    role: 'tail',
    ribs: [
      { l: S(x0 + w, y + w * 0.5, 270), r: S(x0 + w * 0.46, y + w * 0.5, 270), round: 0, joint: 'buried', meets: 0 },
      { l: S(x0 + w * 0.97, y + w * 0.08, 262), r: S(x0 + w * 0.47, y + w * 0.04, 264) },
      { l: S(x0 + w * 0.32, y + drop, 216), r: S(x0 + w * 0.02, y + drop + w * 0.26, 214), joint: 'free', terminal: 'diagonal' },
    ],
  }, { hold: 3 });
  return { strokes: [point(m, x0 + w / 2, lift), tail], x1: x0 + w };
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
  const dot3 = (cx: number): Stroke => disc(cx, w / 2 - m.o * 0.5, w);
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
  // The point stands as far under its line as a round does, and the comma's top with it.
  const top = dotTop(m) - m.o * 0.5;
  const w = pointW(m);
  const bot = top - w + m.desc * 0.5 - w * 0.36;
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

/** How wide the roman's b d p q are. */
const bowlW = (m: Metrics) => roundW(m, 1.035);
/** Where a bowl that has come home meets the outside of its stem. */
const homeAt = (m: Metrics) => m.xh * 0.085;

const b = (m: Metrics, x0: number): Body => {
  const x1 = x0 + bowlW(m);
  return { strokes: [parted(m, x0, 0, m.asc, 'foot', 'r', homeAt(m), 0.8), belled(m, x0, x1)], x1 };
};
const p = (m: Metrics, x0: number): Body => {
  const x1 = x0 + bowlW(m);
  return { strokes: [headed(m, x0, m.desc), belled(m, x0, x1)], x1 };
};
/** d and q: the bowl of the b turned half round, on a stem at its right. */
const turned = (m: Metrics, x0: number, stem: Stroke): Body => {
  const x1 = x0 + bowlW(m);
  return { strokes: [stem, ...turn({ strokes: [belled(m, x0, x1)], advance: 0 }, (x0 + x1) / 2, m.xh / 2).strokes], x1 };
};
const d = (m: Metrics, x0: number): Body => (turned(m, x0, parted(m, x0 + bowlW(m) - m.stem, 0, m.asc, 'foot', 'l', m.xh - parting(m).y - parting(m).gap)));
const q = (m: Metrics, x0: number): Body => (turned(m, x0, parted(m, x0 + bowlW(m) - m.stem, m.desc, m.xh, 'head', 'l', m.xh - homeAt(m), 0.8)));

/** a.ss02: one storey, the q without its descender. */
const aSingle = (m: Metrics, x0: number): Body => turned(m, x0, parted(m, x0 + bowlW(m) - m.stem, 0, m.xh, 'head', 'l', m.xh - homeAt(m), 0.8));

/** u: the n turned half round. */
function u(m: Metrics, x0: number): Body {
  const { strokes, x1 } = n(m, x0);
  return { strokes: turn({ strokes, advance: 0 }, (x0 + x1) / 2, m.xh / 2).strokes, x1 };
}

const DRAWN: Record<string, Draw<Metrics>> = { a, b, c, d, e, f, g, h, i, j, k, l, m: mm, n, o, p, q, r, s: sLetter, t, u, v, w, x, y, z };

/** .notdef, the space, lowercase and unencoded letter alternates, in the font's order. */
export const LETTERS: Glyph<Metrics>[] = [
  { name: '.notdef', draw: notdef },
  { name: 'space', unicode: 0x20, draw: (_m, x0) => ({ strokes: [], x1: x0 }) },
  { name: 'nbspace', unicode: 0xa0, draw: (_m, x0) => ({ strokes: [], x1: x0 }) },
  ...[...'abcdefghijklmnopqrstuvwxyz'].map((ch) => ({ name: ch, unicode: ch.codePointAt(0), draw: DRAWN[ch] })),
  { name: 'dotlessi', unicode: 0x131, draw: dotless },
  { name: 'a.ss02', draw: aSingle },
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
