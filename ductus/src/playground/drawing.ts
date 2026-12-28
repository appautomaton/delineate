/**
 * One letter as it is drawn: its strokes laid over one another, the spine each follows, the ribs
 * across it, and a grip on every part an axis moves. Pull the grip and the axis follows.
 */

import { build, type AxisSpec, type Face, type GlyphDef, type Location } from '../face.ts';
import { centre, outline, spine } from '../glyph/stroke.ts';
import type { CubicSegment, Point } from '../sfnt/types.ts';
import { computeHandles, ribEdges, type HandleAxis, type StageHandle } from './calipers.ts';

/** The paper it is drawn on, in font units: from below g to above l, and taller where an accent needs it. */
const WIDE = 1400;
const TOP = 800;
const BOTTOM = -255;
/** The least a hand travels from one end of an axis to the other, in CSS pixels. */
const TRAVEL = 180;

export interface Drawing {
  /** Draws a letter; returns its advance. */
  draw(face: Face<any, any>, def: GlyphDef<any>, loc: Location, design: Record<string, number>): number;
}

const f1 = (v: number) => String(Math.round(v * 10) / 10);
const path = (start: Point, segments: CubicSegment[], close: boolean) =>
  `M${f1(start.x)} ${f1(start.y)}` +
  segments.map((s) => (s.type === 'line' ? `L${f1(s.to.x)} ${f1(s.to.y)}` : `C${f1(s.c1.x)} ${f1(s.c1.y)} ${f1(s.c2.x)} ${f1(s.c2.y)} ${f1(s.to.x)} ${f1(s.to.y)}`)).join('') +
  (close ? 'Z' : '');

export function createDrawing(svg: SVGSVGElement, axis: (tag: string) => AxisSpec | undefined, onAxis: (tag: HandleAxis, value: number) => void): Drawing {
  svg.classList.add('drawn');
  let handles: StageHandle[] = [];
  let at: Location = {};
  let top = TOP;
  let held: { handle: StageHandle; spec: AxisSpec; x: number; y: number; from: number } | null = null;

  const clamp = (spec: AxisSpec, v: number) => Math.round(Math.min(spec.max, Math.max(spec.min, v)));
  const gripOf = (e: Event) => (e.target as Element).closest<SVGGElement>('[data-axis]');

  svg.addEventListener('pointerdown', (e) => {
    const tag = gripOf(e)?.dataset.axis;
    const handle = handles.find((h) => h.axis === tag);
    const spec = tag && axis(tag);
    if (!handle || !spec) return;
    e.preventDefault();
    held = { handle, spec, x: e.clientX, y: e.clientY, from: at[spec.tag] };
    svg.setPointerCapture(e.pointerId);
  });
  svg.addEventListener('pointermove', (e) => {
    if (!held) return;
    const box = svg.getBoundingClientRect();
    const units = Math.max(WIDE / box.width, (top - BOTTOM) / box.height);
    const along = (e.clientX - held.x) * units * held.handle.ux - (e.clientY - held.y) * units * held.handle.uy;
    // The grip follows the hand, but where an axis barely moves the outline the hand still gets a full stroke of travel.
    const most = (held.spec.max - held.spec.min) / (TRAVEL * units);
    const scale = Math.sign(held.handle.scale) * Math.min(Math.abs(held.handle.scale), most);
    onAxis(held.handle.axis, clamp(held.spec, held.from + along * scale));
  });
  const release = () => { held = null; };
  svg.addEventListener('pointerup', release);
  svg.addEventListener('pointercancel', release);
  svg.addEventListener('keydown', (e) => {
    const tag = gripOf(e)?.dataset.axis as HandleAxis | undefined;
    const spec = tag && axis(tag);
    if (!tag || !spec) return;
    const step = (spec.max - spec.min) / (e.shiftKey ? 10 : 40);
    const by = { ArrowRight: step, ArrowUp: step, ArrowLeft: -step, ArrowDown: -step }[e.key];
    if (!by) return;
    e.preventDefault();
    e.stopPropagation();
    onAxis(tag, clamp(spec, at[tag] + by));
  });

  return {
    draw(face, def, loc, design) {
      at = loc;
      const m = face.resolve(loc, design);
      const g = build(face, def, m);
      const { xHeight, capHeight } = face.vertical(m);
      const ox = Math.round((WIDE - g.advance) / 2);
      const metricYs = [0, xHeight, capHeight];
      top = Math.max(TOP, 40 + Math.max(...g.contours.flatMap((c) => c.segments.map((s) => s.to.y))));
      svg.setAttribute('viewBox', `0 ${f1(-top)} ${WIDE} ${f1(top - BOTTOM)}`);
      handles = computeHandles(face, def, loc, design, g.strokes, g.advance, { ox, width: WIDE, metricYs });

      const strokes = g.strokes.map((s) => `<path class="stroke" d="${outline(s).map((c) => path(c.start, c.segments, true)).join('')}"/>`).join('');
      const ribs = g.strokes.flatMap((s) => s.ribs.map((k) => { const { l, r } = ribEdges(k); return `<line class="rib" x1="${f1(l.x)}" y1="${f1(l.y)}" x2="${f1(r.x)}" y2="${f1(r.y)}"/>`; })).join('');
      const spines = g.strokes.map((s) => `<path class="spine" d="${path(centre(s.ribs[0]), spine(s), !!s.closed)}"/>`).join('');
      const grips = handles.map((h) => {
        const spec = axis(h.axis);
        if (!spec) return '';
        const reach = h.ax === undefined || h.ay === undefined ? '' : `<line class="reach" x1="${f1(h.ax)}" y1="${f1(-h.ay)}" x2="${f1(h.x)}" y2="${f1(-h.y)}"/>`;
        return `<g class="handle${held?.handle.axis === h.axis ? ' active' : ''}" data-axis="${h.axis}" tabindex="0" role="slider" aria-label="${spec.name}" aria-valuemin="${spec.min}" aria-valuemax="${spec.max}" aria-valuenow="${Math.round(loc[h.axis])}">` +
          `${reach}<circle class="hit" cx="${f1(h.x)}" cy="${f1(-h.y)}" r="54"/><circle class="grip" cx="${f1(h.x)}" cy="${f1(-h.y)}" r="14"/>` +
          `<text class="tag" x="${f1(h.x + h.tx * 1.5)}" y="${f1(-h.y + h.ty * 1.5)}"${h.anchor ? ` text-anchor="${h.anchor}"` : ''}>${spec.name} ${Math.round(loc[h.axis])}</text></g>`;
      }).join('');

      const focused = svg.contains(document.activeElement) ? (document.activeElement as SVGElement).dataset.axis : undefined;
      svg.innerHTML =
        metricYs.map((y) => `<line class="metric" x1="0" x2="${WIDE}" y1="${f1(-y)}" y2="${f1(-y)}"/>`).join('') +
        `<g transform="translate(${ox} 0) scale(1 -1)">${strokes}${ribs}${spines}</g><g transform="translate(${ox} 0)">${grips}</g>`;
      if (focused) svg.querySelector<SVGElement>(`[data-axis="${focused}"]`)?.focus();
      return g.advance;
    },
  };
}
