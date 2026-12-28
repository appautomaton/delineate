/**
 * COLR (version 0) and CPAL (version 0) tables for multi-layer variable color fonts.
 *
 * Each colored base glyph maps to a list of layer glyphs in `glyf`/`gvar`, allowing
 * individual parametric strokes to be colored, alpha-blended (overprinted), or restyled
 * at runtime via CSS `@font-palette-values` while interpolating smoothly across all axes.
 */

import { Writer } from '../binary.ts';
import type { GlyphRecord, RgbaColor } from '../types.ts';

export function buildCpal(palettes: RgbaColor[][]): Uint8Array {
  if (palettes.length === 0 || palettes[0].length === 0) {
    throw new Error('CPAL requires at least one palette with at least one entry');
  }
  const numPaletteEntries = palettes[0].length;
  const numPalettes = palettes.length;
  const numColorRecords = numPalettes * numPaletteEntries;
  const colorRecordsArrayOffset = 12 + 2 * numPalettes;

  const w = new Writer();
  w.u16(0) // version
    .u16(numPaletteEntries)
    .u16(numPalettes)
    .u16(numColorRecords)
    .u32(colorRecordsArrayOffset);

  for (let p = 0; p < numPalettes; p++) {
    if (palettes[p].length !== numPaletteEntries) {
      throw new Error('All CPAL palettes must have the same number of entries');
    }
    w.u16(p * numPaletteEntries);
  }

  for (const palette of palettes) {
    for (const [r, g, b, a] of palette) {
      // OpenType CPAL ColorRecord order is BGRA.
      w.u8(b & 0xff).u8(g & 0xff).u8(r & 0xff).u8(a & 0xff);
    }
  }
  return w.finish();
}

export function buildColr(glyphs: GlyphRecord[]): Uint8Array {
  const indexByName = new Map<string, number>();
  glyphs.forEach((g, i) => indexByName.set(g.name, i));

  const bases: { glyphID: number; firstLayerIndex: number; numLayers: number }[] = [];
  const layers: { glyphID: number; paletteIndex: number }[] = [];

  for (let gid = 0; gid < glyphs.length; gid++) {
    const g = glyphs[gid];
    if (!g.layers || g.layers.length === 0) continue;
    const firstLayerIndex = layers.length;
    for (const layer of g.layers) {
      const layerGid = indexByName.get(layer.glyphName);
      if (layerGid === undefined) {
        throw new Error(`COLR layer glyph "${layer.glyphName}" not found in glyph list`);
      }
      layers.push({ glyphID: layerGid, paletteIndex: layer.paletteIndex });
    }
    bases.push({ glyphID: gid, firstLayerIndex, numLayers: g.layers.length });
  }

  const w = new Writer();
  const baseGlyphRecordsOffset = 14;
  const layerRecordsOffset = 14 + 6 * bases.length;
  w.u16(0) // version
    .u16(bases.length)
    .u32(baseGlyphRecordsOffset)
    .u32(layerRecordsOffset)
    .u16(layers.length);

  for (const b of bases) {
    w.u16(b.glyphID).u16(b.firstLayerIndex).u16(b.numLayers);
  }
  for (const l of layers) {
    w.u16(l.glyphID).u16(l.paletteIndex);
  }
  return w.finish();
}
