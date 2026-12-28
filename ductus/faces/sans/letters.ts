/**
 * AppAutomaton Sans lowercase letters, ligatures, alternates, and editorial punctuation.
 *
 * Drawn across 300–700: wide geometric-grotesque arches (`n`, full-width `m`),
 * symmetric U-hook `u`, exact cap-height flat-top `t`, wide flat-hooded `f` + open `f`-ligatures,
 * geometric chevron `k`, horizontal (0°/180°) terminal shears on `c/e/s/g`, sharp rectangular dots
 * with their tops near the ascender, and single-storey `a`/`g` with `a.ss02`/`g.ss01` alternates.
 */

import type { Stroke } from '../../src/glyph/stroke.ts';
import { S, bar, ends, flop, oval, rib, shift, stem, turn, type Box } from '../../src/kit/shapes.ts';
import { across, diagonal, inset, loop, ovals } from '../../src/kit/anatomy.ts';
import type { Body, Glyph } from '../../src/kit/spacing.ts';
import {
  arch,
  arm,
  bowlEnd,
  bowlRight,
  circleDot,
  curl,
  dot,
  dotTop,
  footed,
  openRound,
  pipe,
  point,
  pointThin,
  rectDot,
  flatS,
  toPoint,
} from './parts.ts';
import { bodyW, byW, heavier, inX, type Metrics } from './space.ts';

// Arches ———————————————————————————————————————————————————————————————————

function n(m: Metrics, x0: number): Body {
  const xr = x0 + m.stem + m.counter;
  return { strokes: [stem(x0, 0, m.xh, m.stem), ends(arch(m, x0, xr), ['spring', 0])], x1: xr + m.stem };
}

function h(m: Metrics, x0: number): Body {
  const d = n(m, x0);
  d.strokes[0] = stem(x0, 0, m.asc, m.stem);
  return d;
}

/** Full-width `m`: full stem weight and open 0.972× counters (730/755/831u body). */
function mm(m: Metrics, x0: number): Body {
  const c = m.counter * 0.972;
  const mid = m.stem;
  const x1 = x0 + m.stem + c;
  const x2 = x1 + mid + c;
  const first = arch(m, x0, x1, { leg: mid, legTop: m.crotch + m.xh * 0.04 });
  const second = arch(m, x1 + mid - m.stem, x2, { beside: first });
  return {
    strokes: [stem(x0, 0, m.xh, m.stem), ends(first, ['spring', 0]), ends(second, ['spring', 1])],
    x1: x2 + m.stem,
  };
}

/** Symmetric lowercase U-hook `u` (zero baseline right spur, 399/422/495u body). */
function u(m: Metrics, x0: number): Body {
  const s = m.stem;
  const w = bodyW(m, 399, 422, 495);
  const xr = x0 + w - s;
  const cx = x0 + w / 2;
  const turnY = inX(m, 192, 198, 224);
  const bot = -m.o * 0.9;
  const inside = { tl: m.ti, tr: m.t };
  const stroke: Stroke = {
    role: 'hook',
    ribs: [
      rib(x0 + s / 2, m.xh, 270, s, { ...inside, line: true, joint: 'free', terminal: 'stem' }),
      { l: S(x0 + s, turnY, 270, m.ti + 0.02), r: S(x0, turnY, 270, m.t + 0.02) },
      { l: S(cx, bot + m.thin, 0, m.ti + 0.04), r: S(cx, bot, 0, m.t + 0.08) },
      { l: S(xr, turnY, 90, m.ti + 0.02), r: S(xr + s, turnY, 90, m.t + 0.02), line: true },
      rib(xr + s / 2, m.xh, 90, s, { ...inside, joint: 'free', terminal: 'stem' }),
    ],
  };
  return { strokes: [stroke], x1: x0 + w };
}

function r(m: Metrics, x0: number): Body {
  const s = m.stem;
  const w = bodyW(m, 335, 354, 400);
  const xe = x0 + s;
  const xEnd = x0 + w;
  const crown = xe + (xEnd - xe) * 0.56;
  const top = m.xh + byW(m, 2, 4, 1);
  const shoulder = arm(m, { xe, top, y: m.crotch, crown, xEnd, meets: 0 });
  return { strokes: [stem(x0, 0, m.xh, s), shoulder], x1: xEnd };
}

// Rounds ———————————————————————————————————————————————————————————————————

function o(m: Metrics, x0: number): Body {
  const box: Box = { x0, x1: x0 + m.oBody, y0: -m.o, y1: m.xh + m.o };
  return { strokes: [loop(m, box, inset(box, m.bowl, m.thin))], x1: box.x1 };
}

function bowlStem(m: Metrics, x0: number, y0: number, y1: number, w: number): Body {
  const xs = x0 + w - m.stem;
  return { strokes: [stem(xs, y0, y1, m.stem), bowlRight(m, x0, xs, { meets: 0 })], x1: xs + m.stem };
}

/** Single-storey `a` (default): circular bowl meeting a straight vertical stem, zero foot spur. */
const a = (m: Metrics, x0: number): Body => bowlStem(m, x0, 0, m.xh, bodyW(m, 428, 452, 519));

/** Double-storey `a.ss02`: horizontal upper cut + open lower belly. */
function aDouble(m: Metrics, x0: number): Body {
  const s = m.stem;
  const w = bodyW(m, 446, 465, 529);
  const xs = x0 + w - s;
  const top = m.xh + m.o;
  const thinTop = heavier(m, (k) => k.thin, 0.96, -0.06);
  const xU0 = x0 + w * 0.03;
  const outer = oval(xU0, xs + s, -m.o, top, m.t);
  const inner = oval(xU0 + m.bowl * 0.94, xs, -m.o + thinTop, top - thinTop, m.ti);
  const yTurn = heavier(m, (k) => k.xh, 0.60, -0.015);
  const shoulder: Stroke = {
    role: 'hook',
    ribs: [
      rib(xs + s / 2, 0, 90, s, { line: true, joint: 'free', terminal: 'stem' }),
      { l: S(xs, yTurn, 90, m.ti), r: S(xs + s, yTurn, 90, m.t) },
      { l: S(inner.cx, top - thinTop, 180, m.ti), r: S(outer.cx, top, 180, m.t) },
      bowlEnd(m, inner, outer, { kind: 'e', at: [-1, 1], side: m.bowl * 0.94, innerLeft: true }),
    ],
  };
  const bw = heavier(m, (k) => k.bowl, 0.94, -0.08);
  const yTop = heavier(m, (k) => k.xh, 0.585, -0.015);
  const thinB = heavier(m, (k) => k.thin, 0.86, -0.14);
  const yMid = heavier(m, (k) => k.xh, 0.275, 0.005);
  const cxo = x0 + (xs - x0) * 0.46;
  const cxi = x0 + bw + (xs - x0 - bw) * 0.46;
  const bowlStroke = footed(
    m,
    {
      role: 'bowl',
      ribs: [
        { l: S(xs + 0.5, yTop - thinB, 178, 0.54), r: S(xs + s * 0.25, yTop, 178, 0.56), round: 0, joint: 'buried', meets: 0 },
        { l: S(x0 + bw, yMid + m.xh * 0.01, 270, 0.62, m.ti), r: S(x0, yMid, 270, 0.64, m.t) },
        { l: S(cxi, -m.o + thinB, 0, m.ti), r: S(cxo, -m.o, 0, m.t) },
      ],
    },
    xs,
    heavier(m, (k) => k.xh, 0.23, -0.01),
    s * 0.92,
    0,
  );
  return { strokes: [shoulder, bowlStroke], x1: xs + s };
}

const d = (m: Metrics, x0: number) => bowlStem(m, x0, 0, m.asc, bodyW(m, 440, 463, 530));
const q = (m: Metrics, x0: number) => bowlStem(m, x0, m.desc, m.xh, bodyW(m, 440, 463, 530));

function c(m: Metrics, x0: number): Body {
  const box: Box = { x0, x1: x0 + bodyW(m, 438, 455, 503), y0: -m.o, y1: m.xh + m.o };
  const stroke = openRound(m, box, m.bowl, m.thin, 'bowl');
  const x1 = Math.max(stroke.ribs[0].r.x, stroke.ribs[stroke.ribs.length - 1].r.x);
  return { strokes: [stroke], x1 };
}

/** Geometric `e`: full-reach lower-right terminal, offset crowns, crisp eye. */
function e(m: Metrics, x0: number): Body {
  const w = bodyW(m, 435, 455, 516);
  const x1 = x0 + w;
  const y0 = -m.o;
  const y1 = m.xh + m.o;
  const cy = (y0 + y1) / 2;
  const cxTop = x0 + bodyW(m, 218, 228, 258);
  const cxBot = x0 + bodyW(m, 227, 237, 269);
  const sd = m.bowl;
  const thTop = heavier(m, (k) => k.thin, 0.93, -0.07);
  const thBot = heavier(m, (k) => k.thin, 0.985, -0.04);
  const yb = inX(m, 265, 270, 279);
  const barW = heavier(m, (k) => k.bar, 0.86, -0.16);
  const apShift = (m.ap - 0.35) * 28;
  const yTerm = inX(m, 122, 132, 154) - apShift;
  const xTermOut = x1 - 3 - apShift * 0.10;
  const termW = heavier(m, (k) => k.bowl, 0.92, 0.06);
  const aOut = 74 + 9 * m.heavy;
  const aIn = 65 + 9 * m.heavy;
  const yOutTurn = yb - barW / 2 + heavier(m, (k) => k.bar, 0.16, 0.08);
  return {
    strokes: [
      ends(
        {
          role: 'bowl',
          fair: false,
          ribs: [
            { l: S(x1 - sd, yb - barW / 2, 90, m.ti), r: S(x1, yb - barW / 2, 90, m.t), line: true, round: 0 },
            { l: S(x1 - sd, yb + barW / 2, 90, m.ti), r: S(x1, yOutTurn, 90, m.t) },
            { l: S(cxTop, y1 - thTop, 180, m.ti), r: S(cxTop, y1, 180, m.t) },
            { l: S(x0 + sd, cy, 270, m.ti), r: S(x0, cy, 270, m.t) },
            { l: S(cxBot, y0 + thBot, 0, m.ti + 0.02, m.ti + 0.04), r: S(cxBot, y0, 0, m.t + 0.01, m.t + 0.06) },
            { l: S(xTermOut - termW, yTerm, aIn, 0.56), r: S(xTermOut, yTerm, aOut, 0.58), joint: 'free', terminal: 'curve' },
          ],
        },
        ['buried', 1],
      ),
      ends(bar(x0 + sd * 0.45, x1 - sd * 0.02, yb, barW, { left: 0, right: 0 }), ['buried', 0], ['buried', 0]),
    ],
    x1,
  };
}

/** Architectural `s`: flat -6° straight spine and wide horizontal hoods. */
function sLetter(m: Metrics, x0: number): Body {
  const w = bodyW(m, 409, 429, 493);
  const stroke = flatS(m, {
    x0,
    x1: x0 + w,
    y0: -m.o,
    y1: m.xh + m.o,
    // The spine carries the upper half's ink to the left: the upper bowl stands to the right to answer it, or the S leans.
    xUL: x0 + bodyW(m, 18, 18, 19),
    xUpR: x0 + bodyW(m, 401, 421, 484),
    cxTop: x0 + bodyW(m, 208, 218, 252),
    cxBot: x0 + bodyW(m, 212, 221, 246),
    yUL: inX(m, 357, 361, 366),
    yLR: inX(m, 130, 137, 157),
    yUpCut: inX(m, 358, 359, 370),
    yLoCut: inX(m, 132, 143, 152),
    cutUpW: heavier(m, (k) => k.bowl, 0.955, 0.03),
    cutLoW: heavier(m, (k) => k.bowl, 0.985, 0.03),
    sideU: heavier(m, (k) => k.stem, 0.97, 0.02),
    sideL: heavier(m, (k) => k.stem, 0.99, 0.01),
    thTop: heavier(m, (k) => k.thin, 0.94, -0.10),
    thBot: heavier(m, (k) => k.thin, 0.965, -0.11),
    xSpL: x0 + bodyW(m, 174, 183, 219),
    xSpR: x0 + bodyW(m, 236, 245, 270),
    ySpL: inX(m, 254, 260, 267),
    ySpR: inX(m, 247, 253, 261),
    spW: heavier(m, (k) => k.thin, 1.03, -0.05),
    apScale: 20,
  });
  return { strokes: [stroke], x1: x0 + w };
}

/** Single-storey `g` (default): circular bowl + full-width sweeping descender ending in a 0° horizontal cut. */
function g(m: Metrics, x0: number): Body {
  const w = bodyW(m, 436, 458, 523);
  const xs = x0 + w - m.stem;
  const bowl = bowlRight(m, x0, xs, { y0: -m.o, meets: 0 });
  const tail = curl(m, {
    x0: x0 - bodyW(m, 10, 10, 4),
    xs,
    top: m.xh,
    cy: byW(m, -14, -14, 22),
    bot: byW(m, -226, -226, -214),
    thin: heavier(m, (k) => k.thin, 0.96, -0.16),
    kind: 'g',
  });
  return { strokes: [tail, bowl], x1: xs + m.stem };
}

/**
 * Double-storey `g.ss01`: balanced grotesque proportions, crisp horizontal rectangular ear,
 * raised spacious lower loop (`y1 = 0.25*xh`, wide open counter through `700H`), and smooth
 * monotonically-turning grotesque C-neck on the left (zero Z-knot).
 */
function gDouble(m: Metrics, x0: number): Body {
  const w = bodyW(m, 456, 482, 548);
  const sdU = heavier(m, (k) => k.bowl, 0.86, -0.10);
  const thU = heavier(m, (k) => k.thin, 0.84, -0.12);
  const sdL = heavier(m, (k) => k.bowl, 0.86, -0.11);
  const thL = heavier(m, (k) => k.thin, 0.82, -0.14);

  const upBox: Box = { x0: x0 + w * 0.09, x1: x0 + w * 0.85, y0: m.xh * 0.42, y1: m.xh + m.o };
  const loBox: Box = { x0, x1: x0 + w, y0: byW(m, -220, -222, -214), y1: m.xh * 0.25 };

  const upper = loop(m, upBox, inset(upBox, sdU, thU));
  const lower = loop(m, loBox, inset(loBox, sdL, thL));

  const earT = thU * 0.90;
  const earY = m.xh - earT * 0.42;
  const ear = ends(bar(upBox.x1 - sdU * 0.72, x0 + w * 0.99, earY, earT, { left: 0, right: 0 }), ['buried', 0], 'free');

  const linkW = heavier(m, (k) => k.thin, 0.84, -0.11);
  const link: Stroke = {
    role: 'curve',
    fair: false,
    ribs: [
      rib(upBox.x0 + (upBox.x1 - upBox.x0) * 0.24, upBox.y0 + thU * 0.46, 212, linkW, { t: 0.56, round: 0, joint: 'buried', meets: 0 }),
      rib(x0 + w * 0.08 + linkW * 0.52, m.xh * 0.315, 272, linkW * 0.96, { t: 0.56 }),
      rib(x0 + w * 0.34, loBox.y1 - thL * 0.48, 354, linkW, { t: 0.56, round: 0, joint: 'buried', meets: 3 }),
    ],
  };

  return { strokes: [upper, ear, link, lower], x1: x0 + w };
}

// Stems, hooks, ligatures ——————————————————————————————————————————————————

function dotOver(m: Metrics, cx: number): Stroke {
  return dot(m, cx, dotTop(m) - m.dotH);
}

function dotlessi(m: Metrics, x0: number): Body {
  return { strokes: [stem(x0, 0, m.xh, m.stem)], x1: x0 + m.stem };
}

function i(m: Metrics, x0: number): Body {
  return { strokes: [stem(x0, 0, m.xh, m.stem), dotOver(m, x0 + m.stem / 2)], x1: x0 + m.stem };
}

function l(m: Metrics, x0: number): Body {
  return { strokes: [stem(x0, 0, m.asc, m.stem)], x1: x0 + m.stem };
}

const barLeft = (m: Metrics) => bodyW(m, 138, 129, 121);
const tBarRight = (m: Metrics) => bodyW(m, 189, 179, 157);
const fBarRight = (m: Metrics) => bodyW(m, 179, 170, 153);
const fHoodRight = (m: Metrics) => bodyW(m, 260, 251, 213);

/** Architectural `t`: stem reaches capHeight = 710, generous crossbar & broad hook. */
function t(m: Metrics, xBar: number): Body {
  const xs = xBar + barLeft(m);
  const reach = tBarRight(m);
  const barEnd = xs + m.stem + reach;
  const turn = byW(m, 156, 162, 168);
  return {
    strokes: [
      pipe(m, { xs, base: 0, top: m.cap, reach, turn }),
      bar(xBar, barEnd, m.xh - m.bar / 2, m.bar),
    ],
    x1: barEnd,
  };
}

/** Wide flat-topped architectural `f` (top at the ascender, hood overhanging past crossbar). */
function f(m: Metrics, xBar: number): Body {
  const xs = xBar + barLeft(m);
  const barEnd = xs + m.stem + fBarRight(m);
  const turn = byW(m, 160, 166, 154);
  const hung = pipe(m, { xs, base: 0, top: m.asc, reach: fHoodRight(m), turn });
  const head = flop({ strokes: [hung], advance: 0 }, m.asc / 2).strokes[0];
  return {
    strokes: [head, bar(xBar, barEnd, m.xh - m.bar / 2, m.bar)],
    x1: barEnd,
  };
}

function j(m: Metrics, xj: number): Body {
  const reach = bodyW(m, 202, 193, 174);
  const turn = byW(m, 168, 172, 172);
  return {
    strokes: [pipe(m, { xs: xj, base: m.desc, top: m.xh, left: true, reach, turn }), dotOver(m, xj + m.stem / 2)],
    x1: xj + m.stem,
  };
}

/**
 * Architectural f-ligatures (`adv = 716/731/807` on `f_l`,
 * `713/729/804` on `f_i`): trimmed flat-topped hoods (`218/202/177`) rising flush to the ascender
 * and crisp `f` crossbars stopping cleanly before `i`/`l` with zero boxy clutter in Bold.
 */
const ligGap = (m: Metrics) => bodyW(m, 322, 294, 263);
const ligTurn = (m: Metrics) => byW(m, 152, 156, 146);

function ligArch(m: Metrics, xs: number, reach: number, thinHook: number): Stroke {
  const hung = pipe(m, { xs, base: 0, top: m.asc, reach, turn: ligTurn(m), thin: thinHook });
  return flop({ strokes: [hung], advance: 0 }, m.asc / 2).strokes[0];
}

function ffLig(m: Metrics, xBar: number): Body {
  const xs1 = xBar + barLeft(m);
  const gap = ligGap(m);
  const xs2 = xs1 + m.stem + gap;
  const barEnd = xs2 + m.stem + fBarRight(m);
  const thinHook = heavier(m, (k) => k.thin, 0.96, -0.04);
  const h1 = ligArch(m, xs1, gap * 0.68, thinHook);
  const h2 = flop(
    { strokes: [pipe(m, { xs: xs2, base: 0, top: m.asc, reach: fHoodRight(m), turn: byW(m, 160, 166, 154), thin: thinHook })], advance: 0 },
    m.asc / 2,
  ).strokes[0];
  return {
    strokes: [h1, h2, bar(xBar, barEnd, m.xh - m.bar / 2, m.bar)],
    x1: barEnd,
  };
}

function fiLig(m: Metrics, xBar: number): Body {
  const xs = xBar + barLeft(m);
  const gap = ligGap(m);
  const xi = xs + m.stem + gap;
  const thinHook = heavier(m, (k) => k.thin, 0.96, -0.04);
  const head = ligArch(m, xs, bodyW(m, 218, 202, 177), thinHook);
  const barEnd = xs + m.stem + fBarRight(m);
  return {
    strokes: [
      head,
      stem(xi, 0, m.xh, m.stem),
      dotOver(m, xi + m.stem / 2),
      bar(xBar, barEnd, m.xh - m.bar / 2, m.bar),
    ],
    x1: xi + m.stem,
  };
}

function flLig(m: Metrics, xBar: number): Body {
  const xs = xBar + barLeft(m);
  const gap = ligGap(m);
  const xl = xs + m.stem + gap;
  const thinHook = heavier(m, (k) => k.thin, 0.96, -0.04);
  const head = ligArch(m, xs, bodyW(m, 218, 202, 177), thinHook);
  const barEnd = xs + m.stem + fBarRight(m);
  return {
    strokes: [
      head,
      stem(xl, 0, m.asc, m.stem),
      bar(xBar, barEnd, m.xh - m.bar / 2, m.bar),
    ],
    x1: xl + m.stem,
  };
}

function ffiLig(m: Metrics, xBar: number): Body {
  const xs1 = xBar + barLeft(m);
  const gap = ligGap(m);
  const xs2 = xs1 + m.stem + gap;
  const xi = xs2 + m.stem + gap;
  const thinHook = heavier(m, (k) => k.thin, 0.96, -0.04);
  const reach = bodyW(m, 218, 202, 177);
  const h1 = ligArch(m, xs1, reach, thinHook);
  const h2 = ligArch(m, xs2, reach, thinHook);
  const barEnd = xs2 + m.stem + fBarRight(m);
  return {
    strokes: [
      h1,
      h2,
      stem(xi, 0, m.xh, m.stem),
      dotOver(m, xi + m.stem / 2),
      bar(xBar, barEnd, m.xh - m.bar / 2, m.bar),
    ],
    x1: xi + m.stem,
  };
}

function fflLig(m: Metrics, xBar: number): Body {
  const xs1 = xBar + barLeft(m);
  const gap = ligGap(m);
  const xs2 = xs1 + m.stem + gap;
  const xl = xs2 + m.stem + gap;
  const thinHook = heavier(m, (k) => k.thin, 0.96, -0.04);
  const reach = bodyW(m, 218, 202, 177);
  const h1 = ligArch(m, xs1, reach, thinHook);
  const h2 = ligArch(m, xs2, reach, thinHook);
  const barEnd = xs2 + m.stem + fBarRight(m);
  return {
    strokes: [
      h1,
      h2,
      stem(xl, 0, m.asc, m.stem),
      bar(xBar, barEnd, m.xh - m.bar / 2, m.bar),
    ],
    x1: xl + m.stem,
  };
}

// Diagonals ————————————————————————————————————————————————————————————————

function v(m: Metrics, x0: number): Body {
  const wd = heavier(m, (k) => k.stem, 0.95, -0.02);
  const pt = pointThin(m, 0.94) * 0.45;
  const body = bodyW(m, 460, 484, 563);
  const hw = across(wd, body / 2, m.xh);
  const ax = x0 + body / 2;
  const apexGap = byW(m, 0, 2, 12);
  return {
    strokes: [
      toPoint(ends(diagonal(x0 + hw / 2, m.xh, ax - apexGap, 0, wd, { end: 0 }), 'free', ['mitre', 1]), 1, pt),
      toPoint(ends(diagonal(ax + apexGap, 0, x0 + body - hw / 2, m.xh, wd, { start: 0 }), ['mitre', 0]), 0, pt),
    ],
    x1: x0 + body,
  };
}

/** Straight-V `y`: diagonals running straight to descender with zero stance shrinkage. */
function y(m: Metrics, x0: number): Body {
  const bw = bodyW(m, 461, 485, 566);
  const topL1 = x0 + bodyW(m, 70, 100, 182);
  const topR0 = x0 + bodyW(m, 397, 392, 403);
  const topR1 = x0 + bw;
  const botL = x0 + bodyW(m, 112, 111, 136);
  const botR = x0 + bodyW(m, 174, 202, 299);
  const xMeetL = x0 + bodyW(m, 201, 199, 213);
  // Where the arms meet moves with the lines they lie on, which run from the descender to the x-height.
  const meetY = (y: number) => m.desc + ((y - m.desc) * (m.xh - m.desc)) / (m.xh / m.xScale - m.desc);
  const yMeetL = meetY(byW(m, 5, 8, 2));
  const xMeetR = x0 + bodyW(m, 260, 274, 336);
  const yMeetR = meetY(byW(m, 42, 64, 128));
  const aL = (Math.atan2(yMeetL - m.xh, xMeetL - x0) * 180) / Math.PI;
  const aR = (Math.atan2(m.desc - m.xh, botR - topR1) * 180) / Math.PI;
  const leftArm: Stroke = {
    role: 'diagonal',
    ribs: [
      { l: S(topL1, m.xh, aL), r: S(x0, m.xh, aL), line: true, joint: 'free', terminal: 'diagonal' },
      { l: S(xMeetR, yMeetR, aL), r: S(xMeetL, yMeetL, aL), round: 0, joint: 'buried', meets: 1 },
    ],
  };
  const rightLeg: Stroke = {
    role: 'tail',
    ribs: [
      { l: S(topR1, m.xh, aR), r: S(topR0, m.xh, aR), line: true, joint: 'free', terminal: 'diagonal' },
      { l: S(botR, m.desc, aR), r: S(botL, m.desc, aR), joint: 'free', terminal: 'diagonal' },
    ],
  };
  return { strokes: [leftArm, rightLeg], x1: topR1 };
}

/** Lowercase `w`: inward-set troughs (~27.5% from edges) and crisp flat center peak. */
function w(m: Metrics, x0: number): Body {
  const wd = heavier(m, (k) => k.stem, 0.90, -0.04);
  const pt = pointThin(m, 0.88) * 0.40;
  const body = bodyW(m, 729, 753, 827);
  const qL = bodyW(m, 198, 211, 249);
  const qR = body - bodyW(m, 196, 208, 241);
  const hw = across(wd, qL, m.xh);
  const mid = x0 + body / 2;
  const peakGap = byW(m, 0, 1, 9);
  const both = (s: Stroke) => toPoint(toPoint(s, 0, pt), 1, pt);
  return {
    strokes: [
      toPoint(ends(diagonal(x0 + hw / 2, m.xh, x0 + qL, 0, wd, { end: 0 }), 'free', ['mitre', 1]), 1, pt),
      both(ends(diagonal(x0 + qL, 0, mid - peakGap, m.xh, wd, { start: 0, end: 0 }), ['mitre', 0], ['mitre', 2])),
      both(ends(diagonal(mid + peakGap, m.xh, x0 + qR, 0, wd, { start: 0, end: 0 }), ['mitre', 1], ['mitre', 3])),
      toPoint(ends(diagonal(x0 + qR, 0, x0 + body - hw / 2, m.xh, wd, { start: 0 }), ['mitre', 2]), 0, pt),
    ],
    x1: x0 + body,
  };
}

/**
 * Lowercase `x`: straight diagonals. Its top is narrower than its foot, so the strokes cross a little above the middle,
 * where the eye takes the middle to be; crossed at the half, an x looks as if it were sinking.
 */
function x(m: Metrics, x0: number): Body {
  const bw = bodyW(m, 482, 506, 602);
  const x1 = x0 + bw;
  const topL0 = x0 + bodyW(m, 12, 14, 18);
  const topL1 = x0 + bodyW(m, 94, 132, 222);
  const topR0 = x0 + bodyW(m, 394, 383, 400);
  const topR1 = x0 + bodyW(m, 470, 492, 585);
  const botL0 = x0 + bodyW(m, 1, 1, 0);
  const botL1 = x0 + bodyW(m, 76, 108, 184);
  const botR0 = x0 + bodyW(m, 405, 394, 407);
  const a1 = (Math.atan2(-m.xh, botR0 - topL0) * 180) / Math.PI;
  const a2 = (Math.atan2(-m.xh, botL0 - topR0) * 180) / Math.PI;
  const d1: Stroke = {
    role: 'diagonal',
    ribs: [
      { l: S(topL1, m.xh, a1), r: S(topL0, m.xh, a1), line: true, joint: 'free', terminal: 'diagonal' },
      { l: S(x1, 0, a1), r: S(botR0, 0, a1), joint: 'free', terminal: 'diagonal' },
    ],
  };
  const d2: Stroke = {
    role: 'diagonal',
    ribs: [
      { l: S(topR1, m.xh, a2), r: S(topR0, m.xh, a2), line: true, joint: 'free', terminal: 'diagonal' },
      { l: S(botL1, 0, a2), r: S(botL0, 0, a2), joint: 'free', terminal: 'diagonal' },
    ],
  };
  return { strokes: [d1, d2], x1 };
}

/** Lowercase `z`: diagonal hitting half-bar outer corners cleanly buried in top/bot bars. */
function z(m: Metrics, x0: number): Body {
  const bw = bodyW(m, 449, 459, 508);
  const x1 = x0 + bw;
  const topInsetL = bodyW(m, 4, 4, 4);
  const topInsetR = bodyW(m, 32, 32, 34);
  const xTopR = x1 - topInsetR;
  const t = m.thin * 0.97;
  const yTopOut = m.xh - t;
  const yBotOut = t;
  const xBotIn = x0 + bodyW(m, 84, 118, 206);
  const xTopIn = xTopR - bodyW(m, 88, 124, 210);
  const mL = (m.xh - t - yBotOut) / (xTopIn - x0);
  const mR = (yTopOut - t) / (xTopR - xBotIn);
  const yBurTop = m.xh - t * 0.5;
  const yBurBot = t * 0.5;
  const xBurTopL = xTopIn + (yBurTop - (m.xh - t)) / mL;
  const xBurBotR = xBotIn - (t - yBurBot) / mR;
  const a = (Math.atan2(yBotOut - (m.xh - t), x0 - xTopIn) * 180) / Math.PI;
  const diag: Stroke = {
    role: 'diagonal',
    ribs: [
      { l: S(xTopR, yTopOut, a), r: S(xBurTopL, yBurTop, a), line: true, round: 0, joint: 'buried', meets: 1 },
      { l: S(xBurBotR, yBurBot, a), r: S(x0, yBotOut, a), round: 0, joint: 'buried', meets: 2 },
    ],
  };
  return {
    strokes: [diag, bar(x0 + topInsetL, xTopR, m.xh - t / 2, t), bar(x0, x1, t / 2, t)],
    x1,
  };
}

/** Lowercase `k`: architectural chevron junction with buried corners >= 28u clear of outer edges. */
function k(m: Metrics, x0: number): Body {
  const s = heavier(m, (k) => k.stem, 0.96, 0.04);
  const xe = x0 + s;
  const xFootR = x0 + bodyW(m, 436, 459, 548);
  const xFootL = x0 + bodyW(m, 348, 336, 346);
  const xArmR = x0 + bodyW(m, 423, 446, 527);
  const xArmL = x0 + bodyW(m, 331, 321, 333);
  const xCr = x0 + bodyW(m, 128, 186, 325);
  const yCr = inX(m, 253, 261, 279);
  const yUp = inX(m, 269, 282, 314);
  const yLo = inX(m, 231, 232, 227);
  const xArmBur = xe - s * 0.55;
  const xLegBur = xe - s * 0.35;
  const mUp = (m.xh - yUp) / (xArmL - xe);
  const mLo = yLo / (xFootL - xe);
  const yBurArm = yUp - (xe - xArmBur) * mUp;
  const yBurLeg = yLo + (xe - xLegBur) * mLo;
  const aArm = (Math.atan2(yBurArm - m.xh, xArmBur - xArmL) * 180) / Math.PI;
  const aLeg = (Math.atan2(-yBurLeg, xFootL - xLegBur) * 180) / Math.PI;

  const armS: Stroke = {
    role: 'diagonal',
    ribs: [
      { l: S(xArmR, m.xh, aArm), r: S(xArmL, m.xh, aArm), line: true, joint: 'free', terminal: 'diagonal' },
      { l: S(xCr, yCr, aArm), r: S(xArmBur, yBurArm, aArm), round: 0, joint: 'buried', meets: 2 },
    ],
  };
  const legS: Stroke = {
    role: 'diagonal',
    ribs: [
      { l: S(xCr, yCr, aLeg), r: S(xLegBur, yBurLeg, aLeg), line: true, round: 0, joint: 'buried', meets: 1 },
      { l: S(xFootR, 0, aLeg), r: S(xFootL, 0, aLeg), joint: 'free', terminal: 'diagonal' },
    ],
  };
  return { strokes: [stem(x0, 0, m.asc, s), armS, legS], x1: xFootR };
}

// Western Latin lowercase specials —————————————————————————————————————————

/**
 * `ß` (germandbls): round upper bowl sweeping smoothly into the
 * waist notch, lower-right belly turning cleanly horizontally toward the stem with a plumb vertical
 * cut at `x = x0 + 179/186/230`, leaving a crisp open baseline gap.
 */
function germandbls(m: Metrics, x0: number): Body {
  const s = m.stem;
  const w = bodyW(m, 435, 457, 519);
  const x1 = x0 + w;
  const top = m.asc + 12;
  const sdU = heavier(m, (k) => k.bowl, 0.98, -0.01);
  const sdL = heavier(m, (k) => k.bowl, 0.99, 0.0);
  const th = heavier(m, (k) => k.thin, 0.98, 0.04);
  const thMid = heavier(m, (k) => k.thin, 0.96, 0.03);
  const xUpR = x0 + bodyW(m, 390, 412, 480);
  const xCut = x0 + bodyW(m, 179, 186, 230);
  const xNotch = x0 + bodyW(m, 282, 310, 385);
  const yNotch = byW(m, 406, 408, 406);
  const yWaist = byW(m, 398, 395.5, 381);
  const yStemTurn = byW(m, 532, 531, 512);
  const yUpMid = byW(m, 559, 552, 540);
  const yLoMid = byW(m, 214, 219, 216);
  const cxTop = x0 + bodyW(m, 195, 206, 241);
  const xUpTurnIn = xCut + bodyW(m, 10, 7, 2);
  const xLoTurnIn = xCut + bodyW(m, 21, 22, 27);
  const xBotTurnOut = xCut + bodyW(m, 30, 39, 50);

  const upper: Stroke = {
    role: 'arch',
    fair: false,
    ribs: [
      rib(x0 + s / 2, 0, 90, s, { line: true, joint: 'free', terminal: 'stem' }),
      { l: S(x0, yStemTurn, 90, m.t), r: S(x0 + s, yStemTurn, 90, m.ti) },
      { l: S(cxTop, top, 0, m.t), r: S(cxTop, top - th, 0, m.ti) },
      { l: S(xUpR, yUpMid, 270, m.t), r: S(xUpR - sdU, yUpMid, 270, m.ti) },
      { l: S(xNotch, yNotch, 194, 0.56), r: S(xUpTurnIn, yWaist + thMid / 2, 180, m.ti), line: true },
      { l: S(xCut, yWaist - thMid / 2, 180, m.t), r: S(xCut, yWaist + thMid / 2, 180, m.ti), round: 0, joint: 'buried', meets: 1 },
    ],
  };

  const lower: Stroke = {
    role: 'bowl',
    fair: false,
    ribs: [
      { l: S(xCut, yWaist + thMid / 2, 0, m.t), r: S(xCut, yWaist - thMid / 2, 0, m.ti), line: true, round: 0, joint: 'buried', meets: 0 },
      { l: S(xNotch, yNotch, -14, 0.56), r: S(xLoTurnIn, yWaist - thMid / 2, 0, m.ti) },
      { l: S(x1, yLoMid, 270, m.t), r: S(x1 - sdL, yLoMid, 270, m.ti) },
      { l: S(xBotTurnOut, 0, 180, m.t + 0.02), r: S(xLoTurnIn, th, 180, m.ti + 0.02), line: true },
      { l: S(xCut, 0, 180, m.t), r: S(xCut, th, 180, m.ti), joint: 'free', terminal: 'bar' },
    ],
  };
  return { strokes: [upper, lower], x1 };
}

/** `æ` (U+00E6): unmistakable double-storey `a` left half fused seamlessly onto `e`. */
function ae(m: Metrics, x0: number): Body {
  const wA = heavier(m, (k) => k.oBody, 0.93, 0.04);
  const wE = heavier(m, (k) => k.oBody, 0.93, 0.04);
  const sd = heavier(m, (k) => k.bowl, 0.92, -0.10);
  const th = heavier(m, (k) => k.thin, 0.92, -0.10);
  const xMid = x0 + wA - sd * 0.88;
  const x1 = xMid + wE;

  const eBox: Box = { x0: xMid, x1, y0: -m.o, y1: m.xh + m.o };
  const eIn = inset(eBox, sd, th);
  const { outer: eOut, inner: eInner } = ovals(m, eBox, sd, th);
  const ring = loop(m, eBox, eIn).ribs;
  const yb = inX(m, 265, 270, 279);
  const barW = heavier(m, (k) => k.bar, 0.84, -0.16);
  const side = (y: number, line = false) => ({
    l: S(eIn.x1, y, 90, m.ti),
    r: S(eBox.x1, y, 90, m.t),
    ...(line ? { line: true, round: 0 } : {}),
  });

  const eBowl = ends(
    {
      role: 'bowl',
      ribs: [
        side(yb - barW / 2, true),
        side(yb + barW / 2),
        ring[2],
        ring[3],
        ring[0],
        bowlEnd(m, eInner, eOut, { kind: 'e', at: [1, -1], side: sd, innerLeft: true }),
      ],
    },
    ['buried', 1],
  );
  const eBar = ends(bar(eBox.x0 + sd * 0.45, eBox.x1 - sd * 0.02, yb, barW, { left: 0, right: 0 }), ['buried', 0], ['buried', 0]);

  const top = m.xh + m.o;
  const thinTop = heavier(m, (k) => k.thin, 0.91, -0.10);
  const xU0 = x0 + wA * 0.04;
  const aOuter = oval(xU0, xMid + sd, -m.o, top, m.t);
  const aInner = oval(xU0 + sd * 0.92, xMid, -m.o + thinTop, top - thinTop, m.ti);
  const yTurn = m.xh * 0.50;
  const aArch: Stroke = {
    role: 'hook',
    ribs: [
      { l: S(xMid + sd * 0.14, yTurn, 90, m.ti), r: S(xMid + sd * 0.88, yTurn, 90, m.t), round: 0, joint: 'buried', meets: 0 },
      { l: S(aInner.cx, top - thinTop, 180, m.ti), r: S(aOuter.cx, top, 180, m.t) },
      bowlEnd(m, aInner, aOuter, { at: [-1, 1], side: sd * 0.90, innerLeft: true }),
    ],
  };

  const bw = heavier(m, (k) => k.bowl, 0.88, -0.10);
  const yTop = heavier(m, (k) => k.xh, 0.57, 0.005);
  const thinB = heavier(m, (k) => k.thin, 0.84, -0.14);
  const yMid = heavier(m, (k) => k.xh, 0.245, 0.005);
  const cxo = x0 + (xMid - x0) * 0.48;
  const cxi = x0 + bw + (xMid - x0 - bw) * 0.48;
  const aBelly = footed(
    m,
    {
      role: 'bowl',
      ribs: [
        { l: S(xMid + sd * 0.25, yTop - thinB, 176, 0.54), r: S(xMid + sd * 0.55, yTop, 176, 0.56), round: 0, joint: 'buried', meets: 0 },
        { l: S(x0 + bw, yMid + m.xh * 0.012, 270, 0.62, m.ti), r: S(x0, yMid, 270, 0.64, m.t) },
        { l: S(cxi, -m.o + thinB, 0, m.ti), r: S(cxo, -m.o, 0, m.t) },
      ],
    },
    xMid + sd * 0.5,
    heavier(m, (k) => k.xh, 0.2, -0.01),
    sd * 0.4,
    0,
  );

  return { strokes: [eBowl, eBar, aArch, aBelly], x1 };
}

/** `œ`: fused circular `o` + `e` with generous Bold width and thinned shared wall. */
function oe(m: Metrics, x0: number): Body {
  const wO = heavier(m, (k) => k.oBody, 0.93, 0.05);
  const wE = heavier(m, (k) => k.oBody, 0.91, 0.05);
  const sd = heavier(m, (k) => k.bowl, 0.92, -0.12);
  const th = heavier(m, (k) => k.thin, 0.92, -0.12);
  const xMid = x0 + wO - sd;
  const x1 = xMid + wE;

  const oBox: Box = { x0, x1: xMid + sd, y0: -m.o, y1: m.xh + m.o };
  const eBox: Box = { x0: xMid, x1, y0: -m.o, y1: m.xh + m.o };
  const eIn = inset(eBox, sd, th);
  const { outer, inner } = ovals(m, eBox, sd, th);
  const ring = loop(m, eBox, eIn).ribs;
  const yb = inX(m, 265, 270, 279);
  const barW = heavier(m, (k) => k.bar, 0.84, -0.16);
  const side = (y: number, line = false) => ({
    l: S(eIn.x1, y, 90, m.ti),
    r: S(eBox.x1, y, 90, m.t),
    ...(line ? { line: true, round: 0 } : {}),
  });

  return {
    strokes: [
      loop(m, oBox, inset(oBox, sd, th)),
      ends(
        {
          role: 'bowl',
          ribs: [
            side(yb - barW / 2, true),
            side(yb + barW / 2),
            ring[2],
            ring[3],
            ring[0],
            bowlEnd(m, inner, outer, { kind: 'e', at: [1, -1], side: sd, innerLeft: true }),
          ],
        },
        ['buried', 2],
      ),
      ends(bar(eBox.x0 + sd * 0.45, eBox.x1 - sd * 0.02, yb, barW, { left: 0, right: 0 }), ['buried', 1], ['buried', 1]),
    ],
    x1,
  };
}

/** `ø`: circular `o` crossed by a diagonal slash with level horizontal cuts flush at 0 and x-height. */
function oslash(m: Metrics, x0: number): Body {
  const ob = o(m, x0);
  const xBotL = x0 + bodyW(m, -12, -12, -20);
  const xBotR = x0 + bodyW(m, 55, 81, 104);
  const xTopL = x0 + bodyW(m, 388, 381, 421);
  const xTopR = x0 + bodyW(m, 456, 476, 547);
  const a = (Math.atan2(m.xh, xTopL - xBotL) * 180) / Math.PI;
  const slash: Stroke = {
    role: 'diagonal',
    ribs: [
      { l: S(xBotL, 0, a), r: S(xBotR, 0, a), line: true, joint: 'free', terminal: 'diagonal' },
      { l: S(xTopL, m.xh, a), r: S(xTopR, m.xh, a), joint: 'free', terminal: 'diagonal' },
    ],
  };
  return { strokes: [...ob.strokes, slash], x1: ob.x1 };
}

// Punctuation ——————————————————————————————————————————————————————————————

const notdef = (m: Metrics, x0: number): Body => {
  const w = 24 + m.stem * 0.40;
  const x1 = x0 + 0.56 * m.cap;
  return {
    strokes: [
      ends(stem(x0, 0, m.cap, w, { bottom: 0, top: 0 }), ['buried', 2], ['buried', 3]),
      ends(stem(x1 - w, 0, m.cap, w, { bottom: 0, top: 0 }), ['buried', 2], ['buried', 3]),
      ends(bar(x0, x1, w / 2, w, { left: 0, right: 0 }), ['buried', 0], ['buried', 1]),
      ends(bar(x0, x1, m.cap - w / 2, w, { left: 0, right: 0 }), ['buried', 0], ['buried', 1]),
    ],
    x1,
  };
};

function period(m: Metrics, x0: number): Body {
  return { strokes: [point(m, x0 + m.pointW / 2, 0)], x1: x0 + m.pointW };
}

/** Rectangular-headed comma (`adv = 266/292/332`). */
function comma(m: Metrics, x0: number, lift = 0, drop?: number): Body {
  const pw = m.pointW;
  const ph = byW(m, 137, 142, 196);
  const xBlockL = x0 + bodyW(m, 23, 22, 0);
  const xBlockR = xBlockL + pw;
  const tailDrop = drop ?? byW(m, 209, 214, 200);
  const yT = lift - tailDrop;
  const xTipL = x0 + bodyW(m, 0, 0, 11);
  const xTipR = xTipL + bodyW(m, 48, 74, 114);
  const xInStart = xBlockL + bodyW(m, 39, 54, 89);
  const tailStroke: Stroke = {
    role: 'tail',
    fair: false,
    ribs: [
      { l: S(xBlockR, lift + 12, 270, 0.56), r: S(xInStart, lift + 6, 270, 0.56), round: 0, joint: 'buried', meets: 0 },
      { l: S(xTipR, yT, 244, 0.56), r: S(xTipL, yT, 240, 0.56), joint: 'free', terminal: 'diagonal' },
    ],
  };
  return { strokes: [rectDot((xBlockL + xBlockR) / 2, lift, pw, ph), tailStroke], x1: xBlockR };
}

function colon(m: Metrics, x0: number): Body {
  const ph = byW(m, 137, 142, 196);
  const cx = x0 + m.pointW / 2;
  return { strokes: [rectDot(cx, 0, m.pointW, ph), rectDot(cx, byW(m, 341, 343, 319), m.pointW, ph)], x1: x0 + m.pointW };
}

function semicolon(m: Metrics, x0: number): Body {
  const cm = comma(m, x0);
  const ph = byW(m, 137, 142, 196);
  const cx = x0 + bodyW(m, 23, 22, 0) + m.pointW / 2;
  return { strokes: [...cm.strokes, rectDot(cx, byW(m, 341, 343, 319), m.pointW, ph)], x1: cm.x1 };
}

function hyphen(m: Metrics, x0: number): Body {
  const len = bodyW(m, 312, 328, 338);
  return { strokes: [bar(x0, x0 + len, byW(m, 284, 295, 301), m.punctBar)], x1: x0 + len };
}

function endash(m: Metrics, x0: number): Body {
  const len = bodyW(m, 516, 536, 560);
  return { strokes: [bar(x0, x0 + len, byW(m, 285, 295, 300), m.punctBar)], x1: x0 + len };
}

function emdash(m: Metrics, x0: number): Body {
  const len = bodyW(m, 812, 832, 873);
  return { strokes: [bar(x0, x0 + len, byW(m, 285, 295, 300), m.punctBar)], x1: x0 + len };
}

function periodcentered(m: Metrics, x0: number): Body {
  return { strokes: [point(m, x0 + m.pointW / 2, m.xh * 0.50 - m.pointH / 2)], x1: x0 + m.pointW };
}

function bullet(m: Metrics, x0: number): Body {
  const d = bodyW(m, 348, 388, 450);
  return { strokes: [circleDot(x0 + d / 2, byW(m, 321, 316, 316) - d / 2, d)], x1: x0 + d };
}

function ellipsis(m: Metrics, x0: number): Body {
  const pw = heavier(m, (k) => k.pointW, 0.94, -0.06);
  const ph = heavier(m, (k) => k.pointH, 0.96, -0.04);
  const step = pw + m.sb * 0.90 + 18 * m.heavy;
  return {
    strokes: [rectDot(x0 + pw / 2, 0, pw, ph), rectDot(x0 + step + pw / 2, 0, pw, ph), rectDot(x0 + 2 * step + pw / 2, 0, pw, ph)],
    x1: x0 + 2 * step + pw,
  };
}

const raised = (draw: (m: Metrics, x0: number) => Body, dy: (m: Metrics) => number) => (m: Metrics, x0: number): Body => {
  const b = draw(m, x0);
  return { strokes: shift({ strokes: b.strokes, advance: 0 }, 0, dy(m)).strokes, x1: b.x1 };
};

const dashCaseDy = (m: Metrics) => m.cap * 0.50 - byW(m, 285, 295, 300);
const midCaseDy = (m: Metrics) => m.cap * 0.50 - m.xh * 0.50;

const quoteTop = (m: Metrics) => m.asc;
const quoteBot = (m: Metrics) => byW(m, 419, 404, 369);
const quoteMid = (m: Metrics) => (quoteTop(m) + quoteBot(m)) / 2;

/**
 * Closing curly quote (`’`):
 * crisp top rectangular block (`79×122 / 116×130 / 181×178`) + grounded curving wedge tail
 * sweeping down-left to exact `yBot = 419/404/369`. Opening quotes (`‘ “`) rotate 180° about
 * `quoteMid`, giving bottom rectangular blocks with upward-right tails and 0.0u symmetry error.
 */
function quoteMark(m: Metrics, x0: number, meetsIdx = 0): Body {
  const pw = bodyW(m, 79, 116, 181);
  const ph = byW(m, 122, 130, 178);
  const yTop = quoteTop(m);
  const yBot = quoteBot(m);
  const yBlockBot = yTop - ph;
  const xBlockL = x0 + bodyW(m, 17, 6, 0);
  const xBlockR = xBlockL + pw;
  const xInStart = xBlockL + bodyW(m, 38, 55, 83);
  const xTipL = x0 + bodyW(m, 0, 0, 15);
  const xTipR = xTipL + bodyW(m, 48, 71, 111);
  const tailStroke: Stroke = {
    role: 'tail',
    fair: false,
    ribs: [
      { l: S(xBlockR, yBlockBot + 14, 270, 0.56), r: S(xInStart, yBlockBot + 6, 270, 0.56), round: 0, joint: 'buried', meets: meetsIdx },
      { l: S(xTipR, yBot, 244, 0.56), r: S(xTipL, yBot, 240, 0.56), joint: 'free', terminal: 'diagonal' },
    ],
  };
  return { strokes: [rectDot((xBlockL + xBlockR) / 2, yBlockBot, pw, ph), tailStroke], x1: xBlockR };
}

const quoteright = (m: Metrics, x0: number): Body => quoteMark(m, x0, 0);

function quotedblright(m: Metrics, x0: number): Body {
  const step = bodyW(m, 187, 203, 257);
  const first = quoteMark(m, x0, 0);
  const second = quoteMark(m, x0 + step, 2);
  return { strokes: [first.strokes[0], first.strokes[1], second.strokes[0], second.strokes[1]], x1: second.x1 };
}

/** Straight architectural prime tick (`quotesingle` / `quotedbl`): uniform plumb bar `y = [415/405/401 .. 710]`. */
export function tick(m: Metrics, x: number, w?: number): { stroke: Stroke; w: number; mid: number } {
  const wt = w ?? heavier(m, (k) => k.capStem, 0.855, -0.015);
  const yBot = byW(m, 415, 405, 401);
  return { stroke: stem(x, yBot, m.cap, wt), w: wt, mid: wt };
}

function quotesingle(m: Metrics, x0: number): Body {
  const tk = tick(m, x0);
  return { strokes: [tk.stroke], x1: x0 + tk.w };
}

function exclam(m: Metrics, x0: number): Body {
  const cx = x0 + m.pointW / 2;
  const wStem = heavier(m, (k) => k.capStem, 0.94, 0.0);
  const yBot = byW(m, 239, 232, 238);
  return {
    strokes: [
      stem(cx - wStem / 2, yBot, m.cap, wStem),
      rectDot(cx, 0, m.pointW, byW(m, 136, 142, 176)),
    ],
    x1: x0 + m.pointW,
  };
}

function exclamdown(m: Metrics, x0: number): Body {
  const ex = exclam(m, x0);
  const cx = (x0 + ex.x1) / 2;
  const turned = turn({ strokes: ex.strokes, advance: 0 }, cx, m.cap / 2);
  const lowered = shift(turned, 0, m.xh - m.cap);
  return { strokes: lowered.strokes, x1: ex.x1 };
}

function chevron(m: Metrics, x0: number, yCenter: number, idxOffset = 0): { strokes: Stroke[]; x1: number } {
  const w = bodyW(m, 187, 206, 253);
  const halfH = byW(m, 175.5, 178, 189.5);
  const armW = bodyW(m, 64, 92, 149);
  const xInner = x0 + bodyW(m, 64, 91, 146);
  const xEndL = x0 + w - armW;
  const xEndR = x0 + w;
  const aUp = (Math.atan2(halfH, xEndL - x0) * 180) / Math.PI;
  const aDn = -aUp;
  const topArm: Stroke = {
    role: 'diagonal',
    ribs: [
      { l: S(x0, yCenter, aUp), r: S(xInner, yCenter, aUp), line: true, round: 0, joint: 'mitre', meets: idxOffset + 1 },
      { l: S(xEndL, yCenter + halfH, aUp), r: S(xEndR, yCenter + halfH, aUp), joint: 'free', terminal: 'diagonal' },
    ],
  };
  const botArm: Stroke = {
    role: 'diagonal',
    ribs: [
      { l: S(xInner, yCenter, aDn), r: S(x0, yCenter, aDn), line: true, round: 0, joint: 'mitre', meets: idxOffset },
      { l: S(xEndR, yCenter - halfH, aDn), r: S(xEndL, yCenter - halfH, aDn), joint: 'free', terminal: 'diagonal' },
    ],
  };
  return { strokes: [topArm, botArm], x1: xEndR };
}

function guilsinglleft(m: Metrics, x0: number): Body {
  return chevron(m, x0, byW(m, 275.5, 275, 303), 0);
}

function guillemotleft(m: Metrics, x0: number): Body {
  const y = byW(m, 275.5, 275, 303);
  const c1 = chevron(m, x0, y, 0);
  const step = bodyW(m, 206, 216, 241);
  const c2 = chevron(m, x0 + step, y, 2);
  return { strokes: [...c1.strokes, ...c2.strokes], x1: c2.x1 };
}

// Glyph definitions ————————————————————————————————————————————————————————

const BODIES: Record<string, (m: Metrics, x0: number) => Body> = {
  a,
  c,
  d,
  e,
  f,
  g,
  h,
  i,
  j,
  k,
  l,
  m: mm,
  n,
  o,
  q,
  r,
  s: sLetter,
  t,
  u,
  v,
  w,
  x,
  y,
  z,
};

const DRAWN: Record<string, Glyph<Metrics>['draw']> = {
  ...BODIES,
  b: { from: 'd', move: 'flip' },
  p: { from: 'q', move: 'flip' },
};

export const LETTERS: Glyph<Metrics>[] = [
  { name: '.notdef', draw: notdef },
  { name: 'space', unicode: 0x0020, draw: (_m, x0) => ({ strokes: [], x1: x0 }) },
  { name: 'nbspace', unicode: 0x00a0, draw: (_m, x0) => ({ strokes: [], x1: x0 }) },
  ...[...'abcdefghijklmnopqrstuvwxyz'].map((ch) => ({ name: ch, unicode: ch.codePointAt(0), draw: DRAWN[ch] })),
  { name: 'dotlessi', unicode: 0x0131, draw: dotlessi },
  { name: 'germandbls', unicode: 0x00df, draw: germandbls },
  { name: 'ae', unicode: 0x00e6, draw: ae },
  { name: 'oe', unicode: 0x0153, draw: oe },
  { name: 'oslash', unicode: 0x00f8, draw: oslash },
  { name: 'a.ss02', draw: aDouble },
  { name: 'g.ss01', draw: gDouble },
  { name: 'f_f', draw: ffLig },
  { name: 'f_i', draw: fiLig },
  { name: 'f_l', draw: flLig },
  { name: 'f_f_i', draw: ffiLig },
  { name: 'f_f_l', draw: fflLig },
];

export const PUNCTUATION: Glyph<Metrics>[] = [
  { name: 'exclam', unicode: 0x0021, draw: exclam },
  { name: 'exclamdown', unicode: 0x00a1, draw: exclamdown },
  { name: 'quotesingle', unicode: 0x0027, draw: quotesingle },
  { name: 'comma', unicode: 0x002c, draw: comma },
  { name: 'hyphen', unicode: 0x002d, draw: hyphen },
  { name: 'period', unicode: 0x002e, draw: period },
  { name: 'colon', unicode: 0x003a, draw: colon },
  { name: 'semicolon', unicode: 0x003b, draw: semicolon },
  { name: 'periodcentered', unicode: 0x00b7, draw: periodcentered },
  { name: 'bullet', unicode: 0x2022, draw: bullet },
  { name: 'endash', unicode: 0x2013, draw: endash },
  { name: 'emdash', unicode: 0x2014, draw: emdash },
  { name: 'quoteright', unicode: 0x2019, draw: quoteright },
  { name: 'quoteleft', unicode: 0x2018, draw: { from: 'quoteright', move: 'turn', cy: quoteMid } },
  { name: 'quotedblright', unicode: 0x201d, draw: quotedblright },
  { name: 'quotedblleft', unicode: 0x201c, draw: { from: 'quotedblright', move: 'turn', cy: quoteMid } },
  { name: 'ellipsis', unicode: 0x2026, draw: ellipsis },
  { name: 'guilsinglleft', unicode: 0x2039, draw: guilsinglleft },
  { name: 'guilsinglright', unicode: 0x203a, draw: { from: 'guilsinglleft', move: 'flip' } },
  { name: 'guillemotleft', unicode: 0x00ab, draw: guillemotleft },
  { name: 'guillemotright', unicode: 0x00bb, draw: { from: 'guillemotleft', move: 'flip' } },
  { name: 'hyphen.case', draw: raised(hyphen, dashCaseDy) },
  { name: 'endash.case', draw: raised(endash, dashCaseDy) },
  { name: 'emdash.case', draw: raised(emdash, dashCaseDy) },
  { name: 'periodcentered.case', draw: raised(periodcentered, midCaseDy) },
  { name: 'guilsinglleft.case', draw: raised(guilsinglleft, midCaseDy) },
  { name: 'guilsinglright.case', draw: { from: 'guilsinglleft.case', move: 'flip' } },
  { name: 'guillemotleft.case', draw: raised(guillemotleft, midCaseDy) },
  { name: 'guillemotright.case', draw: { from: 'guillemotleft.case', move: 'flip' } },
];
