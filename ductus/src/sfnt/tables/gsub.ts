/**
 * GSUB table: SingleSubst (format 1 and 2) and LigatureSubst (format 1) lookups.
 *
 * API: buildGsub(features, glyphNames): Uint8Array | null.
 * Contract: reuses layout.ts under DFLT and latn, with LookupType 7 extension fallback when
 * offsets pass 16 bits. FeatureList records are sorted alphabetically by tag, while LookupList
 * keeps declaration order. SingleSubst emits format 1 when every pair shares one int16 delta
 * without wraparound, else format 2. LigatureSubst groups by first component in ascending
 * glyph order and orders each LigatureSet longest-first so multi-character sequences precede
 * shorter prefixes. An `rvrn` feature with `when` is empty by itself and takes its lookup only along part of an
 * axis: the table is then version 1.1, with a FeatureVariations table after it.
 */

import { Writer } from '../binary.ts';
import type { GsubFeature } from '../types.ts';
import { coverage, layoutTable, type Feature, type Lookup } from './layout.ts';

const SINGLE_SUBST = 1;
const LIGATURE_SUBST = 4;
const EXTENSION_SUBSTITUTION = 7;

function resolveGlyph(index: ReadonlyMap<string, number>, name: string, tag: string): number {
  const gid = index.get(name);
  if (gid === undefined) throw new Error(`GSUB feature "${tag}": unknown glyph "${name}"`);
  return gid;
}

function buildSingleSubtable(pairs: [from: number, to: number][]): Uint8Array {
  pairs.sort((a, b) => a[0] - b[0]);
  const cov = coverage(pairs.map(([from]) => from));
  const delta = pairs[0][1] - pairs[0][0];
  const uniform = delta >= -0x8000 && delta <= 0x7fff && pairs.every(([from, to]) => from + delta === to);
  const w = new Writer();
  if (uniform) {
    w.u16(1).u16(6).i16(delta).bytes(cov);
  } else {
    w.u16(2).u16(6 + 2 * pairs.length).u16(pairs.length);
    for (const [, to] of pairs) w.u16(to);
    w.bytes(cov);
  }
  return w.finish();
}

interface LigEntry {
  ligGid: number;
  rest: number[];
  order: number;
}

function encodeLigatureSet(entries: readonly LigEntry[]): Uint8Array {
  const bodies = entries.map(({ ligGid, rest }) => {
    const w = new Writer().u16(ligGid).u16(1 + rest.length);
    for (const gid of rest) w.u16(gid);
    return w.finish();
  });
  const w = new Writer().u16(bodies.length);
  let at = 2 + 2 * bodies.length;
  for (const b of bodies) {
    w.u16(at);
    at += b.length;
  }
  for (const b of bodies) w.bytes(b);
  return w.finish();
}

function encodeLigatureSubtable(firstGids: readonly number[], setBlobs: readonly Uint8Array[]): Uint8Array {
  const cov = coverage(firstGids);
  const covAt = 6 + 2 * firstGids.length;
  const w = new Writer().u16(1).u16(covAt).u16(firstGids.length);
  let at = covAt + cov.length;
  for (const blob of setBlobs) {
    w.u16(at);
    at += blob.length;
  }
  w.bytes(cov);
  for (const blob of setBlobs) w.bytes(blob);
  return w.finish();
}

function buildLigatureSubtables(rules: readonly [components: readonly string[], ligature: string][], index: ReadonlyMap<string, number>, tag: string): Uint8Array[] {
  const byFirst = new Map<number, LigEntry[]>();
  const seen = new Set<string>();

  rules.forEach(([components, ligName], order) => {
    if (components.length < 2) {
      throw new Error(`GSUB feature "${tag}": ligature "${ligName}" needs at least 2 components`);
    }
    const compGids = components.map((name) => resolveGlyph(index, name, tag));
    const key = compGids.join(',');
    if (seen.has(key)) {
      throw new Error(`GSUB feature "${tag}": duplicate ligature sequence "${components.join(' ')}"`);
    }
    seen.add(key);
    const ligGid = resolveGlyph(index, ligName, tag);
    let list = byFirst.get(compGids[0]);
    if (!list) byFirst.set(compGids[0], (list = []));
    list.push({ ligGid, rest: compGids.slice(1), order });
  });

  const firsts = [...byFirst.keys()].sort((a, b) => a - b);
  const sets = firsts.map((gid) => {
    const entries = byFirst.get(gid)!;
    // Longest component sequences first so e.g. f-f-i precedes f-i.
    entries.sort((a, b) => b.rest.length - a.rest.length || a.order - b.order);
    return encodeLigatureSet(entries);
  });

  // Pack sets into one subtable unless Offset16 requires splitting across subtables.
  const subtables: Uint8Array[] = [];
  let start = 0;
  while (start < firsts.length) {
    let end = start + 1;
    let totalSets = sets[start].length;
    while (end < firsts.length) {
      const nextFirsts = firsts.slice(start, end + 1);
      const covLen = coverage(nextFirsts).length;
      const reach = 6 + 2 * nextFirsts.length + covLen + totalSets;
      if (reach > 0xffff) break;
      totalSets += sets[end].length;
      end++;
    }
    subtables.push(encodeLigatureSubtable(firsts.slice(start, end), sets.slice(start, end)));
    start = end;
  }
  return subtables;
}

/** The table made version 1.1: its three offsets moved past a longer header, and one FeatureVariations record at its end. */
function withVariation(table: Uint8Array, feature: number, lookups: readonly number[], when: { axis: number; min: number }): Uint8Array {
  const at = (i: number) => (table[i] << 8) | table[i + 1];
  const w = new Writer().u16(1).u16(1);
  for (const i of [4, 6, 8]) w.u16(at(i) + 4);
  w.u32(0).bytes(table.subarray(10));
  w.align(4);
  w.patchU32(10, w.length);
  // One record: its condition set, then what it puts in the feature's place.
  w.u16(1).u16(0).u32(1).u32(16).u32(16 + 14);
  w.u16(1).u32(6).u16(1).u16(when.axis).i16(Math.round(when.min * 0x4000)).i16(0x4000);
  w.u16(1).u16(0).u16(1).u16(feature).u32(12);
  w.u16(0).u16(lookups.length);
  for (const l of lookups) w.u16(l);
  return w.finish();
}

export function buildGsub(features: readonly GsubFeature[], glyphNames: readonly string[]): Uint8Array | null {
  if (!features.length) return null;
  const index = new Map<string, number>();
  for (let i = 0; i < glyphNames.length; i++) index.set(glyphNames[i], i);

  const seenTags = new Set<string>();
  const lookups: Lookup[] = [];
  const featureRecords: Feature[] = [];
  let varied: { tag: string; lookups: number[]; when: { axis: number; min: number } } | undefined;

  for (const feat of features) {
    if (!/^[\x20-\x7e]{4}$/.test(feat.tag)) {
      throw new Error(`GSUB: invalid feature tag "${feat.tag}"`);
    }
    if (seenTags.has(feat.tag)) {
      throw new Error(`GSUB: duplicate feature tag "${feat.tag}"`);
    }
    seenTags.add(feat.tag);

    const singleEntries = feat.single ? Object.entries(feat.single) : [];
    const ligRules = feat.ligatures ?? [];
    if (!singleEntries.length && !ligRules.length) continue;

    const lookupIndices: number[] = [];
    if (singleEntries.length) {
      const pairs: [number, number][] = singleEntries.map(([from, to]) => [
        resolveGlyph(index, from, feat.tag),
        resolveGlyph(index, to, feat.tag),
      ]);
      lookupIndices.push(lookups.length);
      lookups.push({ type: SINGLE_SUBST, flag: 0, subtables: [buildSingleSubtable(pairs)] });
    }
    if (ligRules.length) {
      lookupIndices.push(lookups.length);
      lookups.push({ type: LIGATURE_SUBST, flag: 0, subtables: buildLigatureSubtables(ligRules, index, feat.tag) });
    }
    if (feat.when) {
      if (feat.tag !== 'rvrn') throw new Error(`GSUB feature "${feat.tag}": only rvrn can hold along part of an axis`);
      varied = { tag: feat.tag, lookups: lookupIndices, when: feat.when };
    }
    featureRecords.push({ tag: feat.tag, lookups: feat.when ? [] : lookupIndices });
  }

  if (!featureRecords.length) return null;
  featureRecords.sort((a, b) => (a.tag < b.tag ? -1 : a.tag > b.tag ? 1 : 0));

  const table = layoutTable({
    features: featureRecords,
    lookups,
    extension: EXTENSION_SUBSTITUTION,
  });
  return varied ? withVariation(table, featureRecords.findIndex((f) => f.tag === varied.tag), varied.lookups, varied.when) : table;
}
