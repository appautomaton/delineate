/**
 * OS/2 table, version 4.
 *
 * API: buildOs2(source, glyphs): Uint8Array. Contract: usWeightClass is the default of a `wght`
 * axis (else 400), usWidthClass 5, fsType 0 (installable), fsSelection REGULAR, or ITALIC where the font leans, | USE_TYPO_METRICS;
 * typo metrics, sxHeight and sCapHeight come from the source; usWinAscent/usWinDescent cover the
 * typo metrics and every point of every master; xAvgCharWidth averages the default master's
 * non-zero advances; coverage bits and first/last char index follow the cmap; script metrics
 * derive from unitsPerEm and xHeight.
 */

import { otRound, Writer } from '../binary.ts';
import type { PreparedGlyph } from '../glyphs.ts';
import type { FontSource } from '../types.ts';
import { codePageBits, unicodeRangeBits } from '../unicode.ts';

const ITALIC = 1 << 0;
const REGULAR = 1 << 6;
const USE_TYPO_METRICS = 1 << 7;

function writeBits(w: Writer, bits: ReadonlySet<number>, words: number): void {
  for (let word = 0; word < words; word++) {
    let value = 0;
    for (let bit = 0; bit < 32; bit++) if (bits.has(word * 32 + bit)) value += 2 ** bit;
    w.u32(value);
  }
}

export function buildOs2(source: FontSource, glyphs: readonly PreparedGlyph[], maxContext = 0): Uint8Array {
  const { unitsPerEm: upm, ascender, descender, lineGap, xHeight, capHeight } = source;
  const widths = glyphs.map(({ advances }) => advances[0]).filter((advance) => advance > 0);
  const xAvgCharWidth = widths.length ? otRound(widths.reduce((sum, width) => sum + width, 0) / widths.length) : 0;
  const wght = source.axes.find((axis) => axis.tag === 'wght');
  const weightClass = wght ? Math.min(1000, Math.max(1, otRound(wght.default))) : 400;
  const codePoints = new Set(glyphs.flatMap(({ unicodes }) => unicodes));
  const bmp = [...codePoints].map((cp) => Math.min(cp, 0xffff));
  let yMax = ascender;
  let yMin = descender;
  for (const glyph of glyphs) {
    for (const b of glyph.bounds) {
      if (!b) continue;
      yMax = Math.max(yMax, b.yMax);
      yMin = Math.min(yMin, b.yMin);
    }
  }
  const strikeoutSize = otRound(upm * 0.05);

  const w = new Writer();
  w.u16(4);
  w.i16(xAvgCharWidth);
  w.u16(weightClass);
  w.u16(5); // usWidthClass
  w.u16(0); // fsType
  w.i16(otRound(upm * 0.65)).i16(otRound(upm * 0.6)).i16(0).i16(otRound(upm * 0.075)); // subscript x/y size, x/y offset
  w.i16(otRound(upm * 0.65)).i16(otRound(upm * 0.6)).i16(0).i16(otRound(upm * 0.35)); // superscript x/y size, x/y offset
  w.i16(strikeoutSize).i16(otRound((xHeight + strikeoutSize) / 2)); // strikeout centered on half the x-height
  w.i16(0); // sFamilyClass
  for (let i = 0; i < 10; i++) w.u8(0); // panose: any
  writeBits(w, unicodeRangeBits(codePoints), 4);
  w.tag(source.vendorID);
  w.u16((source.italicAngle ? ITALIC : REGULAR) | USE_TYPO_METRICS);
  w.u16(bmp.length ? Math.min(...bmp) : 0).u16(bmp.length ? Math.max(...bmp) : 0);
  w.i16(ascender).i16(descender).i16(lineGap);
  w.u16(Math.max(0, yMax)).u16(Math.max(0, -yMin));
  writeBits(w, codePageBits(codePoints), 2);
  w.i16(xHeight).i16(capHeight);
  w.u16(0).u16(0x20); // usDefaultChar, usBreakChar
  w.u16(maxContext); // usMaxContext
  return w.finish();
}
