/**
 * The letters Renocrypt's italic writes in its own way. What makes it an italic is the writing, not the slant: one-storey a
 * and g, arches that leave the stem low (`crotch` in space.ts), an f that hangs below the line, and stems that run on toward
 * the next letter with a small stroke out. They are drawn upright here, as the rest are, and leant over once spaced (index.ts).
 */

import type { Rib, Stroke } from '../../src/glyph/stroke.ts';
import type { Draw } from '../../src/kit/spacing.ts';
import { S, bar, ends, flop, rib, turn } from '../../src/kit/shapes.ts';
import { barLeft, barRight, dotOver, h, mm, n, roundW } from './letters.ts';
import { arch, bowlRight, curl, pipe } from './parts.ts';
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

/** What the italic draws in place of the roman's letter, by glyph name; every other glyph is the roman's. Its & is the written one. */
export const ITALICS: Record<string, Draw<Metrics>> = {
  a, 'a.ss02': a, ampersand: ampersandEt, d: bowled((m) => m.asc), f, f_i: joined(i, false), f_l: joined(l, true), g, h: outLast(h), i, l, m: outLast(mm), n: outLast(n), u,
};
