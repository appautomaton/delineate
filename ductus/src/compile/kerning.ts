/**
 * Kerning measured from a face's own outlines: optical spacing by side profiles, offline.
 *
 *   kerningPlaces(face, design)          where kerning varies: the axes that move an advance, on a grid of their levels
 *   measurePlace(face, design, loc, o)   every glyph's side profiles at one place, and the depth the eye sees there
 *   pairKerning(place, l, r)             one pair's shortfall there, and the least kerning that keeps it clear
 *   clearance(place, l, r, k)            how near the two come, set with kerning k
 *   chooseKerning(face, design, o)       the face's kerning: classes and values, as a KerningTable
 *
 * A glyph's side profile is, in bands of `band` units from below the descender to above the
 * ascender, the distance from its edge (the origin on the left, the advance on the right) to
 * its ink, and how far the eye sees into it: the ink's depth closed at `slope` from the ink
 * above and below, so the white under an arm, a bowl or beside a short glyph reaches only as
 * deep as light falling into it at that angle. Two glyphs set side by side leave a gap in each
 * band, the sum of their facing sides as seen. The white between them is the mean gap over the
 * pair's zone, each band depth-limited to the pair's closest approach plus the depth the eye
 * sees, as HT Letterspacer and Kernagic limit a side's white: the eye sees only so far into an
 * open side. The closest approach is between their inks in every band, the zone's and any
 * other where both have ink (a j's hook beside a parenthesis), a difference in height counting
 * `facing` times over, so it moves continuously as a bar thins or a corner rounds.
 *
 * The zone is cap height if either glyph is a capital or a figure, otherwise x-height. The
 * depth is `depth` of the gap between two straight stems in the zone (HH, nn), so it follows
 * the face's spacing as weight and size move it. The depth decides how much is kerned: seen
 * without limit, white adds up and no pair is kerned; seen no deeper than the closest
 * approach, glyphs close until their extremes would meet. At 0.75 the model, run on Geist's
 * own outlines and spacing, gives Geist's kerning with no bias from Thin to Black, net of the
 * kerning Geist gives its own straights (HH −20 at Regular).
 *
 * Spacing is the face's: every glyph was spaced against straights (Tracy), so a glyph beside a
 * straight stem is never kerned. A pair's kerning is how much less white it leaves than its
 * two sides each leave beside a straight (the reference H, in the pair's zone):
 *
 *   k(L, R) = W(L, H) + W(H, R) − W(H, H) − W(L, R)
 *
 * zero whenever one side is straight. Two open sides compound: beside H, the white under T's
 * bar is seen only to the depth beyond the bar's tip, which nearly meets the stem; beside o,
 * whose nearest ink is T's stem, it is seen whole. Kerning only tightens:
 * a pair the measure finds tight is two sides open at one height (VV, TT) or two rounds,
 * which the face's spacing already holds. It never brings two glyphs nearer than `clear` of
 * the gap between two straight stems (nn), measured between their outlines; two glyphs the
 * face sets nearer than `touch` of it (a j's hook under a parenthesis, a Q's tail before a
 * bracket) it sets apart to `touch`.
 */

import type { CubicContour } from '../sfnt/types.ts';
import { kerningOf, type KerningTable } from '../kit/kerning.ts';
import { build, upright, type Face, type Location } from '../face.ts';

export interface KerningOptions {
  /** Band height, font units. */
  band: number;
  /** How the white behind an overhang closes: the side's depth grows at most this much per unit of height from its ink. */
  slope: number;
  /** How two inks at different heights still face each other, for their closest approach: depth per unit of height between them. */
  facing: number;
  /** Facing depth for high quotation marks (`‘ ’ “ ” ' "`), preventing excessive overhang pull against capitals like `A`. */
  quoteFacing?: number;
  /** Characters treated as punctuation marks (excluded from Lu+Ll x-zone narrowing and serif-flange masking). */
  punctuation?: string;
  /** The straight references, capital and lowercase. */
  straight: { cap: string; x: string };
  /** How far the eye sees into a pair's white beyond its closest approach, as a fraction of the gap between two straight stems in its zone. */
  depth: number;
  /** The nearest kerning may bring two glyphs, as a fraction of the gap between two straight lowercase stems. */
  clear: number;
  /** Nearer than this, as a fraction of the same gap, two glyphs touch: kerning sets them this far apart. */
  touch: number;
}

export const KERNING_OPTIONS: KerningOptions = {
  band: 5,
  slope: 1,
  facing: 4,
  quoteFacing: 3.4,
  punctuation: `.,:;!?'"‘’‚“”„-–—()[]{}‹›«»`,
  straight: { cap: 'H', x: 'n' },
  depth: 0.75,
  clear: 0.5,
  touch: 0.25,
};

/**
 * One side of a glyph, per band: how far its ink stands from the edge, Infinity where the band
 * has none, and how far the eye sees into it, the ink's depth closed by `slope` from the ink
 * above and below, so the white under an arm or a bowl, or beside a short glyph, reaches only
 * as deep as the light that falls into it at that angle.
 */
export interface Side {
  ink: Float64Array;
  /** Optional serif-masked ink used for optical white(); falls back to `ink`. Clearance always uses `ink`. */
  opt?: Float64Array;
  seen: Float64Array;
  /** The ink closed by `facing`: what the other side's ink, band by band, meets for the closest approach. */
  faced: Float64Array;
}

/** One glyph at one place: its advance, its zone, and its side profiles. */
export interface Profiled {
  name: string;
  advance: number;
  zone: 'cap' | 'x';
  mark?: boolean;
  left: Side;
  right: Side;
}

export interface Place {
  loc: Location;
  /** Whites of single sides against the straight reference, by side and zone. */
  cache: Map<string, number>;
  glyphs: Map<string, Profiled>;
  /** Band index ranges [from, to) of the two zones. */
  zones: { cap: [number, number]; x: [number, number] };
  /** The depth the eye sees in each zone, beyond a pair's closest approach. */
  depth: { cap: number; x: number };
  /** The nearest kerning may bring two glyphs, and the distance at which they touch, font units. */
  clear: number;
  touch: number;
  /** The straight reference, as a side, and the gap between two of its stems, per zone. */
  straight: { cap: number; x: number };
  band: number;
  slope: number;
  facing: number;
  /** The y of band 0's centre. */
  y0: number;
}

const BOTTOM = -400;
const TOP = 1100;

/** Each contour flattened into a polyline, closed. */
function polylines(contours: readonly CubicContour[], steps = 24): { x: number; y: number }[][] {
  return contours.map((c) => {
    const pts = [c.start];
    let p = c.start;
    for (const s of c.segments) {
      if (s.type === 'line') pts.push(s.to);
      else {
        for (let k = 1; k <= steps; k++) {
          const t = k / steps;
          const u = 1 - t;
          pts.push({
            x: u * u * u * p.x + 3 * u * u * t * s.c1.x + 3 * u * t * t * s.c2.x + t * t * t * s.to.x,
            y: u * u * u * p.y + 3 * u * u * t * s.c1.y + 3 * u * t * t * s.c2.y + t * t * t * s.to.y,
          });
        }
      }
      p = s.to;
    }
    return pts;
  });
}

/** The leftmost and rightmost ink in each band, at its centre line. */
function extents(contours: readonly CubicContour[], band: number, n: number): { min: Float64Array; max: Float64Array } {
  const min = new Float64Array(n).fill(Infinity);
  const max = new Float64Array(n).fill(-Infinity);
  for (const pts of polylines(contours)) {
    for (let k = 0; k < pts.length; k++) {
      const a = pts[k];
      const b = pts[(k + 1) % pts.length];
      if (a.y === b.y) continue;
      const lo = Math.min(a.y, b.y);
      const hi = Math.max(a.y, b.y);
      const i0 = Math.max(0, Math.ceil((lo - BOTTOM) / band - 0.5));
      const i1 = Math.min(n - 1, Math.floor((hi - BOTTOM) / band - 0.5));
      for (let i = i0; i <= i1; i++) {
        const y = BOTTOM + (i + 0.5) * band;
        if (y < lo || y >= hi) continue;
        const x = a.x + ((y - a.y) / (b.y - a.y)) * (b.x - a.x);
        if (x < min[i]) min[i] = x;
        if (x > max[i]) max[i] = x;
      }
    }
  }
  return { min, max };
}

/** A side's ink closed by `slope` per unit of height (`step` a band): a distance transform. */
function seen(ink: Float64Array, step: number, slope: number): Float64Array {
  const out = Float64Array.from(ink);
  const d = slope * step;
  for (let i = 1; i < out.length; i++) out[i] = Math.min(out[i], out[i - 1] + d);
  for (let i = out.length - 2; i >= 0; i--) out[i] = Math.min(out[i], out[i + 1] + d);
  return out;
}

/**
 * The white between a right side `a` and a left side `b` over the bands [z0, z1): each band's
 * gap as the eye sees it, depth-limited to the pair's closest approach plus `depth`. The
 * closest approach is between their inks, a difference in height counting `facing` times
 * over, so it moves continuously as a bar thins past a partner's top or a corner rounds off.
 */
export function white(a: Side, b: Side, [z0, z1]: readonly [number, number], depth: number): number {
  const ak = a.opt ?? a.ink;
  const bk = b.opt ?? b.ink;
  let near = Infinity;
  for (let i = 0; i < ak.length; i++) near = Math.min(near, ak[i] + b.faced[i], a.faced[i] + bk[i]);
  // Two sides that never face each other: as near as they are seen.
  if (near === Infinity) for (let i = z0; i < z1; i++) near = Math.min(near, a.seen[i] + b.seen[i]);
  if (near === Infinity) return NaN;
  let sum = 0;
  for (let i = z0; i < z1; i++) sum += Math.min(a.seen[i] + b.seen[i], near + depth);
  return sum / (z1 - z0);
}

/** A straight stem's side: `s` from the edge in every band of the zone, and no ink elsewhere. */
function straightSide(n: number, s: number, [z0, z1]: readonly [number, number], o: { band: number; slope: number; facing: number }): Side {
  const ink = new Float64Array(n).fill(Infinity).fill(s, z0, z1);
  return { ink, seen: seen(ink, o.band, o.slope), faced: seen(ink, o.band, o.facing) };
}

/** Median gap `a.ink[i] + b.ink[i]` across bands of `[z0, z1)` where both sides have ink (ignores serif tips). */
function straightGap(a: Side, b: Side, [z0, z1]: readonly [number, number]): number {
  const gaps: number[] = [];
  for (let i = z0; i < z1; i++) {
    const g = a.ink[i] + b.ink[i];
    if (Number.isFinite(g)) gaps.push(g);
  }
  if (!gaps.length) return white(a, b, [z0, z1], 0);
  gaps.sort((x, y) => x - y);
  return gaps[Math.floor(gaps.length / 2)];
}

/** True when `side` has a projecting upper overhang above `xHeight` reaching close to or past the edge. */
function hasUpperOverhang(side: Side, [z0, z1]: readonly [number, number], straightX: number): boolean {
  let minUp = Infinity;
  for (let i = z1; i < side.ink.length; i++) if (side.ink[i] < minUp) minUp = side.ink[i];
  if (!(minUp <= 0.15 * straightX)) return false;
  const inZone: number[] = [];
  for (let i = z0; i < z1; i++) if (Number.isFinite(side.ink[i])) inZone.push(side.ink[i]);
  if (!inZone.length) return false;
  inZone.sort((a, b) => a - b);
  return inZone[Math.floor(inZone.length / 2)] - minUp > 0.5 * straightX;
}

/** True when `side` has ink in bands above `xHeight`. */
function hasUpperInk(side: Side, z1: number): boolean {
  for (let i = z1; i < side.ink.length; i++) if (Number.isFinite(side.ink[i])) return true;
  return false;
}

interface SerifBands {
  bot: number;
  top: number;
  overBot: number;
  overTop: number;
}

const QUOTE_NAMES = new Set(['quoteleft', 'quoteright', 'quotedblleft', 'quotedblright', 'quotesingle', 'quotedbl']);

/** Detects top/bottom serif flange heights on a straight reference glyph (0 on sans faces). */
function detectSerifBands(inks: readonly Float64Array[], [z0, z1]: readonly [number, number], straightW: number): SerifBands {
  const span = z1 - z0;
  if (span < 8) return { bot: 0, top: 0, overBot: 0, overTop: 0 };
  const midStart = z0 + Math.floor(span * 0.25);
  const midEnd = z0 + Math.ceil(span * 0.75);
  const maxBand = Math.floor(span * 0.26);
  const minJut = Math.max(8, 0.22 * straightW);
  let bot = 0;
  let top = 0;
  let overBot = 0;
  let overTop = 0;
  for (const ink of inks) {
    const mids: number[] = [];
    for (let i = midStart; i < midEnd; i++) if (Number.isFinite(ink[i])) mids.push(ink[i]);
    if (!mids.length) continue;
    mids.sort((a, b) => a - b);
    const mid = mids[Math.floor(mids.length / 2)];
    let bRun = 0;
    let bMax = 0;
    while (bRun < maxBand && Number.isFinite(ink[z0 + bRun]) && mid - ink[z0 + bRun] > minJut) {
      bMax = Math.max(bMax, mid - ink[z0 + bRun]);
      bRun++;
    }
    if (bRun > 0) {
      bot = Math.max(bot, Math.min(maxBand, bRun + 1));
      overBot = Math.max(overBot, bMax);
    }
    let tRun = 0;
    let tMax = 0;
    while (tRun < maxBand && Number.isFinite(ink[z1 - 1 - tRun]) && mid - ink[z1 - 1 - tRun] > minJut) {
      tMax = Math.max(tMax, mid - ink[z1 - 1 - tRun]);
      tRun++;
    }
    if (tRun > 0) {
      top = Math.max(top, Math.min(maxBand, tRun + 1));
      overTop = Math.max(overTop, tMax);
    }
  }
  return { bot, top, overBot, overTop };
}

/** Clamps serif protrusions back to vertical stem walls for optical white() without over-trimming diagonals (`A, V, W, K`). */
function trimSerifs(ink: Float64Array, [z0, z1]: readonly [number, number], b: SerifBands): Float64Array {
  if (!b.bot && !b.top) return ink;
  const out = Float64Array.from(ink);
  const stemEnd = z0 + Math.floor((z1 - z0) * 0.6);
  const isVerticalBody = (startIdx: number, step: number, ref: number) => {
    for (let k = 1; k <= 8; k++) {
      const idx = startIdx + k * step;
      if (idx < z0 || idx >= z1) break;
      const v = ink[idx];
      if (!Number.isFinite(v) || Math.abs(v - ref) > 8) return false;
    }
    return true;
  };
  if (b.bot > 0 && z0 + b.bot < z1) {
    let ref = Infinity;
    for (let i = z0 + b.bot; i < Math.min(z1, z0 + b.bot + 4); i++) if (ink[i] < ref) ref = ink[i];
    let hasBody = 0;
    for (let i = z0 + b.bot; i < stemEnd; i++) if (Number.isFinite(ink[i])) hasBody++;
    if (Number.isFinite(ref) && hasBody >= 2 && isVerticalBody(z0 + b.bot + 3, 1, ref)) {
      for (let i = z0; i < z0 + b.bot; i++) {
        if (ink[i] < ref && ref - ink[i] <= 1.8 * b.overBot) out[i] = ref;
      }
    }
  }
  const stemStart = z1 - Math.floor((z1 - z0) * 0.6);
  if (b.top > 0 && z1 - b.top > z0) {
    let ref = Infinity;
    for (let i = Math.max(z0, z1 - b.top - 4); i < z1 - b.top; i++) if (ink[i] < ref) ref = ink[i];
    let hasBody = 0;
    for (let i = stemStart; i < z1 - b.top; i++) if (Number.isFinite(ink[i])) hasBody++;
    if (Number.isFinite(ref) && hasBody >= 2 && isVerticalBody(z1 - b.top - 4, -1, ref)) {
      for (let i = z1 - b.top; i < z1; i++) {
        if (ink[i] < ref && ref - ink[i] <= 1.8 * b.overTop) out[i] = ref;
      }
    }
  }
  return out;
}

export function measurePlace<D, M>(
  face: Face<D, M>,
  design: D,
  loc: Location,
  names: readonly string[],
  o: KerningOptions = KERNING_OPTIONS,
  zoneOverride?: ReadonlyMap<string, 'cap' | 'x'>,
  markNames?: ReadonlySet<string>,
): Place {
  const m = face.resolve(loc, design);
  const v = face.vertical(m);
  const n = Math.ceil((TOP - BOTTOM) / o.band);
  const byName = new Map(face.glyphs.map((g) => [g.name, g]));
  const want = new Set([...names, o.straight.cap, o.straight.x]);
  const punct = o.punctuation ?? KERNING_OPTIONS.punctuation!;
  const qFacing = o.quoteFacing ?? o.facing;
  const raw = new Map<string, { advance: number; zone: 'cap' | 'x'; mark: boolean; isQuote: boolean; leftInk: Float64Array; rightInk: Float64Array }>();
  for (const name of want) {
    const def = byName.get(name);
    if (!def) throw new Error(`${face.family} has no glyph "${name}"`);
    const b = build(face as Face<unknown, M>, def, m);
    const { min, max } = extents(upright(face as Face<unknown, M>, b.contours, m), o.band, n);
    const right = max.map((x) => (x === -Infinity ? Infinity : b.advance - x));
    const ch = def.unicode === undefined ? '' : String.fromCodePoint(def.unicode);
    const zone = zoneOverride?.get(name) ?? (/\p{Lu}|\p{Nd}/u.test(ch) ? 'cap' : 'x');
    const mark = markNames ? markNames.has(name) : Boolean(ch && punct.includes(ch));
    const isQuote = QUOTE_NAMES.has(name) || (ch !== '' && `'"‘’“”`.includes(ch));
    raw.set(name, { advance: b.advance, zone, mark, isQuote, leftInk: min, rightInk: right });
  }
  const band = (y: number) => Math.round((y - BOTTOM) / o.band);
  const zones = { cap: [band(0), band(v.capHeight)] as [number, number], x: [band(0), band(v.xHeight)] as [number, number] };
  const unmaskedSide = (ink: Float64Array, facing: number): Side => ({ ink, seen: seen(ink, o.band, o.slope), faced: seen(ink, o.band, facing) });
  const rCap = raw.get(o.straight.cap)!;
  const rX = raw.get(o.straight.x)!;
  const straight = {
    cap: straightGap(unmaskedSide(rCap.rightInk, o.facing), unmaskedSide(rCap.leftInk, o.facing), zones.cap) / 2,
    x: straightGap(unmaskedSide(rX.rightInk, o.facing), unmaskedSide(rX.leftInk, o.facing), zones.x) / 2,
  };
  const serifBands = {
    cap: detectSerifBands([rCap.leftInk, rCap.rightInk], zones.cap, straight.cap),
    x: detectSerifBands([rX.leftInk, rX.rightInk], zones.x, straight.x),
  };
  const makeSide = (ink: Float64Array, zone: 'cap' | 'x', mark: boolean, isQuote: boolean): Side => {
    const facing = isQuote ? qFacing : o.facing;
    const trimmed = mark ? ink : trimSerifs(ink, zones[zone], serifBands[zone]);
    const opt = trimmed === ink ? undefined : trimmed;
    const src = opt ?? ink;
    return { ink, ...(opt ? { opt } : {}), seen: seen(src, o.band, o.slope), faced: seen(src, o.band, facing) };
  };
  const glyphs = new Map<string, Profiled>();
  for (const [name, g] of raw) {
    glyphs.set(name, {
      name,
      advance: g.advance,
      zone: g.zone,
      mark: g.mark,
      left: makeSide(g.leftInk, g.zone, g.mark, g.isQuote),
      right: makeSide(g.rightInk, g.zone, g.mark, g.isQuote),
    });
  }
  const depth = { cap: o.depth * 2 * straight.cap, x: o.depth * 2 * straight.x };
  return { loc, cache: new Map(), glyphs, zones, depth, clear: o.clear * 2 * straight.x, touch: o.touch * 2 * straight.x, straight, band: o.band, slope: o.slope, facing: o.facing, y0: BOTTOM + o.band / 2 };
}

/** Reference straight height: cap if either is cap/figure (since capitals are spaced against H_cap). */
const zoneOf = (l: Profiled, r: Profiled) => (l.zone === 'cap' || r.zone === 'cap' ? 'cap' : 'x');

/** Kerning k sets the pair this near: the least distance between their facing profiles, vertical separation counting twice. */
export function clearance(p: Place, l: string, r: string, k: number): number {
  const a = p.glyphs.get(l)!.right.ink;
  const b = p.glyphs.get(r)!.left.ink;
  const len = a.length;
  const step = p.band * 2;
  let best = Infinity;
  // Same-band pass first to tighten `best` immediately before scanning neighboring bands.
  for (let i = 0; i < len; i++) {
    const ai = a[i];
    const bi = b[i];
    if (ai === Infinity || bi === Infinity) continue;
    const dx = ai + bi + k;
    const d = dx > 0 ? dx : 0;
    if (d < best) best = d;
  }
  if (best === 0) return 0;
  let best2 = best * best;
  for (let i = 0; i < len; i++) {
    const ai = a[i];
    if (ai === Infinity) continue;
    const span = Number.isFinite(best) ? Math.floor(best / step) : len;
    const j0 = i - span > 0 ? i - span : 0;
    const j1 = i + span < len ? i + span : len - 1;
    for (let j = j0; j <= j1; j++) {
      const bj = b[j];
      if (bj === Infinity) continue;
      const dy = (i > j ? i - j : j - i) * step;
      const dy2 = dy * dy;
      if (dy2 >= best2) continue;
      const dx = ai + bj + k;
      const d2 = dx > 0 ? dx * dx + dy2 : dy2;
      if (d2 < best2) {
        best2 = d2;
        best = Math.sqrt(d2);
      }
    }
  }
  return best;
}

let chordScratch = new Float64Array(128);

/** The least kerning that keeps the pair `c` apart. */
export function floorFor(p: Place, l: string, r: string, c: number): number {
  const a = p.glyphs.get(l)!.right.ink;
  const b = p.glyphs.get(r)!.left.ink;
  const step = p.band * 2;
  const reach = Math.ceil(c / step);
  if (reach <= 0) return -Infinity;
  if (reach > chordScratch.length) chordScratch = new Float64Array(reach * 2);
  const c2 = c * c;
  for (let d = 0; d < reach; d++) {
    const dy = d * step;
    chordScratch[d] = dy < c ? Math.sqrt(c2 - dy * dy) : -Infinity;
  }
  const len = a.length;
  let floor = -Infinity;
  for (let i = 0; i < len; i++) {
    const ai = a[i];
    if (ai === Infinity) continue;
    const j0 = i - reach + 1 > 0 ? i - reach + 1 : 0;
    const j1 = i + reach < len ? i + reach : len;
    for (let j = j0; j < j1; j++) {
      const bj = b[j];
      if (bj === Infinity) continue;
      const req = chordScratch[i >= j ? i - j : j - i];
      if (req === -Infinity) continue;
      const v = req - ai - bj;
      if (v > floor) floor = v;
    }
  }
  return floor;
}

export interface PairKerning {
  /** What the pair's white falls short of, font units: negative tightens. */
  k: number;
  /** The least kerning that keeps it `clear` apart, and `touch` apart. */
  floor: number;
  touch: number;
}

export function pairKerning(p: Place, l: string, r: string): PairKerning {
  const L = p.glyphs.get(l)!;
  const R = p.glyphs.get(r)!;
  const refZone = zoneOf(L, R);
  // Evaluate optical white across [0, xHeight] when Lu precedes Ll so dead air above x-height
  // does not dilute shortfall, while measuring L against H_cap across capHeight where L was spaced.
  const isLuLl = !L.mark && !R.mark && L.zone === 'cap' && R.zone === 'x';
  const sumZone = isLuLl ? 'x' : refZone;
  const z = p.zones[sumZone];
  const rz = p.zones[refZone];
  const d = p.depth[refZone];
  // A side against the straight reference, cached: it is the same in every pair.
  const against = (key: string, f: (h: Side) => number) => {
    let v = p.cache.get(key);
    if (v === undefined) p.cache.set(key, (v = f(straightSide(L.right.ink.length, p.straight[refZone], rz, p))));
    return v;
  };
  const leftZoneKey = isLuLl ? refZone : sumZone;
  const lz = isLuLl ? rz : z;
  const k =
    against(`${l} ${refZone}:${leftZoneKey}`, (h) => white(L.right, h, lz, d)) -
    against(` ${refZone}:${leftZoneKey}`, (h) => white(h, h, lz, d)) +
    against(` ${r} ${refZone}:${sumZone}`, (h) => white(h, R.left, z, d)) -
    white(L.right, R.left, z, d);
  return { k, floor: floorFor(p, l, r, p.clear), touch: floorFor(p, l, r, p.touch) };
}

/**
 * The axes that vary kerning: those that move advances AND whose full multi-axis corner grid is
 * spanned by `face.masters` (so GDEF ItemVariationStore never extrapolates an unmodeled 3-way
 * region). On all other axes kerning holds, bounded by their extremes and corners.
 */
export function kerningPlaces<D, M>(face: Face<D, M>, design: D): { axes: Record<string, number[]>; grid: Location[] } {
  const advances = (loc: Location) => {
    const m = face.resolve(loc, design);
    return face.glyphs.map((g) => Math.round(g.draw(m).advance)).join(',');
  };
  const base = Object.fromEntries(face.axes.map((a) => [a.tag, a.default]));
  const at0 = advances(base);
  const masterSet = new Set(
    [
      base,
      ...face.axes.flatMap((a) => [a.min, a.max].map((v) => ({ ...base, [a.tag]: v }))),
      ...face.masters.map((loc) => ({ ...base, ...loc })),
    ].map((loc) => face.axes.map((a) => `${a.tag}=${loc[a.tag] ?? a.default}`).join(',')),
  );
  const coveredByMasters = (candidate: Record<string, number[]>): boolean => {
    let corners: Location[] = [base];
    for (const [tag, levels] of Object.entries(candidate)) {
      const a = face.axes.find((x) => x.tag === tag)!;
      const ends = [...new Set([a.min, a.default, a.max])].filter((v) => levels.includes(v));
      corners = corners.flatMap((c) => ends.map((v) => ({ ...c, [tag]: v })));
    }
    return corners.every((c) => masterSet.has(face.axes.map((a) => `${a.tag}=${c[a.tag] ?? a.default}`).join(',')));
  };
  const axes: Record<string, number[]> = {};
  for (const a of face.axes) {
    // An axis that runs from one design to another is measured at each design it passes.
    const levels = [...new Set([a.min, a.default, a.max, ...(a.morph ? (a.stops ?? []).map((s) => s.value) : [])])].sort((x, y) => x - y);
    if (!levels.some((v) => advances({ ...base, [a.tag]: v }) !== at0)) continue;
    if (coveredByMasters({ ...axes, [a.tag]: levels })) axes[a.tag] = levels;
  }
  let grid: Location[] = [base];
  for (const [tag, levels] of Object.entries(axes)) grid = grid.flatMap((l) => levels.map((v) => ({ ...l, [tag]: v })));
  return { axes, grid };
}

export interface ChooseOptions extends KerningOptions {
  /** A pair is kerned only where, at some place, it moves at least this far. */
  threshold: number;
  /** Two glyphs share a class while their kerning against every other glyph, everywhere, differs by at most this, font units. */
  tolerance: number;
  /** The punctuation kerned beside letters. */
  punctuation: string;
  /** Whether the face's spacing is right as it stands: two letters it sets near are left near, and only two that run into each other are set apart. */
  trust?: boolean;
  /** The fraction of its shortfall a pair closes beside punctuation, whose white is read with the word space beside it. */
  marks: number;
}

export const CHOOSE_OPTIONS: ChooseOptions = { ...KERNING_OPTIONS, threshold: 10, tolerance: 20, punctuation: `.,:;!?'"‘’‚“”„-–—()[]{}`, marks: 0.8 };

/** Two serifs that meet by no more than this have not run into each other, font units. */
const MEETS = 8;

export interface Chosen {
  table: KerningTable;
  /** The glyphs measured; tabular figures are not. */
  glyphs: string[];
  tabular: boolean;
  /** Each place of the grid: its depths, clearance and touch. */
  places: { loc: Location; depth: { cap: number; x: number }; clear: number; touch: number }[];
  /** Per axis held: how far the measure at its ends would move a kerned pair, at most, which pair, and how many past the threshold. */
  held: Record<string, { by: number; pair: string; past: number }>;
  /** How far a kerned glyph pair strays from its classes' value, at most, and where. */
  spread: { by: number; pair: string };
  /** The nearest any kerned glyph pair comes, at every place checked, as a fraction of the distance it must keep. */
  nearest: { by: number; pair: string; loc: Location };
  /** How many places were checked for it. */
  checked: number;
  /** Each glyph's class, left and right. */
  classOf: { left: Map<string, string>; right: Map<string, string> };
}

/** Complete-linkage clusters of rows that differ within `tolerance` everywhere; all-zero rows in none. */
function cluster(names: readonly string[], row: (n: string) => Float64Array, tolerance: number): string[][] {
  const live = names.filter((n) => row(n).some((v) => v !== 0));
  const rows = live.map(row);
  const far = (a: Float64Array, b: Float64Array) => {
    let d = 0;
    for (let i = 0; i < a.length; i++) d = Math.max(d, Math.abs(a[i] - b[i]));
    return d;
  };
  const dist = rows.map((a) => rows.map((b) => far(a, b)));
  let groups = live.map((_, i) => [i]);
  for (;;) {
    let best: [number, number] | null = null;
    let bestD = Infinity;
    for (let i = 0; i < groups.length; i++) {
      for (let j = i + 1; j < groups.length; j++) {
        let d = 0;
        for (const a of groups[i]) for (const b of groups[j]) d = Math.max(d, dist[a][b]);
        if (d < bestD) (bestD = d), (best = [i, j]);
      }
    }
    if (!best || bestD > tolerance) break;
    const [i, j] = best;
    groups[i] = [...groups[i], ...groups[j]].sort((a, b) => a - b);
    groups = groups.filter((_, k) => k !== j);
  }
  return groups.map((g) => g.map((i) => live[i])).sort((a, b) => names.indexOf(a[0]) - names.indexOf(b[0]));
}

/**
 * The face's kerning, measured. Every candidate pair at each place of the grid closes its
 * shortfall (beside punctuation `marks` of it, where the references close 0.6 to 0.9 of
 * it), never nearer than `clear` at that place or where any axis held stands at an end,
 * and a pair the face sets nearer than `touch` is set apart to it; a pair is kept where it
 * moves `threshold` somewhere. Then glyphs are grouped by side into classes, each
 * class pair the mean of its glyph pairs, bounded so that none of them comes nearer than it
 * may; and every kerned glyph pair is checked, at the grid, at every axis's ends and between
 * the grid's levels, for how near it comes.
 *
 * The glyphs are the letters, the punctuation set beside them, and the figures unless they
 * share one advance (tabular figures are never kerned). A figure and a point, comma or colon beside it
 * are never tightened: 5.4 must not read as 54.
 */
export function chooseKerning<D, M>(face: Face<D, M>, design: D, o: ChooseOptions = CHOOSE_OPTIONS): Chosen {
  const { axes, grid } = kerningPlaces(face, design);
  const byName = new Map(face.glyphs.map((g) => [g.name, g]));
  const char = (g: Face<D, M>['glyphs'][number]) => (g.unicode === undefined ? '' : String.fromCodePoint(g.unicode));
  const letter = new Set(face.glyphs.filter((g) => /\p{L}/u.test(char(g))).map((g) => g.name));
  const figures = face.glyphs.filter((g) => /\p{Nd}/u.test(char(g)));
  const tabular = figures.length > 1 && grid.every((loc) => new Set(figures.map((g) => Math.round(g.draw(face.resolve(loc, design)).advance))).size === 1);
  const mark = new Set(face.glyphs.filter((g) => char(g) && o.punctuation.includes(char(g))).map((g) => g.name));
  const zoneOverride = new Map<string, 'cap' | 'x'>();
  const propFig = new Set<string>();
  if (!tabular) for (const g of figures) propFig.add(g.name);

  // Propagate letter / proportional-figure / punctuation classification & zone to unencoded GSUB alternates.
  const figureNames = new Set(figures.map((g) => g.name));
  let changed = true;
  while (changed) {
    changed = false;
    for (const feat of face.features ?? []) {
      if (feat.single) {
        const figTargets: string[] = [];
        for (const [from, to] of Object.entries(feat.single)) {
          if (!byName.has(to)) continue;
          if (letter.has(from) && !letter.has(to)) (letter.add(to), (changed = true));
          if (mark.has(from) && !mark.has(to)) (mark.add(to), (changed = true));
          if (figureNames.has(from)) {
            if (!figureNames.has(to)) (figureNames.add(to), (changed = true));
            figTargets.push(to);
          }
          const fromDef = byName.get(from);
          const fromCh = fromDef ? char(fromDef) : '';
          const inheritedZone = zoneOverride.get(from) ?? (/\p{Lu}|\p{Nd}/u.test(fromCh) || figureNames.has(from) ? 'cap' : undefined);
          if (inheritedZone && !zoneOverride.has(to)) (zoneOverride.set(to, inheritedZone), (changed = true));
        }
        if (figTargets.length > 1) {
          const figTargetDefs = figTargets.map((n) => byName.get(n)!);
          const targetTabular = grid.every((loc) => new Set(figTargetDefs.map((g) => Math.round(g.draw(face.resolve(loc, design)).advance))).size === 1);
          if (!targetTabular) for (const n of figTargets) propFig.add(n);
        }
      }
      if (feat.ligatures) {
        for (const [comps, lig] of feat.ligatures) {
          if (!byName.has(lig)) continue;
          if (comps.every((c) => letter.has(c)) && !letter.has(lig)) (letter.add(lig), (changed = true));
          if (
            !zoneOverride.has(lig) &&
            comps.some((c) => zoneOverride.get(c) === 'cap' || (byName.get(c) && /\p{Lu}|\p{Nd}/u.test(char(byName.get(c)!))))
          ) {
            zoneOverride.set(lig, 'cap');
            changed = true;
          }
        }
      }
    }
  }

  const names = face.glyphs
    .filter((g) => letter.has(g.name) || mark.has(g.name) || propFig.has(g.name))
    .map((g) => g.name);
  const pairs = names.flatMap((l) =>
    names
      .filter((r) => letter.has(l) || letter.has(r) || (propFig.has(l) && (propFig.has(r) || mark.has(r))) || (mark.has(l) && propFig.has(r)))
      .map((r) => [l, r] as const),
  );
  const key = (l: string, r: string) => `${l} ${r}`;
  const n = grid.length;

  // At each place of the grid: the measure, and the floors there and at every held axis's ends.
  const measured = grid.map((loc) => measurePlace(face, design, loc, names, o, zoneOverride, mark));
  const overhangPair = (p: Place, l: string, r: string): boolean => {
    if (!letter.has(l) || !mark.has(r)) return false;
    const L = p.glyphs.get(l)!;
    const R = p.glyphs.get(r)!;
    return L.zone === 'x' && hasUpperOverhang(L.right, p.zones.x, p.straight.x) && hasUpperInk(R.left, p.zones.x[1]);
  };
  const model = (p: Place, l: string, r: string) => {
    const rawK = pairKerning(p, l, r).k;
    if (rawK > 0 && overhangPair(p, l, r)) {
      // An overhang that comes nowhere near the mark asks for nothing.
      const near = floorFor(p, l, r, 0.90 * p.straight.x);
      return near === -Infinity ? 0 : Math.min(rawK * o.marks, near);
    }
    return (mark.has(l) || mark.has(r) ? o.marks : 1) * Math.min(rawK, 0);
  };
  const sepFloor = (p: Place, l: string, r: string) =>
    o.trust && letter.has(l) && letter.has(r) && clearance(p, l, r, 0) > -MEETS
      ? -Infinity
      : overhangPair(p, l, r) ? floorFor(p, l, r, Math.max(p.touch, 0.78 * p.straight.x)) : floorFor(p, l, r, p.touch);
  const pointed = new Set(face.glyphs.filter((g) => char(g) && '.,:'.includes(char(g))).map((g) => g.name));
  const decimal = new Set(pairs.filter(([l, r]) => (propFig.has(l) && pointed.has(r)) || (pointed.has(l) && propFig.has(r))).map(([l, r]) => key(l, r)));
  const own = new Map(pairs.map(([l, r]) => [key(l, r), measured.map((p) => (decimal.has(key(l, r)) ? 0 : model(p, l, r)))]));
  const clearAt = new Map(pairs.map(([l, r]) => [key(l, r), measured.map((p) => floorFor(p, l, r, p.clear))]));
  const touchAt = new Map(pairs.map(([l, r]) => [key(l, r), measured.map((p) => sepFloor(p, l, r))]));
  const ends: Place[][] = [];
  const held: Chosen['held'] = {};
  const moved: Record<string, Map<string, number>> = {};
  for (const a of face.axes) {
    if (a.tag in axes) continue;
    moved[a.tag] = new Map();
    for (const v of [a.min, a.max]) {
      if (v === a.default) continue;
      const places = grid.map((loc) => measurePlace(face, design, { ...loc, [a.tag]: v }, names, o, zoneOverride, mark));
      ends.push(places);
      places.forEach((p, g) => {
        for (const [l, r] of pairs) {
          const k = key(l, r);
          const c = clearAt.get(k)!;
          const t = touchAt.get(k)!;
          c[g] = Math.max(c[g], floorFor(p, l, r, p.clear));
          t[g] = Math.max(t[g], sepFloor(p, l, r));
          const by = Math.abs(model(p, l, r) - own.get(k)![g]);
          if (by > (moved[a.tag].get(k) ?? 0)) moved[a.tag].set(k, by);
        }
      });
    }
  }
  // The held axes' ends together: kerning holds across them all, and a font draws their corners,
  // where two thinnings or roundings can close a pair that each alone leaves clear.
  const heldEnds = face.axes.filter((a) => !(a.tag in axes)).map((a) => [a.min, a.max].filter((v) => v !== a.default).map((v) => [a.tag, v] as const));
  const corners: Location[] = heldEnds.reduce<Location[]>((acc, opts) => acc.flatMap((c) => [c, ...opts.map(([t, v]) => ({ ...c, [t]: v }))]), [{}]);
  for (const corner of corners.filter((c) => Object.keys(c).length >= 2)) {
    const places = grid.map((loc) => measurePlace(face, design, { ...loc, ...corner }, names, o, zoneOverride, mark));
    ends.push(places);
    places.forEach((p, g) => {
      for (const [l, r] of pairs) {
        const k = key(l, r);
        clearAt.get(k)![g] = Math.max(clearAt.get(k)![g], floorFor(p, l, r, p.clear));
        touchAt.get(k)![g] = Math.max(touchAt.get(k)![g], sepFloor(p, l, r));
      }
    });
  }
  // Between the levels: the midpoint of every axis's span, alone and together. Their floors bind
  // every corner of their cell, so the values between, which run linearly, keep them too. Halfway
  // between two designs (an axis that morphs) a pair need only not touch, and each corner gives way
  // for it by no more than its share, or a T whose slab hangs over a y would keep the sans's T from it too.
  const levelsOf = Object.entries(axes);
  const cells: { loc: Location; corners: number[] }[] = [];
  const indexOf = (loc: Location) => grid.findIndex((g) => levelsOf.every(([t]) => g[t] === loc[t]));
  const spans = (levels: number[]) => levels.slice(1).map((v, i) => [levels[i], v] as const);
  // Each cell of the grid, and each face of one (one axis between levels, the rest at a level).
  const choices = levelsOf.map(([, levels]) => [...levels.map((v) => ({ at: v, between: null as null | readonly [number, number] })), ...spans(levels).map((sp) => ({ at: (sp[0] + sp[1]) / 2, between: sp }))]);
  let combos: { loc: Location; corners: Location[] }[] = [{ loc: { ...grid[0] }, corners: [{ ...grid[0] }] }];
  levelsOf.forEach(([t], k) => {
    combos = combos.flatMap((c) =>
      choices[k].map((ch) => ({
        loc: { ...c.loc, [t]: ch.at },
        corners: ch.between ? c.corners.flatMap((l) => ch.between!.map((v) => ({ ...l, [t]: v }))) : c.corners.map((l) => ({ ...l, [t]: ch.at })),
      })),
    );
  });
  for (const c of combos) if (c.corners.length > 1) cells.push({ loc: c.loc, corners: c.corners.map(indexOf) });
  const middles = cells.map((c) => measurePlace(face, design, c.loc, names, o, zoneOverride, mark));
  const morphs = (loc: Location) => face.axes.some((a) => a.morph && a.tag in axes && !axes[a.tag].includes(loc[a.tag]));
  middles.forEach((p, m) => {
    const at = cells[m].corners;
    const between = morphs(p.loc);
    for (const [l, r] of pairs) {
      const k = key(l, r);
      const ft = sepFloor(p, l, r);
      const c = clearAt.get(k)!;
      const t = touchAt.get(k)!;
      if (!between || ft > 0) {
        const fc = floorFor(p, l, r, p.clear);
        for (const g of at) {
          c[g] = Math.max(c[g], fc);
          t[g] = Math.max(t[g], ft);
        }
        continue;
      }
      // The pair's value here is the mean of its corners'. What that lacks is shared by those that can still give.
      const value = (g: number) => Math.min(0, Math.max(own.get(k)![g], c[g]));
      for (let pass = 0; pass < at.length; pass++) {
        const lacks = ft * at.length - at.reduce((s, g) => s + value(g), 0);
        const open = at.filter((g) => value(g) < 0);
        if (lacks <= 1e-6 || !open.length) break;
        for (const g of open) c[g] = value(g) + lacks / open.length;
      }
    }
  });

  // Tightened only as far as clear allows, and never left touching.
  const bound = (k: string, g: number) => Math.max(touchAt.get(k)![g], decimal.has(k) ? 0 : Math.min(0, clearAt.get(k)![g]));
  const raw = new Map(pairs.map(([l, r]) => {
    const k = key(l, r);
    return [k, own.get(k)!.map((v, g) => Math.max(v > 0 ? v : Math.min(0, Math.max(v, clearAt.get(k)![g])), touchAt.get(k)![g]))];
  }));
  for (const v of raw.values()) if (v.every((x) => Math.abs(x) < o.threshold)) v.fill(0);
  for (const [tag, m] of Object.entries(moved)) {
    held[tag] = { by: 0, pair: '', past: 0 };
    for (const [k, by] of m) {
      if (raw.get(k)!.every((v) => v === 0)) continue;
      if (by > held[tag].by) held[tag] = { ...held[tag], by, pair: k };
      if (by >= o.threshold) held[tag].past++;
    }
  }

  // Classes by side: a left glyph's row is its kerning before every right glyph, at every place.
  const zero = new Array<number>(n).fill(0);
  const rowOf = (l: string) => Float64Array.from(names.flatMap((r) => raw.get(key(l, r)) ?? zero));
  const colOf = (r: string) => Float64Array.from(names.flatMap((l) => raw.get(key(l, r)) ?? zero));
  const lefts = cluster(names, rowOf, o.tolerance);
  const rights = cluster(names, colOf, o.tolerance);
  const named = (groups: string[][]) => Object.fromEntries(groups.map((g) => [g[0], g]));
  const table: KerningTable = { axes, left: named(lefts), right: named(rights), pairs: {} };

  // Each class pair: the mean of its glyph pairs, bounded by every one of them.
  let spread = { by: 0, pair: '' };
  for (const L of lefts) {
    for (const R of rights) {
      const members = L.flatMap((l) => R.filter((r) => raw.has(key(l, r))).map((r) => key(l, r)));
      if (!members.length) continue;
      const values = grid.map((_, g) => {
        const mean = members.reduce((s, k) => s + raw.get(k)![g], 0) / members.length;
        const least = Math.max(...members.map((k) => bound(k, g)));
        return Math.max(Math.round(mean), Math.ceil(least));
      });
      if (values.every((v) => Math.abs(v) < o.threshold)) continue;
      (table.pairs[L[0]] ??= {})[R[0]] = values;
      for (const k of members) {
        const by = Math.max(...raw.get(k)!.map((v, g) => Math.abs(v - values[g])));
        if (by > spread.by) spread = { by, pair: k };
      }
    }
  }

  // Every kerned glyph pair, wherever checked: never touching, and tightened never nearer than clear (or than it stood).
  const classOf = { left: new Map(lefts.flatMap((g) => g.map((x) => [x, g[0]] as const))), right: new Map(rights.flatMap((g) => g.map((x) => [x, g[0]] as const))) };
  const at = kerningOf(table);
  let nearest = { by: Infinity, pair: '', loc: {} as Location };
  let checked = 0;
  const check = (p: Place) => {
    checked++;
    const values = new Map(at(p.loc).pairs.map(([l, r, v]) => [key(l, r), v]));
    for (const [l, r] of pairs) {
      const v = values.get(key(classOf.left.get(l)!, classOf.right.get(r)!));
      if (!v) continue;
      const near = clearance(p, l, r, v);
      const must = v < 0 ? Math.min(morphs(p.loc) ? p.touch : p.clear, clearance(p, l, r, 0)) : p.touch;
      const by = near / must;
      if (by < nearest.by) nearest = { by, pair: key(l, r), loc: p.loc };
    }
  };
  measured.forEach(check);
  ends.flat().forEach(check);
  middles.forEach(check);

  return {
    table,
    glyphs: names,
    tabular,
    places: measured.map((p) => ({ loc: p.loc, depth: p.depth, clear: p.clear, touch: p.touch })),
    held,
    spread,
    nearest,
    checked,
    classOf,
  };
}
