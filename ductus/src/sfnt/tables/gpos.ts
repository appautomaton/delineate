/**
 * GPOS and GDEF tables: class kerning, varied as the advances are.
 *
 * API: buildKerning(kerning, glyphNames, model, axisTags): { gpos, gdef }, each null when not needed.
 * Contract: one `kern` feature, under DFLT and latn (layout.ts), holding one PairPos lookup of
 * format 2 subtables. Each pair's value per master is rounded with otRound and resolved into
 * deltas on the font's model with getDeltas and sequential otRound, exactly as HVAR's are, so
 * kerning interpolates as the advances do. Every ValueRecord is XAdvance on the first glyph;
 * where some pair varies, each also carries an XAdvDevice offset, to a VariationIndex device
 * (deltaFormat 0x8000) for a pair that varies and null for one that does not. Identical delta
 * rows share one item of GDEF's ItemVariationStore and one device per subtable; GDEF (version
 * 1.3) is written only when some pair varies, its store's region list only the regions used
 * and its columns int8 where the deltas fit;
 * GPOS only when some pair is not zero everywhere.
 *
 * Classes are renumbered in order, keeping only those some nonzero pair uses; a glyph belongs
 * to at most one class a side. The left classes are split into as many subtables as keep each
 * one's offsets within 16 bits: a subtable covers only its own first glyphs, and its class 0
 * (every other glyph) kerns with nothing. Class 0 on the right is the glyphs in no right class.
 */

import { otRound, Writer } from '../binary.ts';
import type { ClassKerning } from '../types.ts';
import type { VariationModel } from '../../variation/model.ts';
import { classDef, coverage, layoutTable } from './layout.ts';
import { itemVariationStore } from './varstore.ts';

const X_ADVANCE = 0x0004;
const X_ADVANCE_DEVICE = 0x0040;
const VARIATION_INDEX = 0x8000;
const PAIR_ADJUSTMENT = 2;
const EXTENSION_POSITIONING = 9;

/** A pair's value at the default, and its item in the store when it varies. */
interface Value {
  x: number;
  item: number | null;
}

/** Resolves classes by name to glyph indices, each glyph at most once a side. */
function classesOf(side: string, classes: readonly string[][], index: ReadonlyMap<string, number>): number[][] {
  const seen = new Map<string, number>();
  return classes.map((names, c) => {
    if (!names.length) throw new Error(`Kerning: ${side} class ${c} is empty`);
    return names.map((name) => {
      const gid = index.get(name);
      if (gid === undefined) throw new Error(`Kerning: ${side} class ${c} names "${name}", no glyph of the font`);
      if (seen.has(name)) throw new Error(`Kerning: "${name}" is in ${side} classes ${seen.get(name)} and ${c}`);
      seen.set(name, c);
      return gid;
    });
  });
}

function subtableReach(
  lefts: readonly number[][],
  rightCount: number,
  cd2Len: number,
  values: ReadonlyMap<number, Value>,
  stride: number,
  leftIds: readonly number[],
  varies: boolean,
  seenItems: Int32Array,
  stamp: number,
): number {
  const class1 = new Map<number, number>();
  for (let i = 0; i < leftIds.length; i++) {
    const gids = lefts[leftIds[i]];
    for (let k = 0; k < gids.length; k++) class1.set(gids[k], i + 1);
  }
  const cov = coverage([...class1.keys()]);
  const cd1 = classDef(class1);
  const rows = leftIds.length + 1;
  const cols = rightCount + 1;
  const cd2At = 16 + rows * cols * (varies ? 4 : 2) + cov.length + cd1.length;
  if (!varies) return cd2At;
  let deviceCount = 0;
  for (let i = 0; i < leftIds.length; i++) {
    const base = leftIds[i] * stride;
    for (let j = 0; j < rightCount; j++) {
      const item = values.get(base + j)?.item;
      if (item != null && seenItems[item] !== stamp) {
        seenItems[item] = stamp;
        deviceCount++;
      }
    }
  }
  return deviceCount > 0 ? cd2At + cd2Len + (deviceCount - 1) * 6 : cd2At;
}

/** A PairPos format 2 subtable for these left classes, and the largest offset it writes. */
function subtable(
  lefts: readonly number[][],
  rights: readonly number[][],
  cd2: Uint8Array,
  values: ReadonlyMap<number, Value>,
  stride: number,
  leftIds: readonly number[],
  varies: boolean,
): Uint8Array {
  const class1 = new Map<number, number>();
  leftIds.forEach((l, i) => lefts[l].forEach((g) => class1.set(g, i + 1)));
  const cov = coverage([...class1.keys()]);
  const cd1 = classDef(class1);
  const rows = leftIds.length + 1;
  const cols = rights.length + 1;
  const covAt = 16 + rows * cols * (varies ? 4 : 2);
  const cd1At = covAt + cov.length;
  const cd2At = cd1At + cd1.length;
  let deviceAt = cd2At + cd2.length;
  const devices = new Map<number, number>();
  const w = new Writer();
  w.u16(2).u16(Math.min(covAt, 0xffff)).u16(X_ADVANCE | (varies ? X_ADVANCE_DEVICE : 0)).u16(0);
  w.u16(Math.min(cd1At, 0xffff)).u16(Math.min(cd2At, 0xffff)).u16(rows).u16(cols);
  for (let i = 0; i < rows; i++) {
    const base = i ? leftIds[i - 1] * stride : 0;
    for (let j = 0; j < cols; j++) {
      const v = i && j ? values.get(base + j - 1) : undefined;
      w.i16(v?.x ?? 0);
      if (!varies) continue;
      let at = 0;
      if (v?.item != null) {
        at = devices.get(v.item) ?? deviceAt;
        if (!devices.has(v.item)) devices.set(v.item, at), (deviceAt += 6);
      }
      w.u16(Math.min(at, 0xffff));
    }
  }
  w.bytes(cov).bytes(cd1).bytes(cd2);
  for (const item of devices.keys()) w.u16(0).u16(item).u16(VARIATION_INDEX);
  return w.finish();
}

export function buildKerning(
  kerning: ClassKerning,
  glyphNames: readonly string[],
  model: VariationModel,
  tags: readonly string[],
): { gpos: Uint8Array | null; gdef: Uint8Array | null } {
  const index = new Map(glyphNames.map((n, i) => [n, i]));
  const allLefts = classesOf('left', kerning.left, index);
  const allRights = classesOf('right', kerning.right, index);
  const masters = model.locations.length;

  // Each pair's deltas on the font's model; the store holds each distinct row once.
  const rows = new Map<string, number>();
  const items: Float64Array[] = [];
  const raw: { left: number; right: number; v: Value }[] = [];
  const usedLeftMask = new Uint8Array(allLefts.length);
  const usedRightMask = new Uint8Array(allRights.length);
  const seen = new Set<number>();
  const allStride = Math.max(1, allRights.length);
  const rounded = new Int32Array(masters);

  for (const { left, right, values } of kerning.pairs) {
    if (!(left >= 0 && left < allLefts.length) || !(right >= 0 && right < allRights.length)) throw new Error(`Kerning: pair ${left} ${right} names no class`);
    const pairId = left * allStride + right;
    if (seen.has(pairId)) throw new Error(`Kerning: pair ${left} ${right} is given twice`);
    seen.add(pairId);
    if (values.length !== masters) throw new Error(`Kerning: pair ${left} ${right} has ${values.length} values, the font has ${masters} masters`);
    let anyNonZero = false;
    for (let m = 0; m < masters; m++) {
      const val = values[m];
      if (!Number.isFinite(val)) throw new Error(`Kerning: pair ${left} ${right} has a value that is not a number`);
      const r = otRound(val);
      rounded[m] = r;
      if (r !== 0) anyNonZero = true;
    }
    if (!anyNonZero) continue;
    const deltas = model.getScalarDeltas(rounded, otRound);
    const row = deltas.subarray(1);
    let item: number | null = null;
    let rowVaries = false;
    for (let k = 0; k < row.length; k++) {
      if (row[k] !== 0) {
        rowVaries = true;
        break;
      }
    }
    if (rowVaries) {
      const rowKey = row.join(',');
      item = rows.get(rowKey) ?? null;
      if (item === null) {
        const owned = Float64Array.from(row);
        rows.set(rowKey, (item = items.push(owned) - 1));
      }
    }
    usedLeftMask[left] = 1;
    usedRightMask[right] = 1;
    raw.push({ left, right, v: { x: deltas[0], item } });
  }
  if (items.length > 0xffff) throw new RangeError(`Kerning: ${items.length} distinct delta rows exceed one ItemVariationData`);
  if (!raw.length) return { gpos: null, gdef: null };

  // Only the classes some pair uses, renumbered in order.
  const usedLeft: number[] = [];
  const leftOf = new Int32Array(allLefts.length).fill(-1);
  for (let l = 0; l < allLefts.length; l++) {
    if (usedLeftMask[l]) {
      leftOf[l] = usedLeft.length;
      usedLeft.push(l);
    }
  }
  const usedRight: number[] = [];
  const rightOf = new Int32Array(allRights.length).fill(-1);
  for (let r = 0; r < allRights.length; r++) {
    if (usedRightMask[r]) {
      rightOf[r] = usedRight.length;
      usedRight.push(r);
    }
  }
  const lefts = usedLeft.map((l) => allLefts[l]);
  const rights = usedRight.map((r) => allRights[r]);
  const stride = rights.length;
  const values = new Map<number, Value>();
  for (let i = 0; i < raw.length; i++) {
    const entry = raw[i];
    values.set(leftOf[entry.left] * stride + rightOf[entry.right], entry.v);
  }
  const varies = items.length > 0;

  const class2 = new Map<number, number>();
  rights.forEach((glyphs, r) => glyphs.forEach((g) => class2.set(g, r + 1)));
  const cd2 = classDef(class2);
  const seenItems = new Int32Array(items.length);
  let stamp = 1;

  // Left classes in order, as many to a subtable as keep every offset within 16 bits.
  const subtables: Uint8Array[] = [];
  let group: number[] = [];
  for (let l = 0; l < lefts.length; l++) {
    group.push(l);
    const reach = subtableReach(lefts, rights.length, cd2.length, values, stride, group, varies, seenItems, stamp++);
    if (reach <= 0xffff) continue;
    group.pop();
    if (group.length) subtables.push(subtable(lefts, rights, cd2, values, stride, group, varies));
    group = [l];
    if (subtableReach(lefts, rights.length, cd2.length, values, stride, group, varies, seenItems, stamp++) > 0xffff) {
      throw new RangeError(`Kerning: left class ${usedLeft[l]} needs more than one subtable can address`);
    }
  }
  if (group.length) subtables.push(subtable(lefts, rights, cd2, values, stride, group, varies));

  const gpos = layoutTable({
    features: [{ tag: 'kern', lookups: [0] }],
    lookups: [{ type: PAIR_ADJUSTMENT, flag: 0, subtables }],
    extension: EXTENSION_POSITIONING,
  });
  if (!varies) return { gpos, gdef: null };

  const store = itemVariationStore(model.supports.slice(1), tags, items, { prune: true, narrow: true });
  const gdef = new Writer().u16(1).u16(3).u16(0).u16(0).u16(0).u16(0).u16(0).u32(18).bytes(store).finish();
  return { gpos, gdef };
}
