// Yarn: a thread close enough to have a body. It is a sheet rolled into a tube and twisted, so its lines are its
// fibres and wind round it, and the burin draws it as it draws the cloth. Lengths are in threads: the middles of two
// neighbours in the weave lie 1 apart.

import type { Sheet } from "./burin.ts";
import { add, cross, sub, unit, type V3 } from "./space.ts";

/** How many rows of nodes go round a yarn, and how many more overlap where it closes. */
const ROUND = 14;
const LAP = 2;
export const PER = ROUND + 2 * LAP + 1;
/** The count of lines that sets `fibres` round a yarn; a multiple of 8, so they meet where it closes. */
export const fibres = (n: number) => (n * (PER - 1)) / ROUND;

export type Path = { at: (u: number) => V3; thick: (u: number) => number; /** Turns from end to end. */ twist: number };

export function yarns(paths: readonly Path[], cols: number): Sheet {
  const at = new Float32Array(paths.length * PER * cols * 3);
  paths.forEach(({ at: along, thick, twist }, k) => {
    let side: V3 = [0, 0, 1];
    for (let i = 0; i < cols; i++) {
      const u = i / (cols - 1);
      const e = 0.5 / (cols - 1);
      const way = unit(sub(along(Math.min(1, u + e)), along(Math.max(0, u - e))));
      // The frame is carried along the thread, so only the twist turns it.
      const b = unit(cross(way, i ? side : Math.abs(way[2]) > 0.9 ? [0, 1, 0] : [0, 0, 1]));
      side = cross(b, way);
      const middle = along(u);
      const r = thick(u);
      for (let j = 0; j < PER; j++) {
        const turn = ((j - LAP) / ROUND + twist * u) * 2 * Math.PI;
        at.set(add(add(middle, b, r * Math.cos(turn)), side, r * Math.sin(turn)), ((k * PER + j) * cols + i) * 3);
      }
    }
  });
  return { cols, rows: paths.length * PER, per: PER, at };
}
