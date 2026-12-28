/**
 * Tags: whether a glyph says what its strokes are and what their ends meet, as a sibling face
 * reading them needs it to (src/glyph/stroke.ts).
 *
 *   tagFaults(strokes): string[]   every stroke without a role; every open end without a joint;
 *                                  a free end without its terminal; a joined end without the
 *                                  stroke it meets, or meeting itself or no stroke; a mitre the
 *                                  stroke it meets does not return; a joined end that leaves
 *                                  its rounding to the finish, as only a terminal may
 */

import type { Rib, Stroke } from '../glyph/stroke.ts';

export function tagFaults(strokes: readonly Stroke[]): string[] {
  const out: string[] = [];
  const isEnd = (s: Stroke, j: number) => !s.closed && (j === 0 || j === s.ribs.length - 1);
  const endsOf = (s: Stroke): Rib[] => (s.closed ? [] : [s.ribs[0], s.ribs[s.ribs.length - 1]]);
  strokes.forEach((s, i) => {
    if (!s.role) out.push(`stroke ${i} has no role`);
    s.ribs.forEach((r, j) => {
      const at = `stroke ${i} (${s.role ?? '?'}) rib ${j}`;
      if (!isEnd(s, j)) {
        if (r.joint === 'free' || r.terminal) out.push(`${at}: an inner rib is not free`);
        if (r.meets !== undefined && (r.meets === i || !strokes[r.meets])) out.push(`${at}: meets no other stroke`);
        return;
      }
      if (!r.joint) {
        out.push(`${at}: an open end says nothing of what it meets`);
        return;
      }
      if (r.joint === 'free') {
        if (!r.terminal) out.push(`${at}: a free end says nothing of what it ends`);
        if (r.meets !== undefined) out.push(`${at}: a free end meets stroke ${r.meets}`);
        return;
      }
      if (r.terminal) out.push(`${at}: a ${r.joint} end is no terminal`);
      if (r.meets === undefined || r.meets === i || !strokes[r.meets]) {
        out.push(`${at}: a ${r.joint} end meets no other stroke`);
        return;
      }
      if (r.round === undefined) out.push(`${at}: a ${r.joint} end rounds as a terminal does; say how it rounds`);
      if (r.joint === 'mitre' && !endsOf(strokes[r.meets]).some((e) => e.joint === 'mitre' && e.meets === i)) out.push(`${at}: mitres on stroke ${r.meets}, which does not mitre back`);
    });
  });
  return out;
}
