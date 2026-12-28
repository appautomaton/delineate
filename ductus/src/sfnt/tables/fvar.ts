/**
 * fvar and avar tables.
 *
 * API: buildFvar(axes, instances): Uint8Array, where each axis and instance already carries
 * its name ID; buildAvar(axes, maps): Uint8Array. Contract: fvar 1.0 with 20-byte axis records
 * (HIDDEN_AXIS where hidden) and instances without PostScript names; avar 1.0 with a segment
 * map per axis, identity (−1, 0, 1) where none is given.
 */

import { Writer } from '../binary.ts';
import type { Axis } from '../types.ts';

export function buildFvar(
  axes: readonly (Axis & { nameID: number })[],
  instances: readonly { nameID: number; coords: number[] }[],
): Uint8Array {
  const w = new Writer();
  w.u16(1).u16(0).u16(16).u16(2).u16(axes.length).u16(20).u16(instances.length).u16(4 + 4 * axes.length);
  for (const a of axes) w.tag(a.tag).fixed(a.min).fixed(a.default).fixed(a.max).u16(a.hidden ? 1 : 0).u16(a.nameID);
  for (const inst of instances) {
    w.u16(inst.nameID).u16(0);
    for (const c of inst.coords) w.fixed(c);
  }
  return w.finish();
}

export function buildAvar(axes: readonly Axis[], maps: Record<string, [number, number][]>): Uint8Array {
  const w = new Writer();
  w.u16(1).u16(0).u16(0).u16(axes.length);
  for (const a of axes) {
    const map = maps[a.tag] ?? [[-1, -1], [0, 0], [1, 1]];
    w.u16(map.length);
    for (const [from, to] of map) w.f2dot14(from).f2dot14(to);
  }
  return w.finish();
}
