/**
 * The letters Renocrypt's italic writes in its own way. It is the roman leant and drawn in a little, on the roman's own strokes; what a pen
 * makes otherwise is here: a one-storey a, v w and y that turn round at the foot, a z whose foot curls up, a k whose arm bends, and an i
 * without a flag. As the serif it is a written hand: a stem is entered by a hook from the left (`entry`) and left by one to the right
 * (`outlet`), an f hangs below the line, and curves end in balls. They are drawn upright here, as the rest are, and leant over once
 * spaced (index.ts).
 */

import { through, type Rib, type Side, type Stroke } from '../../src/glyph/stroke.ts';
import type { Draw } from '../../src/kit/spacing.ts';
import { S, bar, ends, rib, stem, turn } from '../../src/kit/shapes.ts';
import { aeWritten } from './joined.ts';
import { barLeft, barRight, dotOver, k as kUpright, roundW } from './letters.ts';
import { arm as rArm, ballR, belled, bulb, fair, hairW, hookLeft, hookOver, limb, parted, parting, planted, runOff, turning } from './parts.ts';
import { heavier, type Metrics } from './space.ts';

/** Where a hook that enters a stem has become the stem. */
const meets = (m: Metrics) => m.xh * 0.77;
/** Where a stem that is entered so begins: at the x-height, or inside its hook. */
const headAt = (m: Metrics) => (m.flare ? meets(m) + 8 : m.xh);

/**
 * The hook a pen comes in by: up from the left, over, and down into a stem that is `xl` to `xr` where they meet, running `way`. Only the
 * serif has it; in the sans and the slab it lies inside the stem. Its tip hangs `low` lower where a letter wants it. It keeps its reach
 * however wide the letter is set.
 */
function entry(m: Metrics, xl: number, xr: number, way = 270, low = 0): Stroke {
  const stands = (xl + xr) / 2;
  const y = meets(m);
  const tag = { joint: 'free', terminal: 'curve', round: 0 } as const;
  const home = { joint: 'buried', meets: 0, round: 0 } as const;
  if (!m.flare) {
    const w = xr - xl;
    return {
      role: 'curve', fair: false, ungraded: true,
      ribs: [
        { l: S(xl + w * 0.36, y + 58, 0), r: S(xl + w * 0.36, y + 48, 0), ...tag },
        { l: S(xl + w * 0.62, y + 50, 320), r: S(xl + w * 0.5, y + 38, 320) },
        { l: S(xl + w * 0.86, y, way), r: S(xl + w * 0.14, y + 12, way), ...home },
      ],
    };
  }
  const [top, hair, tip] = [m.xh + m.o, m.thin * 0.94, hairW(m)];
  const lean = Math.tan(((way - 270) * Math.PI) / 180); // how far it moves right for each unit it falls
  return {
    role: 'curve', fair: false,
    ribs: [
      { l: S(xl - 119, y - 6 - low, 80, 0.55), r: S(xl - 119 + tip, y - 18 - low, 75, 0.55), stands, ...tag },
      { l: S(xl - 18 - lean * 60, top, 0, 0.58), r: S(xl - 22 - lean * 40, top - hair, 0, 0.58), stands },
      { l: S(xr + lean * 30, y - 30, way, 0.6), r: S(xl + lean * 30, y - 30, way, 0.6), stands, ...home },
    ],
  };
}

/** How a stem between xs and xe comes to the line: flat, or in the serif round and up to the right, as a pen goes on to the next letter. */
function outlet(m: Metrics, xs: number, xe: number): [Rib, Rib, Rib] {
  if (!m.flare) return planted(xs, xe, m.xh * 0.2);
  const [tip, stands] = [hairW(m), (xs + xe) / 2];
  return [
    { l: S(xe - 1, m.xh * 0.22, 270, 0.6), r: S(xs, m.xh * 0.2, 270, 0.6) },
    { l: S(xe + 30, m.thin * 1.12 - m.o, 0, 0.56), r: S(xe + 14, -m.o, 0, 0.58), stands },
    { l: S(xe + 114 - tip, 136, 77, 0.55), r: S(xe + 116, 123, 80, 0.55), stands, joint: 'free', terminal: 'curve', round: 0 },
  ];
}
/** An arch whose leg goes on into `outlet`. */
const leaving = (m: Metrics, arch: Stroke): Stroke => {
  const leg = arch.ribs.at(-1)!;
  return { ...arch, ribs: [...arch.ribs.slice(0, -1), ...outlet(m, leg.r.x, leg.l.x)] };
};
/** A stem an arch leaves on its right. */
const headed = (m: Metrics, x: number, y0 = 0, top = headAt(m)): Stroke => parted(m, x, y0, top, 'head', 'r', parting(m).y + parting(m).gap - 12 * m.flare, 1 - m.flare);

const n: Draw<Metrics> = (m, x0) => {
  const xr = x0 + m.stem + m.counter;
  return { strokes: [headed(m, x0), ends(leaving(m, limb(m, x0, xr)), ['spring', 0]), entry(m, x0, x0 + m.stem)], x1: xr + m.stem };
};
const h: Draw<Metrics> = (m, x0) => {
  const xr = x0 + m.stem + m.counter;
  return { strokes: [stem(x0, 0, m.asc, m.stem), ends(leaving(m, limb(m, x0, xr)), ['spring', 0])], x1: xr + m.stem };
};
const mm: Draw<Metrics> = (m, x0) => {
  const c = m.counter * 0.92;
  const mid = m.stem - 19 * m.heavy;
  const x1 = x0 + m.stem + c;
  const x2 = x1 + mid + c;
  return { strokes: [headed(m, x0), ends(limb(m, x0, x1, mid), ['spring', 0]), ends(leaving(m, limb(m, x1 + mid - m.stem, x2)), ['spring', 1]), entry(m, x0, x0 + m.stem)], x1: x2 + m.stem };
};
const r: Draw<Metrics> = (m, x0) => {
  const shoulder = ends(rArm(m, x0), ['spring', 0]);
  return { strokes: [headed(m, x0), shoulder, entry(m, x0, x0 + m.stem)], x1: shoulder.ribs[2].l.x };
};
/** p: in the serif its stem goes on up past the hook. */
const p: Draw<Metrics> = (m, x0) => {
  const x1 = x0 + roundW(m, 1.035);
  return { strokes: [headed(m, x0, m.desc, m.xh + 133 * m.flare), belled(m, x0, x1), entry(m, x0, x0 + m.stem, 270, 40)], x1 };
};

/** A bowl that comes to a stem on its right: the b's turned half round. */
const bowl = (m: Metrics, x0: number, x1: number): Stroke => turn({ strokes: [belled(m.flare ? { ...m, bowl: m.bowl * 0.86 } : m, x0, x1)], advance: 0 }, (x0 + x1) / 2, m.xh / 2).strokes[0];

/** a: one storey, on a stem that runs off along the line. */
const a: Draw<Metrics> = (m, x0) => {
  const x1 = x0 + roundW(m, 1.035);
  const xs = x1 - m.stem;
  const [under, off] = runOff(m, x1, 78);
  const in_ = m.stem * (0.22 - 0.06 * m.heavy);
  const foot = m.slab || m.flare ? outlet(m, xs, x1) : [turning(m, xs, m.stem), under, off];
  const from = m.xh * 0.915;
  return {
    strokes: [
      { role: 'hook', fair: false, ribs: [{ l: S(x1, m.xh, 270), r: S(xs + in_, m.xh, 270), line: true, joint: 'free', terminal: 'stem' }, rib((xs + x1) / 2, from, 270, m.stem, { line: true }), ...foot] },
      bowl(m, x0, x1),
    ],
    x1,
  };
};
/** A stem that a bowl or an arch comes to on its left near the foot: narrower below, so that a notch parts the two. */
const footed = (m: Metrics, xs: number, top: number): Stroke => {
  const at = m.xh - parting(m).y - parting(m).gap;
  return { role: 'hook', fair: false, ribs: [rib(xs + m.stem / 2, top, 270, m.stem, { line: true, joint: 'free', terminal: 'stem' }), rib(xs + m.stem / 2, at, 270, m.stem, { line: true }), ...outlet(m, xs + m.stem * 0.26 * (1 - m.flare), xs + m.stem)] };
};
const d: Draw<Metrics> = (m, x0) => {
  const x1 = x0 + roundW(m, 1.035);
  return { strokes: [footed(m, x1 - m.stem, m.asc), bowl(m, x0, x1)], x1 };
};

/** u: the n turned half round, its left side entered and its right left as the others are. */
const u: Draw<Metrics> = (m, x0) => {
  const xr = x0 + m.stem + m.counter;
  const x1 = xr + m.stem;
  const [cup] = turn({ strokes: [limb(m, x0, xr)], advance: 0 }, (x0 + x1) / 2, m.xh / 2).strokes;
  const last = cup.ribs.length - 1;
  const top = headAt(m);
  const ribs = cup.ribs.map((q, i) => (i === last ? { ...q, l: { ...q.l, y: top }, r: { ...q.r, y: top } } : q));
  return {
    strokes: [ends({ ...cup, ribs }, ['spring', 1]), footed(m, xr, m.xh), entry(m, x0, x0 + m.stem)],
    x1,
  };
};

const upright = (m: Metrics, x0: number, top: number): Stroke => ({ role: 'hook', fair: false, ribs: [rib(x0 + m.stem / 2, top, 270, m.stem, { line: true, joint: 'free', terminal: 'stem' }), ...outlet(m, x0, x0 + m.stem)] });
const dotlessi: Draw<Metrics> = (m, x0) => ({ strokes: [upright(m, x0, headAt(m)), entry(m, x0, x0 + m.stem)], x1: x0 + m.stem });
const i: Draw<Metrics> = (m, x0) => ({ strokes: [upright(m, x0, headAt(m)), entry(m, x0, x0 + m.stem), dotOver(m, x0 + m.stem / 2 - 24 * m.flare)], x1: x0 + m.stem });
/** l: it runs off along the line in the sans and the slab. */
const l: Draw<Metrics> = (m, x0) => {
  const s = m.stem;
  const [under, off] = runOff(m, x0 + s, 78);
  const x1 = x0 + s + 48;
  if (m.flare) return { strokes: [upright(m, x0, m.asc)], x1 };
  return { strokes: [fair(m, { role: 'hook', ribs: [rib(x0 + s / 2, m.asc, 270, s, { line: true, joint: 'free', terminal: 'stem' }), turning(m, x0, s), under, off] })], x1 };
};
const j: Draw<Metrics> = (m, x0) => ({
  strokes: [hookLeft(m, { xs: x0, s: m.stem, top: headAt(m), bot: m.desc - 2, reach: 176, th: heavier(m, (q) => q.thin, 0.94, -0.06) }), entry(m, x0, x0 + m.stem), dotOver(m, x0 + m.stem / 2 - 24 * m.flare)],
  x1: x0 + m.stem,
});

/** A stroke's ribs the other way about. */
const back = (ribs: Rib[]): Rib[] => {
  const no = (v: { x: number; y: number }) => ({ x: -v.x, y: -v.y });
  const go = (q: Side): Side => ({ x: q.x, y: q.y, a: q.a - 180, tin: q.tout, tout: q.tin, ...(q.onto ? { into: no(q.onto) } : {}), ...(q.into ? { onto: no(q.into) } : {}) });
  return [...ribs].reverse().map((q) => ({ ...q, l: go(q.r), r: go(q.l) }));
};
/** f: the roman's; the serif's goes on below the line and comes round to a ball there too. */
const f: Draw<Metrics> = (m, xBar) => {
  const s = m.stem;
  const xs = xBar + barLeft(m);
  const barEnd = xs + s + barRight;
  const th = heavier(m, (q) => q.thin, 0.94, -0.06);
  const over = hookOver(m, { xs, foot: rib(xs + s / 2, m.xh * 0.4, 90, s, { line: true }), top: m.asc, reach: 210 + 4 * m.flare, th });
  const low = m.flare ? hookLeft(m, { xs, s, top: m.xh * 0.4, bot: m.desc - 2, reach: 183, th }).ribs.slice(1) : planted(xs, xs + s, m.xh * 0.2);
  const foot = back(low);
  foot[2] = { ...foot[2], line: true };
  return { strokes: [{ ...over, ribs: [...foot, ...over.ribs.slice(1)] }, bar(xBar, barEnd, m.xh - m.bar / 2 - 14, m.bar)], x1: barEnd + 5 };
};

/** How wide the pen is as it falls to the right, as it rises, and where it turns at the foot. */
const pen = (m: Metrics) => ({ down: m.stem * ((m.flare ? 1.02 : 0.96) - 0.12 * m.heavy), up: m.stem * ((m.flare ? 0.76 : 0.96) - 0.12 * m.heavy), hair: m.thin * (m.flare ? 1.1 : 0.9) });
const FALL = -83;
/** A slant from a level head at x (its left corner) down to where it begins to turn, both sides of it alike. */
const falling = (m: Metrics, x: number, w: number, top = m.xh, foot = m.xh * (0.36 + 0.1 * m.heavy)): [Rib, Rib] => {
  const run = (y: number) => (m.xh - y) * 0.123;
  return [
    { l: S(x + w + run(top), top, FALL), r: S(x + run(top), top, FALL), line: true, joint: 'free', terminal: 'diagonal' },
    { l: S(x + w + run(foot), foot, FALL, 0.6), r: S(x + run(foot), foot, FALL, 0.6) },
  ];
};
/** What a v w and y come up in on the right: a side that leans out and in again, to a level head; the serif's swells there, and is round. */
const rising = (m: Metrics, x1: number, w: number): [Rib, Rib] => m.flare ? [
  { l: S(x1 - m.stem * (0.62 - 0.17 * m.heavy), m.xh * 0.48, 90), r: S(x1, m.xh * 0.58, 90) },
  { l: S(x1 - m.stem * (1.5 - 0.66 * m.heavy), m.xh + 10, 118 - 6 * m.heavy), r: S(x1 - m.stem * 0.5, m.xh + 10, 113), joint: 'free', terminal: 'diagonal', round: [0.6, 0.95] },
] : [
  { l: S(x1 - w, m.xh * 0.8, 90, 0.6), r: S(x1, m.xh * 0.82, 90, 0.6) },
  { l: S(x1 - w - 17, m.xh, 101, 0.5), r: S(x1 - 18, m.xh, 101, 0.5), joint: 'free', terminal: 'diagonal', round: [m.round, m.round] },
];
const v: Draw<Metrics> = (m, x0) => {
  const { down, up, hair } = pen(m);
  const x1 = x0 + 202 + down + up;
  const top = headAt(m);
  const at = x0 + (x1 - x0) * 0.497;
  const [from, bend] = falling(m, x0, down, top);
  const run = (m.xh - meets(m)) * 0.123;
  return {
    strokes: [fair(m, { role: 'curve', ribs: [from, bend, { l: S(at + (down - up) / 2, hair - m.o, 0), r: S(at, -m.o, 0) }, ...rising(m, x1, up)] }), entry(m, x0 + run, x0 + run + down, 277)],
    x1,
  };
};
const w: Draw<Metrics> = (m, x0) => {
  const { down, up, hair } = pen(m);
  const wide = 356 + 2 * down + up;
  const [x1, xm] = [x0 + wide, x0 + wide * 0.402];
  const [from, bend] = falling(m, x0, down, headAt(m));
  const [head, second] = falling(m, xm, down);
  const [at, on] = [x0 + wide * 0.292, x0 + wide * 0.707];
  const run = (m.xh - meets(m)) * 0.123;
  return {
    strokes: [
      fair(m, { role: 'curve', ribs: [from, bend, { l: S(at + (down - up) * 0.4, hair - m.o, 0), r: S(at, -m.o, 0) }, { l: S(xm + 34 + down * 0.21, m.xh * 0.44 + up * 0.78, 66), r: S(xm + 34 + down * 0.5, m.xh * 0.44 - up * 0.78, 66), joint: 'buried', meets: 1, round: 0 }] }),
      fair(m, { role: 'curve', ribs: [head, second, { l: S(on + (down - up) / 2, hair - m.o, 0), r: S(on, -m.o, 0) }, ...rising(m, x1, up)] }),
      entry(m, x0 + run, x0 + run + down, 277),
    ],
    x1,
  };
};
/** y: a straight that falls onto a curve, which comes down past the line and round. */
const y: Draw<Metrics> = (m, x0) => {
  const { down, up } = pen(m);
  const across = down * 1.08;
  const x1 = x0 + 218 + across + up;
  const wide = x1 - x0;
  const fall = 0.446 + 0.02 * m.heavy - 0.016 * m.flare;
  const way = (Math.atan2(-1, fall) * 180) / Math.PI;
  const at = (yy: number, line = false): Rib => ({ l: S(x0 + across + (m.xh - yy) * fall, yy, way), r: S(x0 + (m.xh - yy) * fall, yy, way), ...(line ? { line: true } : {}) });
  const low = m.desc - m.o * 0.2;
  const [side, head] = back(rising(m, x1, up)).reverse();
  const edge = (yy: number) => x0 + (m.xh - yy) * fall;
  let arm: Stroke;
  // Where the straight's left side runs into the curve's.
  let met: { x: number; y: number };
  if (m.flare) {
    // Below the line it takes over the straight's thickness, and ends in a ball.
    const R = ballR(m);
    const xm = x0 + m.xh * 0.94 * fall + 4 + 22 * m.heavy;
    met = { x: xm, y: -m.xh * 0.06 };
    arm = fair(m, {
      role: 'tail',
      ribs: [
        head, side,
        { l: S(xm + m.stem * (1.03 - 0.3 * m.heavy), -m.xh * 0.02, 251), r: S(xm, -m.xh * 0.06, 268 - 15 * m.light) },
        { l: S(x0 + wide * 0.312, low, 180), r: S(x0 + wide * 0.34, low + m.thin * 1.2, 180) },
        bulb(S(x0 + 2, low + R * 1.66, 90, 0.6), S(x0 + 2 + 2 * R, low + R * 1.66, 72, 0.6)),
      ],
    });
  } else {
    const th = heavier(m, (q) => q.thin, 0.86, -0.06);
    const end: Rib = { l: S(x0 + wide * 0.026, low + 26, 155), r: S(x0 + wide * 0.113, low + 26 + th * 0.92, 150), joint: 'free', terminal: 'curve' };
    const drawn = fair(m, { role: 'tail', ribs: [head, side, { l: S(x0 + wide * 0.29, low, 180), r: S(x0 + wide * 0.28, low + th, 180) }, end] });
    let [near, far] = [0, 1];
    for (let n = 0; n < 24; n++) {
      const t = (near + far) / 2;
      const [, at] = through(drawn.ribs[1].r, drawn.ribs[2].r, t);
      if (at.x > edge(at.y)) near = t;
      else far = t;
    }
    const [l, r] = [through(drawn.ribs[1].l, drawn.ribs[2].l, near), through(drawn.ribs[1].r, drawn.ribs[2].r, near)];
    met = r[1];
    arm = { ...drawn, fair: false, ribs: [drawn.ribs[0], ...[0, 1, 2].map((q): Rib => ({ l: l[q], r: r[q] })), drawn.ribs[3]] };
  }
  // Its end draws in on the right, to lie inside the curve it falls onto.
  const left: Stroke = { role: 'diagonal', ribs: [{ ...at(headAt(m), true), joint: 'free', terminal: 'diagonal' }, at(m.xh * 0.16, true), { l: S(met.x + across * 0.55, met.y, way), r: S(met.x, met.y, way), joint: 'buried', meets: 1, round: 0 }] };
  const run = (m.xh - meets(m)) * fall;
  return { strokes: [left, arm, entry(m, x0 + run, x0 + run + across, way + 360, 22)], x1 };
};

/** z: a straight that runs on through the foot, which leaves it falling, turns and stands up at its end. The serif's is all one swing of the pen. */
const z: Draw<Metrics> = (m, x0) => {
  const t = m.thin;
  const wd = m.stem * ((m.flare ? 0.55 : 0.86) - 0.1 * m.heavy);
  const wide = (m.flare ? 213 : 236) + m.stem * 2;
  const x1 = x0 + wide;
  const X = (k: number) => x0 + wide * k;
  const [xr, xl] = [X(0.852), X(0.062)];
  const [top, foot] = m.flare ? [{ x: X(0.797), y: m.xh - 12 }, { x: X(0.073), y: 12 }] : [{ x: xr - wd * 0.6, y: m.xh - t * 0.5 }, { x: X(0.08), y: 0 }];
  const way = (Math.atan2(foot.y - top.y, foot.x - top.x) * 180) / Math.PI;
  const end = m.flare ? 0.95 : m.round;
  const diag: Stroke = { role: 'diagonal', ribs: [{ ...rib(top.x, top.y, way, wd, { round: m.flare ? 0.95 : 0 }), line: true, joint: 'buried', meets: 1 }, rib(foot.x, foot.y, way, wd, { joint: 'free', terminal: 'curve', round: end })] };
  const hair = t * 0.82;
  const ends = { joint: 'free', terminal: 'bar', round: m.round } as const;
  const level = (k: number): Rib => ({ l: S(xl + (xr - xl) * k, m.xh, 0), r: S(xl + (xr - xl) * k, m.xh - t, 0) });
  const over: Stroke = m.flare
    ? fair(m, {
      role: 'bar',
      ribs: [
        { l: S(X(0.026), m.xh - 170, 88), r: S(X(0.026) + hair, m.xh - 174, 84), ...ends },
        { l: S(X(0.24), m.xh + 11, 0), r: S(X(0.275), m.xh + 11 - m.stem * (1.05 - 0.36 * m.heavy), 0) },
        { l: S(X(0.51), m.xh - 20, 335), r: S(X(0.457), m.xh - 20 - m.stem * (0.76 - 0.2 * m.heavy), 343) },
        { l: S(X(0.684), m.xh - 47, 340), r: S(X(0.666), m.xh - 47 - m.stem * 0.56, 338), ...ends },
      ],
    })
    : { role: 'bar', fair: false, ribs: [{ ...level(0), ...ends }, level(0.33), level(0.67), { ...level(1), ...ends }] };
  const up = m.stem * 0.82;
  // How thick the serif's foot leaves the straight.
  const from = m.stem * (0.79 - 0.2 * m.heavy);
  const under = fair(m, {
    role: 'curve',
    ribs: m.flare ? [
      { l: S(X(0.185) + from * 0.32, m.xh * 0.18 + from * 0.5, 322), r: S(X(0.185) - from * 0.32, m.xh * 0.18 - from * 0.5, 338), round: 0, joint: 'buried', meets: 0 },
      { l: S(X(0.684), m.stem * (1.12 - 0.36 * m.heavy) - 11, 0), r: S(X(0.71), -11, 0) },
      { l: S(x1 - hair, m.xh * 0.335, 92), r: S(x1, m.xh * 0.315, 92), joint: 'free', terminal: 'curve', round: 0 },
    ] : [
      { l: S(X(0.31), m.xh * 0.18, 344), r: S(X(0.24), m.xh * 0.18 - t * 0.9, 344), round: 0, joint: 'buried', meets: 0 },
      { l: S(x1 - wide * 0.245, t - m.o, 0), r: S(x1 - wide * 0.215, -m.o, 0) },
      { l: S(x1 - 5 - up, m.xh * 0.26, 96), r: S(x1 - 5, m.xh * 0.26, 96), joint: 'free', terminal: 'curve' },
    ],
  });
  return { strokes: [diag, over, under], x1 };
};

/** k: its arm comes down in a bend, and its leg is the roman's. */
const k: Draw<Metrics> = (m, x0) => {
  const { strokes, x1 } = kUpright({ ...m, flare: 0 }, x0);
  const s = m.stem;
  const xe = x0 + s;
  const wd = m.flare ? m.thin * 1.5 : m.stem * 1.02;
  const xt = xe + 268 - 30 * m.light;
  const arm: Stroke = {
    role: 'diagonal',
    ribs: [
      { l: S(xt, m.xh, 257, 0.55), r: S(xt - wd, m.xh, 257, 0.55), joint: 'free', terminal: 'diagonal' },
      { l: S(xe - s * 0.3, m.xh * 0.4 - wd * 0.55, 222, 0.5), r: S(xe - s * 0.3, m.xh * 0.42 + wd * 0.42, 222, 0.5), joint: 'buried', meets: 0, round: 0 },
    ],
  };
  return { strokes: [strokes[0], arm, strokes[2]], x1 };
};

/** What the italic draws in place of the roman's letter, by glyph name; every other glyph is the roman's. */
export const ITALICS: Record<string, Draw<Metrics>> = { a, 'a.ss02': a, ae: aeWritten, d, dotlessi, f, h, i, j, k, l, m: mm, n, p, r, u, v, w, y, z };
