/**
 * Kerning measured on a grid of places, as a face's `kerning` hook.
 *
 *   kerningOf(table): (loc) => Kerning    multilinear between the grid's levels, held past its ends
 *
 * A table holds each pair's values at every point of a grid of some axes' levels (written by
 * `npm run kern`); on every other axis the values hold. Between levels they run linearly, so
 * a font whose masters include the grid interpolates them exactly.
 */

import type { Kerning, Location } from '../face.ts';

export interface KerningTable {
  /** The axes the values vary on, each with its levels in user units, ascending. */
  axes: Record<string, number[]>;
  left: Record<string, string[]>;
  right: Record<string, string[]>;
  /** By left class, then right class: a value at each point of the grid, the first axis slowest. */
  pairs: Record<string, Record<string, number[]>>;
}

export function kerningOf(table: KerningTable): (loc: Location) => Kerning {
  const axes = Object.entries(table.axes);
  const size = axes.reduce((n, [, levels]) => n * levels.length, 1);
  for (const [l, row] of Object.entries(table.pairs)) {
    for (const [r, values] of Object.entries(row)) {
      if (values.length !== size) throw new Error(`Kerning ${l} ${r}: ${values.length} values for a grid of ${size}`);
    }
  }
  return (loc) => {
    // Each grid point's weight: per axis, the two levels around the location, linearly.
    let weights = new Map<number, number>([[0, 1]]);
    for (const [tag, levels] of axes) {
      const v = Math.min(Math.max(loc[tag] ?? levels[0], levels[0]), levels.at(-1)!);
      let i = 0;
      while (i < levels.length - 2 && v > levels[i + 1]) i++;
      const t = levels.length > 1 ? (v - levels[i]) / (levels[i + 1] - levels[i]) : 0;
      const next = new Map<number, number>();
      for (const [at, w] of weights) {
        const add = (j: number, f: number) => f && next.set(at * levels.length + j, (next.get(at * levels.length + j) ?? 0) + w * f);
        add(i, 1 - t);
        if (levels.length > 1) add(i + 1, t);
      }
      weights = next;
    }
    const pairs: Kerning['pairs'] = [];
    for (const [l, row] of Object.entries(table.pairs)) {
      for (const [r, values] of Object.entries(row)) {
        let value = 0;
        for (const [at, w] of weights) value += w * values[at];
        pairs.push([l, r, value]);
      }
    }
    return { left: table.left, right: table.right, pairs };
  };
}
