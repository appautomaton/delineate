/**
 * ItemVariationStore: the deltas HVAR and GDEF store on the font's model.
 *
 * API: itemVariationStore(regions, tags, items, { prune, narrow }): Uint8Array.
 * Contract: one ItemVariationData holding `items` in order, each a row of deltas per region
 * (`regions` in model order, the default left out), in a column for each region some item
 * moves: int16 columns, or with `narrow` int16 only where a delta needs them and int8 after
 * them. The region list holds every region, or, with `prune`, only those columns, renumbered
 * in order. An item is addressed as outer index 0, inner index its row.
 */

import { Writer } from '../binary.ts';
import type { Support } from '../../variation/model.ts';

export function itemVariationStore(
  regions: readonly Support[],
  tags: readonly string[],
  items: readonly ArrayLike<number>[],
  { prune = false, narrow = false }: { prune?: boolean; narrow?: boolean } = {},
): Uint8Array {
  const rCount = regions.length;
  const movedFlag = new Uint8Array(rCount);
  const wideFlag = new Uint8Array(rCount);
  if (!narrow) wideFlag.fill(1);
  for (let idx = 0; idx < items.length; idx++) {
    const d = items[idx];
    for (let r = 0; r < rCount; r++) {
      const v = d[r];
      if (v === 0) continue;
      if (v < -0x8000 || v > 0x7fff) throw new RangeError('ItemVariationStore delta exceeds int16');
      movedFlag[r] = 1;
      if (narrow && (v < -0x80 || v > 0x7f)) wideFlag[r] = 1;
    }
  }
  const moved: number[] = [];
  const usedWide: number[] = [];
  const usedNarrow: number[] = [];
  for (let r = 0; r < rCount; r++) {
    if (!movedFlag[r]) continue;
    moved.push(r);
    if (wideFlag[r]) usedWide.push(r);
    else usedNarrow.push(r);
  }
  const used = [...usedWide, ...usedNarrow];
  const words = usedWide.length;
  const listed = prune ? moved : regions.map((_, r) => r);
  const column = new Int32Array(rCount).fill(-1);
  for (let i = 0; i < listed.length; i++) column[listed[i]] = i;

  const regionList = new Writer();
  regionList.u16(tags.length).u16(listed.length);
  for (const r of listed) {
    const reg = regions[r];
    for (const tag of tags) {
      const triple = reg[tag];
      if (triple) regionList.f2dot14(triple[0]).f2dot14(triple[1]).f2dot14(triple[2]);
      else regionList.f2dot14(0).f2dot14(0).f2dot14(0);
    }
  }
  const list = regionList.finish();

  const regionListOffset = 12;
  const dataOffset = regionListOffset + list.length;
  const w = new Writer();
  w.u16(1).u32(regionListOffset).u16(1).u32(dataOffset).bytes(list);
  w.u16(items.length).u16(words).u16(used.length);
  for (const r of used) w.u16(column[r]);
  for (const d of items) {
    for (let i = 0; i < used.length; i++) {
      const v = d[used[i]];
      if (i < words) w.i16(v);
      else w.u8(v & 0xff);
    }
  }
  return w.finish();
}
