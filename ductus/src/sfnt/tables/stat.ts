/**
 * STAT table, version 1.1.
 *
 * API: buildStat(axes, values, elidedFallbackNameID): Uint8Array. Contract: one design-axis
 * record per fvar axis in fvar order; format 1 axis values (or format 3 linked values where
 * `linkedValue` is specified), ELIDABLE where flagged.
 */

import { Writer } from '../binary.ts';

const ELIDABLE = 0x0002;

export function buildStat(
  axes: readonly { tag: string; nameID: number }[],
  values: readonly { axisIndex: number; nameID: number; value: number; elidable?: boolean; linkedValue?: number }[],
  elidedFallbackNameID: number,
): Uint8Array {
  const designAxesOffset = 20;
  const valueOffsetsOffset = designAxesOffset + 8 * axes.length;
  const w = new Writer();
  w.u16(1).u16(1).u16(8).u16(axes.length).u32(designAxesOffset);
  w.u16(values.length).u32(values.length ? valueOffsetsOffset : 0).u16(elidedFallbackNameID);
  axes.forEach((a, i) => w.tag(a.tag).u16(a.nameID).u16(i));
  let offset = 2 * values.length;
  for (const v of values) {
    w.u16(offset);
    offset += v.linkedValue !== undefined ? 16 : 12;
  }
  for (const v of values) {
    const flags = v.elidable ? ELIDABLE : 0;
    if (v.linkedValue !== undefined) w.u16(3).u16(v.axisIndex).u16(flags).u16(v.nameID).fixed(v.value).fixed(v.linkedValue);
    else w.u16(1).u16(v.axisIndex).u16(flags).u16(v.nameID).fixed(v.value);
  }
  return w.finish();
}
