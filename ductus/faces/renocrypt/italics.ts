/**
 * The letters Renocrypt's italic writes in its own way. What makes it an italic is the writing, not the slant: one-storey a
 * and g, arches that leave the stem low (`crotch` in space.ts), an f that hangs below the line, and stems that run on toward
 * the next letter with a small stroke out. They are drawn upright here, as the rest are, and leant over once spaced (index.ts).
 */

import type { Rib, Stroke } from '../../src/glyph/stroke.ts';
import type { Draw } from '../../src/kit/spacing.ts';
import { S, bar, cut, ends, flop, rib, stem, turn } from '../../src/kit/shapes.ts';
import { across, diagonal } from '../../src/kit/anatomy.ts';
import { barLeft, barRight, dotOver, h, mm, n, roundW, z as zUpright } from './letters.ts';
import { arch, bowlRight, crossing, curl, diagBody, diagW, fair, nWidth, pipe, pointThin, settled, toPoint } from './parts.ts';
import { aeWritten, beforeHung, sharpSWritten } from './joined.ts';
import { ampersandEt } from './signs.ts';
import { heavier, type Metrics } from './space.ts';

/** How far the stroke out reaches past its stem. */
const out = (m: Metrics) => 34 + 0.2 * m.stem;
/** What of it counts as the letter's own width. */
const outReach = (m: Metrics) => out(m) * 0.75;

/** A stem from `top` that runs out to the right on the line, as a pen leaves a letter; or the end of a stroke that comes to it by `head`. */
function outStem(m: Metrics, xs: number, top: number, head?: Rib): Stroke {
  const s = m.stem;
  const w = m.thin * (0.84 - 0.12 * m.heavy);
  return {
    role: 'hook',
    ribs: [
      head ?? rib(xs + s / 2, top, 270, s, { joint: 'free', terminal: 'stem', line: true }),
      { l: S(xs + s, w + out(m) * 0.62, 270, 0.6), r: S(xs, w + out(m) * 1.35, 270, 0.6) },
      { l: S(xs + s + out(m) * 0.8, w, 0, 0.6), r: S(xs + s + out(m), -m.o * 0.4, 0, 0.6), joint: 'free', terminal: 'curve' },
    ],
  };
}

/** An arched letter whose last leg runs out on the line. */
const outLast = (draw: Draw<Metrics>): Draw<Metrics> => (m, x0) => {
  const { strokes, x1 } = draw(m, x0);
  const last = strokes[strokes.length - 1];
  const leg = last.ribs[last.ribs.length - 2];
  const run = outStem(m, Math.min(leg.l.x, leg.r.x), 0, { ...leg, line: true });
  return { strokes: [...strokes.slice(0, -1), { ...last, ribs: [...last.ribs.slice(0, -2), ...run.ribs] }], x1: x1 + outReach(m) };
};

/** a and d: a bowl on a stem that runs out. */
const bowled = (top: (m: Metrics) => number): Draw<Metrics> => (m, x0) => {
  const xs = x0 + roundW(m, 1.05) - m.stem;
  return { strokes: [outStem(m, xs, top(m)), bowlRight(m, x0, xs)], x1: xs + m.stem + outReach(m) };
};
const a = bowled((m) => m.xh);

const i: Draw<Metrics> = (m, x0) => ({ strokes: [outStem(m, x0, m.xh), dotOver(m, x0 + m.stem / 2)], x1: x0 + m.stem + outReach(m) });
const dotlessi: Draw<Metrics> = (m, x0) => ({ strokes: [outStem(m, x0, m.xh)], x1: x0 + m.stem + outReach(m) });
const l: Draw<Metrics> = (m, x0) => ({ strokes: [outStem(m, x0, m.asc)], x1: x0 + m.stem + outReach(m) });

/** The n's bowl turned over, on a stem of its own that runs out. */
const u: Draw<Metrics> = (m, x0) => {
  const xr = x0 + m.stem + m.counter;
  const bowl = turn({ strokes: [ends(arch(m, x0, xr), ['spring', 1])], advance: 0 }, (x0 + xr + m.stem) / 2, m.xh / 2).strokes[0];
  return { strokes: [bowl, outStem(m, xr, m.xh)], x1: xr + m.stem + outReach(m) };
};

/** The f's stem from below the line, over into a hook that reaches `reach` past it, its top `over` past the ascender. */
const hung = (m: Metrics, xs: number, reach: number, over = m.o, thin = m.thin): Stroke =>
  flop({ strokes: [pipe(m, { xs, base: -over, top: m.asc - m.desc * 0.98, reach, thin })], advance: 0 }, m.asc / 2).strokes[0];

const f: Draw<Metrics> = (m, xBar) => {
  const xs = xBar + barLeft(m) + 12;
  const barEnd = xs + m.stem + barRight - 12;
  return { strokes: [hung(m, xs, barRight + 6), bar(xBar + 12, barEnd, m.xh - m.bar / 2, m.bar)], x1: barEnd + 5 };
};

/** f and a letter its hook runs into: i, whose dot the hook's end is, or l, whose top it joins. */
const joined = (second: Draw<Metrics>, tall: boolean): Draw<Metrics> => (m, xBar) => {
  const xs = xBar + barLeft(m) + 12;
  const gap = m.counter * 0.56 + m.stem * 0.34;
  const next = second(m, xs + m.stem + gap);
  const hook = hung(m, xs, gap + m.stem * (tall ? 0.5 : 1), tall ? 0 : m.o, heavier(m, (k) => k.thin, 0.94, -0.14));
  return {
    strokes: [
      tall ? ends(hook, undefined, ['buried', 1]) : hook,
      next.strokes[0],
      ends(bar(xBar + 12, xs + m.stem * 1.5 + gap, m.xh - m.bar / 2, m.bar, { left: [m.round, m.round], right: 0 }), 'free', ['buried', 1]),
    ],
    x1: next.x1,
  };
};

const g: Draw<Metrics> = (m, x0) => {
  const w = roundW(m, 1.05);
  const xs = x0 + w - m.stem;
  const tail = curl(m, { x0: x0 + w * 0.02, xs, top: m.xh, cy: m.desc * 0.02, bot: m.desc - m.o, thin: heavier(m, (k) => k.thin, 0.93, -0.14) });
  return { strokes: [tail, bowlRight(m, x0, xs, { y0: 6 + 14 * m.heavy })], x1: xs + m.stem };
};

/** A diagonal from its level head that runs out on the line as the stems do: straight to its last turn, then level. `at` is where it would have stood. */
function runOut(m: Metrics, head: { x: number; y: number }, at: number, w: number, start: Partial<Rib> = { joint: 'free', terminal: 'diagonal' }, turning = w): { stroke: Stroke; x1: number } {
  const a = Math.atan2(-head.y, at - head.x);
  const thin = m.thin * (0.84 - 0.12 * m.heavy);
  const turnAt = thin * 0.5 + w * 0.34 + 40;
  const p = { x: head.x + (head.y - turnAt) / Math.tan(-a), y: turnAt };
  const end = at + w * 0.36 + out(m) * 0.92;
  const deg = (a * 180) / Math.PI;
  return {
    stroke: {
      role: 'diagonal',
      ribs: [
        { ...cut(head.x, head.y, deg, w, 0), ...start, line: true },
        rib(p.x, p.y, deg, turning, { tl: 0.6, tr: 0.62 }),
        { l: S(end - out(m) * 0.2, thin, 0, 0.6), r: S(end, -m.o * 0.4, 0, 0.62), joint: 'free', terminal: 'curve' },
      ],
    },
    x1: end - out(m) * 0.25,
  };
}

/**
 * The right arm of a v: one curve from the point to the top, bending evenly all the way, until it stands beside the stems. It
 * leaves the point as flat as an even bend asks, for a curve turns as much on one side of its chord as on the other.
 */
function swell(m: Metrics, xPoint: number, x1: number, w: number, thin: number): Stroke {
  const stands = 95;
  const xTop = x1 - w * 0.5;
  const leaves = (2 * Math.atan2(m.xh, xTop - xPoint) * 180) / Math.PI - stands;
  const arm: Stroke = {
    role: 'curve',
    ribs: [
      cut(xPoint, 0, leaves, w * 0.9, 0, { t: 0.62, round: 0, joint: 'mitre' }),
      cut(xTop, m.xh + m.o * 0.3, stands, w * 0.97, 11, { t: 0.62, joint: 'free', terminal: 'curve' }),
    ],
  };
  return toPoint(arm, 0, thin);
}

/** v: down straight, and up in a curve that closes over it. */
const v: Draw<Metrics> = (m, x0) => {
  const w = diagW(m, 0.93);
  const wide = diagBody(m, 1.0);
  const hw = across(w, wide * 0.45, m.xh);
  const ax = x0 + wide * 0.47;
  const left = toPoint(ends(diagonal(x0 + hw / 2, m.xh, ax - hw * 0.04, 0, w, { end: 0 }), 'free', ['mitre', 1]), 1, pointThin(m, 0.93));
  return { strokes: [left, ends(swell(m, ax + hw * 0.1, x0 + wide, w, pointThin(m, 0.93)), ['mitre', 0])], x1: x0 + wide };
};

/** w: a v before a v, the last arm the v's. */
const w: Draw<Metrics> = (m, x0) => {
  const wd = diagW(m, 0.86);
  const pt = pointThin(m, 0.86);
  const wide = nWidth(m) * 1.5 - 40 * m.heavy + 110 - m.stem * 0.5;
  const [p1, mid, p2] = [0.25, 0.49, 0.735].map((k) => x0 + wide * k);
  const hw = across(wd, wide * 0.245, m.xh);
  const ins = -hw * 0.04;
  const both = (s: Stroke) => toPoint(toPoint(s, 0, pt), 1, pt);
  return {
    strokes: [
      toPoint(ends(diagonal(x0 + hw / 2, m.xh, p1 + ins, 0, wd, { end: 0 }), 'free', ['mitre', 1]), 1, pt),
      both(ends(diagonal(p1 - ins, 0, mid + ins * 0.5, m.xh, wd, { start: 0, end: [m.round, 0] }), ['mitre', 0], ['mitre', 2])),
      both(ends(diagonal(mid - ins * 0.5, m.xh, p2 + ins, 0, wd, { start: [0, m.round], end: 0 }), ['mitre', 1], ['mitre', 3])),
      ends(swell(m, p2 - ins * 2.5, x0 + wide, wd, pt), ['mitre', 2]),
    ],
    x1: x0 + wide,
  };
};

/** x: a stroke that runs out on the line, and one across it. */
const x: Draw<Metrics> = (m, x0) => {
  const wd = diagW(m, 0.92);
  const wide = nWidth(m) * 1.08;
  const hw = across(wd, wide * 0.8, m.xh);
  const share = pointThin(m, 0.92);
  const down = runOut(m, { x: x0 + hw / 2 + wide * 0.02, y: m.xh }, x0 + wide - hw * 0.5, wd, undefined, wd * (1 - share));
  const up = diagonal(x0 + wide - hw / 2, m.xh, x0 + hw / 2, 0, wd * 0.97);
  // Where the two cross, each thins, so no blot gathers.
  const [head, turning, end] = down.stroke.ribs;
  const crossed = crossing({ ...down.stroke, ribs: [head, turning] }, m.xh * 0.5, wd, share);
  return { strokes: [{ ...down.stroke, ribs: [...crossed.ribs, end] }, crossing(up, m.xh * 0.5, wd * 0.97, share)], x1: down.x1 };
};

/** y: the u's bowl on a stem that curls as the g's does. */
const y: Draw<Metrics> = (m, x0) => {
  const xr = x0 + m.stem + m.counter;
  const bowl = turn({ strokes: [ends(arch(m, x0, xr), ['spring', 1])], advance: 0 }, (x0 + xr + m.stem) / 2, m.xh / 2).strokes[0];
  const tail = curl(m, { x0: x0 - m.stem * 0.14 - 6, xs: xr, top: m.xh, cy: m.desc * 0.02, bot: m.desc - m.o, thin: heavier(m, (k) => k.thin, 0.93, -0.14) });
  return { strokes: [bowl, tail], x1: xr + m.stem };
};

/** z: the roman's, its foot run out. */
const z: Draw<Metrics> = (m, x0) => {
  const { strokes, x1 } = zUpright(m, x0);
  const [diag, top, foot] = strokes;
  const far = x1 + out(m) * 0.75;
  const t = m.thin;
  return { strokes: [diag, top, { ...foot, ribs: [foot.ribs[0], { l: S(far - t * 0.24, t, 0), r: S(far, 0, 0), joint: 'free', terminal: 'curve' }] }], x1: far - out(m) * 0.25 };
};

/** k: a stem, a small bowl closed against it, and a leg that leaves the bowl and runs out. */
const k: Draw<Metrics> = (m, x0) => {
  const s = m.stem;
  const xe = x0 + s;
  const wide = roundW(m, 0.96);
  const th = heavier(m, (q) => q.thin, 0.94, -0.18);
  const side = heavier(m, (q) => q.bowl, 0.92, -0.16);
  const xb = x0 + wide * (0.93 + 0.01 * m.heavy);
  const waist = m.xh * (0.43 - 0.015 * m.heavy);
  const top = m.xh + m.o;
  const [from] = arch(m, x0, xb - s).ribs;
  const inner = (xe + xb - side) / 2;
  const bowl = fair(
    m,
    {
      role: 'bowl',
      ribs: [
        { ...from, joint: 'spring', meets: 0 },
        { l: S(inner + s * 0.24, top, 0, 0.62), r: S(inner + (xb - side - xe) * 0.06, top - th, 0, 0.62) },
        { l: S(xb, (waist + top) / 2 + m.xh * 0.01, 270, 0.6), r: S(xb - side, (waist + top) / 2 + th * 0.02, 270, 0.6) },
        { l: S(xe + (xb - xe) * 0.46, waist - th / 2, 180, 0.6), r: S(xe + (xb - side - xe) * 0.46, waist + th / 2, 180, 0.6), line: true },
        rib(xe + (xb - side - xe) * 0.3, waist, 180, th, { joint: 'buried', meets: 2, round: 0 }),
      ],
    },
    { free: { 1: [wide * 0.03, 0], 2: [m.xh * 0.03, 0] } },
  );
  // The waist goes home into the stem as a bar: the bowl left it there, and would cross itself.
  const home = ends(bar(x0 + s * 0.5, xe + (xb - side - xe) * 0.4, waist, th), ['buried', 0], ['buried', 1]);
  const wl = diagW(m, 0.92) * 0.98;
  const leg = runOut(m, { x: xe + (xb - xe) * (0.3 + 0.02 * m.heavy), y: waist }, x0 + wide - wl * 0.42, wl, { joint: 'buried', meets: 1, round: 0 });
  return { strokes: [stem(x0, 0, m.asc, s), bowl, home, leg.stroke], x1: leg.x1 };
};

/** What the italic draws in place of the roman's letter, by glyph name; every other glyph is the roman's. Its & is the written one. */
export const ITALICS: Record<string, Draw<Metrics>> = {
  a, 'a.ss02': a, ae: aeWritten, ampersand: ampersandEt, d: bowled((m) => m.asc), dotlessi, f, f_f: beforeHung(f), f_f_i: beforeHung(joined(i, false)), f_f_l: beforeHung(joined(l, true)), f_i: joined(i, false), f_l: joined(l, true), g,
  germandbls: sharpSWritten, h: outLast(h), i, k: settled(k), l, m: outLast(mm), n: outLast(n), u, v, w, x: settled(x), y: settled(y), z,
};
