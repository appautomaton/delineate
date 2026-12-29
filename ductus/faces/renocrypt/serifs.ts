/**
 * Renocrypt's serifs: slabs that grow out of the sans's own ends as SERF runs from 0 to 100.
 *
 *   serifed(name, draw)   a letter with a serif on each end that takes one
 *
 * Every stroke says whether its end is free and what it ends (src/glyph/stroke.ts), and those are the places a serif stands
 * on: no drawing knows of them. A serif is a stroke of its own, there at every place on the axis so that the font can
 * interpolate it. It is drawn twice, hidden and out, at the weights the letters are drawn at, and runs straight between them:
 * hidden it lies inside the end it stands on and nothing of it shows, and as it comes out it thickens too, or it would begin
 * as a wart. The spacer measures the letters with their slabs out (`sides.ts`), so no room is made for them here.
 */

import type { Body, Draw } from '../../src/kit/spacing.ts';
import { sidePoints, type Rib, type Side, type Stroke } from '../../src/glyph/stroke.ts';
import { S, rib } from '../../src/kit/shapes.ts';
import { between, gradeShift, type Metrics } from './space.ts';

/** How far a level end's serif reaches past the stroke, left and right, in reaches: none where a neighbour stands or the pen turns. */
type Reach = readonly [left: number, right: number];
const BOTH: Reach = [1, 1];

/** What a letter's heads take, and its feet, where that is not a serif on both sides. */
const HEADS: Record<string, Reach> = {
  ...Object.fromEntries([...'bdhijklmnpru', 'dotlessi'].map((c) => [c, [1, 0]])),
  // A bowl stands to the left of these heads, and a serif would close the notch between them.
  ...Object.fromEntries(['a', 'q', 'g', 'a.ss02', 'one', 'one.tnum', 'f_i', 'f_l', 'f_f', 'f_f_i', 'f_f_l', 't', 'Q', 'AE', 'OE'].map((c) => [c, [0, 0]])),
};
const FEET: Record<string, Reach> = {
  ...Object.fromEntries(['a', 'd', 'u', 'a.ss02'].map((c) => [c, [0, 0.9]])),
  b: [0, 0],
  germandbls: [1, 0],
  Q: [0, 0],
  OE: [0, 0],
};
/** What the italic's own k, x and y take instead: heads as a u's, and no serif in the way of a leg that runs out. */
const WRITTEN: Record<string, { head?: Reach; foot?: Reach }> = { y: { head: [1, 0] }, k: { foot: [1, 0] }, x: { foot: [1, 0] }, germandbls: { foot: BOTH } };
/** Letters whose arms take one across their plumb ends; the ends of a Z's that its diagonal leaves by do not. */
const ARMS = /^(?:[EFLTZz]|[AO]E)$/;
/** What takes serifs at all: the letters, their ligatures, and the 1, whose stem would stand bare among slabs. */
const TAKES = /^(?:[A-Za-z]|[AO]E|dotlessi|germandbls|a\.ss02|f_[fil_]+|one(?:\.tnum)?)$/;
/** Letters that may have no end a serif stands on: rounds, hooks, and what the italic runs on. */
const ROUND = /^(?:[COQGSacefgost]|a\.ss02|f_[fil_]+)$/;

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

/** How a serif lies: how thick it is, and thick when out; how far inside the end it stands on; and how far its tips keep in from it. */
interface Lie {
  out: boolean;
  thick: number;
  full: number;
  /** For an end `w` wide. Hidden, it lies past the end's rounding. */
  sunk: (w: number) => number;
  /** Hidden, its tips keep within the stroke's sides. Hidden or out, they move with them as grade does, or the font could not add the two. */
  shy: number;
}

function lie(m: Metrics, out: boolean): Lie {
  const full = m.thin * (0.8 - 0.1 * m.heavy);
  return {
    out,
    thick: out ? full : full * 0.35,
    full,
    sunk: (w) => (out ? 0 : 2 + 0.46 * m.round * w),
    shy: (out ? 0 : 2) - gradeShift(m),
  };
}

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

/**
 * A serif across a level end: in from its left tip, over the stroke, and out to its right, meeting the stroke where its own
 * side is. A slanting side has already run on by the serif's thickness, so its tip is measured from there, or a steep foot
 * would swallow it. Hidden, its tips keep to the stroke's sides.
 */
function across(all: Stroke[], s: Stroke, r: Rib, up: 1 | -1, left: number, right: number, g: Lie): Stroke {
  const [a, b] = r.l.x < r.r.x ? (['l', 'r'] as const) : (['r', 'l'] as const);
  const [x0, x1, y] = [r[a].x, r[b].x, r.l.y];
  const at0 = (h: number) => x0 + drift(s, a, x0, y, up * h);
  const at1 = (h: number) => x1 + drift(s, b, x1, y, up * h);
  const tip0 = x0 - (left && Math.min(left + Math.max(0, x0 - at0(g.full)), space(all, s, x0, y, up, -1, g.full)));
  const tip1 = x1 + (right && Math.min(right + Math.max(0, at1(g.full) - x1), space(all, s, x1, y, up, 1, g.full)));
  const row = (h: number) =>
    [(g.out ? tip0 : at0(h)) + g.shy, at0(h), at1(h), (g.out ? tip1 : at1(h)) - g.shy].map((x) => S(x, y + up * h, 0));
  const outer = row(g.sunk(x1 - x0));
  const inner = row(g.sunk(x1 - x0) + g.thick);
  return {
    role: 'bar',
    fair: false,
    ungraded: true,
    ribs: inner.map((q, i) => ({ l: up > 0 ? q : outer[i], r: up > 0 ? outer[i] : q, line: true, ...(i % 3 === 0 ? free : {}) })),
  };
}

/** A serif down (`to` −1) or up (1) from the plumb end of an arm, which is stroke `arm` of its letter, `reach` past it. */
function along(arm: number, r: Rib, next: Rib, to: 1 | -1, reach: number, g: Lie): Stroke {
  const [low, high] = [Math.min(r.l.y, r.r.y), Math.max(r.l.y, r.r.y)];
  const back = next.l.x < r.l.x ? -1 : 1;
  const x = r.l.x + back * (g.sunk(high - low) + g.thick / 2);
  // It starts and, hidden, ends inside the arm's edges, which grade may draw in.
  const [from, end] = to > 0 ? [low + 3, g.out ? high + reach : high - 3] : [high - 3, g.out ? low - reach : low + 3];
  return {
    role: 'bar',
    fair: false,
    ungraded: true,
    ribs: [rib(x, from, to * 90, g.thick, { line: true, joint: 'buried', meets: arm, round: 0 }), rib(x, end, to * 90, g.thick, free)],
  };
}

/** A letter's serifs at one weight, hidden or out. */
function serifs(name: string, strokes: Stroke[], m: Metrics, shown: boolean): Stroke[] {
  const g = lie(m, shown);
  const reach = 38 + m.stem * 0.22 - 28 * m.heavy;
  const lower = /^[a-z]/.test(name);
  const middle = (lower ? m.xh : m.cap) / 2;
  const out: Stroke[] = [];
  strokes.forEach((s, own) => {
    if (s.closed || s.role === 'dot') return;
    const last = s.ribs.length - 1;
    for (const [r, next] of [[s.ribs[0], s.ribs[1]], [s.ribs[last], s.ribs[last - 1]]]) {
      if (r.joint !== 'free') continue;
      if (levelEnd(r) && (r.terminal === 'stem' || r.terminal === 'diagonal')) {
        const head = next.l.y < r.l.y;
        const [left, right] = (m.italic ? WRITTEN[name]?.[head ? 'head' : 'foot'] : undefined) ?? (head ? HEADS : FEET)[name] ?? BOTH;
        // A diagonal's foot is wide already.
        const k = reach * (r.terminal === 'diagonal' ? 0.72 - 0.22 * m.heavy : 1);
        if (left || right) out.push(across(strokes, s, r, head ? -1 : 1, left * k, right * k, g));
      } else if (plumbEnd(r) && r.terminal === 'bar' && ARMS.test(name)) {
        const y = (r.l.y + r.r.y) / 2 - middle;
        if (/[Zz]/.test(name) && r.l.x > next.l.x === y > 0) continue;
        const bars = /[EF]/.test(name) ? 3 : 2;
        const tall = lower ? m.xh : m.cap;
        const long = Math.min(46 + m.stem * 0.36, ((tall - bars * m.thin) / (bars - 1)) * (bars === 3 ? 0.36 : 0.3));
        // A middle arm takes a small one both ways, and none at Black, where there is no room for it.
        const mid = Math.abs(y) < 60;
        const len = mid ? long * 0.42 * (1 - m.heavy) : long;
        for (const to of [-1, 1] as const) if (mid || to === (y > 0 ? -1 : 1)) out.push(along(own, r, next, to, len, g));
      }
    }
  });
  if (!out.length && !ROUND.test(name)) throw new Error(`Renocrypt's ${name} shows no end for a serif to stand on: a stroke has lost its tags`);
  return out;
}

/** Strokes run straight from one drawing of them to another: points alone, for serifs turn nowhere. */
const run = (a: Stroke[], b: Stroke[], t: number): Stroke[] => {
  if (t === 0 || a === b) return a;
  const side = (p: Side, q: Side): Side => ({ ...p, x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t });
  return a.map((s, i) => ({ ...s, ribs: s.ribs.map((r, j) => ({ ...r, l: side(r.l, b[i].ribs[j].l), r: side(r.r, b[i].ribs[j].r) })) }));
};

/** A glyph's drawing with its serifs, or the drawing itself where it takes none. */
export function serifed(name: string, draw: Draw<Metrics>): Draw<Metrics> {
  if (!TAKES.test(name)) return draw;
  return (m, x0): Body => {
    const body = draw(m, x0);
    const [lo, hi, t] = between(m);
    const at = (k: Metrics) => {
      const { strokes } = k === m ? body : draw(k, x0);
      return run(serifs(name, strokes, k, false), serifs(name, strokes, k, true), m.serif);
    };
    const first = at(lo);
    return { ...body, strokes: [...body.strokes, ...run(first, hi === lo ? first : at(hi), t)] };
  };
}
