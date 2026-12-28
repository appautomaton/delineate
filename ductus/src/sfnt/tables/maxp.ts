/**
 * maxp table, version 1.0, for unhinted TrueType outlines.
 *
 * API: buildMaxp(glyphs): Uint8Array. Contract: maxPoints and maxContours span all simple glyphs
 * (phantom points excluded); the composite fields span all composites, whose components are
 * simple glyphs (depth 1); hinting fields are zero; maxZones is 2.
 */

import { Writer } from '../binary.ts';
import type { PreparedGlyph } from '../glyphs.ts';

export function buildMaxp(glyphs: readonly PreparedGlyph[]): Uint8Array {
  let maxPoints = 0;
  let maxContours = 0;
  let maxCompositePoints = 0;
  let maxCompositeContours = 0;
  let maxComponentElements = 0;
  for (const { onCurve, endPts, components } of glyphs) {
    maxPoints = Math.max(maxPoints, onCurve.length);
    maxContours = Math.max(maxContours, endPts.length);
    const parts = components.map((gid) => glyphs[gid]);
    maxCompositePoints = Math.max(maxCompositePoints, parts.reduce((n, p) => n + p.onCurve.length, 0));
    maxCompositeContours = Math.max(maxCompositeContours, parts.reduce((n, p) => n + p.endPts.length, 0));
    maxComponentElements = Math.max(maxComponentElements, components.length);
  }
  const w = new Writer();
  w.u32(0x00010000);
  w.u16(glyphs.length);
  w.u16(maxPoints).u16(maxContours);
  w.u16(maxCompositePoints).u16(maxCompositeContours);
  w.u16(2); // maxZones
  for (let i = 0; i < 6; i++) w.u16(0); // twilight points, storage, function and instruction defs, stack, instructions
  w.u16(maxComponentElements).u16(maxComponentElements > 0 ? 1 : 0); // maxComponentElements, maxComponentDepth
  return w.finish();
}
