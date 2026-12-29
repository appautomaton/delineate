/**
 * hhea table, version 1.0.
 *
 * API: buildHhea(input): Uint8Array. Contract: vertical metrics come from the source; the extents
 * follow fontTools' hhea.recalc over the default master (glyphs without contours count only toward
 * advanceWidthMax); numberOfHMetrics equals the glyph count.
 */

import { Writer } from '../binary.ts';
import type { PreparedGlyph } from '../glyphs.ts';

export interface HheaInput {
  ascender: number;
  descender: number;
  lineGap: number;
  glyphs: readonly PreparedGlyph[];
  italicAngle?: number;
}

export function buildHhea({ ascender, descender, lineGap, glyphs, italicAngle }: HheaInput): Uint8Array {
  let advanceWidthMax = 0;
  let minLeftSideBearing = Infinity;
  let minRightSideBearing = Infinity;
  let xMaxExtent = -Infinity;
  for (const { advances, bounds } of glyphs) {
    advanceWidthMax = Math.max(advanceWidthMax, advances[0]);
    const b = bounds[0];
    if (!b) continue;
    minLeftSideBearing = Math.min(minLeftSideBearing, b.xMin);
    minRightSideBearing = Math.min(minRightSideBearing, advances[0] - b.xMax);
    xMaxExtent = Math.max(xMaxExtent, b.xMax);
  }
  if (xMaxExtent === -Infinity) minLeftSideBearing = minRightSideBearing = xMaxExtent = 0;

  const w = new Writer();
  w.u16(1).u16(0);
  w.i16(ascender).i16(descender).i16(lineGap);
  w.u16(advanceWidthMax);
  w.i16(minLeftSideBearing).i16(minRightSideBearing).i16(xMaxExtent);
  // caretSlopeRise, caretSlopeRun, caretOffset: the caret leans as the letters do.
  if (italicAngle) w.i16(1000).i16(Math.round(1000 * Math.tan((-italicAngle * Math.PI) / 180))).i16(0);
  else w.i16(1).i16(0).i16(0);
  for (let i = 0; i < 4; i++) w.i16(0); // reserved
  w.i16(0); // metricDataFormat
  w.u16(glyphs.length);
  return w.finish();
}
