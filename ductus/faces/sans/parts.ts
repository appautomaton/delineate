/**
 * AppAutomaton Sans parts over Ductus's kit anatomy: wide geometric-grotesque proportions,
 * generous open apertures with a hard optical floor at APRT 0, sharp rectangular dots, and
 * clean stem/bowl joints.
 */

import { sidePoints, type Rib, type Stroke } from '../../src/glyph/stroke.ts';
import * as kit from '../../src/kit/anatomy.ts';
import { S, cut, flip, oval, rib, type Box, type Oval } from '../../src/kit/shapes.ts';
import type { Metrics } from './space.ts';

/**
 * Per-form aperture offsets in degrees off vertical: they keep the
 * horizontal (0°/180°) terminal cuts while preserving >= 38u throat clearance at 700H APRT 0.
 */
const OPENS = {
  bowl: { base: 16.5, light: 2.0, heavy: -1.8, ap: 7.2 },
  G: { base: 22.5, light: 2.0, heavy: -1.8, ap: 6.0 },
  e: { base: 20.0, light: 1.2, heavy: -1.5, ap: 5.5 },
  g: { base: 18.0, light: 1.5, heavy: 0.5, ap: 4.5 },
  s: { base: 16.5, light: 1.5, heavy: 1.0, ap: 6.0 },
  loop: { base: 21.5, light: 1.0, heavy: 1.0, ap: 5.0 },
};

/**
 * Universal aperture angle θ (degrees off vertical) — strictly linear in `m.ap`, `m.light`,
 * and `m.heavy` (zero quadratic cross-terms) for clean variable-font interpolation.
 */
export function theta(m: Metrics, kind: keyof typeof OPENS = 'bowl'): number {
  const k = OPENS[kind];
  return k.base + k.ap * m.ap + k.light * m.light + k.heavy * m.heavy;
}

export const neck = (
  m: Pick<Metrics, 'stem' | 'archNeck' | 'bowlNeck' | 'legNeck'>,
  kind: 'arch' | 'bowl' | 'leg',
  stem = m.stem,
) => ((kind === 'arch' ? m.archNeck : kind === 'bowl' ? m.bowlNeck : m.legNeck) * stem) / m.stem;

type ArchMetrics = Pick<
  Metrics,
  'stem' | 'counter' | 'crotch' | 'xh' | 'o' | 'thin' | 'heavy' | 'archNeck' | 'bowlNeck' | 'legNeck' | 't' | 'ti' | 'stress' | 'term'
>;

export function spring(
  m: Pick<Metrics, 'stem' | 'crotch' | 'join'>,
  xe: number,
  y = m.crotch,
  o: { stem?: number; join?: number } = {},
): Rib {
  const st = o.stem ?? m.stem;
  return kit.spring({ join: o.join ?? m.join }, xe, y, {
    lean: 87 - (6 * (st - 63)) / 99,
    inner: 88,
    rise: 0.22,
  });
}

function drawArch(m: ArchMetrics, x0: number, xr: number, leg: number, legTop: number, join: number): Stroke {
  const xe = x0 + m.stem;
  return kit.arch(
    { ...m, join },
    {
      spring: spring({ ...m, join }, xe),
      xe,
      xr,
      leg,
      top: m.xh + m.o,
      thin: m.thin + 4 * m.heavy,
      crown: m.stem * 0.16 + 16 * m.heavy,
      legTop,
      rise: -m.xh * (0.02 + 0.05 * m.heavy),
    },
  );
}

export interface ArchFrom {
  leg?: number;
  legTop?: number;
  beside?: Stroke;
}

export function archJoin(m: ArchMetrics, x0: number, xr: number, o: ArchFrom = {}): number {
  const xe = x0 + m.stem;
  const edge = o.beside ? kit.archEdge(o.beside) : [{ x: xe, y: 0 }, { x: xe, y: m.xh }];
  const target = neck(m, 'arch');
  const hi = Math.min(o.leg ?? m.stem, m.stem) * 0.92;
  return kit.fit(target, target * 0.25, hi, (join) =>
    kit.archNeck(drawArch(m, x0, xr, o.leg ?? m.stem, o.legTop ?? m.xh * 0.58, join), edge),
  );
}

export function arch(m: ArchMetrics, x0: number, xr: number, o: ArchFrom = {}): Stroke {
  return drawArch(m, x0, xr, o.leg ?? m.stem, o.legTop ?? m.xh * 0.58, archJoin(m, x0, xr, o));
}

export function bowlRight(
  m: Metrics,
  x0: number,
  xs: number,
  o: { xh?: number; y0?: number; stem?: number; side?: number; thin?: number; meets?: number } = {},
): Stroke {
  const xh = o.xh ?? m.xh;
  const y0 = o.y0 ?? -m.o;
  const stem = o.stem ?? m.stem;
  const draw = (k: number) =>
    kit.bowlRight(m, {
      x0,
      xs,
      side: o.side ?? m.bowl,
      thin: o.thin ?? m.thin,
      y0,
      y1: xh + m.o,
      cy: (y0 + xh + m.o) / 2,
      deep: xs + stem * k,
      reach: stem * k * 0.44,
    });
  const s = draw(kit.fit(neck(m, 'bowl', stem), 0.05, 1.35, (k) => kit.bowlNeck(draw(k), xs, xh + m.o + stem)));
  if (o.meets === undefined) return s;
  return { ...s, ribs: s.ribs.map((r, i) => (i === 1 ? { ...r, meets: o.meets } : r)) };
}

export function footed(m: Metrics, bowl: Stroke, xs: number, y: number, stem = m.stem, meets = 0): Stroke {
  const draw = (j: number): Stroke => ({
    ...bowl,
    ribs: [...bowl.ribs, { l: S(xs - 0.5, y, 76, 0.56), r: S(xs + j * 0.8, y - j * 0.5, 66, 0.5), round: 0, joint: 'spring', meets }],
  });
  return draw(kit.fit(neck(m, 'bowl', stem), stem * 0.05, stem * 1.4, (j) => kit.footNeck(draw(j), xs, 0)));
}

export function plate(
  m: Metrics,
  xStem: number,
  y0: number,
  y1: number,
  x1: number,
  thin: number,
  side: number,
  round = 0.64,
  inner = 0.90,
): Stroke {
  return kit.plate(m, xStem, y0, y1, x1, thin, side, round, inner);
}

/**
 * Architectural bowl plate with independent outer horizontal turn radius `rOut` (allows a
 * generous circular P/R/B/D shoulder sweep where `rOut` exceeds `h/2`) and clean oblong counter.
 */
export function widePlate(
  m: Metrics,
  xStem: number,
  y0: number,
  y1: number,
  x1: number,
  thin: number,
  side: number,
  rOut: number,
  rIn: number,
): Stroke {
  const cy = (y0 + y1) / 2;
  const xTurn = x1 - rOut;
  const xTurnIn = x1 - side - rIn;
  const o = { tl: m.t, tr: m.ti };
  const turning = (y: number, a: number) => {
    const k = rib(xTurn, y, a, thin, o);
    return { ...k, r: { ...k.r, x: xTurnIn } };
  };
  return {
    role: 'bowl',
    ribs: [
      rib(xStem, y1 - thin / 2, 0, thin, { ...o, line: true, round: 0, joint: 'buried' }),
      turning(y1 - thin / 2, 0),
      rib(x1 - side / 2, cy, 270, side, o),
      { ...turning(y0 + thin / 2, 180), line: true },
      rib(xStem, y0 + thin / 2, 180, thin, { ...o, round: 0, joint: 'buried' }),
    ],
  };
}

export function leg(
  m: Metrics,
  o: { bowl: Stroke; meets: number; y: number; top: number; from: number; foot: number; angle: number; stem: number },
): Stroke {
  const target = neck(m, 'leg', o.stem) * (1.10 - 0.06 * m.heavy);
  const w = o.stem * (0.98 - 0.04 * m.heavy);
  const a = -o.angle;
  const sin = Math.sin((o.angle * Math.PI) / 180);
  const xc = o.foot - w / 2 / sin;
  const xt = xc - o.top / Math.tan((o.angle * Math.PI) / 180);
  const draw = (wt: number): Stroke => ({
    role: 'diagonal',
    ribs: [
      cut(xt, o.top, a, wt, 0, { line: true, round: 0, joint: 'buried', meets: o.meets }),
      cut(xc, 0, a, w, 0, { joint: 'free', terminal: 'diagonal' }),
    ],
  });
  const outer = sidePoints(o.bowl, 'l').flat();
  return draw(kit.fit(target, w * 0.5, w * 1.2, (wt) => kit.legNeck(draw(wt), o.y, o.from, outer)));
}

export function bowlEnd(m: Metrics, inner: Oval, outer: Oval, o: kit.EndAt & { kind?: keyof typeof OPENS }): Rib {
  return kit.end(m, inner, outer, theta(m, o.kind), o);
}

export function openRound(m: Metrics, box: Box, side: number, top: number, kind: keyof typeof OPENS = 'bowl'): Stroke {
  return kit.openRound(m, box, side, top, theta(m, kind), theta(m, kind));
}

export function serpentine(
  m: Metrics,
  box: Box,
  side: number,
  thin: number,
  spineW: number,
  o: Partial<kit.Serpentine> = {},
): Stroke {
  return kit.serpentine(m, box, side, thin, spineW, theta(m, 's'), theta(m, 's'), {
    spine: o.spine ?? 13.5 - 2.0 * m.heavy,
    waist: o.waist ?? 0.515 - 0.005 * m.heavy,
    upper: o.upper ?? 0.945,
    upperSide: o.upperSide ?? 0.96,
  });
}

export interface FlatSParams {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  xUL: number;
  xUpR: number;
  cxTop: number;
  cxBot: number;
  yUL: number;
  yLR: number;
  yUpCut: number;
  yLoCut: number;
  cutUpW: number;
  cutLoW: number;
  sideU: number;
  sideL: number;
  thTop: number;
  thBot: number;
  xSpL: number;
  xSpR: number;
  ySpL: number;
  ySpR: number;
  spW: number;
  apScale: number;
}

/**
 * 8-rib geometric S-spine: long flat-angled (-6°..-8°) straight central
 * spine (`line: true`), proud horizontal terminal cuts modulated linearly by `m.ap`, and
 * full circular-grotesque upper/lower shoulders with zero corner folds across all 32 masters.
 */
export function flatS(m: Metrics, p: FlatSParams): Stroke {
  const apShift = (m.ap - 0.35) * p.apScale;
  const yUp = p.yUpCut + apShift;
  const yLo = p.yLoCut - apShift;
  const xUpOut = p.xUpR - apShift * 0.14;
  const xLoOut = p.x0 + apShift * 0.14;
  const dxSp = p.xSpR - p.xSpL;
  const dySp = p.ySpR - p.ySpL;
  const aSp = (Math.atan2(dySp, dxSp) * 180) / Math.PI;
  const spLen = Math.hypot(dxSp, dySp);
  const nx = -dySp / spLen;
  const ny = dxSp / spLen;
  const halfSp = p.spW * 0.5;
  // Each end has come round nearly plumb before it is cut. Cut on the slant, the two ends of an S lean the same way, and the
  // letter leans with them, the more so the bolder it is.
  const aUpOut = 94 - m.heavy;
  const aUpIn = 97 - 2 * m.heavy;
  const aLoOut = 94 - m.heavy;
  const aLoIn = 97 - 2 * m.heavy;
  const tOut = m.t + 0.01;
  const tIn = m.ti + 0.01;
  const spLTop = { x: p.xSpL + nx * halfSp, y: p.ySpL + ny * halfSp };
  const spLBot = { x: p.xSpL - nx * halfSp, y: p.ySpL - ny * halfSp };
  const spRTop = { x: p.xSpR + nx * halfSp, y: p.ySpR + ny * halfSp };
  const spRBot = { x: p.xSpR - nx * halfSp, y: p.ySpR - ny * halfSp };
  return {
    role: 'spine',
    fair: false,
    ribs: [
      { l: S(xUpOut - p.cutUpW, yUp, aUpIn, 0.56), r: S(xUpOut, yUp, aUpOut, 0.58), joint: 'free', terminal: 'curve' },
      { l: S(p.cxTop, p.y1 - p.thTop, 180, tIn, tIn), r: S(p.cxTop, p.y1, 180, tOut + 0.02, tOut) },
      { l: S(p.xUL + p.sideU, p.yUL, 270, 0.58, 0.58), r: S(p.xUL, p.yUL, 270, 0.58, 0.60) },
      // Long handles into the straight of the spine, so the bowls come to it without a seam.
      { l: S(spLTop.x, spLTop.y, aSp, 0.56, 0.74), r: S(spLBot.x, spLBot.y, aSp, 0.56, 0.74), line: true },
      { l: S(spRTop.x, spRTop.y, aSp, 0.74, 0.56), r: S(spRBot.x, spRBot.y, aSp, 0.74, 0.56) },
      { l: S(p.x1, p.yLR, 270, 0.60, 0.58), r: S(p.x1 - p.sideL, p.yLR, 270, 0.58, 0.58) },
      { l: S(p.cxBot, p.y0, 180, tOut, tOut + 0.02), r: S(p.cxBot, p.y0 + p.thBot, 180, tIn, tIn) },
      { l: S(xLoOut, yLo, aLoOut, 0.58), r: S(xLoOut + p.cutLoW, yLo, aLoIn, 0.56), joint: 'free', terminal: 'curve' },
    ],
  };
}

export const nWidth = (m: Metrics) => m.nBody;

/** Diagonal stroke width: balanced optically against vertical stems, subtly relieved at Bold. */
export const diagW = (m: Metrics, k: number) =>
  m.stem * (k + 0.02) - 0.05 * m.heavy * m.bold.stem;

/** Optical crotch ink-trap thinning into shared diagonal vertices and crossings at Bold 700. */
export const pointThin = (m: Metrics, k: number) =>
  (0.18 * m.heavy * diagW(m.bold, k)) / diagW(m, k);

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

export function crossing(s: Stroke, y: number, w: number, share: number): Stroke {
  const [a, b] = s.ribs;
  const p = { x: (a.l.x + a.r.x) / 2, y: (a.l.y + a.r.y) / 2 };
  const q = { x: (b.l.x + b.r.x) / 2, y: (b.l.y + b.r.y) / 2 };
  const t = (y - p.y) / (q.y - p.y);
  const deg = (Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI;
  return { ...s, ribs: [{ ...a, line: true }, rib(p.x + (q.x - p.x) * t, y, deg, w * (1 - share), { line: true }), b] };
}

/** r's broad geometric shoulder sweeping over its crown to a crisp plumb cut. */
export function arm(
  m: Metrics,
  o: { xe: number; top: number; y: number; crown: number; xEnd: number; meets: number },
): Stroke {
  const s = m.stem;
  const wEnd = m.thin * 1.06;
  const draw = (join: number): Stroke => ({
    role: 'arch',
    ribs: [
      { ...spring(m, o.xe, o.y, { join }), meets: o.meets },
      { l: S(o.crown + s * 0.14, o.top, 0, 0.56, 0.58), r: S(o.crown, o.top - wEnd, 0, 0.52, 0.58), line: true },
      { l: S(o.xEnd, o.top, 0), r: S(o.xEnd, o.top - wEnd, 0), joint: 'free', terminal: 'curve' },
    ],
  });
  const target = neck(m, 'arch');
  const edge = [{ x: o.xe, y: 0 }, { x: o.xe, y: m.xh }];
  return draw(kit.fit(target, target * 0.25, s * 0.92, (join) => kit.archNeck(draw(join), edge)));
}

export const bend = (m: Metrics, height = m.xh, stem = m.stem) => height * 0.16 + stem * 0.55;
export const stub = (m: Metrics, height = m.xh) => height * 0.24;

export function pipe(
  m: Metrics,
  o: { xs: number; base: number; top: number; reach?: number; turn?: number; left?: boolean; stem?: number; thin?: number; height?: number },
): Stroke {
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

export function curl(
  m: Metrics,
  o: { x0: number; xs: number; top: number; cy: number; bot: number; stem?: number; thin?: number; kind?: keyof typeof OPENS },
): Stroke {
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
      bowlEnd(m, inner, outer, { kind: o.kind ?? 'g', at: [-1, -1], side: s, cw: true, innerLeft: false }),
    ],
  };
}

/** Sharp-cornered rectangular dot (`w × h`) standing on `y0`, centered on `cx`. */
export function rectDot(cx: number, y0: number, w: number, h: number): Stroke {
  return {
    role: 'dot',
    ribs: [
      rib(cx, y0, 90, w, { line: true, round: 0, joint: 'free', terminal: 'stem' }),
      rib(cx, y0 + h, 90, w, { round: 0, joint: 'free', terminal: 'stem' }),
    ],
  };
}

/**
 * Clean circular geometric dot of diameter `d` standing on `y0`, centered on `cx` (used for
 * bullet `•` and divide `÷` where circular geometry is required).
 */
export function circleDot(cx: number, y0: number, d: number): Stroke {
  const cy = y0 + d / 2;
  return {
    role: 'dot',
    ribs: [
      rib(cx - d / 2, cy, 0, d, { line: true, round: 0.96, joint: 'free', terminal: 'stem' }),
      rib(cx + d / 2, cy, 0, d, { round: 0.96, joint: 'free', terminal: 'stem' }),
    ],
  };
}

export const dot = (m: Metrics, cx: number, y0: number): Stroke => rectDot(cx, y0, m.dotW, m.dotH);
export const point = (m: Metrics, cx: number, y0: number): Stroke => rectDot(cx, y0, m.pointW, m.pointH);
export const dotTop = (m: Metrics) => m.dotTop;
