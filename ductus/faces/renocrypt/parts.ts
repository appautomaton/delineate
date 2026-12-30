/**
 * Renocrypt's proportions over the kit's anatomy: where its parts stand and how they change
 * with weight. The parts themselves are the kit's (src/kit/anatomy.ts); these bind them to
 * Renocrypt's metrics.
 *
 *   theta(m, kind?)               the one aperture: how far off vertical a bowl's contour runs at its end
 *   bowlEnd(m, inner, outer, o)   a bowl's end at its θ, cut level as long as its side
 *   neck(m, kind, stem?)          the one neck: how much ink a joint of each kind keeps
 *   spring(m, xe, y?, o?)         where a curve leaves a stem, leaning into the turn as the weight rises
 *   archJoin(m, x0, xr, o?)       the spring's width at which an arch keeps the arch's neck
 *   bowlRight(m, x0, xs, o?)      a bowl run into a stem on its right, drawn to the bowl's neck (d, q, g)
 *   parting(m)                    where a curve leaves a stem, and how deep a notch parts the two
 *   parted(m, x, y0, y1, ...)     a stem that narrows at the end a curve leaves it by
 *   limb(m, x0, xr, leg?)         an arch: it leaves its stem low, climbs, and comes down in a leg (n, h, m, u)
 *   belled(m, x0, x1)             a bowl that leaves its stem as an arch does and comes back to it (b, p, and turned d, q)
 *   plate(m, ...)                 a bowl on a stem, at Renocrypt's roundness (D, B, P, R)
 *   bulb(l, r), ballR(m)          an end that has swollen for a ball to close it, and the ball's size, in the serif
 *   hairEnd(m, x, y), hairW(m)    an end that runs up to a hair, in the serif
 *   zigzag(...), kneed(...)       thick and thin straights from corner to corner, in the serif (v, w, A, V, W, M)
 *   planted(xs, xe, turn)         a flat foot a tail can grow from without folding
 *   stretched(body, x0, kx, ...)  a drawing set to a width and a height, its strokes as thick as they were
 *   fair(m, stroke, o?)           a stroke with its curves solved; at Thin its two sides as one
 *   loop(m, outer, inner)         a closed bowl, faired (o, O, 0)
 *   small(m)                      a small bowl's tensions, rounder than the o's (3, 5, 6, 8, 9, ß, §)
 *   settled(draw)                 a letter solved where the font has masters, and run straight between them
 *   blend(drawings)               several drawings of the same strokes as one, each by its share
 *   after(n, strokes)             strokes that follow `n` others in a glyph, what they meet counted on by as many
 *   openRound(m, box, side, top)  c's round, both ends at θ
 *   serpentine(m, box, ...)       the S, its ends at s's θ
 *   diagBody(m, k), diagW(m, k)   a diagonal letter's body and its strokes' width
 *   pointThin(m, k), toPoint(...) how much a diagonal thins toward a point it shares; the diagonal so thinned
 *   crossing(s, y, w, share)      a diagonal thinned so where it crosses another (x, X)
 *   arm(m, x0)                    r's arm: the n's arch, cut off a little past its crown; in the serif it goes over into a ball
 *   bend(m, height?, stem?)       how far a bent pipe's outside turns, at a scale
 *   pipe(m, o)                    a stem bent into a level stub, cut plumb (t, f, j)
 *   runOff(m, xe, reach)          how what has come down leaves the line (l, a, and the legs of k K R)
 *   kick(m, from, at, end)        the bent leg of k, K and R
 *   hookLeft(m, o), hookOver(...) a stem that hooks below the line (j, J), and over its top (f)
 *   disc(cx, cy, w, h?)           a round dot
 *   dot(m, cx, y0), point(...)    the i's dot, and the punctuation's point
 */

import type { Point } from '../../src/sfnt/types.ts';
import { through, type Rib, type Side, type Stroke } from '../../src/glyph/stroke.ts';
import * as kit from '../../src/kit/anatomy.ts';
import { flow, reach, type Flow } from '../../src/kit/flow.ts';
import { S, flip, rib, type Box, type Oval } from '../../src/kit/shapes.ts';
import type { Body, Draw } from '../../src/kit/spacing.ts';
import { heavier, type Metrics } from './space.ts';

/**
 * How much further each kind of end opens than a bowl's, at Regular, more at Black, with the aperture and at display size. e's
 * mouth stays half of c's. The ends of an S and of the figures come round nearly plumb before they are cut: they do not answer
 * each other across an axis as c's do, and cut on the slant they would lean, and the letter with them.
 */
const OPENS = {
  bowl: { at: 0, heavy: 0, ap: 0, disp: 0, slab: 0 },
  // An upper end that carries a beak stops sooner, for the beak hangs from it.
  C: { at: 0, heavy: 0, ap: 0, disp: 0, slab: 22 },
  c: { at: 0, heavy: 0, ap: 0, disp: 0, slab: 22 },
  // The italic's c comes further round at its foot.
  cFoot: { at: -11, heavy: 0, ap: 0, disp: 0, slab: 0 },
  e: { at: -13, heavy: 7, ap: 0, disp: 0, slab: 0 },
  s: { at: 0, heavy: 2.6, ap: 1.3, disp: 2.8, slab: 24 },
  // The s comes further round at its foot than at its head.
  sFoot: { at: -8, heavy: 2.6, ap: 1.3, disp: 2.8, slab: 34 },
  // The upper ends of a and G open with weight, for the bar beneath them, which thickens toward them.
  G: { at: 0, heavy: 6, ap: 0, disp: 0, slab: 12 },
  // The heads of a and 2 hang low.
  a: { at: -19, heavy: 10, ap: 0, disp: 0, slab: 30 },
  two: { at: -20, heavy: 5, ap: 0, disp: 0, slab: 0 },
  figure: { at: -9, heavy: 2.6, ap: 0, disp: 1.5, slab: 0 },
};

/**
 * The one aperture: θ, how far off vertical a bowl's outer contour runs where its end is cut,
 * so equal θ shows equal openness on bowls of any proportion. It opens with the aperture and
 * closes with weight. c, C, G, a's shoulder, g's tail and J end at it; e's lower end, s's ends and
 * the figures' (2 3 5 6 9 ?) by their offsets.
 */
export function theta(m: Metrics, kind: keyof typeof OPENS = 'bowl'): number {
  const k = OPENS[kind];
  // Aperture is the sans's: an end that carries a beak stays where the beak needs it.
  const ap = m.slab && k.slab ? 0.8 : m.ap;
  // The slab's e stops lower than the sans's.
  const less = kind === 'e' ? 2 * m.slab : 0;
  return 34 + k.at + less + (5.3 + k.ap) * ap + k.disp * m.display + k.slab * m.slab - (3.65 - k.heavy + 1.4 * ap) * m.heavy;
}

/**
 * The one neck: the narrowest ink a joint keeps between its counter and the outside, for a
 * stem `stem` wide (by default the face's). An arch's where a curve springs over a crown (n m
 * h u, r's arm); a bowl's where a bowl runs into its stem (b d p q g, a's foot, the figures'
 * bowls); a leg's where a straight leg leaves another stroke (k's). A joint is drawn to it by
 * fitting what it can move, never by a rib width.
 */
export const neck = (m: Pick<Metrics, 'stem' | 'archNeck' | 'bowlNeck' | 'legNeck'>, kind: 'arch' | 'bowl' | 'leg', stem = m.stem) =>
  ((kind === 'arch' ? m.archNeck : kind === 'bowl' ? m.bowlNeck : m.legNeck) * stem) / m.stem;

/**
 * Where a shoulder leaves its leg, in x-heights: halfway, as the o's side turns. With the handles in `drawArch` the
 * shoulder is a quarter of the o: as high (236 against 240 at Regular) and as full (0.710 of the way to its corner).
 */
export const LEG = 0.5;

/** What an arch is drawn from: a face's metrics, or those `resolve` is still choosing n's spring from. */
type ArchMetrics = Pick<Metrics, 'stem' | 'counter' | 'crotch' | 'xh' | 'o' | 'thin' | 'heavy' | 'archNeck' | 'bowlNeck' | 'legNeck' | 't' | 'ti' | 'stress' | 'term'>;

/**
 * Where a curve leaves a stem whose inner edge is xe, by default at the crotch, from a stem
 * `stem` wide (by default the face's) with a spring `join` wide (by default n's). Light, both
 * sides rise together; heavy, the outside leans into the turn sooner.
 */
export function spring(m: Pick<Metrics, 'stem' | 'crotch' | 'join'>, xe: number, y = m.crotch, o: { stem?: number; join?: number } = {}): Rib {
  return kit.spring({ join: o.join ?? m.join }, xe, y, { lean: 88 - (8 * ((o.stem ?? m.stem) - 20)) / 170, inner: 88, rise: 0.22 });
}

function drawArch(m: ArchMetrics, x0: number, xr: number, leg: number, legTop: number, join: number): Stroke {
  const xe = x0 + m.stem;
  const w = xr - xe;
  const top = m.xh + m.o;
  const thin = m.thin + 6 * m.heavy;
  const out = spring({ ...m, join }, xe);
  // The face's own tension reaches the arches too: tauter bowls stand beside tauter shoulders.
  const more = (m.t - 0.645) * 0.9;
  // Each side leaves the straight so slowly that no seam shows: at the crown its handle runs almost to the corner, so
  // the curve is still nearly straight where it comes to the leg, and gathers its turn in the shoulder.
  const crownOut = xe + w * 0.5 + m.stem * 0.16 + 20 * m.heavy;
  const crownIn = xe + w * (0.5 + 0.02 * m.heavy);
  return {
    role: 'arch',
    ribs: [
      { ...out, r: S(xe - 0.5, m.crotch - m.xh * 0.05, 90, 0.72 + more) },
      { l: S(crownOut, top, 0, 0.66, m.t), r: S(crownIn, top - thin, 0, 0.66, 0.66) },
      // Inside, every arch turns from the same height, so m's two counters are a pair.
      { l: S(xr + leg, legTop, 270, undefined, 0.64), r: S(xr, m.xh * LEG, 270, undefined, 0.68), line: true },
      rib(xr + leg / 2, 0, 270, leg, { joint: 'free', terminal: 'stem' }),
    ],
  };
}

/** Where an arch springs from, for its neck: a stem from x0, or the leg and shoulder of the arch `beside` it (m's second). */
export interface ArchFrom {
  leg?: number;
  legTop?: number;
  beside?: Stroke;
}

/**
 * The spring's width at which the arch from the stem at x0 over to a stem at xr keeps the
 * arch's neck. Each arch is fitted on its own, n's and m's alike; `resolve` keeps n's as `join`,
 * for what springs without an arch of its own to fit.
 */
export function archJoin(m: ArchMetrics, x0: number, xr: number, o: ArchFrom = {}): number {
  const xe = x0 + m.stem;
  const edge = o.beside ? kit.archEdge(o.beside) : [{ x: xe, y: 0 }, { x: xe, y: m.xh }];
  const target = neck(m, 'arch');
  // Cap join strictly inside the stem (<= 0.92 stem) so Thin hairlines never poke a barb out the back.
  const hi = Math.min(o.leg ?? m.stem, m.stem) * 0.92;
  return kit.fit(target, target * 0.25, hi, (join) => kit.archNeck(drawArch(m, x0, xr, o.leg ?? m.stem, o.legTop ?? m.xh * LEG, join), edge));
}

/**
 * A bowl from x0 run into a stem whose left edge is xs, overshooting the x-height, drawn to the
 * bowl's neck: how far its outer contour runs into the stem, and how far past the stem's edge
 * its crowns are centred, together, so the joint thins with weight as the rule says. The @
 * draws its a smaller: its own x-height, stem, side and thin.
 */
export function bowlRight(m: Metrics, x0: number, xs: number, o: { xh?: number; y0?: number; stem?: number; side?: number; thin?: number } = {}): Stroke {
  const xh = o.xh ?? m.xh;
  const y0 = o.y0 ?? -m.o;
  const stem = o.stem ?? m.stem;
  const draw = (k: number) =>
    kit.bowlRight(m, { x0, xs, side: o.side ?? m.bowl, thin: o.thin ?? m.thin, y0, y1: xh + m.o, cy: (y0 + xh + m.o) / 2, deep: xs + stem * k, reach: stem * k * 0.6 });
  return draw(kit.fit(neck(m, 'bowl', stem), 0.05, 1.5, (k) => kit.bowlNeck(draw(k), xs, xh + m.o + stem)));
}

/** A bowl on a stem (D, B, P, R): its turn 0.58 round, its counter's turn 0.92 of its half-height, unless given. */
export function plate(m: Metrics, xStem: number, y0: number, y1: number, x1: number, thin: number, side: number, round = 0.58, inner = 0.92): Stroke {
  // At Thin the counter turns where the outside does, or the hairline would thin round its shoulder.
  const half = (y1 - y0) / 2;
  const along = (Math.min((x1 - xStem) * round, half) - side) / (half - thin);
  return kit.plate(m, xStem, y0, y1, x1, thin, side, round, inner + (along - inner) * m.light);
}

/**
 * How round a bowl end's corners are, its left and its right: a little less than the axis asks. A level cut is only as
 * long as the bowl's side, and at Black, where grade thins it, a full round leaves too little of it for a font to
 * interpolate without folding. The inner corner gives way less as the weight rises, and least at the head of an a, for the side it
 * rounds into gets shorter: held back only by what is left of that side, it would round in jumps from one weight to the next.
 */
const endRound = (m: Metrics, innerLeft: boolean, kind: keyof typeof OPENS = 'bowl'): [number, number] => {
  const inner = m.round * ((kind === 'a' ? 0.7 : 0.85) - (kind === 'a' ? 0.4 : 0.45) * m.heavy);
  const outer = m.round * 0.85;
  return innerLeft ? [inner, outer] : [outer, inner];
};

/** The pen for an end of this kind. One that carries a beak turns its cut plumb as the serif comes out, so that the beak stands flush on it. */
const penFor = (m: Metrics, kind: keyof typeof OPENS = 'bowl'): Metrics =>
  OPENS[kind].slab && m.slab ? { ...m, term: 90 / theta(m, kind) } : m;

/**
 * An end cut plumb for a beak: its inner side runs as its outer does. Left to turn on, it would run along the cut itself, and grade,
 * which moves an end along its cut, would throw the corner far off. It is a little shorter than the kit's, for the beak covers it.
 */
const ready = (m: Metrics, r: Rib, innerLeft: boolean): Rib => {
  if (!m.slab) return r;
  const [inner, outer] = innerLeft ? [r.l, r.r] : [r.r, r.l];
  const moved = { ...inner, x: outer.x, y: outer.y + (inner.y - outer.y) * 0.8, a: outer.a };
  return innerLeft ? { ...r, l: moved } : { ...r, r: moved };
};

/** A bowl's end at its θ (the kit's `end`), its corners rounded by `endRound`. */
export function bowlEnd(m: Metrics, inner: Oval, outer: Oval, o: kit.EndAt & { kind?: keyof typeof OPENS }): Rib {
  const end = kit.end(penFor(m, o.kind), inner, outer, theta(m, o.kind), o);
  return { ...(OPENS[o.kind ?? 'bowl'].slab ? ready(m, end, o.innerLeft) : end), round: endRound(m, o.innerLeft, o.kind) };
}

/** A stroke whose free curve ends are bowl ends, rounded as `bowlEnd` rounds them: its first turns left, and so does its last unless it is an S's. */
const rounded = (m: Metrics, s: Stroke, lastLeft = true): Stroke => ({
  ...s,
  ribs: s.ribs.map((r, i) => (r.joint === 'free' && r.terminal === 'curve' ? { ...r, round: endRound(m, i === 0 || lastLeft) } : r)),
});

/** A stroke with its curves solved (src/kit/flow.ts); at Thin its two sides move as one, so a hairline keeps its width. */
export const fair = (m: Metrics, s: Stroke, o: Flow = {}): Stroke => flow(s, { together: m.light, ...o });

/** A closed bowl from its outer box and its counter's, its curves faired. */
export const loop = (m: Metrics, outer: Box, inner: Box): Stroke => fair(m, kit.loop(m, outer, inner));

/**
 * A small bowl's tension (3, 5, 6, 8, 9, ß, §): rounder than the 0's. A curve half as tall at the 0's tension reads as a box
 * with its corners off.
 */
export const small = (m: Metrics) => ({ t: m.t - 0.05, ti: m.ti - 0.045 });

/**
 * Several drawings of the same strokes as one, each by its share. A point goes straight from one to the next, and so does the
 * length of its handles, as in a font. A tension would not: it is a share of a distance that changes on the way.
 */
export function blend(drawings: readonly (readonly [Stroke[], share: number])[]): Stroke[] {
  if (drawings.length === 1) return drawings[0][0];
  const sum = (of: (strokes: Stroke[]) => number) => drawings.reduce((n, [strokes, share]) => n + of(strokes) * share, 0);
  return drawings[0][0].map((s, i) => {
    const n = s.ribs.length;
    const sides = (which: 'l' | 'r'): Side[] => {
      const placed = s.ribs.map((_, j): Side => {
        const at = (k: 'x' | 'y' | 'a') => sum((strokes) => strokes[i].ribs[j][which][k]);
        return { x: at('x'), y: at('y'), a: at('a') };
      });
      const tension = (j: number, k: 'tin' | 'tout'): number => {
        const [from, to] = k === 'tout' ? [j, (j + 1) % n] : [(j + n - 1) % n, j];
        const full = (at: readonly Side[]) => reach(at[from], at[to])[k === 'tout' ? 0 : 1];
        const long = sum((strokes) => { const q = strokes[i]; return (q.ribs[j][which][k] ?? q.t ?? 0.6) * full(q.ribs.map((r) => r[which])); });
        return long / (full(placed) || 1);
      };
      // The handle itself, as each drawing has it: `into` a point along its own direction, or `onto` the next.
      const handle = (j: number, k: 'tin' | 'tout'): Point => {
        const [from, to] = k === 'tout' ? [j, (j + 1) % n] : [(j + n - 1) % n, j];
        const step = (strokes: Stroke[]) => {
          const q = strokes[i];
          const r = q.ribs.map((x) => x[which]);
          const own = r[j][k === 'tout' ? 'onto' : 'into'];
          if (own) return own;
          const long = (r[j][k] ?? q.t ?? 0.6) * reach(r[from], r[to])[k === 'tout' ? 0 : 1];
          return { x: Math.cos((r[j].a * Math.PI) / 180) * long, y: Math.sin((r[j].a * Math.PI) / 180) * long };
        };
        return { x: sum((strokes) => step(strokes).x), y: sum((strokes) => step(strokes).y) };
      };
      return placed.map((p, j) => ({ ...p, tin: tension(j, 'tin'), tout: tension(j, 'tout'), into: handle(j, 'tin'), onto: handle(j, 'tout') }));
    };
    const round = (r: Rib, j: number): Pick<Rib, 'round'> => {
      const now = r.round;
      if (now === undefined) return {};
      const one = (k: 0 | 1) => sum((strokes) => { const v = strokes[i].ribs[j].round!; return typeof v === 'number' ? v : v[k]; });
      return { round: typeof now === 'number' ? one(0) : [one(0), one(1)] };
    };
    const [l, r] = [sides('l'), sides('r')];
    return { ...s, ribs: s.ribs.map((q, j) => ({ ...q, ...round(q, j), l: l[j], r: r[j] })) };
  });
}

/**
 * A drawing solved at the levels a font has masters at, and run straight between them, as the font runs it. A letter of many
 * joints finds a slightly different answer at every weight, size, aperture and contrast, and no font could follow it from one
 * to the next. Every glyph is drawn so (glyphs.ts).
 */
export const settled = (draw: Draw<Metrics>): Draw<Metrics> => (m, x0) => {
  const places = m.corners();
  if (places.length === 1) return draw(m, x0);
  const drawn = places.map(([k, share]) => [draw(k, x0), share] as const);
  return { strokes: blend(drawn.map(([body, share]) => [body.strokes, share])), x1: drawn.reduce((n, [body, share]) => n + body.x1 * share, 0) };
};

/**
 * A drawing with its skeleton stretched `kx` wide from its left edge and `ky` tall from the line, then raised by `up`. Its strokes keep
 * their thickness, so a letter can be set to a width and a height without getting lighter or darker. A dot only moves.
 */
export const stretched = (body: Body, x0: number, kx: number, ky = 1, up = 0): Body => {
  if (kx === 1 && ky === 1 && up === 0) return body;
  const X = (x: number) => x0 + (x - x0) * kx;
  const Y = (y: number) => y * ky + up;
  const turn = (a: number) => {
    const [c, s] = [Math.cos((a * Math.PI) / 180) * kx, Math.sin((a * Math.PI) / 180) * ky];
    const b = (Math.atan2(s, c) * 180) / Math.PI;
    return b + 360 * Math.round((a - b) / 360);
  };
  const strokes = body.strokes.map((s): Stroke => {
    if (s.role === 'dot') {
      const at = s.ribs.flatMap((r) => [r.l, r.r]);
      const mid = (v: number[]) => (Math.min(...v) + Math.max(...v)) / 2;
      const [cx, cy] = [mid(at.map((q) => q.x)), mid(at.map((q) => q.y))];
      const [dx, dy] = [X(cx) - cx, Y(cy) - cy];
      return { ...s, ribs: s.ribs.map((r) => ({ ...r, l: { ...r.l, x: r.l.x + dx, y: r.l.y + dy }, r: { ...r.r, x: r.r.x + dx, y: r.r.y + dy } })) };
    }
    return {
      ...s,
      ribs: s.ribs.map((r) => {
        const [cx, cy] = [r.stands ?? (r.l.x + r.r.x) / 2, (r.l.y + r.r.y) / 2];
        const by = (v: { x: number; y: number }) => ({ x: v.x * kx, y: v.y * ky });
        const go = (q: Side): Side => ({ ...q, x: q.x - cx + X(cx), y: q.y - cy + Y(cy), a: turn(q.a), ...(q.into ? { into: by(q.into) } : {}), ...(q.onto ? { onto: by(q.onto) } : {}) });
        return { ...r, l: go(r.l), r: go(r.r) };
      }),
    };
  });
  return { strokes, x1: X(body.x1) };
};

/** The strokes of one letter where `n` strokes of another stand before them in a glyph: what they meet is counted on by as many. */
export const after = (n: number, strokes: Stroke[]): Stroke[] =>
  strokes.map((s) => ({ ...s, ribs: s.ribs.map((r) => (r.meets === undefined ? r : { ...r, meets: r.meets + n })) }));

/** An o opened on the right, both ends at θ: cut level, the same height above and below the middle, so plumb with each other. */
export function openRound(m: Metrics, box: Box, side: number, top: number, up: keyof typeof OPENS = 'C'): Stroke {
  // The serif's shoulders are a pen's, rounder than the sans's.
  const plain = kit.openRound(m.flare ? { ...m, t: m.t - 0.06, ti: m.ti - 0.06 } : m, box, side, top, theta(m, up), theta(m, up === 'c' && m.italic ? 'cFoot' : 'bowl'));
  if (m.flare) {
    // The serif's rounds end below in a hair and above in a ball (c), or run into a blade at both (C, and a G above).
    const [w, R] = [box.x1 - box.x0, ballR(m, 1.05)];
    const [cx, cy] = [box.x1 - R - w * 0.03, box.y1 - R * 2.28];
    const blade = { x: box.x1 - w * (up === 'G' ? 0.13 : 0.07), y: box.y1 - 62 };
    const first = up === 'c' ? bulb(S(cx - R, cy, 106, 0.6), S(cx + R, cy, 90, 0.6)) : bladed(blade.x, blade.y, blade.y - 108 - 30 * m.heavy, 142, true);
    const last = up === 'c' ? hairEnd(m, box.x1, m.xh * (0.225 + 0.05 * m.italic)) : { l: S(box.x1 - w * 0.008, 62 + 114 + 30 * m.heavy - m.o, 64, 0.5), r: S(box.x1 - w * 0.008, 62 - m.o, 38, 0.5), joint: 'free', terminal: 'curve', round: 0 } as const;
    const crown = plain.ribs[1];
    const on = (q: Side): Side => ({ ...q, x: q.x + w * 0.045 });
    return fair(m, { ...plain, ribs: [first, { ...crown, l: on(crown.l), r: on(crown.r) }, ...plain.ribs.slice(2, -1), last] });
  }
  if (!m.slab) return fair(m, rounded(m, plain));
  // An end that carries a beak runs on nearly level from the crown, out over the lower end, and is cut plumb.
  const foot = plain.ribs.at(-1)!;
  const wide = box.x1 - box.x0;
  // A G has no lower end to stand over: its stem comes further.
  const [x, y] = [foot.r.x - wide * (0.012 + 0.055 * m.heavy - (up === 'G' ? 0.065 : 0)), box.y1 - 30];
  const crown = plain.ribs[1];
  const on = (q: Side): Side => ({ ...q, x: q.x + wide * 0.05 });
  const head: Rib = { l: S(x, y - top * 0.9, 158, 0.5), r: S(x, y, 156, 0.5), joint: 'free', terminal: 'curve', round: [0, 0] };
  return fair(m, rounded(m, { ...plain, ribs: [head, { ...crown, l: on(crown.l), r: on(crown.r) }, ...plain.ribs.slice(2)] }));
}

/** The S's spine in a box, both ends at s's θ. */
export function serpentine(
  m: Metrics,
  box: Box,
  side: number,
  thin: number,
  spineW: number,
  o: Partial<kit.Serpentine> = {},
): Stroke {
  const drawn = kit.serpentine(penFor(m, 's'), box, side, thin, spineW, theta(m, 's'), theta(m, 'sFoot'), {
    spine: o.spine ?? 13 - 3 * m.heavy,
    waist: o.waist ?? 0.522 - 0.005 * m.heavy,
    upper: o.upper ?? 0.925,
    upperSide: o.upperSide ?? 0.96 - 0.09 * m.italic,
    together: m.light,
  });
  if (m.flare) {
    const [w, lower] = [box.x1 - box.x0, box.y1 < 600];
    const [top, foot] = [lower ? 34 : 62, lower ? 32 : 56];
    const [deep, base] = [(lower ? 66 : 84) + 26 * m.heavy, (lower ? 84 : 96) + 26 * m.heavy];
    const [x1, x0] = [box.x0 + w * (lower ? 0.878 : 0.876), box.x0 + 4];
    if (m.italic && lower) {
      // The italic's s ends in balls.
      const R = ballR(m, 1.02);
      const [cu, cl, dy] = [box.x1 - R - w * 0.06, box.x0 + R, R * 1.95];
      const round = [bulb(S(cu - R, box.y1 - dy, 104, 0.6), S(cu + R, box.y1 - dy, 90, 0.6)), ...drawn.ribs.slice(1, -1), bulb(S(cl - R, box.y0 + dy, 90, 0.6), S(cl + R, box.y0 + dy, 76, 0.6))];
      return fair(m, { ...drawn, ribs: round }, { hold: 3, free: { 3: [0, 3] } });
    }
    const ribs = [bladed(x1, box.y1 - top, box.y1 - top - deep, 146, true), ...drawn.ribs.slice(1, -1), bladed(x0, box.y0 + foot, box.y0 + foot + base, 146, false)];
    return fair(m, { ...drawn, ribs }, { hold: 3, free: { 3: [0, 3] } });
  }
  if (!m.slab) return rounded(m, drawn, false);
  const last = drawn.ribs.length - 1;
  const ribs = drawn.ribs.map((r, i) => (i === 0 ? ready(m, r, true) : i === last ? ready(m, r, false) : r));
  return rounded(m, fair(m, { ...drawn, ribs }, { hold: 4 }), false);
}

/** The n's ink, stem to stem: what a lowercase letter's width is a share of, at every weight. */
export const nWidth = (m: Metrics) => 2 * m.stem + m.counter;

/** Body of a diagonal letter: wider than the n, widening further with weight, where diagonals close up. */
export const diagBody = (m: Metrics, k: number) => nWidth(m) * k + 50 - m.stem * 0.12;

/**
 * A diagonal's width: `k` of the stem and a little more as the weight rises to Regular; heavier,
 * lighter again, by 0.08 of a stem at Black (v's 0.93 of the stem there, 0.86 at its middle once
 * it thins toward its point, as Geist's 0.91 and SF's 0.89), where diagonals pile their ink into
 * points and crossings.
 */
export const diagW = (m: Metrics, k: number) => m.stem * (k + (m.stem / 190) * 0.08) - 0.08 * m.heavy * m.black.stem;

/**
 * How much a diagonal of width `k` thins toward a point it shares with another (v w y, A V W Y M),
 * or where it crosses another (x X), as a share of its width there: nothing at Regular and below, 0.18 at Black, between Geist's
 * (0.14) and SF's (0.28), so the white between two diagonals runs on into their point instead of
 * clotting there. A share of the width at Black, so the corner it moves runs linearly in weight.
 */
export const pointThin = (m: Metrics, k: number) => (0.18 * m.heavy * diagW(m.black, k)) / diagW(m, k);

/**
 * A diagonal whose end `end` (0, its first rib, or 1, its last) is a point it shares with another
 * diagonal, thinned there by `share` of its cut on its inner side, its outer corner held, so its
 * outer edge does not move. Of the cut's two corners the inner is the one further across from the
 * diagonal's other end: the side that faces the other diagonal.
 */
export function toPoint(s: Stroke, end: 0 | 1, share: number): Stroke {
  const i = end === 0 ? 0 : s.ribs.length - 1;
  const far = s.ribs[end === 0 ? s.ribs.length - 1 : 0];
  const across = (far.l.x + far.r.x) / 2;
  const r = s.ribs[i];
  const lInner = Math.abs(r.l.x - across) > Math.abs(r.r.x - across);
  const [inner, outer] = lInner ? [r.l, r.r] : [r.r, r.l];
  const moved = { ...inner, x: inner.x + (outer.x - inner.x) * share, y: inner.y + (outer.y - inner.y) * share };
  const ribs = [...s.ribs];
  ribs[i] = lInner ? { ...r, l: moved } : { ...r, r: moved };
  return { ...s, ribs };
}

/**
 * A straight diagonal `w` wide, two ribs, that crosses another at height `y` (x, X): a rib there
 * `share` of its width narrower, both sides alike, so the white of the four notches runs on into
 * the crossing as it does into a point, instead of a blot gathering there.
 */
export function crossing(s: Stroke, y: number, w: number, share: number): Stroke {
  const [a, b] = s.ribs;
  const p = { x: (a.l.x + a.r.x) / 2, y: (a.l.y + a.r.y) / 2 };
  const q = { x: (b.l.x + b.r.x) / 2, y: (b.l.y + b.r.y) / 2 };
  const t = (y - p.y) / (q.y - p.y);
  const deg = (Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI;
  return { ...s, ribs: [{ ...a, line: true }, rib(p.x + (q.x - p.x) * t, y, deg, w * (1 - share), { line: true }), b] };
}

/**
 * Where a limb leaves its stem in the roman: high up, on a slant, as a pen pulls it, and not along the stem's side. `y` is where its
 * underside parts from the stem's edge and `gap` how much higher its upper side does; `slant` is the way it goes, in degrees.
 */
/** In the italic it leaves lower, and climbs more steeply. */
export const parting = (m: Metrics) => (m.italic ? {
  y: m.xh * (0.585 + 0.03 * m.light - 0.035 * m.heavy - 0.012 * m.flare),
  gap: m.thin * (1.46 + 0.4 * m.light - 0.12 * m.heavy + 0.55 * m.flare),
  slant: 56,
} : {
  y: m.xh * (0.712 + 0.05 * m.light - 0.04 * m.heavy + 0.058 * m.flare),
  gap: m.thin * (0.88 + 0.5 * m.light - 0.06 * m.heavy + 0.1 * m.flare),
  slant: 43,
});

/** The start of a limb on a stem whose inner edge is xe: its upper side begins inside the stem and is already on its way at the edge. */
function part(m: Metrics, xe: number, s: number): Rib {
  const { y, gap, slant } = parting(m);
  const back = s * 0.5;
  return { l: S(xe - back, y + gap - back * Math.tan((slant * Math.PI) / 180), slant, 0.4), r: S(xe - 0.5, y, slant + 3, 0.4), round: 0, joint: 'spring' };
}

/** The roman's arch: out of the stem at x0 on a slant, over a crown right of the middle, round a square shoulder into a leg at xr. */
export function limb(m: Metrics, x0: number, xr: number, leg = m.stem, s = m.stem): Stroke {
  const [xe, x1, top] = [x0 + s, xr + leg, m.xh + m.o];
  const crown = m.thin * (m.flare ? 1.34 : 1);
  const turn = m.xh * (0.7 + 0.02 * m.heavy);
  return fair(m, {
    role: 'arch',
    ribs: [
      part(m, xe, s),
      { l: S(x0 + (x1 - x0) * (0.63 - 0.05 * m.light + 0.02 * m.heavy), top, 0, 0.62), r: S(xe + (xr - xe) * (0.62 - 0.03 * m.light), top - crown, 0, 0.62) },
      { l: S(x1, turn, 270, undefined, 0.68), r: S(xr, turn - m.xh * (0.02 + 0.07 * m.heavy), 270, undefined, 0.7), line: true },
      rib(xr + leg / 2, 0, 270, leg, { joint: 'free', terminal: 'stem' }),
    ],
  }, { hold: 2 });
}

/** The roman's bowl on a stem at x0, out to x1: it leaves as an arch does, goes round, and comes home low and nearly level. */
export function belled(m: Metrics, x0: number, x1: number): Stroke {
  const [s, xe, top] = [m.stem, x0 + m.stem, m.xh + m.o];
  const xi = x1 - m.bowl;
  const [w, wi] = [x1 - x0, xi - xe];
  const mid = m.xh * 0.51;
  const home = m.xh * (0.19 - 0.06 * m.light + 0.07 * m.heavy - 0.055 * m.flare);
  const crown = m.thin * (m.flare ? 1.34 : 1);
  return fair(m, {
    role: 'bowl',
    ribs: [
      { ...part(m, xe, s), meets: 0 },
      { l: S(x0 + w * (0.565 - 0.03 * m.light + 0.05 * m.heavy), top, 0, 0.62), r: S(xe + wi * (0.54 - 0.04 * m.heavy), top - crown, 0, 0.62) },
      { l: S(x1, mid, 270, 0.64), r: S(xi, mid, 270, 0.66) },
      { l: S(x0 + w * (0.475 - 0.04 * m.light + 0.05 * m.heavy), -m.o, 180, 0.62), r: S(xe + wi * 0.42, m.thin * (m.flare ? 1.2 : 0.88) - m.o, 180, 0.62) },
      { l: S(xe - s * 0.4, m.xh * 0.075, 152, 0.5), r: S(xe - 0.5, home, 150, 0.5), round: 0, joint: 'spring', meets: 0 },
    ],
  }, { hold: 2 });
}

/** A stem a limb leaves: past the joint its corner on that side is drawn in, at its head or its foot, so the two part cleanly. */
export function parted(m: Metrics, x: number, y0: number, y1: number, at: 'head' | 'foot', side: 'l' | 'r', from: number, k = 1): Stroke {
  const s = m.stem;
  const cut = s * (0.24 - 0.06 * m.heavy) * k;
  const end = (y: number, narrow: boolean, last: boolean): Rib => ({
    l: S(x + (narrow && side === 'l' ? cut : 0), y, 90),
    r: S(x + s - (narrow && side === 'r' ? cut : 0), y, 90),
    ...(last ? {} : { line: true }),
    joint: 'free', terminal: 'stem',
  });
  return { role: 'stem', fair: false, ribs: [end(y0, at === 'foot', false), rib(x + s / 2, from, 90, s, { line: true }), end(y1, at === 'head', true)] };
}

/**
 * r's arm: the n's own arch, from the stem at x0, cut off a little past its crown where it has begun to come round again. Its
 * outside is the same curve point for point, so an r beside an n has the same shoulder, and nothing of it runs straight. Its
 * underside falls as gently as that, however narrow the n's counter: followed round, it would hook down like a beak at Black.
 * The cut leans back a fifth of the stroke's thickness, nearly square to it.
 */
export function arm(m: Metrics, x0: number): Stroke {
  const [foot, crown, leg] = limb(m, x0, x0 + m.stem + m.counter).ribs;
  if (m.flare) {
    // The serif's goes over and swells into a ball that hangs from it.
    const [xe, top, R] = [x0 + m.stem, m.xh + m.o, ballR(m, 1.17 - 0.17 * m.italic)];
    if (m.italic) {
      // The italic's swells as it climbs, and the ball lies close under its crown.
      const [cx, cy] = [xe + 99 + R, top - R * 1.74];
      return { role: 'arch', fair: false, ribs: [foot, { l: S(cx - 23, top, 0, 0.58), r: S(cx - R * 1.48, top - R * 2.24, 22, 0.5) }, bulb(S(cx + R, cy + R * 0.24, 268, 0.6), S(cx - R, cy - R * 0.28, 22, 0.5))] };
    }
    const [cx, cy] = [xe + 104 + R, top - R * 1.52];
    return { role: 'arch', ribs: [foot, { l: S(xe + 88 + R, top, 0, 0.6), r: S(xe + 46 + R * 0.8, top - m.thin * 1.7, 0, 0.6) }, bulb(S(cx + R, cy, 270, 0.6), S(cx - R, cy, 292, 0.6))] };
  }
  const [l, lEnd] = through(crown.l, leg.l, 0.13);
  const x = lEnd.x - (m.slab ? 0 : m.thin * 0.2);
  const fall = (crown.l.y - lEnd.y) * 1.6;
  const under = S(x, crown.r.y - fall, (-Math.atan((2 * fall) / (x - crown.r.x)) * 180) / Math.PI, 0.6);
  return { role: 'arch', ribs: [foot, { ...crown, l, r: { ...crown.r, tout: 0.6 } }, { l: lEnd, r: under, joint: 'free', terminal: 'curve' }] };
}

/**
 * How far a bent pipe's outside turns, at a scale (by default the x-height):
 * its stem runs straight to this height above the stub's foot. Heavier, the turn widens by
 * half the added stem, so the pipe keeps its bend; its inside turns this less the stub's
 * thickness, so both sides start turning at one height, the inside about a third of a stem
 * round at Regular, and the turn reads as one bend in a pipe of even width.
 */
export const bend = (m: Metrics, height = m.xh, stem = m.stem) => height * (0.18 - 0.025 * m.light) + stem * 0.5;

/** How far a descending stub runs past its stem's inner edge, at a scale: about a stem at Regular, the same in units at every weight. */
export const stub = (m: Metrics, height = m.xh) => height * 0.175;

/**
 * A bent pipe: a stem from `top` down to a level stub whose foot is `base`, turning right (t)
 * or, mirrored, left (j); f is it turned over. `xs` is the stem's left edge; the stub is
 * cut plumb `reach` past the stem's inner edge, by default `stub`. The stub is a thin thick,
 * and the turn `bend`'s.
 */
export function pipe(m: Metrics, o: { xs: number; base: number; top: number; reach?: number; turn?: number; left?: boolean; stem?: number; thin?: number; height?: number }): Stroke {
  const s = o.stem ?? m.stem;
  const thin = o.thin ?? m.thin;
  const height = o.height ?? m.xh;
  const xe = o.xs + s;
  const turn = o.turn ?? bend(m, height, s);
  const stroke = kit.hook(m, {
    from: rib(o.xs + s / 2, o.top, 270, s, { joint: 'free', terminal: 'stem' }),
    a: 270,
    outer: { x: o.xs, y: o.base },
    inner: { x: xe, y: o.base + thin },
    reach: [turn, turn - thin],
    end: xe + (o.reach ?? stub(m, height)),
  });
  return o.left ? flip({ strokes: [stroke], advance: 0 }, o.xs + s / 2).strokes[0] : stroke;
}

/** What a length in units is worth in a letter drawn small (the R in ®). */
const scale = (m: Metrics) => m.cap / 692;

/** How thick a stroke is where it runs off along the line. */
export const tailW = (m: Metrics) => (m.flare ? m.thin * 1.16 : heavier(m, (k) => k.thin, 0.8, 0.02));

/** Half as wide as the serif's balls: an a's, and `k` of it. */
export const ballR = (m: Metrics, k = 1) => k * (42 - 18 * m.light + 13 * m.heavy);
/** A curve's end that has swollen to a ball's width, for the ball to close (serifs.ts). */
export const bulb = (l: Side, r: Side): Rib => ({ l, r, joint: 'free', terminal: 'curve', round: 0 });
/** A curve's end in the serif that a blade stands across: plumb at `x`, from `y` on its outer side to `yi` on its inner, which is already on its way up the blade. */
const bladed = (x: number, y: number, yi: number, a: number, innerLeft: boolean): Rib => {
  const [outer, inner] = [S(x, y, a, 0.5), S(x, yi, a - 26, 0.5)];
  return innerLeft ? { l: inner, r: outer, joint: 'free', terminal: 'curve', round: 0 } : { l: outer, r: inner, joint: 'free', terminal: 'curve', round: 0 };
};
/** How wide the serif's pen leaves a curve or a hook: the italic's presses a little harder as it grows heavy. */
export const hairW = (m: Metrics) => Math.max(15, m.thin * (0.72 + 0.4 * m.heavy * m.italic));
/** A curve's lower end in the serif: it runs up to a hair and is cut square to its way. `x` is how far right it comes, `y` how high. */
export const hairEnd = (m: Metrics, x: number, y: number): Rib => {
  const w = hairW(m);
  return { l: S(x - w * 0.8, y + w * 0.62, 57, 0.6), r: S(x, y, 55, 0.6), joint: 'free', terminal: 'curve', round: 0 };
};

/** A corner of a zigzag: the flat it comes to, `l` to `r` at the height `y`; at a free end the stroke's own cut. */
export interface Turn {
  y: number;
  l: number;
  r: number;
}
/**
 * Straight strokes from corner to corner, left to right, each `w[i]` wide across, thick and thin as a level pen leaves them (the serif's v w
 * A V W M). At a corner two share, each runs on inside the other to its middle and only there turns in to the flat, so both keep
 * their width to where they are seen to meet.
 */
export function zigzag(turns: Turn[], w: number[]): Stroke[] {
  const n = w.length;
  const band = w.map((wide, i) => {
    const [a, b] = [turns[i], turns[i + 1]];
    return { a, b, wide, from: i > 0 ? a.r - wide : a.l, to: i < n - 1 ? b.l : b.r - wide };
  });
  // How far along stroke i its side, `off` from its left, comes to the middle of stroke j.
  const meets = (i: number, off: number, j: number): number => {
    const [s, o] = [band[i], band[j]];
    const mid = (y: number) => o.from + o.wide / 2 + ((o.to - o.from) * (y - o.a.y)) / (o.b.y - o.a.y);
    const gap = (t: number) => s.from + off + (s.to - s.from) * t - mid(s.a.y + (s.b.y - s.a.y) * t);
    const [g0, g1] = [gap(0), gap(1)];
    return Math.max(0.03, Math.min(0.97, g0 / (g0 - g1)));
  };
  return band.map((s, i) => {
    const down = s.b.y < s.a.y;
    const a = (Math.atan2(s.b.y - s.a.y, s.to - s.from) * 180) / Math.PI;
    const make = (y: number, l: number, r: number): Rib => ({ l: S(down ? r : l, y, a), r: S(down ? l : r, y, a), line: true });
    const on = (t: number) => make(s.a.y + (s.b.y - s.a.y) * t, s.from + (s.to - s.from) * t, s.from + (s.to - s.from) * t + s.wide);
    const ribs: Rib[] = [i > 0 ? make(s.a.y, s.a.l, s.a.r) : on(0)];
    if (i > 0) ribs.push(on(meets(i, 0, i - 1)));
    if (i < n - 1) ribs.push(on(meets(i, s.wide, i + 1)), make(s.b.y, s.b.l, s.b.r));
    else ribs.push(on(1));
    return { role: 'diagonal', ribs };
  });
}
/** The same strokes as the sans and the slab draw them, with ribs on their straight sides where a zigzag's turn: one stroke runs into the other. */
export const kneed = (s: Stroke, first: boolean, last: boolean): Stroke => {
  const [a, b] = [s.ribs[0], s.ribs.at(-1)!];
  const at = (t: number): Rib => {
    const go = (p: Side, q: Side): Side => ({ ...p, x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t });
    return { l: go(a.l, b.l), r: go(a.r, b.r), line: true };
  };
  return { ...s, ribs: [{ ...a, line: true }, ...(first ? [] : [at(0.14)]), ...(last ? [] : [at(0.86)]), b] };
};
/** The tags of one drawing on another of the same strokes. */
export const tagged = (drawn: Stroke[], as: Stroke[]): Stroke[] =>
  drawn.map((s, i) => ({
    ...as[i],
    ribs: s.ribs.map((r, j) => {
      const { joint, terminal, meets } = as[i].ribs[j];
      return { ...r, round: 0, ...(joint ? { joint } : {}), ...(terminal ? { terminal } : {}), ...(meets === undefined ? {} : { meets }) };
    }),
  }));
/** A zigzag's flat at a corner between strokes the widest of which is `w` across. */
export const flatW = (m: Metrics, w: number) => w * (0.62 + 0.28 * m.heavy - 0.26 * m.display);

/**
 * How a stroke that has come down leaves the line: it turns under, runs right and lifts a little, and is cut nearly plumb. The
 * l, the a and the legs of k, K and R all leave so, `reach` past `xe`, the edge they turn from.
 */
export function runOff(m: Metrics, xe: number, reach: number, th = tailW(m)): [Rib, Rib] {
  const u = scale(m);
  if (m.flare) {
    const w = hairW(m);
    return [
      { l: S(xe + reach * 0.44, th - m.o, 0), r: S(xe + reach * 0.04, -m.o, 0) },
      { l: S(xe + reach - w * 0.62, 50 * u + w * 0.72, 48), r: S(xe + reach, 50 * u, 46), joint: 'free', terminal: 'curve', round: 0 },
    ];
  }
  return [
    { l: S(xe + reach * 0.46, th - m.o * 0.5, 0), r: S(xe + reach * 0.12, -m.o, 0) },
    { l: S(xe + reach - th * 0.17, th + 3 * u, 11), r: S(xe + reach, 3 * u, 11), joint: 'free', terminal: 'curve' },
  ];
}

/**
 * The same end drawn up into a flat foot: where `runOff` turns, a stem from xs to xe turns a corner and stops, so that the one runs into
 * the other without folding. From the rib at the height `turn` on.
 */
export function planted(xs: number, xe: number, turn: number): [Rib, Rib, Rib] {
  const [down, along] = [{ x: 0, y: -turn / 3 }, { x: (xe - xs) / 3, y: 0 }];
  return [
    { l: S(xe, turn, 270), r: { ...S(xs, turn, 270), onto: down } },
    { l: S(xe, turn * 0.42, 270), r: { ...S(xs, 0, 315), into: down, onto: along } },
    { l: S(xe, turn * 0.16, 270), r: { ...S(xe, 0, 0), into: along }, stands: (xs + xe) / 2, joint: 'free', terminal: 'curve', round: 0 },
  ];
}

/** Where a stem `s` wide from xs begins to turn into `runOff`. */
export const turning = (m: Metrics, xs: number, s: number, th = tailW(m)): Rib => ({ l: S(xs + s, th + 46 * scale(m), 270), r: S(xs, th + 62 * scale(m), 270) });

/**
 * The leg of k, K and R: it leaves level, turns at once into a straight that falls from `a` to `b`, and runs off along the line.
 * `from` is where it leaves, `w` how wide its straight is, and `end` how far right it comes.
 */
export function kick(m: Metrics, from: Rib, o: { a: { x: number; y: number }; b: { x: number; y: number }; w: number; end: number }): Stroke {
  const way = (Math.atan2(o.b.y - o.a.y, o.b.x - o.a.x) * 180) / Math.PI;
  const reach = 92 * scale(m);
  const [under, off] = runOff(m, o.end - reach, reach);
  return fair(m, { role: 'diagonal', ribs: [from, rib(o.a.x, o.a.y, way, o.w, { line: true }), rib(o.b.x, o.b.y, way, o.w), under, off] }, { hold: 1.5, free: { 3: [12 * scale(m), 0] } });
}

/**
 * A stem that comes down past the line and hooks left, cut square to its way (j, J): `xs` its left edge, `reach` how far left of it
 * the hook comes, `bot` how low.
 */
export function hookLeft(m: Metrics, o: { xs: number; s: number; top: number; bot: number; reach: number; th: number }): Stroke {
  const { xs, s, top, bot, reach, th } = o;
  const turn = bot + reach * (1.12 + 0.12 * m.flare);
  if (m.flare) {
    // The serif's thins as it turns and swells again into a ball.
    const R = ballR(m, 1.16);
    const [bx, by] = [xs - reach + R, bot + R * 1.42];
    return {
      role: 'hook',
      fair: false,
      ribs: [
        rib(xs + s / 2, top, 270, s, { line: true, joint: 'free', terminal: 'stem' }),
        { l: S(xs + s, turn, 270, 0.6), r: S(xs, turn - 6, 270, 0.62) },
        { l: S(bx + (xs + s - bx) * 0.4, bot, 180, 0.58), r: S(bx + (xs - bx) * 0.6, bot + th * 1.1, 180, 0.58) },
        bulb(S(bx - R, by, 90, 0.6), S(bx + R, by, 74, 0.6)),
      ],
    };
  }
  return fair(m, {
    role: 'hook',
    ribs: [
      rib(xs + s / 2, top, 270, s, { line: true, joint: 'free', terminal: 'stem' }),
      { l: S(xs + s, turn, 270), r: S(xs, turn - th * 0.3, 270) },
      { l: S(xs - reach * 0.46, bot, 180), r: S(xs - reach * 0.44, bot + th, 180) },
      { l: S(xs - reach, bot + 25, 153), r: S(xs - reach + th * 0.5, bot + 25 + th, 149), joint: 'free', terminal: 'curve' },
    ],
  }, { free: { 2: [reach * 0.08, 0] } });
}

/** A stem that goes up and hooks right over a crown at `top`, cut square to its way (f). */
export function hookOver(m: Metrics, o: { xs: number; foot: Rib; top: number; reach: number; th: number }): Stroke {
  const { xs, foot, top, reach, th } = o;
  const s = m.stem;
  if (m.flare) {
    const R = ballR(m, 1.12);
    const [cx, cy] = [xs + s + reach - R, top - R * 1.42];
    return {
      role: 'hook',
      fair: false,
      ribs: [
        foot,
        { l: S(xs, top - reach * 0.95, 90, 0.6), r: S(xs + s, top - reach * 0.88 - th * 0.25, 90, 0.62) },
        { l: S(xs + s + reach * 0.4, top, 0, 0.58), r: S(xs + s + reach * 0.33, top - th * 1.15, 0, 0.58) },
        bulb(S(cx + R, cy, 270, 0.6), S(cx - R, cy, 286, 0.6)),
      ],
    };
  }
  return fair(m, {
    role: 'hook',
    ribs: [
      foot,
      { l: S(xs, top - reach * 0.95, 90), r: S(xs + s, top - reach * 0.88 - th * 0.25, 90) },
      { l: S(xs + s + reach * 0.42, top, 0), r: S(xs + s + reach * 0.37, top - th, 0) },
      { l: S(xs + s + reach, top - 70, 307), r: S(xs + s + reach - th * 0.86, top - 70 - th * 0.7, 309), joint: 'free', terminal: 'curve' },
    ],
  }, { free: { 2: [reach * 0.08, 0] } });
}

/**
 * A dot w wide and h tall about (cx, cy), round. Its two ends are chords ten units tall that lie on it, for an end of no size
 * would fold; `t` is an arc's handle.
 */
export function disc(cx: number, cy: number, w: number, h = w): Stroke {
  const [u, v, e] = [w / 2, h / 2, 5];
  const lean = Math.asin(e / v);
  const dx = u * Math.cos(lean);
  const a = 90 - (lean * 180) / Math.PI;
  const arc = Math.PI / 2 - lean;
  const t = ((4 / 3) * Math.tan(arc / 4)) / Math.tan(arc / 2);
  const free = { joint: 'free', terminal: 'stem', round: 0 } as const;
  return {
    role: 'dot',
    fair: false,
    evenEnds: true,
    ungraded: true,
    ribs: [
      { l: S(cx - dx, cy + e, a, t), r: S(cx - dx, cy - e, -a, t), ...free },
      { l: S(cx, cy + v, 0, t), r: S(cx, cy - v, 0, t) },
      { l: S(cx + dx, cy + e, -a, t), r: S(cx + dx, cy - e, a, t), ...free },
    ],
  };
}

/** The dot of i and j: round, a third wider than a stem at Regular, and flatter with weight, so that at Black it keeps its room above the x-height. */
export const dotW = (m: Metrics) => m.dotW;
export const dotH = (m: Metrics) => m.dotH;
export const dot = (m: Metrics, cx: number, y0: number): Stroke => disc(cx, y0 + dotH(m) / 2, dotW(m), dotH(m));

/** The point, the dot of . , : ; ! and ?: a circle at every weight. */
export const pointW = (m: Metrics) => m.point;
export const point = (m: Metrics, cx: number, y0: number): Stroke => disc(cx, y0 + m.point / 2 - m.o * 0.5, m.point);

/** The dot of i and j, and the apostrophe's: its top at the ascender, 15 past it at Black. */
export const dotTop = (m: Metrics) => m.dotTop;
