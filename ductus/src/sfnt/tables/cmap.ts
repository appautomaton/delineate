/**
 * cmap table.
 *
 * API: buildCmap(glyphs): Uint8Array. Contract: a format 4 subtable for the BMP, shared by
 * records (0,3) and (3,1), its segments runs of consecutive code points on consecutive glyph
 * IDs, closed by the 0xFFFF segment; a format 12 subtable under (0,4) and (3,10) only when a
 * code point lies beyond the BMP. A code point claimed twice keeps its first glyph.
 */

import { Writer } from '../binary.ts';
import type { PreparedGlyph } from '../glyphs.ts';

type Run = { start: number; end: number; gid: number };

function runs(pairs: [number, number][]): Run[] {
  const out: Run[] = [];
  for (const [cp, gid] of pairs) {
    const last = out.at(-1);
    if (last && cp === last.end + 1 && gid === last.gid + (cp - last.start)) last.end = cp;
    else out.push({ start: cp, end: cp, gid });
  }
  return out;
}

function format4(pairs: [number, number][]): Uint8Array {
  const segs = runs(pairs.filter(([cp]) => cp <= 0xfffe));
  segs.push({ start: 0xffff, end: 0xffff, gid: 0 });
  const n = segs.length;
  const pow = 2 ** Math.floor(Math.log2(n));
  const w = new Writer();
  w.u16(4).u16(16 + 8 * n).u16(0);
  w.u16(2 * n).u16(2 * pow).u16(Math.log2(pow)).u16(2 * n - 2 * pow);
  for (const s of segs) w.u16(s.end);
  w.u16(0);
  for (const s of segs) w.u16(s.start);
  for (const s of segs) w.u16(s.start === 0xffff ? 1 : (s.gid - s.start + 0x10000) % 0x10000);
  for (let i = 0; i < n; i++) w.u16(0);
  return w.finish();
}

function format12(pairs: [number, number][]): Uint8Array {
  const groups = runs(pairs);
  const w = new Writer();
  w.u16(12).u16(0).u32(16 + 12 * groups.length).u32(0).u32(groups.length);
  for (const g of groups) w.u32(g.start).u32(g.end).u32(g.gid);
  return w.finish();
}

export function buildCmap(glyphs: readonly PreparedGlyph[]): Uint8Array {
  const map = new Map<number, number>();
  glyphs.forEach((g, gid) => g.unicodes.forEach((cp) => map.has(cp) || map.set(cp, gid)));
  const pairs = [...map].sort((a, b) => a[0] - b[0]);
  const bmp = format4(pairs);
  const full = pairs.some(([cp]) => cp > 0xffff) ? format12(pairs) : null;

  const records: [number, number, Uint8Array][] = full
    ? [[0, 3, bmp], [0, 4, full], [3, 1, bmp], [3, 10, full]]
    : [[0, 3, bmp], [3, 1, bmp]];
  const w = new Writer();
  w.u16(0).u16(records.length);
  let offset = 4 + 8 * records.length;
  const placed = new Map<Uint8Array, number>();
  for (const [platform, encoding, sub] of records) {
    if (!placed.has(sub)) {
      placed.set(sub, offset);
      offset += sub.length;
    }
    w.u16(platform).u16(encoding).u32(placed.get(sub)!);
  }
  for (const sub of placed.keys()) w.bytes(sub);
  return w.finish();
}
