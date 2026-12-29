/**
 * A variable TrueType font from a FontSource.
 *
 * API: buildFont(source): Uint8Array.
 * Contract: tables head, hhea, maxp, OS/2, hmtx, cmap, post, name, glyf, loca, fvar, gvar,
 * STAT, HVAR, avar when the source gives one, and GPOS with GDEF when it kerns; tables sorted by tag and 4-byte aligned,
 * each with its checksum, and head.checkSumAdjustment set over the whole file. The same
 * source always yields the same bytes.
 */

import { Writer } from './binary.ts';
import { prepareGlyphs, union, type Bounds } from './glyphs.ts';
import { buildCmap } from './tables/cmap.ts';
import { buildColr, buildCpal } from './tables/colr.ts';
import { buildAvar, buildFvar } from './tables/fvar.ts';
import { buildGlyf } from './tables/glyf.ts';
import { buildKerning } from './tables/gpos.ts';
import { buildGsub } from './tables/gsub.ts';
import { buildGvar, buildHvar, GlyphModels } from './tables/gvar.ts';
import { buildHead, CHECKSUM_ADJUSTMENT_OFFSET } from './tables/head.ts';
import { buildHhea } from './tables/hhea.ts';
import { buildHmtx } from './tables/hmtx.ts';
import { buildLoca } from './tables/loca.ts';
import { buildMaxp } from './tables/maxp.ts';
import { NameBook } from './tables/name.ts';
import { buildOs2 } from './tables/os2.ts';
import { buildPost } from './tables/post.ts';
import { buildStat } from './tables/stat.ts';
import type { FontSource } from './types.ts';

const FIXED_TIMESTAMP = 1_759_795_200; // 2025-10-07, so builds are byte-identical

function checksum(bytes: Uint8Array): number {
  let sum = 0;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const whole = bytes.length & ~3;
  for (let i = 0; i < whole; i += 4) sum = (sum + view.getUint32(i)) >>> 0;
  if (whole < bytes.length) {
    let tail = 0;
    for (let i = whole; i < whole + 4; i++) tail = (tail << 8) | (i < bytes.length ? bytes[i] : 0);
    sum = (sum + (tail >>> 0)) >>> 0;
  }
  return sum;
}

function assemble(tables: Map<string, Uint8Array>): Uint8Array {
  const tags = [...tables.keys()].sort();
  const n = tags.length;
  const pow = 2 ** Math.floor(Math.log2(n));
  const w = new Writer();
  w.u32(0x00010000).u16(n).u16(16 * pow).u16(Math.log2(pow)).u16(16 * n - 16 * pow);
  let offset = 12 + 16 * n;
  const at = new Map<string, number>();
  for (const tag of tags) {
    const data = tables.get(tag)!;
    at.set(tag, offset);
    w.tag(tag).u32(checksum(data)).u32(offset).u32(data.length);
    offset += (data.length + 3) & ~3;
  }
  for (const tag of tags) w.bytes(tables.get(tag)!).align(4);
  w.patchU32(at.get('head')! + CHECKSUM_ADJUSTMENT_OFFSET, (0xb1b0afba - checksum(w.finish())) >>> 0);
  return w.finish();
}

export interface FontBuildCache {
  modelKey: string;
  models: GlyphModels;
  kernKey: string;
  gpos: Uint8Array | null;
  gdef: Uint8Array | null;
  maxContextKern: number;
  gsubKey: string;
  gsub: Uint8Array | null;
  maxContextGsub: number;
}

export function createFontBuildCache(): FontBuildCache {
  return {
    modelKey: '',
    models: null as unknown as GlyphModels,
    kernKey: '',
    gpos: null,
    gdef: null,
    maxContextKern: 0,
    gsubKey: '',
    gsub: null,
    maxContextGsub: 0,
  };
}

export function buildFont(src: FontSource, cache?: FontBuildCache): Uint8Array {
  const base = src.masters[0]?.location;
  if (!base || Object.values(base).some((v) => v !== 0)) throw new Error('masters[0] must be the default location');
  const masterLocs = src.masters.map((m) => m.location);
  const glyphs = prepareGlyphs(src.glyphs, masterLocs);
  const tags = src.axes.map((a) => a.tag);

  let models: GlyphModels;
  if (cache) {
    const modelKey = JSON.stringify([masterLocs, tags]);
    if (cache.modelKey === modelKey) {
      models = cache.models;
    } else {
      models = new GlyphModels(masterLocs, tags);
      cache.modelKey = modelKey;
      cache.models = models;
    }
  } else {
    models = new GlyphModels(masterLocs, tags);
  }

  const names = new NameBook();
  const psFamily = src.familyName.replace(/[^\x21-\x7e]|[[\](){}<>/%]/g, '');
  const psStyle = src.styleName.replace(/[^\x21-\x7e]|[[\](){}<>/%]/g, '');
  names.set(1, src.familyName);
  names.set(2, src.styleName);
  names.set(3, `${src.version};${src.vendorID};${psFamily}-${psStyle}`);
  names.set(4, `${src.familyName} ${src.styleName}`);
  names.set(5, `Version ${src.version}`);
  names.set(6, `${psFamily}-${psStyle}`);
  names.set(25, psFamily);
  const axes = src.axes.map((a) => ({ ...a, nameID: names.add(a.name) }));
  const instances = src.instances.map((inst) => ({
    nameID: inst.name === src.styleName ? 2 : names.add(inst.name),
    coords: src.axes.map((a) => inst.location[a.tag] ?? a.default),
  }));
  const values = src.axes.flatMap((a, axisIndex) => {
    const stops = a.stops ?? [];
    const hasBold = a.tag === 'wght' && stops.some((s) => s.value === 700);
    return stops.map((s) => ({
      axisIndex,
      value: s.value,
      elidable: s.elidable,
      ...(hasBold && s.value === 400 ? { linkedValue: 700 } : {}),
      nameID: s.name === src.styleName ? 2 : names.add(s.name),
    }));
  });

  // A font of the italics alone says where it stands on the family's axis of them, which it does not vary.
  const styleAxes = [...axes];
  if (src.italicAngle) {
    styleAxes.push({ tag: 'ital', name: 'Italic', min: 1, default: 1, max: 1, nameID: 2 });
    values.push({ axisIndex: axes.length, value: 1, elidable: undefined, nameID: 2 });
  }

  const bounds = glyphs.reduce<Bounds | null>((acc, g) => union(acc, g.bounds[0]), null) ?? { xMin: 0, yMin: 0, xMax: 0, yMax: 0 };
  const glyphNames = glyphs.map((g) => g.name);

  let maxContext = 0;
  let gpos: Uint8Array | null = null;
  let gdef: Uint8Array | null = null;
  if (src.kerning) {
    if (cache) {
      const kernKey = JSON.stringify([cache.modelKey, glyphNames, src.kerning]);
      if (cache.kernKey === kernKey) {
        gpos = cache.gpos;
        gdef = cache.gdef;
        maxContext = Math.max(maxContext, cache.maxContextKern);
      } else {
        ({ gpos, gdef } = buildKerning(src.kerning, glyphNames, models.shared, tags));
        cache.kernKey = kernKey;
        cache.gpos = gpos;
        cache.gdef = gdef;
        cache.maxContextKern = gpos ? 2 : 0;
        maxContext = Math.max(maxContext, cache.maxContextKern);
      }
    } else {
      ({ gpos, gdef } = buildKerning(src.kerning, glyphNames, models.shared, tags));
      if (gpos) maxContext = Math.max(maxContext, 2);
    }
  }

  let gsub: Uint8Array | null = null;
  if (src.features?.length) {
    if (cache) {
      const gsubKey = JSON.stringify([glyphNames, src.features]);
      if (cache.gsubKey === gsubKey) {
        gsub = cache.gsub;
        maxContext = Math.max(maxContext, cache.maxContextGsub);
      } else {
        gsub = buildGsub(src.features, glyphNames);
        let mc = 0;
        if (gsub) {
          for (const f of src.features) {
            if (f.single && Object.keys(f.single).length) mc = Math.max(mc, 1);
            if (f.ligatures) for (const [comps] of f.ligatures) mc = Math.max(mc, comps.length);
          }
        }
        cache.gsubKey = gsubKey;
        cache.gsub = gsub;
        cache.maxContextGsub = mc;
        maxContext = Math.max(maxContext, mc);
      }
    } else {
      gsub = buildGsub(src.features, glyphNames);
      if (gsub) {
        for (const f of src.features) {
          if (f.single && Object.keys(f.single).length) maxContext = Math.max(maxContext, 1);
          if (f.ligatures) for (const [comps] of f.ligatures) maxContext = Math.max(maxContext, comps.length);
        }
      }
    }
  }

  const { glyf, offsets } = buildGlyf(glyphs);
  const tables = new Map<string, Uint8Array>([
    ['head', buildHead({ unitsPerEm: src.unitsPerEm, fontRevision: Number(src.version), timestamp: src.timestamp ?? FIXED_TIMESTAMP, bounds, italic: !!src.italicAngle })],
    ['hhea', buildHhea({ ascender: src.ascender, descender: src.descender, lineGap: src.lineGap, glyphs, italicAngle: src.italicAngle })],
    ['maxp', buildMaxp(glyphs)],
    ['OS/2', buildOs2(src, glyphs, maxContext)],
    ['hmtx', buildHmtx(glyphs)],
    ['cmap', buildCmap(glyphs)],
    ['post', buildPost(glyphNames, src.unitsPerEm, src.italicAngle)],
    ['glyf', glyf],
    ['loca', buildLoca(offsets)],
    ['fvar', buildFvar(axes, instances)],
    ['gvar', buildGvar(glyphs, models)],
    ['STAT', buildStat(styleAxes, values, 2)],
    ['HVAR', buildHvar(glyphs, models.shared, tags)],
  ]);
  if (src.avar) tables.set('avar', buildAvar(src.axes, src.avar));
  if (gpos) tables.set('GPOS', gpos);
  if (gdef) tables.set('GDEF', gdef);
  if (gsub) tables.set('GSUB', gsub);
  if (src.palettes && src.palettes.length > 0 && src.glyphs.some((g) => g.layers && g.layers.length > 0)) {
    tables.set('CPAL', buildCpal(src.palettes));
    tables.set('COLR', buildColr(src.glyphs));
  }
  tables.set('name', names.build());
  return assemble(tables);
}
