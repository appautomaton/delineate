/**
 * An upright drawing leant over, for an italic.
 *
 *   slant(d, deg, about, light)   every stroke sheared `deg` degrees about the height `about`, its rounds faired again
 *
 * A shear alone would swell a round at one shoulder and starve it at the other, so a closed stroke lets its ribs slide along
 * the sheared curve and has its handles solved anew (flow.ts). Everything else keeps the handles it was drawn with. Letters
 * all lean about one height, so the white between two of them is what it was between them upright.
 */

import type { Drawn } from '../face.ts';
import type { Side, Stroke } from '../glyph/stroke.ts';
import type { Point } from '../sfnt/types.ts';
import { flow } from './flow.ts';

const RAD = Math.PI / 180;

export function slant(d: Drawn, deg: number, about: number, light: number): Drawn {
  const k = Math.tan(deg * RAD);
  const lean = (p: Side): Side => {
    const dy = Math.sin(p.a * RAD);
    const a = Math.atan2(dy, Math.cos(p.a * RAD) + k * dy) / RAD;
    // The direction nearest the one it had: a turn past 360 stays one.
    const over = (v: Point): Point => ({ x: v.x + v.y * k, y: v.y });
    return { ...p, x: p.x + (p.y - about) * k, a: a + 360 * Math.round((p.a - a) / 360), ...(p.into ? { into: over(p.into) } : {}), ...(p.onto ? { onto: over(p.onto) } : {}) };
  };
  return {
    ...d,
    strokes: d.strokes.map((s): Stroke => {
      const leant: Stroke = { ...s, ribs: s.ribs.map((r) => ({ ...r, l: lean(r.l), r: lean(r.r) })) };
      if (!s.closed || s.tucked) return leant;
      return flow(leant, { hold: 1.5, together: light, free: Object.fromEntries(leant.ribs.map((_, i) => [i, [12, 0] as const])) });
    }),
  };
}
