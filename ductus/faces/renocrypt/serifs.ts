/**
 * Renocrypt's serifs: slabs that grow out of the sans's own ends as SERF runs from 0 to 100, and are drawn out into brackets, blades and
 * balls as it runs on to 200.
 *
 *   serifed(name, draw)   a letter with a serif on each end that takes one
 *
 * Every stroke says whether its end is free and what it ends (src/glyph/stroke.ts), and those are the places a serif stands
 * on: no drawing knows of them. A serif is a stroke of its own, there at every place on the axis so that the font can
 * interpolate it. A letter is drawn as the sans, the slab and the serif, and runs straight between them (`settled` in parts.ts): in the
 * sans its serifs are hidden, each lying inside the end it stands on so that nothing of it shows, and as they come out they thicken too, or it would begin
 * as a wart. The sides (`sides.ts`) are of the letters with their serifs out, so no room is made for them here.
 */

import type { Body, Draw } from '../../src/kit/spacing.ts';
import { sidePoints, type Rib, type Side, type Stroke } from '../../src/glyph/stroke.ts';
import { S, rib } from '../../src/kit/shapes.ts';
import { disc } from './parts.ts';
import { gradeShift, type Metrics } from './space.ts';

/** How far a level end's serif reaches past the stroke, left and right, in reaches: none where a neighbour stands or the pen turns. */
type Reach = readonly [left: number, right: number];
const BOTH: Reach = [1, 1];

/** What a letter's heads take, and its feet, where that is not a serif on both sides. */
const HEADS: Record<string, Reach> = {
  ...Object.fromEntries(['dotlessi', ...'bdhijklmnpru'].map((c) => [c, [1, 0]])),
  // A bowl stands to the left of these heads, and a serif would close the notch between them.
  ...Object.fromEntries(['a', 'q', 'g', 'a.ss02', 'G', 't', 'Q', 'AE', 'OE'].map((c) => [c, [0, 0]])),
};
const FEET: Record<string, Reach> = {
  ...Object.fromEntries(['a', 'd', 'u', 'a.ss02'].map((c) => [c, [0, 0.9]])),
  b: [1, 0],
  germandbls: [1, 0],
  // What stands on one stem with all its weight above to the right is given a longer foot there.
  F: [1, 1.38],
  r: [1, 1.3],
  P: [1, 1.25],
  p: [1, 1.1],
  Q: [0, 0],
  OE: [0, 0],
};
/**
 * What the italic takes in place of these. As the serif it is written, not built: its stems are entered by hooks and stand on the line bare
 * (italics.ts), all but the tall heads and the p's and q's feet.
 */
const WRITTEN: Record<string, { head?: Reach; foot?: Reach }> = {
  ...Object.fromEntries(['dotlessi', ...'ijmnpruvwy'].map((c) => [c, { head: [0, 0] as Reach, foot: [0, 0] as Reach }])),
  ...Object.fromEntries([...'bhk'].map((c) => [c, { foot: [0, 0] as Reach }])),
  k: { head: [0, 0], foot: [0, 0] },
  p: { head: [0, 0] },
};
/** The italic's stems that end in a turn (`outlet`), by their stroke, and what they stand on in the slab. */
const ROOTED: Record<string, [stroke: number, Reach]> = { a: [0, [0, 1]], 'a.ss02': [0, [0, 1]], d: [0, [0, 1]], u: [1, [0, 1]], i: [0, BOTH], dotlessi: [0, BOTH], h: [1, BOTH], n: [1, BOTH], m: [2, BOTH] };
/** Letters whose arms take one across their plumb ends; the ends of a Z's that its diagonal leaves by do not. */
const ARMS = /^(?:[EFLTZz]|[AO]E)$/;
/** What takes serifs at all. The 1 has a foot of its own. */
const TAKES = /^(?:[A-Za-z]|[AO]E|ae|dotlessi|germandbls|a\.ss02)$/;
/**
 * Letters whose curves end in a beak: a serif that stands plumb across the end, down from an upper one and up from a lower. The value
 * says which ends take it, as a sign of where they lie: 1 above the letter's middle, -1 below it, 0 both.
 */
const BEAKS: Record<string, 1 | -1 | 0> = { C: 1, G: 1, S: 0, a: 1, c: 1, r: 1, s: 0 };
/** How far a lowercase beak hangs, as a share of the a's. */
const HANG: Record<string, number> = { a: 1, c: 1.14, r: 1.3, s: 0.96 };
/** Letters that may have no end a serif stands on: rounds, hooks, and what the italic runs on. */
const ROUND = /^(?:[COQGSacefgost]|ae|a\.ss02)$/;

/** A serif's tips are cut square whatever the roundness: it is what makes it a slab. */
const free = { joint: 'free', terminal: 'bar', round: 0 } as const;
const levelEnd = (r: Rib) => Math.abs(r.l.y - r.r.y) < 1;
const plumbEnd = (r: Rib) => Math.abs(r.l.x - r.r.x) < 1;

/** How far a stroke's side has moved sideways, `h` above or below its end at (x, y). */
function drift(s: Stroke, side: 'l' | 'r', x: number, y: number, h: number): number {
  const pts = sidePoints(s, side, 24).flat();
  const from = Math.hypot(pts[0].x - x, pts[0].y - y) < Math.hypot(pts.at(-1)!.x - x, pts.at(-1)!.y - y) ? pts : pts.reverse();
  const i = Math.max(1, from.findIndex((q) => Math.abs(q.y - y) >= Math.abs(h)));
  const [a, b] = [from[i - 1], from[i]];
  return a.x + ((b.x - a.x) * (y + h - a.y)) / (b.y - a.y) - x;
}

/** Where a stroke's two sides cross the height `y`. */
const crossings = (s: Stroke, y: number): number[] =>
  (['l', 'r'] as const).flatMap((side) => {
    const pts = sidePoints(s, side, 24).flat();
    return pts.slice(1).flatMap((b, i) => {
      const a = pts[i];
      return a.y !== b.y && y >= Math.min(a.y, b.y) && y <= Math.max(a.y, b.y) ? [a.x + ((b.x - a.x) * (y - a.y)) / (b.y - a.y)] : [];
    });
  });

/**
 * How far a serif may run from `x` toward `to` before it crowds what stands beside it at its height: white half as wide as
 * the serif is thick stays between them, and where another serif comes the other way each takes half of the rest.
 */
function space(strokes: Stroke[], own: Stroke, x: number, y: number, up: 1 | -1, to: 1 | -1, full: number): number {
  let near = Infinity;
  let met = false;
  for (const o of strokes) {
    if (o === own || o.role === 'dot') continue;
    for (const h of [0.02, 0.5, 1])
      for (const q of crossings(o, y + up * full * h)) {
        const gap = (q - x) * to;
        if (gap <= 1 || gap >= near) continue;
        near = gap;
        met = [o.ribs[0], o.ribs.at(-1)!].some((r) => r.joint === 'free' && (r.terminal === 'stem' || r.terminal === 'diagonal') && Math.abs(r.l.y - y) < 1 && Math.abs(r.r.y - y) < 1);
      }
  }
  return Math.max(0, near - full * 0.5) / (met ? 2 : 1);
}

/** How a serif lies: how thick it is, and thick when out; how far inside the end it stands on; and how far its tips keep in from it. */
interface Lie {
  /** What the letter is drawn as: hidden in the sans, a slab, or bracketed. */
  as: 'sans' | 'slab' | 'flare';
  thick: number;
  full: number;
  /** How far up its stem a bracket reaches. */
  bracket: number;
  /** For an end `w` wide. Hidden, it lies past the end's rounding. */
  sunk: (w: number) => number;
  /** Hidden, its tips keep within the stroke's sides. Hidden or out, they move with them as grade does, or the font could not add the two. */
  shy: number;
}

function lie(m: Metrics, lower: boolean): Lie {
  const as = m.flare === 1 ? 'flare' : m.slab === 1 ? 'slab' : 'sans';
  const full = m.serif * (lower ? 1 : as === 'flare' ? 1.1 : 1.04);
  return {
    as,
    thick: as === 'sans' ? full * 0.35 : full,
    full,
    bracket: (lower ? 122 : 128) - 24 * m.display,
    sunk: (w) => (as === 'sans' ? 2 + 0.46 * m.round * w : 0),
    shy: (as === 'sans' ? 2 : 0) - gradeShift(m),
  };
}
/** A serif that is not wanted lies as it does in the sans. */
const hide = (g: Lie): Lie => ({ ...g, as: 'sans', thick: g.full * 0.35, shy: g.shy + (g.as === 'sans' ? 0 : 2) });

/** A straight run drawn as a curve, for what is straight here bends in another of the three. */
const flat = (x: number, y: number, a: number): Side => S(x, y, a, 1 / 3);

/** A serif's four ribs from their upper and lower sides, left to right: only what lies between the stem's sides is straight in all three. */
const plinth = (upper: Side[], lower: Side[]): Stroke => ({
  role: 'bar',
  fair: false,
  ungraded: true,
  ribs: upper.map((q, i) => ({ l: q, r: lower[i], ...(i === 1 ? { line: true } : {}), ...(i % 3 === 0 ? free : {}) })),
});

/** A serif out of sight inside a stroke that is `x0` to `x1` wide about the height `y`. */
const tucked = (x0: number, x1: number, y: number, g: Lie): Stroke => {
  const row = (at: number) => [0.25, 0.42, 0.58, 0.75].map((k) => flat(x0 + (x1 - x0) * k, at, 0));
  return plinth(row(y + g.full * 0.17), row(y - g.full * 0.17));
};

/** A plumb stem from the line to `y1`, and its foot. */
const plumb = (xs: number, xe: number, y1: number): [Stroke, Rib] => {
  const foot: Rib = { l: S(xe, 0, 270), r: S(xs, 0, 270) };
  return [{ ribs: [{ l: S(xe, y1, 270), r: S(xs, y1, 270), line: true }, foot] }, foot];
};

/** How a lowercase stem's end is cut in the serif, as a broad pen leaves it: how far it is raised at its right corner, and how much it falls to the left. */
interface Tilt {
  rise: number;
  fall: number;
}
const LEVEL: Tilt = { rise: 0, fall: 0 };

/**
 * A serif across a level end: in from its left tip, over the stroke, and out to its right, meeting the stroke where its own
 * side is. A slanting side has run on by the serif's thickness, so its tip is measured from there. Hidden, its tips keep to the
 * stroke's sides. The serif's own is bracketed: from each tip it runs in nearly level and turns up the stem in one bend.
 */
function across(all: Stroke[], s: Stroke, r: Rib, up: 1 | -1, left: number, right: number, g: Lie, tilt = LEVEL): Stroke {
  const [a, b] = r.l.x < r.r.x ? (['l', 'r'] as const) : (['r', 'l'] as const);
  const [x0, x1, y] = [r[a].x, r[b].x, r.l.y];
  const at0 = (h: number) => x0 + drift(s, a, x0, y, up * h);
  const at1 = (h: number) => x1 + drift(s, b, x1, y, up * h);
  const tip0 = left ? x0 - Math.min(left + x0 - at0(g.full), space(all, s, x0, y, up, -1, g.full)) : x0;
  const tip1 = right ? x1 + Math.min(right + at1(g.full) - x1, space(all, s, x1, y, up, 1, g.full)) : x1;
  const pair = (inner: Side[], outer: Side[]) => (up > 0 ? plinth(inner, outer) : plinth(outer, inner));
  if (g.as !== 'flare') {
    const out = g.as === 'slab';
    const row = (h: number) => [(out ? tip0 : at0(h)) + g.shy, at0(h), at1(h), (out ? tip1 : at1(h)) - g.shy].map((x) => flat(x, y + up * h, 0));
    const outer = row(g.sunk(x1 - x0));
    return pair(row(g.sunk(x1 - x0) + g.thick), outer);
  }
  const edge = (x: number) => y + tilt.rise - tilt.fall * (x1 - x);
  const high = y + up * g.bracket;
  // Which way each side of the stroke runs where the bracket meets it.
  const way = (at: (h: number) => number) => (Math.atan2(up * 6, at(g.bracket + 6) - at(g.bracket)) * 180) / Math.PI;
  const [l0, r1] = [tip0 + g.shy, tip1 - g.shy];
  // Where a side has none, its end still has room to draw in as grade thins it.
  const [b0, b1] = [left ? x0 : x0 + (x1 - x0) * 0.3, right ? x1 : x1 - (x1 - x0) * 0.3];
  const outer = [flat(l0, edge(l0), 0), flat(b0, edge(b0), 0), flat(b1, edge(b1), 0), flat(r1, edge(r1), 0)];
  const inner = [
    left ? S(l0, edge(l0) + up * g.full, up * 12, 0.92) : S(at0(g.bracket / 2), y + (up * g.bracket) / 2, way(at0), 1 / 3),
    S(at0(g.bracket), high, way(at0), 0.76),
    S(at1(g.bracket), high, way(at1) + 180, 0.76),
    right ? S(r1, edge(r1) + up * g.full, -up * 12, 0.92) : S(at1(g.bracket / 2), y + (up * g.bracket) / 2, way(at1) + 180, 1 / 3),
  ];
  return pair(inner, outer);
}

/** A serif down (`to` −1) or up (1) from the plumb end of an arm, which is stroke `arm` of its letter, `reach` past it; `bend` is how far along the arm a bracket begins. */
function along(arm: number, r: Rib, next: Rib, to: 1 | -1, reach: number, bend: number, g: Lie): Stroke {
  const [low, high] = [Math.min(r.l.y, r.r.y), Math.max(r.l.y, r.r.y)];
  const back = next.l.x < r.l.x ? -1 : 1;
  const joined = { joint: 'buried', meets: arm, round: 0 } as const;
  // Down from the right, or up from the left, the way it goes has the arm on its right hand.
  const [near, far] = to * back < 0 ? (['l', 'r'] as const) : (['r', 'l'] as const);
  const make = (a: [Side, Side], b: [Side, Side]): Stroke => ({
    role: 'bar',
    fair: false,
    ungraded: true,
    ribs: [{ [near]: a[0], [far]: a[1], ...joined } as unknown as Rib, { [near]: b[0], [far]: b[1], ...free } as unknown as Rib],
  });
  if (g.as === 'flare') {
    const [outside, inside] = to > 0 ? [low, high] : [high, low];
    const x = r.l.x;
    const tip = inside + to * reach;
    return make([S(x + back * bend, inside, back > 0 ? 180 : 0, 0.68), flat(x, outside, to * 90)], [S(x + back * g.full * 1.05, tip, to * (90 + back * to * 10), 0.6), flat(x, tip, to * 90)]);
  }
  const x = r.l.x + back * g.sunk(high - low);
  // It starts and, hidden, ends inside the arm's edges, which grade may draw in.
  const [from, end] = to > 0 ? [low + 3, g.as === 'slab' ? high + reach : high - 3] : [high - 3, g.as === 'slab' ? low - reach : low + 3];
  const at = (y: number): [Side, Side] => [flat(x + back * g.thick, y, to * 90), flat(x, y, to * 90)];
  return make(at(from), at(end));
}

/**
 * A beak on a curve's free end `r`, `len` long: plumb, flush with the end's outer corner, and away from the curve's crown. Hidden, it
 * lies along the cut, just inside it, so that on its way out it stays flush with the end and grows past its inner corner alone. In
 * the serif it is a blade that stands across the end and `spur` past it.
 */
function beak(r: Rib, next: Rib, up: 1 | -1, len: number, spur: number, round: number, g: Lie): Stroke {
  // The outer corner of the end is the one nearer the letter's top or foot.
  const [o, i] = (r.l.y - r.r.y) * up > 0 ? [r.l, r.r] : [r.r, r.l];
  const facing = Math.sign((r.l.x + r.r.x) / 2 - (next.l.x + next.r.x) / 2) || 1;
  if (g.as === 'slab') {
    // It comes at least as far as the end's own cut, which stands plumb behind it.
    const down = Math.max(len, Math.abs(o.y - i.y) + 6);
    const x = o.x - (facing * g.thick) / 2;
    return { role: 'bar', fair: false, ungraded: true, ribs: [rib(x, o.y - up * 2, -up * 90, g.thick, { line: true, ...free }), rib(x, o.y - up * down, -up * 90, g.thick, free)] };
  }
  if (g.as === 'flare') {
    const x = o.x + facing * 2;
    const at = (y: number, w: number) => rib(x - (facing * w) / 2, y, -up * 90, w, free);
    return { role: 'bar', fair: false, ungraded: true, ribs: [{ ...at(o.y + up * spur, g.full * (spur < 30 ? 0.8 : 0.62)), line: true }, at(o.y - up * len, g.full * 1.05)] };
  }
  const [dx, dy] = [i.x - o.x, i.y - o.y];
  const w = Math.hypot(dx, dy);
  // Square to the cut, into the stroke: far enough behind it to clear the end's rounding.
  const into = facing * Math.sign(dy || 1) * (0.28 * round + (3 + g.thick / 2) / w);
  const on = (t: number) => ({ x: o.x + dx * t - dy * into, y: o.y + dy * t + dx * into });
  const [p, q] = [on(0.1 + 0.12 * round), on(0.9 - 0.12 * round)];
  const a = (Math.atan2(dy, dx) * 180) / Math.PI;
  return { role: 'bar', fair: false, ungraded: true, ribs: [rib(p.x, p.y, a, g.thick, { line: true, ...free }), rib(q.x, q.y, a, g.thick, free)] };
}

/** A ball on a curve's free end `r`, as wide as the end, or in the sans and the slab a grain inside it. */
function ball(r: Rib, next: Rib, g: Lie): Stroke {
  const [cx, cy] = [(r.l.x + r.r.x) / 2, (r.l.y + r.r.y) / 2];
  const w = Math.hypot(r.l.x - r.r.x, r.l.y - r.r.y);
  if (g.as === 'flare') return { ...disc(cx, cy, w), role: 'curve' };
  const [nx, ny] = [(next.l.x + next.r.x) / 2 - cx, (next.l.y + next.r.y) / 2 - cy];
  const k = (w * 0.34) / Math.hypot(nx, ny);
  // No smaller than a disc can be drawn.
  return { ...disc(cx + nx * k, cy + ny * k, 11 + w * 0.1), role: 'curve' };
}

/** What the serif's stems take instead of the slab's: arms and bowls leave no room inside, a b stands on its corner, and an i has its flag from here. */
const FLARED: Record<string, { head?: Reach; foot?: Reach }> = {
  ...Object.fromEntries([...'BDEFPR'].map((c) => [c, { head: [1, 0] }])),
  B: { head: [1, 0], foot: [1, 0] },
  D: { head: [1, 0], foot: [1, 0] },
  E: { head: [1, 0], foot: [1, 0] },
  L: { foot: [1, 0] },
  G: { head: [1.25, 0.66] },
  b: { foot: [0, 0] },
};
/** Lowercase stems whose heads the serif cuts on a slant, and those whose foot it does. */
const SLANTED = /^(?:[bdhijklmnpru]|dotlessi|germandbls)$/;
const LIFTED = /^[du]$/;
const HEAD: Tilt = { rise: 8, fall: 0.145 };
/** Which curves end in a blade in the serif, and which in a ball: the stroke, and its end. */
const BLADES: Record<string, 1 | -1 | 0> = { C: 0, G: 1, S: 0, s: 0 };
const BALLS: Record<string, [stroke: number, end: 0 | 1][]> = { a: [[0, 0]], ae: [[0, 0]], c: [[0, 0]], r: [[1, 1]], f: [[0, 1]], j: [[0, 1]], J: [[0, 1]], y: [[1, 1]], g: [[1, 1], [2, 1]] };
const WRITTEN_BALLS: typeof BALLS = { ...BALLS, a: [], ae: [], f: [[0, 0], [0, 1]], s: [[0, 0], [0, 1]] };

/** A letter's serifs, hidden or out, and its own strokes with their ends cut for them. */
function serifs(name: string, strokes: Stroke[], m: Metrics): Stroke[] {
  const lower = /^[a-z]/.test(name);
  const g = lie(m, lower);
  const flare = g.as === 'flare';
  const written = m.italic === 1;
  // It comes further out the lighter it is, and further from a capital.
  const reach = flare ? (lower ? 73 : 90) + 8 * m.light - 15 * m.heavy : (lower ? 61 : 64) + 6 * m.light - 2 * m.heavy;
  const middle = (lower ? m.xh : m.cap) / 2;
  const out: Stroke[] = [];
  const ends = strokes.map((s) => ({ ...s, ribs: [...s.ribs] }));
  if (written && name in ROOTED) {
    const [i, [left, right]] = ROOTED[name];
    const turn = strokes[i].ribs.at(-3)!;
    const [xs, xe] = [turn.r.x, turn.l.x];
    out.push(g.as === 'slab' ? across(strokes.filter((_, k) => k !== i), ...plumb(xs, xe, m.xh * 0.5), 1, left * reach, right * reach, g) : tucked(xs, xe, m.xh * 0.17, g));
  }
  if (!written) {
    // The roman a's foot: where its tail was, a slab to the right. And the l's: the serif stands on both sides.
    if (name === 'a' || name === 'l') {
      const s = strokes[0];
      const straight = s.ribs[name === 'a' ? 2 : 1];
      const wanted = g.as === (name === 'a' ? 'slab' : 'flare');
      const [xs, xe] = [straight.r.x, straight.l.x];
      out.push(wanted ? across(strokes.slice(1), ...plumb(xs, xe, m.xh * 0.5), 1, name === 'a' ? 0 : reach, reach + (name === 'a' ? 12 * m.heavy : 0), g) : tucked(xs, xe, m.xh * 0.17, g));
    }
    // The k's leg stands on one in the serif, to its right.
    if (name === 'k') {
      const leg = strokes[2];
      const b = leg.ribs[2];
      out.push(flare ? across(strokes, leg, leg.ribs.at(-1)!, 1, 0, reach * 0.6, g) : tucked(b.r.x, b.l.x, (b.l.y + b.r.y) / 2, g));
    }
  }
  // The t's head comes down to its bar's end in one sweep.
  if (name === 't') {
    const [head, at] = strokes[0].ribs;
    const tip = Math.min(strokes[1].ribs[0].l.x, strokes[1].ribs.at(-1)!.l.x);
    const [top, foot] = [Math.max(strokes[1].ribs[0].l.y, strokes[1].ribs[0].r.y), Math.min(strokes[1].ribs[0].l.y, strokes[1].ribs[0].r.y)];
    const [a, b] = flare ? [[flat(tip + 24 * m.italic, foot + 2, 0), S(tip + 24 * m.italic, top - 2, 7 + 16 * m.italic, 0.74)], [flat(head.r.x + 1, foot + 2, 0), S(head.r.x + 1, head.r.y, 70, 0.6)]] : [0.3, 0.6].map((k) => { const x = at.r.x + (at.l.x - at.r.x) * k; return [flat(x, foot + m.bar * 0.3, 0), flat(x, foot + m.bar * 0.6, 0)]; });
    out.push({ role: 'bar', fair: false, ungraded: true, ribs: [{ l: a[1], r: a[0], ...free }, { l: b[1], r: b[0], ...free }] });
  }
  for (const [i, end] of (written ? WRITTEN_BALLS : BALLS)[name] ?? []) {
    const { ribs } = strokes[i];
    out.push(end ? ball(ribs.at(-1)!, ribs.at(-2)!, g) : ball(ribs[0], ribs[1], g));
  }
  strokes.forEach((s, own) => {
    // A hook a stem is entered by takes nothing.
    if (s.closed || s.role === 'dot' || (s.role === 'curve' && s.ribs[0].terminal === 'curve')) return;
    const last = s.ribs.length - 1;
    for (const [at, r, next] of [[0, s.ribs[0], s.ribs[1]], [last, s.ribs[last], s.ribs[last - 1]]] as const) {
      if (r.joint !== 'free') continue;
      if (flare && written && name === 'z' && own === 1) {
        // Its top bar swings up from its left end, and what the slab stands across that lies inside.
        const c = s.ribs[1];
        const plumb = (x: number): Rib => ({ l: S(x, (c.l.y + c.r.y) / 2 + m.thin / 2, 0), r: S(x, (c.l.y + c.r.y) / 2 - m.thin / 2, 0) });
        if (at === 0) out.push(along(own, plumb(c.l.x), plumb(c.l.x + 60), -1, 0, 0, hide(g)));
        continue;
      }
      if (r.terminal === 'curve' && (name in BEAKS || name in BLADES) && !(written && /^a/.test(name))) {
        const up = (r.l.y + r.r.y) / 2 > middle ? 1 : -1;
        const has = (of: Record<string, 1 | -1 | 0>) => of[name] === 0 || of[name] === up;
        if (!has(BEAKS) && !has(BLADES)) continue;
        const shown = g.as === 'slab' ? has(BEAKS) : flare && has(BLADES) && !(written && lower);
        const blade = lower ? (up > 0 ? 116 : 140) : up > 0 ? 150 : 172;
        const hang = HANG[name] ? HANG[name] * (97 - 19 * m.light + 47 * m.heavy) : 132 - 20 * m.light + 53 * m.heavy;
        out.push(beak(r, next, up, g.as === 'flare' ? blade : hang, lower ? 24 : 46, m.round, shown ? g : hide(g)));
        continue;
      }
      if (levelEnd(r) && (r.terminal === 'stem' || r.terminal === 'diagonal')) {
        const head = next.l.y < r.l.y;
        const side = head ? 'head' : 'foot';
        const slab = (r.terminal === 'diagonal' ? undefined : (head ? HEADS : FEET)[name]) ?? BOTH;
        // The N's right stem has its foot in the diagonal's point.
        const flared = name === 'N' && own === 1 && !head ? ([0, 0] as const) : (written ? WRITTEN[name]?.[side] : undefined) ?? ((r.terminal === 'diagonal' ? undefined : FLARED[name]?.[side]) ?? slab);
        if (![...slab, ...flared].some(Boolean)) continue;
        const [left, right] = flare ? flared : slab;
        // A diagonal's comes out less on the side it overhangs, and in the serif further on the other.
        const slant = r.terminal === 'diagonal' ? Math.sign((r.l.x + r.r.x - next.l.x - next.r.x) / 2) : 0;
        // The italic's x stands on short ones, among letters that have none.
        const k = (to: 1 | -1) => (flare && written && name === 'x' ? 0.72 : 1) * reach * (slant ? (slant === to ? (flare ? 0.58 : 0.64) : flare ? 1.14 : 0.9) : 1);
        const tilt = head && r.terminal === 'stem' && SLANTED.test(name) && !(written && /^[pu]$/.test(name)) ? HEAD : !head && LIFTED.test(name) ? { rise: 4, fall: 0.12 } : LEVEL;
        // Tucked, it lies where the stroke is by then.
        const deep = flare && written && r.terminal === 'diagonal' ? 34 : 90;
        const by = (((next.l.x + next.r.x - r.l.x - r.r.x) / 2) * deep) / Math.max(90, Math.abs((next.l.y + next.r.y - r.l.y - r.r.y) / 2));
        const [xl, xr] = [Math.min(r.l.x, r.r.x), Math.max(r.l.x, r.r.x)];
        out.push(left || right ? across(strokes, s, r, head ? -1 : 1, left * k(-1), right * k(1), g, tilt) : tucked(xl + by, xr + by, r.l.y + (head ? -deep : deep), g));
        if (!flare) continue;
        // The stroke's own end is cut as its serif is; a b's foot runs up from its corner into the bowl.
        const x1 = Math.max(r.l.x, r.r.x);
        const lift = (q: Side): Side => ({ ...q, y: name === 'b' && !head ? (q.x < x1 - 1 ? -8 : 46) : q.y + tilt.rise - tilt.fall * (x1 - q.x) });
        if (tilt !== LEVEL || (name === 'b' && !head)) ends[own].ribs[at] = { ...r, l: lift(r.l), r: lift(r.r) };
      } else if (plumbEnd(r) && r.terminal === 'bar' && ARMS.test(name)) {
        const y = (r.l.y + r.r.y) / 2 - middle;
        if (/[Zz]/.test(name) && r.l.x > next.l.x === y > 0) continue;
        // A capital's come as far from its edge as a beak hangs and more, a foot's and a T's furthest. A middle arm has them in the serif alone, both ways.
        const thick = Math.abs(r.l.y - r.r.y);
        // The narrow E of a joined letter has shorter ones.
        const joined = /^[AO]E$/.test(name) ? 0.72 : 1;
        if (Math.abs(y) < 60) {
          for (const to of [-1, 1] as const) out.push(along(own, r, next, to, 128 * joined - thick / 2, 78 + 24 * m.heavy, flare ? g : hide(g)));
          continue;
        }
        const far = y < 0 || name === 'T';
        const deep = joined * (flare ? (lower ? 132 : 184) + (far ? 18 : 0) + 30 * m.heavy : 146 - 34 * m.light + 66 * m.heavy + (far ? 20 : 0));
        const long = lower && !flare ? Math.min(46 + m.stem * 0.36, (m.xh - 2 * m.thin) * 0.3) : deep - thick;
        out.push(along(own, r, next, y > 0 ? -1 : 1, long, (lower ? 72 : 94) + 48 * m.heavy + (far && !lower ? 40 : 0), g));
      }
    }
  });
  if (!out.length && !ROUND.test(name)) throw new Error(`Renocrypt's ${name} shows no end for a serif to stand on: a stroke has lost its tags`);
  return [...ends, ...out];
}

/**
 * Dots are round in the sans and square in the slab: a square lies inside each dot and comes out as the serifs do, while the dot draws in
 * to stay within it.
 */
export function squared(strokes: Stroke[], m: Metrics): Stroke[] {
  const squares: Stroke[] = [];
  const dots = strokes.map((s): Stroke => {
    if (s.role !== 'dot') return s;
    const at = s.ribs.flatMap((r) => [r.l, r.r]);
    const [x0, x1] = [Math.min(...at.map((q) => q.x)), Math.max(...at.map((q) => q.x))];
    const [y0, y1] = [Math.min(...at.map((q) => q.y)), Math.max(...at.map((q) => q.y))];
    const [cx, cy, w, h] = [(x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0];
    const k = 0.62 + 0.38 * m.slab;
    squares.push({ role: 'bar', fair: false, ungraded: true, ribs: [rib(cx - (w * k) / 2, cy, 0, h * k, { line: true, ...free }), rib(cx + (w * k) / 2, cy, 0, h * k, free)] });
    const d = 1 - 0.1 * m.slab;
    const go = (q: Side): Side => ({ ...q, x: cx + (q.x - cx) * d, y: cy + (q.y - cy) * d });
    return { ...s, ribs: s.ribs.map((r) => ({ ...r, l: go(r.l), r: go(r.r) })) };
  });
  return [...dots, ...squares];
}

/** A glyph's drawing with its serifs, hidden in the sans and out in the slab and the serif, or the drawing itself where it takes none. */
export const serifed = (name: string, draw: Draw<Metrics>): Draw<Metrics> =>
  TAKES.test(name)
    ? (m, x0): Body => {
        const body = draw(m, x0);
        return { ...body, strokes: serifs(name, body.strokes, m) };
      }
    : draw;
