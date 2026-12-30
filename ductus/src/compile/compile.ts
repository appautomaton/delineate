/**
 * A face, compiled: code in, a variable color font out.
 *
 *   space(face, target?)                the axes a target varies, and where it holds the rest
 *   masters(space, extra)               the default, each axis's extremes, then the face's masters
 *   braces(space, shared, locations)    one glyph's own masters: its braces projected, none shared
 *   unclosed(space, shared, own)        projections of a glyph's own masters that are no master
 *   kerning(face, ms)                   the face's kerning at each master, as the font stores it
 *   compile(face, design?, target?)     the font bytes (with fvar/gvar/HVAR/STAT, COLR/CPAL stroke layers, GPOS kerning)
 *
 * A letter is a function of the location; the font is that function sampled at the
 * masters and interpolated between them; how far the two differ is measured in
 * fidelity.ts. When `target.color` is set, every glyph with strokes emits each as a
 * COLR v0 layer glyph mapped to a 4-slot CPAL table and a composite base glyph;
 * otherwise each glyph compiles directly as a plain simple glyph (`OVERLAP_SIMPLE`).
 *
 * A target (face.ts) compiles a face with some of its axes: the face's masters projected
 * onto them, each drawn where the target holds the rest. The default target is the first.
 * A glyph with braces is also drawn at them, projected the same way; its layers carry them,
 * converted to quadratics with its other masters, and vary on a model of their own (gvar.ts).
 * A face that kerns is asked for its kerning at the same masters, so its pairs vary with them.
 */

import { cubicToQuadratic, zeroSegments } from '../outline/convert.ts';
import { buildFont, createFontBuildCache, type FontBuildCache } from '../sfnt/font.ts';
import type { ClassKerning, ColrLayer, FontSource, GlyphRecord, GsubFeature } from '../sfnt/types.ts';
import { normalizeValue } from '../variation/model.ts';
import { PALETTES, build, type AxisSpec, type Face, type FeatureSpec, type GlyphDef, type Location, type Target } from '../face.ts';

/** The space of a target's font: the axes it varies, and every other axis where it is held. */
export interface Space {
  axes: AxisSpec[];
  pin: Location;
}

/** The face's default target: its first. */
export const defaultTarget = (face: Face<any, any>): Target => Object.values(face.targets)[0];

export function space(face: Face<any, any>, target: Target = defaultTarget(face)): Space {
  const tags = new Set(face.axes.map((a) => a.tag));
  for (const tag of [...(target.axes ?? []), ...Object.keys(target.pin ?? {})]) {
    if (!tags.has(tag)) throw new Error(`${target.family}: ${face.family} has no axis "${tag}"`);
  }
  const axes = target.axes ? face.axes.filter((a) => target.axes!.includes(a.tag)) : face.axes;
  if (!axes.length) throw new Error(`${target.family}: a variable font needs at least one axis`);
  const pin: Location = {};
  for (const a of face.axes) {
    if (axes.includes(a)) {
      if (target.pin?.[a.tag] !== undefined) throw new Error(`${target.family}: ${a.tag} varies and cannot be pinned`);
      continue;
    }
    const v = target.pin?.[a.tag] ?? a.default;
    if (v < a.min || v > a.max) throw new Error(`${target.family}: ${a.tag} pinned at ${v}, outside ${a.min}–${a.max}`);
    pin[a.tag] = v;
  }
  return { axes, pin };
}

export interface Master {
  /** Every axis of the face, in user units: the space's own, and the rest where it holds them. */
  user: Location;
  /** Normalized to F2Dot14, as gvar stores it; axes at their default omitted. */
  normal: Location;
}

const f2dot14 = (v: number) => Math.round(v * 16384) / 16384;

/** A user location in a space as a master: absent axes at their defaults, others ignored. */
export function master({ axes, pin }: Space, loc: Location): Master {
  const user: Location = { ...pin };
  const normal: Location = {};
  for (const a of axes) {
    user[a.tag] = loc[a.tag] ?? a.default;
    const n = f2dot14(normalizeValue(user[a.tag], [a.min, a.default, a.max]));
    if (n !== 0) normal[a.tag] = n;
  }
  return { user, normal };
}

/** The default first, then each axis's extremes, then `extra` projected onto the space; each location once. */
export function masters(sp: Space, extra: readonly Location[]): Master[] {
  const ends = sp.axes.flatMap((a) => [a.min, a.max].filter((v) => v !== a.default).map((v) => ({ [a.tag]: v })));
  const seen = new Set<string>();
  return [{}, ...ends, ...extra]
    .map((loc) => master(sp, loc))
    .filter((m) => {
      const key = JSON.stringify(m.normal);
      return !seen.has(key) && (seen.add(key), true);
    });
}

/** One glyph's braces in a space: projected onto it, each location once, and none a master of the font. */
export function braces(sp: Space, shared: readonly Master[], locations: readonly Location[] = []): Master[] {
  const seen = new Set(shared.map((m) => JSON.stringify(m.normal)));
  return locations
    .map((loc) => master(sp, loc))
    .filter((m) => {
      const key = JSON.stringify(m.normal);
      return !seen.has(key) && (seen.add(key), true);
    });
}

/**
 * The masters a letter cannot do without where it changes its form: both sides of the step, and the axis's end past it, at every
 * corner of the other axes. Nothing between the shared masters would show that they are missing but the step itself.
 */
export function changing(face: Face<any, any>, def: GlyphDef<any>): Location[] {
  const c = def.changes;
  return c ? corners(face, c.axis, [c.from, c.to, face.axes.find((a) => a.tag === c.axis)!.max]) : [];
}
/** Where such a letter is also judged: beside the step, halfway along each other axis. */
export function beside(face: Face<any, any>, def: GlyphDef<any>): Location[] {
  const c = def.changes;
  if (!c) return [];
  return [...corners(face, c.axis, [c.from, c.to]), ...face.axes.filter((a) => a.tag !== c.axis).flatMap((a) =>
    [a.min, a.max].filter((v) => v !== a.default).flatMap((v) => [c.from, c.to].map((at) => ({ [c.axis]: at, [a.tag]: (v + a.default) / 2 }))))];
}
const corners = (face: Face<any, any>, axis: string, places: number[]): Location[] =>
  face.axes.filter((a) => a.tag !== axis).reduce<Location[]>((all, a) => all.flatMap((l) => [...new Set([a.default, a.min, a.max])].map((v) => (v === a.default ? l : { ...l, [a.tag]: v }))), places.map((v) => ({ [axis]: v })));

/** Every projection of a glyph's own masters onto fewer of their axes that is neither a shared master nor its own. */
export function unclosed(sp: Space, shared: readonly Master[], own: readonly Master[]): Master[] {
  const key = (m: Master) => JSON.stringify(m.normal);
  const have = new Set([...shared, ...own].map(key));
  const missing = new Map<string, Master>();
  for (const m of own) {
    const tags = Object.keys(m.normal);
    for (let mask = 1; mask < (1 << tags.length) - 1; mask++) {
      const loc = Object.fromEntries(tags.filter((_, i) => mask & (1 << i)).map((t) => [t, m.user[t]]));
      const p = master(sp, loc);
      if (!have.has(key(p))) missing.set(key(p), p);
    }
  }
  return [...missing.values()];
}

/** A target's masters, and the face's metrics at each. */
export function sampled<D, M>(face: Face<D, M>, design: D = face.design, target?: Target): { sp: Space; ms: Master[]; metrics: M[] } {
  const sp = space(face, target);
  const ms = masters(sp, face.masters);
  return { sp, ms, metrics: ms.map((m) => face.resolve(m.user, design)) };
}

function sameClassMap(a: Record<string, string[]>, b: Record<string, string[]>): boolean {
  if (a === b) return true;
  const ka = Object.keys(a);
  const kb = Object.keys(b);
  if (ka.length !== kb.length) return false;
  for (let i = 0; i < ka.length; i++) {
    const k = ka[i];
    if (k !== kb[i]) return false;
    const va = a[k];
    const vb = b[k];
    if (va === vb) continue;
    if (va.length !== vb.length) return false;
    for (let j = 0; j < va.length; j++) if (va[j] !== vb[j]) return false;
  }
  return true;
}

/**
 * The face's kerning at each master, by class index, as FontSource holds it: its classes must
 * be the same at every master, and a pair absent at one is zero there.
 */
export function kerning(face: Face<any, any>, ms: readonly Master[]): ClassKerning | undefined {
  if (!face.kerning) return undefined;
  const at = ms.map((m) => face.kerning!(m.user));
  const left0 = at[0].left;
  const right0 = at[0].right;
  for (let i = 1; i < at.length; i++) {
    if (!sameClassMap(at[i].left, left0) || !sameClassMap(at[i].right, right0)) {
      throw new Error(`${face.family}: its kerning classes at master ${i} differ from the default's`);
    }
  }
  const lefts = Object.keys(left0);
  const rights = Object.keys(right0);
  const leftIndex = new Map(lefts.map((k, i) => [k, i]));
  const rightIndex = new Map(rights.map((k, i) => [k, i]));
  const stride = Math.max(1, rights.length);
  const totalSlots = lefts.length * stride;
  const seen = new Int32Array(totalSlots);
  const byId = new Array<{ left: number; right: number; values: number[] } | undefined>(totalSlots);
  const pairsList: { left: number; right: number; values: number[] }[] = [];
  const mCount = ms.length;
  for (let i = 0; i < at.length; i++) {
    const stamp = i + 1;
    const list = at[i].pairs;
    for (let pIdx = 0; pIdx < list.length; pIdx++) {
      const [l, r, value] = list[pIdx];
      const left = leftIndex.get(l);
      const right = rightIndex.get(r);
      if (left === undefined || right === undefined) throw new Error(`${face.family}: kerning pair ${l} ${r} names a class it does not have`);
      const id = left * stride + right;
      if (seen[id] === stamp) throw new Error(`${face.family}: kerning pair ${l} ${r} is given twice at master ${i}`);
      seen[id] = stamp;
      let pair = byId[id];
      if (!pair) {
        pair = { left, right, values: new Array<number>(mCount).fill(0) };
        byId[id] = pair;
        pairsList.push(pair);
      }
      pair.values[i] = value;
    }
  }
  return { left: Object.values(left0), right: Object.values(right0), pairs: pairsList };
}

export interface Compiled {
  bytes: Uint8Array;
  source: FontSource;
  ms: number;
  masters: number;
  /** Braces: masters of single glyphs, beyond the font's. */
  braces: number;
  glyphs: number;
  points: number;
  features: { tag: string; name: string }[];
  elided?: Record<string, Uint8Array[]>;
}

export interface CompileCache {
  face?: Face<any, any>;
  spaceKey?: string;
  sp?: Space;
  ms?: Master[];
  kern?: ClassKerning;
  fontCache: FontBuildCache;
}

export function createCompileCache(): CompileCache {
  return { fontCache: createFontBuildCache() };
}

function targetFeatures(face: Face<any, any>, target: Target): FeatureSpec[] {
  const all = face.features ?? [];
  if (!target.features) return all;
  const byTag = new Map(all.map((f) => [f.tag, f]));
  return target.features.map((tag) => {
    const f = byTag.get(tag);
    if (!f) throw new Error(`${target.family}: ${face.family} has no feature "${tag}"`);
    return f;
  });
}

function locKey(axes: readonly AxisSpec[], normal: Location): string {
  let s = '';
  for (let i = 0; i < axes.length; i++) {
    const tag = axes[i].tag;
    const v = normal[tag];
    if (v) s += `${tag}=${v},`;
  }
  return s;
}

export function compile<D, M>(face: Face<D, M>, design: D = face.design, target: Target = defaultTarget(face), cache?: CompileCache): Compiled {
  const t0 = performance.now();
  const spaceKey = JSON.stringify([target.axes ?? null, target.pin ?? null]);
  let sp: Space;
  let ms: Master[];
  let kern: ClassKerning | undefined;
  if (cache && cache.face === face && cache.spaceKey === spaceKey && cache.sp && cache.ms) {
    sp = cache.sp;
    ms = cache.ms;
    kern = cache.kern;
  } else {
    sp = space(face, target);
    ms = masters(sp, face.masters);
    kern = kerning(face, ms);
    if (cache) {
      cache.face = face;
      cache.spaceKey = spaceKey;
      cache.sp = sp;
      cache.ms = ms;
      cache.kern = kern;
    }
  }

  const metrics = ms.map((m) => face.resolve(m.user, design));
  const resolvedCache = new Map<string, M>();
  for (let i = 0; i < ms.length; i++) resolvedCache.set(locKey(sp.axes, ms[i].normal), metrics[i]);
  const resolveCached = (m: Master): M => {
    const k = locKey(sp.axes, m.normal);
    let r = resolvedCache.get(k);
    if (r === undefined) {
      r = face.resolve(m.user, design);
      resolvedCache.set(k, r);
    }
    return r;
  };

  let points = 0;
  let extra = 0;

  const baseRecords: GlyphRecord[] = [];
  const layerRecords: GlyphRecord[] = [];
  const elided: Record<string, Uint8Array[]> = {};
  const msCount = ms.length;

  for (const def of face.glyphs) {
    // Its own masters after the font's: converted with them, so all share one point structure.
    const own = braces(sp, ms, face.braces?.[def.name]);
    extra += own.length;
    const at: M[] = new Array<M>(msCount + own.length);
    for (let i = 0; i < msCount; i++) at[i] = metrics[i];
    for (let j = 0; j < own.length; j++) at[msCount + j] = resolveCached(own[j]);
    const built = new Array<ReturnType<typeof build>>(at.length);
    const contourLists = new Array(at.length);
    for (let i = 0; i < at.length; i++) {
      const b = build(face as Face<unknown, M>, def, at[i]);
      built[i] = b;
      contourLists[i] = b.contours;
    }
    elided[def.name] = zeroSegments(contourLists);
    const quads = cubicToQuadratic(contourLists);
    for (let c = 0; c < quads[0].length; c++) points += quads[0][c].length;
    const bracesOf = (from: number, to: number) => own.map((m, j) => ({ location: m.normal, contours: quads[msCount + j].slice(from, to) }));

    const strokeList = built[0].strokes;
    let layers: ColrLayer[] | undefined;

    if (target.color && def.name !== '.notdef' && strokeList.length > 0) {
      layers = [];
      let contourOffset = 0;
      for (let sIdx = 0; sIdx < strokeList.length; sIdx++) {
        const contourCount = strokeList[sIdx].closed ? 2 : 1;
        const layerName = `${def.name}.s${sIdx}`;
        layers.push({ glyphName: layerName, paletteIndex: Math.min(sIdx, 3) });
        const layerMasters = new Array<{ contours: typeof quads[number]; advance: number }>(msCount);
        for (let mIdx = 0; mIdx < msCount; mIdx++) {
          layerMasters[mIdx] = {
            contours: quads[mIdx].slice(contourOffset, contourOffset + contourCount),
            advance: built[mIdx].advance,
          };
        }
        layerRecords.push({
          name: layerName,
          unicodes: [],
          masters: layerMasters,
          braces: bracesOf(contourOffset, contourOffset + contourCount),
        });
        contourOffset += contourCount;
      }
    }

    // A glyph with layers is their composite: its outline is drawn and varied once, in them.
    const baseMasters = new Array<{ contours: typeof quads[number]; advance: number }>(msCount);
    for (let i = 0; i < msCount; i++) {
      baseMasters[i] = { contours: layers ? [] : quads[i], advance: built[i].advance };
    }
    baseRecords.push({
      name: def.name,
      unicodes: def.unicode === undefined ? [] : [def.unicode],
      masters: baseMasters,
      components: layers?.map((l) => l.glyphName),
      braces: layers ? undefined : bracesOf(0, quads[0].length),
      layers,
    });
  }

  const featureSpecs = targetFeatures(face, target);
  const gsubFeatures: GsubFeature[] | undefined = featureSpecs.length
    ? featureSpecs.map(({ tag, single, ligatures }) => ({
        tag,
        ...(single ? { single } : {}),
        ...(ligatures ? { ligatures } : {}),
      }))
    : undefined;

  const v = face.vertical(metrics[0]);
  const source: FontSource = {
    familyName: target.family,
    styleName: face.slant ? 'Italic' : 'Regular',
    ...(face.slant ? { italicAngle: -face.slant } : {}),
    version: face.version,
    vendorID: face.vendor,
    unitsPerEm: 1000,
    ascender: v.ascender,
    descender: v.descender,
    lineGap: 0,
    xHeight: Math.round(v.xHeight),
    capHeight: Math.round(v.capHeight),
    axes: sp.axes.map(({ tag, name, min, default: d, max, stops }) => ({ tag, name, min, default: d, max, stops })),
    masters: ms.map((m) => ({ location: m.normal })),
    instances: (sp.axes.find((a) => a.tag === 'wght')?.stops ?? []).map((s) => ({
      name: !face.slant ? s.name : s.elidable ? 'Italic' : `${s.name} Italic`,
      location: { wght: s.value },
    })),
    glyphs: [...baseRecords, ...layerRecords],
    palettes: target.color ? PALETTES : undefined,
    kerning: kern,
    features: gsubFeatures,
  };
  const bytes = buildFont(source, cache?.fontCache);
  return {
    bytes,
    source,
    ms: performance.now() - t0,
    masters: ms.length,
    braces: extra,
    glyphs: baseRecords.length,
    points,
    features: featureSpecs.map(({ tag, name }) => ({ tag, name })),
    elided,
  };
}
