// The table and the light on it. The table is one flat field, and what stands in for a shadow is a bundle
// of lines that runs out from the vessel's foot on the side away from the light, each broken in its own way;
// one of them is the light itself, which the glass and the water have gathered.

import { GAP, PEN, PITCH, route, run, type Mark } from "./pen.ts";
import { ink, type Setting } from "./palette.ts";

// Each line of the shadow, front to back: where it starts and its pieces, in steps ("-" a piece, "." a dot).
const LINES = ["-9 .  -4", "-15 . . -3", "-6 . -11 -2 .", "-3 -8"];

export function shadow(x: number, foot: number, edge: number, s: Setting, light = 1): Mark[] {
  const out: Mark[] = [];
  LINES.forEach((spec, i) => {
    const y = foot - PEN / 2 - i * PITCH, bright = i === light;
    let u = 16 + i * PITCH;
    const way = route([x, y], [["e", Math.max(1, edge - x + 40)]]);
    for (const token of spec.trim().split(/\s+/)) {
      const len = token[0] === "-" ? Number(token.slice(1)) * PITCH : 0.1;
      out.push(run(way, u, u + len, 0, ink(bright ? s.shine : s.shade), u * 0.6));
      u += len + PEN + GAP;
    }
  });
  return out;
}
