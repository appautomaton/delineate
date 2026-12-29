/**
 * post table, version 2.0.
 *
 * API: buildPost(names, unitsPerEm, italicAngle?): Uint8Array. Contract: a standard Macintosh name is stored
 * as its index, any other name once as a Pascal string; proportional.
 */

import { Writer } from '../binary.ts';
import { MAC_GLYPH_NAMES } from '../macnames.ts';

const STANDARD = new Map(MAC_GLYPH_NAMES.map((name, i) => [name, i]));

export function buildPost(names: readonly string[], unitsPerEm: number, italicAngle = 0): Uint8Array {
  const w = new Writer();
  w.u32(0x00020000).fixed(italicAngle);
  w.i16(-Math.round(unitsPerEm * 0.1)).i16(Math.round(unitsPerEm * 0.05));
  w.u32(0).u32(0).u32(0).u32(0).u32(0);
  w.u16(names.length);
  const extra: string[] = [];
  for (const name of names) {
    const index = STANDARD.get(name) ?? 258 + (extra.includes(name) ? extra.indexOf(name) : extra.push(name) - 1);
    w.u16(index);
  }
  for (const name of extra) {
    w.u8(name.length);
    for (let i = 0; i < name.length; i++) w.u8(name.charCodeAt(i));
  }
  return w.finish();
}
