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
 *   arch(m, x0, xr, o?)           the shoulder from the stem at x0 over to a stem at xr, drawn to the neck (n, h, m)
 *   bowlRight(m, x0, xs, o?)      a bowl run into a stem on its right, drawn to the bowl's neck (d, q, g)
 *   footed(m, bowl, xs, y)        a bowl whose foot springs into a stem on its right, drawn to the bowl's neck (a)
 *   plate(m, ...)                 a bowl on a stem, at Renocrypt's roundness (D, B, P, R)
 *   leg(m, o)                     a straight leg leaving a bowl's lower bar, drawn to the leg's neck (R)
 *   openRound(m, box, side, top)  c's round, both ends at θ
 *   serpentine(m, box, ...)       the S, its ends at s's θ
 *   diagBody(m, k), diagW(m, k)   a diagonal letter's body and its strokes' width
 *   pointThin(m, k), toPoint(...) how much a diagonal thins toward a point it shares; the diagonal so thinned
 *   crossing(s, y, w, share)      a diagonal thinned so where it crosses another (x, X)
 *   arm(m, o)                     r's arm: n's shoulder run level to a plumb cut
 *   bend(m, height?, stem?)       how far a bent pipe's outside turns, at a scale
 *   pipe(m, o)                    a stem bent into a level stub, cut plumb (t, f, j)
 *   curl(m, o)                    a stem curled left into c's lower end, mirrored (g, J)
 *   dot(m, cx, y0), point(...)    the i's dot, and the punctuation's square point
 */

import { sidePoints, type Rib, type Stroke } from '../../src/glyph/stroke.ts';
import * as kit from '../../src/kit/anatomy.ts';
import { S, cut, flip, oval, rib, type Box, type Oval } from '../../src/kit/shapes.ts';
import type { Metrics } from './space.ts';

/**
 * How much further each kind of end opens than a bowl's: at Regular, more at Black, where e's
 * bar and s's spine fill their bowls, and for s more with the aperture, so e's mouth stays half
 * of c's and s's two thirds. The 6's end (and the 9's) opens 3° further at Black, where its
 * loop fills the bowl beneath it.
 */
const OPENS = {
  bowl: { at: 0, heavy: 0, ap: 0, disp: 0 },
  e: { at: 3.5, heavy: 3.1, ap: 0, disp: 0 },
  s: { at: 0.35, heavy: 2.6, ap: 1.3, disp: 2.8 },
  loop: { at: 4.5, heavy: 3.5, ap: 0.5, disp: 0 },
};

/**
 * The one aperture: θ, how far off vertical a bowl's outer contour runs where its end is cut,
 * so equal θ shows equal openness on bowls of any proportion. It opens with the aperture and
 * closes with weight. c, C, G, a's shoulder, g's tail, J, 2 3 5 6 9 and ? end at it; e's lower
 * end and s's ends by their offsets, so e opens about half as much as c and s about two thirds,
 * at every aperture and weight.
 */
export function theta(m: Metrics, kind: keyof typeof OPENS = 'bowl'): number {
  const k = OPENS[kind];
  return 9.5 + k.at + (5.3 + k.ap) * m.ap + k.disp * m.display - (3.65 - k.heavy + 1.4 * m.ap) * m.heavy;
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

/** How high an arch's leg runs straight, as a share of the x-height. */
const LEG = 0.57;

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
  // Each side leaves the straight so slowly that no seam shows: at the crown its handle runs almost to the corner, so
  // the curve is still nearly straight where it comes to the leg, and gathers its turn in the shoulder.
  const crownOut = xe + w * 0.5 + m.stem * 0.16 + 20 * m.heavy;
  const crownIn = xe + w * (0.5 + 0.02 * m.heavy);
  return {
    role: 'arch',
    ribs: [
      { ...out, r: S(xe - 0.5, m.crotch - m.xh * 0.05, 90, 0.72) },
      { l: S(crownOut, top, 0, 0.76, m.t), r: S(crownIn, top - thin, 0, 0.76, 0.74) },
      { l: S(xr + leg, legTop, 270, undefined, 0.69), r: S(xr, legTop, 270, undefined, 0.76), line: true },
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

/** The arch from the stem at x0 over to a stem at xr, its leg `leg` wide and straight up to `legTop`, drawn to the arch's neck. */
export function arch(m: ArchMetrics, x0: number, xr: number, o: ArchFrom = {}): Stroke {
  return drawArch(m, x0, xr, o.leg ?? m.stem, o.legTop ?? m.xh * LEG, archJoin(m, x0, xr, o));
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

/**
 * A bowl, drawn counter-clockwise from its top, whose foot springs up into a stem on its right
 * whose left edge is xs, at y (a): the spring's inner point on the edge, its outer point inside
 * the stem and below, as far as keeps the bowl's neck for strokes of a stem `stem` wide.
 */
export function footed(m: Metrics, bowl: Stroke, xs: number, y: number, stem = m.stem): Stroke {
  const draw = (j: number): Stroke => ({
    ...bowl,
    ribs: [...bowl.ribs, { l: S(xs - 0.5, y, 90, 0.7), r: S(xs + j * 0.8, y - j * 0.5, 66 + 20 * m.light, 0.5 + 0.18 * m.light), round: 0, joint: 'spring', meets: 0 }],
  });
  // At most 0.9 of the stem, or a hairline's foot would come out of its far side.
  return draw(kit.fit(neck(m, 'bowl', stem), stem * 0.05, stem * 1.12, (j) => kit.footNeck(draw(j), xs, 0)));
}

/** A bowl on a stem (D, B, P, R): its turn 0.58 round, its counter's turn 0.92 of its half-height, unless given. */
export function plate(m: Metrics, xStem: number, y0: number, y1: number, x1: number, thin: number, side: number, round = 0.58, inner = 0.92): Stroke {
  return kit.plate(m, xStem, y0, y1, x1, thin, side, round, inner);
}

/**
 * A straight leg leaving a bowl's lower bar (R): from inside the bar, whose underside is `y` and
 * whose white beneath runs back to the stem's edge `from`, down at `angle` degrees to a level
 * foot whose right corner is `foot`. It is drawn to the leg's neck for strokes a stem `stem`
 * wide, as k's leg is, by its width where it leaves: the foot is a ninth wider, so the leg
 * tapers by a tenth at most. `bowl` is the stroke it leaves, at index `meets`.
 */
export function leg(m: Metrics, o: { bowl: Stroke; meets: number; y: number; top: number; from: number; foot: number; angle: number; stem: number }): Stroke {
  const target = neck(m, 'leg', o.stem) * (1.12 - 0.08 * m.heavy);
  const w = o.stem * (0.97 - 0.05 * m.heavy);
  const a = -o.angle;
  const sin = Math.sin((o.angle * Math.PI) / 180);
  const xc = o.foot - w / 2 / sin;
  const xt = xc - o.top / Math.tan((o.angle * Math.PI) / 180);
  const draw = (wt: number): Stroke => ({
    role: 'diagonal',
    ribs: [cut(xt, o.top, a, wt, 0, { line: true, joint: 'buried', meets: o.meets }), cut(xc, 0, a, w, 0, { joint: 'free', terminal: 'diagonal' })],
  });
  const outer = sidePoints(o.bowl, 'l').flat();
  return draw(kit.fit(target, w * 0.5, w * 1.2, (wt) => kit.legNeck(draw(wt), o.y, o.from, outer)));
}

/**
 * How round a bowl end's corners are: a little less than the axis asks. A level cut is only as
 * long as the bowl's side, and at Black, where grade thins it, a full round leaves too little of
 * it for a font to interpolate without folding.
 */
const endRound = (m: Metrics) => m.round * 0.85;

/** A bowl's end at its θ (the kit's `end`), its corners rounded by `endRound`. */
export function bowlEnd(m: Metrics, inner: Oval, outer: Oval, o: kit.EndAt & { kind?: keyof typeof OPENS }): Rib {
  return { ...kit.end(m, inner, outer, theta(m, o.kind), o), round: endRound(m) };
}

/** A stroke whose free curve ends are bowl ends, rounded as `bowlEnd` rounds them. */
const rounded = (m: Metrics, s: Stroke): Stroke => ({ ...s, ribs: s.ribs.map((r) => (r.joint === 'free' && r.terminal === 'curve' ? { ...r, round: endRound(m) } : r)) });

/** An o opened on the right, both ends at θ: cut level, the same height above and below the middle, so plumb with each other. */
export function openRound(m: Metrics, box: Box, side: number, top: number): Stroke {
  return rounded(m, kit.openRound(m, box, side, top, theta(m), theta(m)));
}

/** The S's spine in a box, both ends at s's θ: soft neo-grotesque slant, balanced waist and full upper bowl for dead-plumb stance. */
export function serpentine(
  m: Metrics,
  box: Box,
  side: number,
  thin: number,
  spineW: number,
  o: Partial<kit.Serpentine> = {},
): Stroke {
  return rounded(
    m,
    kit.serpentine(m, box, side, thin, spineW, theta(m, 's'), theta(m, 's'), {
      spine: o.spine ?? 16 - 3 * m.heavy,
      waist: o.waist ?? 0.515 - 0.005 * m.heavy,
      upper: o.upper ?? 0.94,
      upperSide: o.upperSide ?? 0.96,
    }),
  );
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
 * r's arm: n's shoulder, leaving the stem by the spring on its edge `xe` at height `y`, over a
 * crown at `top` (the counter's at `crown`, the outer a little ahead), then run level to a
 * plumb cut at `xEnd`, its top flat at `top` and 1.15 thin tall. The arm never falls at the
 * cut, and never rises: its level run is a straight span, so the cut is square to it at
 * every aperture. Its spring is fitted to the arch's neck, as n's is.
 */
export function arm(m: Metrics, o: { xe: number; top: number; y: number; crown: number; xEnd: number; meets: number }): Stroke {
  const s = m.stem;
  const wEnd = m.thin * 1.08;
  // Both sides come level so slowly that where the curve ends and the straight begins cannot be seen, as an arch's do.
  const draw = (join: number): Stroke => ({
    role: 'arch',
    ribs: [
      { ...spring(m, o.xe, o.y, { join }), r: S(o.xe - 0.5, o.y - m.xh * 0.05, 90, 0.7), meets: o.meets },
      { l: S(o.crown + s * (0.1 + 0.2 * m.heavy), o.top, 0, 0.55, 0.74), r: S(o.crown, o.top - wEnd, 0, 0.5, 0.74), line: true },
      { l: S(o.xEnd, o.top, 0), r: S(o.xEnd, o.top - wEnd, 0), joint: 'free', terminal: 'curve' },
    ],
  });
  const target = neck(m, 'arch');
  const edge = [{ x: o.xe, y: 0 }, { x: o.xe, y: m.xh }];
  return draw(kit.fit(target, target * 0.25, s * 0.92, (join) => kit.archNeck(draw(join), edge)));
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

/**
 * A stem from `top` that runs straight down to `cy` and curls left under a bowl into c's lower
 * end, mirrored: at θ, cut level, as long as the stem is wide. `xs` is the stem's left edge; the
 * bowl's outer contour reaches left to `x0` and down to `bot`, its thin `thin` thick (g's tail, J).
 */
export function curl(m: Metrics, o: { x0: number; xs: number; top: number; cy: number; bot: number; stem?: number; thin?: number }): Stroke {
  const s = o.stem ?? m.stem;
  const thin = o.thin ?? m.thin;
  const outer = oval(o.x0, o.xs + s, o.bot, 2 * o.cy - o.bot, m.t);
  const inner = oval(o.x0 + s, o.xs, o.bot + thin, 2 * o.cy - o.bot - thin, m.ti);
  return {
    role: 'hook',
    ribs: [
      rib(o.xs + s / 2, o.top, 270, s, { line: true, joint: 'free', terminal: 'stem' }),
      { l: S(o.xs + s, o.cy, 270, m.t), r: S(o.xs, o.cy, 270, m.ti) },
      { l: S(outer.cx, o.bot, 180, m.t), r: S(inner.cx, o.bot + thin, 180, m.ti) },
      bowlEnd(m, inner, outer, { at: [-1, -1], side: s, cw: true, innerLeft: false }),
    ],
  };
}

/** A dot w wide and h tall, centred on cx, its foot at y0: drawn across, so its top and foot are its ends. */
function block(cx: number, y0: number, w: number, h: number): Stroke {
  const y = y0 + h / 2;
  return {
    role: 'dot',
    ribs: [rib(cx - w / 2, y, 0, h, { line: true, joint: 'free', terminal: 'stem' }), rib(cx + w / 2, y, 0, h, { joint: 'free', terminal: 'stem' })],
  };
}

/**
 * The dot of i and j: as wide as a stem, taller than wide at Regular so it reads as a dot and
 * not a slice of stem, and flatter with weight, so at Black it keeps its room above the
 * x-height without rising far past the ascender. A corner rounds by the shorter of its end and
 * its side, and which is shorter changes at Regular, on a master, so a rounded dot moves
 * linearly between masters.
 */
export const dotW = (m: Metrics) => m.dotW;
export const dotH = (m: Metrics) => m.dotH;
export const dot = (m: Metrics, cx: number, y0: number): Stroke => block(cx, y0, dotW(m), dotH(m));

/**
 * The point, the dot of . , : ; ! and ?: square at every weight, so its end and its side never
 * trade which is shorter, and a rounded point moves linearly between masters too.
 */
export const pointW = (m: Metrics) => m.point;
export const point = (m: Metrics, cx: number, y0: number): Stroke => block(cx, y0, m.point, m.point);

/** The dot of i and j, and the apostrophe's: its top at the ascender, 15 past it at Black. */
export const dotTop = (m: Metrics) => m.dotTop;
