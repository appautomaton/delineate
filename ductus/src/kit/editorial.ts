/**
 * Unified editorial letter-making kit: shared primitives for modulated calligraphic serif faces,
 * point-compatible across all masters with zero detached terminal patches.
 *
 *   asymLoop(p, outer, inner, opts?)       closed bowl with quadrant tensions and broad-nib apex skew
 *   beakedRound(p, opts)                   single-stroke open oval with cut, flared cat's-ear beak, or ball ends
 *   beakedSerpentine(p, opts)              single-stroke S-spine with proud cat's-ear beaks or cuts
 *   lacrymalArch(p, opts)                  arch/hook stroke ending cleanly in an integrated lacrymal lobe
 *   shearedTail(p, opts)                   smooth tapered calligraphic sweep for y, j, J, Q, 6, 9
 *   headWedge(p, xWall, yCrest, stemW, o)  oblique lowercase head-wedge with beveled stem match
 *   footSerif / headSerif / beakSerif      deep parabolic concave-bracketed serifs and flared arm beaks
 *   topAnchorCut(xs, s, yMax, deg, opts?)  oblique stem-top cut anchoring the highest corner at yMax
 */

import { cross, dir, dist } from '../glyph/geometry.ts';
import type { Rib, Side, Stroke } from '../glyph/stroke.ts';
import { loop, ovals, spring, type Pen } from './anatomy.ts';
import { S, cut, meet, ovalAt, ovalDegAtSlant, ovalDegAtY, ovalSlantShortfall, rib, type Box, type End, type Oval, type RibOptions } from './shapes.ts';

export interface EditorialPen extends Pen {
  /** Default serif height and bracket depth when omitted by individual serif calls. */
  serifH?: number;
  bracket?: number;
}

export interface AsymLoopOptions {
  /** Quadrant curve tensions [br, tr, tl, bl] for outer and counter contours. */
  outQ?: readonly [number, number, number, number];
  inQ?: readonly [number, number, number, number];
  /** Override counter stress (degrees); defaults to `p.stress`. */
  innerStress?: number;
  /** Broad-nib apex horizontal skew [topDx, bottomDx] on the outer contour. */
  apexShift?: readonly [number, number];
  /** Vertical bowl midpoint shift [rightDy, leftDy] on outer & inner curves. */
  sideShift?: readonly [number, number];
}

/**
 * Closed asymmetric broad-nib bowl: outer and inner contours keep independent quadrant
 * tensions, stress tilt, and subtle apex skew while sharing exact 4-rib compatibility.
 */
export function asymLoop(p: Pen, outer: Box, inner: Box, opts: AsymLoopOptions = {}): Stroke {
  const k = Math.tan(((opts.innerStress ?? p.stress) * Math.PI) / 180);
  const cxo = (outer.x0 + outer.x1) / 2;
  const cyo = (outer.y0 + outer.y1) / 2;
  const cxi = (inner.x0 + inner.x1) / 2;
  const cyi = (inner.y0 + inner.y1) / 2;
  const rxi = (inner.x1 - inner.x0) / 2;
  const ryi = (inner.y1 - inner.y0) / 2;
  const [topDx, botDx] = opts.apexShift ?? [0, 0];
  const [rightDy, leftDy] = opts.sideShift ?? [0, 0];
  const oq = opts.outQ ?? [p.t, p.t, p.t, p.t];
  const iq = opts.inQ ?? [p.ti, p.ti, p.ti, p.ti];

  return {
    role: 'bowl',
    closed: true,
    fair: false,
    ribs: [
      { l: S(cxi + ryi * k, inner.y0, 0, iq[0], iq[3]), r: S(cxo + botDx, outer.y0, 0, oq[0], oq[3]) },
      { l: S(inner.x1, cyi + rxi * k + rightDy, 90, iq[1], iq[0]), r: S(outer.x1, cyo + rightDy, 90, oq[1], oq[0]) },
      { l: S(cxi - ryi * k, inner.y1, 180, iq[2], iq[1]), r: S(cxo + topDx, outer.y1, 180, oq[2], oq[1]) },
      { l: S(inner.x0, cyi - rxi * k + leftDy, 270, iq[3], iq[2]), r: S(outer.x0, cyo + leftDy, 270, oq[3], oq[2]) },
    ],
  };
}

/**
 * How an open curved stroke terminates — built directly as the end ribs of the stroke itself
 * (zero separate bolted-on triangle glyphs that can detach at axis extremes).
 */
export type CurvedTerminal =
  | {
      kind: 'cut';
      theta: number;
      /** Cut angle in degrees; omitted uses level/pen.term blend. */
      cutDeg?: number;
      wTip?: number;
      round?: Rib['round'];
      t?: number;
    }
  | {
      kind: 'beak';
      /** Outer oval angle where the arch transitions into the vertical/flared cat's-ear corner. */
      theta: number;
      /** Vertical extent of the cat's-ear from its outer corner toward the bowl mouth. */
      drop: number;
      /** Tip cut thickness (horizontal thickness across the cat's-ear finial). */
      wTip: number;
      /** Horizontal inset from box edge at the outer corner (default 0). */
      insetX?: number;
      /** Outward horizontal flare of the tip past the outer corner (positive flares outward). */
      flare?: number;
      /** Explicit outer corner y-inset from the top/bottom rail (overrides oval y). */
      cornerDrop?: number;
      /** Inner bracket width ratio against `side` at the shoulder rib (default 0.85). */
      neckScale?: number;
      /** Tip cant angle off horizontal in degrees (default 0). */
      tipCant?: number;
      round?: Rib['round'];
    }
  | {
      kind: 'lacrymal';
      theta: number;
      /** Distance past the curve extreme to drop the teardrop tip. */
      drop: number;
      /** Teardrop bulb diameter. */
      bulb: number;
      /** Narrow neck thickness entering the bulb. */
      neck: number;
      insetX?: number;
      round?: Rib['round'];
    }
  | {
      kind: 'rib';
      rib: Rib;
    };

/** Helper building a unified terminal rib sequence `(tipRib, shoulderRib?)` on an oval quadrant. */
function buildTerminalRibs(
  p: Pen,
  inner: Oval,
  outer: Oval,
  end: CurvedTerminal,
  side: number,
  at: readonly [1 | -1, 1 | -1],
  cw: boolean,
  innerLeft: boolean,
): Rib[] {
  if (end.kind === 'rib') return [end.rib];

  const po = ovalAt(outer, ovalDegAtSlant(outer, end.theta, at));
  const flipA = (a: number) => (cw ? a + 180 : a);

  if (end.kind === 'cut') {
    const w = end.wTip ?? side;
    if (end.cutDeg !== undefined) {
      const u = dir(end.cutDeg);
      const nDir = at[0] > 0 ? -1 : 1;
      const sx = u.x * nDir >= 0 ? u.x : -u.x;
      const sy = u.x * nDir >= 0 ? u.y : -u.y;
      const pi = { x: po.x + sx * w, y: po.y + sy * w };
      const ia = ovalAt(inner, ovalDegAtY(inner, pi.y, at[0])).a;
      const tOut = end.t ?? p.t;
      const tIn = end.t ?? p.ti;
      const ip = S(pi.x, pi.y, flipA(ia), tIn);
      const op = S(po.x, po.y, flipA(po.a), tOut);
      return [innerLeft ? { l: ip, r: op, round: end.round, joint: 'free', terminal: 'curve' } : { l: op, r: ip, round: end.round, joint: 'free', terminal: 'curve' }];
    }
    const level = at[0] > 0 ? 180 : 0;
    const delta = ((((po.a + 90 - level) % 360) + 540) % 360) - 180;
    const u = dir(level + delta * p.term);
    const pi = { x: po.x + u.x * w, y: po.y + u.y * w };
    const ia = ovalAt(inner, ovalDegAtY(inner, pi.y, at[0])).a;
    const tOut = end.t ?? p.t;
    const tIn = end.t ?? p.ti;
    const ip = S(pi.x, pi.y, flipA(ia), tIn);
    const op = S(po.x, po.y, flipA(po.a), tOut);
    return [innerLeft ? { l: ip, r: op, round: end.round, joint: 'free', terminal: 'curve' } : { l: op, r: ip, round: end.round, joint: 'free', terminal: 'curve' }];
  }

  if (end.kind === 'beak') {
    // Cat's-ear flared serif terminal: crisp vertical/slightly-splayed outer wall
    // meeting the outer arch at a poised architectural corner (`tin/tout = 0.05` on the ear face)
    // while the inner throat brackets smoothly concave into the arch crown.
    const xSign = at[0];
    const ySign = at[1];
    const xInset = end.insetX ?? 0;
    const flare = end.flare ?? 0;
    const xCorner = outer.cx + xSign * (outer.rx - xInset);
    const yCorner =
      end.cornerDrop !== undefined
        ? outer.cy + ySign * (outer.ry - end.cornerDrop)
        : po.y;
    const xTipOut = xCorner + xSign * flare;
    const yTipOut = yCorner - ySign * end.drop;
    const cant = ((end.tipCant ?? 0) * Math.PI) / 180;
    const xTipIn = xTipOut - xSign * end.wTip;
    const yTipIn = yTipOut + ySign * end.wTip * Math.tan(cant);

    // Inner shoulder point sits linearly inside the bracket throat (zero mid-axis Math.min/max branch switch!).
    const neckW = side * (end.neckScale ?? 0.62);
    const xInCorner = xCorner - xSign * (end.wTip * 0.65 + neckW * 0.55);
    const yInCorner = yCorner - ySign * (end.drop * 0.24);

    // Direction along the outer ear wall traveling FROM tip TOWARD corner (then reversed by `.reverse()` for botRibs).
    // For top-right `[1,1]` (`cw=false`, unreversed): travel is tip -> corner -> crown (UP then LEFT).
    // For bot-right `[1,-1]` (`cw=false`, reversed later): travel is crown -> corner -> tip (RIGHT then UP).
    // For bot-left `[-1,-1]` (`cw=true`, reversed later): travel is crown -> corner -> tip (LEFT then UP).
    const earSlopeDeg = (Math.atan2(yCorner - yTipOut, xCorner - xTipOut) * 180) / Math.PI;
    const isTop = ySign > 0;
    // In `beakedRound` / `beakedSerpentine`:
    //   topRibs are kept as `[tipRib, shoulderRib]` -> travel goes tip -> shoulder -> crown.
    //   botRibs are `.reverse()`d -> `[shoulderRib, tipRib]` -> travel goes crown -> shoulder -> tip!
    const travelToCrown = isTop;

    // Arch-side tangent leaving/arriving the outer corner toward/from the crown.
    const archDirToCrown =
      xSign > 0 && ySign > 0 ? 152 : xSign > 0 && ySign < 0 ? 28 : xSign < 0 && ySign < 0 ? 152 : 28;
    const outTipA = travelToCrown ? earSlopeDeg : earSlopeDeg + 180;
    const outCornerA = archDirToCrown;
    // Inner throat tangent sweeps smoothly concave from tip through corner into the horizontal crown.
    const inTipA = travelToCrown ? earSlopeDeg + xSign * 6 : earSlopeDeg + 180 - xSign * 6;
    const inCornerA =
      xSign > 0 && ySign > 0 ? 136 : xSign > 0 && ySign < 0 ? 44 : xSign < 0 && ySign < 0 ? 136 : 44;

    // Sharp ear corner on outer side: tiny tension on the ear side (`0.05`), normal tension on the arch side (`p.t`).
    const cornerOp = travelToCrown
      ? S(xCorner, yCorner, outCornerA, p.t * 0.96, 0.05)
      : S(xCorner, yCorner, outCornerA, 0.05, p.t * 0.96);
    const cornerIp = S(xInCorner, yInCorner, inCornerA, p.ti * 0.82, p.ti * 0.82);

    const tipOp = travelToCrown
      ? S(xTipOut, yTipOut, outTipA, 0.35, 0.35)
      : S(xTipOut, yTipOut, outTipA, 0.35, 0.35);
    const tipIp = S(xTipIn, yTipIn, inTipA, p.ti * 0.78, p.ti * 0.78);

    const tipRib: Rib = innerLeft
      ? { l: tipIp, r: tipOp, round: end.round ?? 0, joint: 'free', terminal: 'curve' }
      : { l: tipOp, r: tipIp, round: end.round ?? 0, joint: 'free', terminal: 'curve' };
    const shoulderRib: Rib = innerLeft ? { l: cornerIp, r: cornerOp } : { l: cornerOp, r: cornerIp };
    return [tipRib, shoulderRib];
  }

  // Lacrymal drop terminal: organic tear bulb hanging gently off the oval tip.
  const isTopRight = at[0] > 0 && at[1] > 0;
  const isBotLeft = at[0] < 0 && at[1] < 0;
  const shoulderDeg = ovalDegAtSlant(outer, Math.min(62, end.theta + 14), at);
  const ps = ovalAt(outer, shoulderDeg);
  const inOff = dir(ps.a + 90);
  const pis = { x: ps.x + inOff.x * end.neck, y: ps.y + inOff.y * end.neck };
  const neckIA = ovalAt(inner, ovalDegAtY(inner, pis.y, at[0])).a;
  const shoulderOp = S(ps.x, ps.y, flipA(ps.a), p.t);
  const shoulderIp = S(pis.x, pis.y, flipA(neckIA), p.ti);
  const shoulderRib: Rib = innerLeft ? { l: shoulderIp, r: shoulderOp } : { l: shoulderOp, r: shoulderIp };

  const xInset = end.insetX ?? 0;
  const xTipOut = po.x - at[0] * xInset;
  const yTipOut = po.y - at[1] * end.drop;
  const xTipIn = xTipOut - at[0] * end.bulb;
  const yTipIn = yTipOut + at[1] * end.bulb * 0.12;
  const outA = isTopRight ? 94 : isBotLeft ? 274 : po.a;
  const inA = isTopRight ? 116 : isBotLeft ? 252 : po.a;
  const op = S(xTipOut, yTipOut, flipA(outA), p.t);
  const ip = S(xTipIn, yTipIn, flipA(inA), p.ti);
  const tipRib: Rib = innerLeft
    ? { l: ip, r: op, round: end.round ?? [0.55, 0.55], joint: 'free', terminal: 'curve' }
    : { l: op, r: ip, round: end.round ?? [0.55, 0.55], joint: 'free', terminal: 'curve' };
  return [tipRib, shoulderRib];
}

export interface BeakedRoundOptions {
  box: Box;
  side: number;
  thin: number;
  /** Optional independent bottom bowl thickness (e.g. bottom-heavy `e`). */
  botThin?: number;
  topEnd: CurvedTerminal;
  botEnd: CurvedTerminal;
  fair?: boolean;
  /** Optional counter stress override. */
  stress?: number;
}

/**
 * Open oval stroke with unified upper and lower terminal construction (`C, G, c, e`):
 * when either end is a beak or lacrymal bulb, the terminal ribs grow natively out of the
 * primary bowl contour with zero separate `.s1` seam patches.
 */
export function beakedRound(p: Pen, opts: BeakedRoundOptions): Stroke {
  const pen = opts.stress === undefined ? p : { ...p, stress: opts.stress };
  const botT = opts.botThin ?? opts.thin;
  const innerBox: Box = {
    x0: opts.box.x0 + opts.side,
    x1: opts.box.x1 - opts.side,
    y0: opts.box.y0 + botT,
    y1: opts.box.y1 - opts.thin,
  };
  const { outer } = ovals(pen, opts.box, opts.side, opts.thin);
  const inner: Oval = {
    cx: (innerBox.x0 + innerBox.x1) / 2,
    cy: (innerBox.y0 + innerBox.y1) / 2,
    rx: (innerBox.x1 - innerBox.x0) / 2,
    ry: (innerBox.y1 - innerBox.y0) / 2,
    t: pen.ti,
  };
  const ring = loop(pen, opts.box, innerBox).ribs;
  const topRibs = buildTerminalRibs(pen, inner, outer, opts.topEnd, opts.side, [1, 1], false, true);
  const botRibs = buildTerminalRibs(pen, inner, outer, opts.botEnd, opts.side, [1, -1], false, true).reverse();
  return {
    role: 'bowl',
    fair: opts.fair ?? false,
    ribs: [...topRibs, ring[2], ring[3], ring[0], ...botRibs],
  };
}

export interface BeakedSerpentineOptions {
  box: Box;
  side: number;
  thin: number;
  spineW: number;
  spine: number;
  waist: number;
  upper: number;
  upperSide: number;
  topEnd: CurvedTerminal;
  botEnd: CurvedTerminal;
  fair?: boolean;
}

/**
 * Single-stroke serpentine (`s, S, $`) whose upper and lower terminals are integrated directly
 * into the primary S-curve ribs — mathematically impossible to detach at extreme `APRT` or `CNTR`.
 */
export function beakedSerpentine(p: Pen, o: BeakedSerpentineOptions): Stroke {
  const { box, side, thin, spineW } = o;
  const w = box.x1 - box.x0;
  const h = box.y1 - box.y0;
  const cx = (box.x0 + box.x1) / 2;
  const top = box.y1;
  const bot = box.y0;
  const yMid = bot + h * o.waist;
  const rx = (w - side) / 2;
  const rxU = rx * o.upper;
  const shiftU = -(rx - rxU) * 0.55;
  const yLo = bot + h * 0.728;
  const yLi = bot + h * 0.732;
  const yRo = bot + h * 0.272;
  const yRi = bot + h * 0.268;
  const ryU = h * 0.455;
  const ryL = h * 0.465;
  const reachL =
    o.botEnd.kind === 'beak'
      ? 0
      : (rx + side / 2) * ovalSlantShortfall(p.t, rx + side / 2, ryL, o.botEnd.kind === 'rib' ? 16 : o.botEnd.theta) * 0.92;
  const reachU =
    o.topEnd.kind === 'beak'
      ? 0
      : (rxU + side / 2) * ovalSlantShortfall(p.t, rxU + side / 2, ryU, o.topEnd.kind === 'rib' ? 16 : o.topEnd.theta) * 0.92;
  const upO = { cx: cx + shiftU + reachU / 2, cy: top - ryU, rx: rxU + side / 2 + reachU / 2, ry: ryU, t: p.t };
  const upI = { cx: cx + shiftU + reachU / 2, cy: top - ryU, rx: Math.max(1, rxU - side / 2 + reachU / 2), ry: Math.max(1, ryU - thin), t: p.ti };
  const loO = { cx: cx - reachL / 2, cy: bot + ryL, rx: rx + side / 2 + reachL / 2, ry: ryL, t: p.t };
  const loI = { cx: cx - reachL / 2, cy: bot + ryL, rx: Math.max(1, rx - side / 2 + reachL / 2), ry: Math.max(1, ryL - thin), t: p.ti };

  const tCrown = p.t - 0.02;
  const tiCrown = p.ti - 0.02;
  const sp = rib(cx + shiftU * 0.1, yMid, -o.spine, spineW);
  const topCx = cx + shiftU * 0.4;
  const botCx = cx + rx * 0.015;

  const topRibs = buildTerminalRibs(p, upI, upO, o.topEnd, side, [1, 1], false, true);
  const botRibs = buildTerminalRibs(p, loI, loO, o.botEnd, side, [-1, -1], true, false).reverse();

  return {
    role: 'spine',
    fair: o.fair ?? false,
    ribs: [
      ...topRibs,
      { l: S(topCx, top - thin, 180, tiCrown, p.ti), r: S(topCx, top, 180, tCrown, p.t) },
      { l: S(cx + shiftU - rxU + (side * o.upperSide) / 2, yLi, 270, 0.55, 0.64), r: S(cx + shiftU - rxU - (side * o.upperSide) / 2, yLo, 270, 0.56, 0.64) },
      { l: { ...sp.l, tin: 0.52, tout: 0.52 }, r: { ...sp.r, tin: 0.52, tout: 0.52 } },
      { l: S(cx + rx + side / 2, yRo, 270, 0.64, 0.56), r: S(cx + rx - side / 2, yRi, 270, 0.64, 0.55) },
      { l: S(botCx, bot, 180, p.t, tCrown), r: S(botCx, bot + thin, 180, p.ti, tiCrown) },
      ...botRibs,
    ],
  };
}

export interface LacrymalArchOptions {
  spring: Rib;
  cx: number;
  top: number;
  thin: number;
  neckX: number;
  neckY: number;
  neckW: number;
  neckAngle?: number;
  neckInAngle?: number;
  tipX: number;
  tipY: number;
  bulb: number;
  tipAngle?: number;
  round?: Rib['round'];
  role?: 'arch' | 'hook';
  fair?: boolean;
}

export function lacrymalArch(p: Pen, o: LacrymalArchOptions): Stroke {
  const tipA = o.tipAngle ?? 268;
  const neckOutA = o.neckAngle ?? 308;
  const dNeck = dir(neckOutA);
  const nNeck = { x: -dNeck.y, y: dNeck.x };
  const ti = p.ti + 2 * (p.ti - p.t);
  const dTip = dir(tipA);
  const nTip = { x: -dTip.y, y: dTip.x };
  const extra = Math.max(0, o.bulb - o.neckW);
  const tipOut = extra * 0.45;
  const tipIn = o.bulb - tipOut;
  const neckInPt = { x: o.neckX - nNeck.x * o.neckW, y: o.neckY - nNeck.y * o.neckW };
  const tipInPt = { x: o.tipX - nTip.x * tipIn, y: o.tipY - nTip.y * tipIn };
  const chordIn = (Math.atan2(tipInPt.y - neckInPt.y, tipInPt.x - neckInPt.x) * 180) / Math.PI;
  const normChord = chordIn < 0 ? chordIn + 360 : chordIn;
  const neckInA = o.neckInAngle ?? Math.min(neckOutA, Math.max(245, normChord + 8));

  const crownRib: Rib = { l: S(o.cx, o.top, 0, p.t, p.t), r: S(o.cx, o.top - o.thin, 0, ti, ti) };
  const neckRib: Rib = {
    l: S(o.neckX, o.neckY, neckOutA, p.t, p.t),
    r: S(neckInPt.x, neckInPt.y, neckInA, p.ti, p.ti),
  };
  const tipRib: Rib = {
    l: S(o.tipX + nTip.x * tipOut, o.tipY + nTip.y * tipOut, tipA, p.t, p.t),
    r: S(tipInPt.x, tipInPt.y, tipA, p.ti, p.ti),
    round: o.round ?? [0.58, 0.58],
    joint: 'free',
    terminal: 'curve',
  };
  return {
    role: o.role ?? 'arch',
    fair: o.fair ?? false,
    ribs: [o.spring, crownRib, neckRib, tipRib],
  };
}

export interface ShearedTailOptions {
  ribs: Rib[];
  start?: End;
  end?: End;
  fair?: boolean;
}

export function shearedTail(opts: ShearedTailOptions): Stroke {
  const R = opts.ribs;
  if (R.length < 2) throw new Error('shearedTail needs at least 2 ribs');
  const first = meet(R[0], opts.start ?? ['free', 'curve']);
  const last = meet(R[R.length - 1], opts.end ?? ['free', 'curve']);
  return {
    role: 'tail',
    fair: opts.fair ?? false,
    ribs: [first, ...R.slice(1, -1), last],
  };
}

export interface HeadWedgeOptions {
  /** Horizontal overhang left of `xWall`. */
  overhang: number;
  /** Vertical tip thickness at outer left edge. */
  height: number;
  /** Vertical drop from `yCrest` down to outer-left tip top. */
  drop: number;
  /** Vertical drop from `yCrest` down to where the wedge underside meets `xWall`. */
  underDrop: number;
  /** Flat top width on the right end of the stem crest (default ~25u). */
  flatTop?: number;
  /** Index of the stem stroke met by this wedge. */
  meets?: number;
  round?: Rib['round'];
}

/**
 * Oblique lowercase head-wedge (`b, d, h, i, j, k, l, m, n, p, r, u`):
 * unbroken oblique calligraphic flag rising straight from `(xWall - overhang, yCrest - drop)`
 * to `(xWall + stemW - flatTop, yCrest)` with a smooth concave parabolic underside bracket
 * tangent into `xWall` (zero harsh polygonal kink or protruding flat-top step).
 */
export function headWedge(_p: Pen, xWall: number, yCrest: number, stemW: number, o: HeadWedgeOptions): Stroke {
  const flatTop = o.flatTop ?? 15;
  const xTip = xWall - o.overhang;
  const yTipTop = yCrest - o.drop;
  const yTipBot = yTipTop - o.height;
  const xCrestCorner = xWall + stemW - flatTop;
  const yUnder = yCrest - o.underDrop;
  const slopeTop = (Math.atan2(yCrest - yTipTop, xCrestCorner - xTip) * 180) / Math.PI;
  const xJoinL = xWall + stemW - 0.5;
  const xJoinR = xWall + stemW * 0.48;

  // Travel left-to-right: `l` rises in a straight oblique line (`a = slopeTop` at both ribs);
  // `r` sweeps in a concave parabolic bracket (`-4°` -> `276°`) smoothly into the stem wall.
  return {
    role: 'bar',
    fair: false,
    ribs: [
      {
        l: S(xTip, yTipTop, slopeTop, 0.33, 0.33),
        r: S(xTip, yTipBot, -4, 0.56),
        round: o.round ?? 0,
        joint: 'free',
        terminal: 'bar',
      },
      {
        l: S(xCrestCorner, yCrest, slopeTop, 0.33, 0.33),
        r: S(xWall + 2, yUnder, 276, 0.64, 0.64),
        line: true,
      },
      {
        l: S(xJoinL, yCrest, 0),
        r: S(xJoinR, yUnder - 22, 315),
        round: 0,
        joint: 'buried',
        meets: o.meets,
      },
    ],
  };
}

export interface BilatSerifOptions {
  /** Height of the serif slab/foot at its outer vertical tip edge. */
  height: number;
  /** Left extension past `x0` (stem left edge) before neighbor clamping. */
  left: number;
  /** Right extension past `x1` (stem right edge) before neighbor clamping. */
  right: number;
  /** Optional neighbor-gap clamps preventing adjacent serifs fusing at Bold. */
  maxLeftOH?: number;
  maxRightOH?: number;
  /** Vertical concave parabolic bracket rise above `height` into the stem wall. */
  bracket?: number;
  /** Optional diagonal stem wall slope `dx / dy` (shared, or per-side via `slopeL`/`slopeR`). */
  slope?: number;
  slopeL?: number;
  slopeR?: number;
  /** Cant tilt in degrees across the tip / outer face. */
  cant?: number;
  /** Rounding at corners `[0..1]`. */
  round?: Rib['round'];
  /** Index of stroke this serif attaches to. */
  meets?: number;
}

/**
 * Deep parabolic concave-bracketed bilateral foot serif standing on `y0` across stem `[x0, x1]`.
 * A crisp flat rail (`h`) + deep concave fillet (`bracket`) tangent to stem walls.
 */
export function footSerif(x0: number, x1: number, y0: number, o: BilatSerifOptions): Stroke {
  const lOH = Math.max(0, o.maxLeftOH !== undefined ? Math.min(o.left, o.maxLeftOH) : o.left);
  const rOH = Math.max(0, o.maxRightOH !== undefined ? Math.min(o.right, o.maxRightOH) : o.right);
  const h = o.height;
  const br = o.bracket ?? h * 1.5;
  const xL = x0 - lOH;
  const xR = x1 + rOH;
  const slL = o.slopeL ?? o.slope ?? 0;
  const slR = o.slopeR ?? o.slope ?? 0;
  const dxBrL = slL * (h + br);
  const dxBrR = slR * (h + br);
  const wallAngL = (Math.atan2(1, slL) * 180) / Math.PI; // ~90° going UP along left wall
  const wallAngR = (Math.atan2(-1, -slR) * 180) / Math.PI; // ~270° going DOWN along right wall
  const mid = (x0 + x1) / 2;
  const dRail = Math.max(2, (x1 - x0) * 0.24);
  const cant = ((o.cant ?? 0) * Math.PI) / 180;
  const dyCant = Math.tan(cant) * ((lOH + rOH) * 0.25);

  const hasL = lOH > 2;
  const hasR = rOH > 2;
  const xRootL = hasL ? x0 + dxBrL + Math.min(2, (x1 - x0) * 0.08) : x0 + 2;
  const xRootR = hasR ? x1 + dxBrR - Math.min(2, (x1 - x0) * 0.08) : x1 - 2;
  const innerMeets = o.meets !== undefined ? { meets: o.meets } : {};

  return {
    role: 'bar',
    fair: false,
    ribs: [
      {
        l: S(xL, y0 + h + dyCant, hasL ? 2 : 0, hasL ? 0.68 : 0.05),
        r: S(xL, y0, 0, 0.5),
        round: o.round ?? 0,
        joint: 'free',
        terminal: 'bar',
      },
      {
        l: S(xRootL, y0 + h + br, hasL ? wallAngL - 2 : 0, 0.5, hasL ? 0.72 : 0.05),
        r: S(mid - dRail, y0, 0, 0.5),
        line: true,
        ...innerMeets,
      },
      {
        l: S(xRootR, y0 + h + br, hasR ? wallAngR + 2 : 0, hasR ? 0.72 : 0.05, 0.5),
        r: S(mid + dRail, y0, 0, 0.5),
      },
      {
        l: S(xR, y0 + h - dyCant, hasR ? 358 : 0, hasR ? 0.68 : 0.05),
        r: S(xR, y0, 0, 0.5),
        round: o.round ?? 0,
        joint: 'free',
        terminal: 'bar',
      },
    ],
  };
}

/**
 * Deep parabolic concave-bracketed bilateral head serif hanging down from `y1` across stem `[x0, x1]`.
 * Supports independent diagonal wall slopes (`slopeL`/`slopeR`) for `V, W, X, Y, v, w, x, y, K, k`.
 */
export function headSerif(x0: number, x1: number, y1: number, o: BilatSerifOptions): Stroke {
  const lOH = Math.max(0, o.maxLeftOH !== undefined ? Math.min(o.left, o.maxLeftOH) : o.left);
  const rOH = Math.max(0, o.maxRightOH !== undefined ? Math.min(o.right, o.maxRightOH) : o.right);
  const h = o.height;
  const br = o.bracket ?? h * 1.5;
  const xL = x0 - lOH;
  const xR = x1 + rOH;
  const slL = o.slopeL ?? o.slope ?? 0;
  const slR = o.slopeR ?? o.slope ?? 0;
  const dxBrL = -slL * (h + br);
  const dxBrR = -slR * (h + br);
  const wallAngL = (Math.atan2(-1, -slL) * 180) / Math.PI; // ~270° going DOWN along left wall
  const wallAngR = (Math.atan2(1, slR) * 180) / Math.PI; // ~90° going UP along right wall
  const mid = (x0 + x1) / 2;
  const dRail = Math.max(2, (x1 - x0) * 0.24);

  const hasL = lOH > 2;
  const hasR = rOH > 2;
  const xRootL = hasL ? x0 + dxBrL + Math.min(2, (x1 - x0) * 0.08) : x0 + 2;
  const xRootR = hasR ? x1 + dxBrR - Math.min(2, (x1 - x0) * 0.08) : x1 - 2;
  const innerMeets = o.meets !== undefined ? { meets: o.meets } : {};

  return {
    role: 'bar',
    fair: false,
    ribs: [
      {
        l: S(xL, y1, 0, 0.5),
        r: S(xL, y1 - h, hasL ? 358 : 0, hasL ? 0.68 : 0.05),
        round: o.round ?? 0,
        joint: 'free',
        terminal: 'bar',
      },
      {
        l: S(mid - dRail, y1, 0, 0.5),
        r: S(xRootL, y1 - h - br, hasL ? wallAngL + 2 : 0, 0.5, hasL ? 0.72 : 0.05),
        line: true,
        ...innerMeets,
      },
      {
        l: S(mid + dRail, y1, 0, 0.5),
        r: S(xRootR, y1 - h - br, hasR ? wallAngR - 2 : 0, hasR ? 0.72 : 0.05, 0.5),
      },
      {
        l: S(xR, y1, 0, 0.5),
        r: S(xR, y1 - h, hasR ? 2 : 0, hasR ? 0.68 : 0.05),
        round: o.round ?? 0,
        joint: 'free',
        terminal: 'bar',
      },
    ],
  };
}

export interface BeakSerifOptions {
  /** Outer arm corner (xOuter, yOuter) where beak connects along horizontal bar. */
  xOuter: number;
  yOuter: number;
  direction: 'up' | 'down';
  outer: 'left' | 'right';
  /** Vertical extent from `yOuter` toward stem/bar center. */
  len: number;
  /** Horizontal bar thickness at outer edge so inner rib buries seamlessly inside the bar. */
  barW: number;
  /** Tip thickness at beak extremity. */
  tipW: number;
  /** Outward slant at the tip past `xOuter` (e.g. +28u on E/L/Z bottom beaks, +15u on T wings). */
  flare?: number;
  /** Horizontal reach of the concave inner bracket along the bar (default `len * 0.92`). */
  bracketReach?: number;
  round?: Rib['round'];
  meets?: number;
}

/**
 * Architectural concave-bracketed flared arm beak (`E, F, L, T, Z, z, 2, 7`):
 * outer edge runs crisp and optionally splayed from the bar corner `(xOuter, yStart)` to
 * `(xOuter + xSign * flare, yTip)`, while the inner curve sweeps deep and parabolic into the bar.
 */
export function beakSerif(o: BeakSerifOptions): Stroke {
  const ySign = o.direction === 'up' ? 1 : -1;
  const xSign = o.outer === 'right' ? 1 : -1;
  const flare = o.flare ?? 0;
  // Outer corner starts flush ON `yOuter` (never protruding below y=0 or above y=cap!).
  const yRail = o.yOuter;
  const yBarInner = yRail + ySign * o.barW * 0.94;
  const yTip = yRail + ySign * o.len;
  const xEdgeStart = o.xOuter;
  const xEdgeTip = o.xOuter + xSign * flare;
  const reach = o.bracketReach ?? Math.max(o.barW * 1.4, o.len * 0.82);
  const xInStart = o.xOuter - xSign * reach;
  const xTipIn = xEdgeTip - xSign * o.tipW;

  const outSlopeA = (Math.atan2(yTip - yRail, xEdgeTip - xEdgeStart) * 180) / Math.PI;
  const inStartA = xSign > 0 ? 0 : 180;
  const inTipA = outSlopeA;

  // Rib 0 sits buried strictly inside the bar at `xInStart` spanning `[yRail, yBarInner]` (so outer edge runs flush along `yRail`!).
  // Rib 1 turns cleanly at outer corner `(xEdgeStart, yRail)` while inner throat begins its parabolic sweep at `xInStart + 0.1*reach`.
  // Wait: a clean 2-rib diagonal/parabolic beak where Rib 0 has `out = (xEdgeStart, yRail)` and `in = (xInStart, yBarInner)` has its buried cap connecting `(xInStart, yBarInner)` to `(xEdgeStart, yRail)` — strictly INSIDE the horizontal bar `[yRail, yBarInner]`!
  const p0Out = S(xEdgeStart, yRail, outSlopeA, 0.35);
  const p0In = S(xInStart, yBarInner, inStartA, 0.72);
  const p1Out = S(xEdgeTip, yTip, outSlopeA, 0.35);
  const p1In = S(xTipIn, yTip, inTipA, 0.68);

  const flip = cross(dir(outSlopeA), { x: xEdgeStart - xInStart, y: yRail - yBarInner }) > 0;
  const pair = (inPt: Side, outPt: Side, extra: Partial<Rib> = {}): Rib =>
    flip ? { l: outPt, r: inPt, ...extra } : { l: inPt, r: outPt, ...extra };

  return {
    role: 'bar',
    fair: false,
    ribs: [
      pair(p0In, p0Out, { joint: 'buried', meets: o.meets, round: 0 }),
      pair(p1In, p1Out, { round: o.round ?? 0, joint: 'free', terminal: 'bar' }),
    ],
  };
}

/**
 * Computes the height delta `(yCornerMax - yCenter)` of a `cut()` at angle `cutDeg` along a
 * vertical `90°` stem of width `s`, returning the cut rib whose **highest corner** rests at
 * exact height `yMax`.
 */
export function topAnchorCut(xs: number, s: number, yMax: number, cutDeg: number, opts: RibOptions = {}): Rib {
  const b = opts.b ?? 0;
  const u = dir(cutDeg);
  const across = -u.x;
  const k = 1 / (Math.sign(across || 1) * Math.max(0.2, Math.abs(across)));
  const dyL = u.y * (s / 2) * (1 + b) * k;
  const dyR = -u.y * (s / 2) * (1 - b) * k;
  const yCenter = yMax - Math.max(dyL, dyR);
  return cut(xs + s / 2, yCenter, 90, s, cutDeg, opts);
}

/** Convenience helper computing safe inner serif overhang clamp between two adjacent stems. */
export const innerOverhangCap = (stemGap: number, minBaselineGap = 22): number => Math.max(0, (stemGap - minBaselineGap) / 2);

/** Computes a stroke rib's centerline point cleanly, matching shapes.ts `rib()` geometry. */
export const centerCut = (cx: number, y: number, w: number, deg: number, o: RibOptions = {}): Rib => cut(cx, y, 90, w, deg, o);
export { dist, spring };
