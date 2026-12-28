/**
 * hmtx table.
 *
 * API: buildHmtx(glyphs): Uint8Array. Contract: one long metric per glyph (numberOfHMetrics equals
 * numGlyphs); advance and left side bearing (xMin, 0 when empty) come from the default master.
 */

import { Writer } from '../binary.ts';
import type { PreparedGlyph } from '../glyphs.ts';

export function buildHmtx(glyphs: readonly PreparedGlyph[]): Uint8Array {
  const w = new Writer();
  for (const { advances, bounds } of glyphs) w.u16(advances[0]).i16(bounds[0]?.xMin ?? 0);
  return w.finish();
}
