/**
 * Glyph preparation shared by the table builders.
 *
 * API: prepareGlyphs(glyphs, masterLocations): PreparedGlyph[].
 * Contract: glyphs[0] is .notdef; names are unique printable ASCII of at most 63 characters;
 * every glyph has one master per font master, and each of its braces, all sharing contour count,
 * point count and on/off pattern, else the error names the glyph and master. A brace lies within
 * −1…1, at no location the font's masters or the glyph's other braces already sample, and only
 * on a simple glyph. Coordinates and advances are rounded with otRound and must fit int16 /
 * uint16. Bounds cover every point, on and off curve, per master (braces aside), and are null
 * for empty glyphs. A composite has no contours of its own; its components are simple glyphs,
 * each at the origin, and its bounds are theirs together.
 */

import { otRound } from './binary.ts';
import type { GlyphRecord, QuadContour } from './types.ts';

export interface Bounds { xMin: number; yMin: number; xMax: number; yMax: number }

export interface PreparedGlyph {
  name: string;
  unicodes: readonly number[];
  endPts: number[]; // index of each contour's last point
  onCurve: boolean[]; // per point, shared by every master
  components: number[]; // a composite's components by glyph index, each at the origin; empty for a simple glyph
  coords: Int32Array[]; // per master: a simple glyph's points, x0, y0, x1, y1, …; a composite's component offsets, all zero
  braces: { location: Record<string, number>; coords: Int32Array }[]; // a simple glyph's own masters, zero axes omitted
  advances: number[]; // per master
  bounds: (Bounds | null)[]; // per master
}

/** The bounds of two boxes together; null is empty. */
export function union(a: Bounds | null, b: Bounds | null): Bounds | null {
  if (!a || !b) return a ?? b;
  return { xMin: Math.min(a.xMin, b.xMin), yMin: Math.min(a.yMin, b.yMin), xMax: Math.max(a.xMax, b.xMax), yMax: Math.max(a.yMax, b.yMax) };
}

function computeBounds(coords: Int32Array): Bounds | null {
  if (coords.length === 0) return null;
  const b = { xMin: coords[0], yMin: coords[1], xMax: coords[0], yMax: coords[1] };
  for (let k = 2; k < coords.length; k += 2) {
    const x = coords[k];
    const y = coords[k + 1];
    if (x < b.xMin) b.xMin = x;
    if (x > b.xMax) b.xMax = x;
    if (y < b.yMin) b.yMin = y;
    if (y > b.yMax) b.yMax = y;
  }
  return b;
}

/**
 * The font's masters and a glyph's braces, each identified by its location as the font stores
 * it, in F2Dot14: two locations the font cannot tell apart are the same master.
 */
const f2dot14 = (v: number) => Math.round(v * 16384);
const key = (loc: Record<string, number>) => {
  const axes: string[] = [];
  for (const a of Object.keys(loc)) if (f2dot14(loc[a]) !== 0) axes.push(a);
  if (axes.length > 1) axes.sort();
  let s = '';
  for (let i = 0; i < axes.length; i++) {
    const a = axes[i];
    if (i) s += ',';
    s += `${a}=${f2dot14(loc[a])}`;
  }
  return s;
};

function prepareGlyph(glyph: GlyphRecord, masters: ReadonlySet<string>): PreparedGlyph {
  const reference = glyph.masters[0].contours;
  const endPts: number[] = [];
  const onCurve: boolean[] = [];
  for (let c = 0; c < reference.length; c++) {
    const contour = reference[c];
    if (contour.length === 0) throw new Error(`Glyph "${glyph.name}", master 0: contour ${c} is empty`);
    for (let i = 0; i < contour.length; i++) onCurve.push(contour[i].on);
    endPts.push(onCurve.length - 1);
  }
  const ptCount = onCurve.length;
  const refCount = reference.length;

  const coordsOf = (contours: QuadContour[], where: string) => {
    if (contours.length !== refCount) {
      throw new Error(`${where}: ${contours.length} contours, master 0 has ${refCount}`);
    }
    const out = new Int32Array(ptCount * 2);
    let k = 0;
    for (let c = 0; c < refCount; c++) {
      const contour = contours[c];
      const refContour = reference[c];
      if (contour.length !== refContour.length) {
        throw new Error(`${where}: contour ${c} has ${contour.length} points, master 0 has ${refContour.length}`);
      }
      for (let i = 0; i < contour.length; i++) {
        const point = contour[i];
        if (point.on !== refContour[i].on) {
          const kind = (on: boolean) => (on ? 'on-curve' : 'off-curve');
          throw new Error(`${where}: point ${i} of contour ${c} is ${kind(point.on)}, ${kind(!point.on)} in master 0`);
        }
        const rx = otRound(point.x);
        if (!(rx >= -0x8000 && rx <= 0x7fff)) {
          throw new Error(`${where}: coordinate ${point.x} of contour ${c} does not fit int16`);
        }
        const ry = otRound(point.y);
        if (!(ry >= -0x8000 && ry <= 0x7fff)) {
          throw new Error(`${where}: coordinate ${point.y} of contour ${c} does not fit int16`);
        }
        out[k++] = rx;
        out[k++] = ry;
      }
    }
    return out;
  };

  const coords = glyph.masters.map(({ contours }, m) => coordsOf(contours, `Glyph "${glyph.name}", master ${m}`));
  const seen = new Set(masters);
  const braces = (glyph.braces ?? []).map(({ location, contours }) => {
    const where = `Glyph "${glyph.name}", brace at ${key(location) || 'the default'}`;
    if (Object.values(location).some((v) => !(v >= -1 && v <= 1))) throw new Error(`${where}: a coordinate lies outside −1…1`);
    if (seen.has(key(location))) throw new Error(`${where}: a master of the font or of the glyph is already there`);
    seen.add(key(location));
    return { location: Object.fromEntries(Object.entries(location).filter(([, v]) => v !== 0)), coords: coordsOf(contours, where) };
  });

  const advances = advancesOf(glyph);
  return { name: glyph.name, unicodes: glyph.unicodes, endPts, onCurve, components: [], coords, braces, advances, bounds: coords.map(computeBounds) };
}

function advancesOf(glyph: GlyphRecord): number[] {
  return glyph.masters.map(({ advance }, m) => {
    const rounded = otRound(advance);
    if (!(rounded >= 0 && rounded <= 0xffff)) throw new Error(`Glyph "${glyph.name}", master ${m}: advance ${advance} does not fit uint16`);
    return rounded;
  });
}

function prepareComposite(glyph: GlyphRecord, index: ReadonlyMap<string, number>, simple: readonly (PreparedGlyph | null)[]): PreparedGlyph {
  const names = glyph.components!;
  if (names.length === 0) throw new Error(`Glyph "${glyph.name}" is a composite without components`);
  if (glyph.masters.some(({ contours }) => contours.length > 0)) throw new Error(`Glyph "${glyph.name}" is a composite and has contours`);
  if (glyph.braces?.length) throw new Error(`Glyph "${glyph.name}" is a composite and has braces: its components carry them`);
  const parts = names.map((name) => {
    const part = simple[index.get(name) ?? -1];
    if (!part) throw new Error(`Glyph "${glyph.name}": component "${name}" is not a simple glyph of the font`);
    return part;
  });
  const bounds = glyph.masters.map((_, m) => parts.reduce<Bounds | null>((acc, { bounds }) => union(acc, bounds[m]), null));
  return {
    name: glyph.name,
    unicodes: glyph.unicodes,
    endPts: [],
    onCurve: [],
    components: names.map((name) => index.get(name)!),
    coords: glyph.masters.map(() => new Int32Array(2 * names.length)),
    braces: [],
    advances: advancesOf(glyph),
    bounds,
  };
}

export function prepareGlyphs(glyphs: readonly GlyphRecord[], masters: readonly Record<string, number>[]): PreparedGlyph[] {
  if (glyphs[0]?.name !== '.notdef') throw new Error('glyphs[0] must be .notdef');
  const masterCount = masters.length;
  const locations = new Set(masters.map(key));
  const seen = new Set<string>();
  for (const { name, masters } of glyphs) {
    if (masters.length !== masterCount) throw new Error(`Glyph "${name}" has ${masters.length} masters, the font has ${masterCount}`);
    if (!/^[\x21-\x7e]{1,63}$/.test(name)) throw new Error(`Glyph name "${name}" must be 1–63 printable ASCII characters`);
    if (seen.has(name)) throw new Error(`Duplicate glyph name "${name}"`);
    seen.add(name);
  }
  if (glyphs.length > 0xffff) throw new Error(`${glyphs.length} glyphs exceed the 65535 limit`);
  const simple = glyphs.map((glyph) => (glyph.components ? null : prepareGlyph(glyph, locations)));
  const index = new Map(glyphs.map(({ name }, i) => [name, i]));
  return glyphs.map((glyph, i) => simple[i] ?? prepareComposite(glyph, index, simple));
}
