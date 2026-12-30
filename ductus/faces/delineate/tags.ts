/**
 * What each stroke's ends meet, read from the drawing: an end that lies inside another stroke, in the sans and in the serif
 * alike, is buried in it, and every other end is free. Read once for each glyph, for its strokes stand alike everywhere.
 */

import { sidePoints, type Joint, type Role, type Stroke, type Terminal } from '../../src/glyph/stroke.ts';
import type { Point } from '../../src/sfnt/types.ts';
import { resolve, type Design, type Metrics } from './space.ts';

type Tag = { joint: Joint; terminal?: Terminal; meets?: number };
const ENDS: Partial<Record<Role, Terminal>> = { stem: 'stem', dot: 'stem', bar: 'bar', diagonal: 'diagonal' };

const outlineOf = (s: Stroke): Point[] => (s.closed ? sidePoints(s, 'r', 12).flat() : [...sidePoints(s, 'l', 12).flat(), ...sidePoints(s, 'r', 12).flat().reverse()]);
const inside = (p: Point, ring: readonly Point[]): boolean => {
  let within = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = [ring[i], ring[j]];
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) within = !within;
  }
  return within;
};

/** For each stroke's two ends, the other stroke its middle lies in, or none. */
function met(strokes: readonly Stroke[]): (number | undefined)[][] {
  const outlines = strokes.map(outlineOf);
  // A dot stays whole and round, whatever is laid over it.
  return strokes.map((s, i) => (s.closed ? [] : s.role === 'dot' ? [undefined, undefined] : [0, s.ribs.length - 1].map((j) => {
    const { l, r } = s.ribs[j], p = { x: (l.x + r.x) / 2, y: (l.y + r.y) / 2 }, k = outlines.findIndex((o, n) => n !== i && inside(p, o));
    return k < 0 ? undefined : k;
  })));
}

/** The same drawing, its strokes and ends tagged. */
export function tagged(draw: (m: Metrics) => Stroke[], design: Design): (strokes: Stroke[]) => Stroke[] {
  let tags: Tag[][] | undefined;
  const read = (): Tag[][] => {
    const [sans, serif] = [0, 100].map((SERF) => draw(resolve({ wght: 400, SERF, GRAD: 0 }, design)));
    const [a, b] = [met(sans), met(serif)];
    return sans.map((s, i) => a[i].map((k, j): Tag => (k !== undefined && b[i][j] !== undefined ? { joint: 'buried', meets: k } : { joint: 'free', terminal: ENDS[s.role ?? 'stem'] ?? 'curve' })));
  };
  return (strokes) => {
    tags ??= read();
    return strokes.map((s, i) => ({ role: 'stem' as const, ...s, ribs: s.ribs.map((r, j) => {
      const t = s.closed ? undefined : j === 0 ? tags![i][0] : j === s.ribs.length - 1 ? tags![i][1] : undefined;
      return t ? { ...r, ...t, ...(t.joint === 'free' ? {} : { round: 0 }) } : r;
    }) }));
  };
}
