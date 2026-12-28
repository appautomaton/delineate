/**
 * loca table, long format.
 *
 * API: buildLoca(offsets): Uint8Array, where offsets has numGlyphs + 1 glyf byte offsets.
 */

import { Writer } from '../binary.ts';

export function buildLoca(offsets: readonly number[]): Uint8Array {
  const w = new Writer();
  for (const offset of offsets) w.u32(offset);
  return w.finish();
}
