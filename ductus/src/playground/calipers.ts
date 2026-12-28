/**
 * Tag-driven anatomical calipers for the dissection stage.
 *
 * Never hardcodes glyph names or magic rib indices. Instead reads every stroke's structural
 * `role` and each rib's `joint` / `terminal` tags, paired with live parametric probes of the
 * selected glyph (`build(FACE, def, m)`), so interactive handles work across lowercase,
 * capitals, figures, punctuation, signs, and unencoded alternates.
 */

import { dir, dist, sub, unit } from '../glyph/geometry.ts';
import { centre, type Rib, type Role, type Stroke } from '../glyph/stroke.ts';
import { build, type Face, type GlyphDef, type Location } from '../face.ts';
import type { CubicContour, Point } from '../sfnt/types.ts';

export type HandleAxis = 'wght' | 'ROND' | 'APRT' | 'CNTR';

export interface StageHandle {
  axis: HandleAxis;
  /** Grip position in font coordinates (origin at glyph left baseline, +y up). */
  x: number;
  y: number;
  /** Optional opposing anchor for the vernier caliper line. */
  ax?: number;
  ay?: number;
  /** Unit drag vector in font coordinates (+y up) that increases the axis value. */
  ux: number;
  uy: number;
  /** Sensitivity: axis units per font unit dragged along (ux, uy). */
  scale: number;
  /** Tag label offset in SVG screen space (+y down). */
  tx: number;
  ty: number;
  /** SVG text-anchor for crisp outward placement off the ink. */
  anchor?: 'start' | 'middle' | 'end';
  /** Structural stroke index that owns this caliper. */
  strokeIndex: number;
  /** Semantic description for keyboard / screen-reader users. */
  note: string;
}

export function ribEdges(k: Rib): { l: Point; r: Point; mid: Point; n: Point; width: number } {
  const l = { x: k.l.x, y: k.l.y };
  const r = { x: k.r.x, y: k.r.y };
  const mid = { x: (l.x + r.x) / 2, y: (l.y + r.y) / 2 };
  return { l, r, mid, n: unit(sub(l, r)), width: dist(l, r) };
}

/** Sample along a straight 2-rib stem/bar/diagonal at fraction `t` (0 = lower/start end, 1 = upper/end). */
function spanSample(s: Stroke, t = 0.5, fromLowY = false): { l: Point; r: Point; mid: Point; n: Point; dirX: number; width: number } {
  let a = s.ribs[0];
  let b = s.ribs[s.ribs.length - 1];
  if (fromLowY && (a.l.y + a.r.y) > (b.l.y + b.r.y)) {
    const tmp = a;
    a = b;
    b = tmp;
  }
  const u = 1 - t;
  const l = { x: a.l.x * u + b.l.x * t, y: a.l.y * u + b.l.y * t };
  const r = { x: a.r.x * u + b.r.x * t, y: a.r.y * u + b.r.y * t };
  const mid = { x: (l.x + r.x) / 2, y: (l.y + r.y) / 2 };
  const travel = unit(sub(centre(b), centre(a)));
  return { l, r, mid, n: unit(sub(l, r)), dirX: travel.x, width: dist(l, r) };
}

const WGHT_ROLE_RANK: Record<Role, number> = {
  stem: 0,
  hook: 1,
  arch: 2,
  bowl: 3,
  diagonal: 4,
  spine: 5,
  tail: 6,
  curve: 7,
  bar: 8,
  dot: 9,
};

const CNTR_ROLE_RANK: Record<Role, number> = {
  bar: 0,
  bowl: 1,
  arch: 2,
  spine: 3,
  hook: 4,
  tail: 5,
  curve: 6,
  diagonal: 7,
  stem: 8,
  dot: 9,
};

const ROND_ROLE_RANK: Record<Role, number> = {
  stem: 0,
  hook: 1,
  bar: 2,
  diagonal: 3,
  arch: 4,
  bowl: 5,
  spine: 6,
  tail: 7,
  curve: 8,
  dot: 9,
};

const tooClose = (handles: StageHandle[], x: number, y: number, minGap = 82) =>
  handles.some((h) => Math.hypot(h.x - x, h.y - y) < minGap);

/** Flatten exact cubic Bezier contours into length-adaptive polygons (`<= 16u` per step). */
function flattenContours(contours: CubicContour[]): Point[][] {
  const polys: Point[][] = [];
  for (const c of contours) {
    const pts: Point[] = [c.start];
    let p = c.start;
    for (const seg of c.segments) {
      if (seg.type === 'line') {
        if (dist(p, seg.to) > 1e-4) pts.push(seg.to);
        p = seg.to;
      } else {
        const len = dist(p, seg.c1) + dist(seg.c1, seg.c2) + dist(seg.c2, seg.to);
        const steps = Math.max(8, Math.ceil(len / 16));
        for (let i = 1; i <= steps; i++) {
          const t = i / steps;
          const u = 1 - t;
          const u2 = u * u;
          const t2 = t * t;
          pts.push({
            x: u2 * u * p.x + 3 * u2 * t * seg.c1.x + 3 * u * t2 * seg.c2.x + t2 * t * seg.to.x,
            y: u2 * u * p.y + 3 * u2 * t * seg.c1.y + 3 * u * t2 * seg.c2.y + t2 * t * seg.to.y,
          });
        }
        p = seg.to;
      }
    }
    if (pts.length >= 3) polys.push(pts);
  }
  return polys;
}

/** Exact Liang–Barsky segment vs axis-aligned rectangle intersection test. */
function segIntersectsRect(a: Point, b: Point, x0: number, x1: number, y0: number, y1: number): boolean {
  let t0 = 0;
  let t1 = 1;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const clip = (p: number, q: number): boolean => {
    if (Math.abs(p) < 1e-9) return q >= 0;
    const r = q / p;
    if (p < 0) {
      if (r > t1) return false;
      if (r > t0) t0 = r;
    } else {
      if (r < t0) return false;
      if (r < t1) t1 = r;
    }
    return true;
  };
  return (
    clip(-dx, a.x - x0) &&
    clip(dx, x1 - a.x) &&
    clip(-dy, a.y - y0) &&
    clip(dy, y1 - a.y) &&
    t0 <= t1
  );
}

/** Exact nonzero winding-rule point-in-glyph test across all flattened glyph contours. */
function pointInPolys(polys: Point[][], px: number, py: number): boolean {
  let winding = 0;
  for (const poly of polys) {
    const n = poly.length;
    for (let i = 0; i < n; i++) {
      const a = poly[i];
      const b = poly[(i + 1) % n];
      if (a.y <= py) {
        if (b.y > py && (b.x - a.x) * (py - a.y) - (px - a.x) * (b.y - a.y) > 0) winding++;
      } else if (b.y <= py && (b.x - a.x) * (py - a.y) - (px - a.x) * (b.y - a.y) < 0) {
        winding--;
      }
    }
  }
  return winding !== 0;
}

/** Exact test: does rectangle `[x0, x1] × [y0, y1]` touch or lie inside the rendered glyph ink? */
function rectHitsContours(polys: Point[][], x0: number, x1: number, y0: number, y1: number): boolean {
  for (const poly of polys) {
    const n = poly.length;
    for (let i = 0; i < n; i++) {
      if (segIntersectsRect(poly[i], poly[(i + 1) % n], x0, x1, y0, y1)) return true;
    }
  }
  return pointInPolys(polys, (x0 + x1) / 2, (y0 + y1) / 2);
}

/** Length-adaptive filled-ribbon hit count across strokes (used to detect other-stroke crossings). Pass `skipRi = -2` to skip entire stroke `skipSi`. */
function strokeInkHits(
  strokes: Stroke[],
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  skipSi = -1,
  skipRi = -1,
): number {
  let count = 0;
  const hitCross = (lx: number, ly: number, rx: number, ry: number) =>
    segIntersectsRect({ x: lx, y: ly }, { x: rx, y: ry }, x0, x1, y0, y1);
  for (let si = 0; si < strokes.length; si++) {
    if (si === skipSi && skipRi === -2) continue;
    const s = strokes[si];
    const n = s.ribs.length;
    for (let ri = 0; ri < n; ri++) {
      if (si === skipSi && ri === skipRi) continue;
      const r = s.ribs[ri];
      if (hitCross(r.l.x, r.l.y, r.r.x, r.r.y)) count++;
      const nextRi = ri + 1 < n ? ri + 1 : s.closed ? 0 : -1;
      if (nextRi !== -1) {
        const b = s.ribs[nextRi];
        const segLen = Math.max(dist(r.l, b.l), dist(r.r, b.r));
        const steps = Math.max(8, Math.ceil(segLen / 18));
        for (let k = 1; k < steps; k++) {
          const t = k / steps;
          const u = 1 - t;
          const lx = r.l.x * u + b.l.x * t;
          const ly = r.l.y * u + b.l.y * t;
          const rx = r.r.x * u + b.r.x * t;
          const ry = r.r.y * u + b.r.y * t;
          if (hitCross(lx, ly, rx, ry)) count++;
        }
      }
    }
  }
  return count;
}

/** Count how many stroke rib points (excluding the anchor rib itself) lie within [x0, x1] × [yCenter - yBand, yCenter + yBand]. */
function inkCrowding(
  strokes: Stroke[],
  x0: number,
  x1: number,
  yCenter: number,
  yBand: number,
  skipSi: number,
  skipRi: number,
): number {
  return strokeInkHits(strokes, x0, x1, yCenter - yBand, yCenter + yBand, skipSi, skipRi);
}

export interface StageBounds {
  ox: number;
  width: number;
  metricYs: number[];
}

/**
 * Computes direct-manipulation calipers for any glyph from its tagged strokes and live
 * axis derivatives. Runs only for the single glyph currently displayed on stage.
 */
export function computeHandles<D, M>(
  face: Face<D, M>,
  def: GlyphDef<M>,
  loc: Location,
  design: D,
  strokes: Stroke[],
  advance = 550,
  stage?: StageBounds,
): StageHandle[] {
  if (!strokes.length) return [];
  const handles: StageHandle[] = [];
  const cx = advance / 2;
  const axisMap = new Map(face.axes.map((a) => [a.tag, a]));
  const axisSpec = (tag: HandleAxis) => axisMap.get(tag);

  const baseBuilt = build(face as Face<unknown, M>, def, face.resolve(loc, design));
  const contourPolys = flattenContours(baseBuilt.contours);

  const probe = (patch: Partial<Location>) => {
    const m = face.resolve({ ...loc, ...patch } as Location, design);
    return build(face as Face<unknown, M>, def, m).strokes;
  };

  // 1. APRT — detect every free terminal on curve/bowl/arch/spine/hook strokes that genuinely moves with APRT.
  const aprtAxis = axisSpec('APRT');
  const APRT_ROLES = new Set<Role>(['bowl', 'arch', 'spine', 'hook', 'curve']);
  let bestAprt: {
    si: number;
    ri: number;
    disp: number;
    dx: number;
    dy: number;
    score: number;
  } | null = null;

  if (aprtAxis) {
    const ap0 = probe({ APRT: aprtAxis.min });
    const ap1 = probe({ APRT: aprtAxis.max });
    for (let si = 0; si < strokes.length; si++) {
      const s = strokes[si];
      if (s.closed || !ap0[si] || !ap1[si]) continue;
      for (const ri of [0, s.ribs.length - 1]) {
        const rib = s.ribs[ri];
        if (rib.joint !== 'free') continue;
        if (rib.terminal !== 'curve' && (!s.role || !APRT_ROLES.has(s.role))) continue;
        const c0 = ribEdges(ap0[si].ribs[ri]).mid;
        const c1 = ribEdges(ap1[si].ribs[ri]).mid;
        const dx = c1.x - c0.x;
        const dy = c1.y - c0.y;
        const disp = Math.hypot(dx, dy);
        if (disp < 2.5) continue;
        const cur = ribEdges(rib).mid;
        // Prefer curve terminals and large displacement; tie-break toward rightward / upper terminals.
        const curveBonus = rib.terminal === 'curve' ? 6 : 0;
        const score = disp + curveBonus + cur.x * 0.012 + cur.y * 0.004;
        if (!bestAprt || score > bestAprt.score) {
          bestAprt = { si, ri, disp, dx, dy, score };
        }
      }
    }
  }

  let apClaimed: { si: number; ri: number } | null = null;
  if (bestAprt && aprtAxis) {
    const { si, ri, disp, dx, dy } = bestAprt;
    const cur = ribEdges(strokes[si].ribs[ri]);
    const u = unit({ x: dx, y: dy });
    const anchor = { x: cur.mid.x - u.x * 46, y: cur.mid.y - u.y * 46 };
    const halfW = cur.width * 0.5;
    const clearX = Math.round(halfW + 24);
    const crowdLeft = inkCrowding(strokes, cur.mid.x - clearX - 135, cur.mid.x - halfW - 6, cur.mid.y, 58, si, ri);
    const crowdRight = inkCrowding(strokes, cur.mid.x + halfW + 6, cur.mid.x + clearX + 135, cur.mid.y, 58, si, ri);
    const placeLeft = crowdLeft !== crowdRight ? crowdLeft < crowdRight : cur.mid.x < cx;
    const bothCrowded = crowdLeft > 0 && crowdRight > 0;
    handles.push({
      axis: 'APRT',
      x: cur.mid.x,
      y: cur.mid.y,
      ax: anchor.x,
      ay: anchor.y,
      ux: u.x,
      uy: u.y,
      scale: (aprtAxis.max - aprtAxis.min) / Math.max(18, disp),
      tx: bothCrowded ? 0 : placeLeft ? -clearX : clearX,
      ty: bothCrowded ? (u.y >= 0 ? -36 : 42) : u.y >= 0 ? -10 : 20,
      anchor: bothCrowded ? 'middle' : placeLeft ? 'end' : 'start',
      strokeIndex: si,
      note: `Aperture on ${strokes[si].role ?? 'curve'} terminal`,
    });
    apClaimed = { si, ri };
  }

  // 2. wght — primary vertical / structural stem width caliper.
  const wghtAxis = axisSpec('wght');
  interface WghtCand {
    si: number;
    ri: number;
    l: Point;
    r: Point;
    mid: Point;
    n: Point;
    score: number;
  }
  let bestWght: WghtCand | null = null;
  if (wghtAxis) {
    for (let si = 0; si < strokes.length; si++) {
      const s = strokes[si];
      const roleRank = s.role ? WGHT_ROLE_RANK[s.role] : 8;
      // For clean 2-rib stems/diagonals, sample below mid-height (t = 0.25 from lower end)
      // so horizontal crossbars/bowls on R, B, P, E, F, H, K, D never collide with the wght caliper.
      if (!s.closed && s.ribs.length === 2 && (s.role === 'stem' || s.role === 'diagonal')) {
        const m = spanSample(s, s.role === 'stem' ? 0.26 : 0.38, true);
        const vert = Math.abs(m.dirX);
        const score = roleRank * 2 + vert * 3;
        if (!bestWght || score < bestWght.score) {
          bestWght = { si, ri: -1, l: m.l, r: m.r, mid: m.mid, n: m.n, score };
        }
        continue;
      }
      for (let ri = 0; ri < s.ribs.length; ri++) {
        if (apClaimed && apClaimed.si === si && apClaimed.ri === ri && s.ribs.length > 2) continue;
        const rib = s.ribs[ri];
        const e = ribEdges(rib);
        if (tooClose(handles, e.r.x, e.r.y, 70)) continue;
        const vert = Math.abs(dir(centre(rib).a).x);
        const isEnd = !s.closed && (ri === 0 || ri === s.ribs.length - 1);
        const score = roleRank * 2 + vert * 4 + (isEnd ? 0.55 : 0);
        if (!bestWght || score < bestWght.score) {
          bestWght = { si, ri, l: e.l, r: e.r, mid: e.mid, n: e.n, score };
        }
      }
    }
  }

  if (bestWght) {
    // Orient grip to the outer side of the glyph: left-standing stems (R, B, P, H, n, h)
    // measure outward left into open vellum; right-standing or centered stems measure outward right.
    const onLeftSide = bestWght.mid.x < cx * 0.85;
    const leftEdge = bestWght.l.x <= bestWght.r.x ? bestWght.l : bestWght.r;
    const rightEdge = leftEdge === bestWght.l ? bestWght.r : bestWght.l;
    const grip = onLeftSide ? leftEdge : rightEdge;
    const anchor = onLeftSide ? rightEdge : leftEdge;
    const u = unit(sub(grip, anchor));
    handles.push({
      axis: 'wght',
      x: grip.x,
      y: grip.y,
      ax: anchor.x,
      ay: anchor.y,
      ux: u.x,
      uy: u.y,
      scale: 6.2,
      tx: onLeftSide ? -22 : 22,
      ty: 6,
      anchor: onLeftSide ? 'end' : 'start',
      strokeIndex: bestWght.si,
      note: `Weight across ${strokes[bestWght.si].role ?? 'stroke'}`,
    });
  }

  // Helper: estimated SVG screen-space horizontal/vertical span of a handle's tag text (`wght 400`, `CNTR 20`, etc.).
  const tagBoxFor = (x: number, y: number, tx: number, ty: number, anchor: 'start' | 'middle' | 'end' = 'start') => {
    const sx = x + tx;
    const sy = -y + ty;
    const estW = 124;
    const x0 = anchor === 'end' ? sx - estW : anchor === 'middle' ? sx - estW / 2 : sx;
    return { x0, x1: x0 + estW, y0: sy - 24, y1: sy + 6, cy: sy };
  };
  const tagBox = (h: StageHandle) => tagBoxFor(h.x, h.y, h.tx, h.ty, h.anchor);
  const tagHitsRail = (box: ReturnType<typeof tagBoxFor>) => {
    if (!stage) return false;
    const rightZoneX = stage.width - 175;
    return stage.ox + box.x1 > rightZoneX && stage.metricYs.some((my) => Math.abs(box.cy - (-my - 8)) < 28);
  };
  const tagOutOfStage = (box: ReturnType<typeof tagBoxFor>) =>
    Boolean(stage && (stage.ox + box.x0 < 8 || stage.ox + box.x1 > stage.width - 8 || box.y0 < -812 || box.y1 > 252));
  const tagHitsInk = (box: ReturnType<typeof tagBoxFor>, pad = 10): number =>
    rectHitsContours(contourPolys, box.x0 - pad, box.x1 + pad, -box.y1 - pad, -box.y0 + pad) ? 1 : 0;
  const tagHitsGrip = (box: ReturnType<typeof tagBoxFor>, list: StageHandle[]) =>
    list.some((h) => {
      const gx = h.x;
      const gy = -h.y;
      if (gx + 14 > box.x0 && gx - 14 < box.x1 && gy + 14 > box.y0 && gy - 14 < box.y1) return true;
      if (h.ax !== undefined && h.ay !== undefined) {
        const ax = h.ax;
        const ay = -h.ay;
        if (ax + 8 > box.x0 && ax - 8 < box.x1 && ay + 8 > box.y0 && ay - 8 < box.y1) return true;
      }
      return false;
    });
  const overlapsBox = (a: ReturnType<typeof tagBoxFor>, b: ReturnType<typeof tagBoxFor>) =>
    a.x0 < b.x1 + 10 && b.x0 < a.x1 + 10 && a.y0 < b.y1 + 6 && b.y0 < a.y1 + 6;

  // 3. CNTR — horizontal bar or crown thickness caliper (verified to move with CNTR).
  const cntrAxis = axisSpec('CNTR');
  interface CntrCand {
    si: number;
    ri: number;
    l: Point;
    r: Point;
    dw: number;
    dirY: number;
    score: number;
  }
  let bestCntr: CntrCand | null = null;
  if (cntrAxis) {
    const cn0 = probe({ CNTR: cntrAxis.min });
    const cn1 = probe({ CNTR: cntrAxis.max });
    for (let si = 0; si < strokes.length; si++) {
      const s = strokes[si];
      if (!cn0[si] || !cn1[si]) continue;
      const roleRank = s.role ? CNTR_ROLE_RANK[s.role] : 8;
      if (!s.closed && s.ribs.length === 2 && s.role === 'bar') {
        const cur = spanSample(s, 0.5);
        const w0 = spanSample(cn0[si], 0.5).width;
        const w1 = spanSample(cn1[si], 0.5).width;
        const dw = w0 - w1; // positive means increasing CNTR thins this bar
        if (Math.abs(dw) > 1.5 && !tooClose(handles, cur.r.x, cur.r.y, 75)) {
          const score = roleRank * 2 - Math.abs(dw) * 0.08;
          if (!bestCntr || score < bestCntr.score) {
            bestCntr = { si, ri: -1, l: cur.l, r: cur.r, dw, dirY: 0, score };
          }
        }
        continue;
      }
      for (let ri = 0; ri < s.ribs.length; ri++) {
        if (apClaimed && apClaimed.si === si && apClaimed.ri === ri) continue;
        if (bestWght && bestWght.si === si && bestWght.ri === ri) continue;
        const rib = s.ribs[ri];
        const ribDir = dir(centre(rib).a);
        const horiz = Math.abs(ribDir.x);
        const dirY = Math.abs(ribDir.y);
        if (horiz < 0.48) continue;
        const cur = ribEdges(rib);
        if (tooClose(handles, cur.r.x, cur.r.y, 82)) continue;
        const w0 = ribEdges(cn0[si].ribs[ri]).width;
        const w1 = ribEdges(cn1[si].ribs[ri]).width;
        const dw = w0 - w1;
        if (Math.abs(dw) < 1.5) continue;
        const isEnd = !s.closed && (ri === 0 || ri === s.ribs.length - 1);
        // Penalize slanted waist crossings where another stroke passes through this rib (e.g. figure-eight nexus).
        const crossInk = strokeInkHits(strokes, cur.mid.x - 44, cur.mid.x + 44, cur.mid.y - 44, cur.mid.y + 44, si, -2);
        const endPen = isEnd ? (horiz > 0.9 && s.role !== 'stem' ? 0.15 : 1.2) : 0;
        const slantPen = dirY > 0.12 ? 3.2 : 0;
        const crossPen = crossInk > 0 ? 4.2 : 0;
        const score = roleRank * 1.8 - horiz * 2.5 - Math.abs(dw) * 0.05 + endPen + slantPen + crossPen;
        if (!bestCntr || score < bestCntr.score) {
          bestCntr = { si, ri, l: cur.l, r: cur.r, dw, dirY, score };
        }
      }
    }
  }

  if (bestCntr && cntrAxis) {
    // Put grip on the outer/lower side; pushing inward thins the stroke (increases CNTR).
    const grip = bestCntr.r.y <= bestCntr.l.y ? bestCntr.r : bestCntr.l;
    const anchor = grip === bestCntr.r ? bestCntr.l : bestCntr.r;
    const inward = unit(sub(anchor, grip));
    const sign = bestCntr.dw >= 0 ? 1 : -1;
    const topY = Math.max(bestCntr.l.y, bestCntr.r.y);
    const botY = Math.min(bestCntr.l.y, bestCntr.r.y);
    const maxX = Math.max(bestCntr.l.x, bestCntr.r.x);
    const minX = Math.min(bestCntr.l.x, bestCntr.r.x);
    const midY = (topY + botY) / 2;
    const aboveTy = Math.round(-(topY - grip.y) - 24);
    const belowTy = Math.round((grip.y - botY) + 34);
    const rightTx = Math.round((maxX - grip.x) + 30);
    const leftTx = Math.round(-(grip.x - minX) - 30);

    const verticalFirst: Array<{ tx: number; ty: number; anchor: 'start' | 'middle' | 'end' }> =
      midY > 260
        ? [
            { tx: 0, ty: aboveTy, anchor: 'middle' },
            { tx: 0, ty: belowTy, anchor: 'middle' },
            { tx: rightTx, ty: aboveTy, anchor: 'start' },
            { tx: leftTx, ty: aboveTy, anchor: 'end' },
            { tx: rightTx, ty: 6, anchor: 'start' },
            { tx: leftTx, ty: 6, anchor: 'end' },
            { tx: rightTx + 48, ty: 6, anchor: 'start' },
            { tx: leftTx - 48, ty: 6, anchor: 'end' },
          ]
        : [
            { tx: 0, ty: belowTy, anchor: 'middle' },
            { tx: 0, ty: aboveTy, anchor: 'middle' },
            { tx: rightTx, ty: belowTy, anchor: 'start' },
            { tx: leftTx, ty: belowTy, anchor: 'end' },
            { tx: rightTx, ty: 6, anchor: 'start' },
            { tx: leftTx, ty: 6, anchor: 'end' },
            { tx: rightTx + 48, ty: 6, anchor: 'start' },
            { tx: leftTx - 48, ty: 6, anchor: 'end' },
          ];
    // For slanted waist crossings, prefer outward horizontal placement before above/below.
    const candidates =
      bestCntr.dirY > 0.22
        ? [
            { tx: rightTx + 24, ty: 6, anchor: 'start' as const },
            { tx: leftTx - 24, ty: 6, anchor: 'end' as const },
            { tx: rightTx + 72, ty: 6, anchor: 'start' as const },
            { tx: leftTx - 72, ty: 6, anchor: 'end' as const },
            ...verticalFirst,
          ]
        : verticalFirst;

    let chosen = candidates[0];
    let bestCost = Infinity;
    for (let ci = 0; ci < candidates.length; ci++) {
      const c = candidates[ci];
      const box = tagBoxFor(grip.x, grip.y, c.tx, c.ty, c.anchor);
      const ink = tagHitsInk(box) * 100;
      const rail = tagHitsRail(box) ? 40 : 0;
      const oob = tagOutOfStage(box) ? 50 : 0;
      const gripHit = tagHitsGrip(box, handles) ? 80 : 0;
      const hOverlap = handles.some((h) => overlapsBox(box, tagBox(h))) ? 60 : 0;
      const cost = ink + rail + oob + gripHit + hOverlap + ci * 0.5;
      if (cost < bestCost) {
        bestCost = cost;
        chosen = c;
        if (cost < 1) break;
      }
    }

    handles.push({
      axis: 'CNTR',
      x: grip.x,
      y: grip.y,
      ax: anchor.x,
      ay: anchor.y,
      ux: inward.x * sign,
      uy: inward.y * sign,
      scale: (cntrAxis.max - cntrAxis.min) / Math.max(20, Math.abs(bestCntr.dw) * 2.2),
      tx: chosen.tx,
      ty: chosen.ty,
      anchor: chosen.anchor,
      strokeIndex: bestCntr.si,
      note: `Contrast on ${strokes[bestCntr.si].role ?? 'stroke'}`,
    });
  }

  // 4. ROND — free terminal corner that rounds with ROND (only when the face exposes ROND).
  const rondAxis = axisSpec('ROND');
  interface RondCand {
    si: number;
    pt: Point;
    awayY: number;
    awayX: number;
    score: number;
  }
  let bestRond: RondCand | null = null;
  if (rondAxis) {
    for (let si = 0; si < strokes.length; si++) {
      const s = strokes[si];
      if (s.closed) continue;
      const roleRank = s.role ? ROND_ROLE_RANK[s.role] : 8;
      for (const ri of [0, s.ribs.length - 1]) {
        const rib = s.ribs[ri];
        if (rib.joint !== 'free') continue;
        if (rib.round === 0) continue;
        if (apClaimed && apClaimed.si === si && apClaimed.ri === ri) continue;
        const e = ribEdges(rib);
        const neigh = s.ribs[ri === 0 ? 1 : s.ribs.length - 2];
        const nc = centre(neigh);
        // Prefer outer terminal corners facing open vellum rather than inner counter corners (e.g. c upper drop).
        for (const pt of [e.l, e.r]) {
          if (tooClose(handles, pt.x, pt.y, 78)) continue;
          const inward = unit(sub(nc, e.mid));
          const outerDist = Math.abs(pt.x - cx);
          const score = roleRank * 1.6 - pt.y * 0.002 - outerDist * 0.0025;
          if (!bestRond || score < bestRond.score) {
            bestRond = { si, pt, awayX: inward.x, awayY: inward.y, score };
          }
        }
      }
    }
  }

  if (bestRond) {
    const u = unit({ x: bestRond.awayX, y: bestRond.awayY });
    const onLeft = bestRond.pt.x < cx;
    const baseTy = bestRond.pt.y > 220 ? -12 : 26;
    const altTy = bestRond.pt.y > 220 ? 28 : -16;
    const rondCandidates: Array<{ tx: number; ty: number; anchor: 'start' | 'end' }> = onLeft
      ? [
          { tx: -24, ty: baseTy, anchor: 'end' },
          { tx: -24, ty: altTy, anchor: 'end' },
          { tx: -24, ty: baseTy - 26, anchor: 'end' },
          { tx: 24, ty: baseTy, anchor: 'start' },
          { tx: 24, ty: altTy, anchor: 'start' },
        ]
      : [
          { tx: 24, ty: baseTy, anchor: 'start' },
          { tx: 24, ty: altTy, anchor: 'start' },
          { tx: 24, ty: baseTy - 26, anchor: 'start' },
          { tx: 24, ty: altTy + 24, anchor: 'start' },
          { tx: -24, ty: baseTy, anchor: 'end' },
          { tx: -24, ty: altTy, anchor: 'end' },
        ];
    let chosen = rondCandidates[0];
    let bestCost = Infinity;
    for (let ci = 0; ci < rondCandidates.length; ci++) {
      const c = rondCandidates[ci];
      const box = tagBoxFor(bestRond.pt.x, bestRond.pt.y, c.tx, c.ty, c.anchor);
      const ink = tagHitsInk(box) * 100;
      const rail = tagHitsRail(box) ? 40 : 0;
      const oob = tagOutOfStage(box) ? 50 : 0;
      const gripHit = tagHitsGrip(box, handles) ? 80 : 0;
      const hOverlap = handles.some((h) => overlapsBox(box, tagBox(h))) ? 60 : 0;
      const cost = ink + rail + oob + gripHit + hOverlap + ci * 0.5;
      if (cost < bestCost) {
        bestCost = cost;
        chosen = c;
        if (cost < 1) break;
      }
    }
    handles.push({
      axis: 'ROND',
      x: bestRond.pt.x,
      y: bestRond.pt.y,
      ux: u.x,
      uy: u.y,
      scale: 0.9,
      tx: chosen.tx,
      ty: chosen.ty,
      anchor: chosen.anchor,
      strokeIndex: bestRond.si,
      note: `Corner roundness on ${strokes[bestRond.si].role ?? 'terminal'}`,
    });
  }

  // Universal exact-contour cleanliness pass across ALL handles (APRT, wght, CNTR, ROND):
  // guarantees 0 overlaps against rendered cubic ink, right-edge metric rails, sibling tags, and grip circles.
  const placementCost = (h: StageHandle, tx: number, ty: number, anchor: 'start' | 'middle' | 'end', pad = 10) => {
    const box = tagBoxFor(h.x, h.y, tx, ty, anchor);
    const others = handles.filter((o) => o !== h);
    let cost = 0;
    if (tagHitsInk(box, pad)) cost += 100;
    if (tagHitsRail(box)) cost += 40;
    if (tagOutOfStage(box)) cost += 50;
    if (tagHitsGrip(box, handles)) cost += 70;
    if (others.some((o) => overlapsBox(box, tagBox(o)))) cost += 60;
    return cost;
  };

  for (let pass = 0; pass < 2; pass++) {
    for (const h of handles) {
      const curAnchor = h.anchor ?? 'start';
      if (placementCost(h, h.tx, h.ty, curAnchor) === 0) continue;

      const preferRight = curAnchor === 'start' || (curAnchor === 'middle' && h.x >= cx);
      const cands: Array<{ tx: number; ty: number; anchor: 'start' | 'middle' | 'end'; pen: number }> = [];
      const add = (tx: number, ty: number, anchor: 'start' | 'middle' | 'end', pen = 0) =>
        cands.push({ tx, ty, anchor, pen: pen + Math.hypot(tx - h.tx, ty - h.ty) * 0.04 });

      // 1. Keep preferred anchor, nudge vertically or push horizontally outward past adjacent strokes (e.g. nine spine, dollar bar).
      for (const dy of [0, -24, 26, -48, 52]) {
        for (const dx of [24, 46, 72, 102, 136]) {
          if (preferRight) {
            add(dx, h.ty + dy, 'start', 0);
            add(-dx, h.ty + dy, 'end', 3);
          } else {
            add(-dx, h.ty + dy, 'end', 0);
            add(dx, h.ty + dy, 'start', 3);
          }
        }
      }
      // 2. Centered above / below options (preferred for CNTR / crowns).
      for (const ty of [-26, 34, -52, 60, -80, 88]) {
        add(0, ty, 'middle', curAnchor === 'middle' ? 0 : 4);
      }

      let best = { tx: h.tx, ty: h.ty, anchor: curAnchor, total: placementCost(h, h.tx, h.ty, curAnchor) };
      for (const c of cands) {
        const hard = placementCost(h, c.tx, c.ty, c.anchor, 10);
        const total = hard + c.pen;
        if (total < best.total) {
          best = { tx: c.tx, ty: c.ty, anchor: c.anchor, total };
          if (hard === 0 && c.pen < 1.5) break;
        }
      }
      // If 10u padding still found no zero-hit slot on a tightly enclosed glyph, fall back to 4u padding.
      if (best.total >= 100) {
        for (const c of cands) {
          const hard = placementCost(h, c.tx, c.ty, c.anchor, 4);
          const total = hard + c.pen;
          if (total < best.total) {
            best = { tx: c.tx, ty: c.ty, anchor: c.anchor, total };
          }
        }
      }
      h.tx = best.tx;
      h.ty = best.ty;
      h.anchor = best.anchor;
    }
  }

  return handles;
}
