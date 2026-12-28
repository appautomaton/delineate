// Tile 04, as numbers: six blocks of cast glass, one above the other (or side by side) in a dark room, with a lamp behind
// each. What colour each is where it is thin and where it is thick is said here, and where its lamp hangs; what is cut into
// its back is said in shaders/lantern.ts. vesselsOf() gives everything those shaders need.

import { hexToSrgb } from "./palette.ts";
import { LANTERN_SPECS, getLanternSlotRects, isVerticalLantern, type PlateFrame, type V3 } from "./types.ts";

const linear = (c: number): number => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

export const VESSEL_COUNT = LANTERN_SPECS.length;

/** Two colours for each vessel in each palette: what one sees before the lamp, where the glass is hollowed and thin, and what
    is left of it at the edge, where it is thick. Everything between them is the glass's own doing. Each palette is one family,
    and goes round: every vessel stands between two that are near it. */
const COLORS: readonly (readonly (readonly [thin: string, thick: string])[])[] = [
  // Spectrum: a sky at dusk.
  [["#FFC9B0", "#B8324F"], ["#E9B6D6", "#6A2A74"], ["#A9B4F0", "#2B2F86"], ["#F3DDE2", "#7A5AA6"], ["#F0B4A8", "#8E2C5A"], ["#FFD59A", "#C2481F"]],
  // Mineral: stones out of the sea.
  [["#CFE6D6", "#1F7369"], ["#BFE0E6", "#1F5A78"], ["#B9C7E2", "#2A3F86"], ["#F1E6E0", "#70507C"], ["#D9D6B0", "#5E6B32"], ["#F0D9B4", "#A65F26"]],
  // Nocturne: a garden by night.
  [["#F2B3C8", "#7E1E4E"], ["#C7A9F2", "#3F1F86"], ["#9DB6F6", "#17277E"], ["#D7D9F7", "#4A4E9E"], ["#E3A6DE", "#5E1E78"], ["#F4B7A6", "#8A2A44"]],
];
/** How long the way through the glass is where those two are meant. */
const THIN = 0.42, THICK = 1.05;

/** Where each one's lamp hangs behind it (1 is half the vessel's width), and how far its light reaches. */
const LAMPS: readonly (readonly [x: number, y: number, reach: number])[] = [
  [0, 0.16, 0.95], [0, 0.1, 0.9], [-0.25, 0.1, 1], [0, 0.1, 0.95], [0.1, 0.14, 0.95], [0.1, 0.12, 0.95],
];

/** How steep the cut in each one's back is, and how much glass it takes away. */
const CUTS: readonly (readonly [steep: number, depth: number])[] = [[0.035, 0.2], [0.045, 0.10], [0.014, 0.17], [0.018, 0.13], [0.023, 0.13], [0.036, 0.12]];

export type VesselScene = {
  kind: number;
  /** Its middle and half its size, in CSS pixels from the top left; how many of those make one unit of its own. */
  box: [number, number, number, number]; unit: number;
  /** The camera, from its middle, in its own units. */
  eye: V3;
  /** What one unit of the glass takes away, the light of its lamp, and the colour it has where it is thick. */
  dye: V3; lamp: V3; deep: V3;
  /** Where the lamp hangs, and how far its light reaches. */
  at: V3;
  depth: readonly [number, number];
  /** The light it gives out all together; and what it gets of that from the one before it and the one after it. */
  gives: V3; above: V3; below: V3;
};

const unitOf = (w: number, h: number, vertical: boolean): number => (vertical ? w / 2 : h / 2.16);
/** How far above the foot of a vessel of this size the middle of its name is, where the glass is thick. */
export const nameAt = (w: number, h: number, vertical: boolean): number => 0.2 * unitOf(w, h, vertical);

/** How many CSS pixels the vessels go for one step of the scroll, from where it now is. */
export function slotLength(scroll: number, w: number, h: number): number {
  const a = getLanternSlotRects(scroll, w, h), b = getLanternSlotRects(scroll + 0.02, w, h);
  const k = a.reduce((best, s, i) => (Math.abs(s.dist) < Math.abs(a[best].dist) ? i : best), 0);
  return (isVerticalLantern(w, h) ? a[k].y - b[k].y : a[k].x - b[k].x) / 0.02;
}

export function vesselsOf(frame: PlateFrame, w: number, h: number): { all: VesselScene[]; vertical: boolean } {
  const vertical = isVerticalLantern(w, h), slots = getLanternSlotRects(frame.scroll, w, h), t = frame.time;
  const unit = unitOf(slots[0].w, slots[0].h, vertical);
  const kinds = frame.glass ?? [0, 1, 2].map((k) => (k === (frame.paletteIndex ?? 0) ? 1 : 0));
  const eye: V3 = [w / 2 + (frame.pointer[0] - 0.5) * frame.hover * w * 1.6, h / 2 + (frame.pointer[1] - 0.5) * frame.hover * h * 0.9, unit * 9];
  const all = slots.map((s, i): VesselScene => {
    const cx = s.x + s.w / 2, cy = s.y + s.h / 2, [x, y, reach] = LAMPS[i];
    const color = (which: 0 | 1): V3 => [0, 1, 2].map((c) => kinds.reduce((sum, k, p) => sum + k * linear(hexToSrgb(COLORS[p][i][which])[c]), 0)) as V3;
    const thin = color(0), thick = color(1), dye = thin.map((c, k) => Math.log(c / Math.max(thick[k], 0.004)) / (THICK - THIN)) as V3;
    return {
      kind: i, box: [cx, cy, s.w / 2, s.h / 2], unit, eye: [(eye[0] - cx) / unit, (cy - eye[1]) / unit, eye[2] / unit],
      dye, lamp: thin.map((c, k) => c * Math.exp(dye[k] * THIN)) as V3, deep: thick,
      at: [x + 0.06 * Math.sin(0.23 * t + i * 1.9), y + 0.04 * Math.sin(0.31 * t + i), reach], depth: CUTS[i],
      gives: thin.map((c, k) => 0.35 * c + 0.65 * thick[k]) as V3, above: [0, 0, 0], below: [0, 0, 0],
    };
  });
  all.forEach((v, i) => { v.above = all[(i + 5) % 6].gives; v.below = all[(i + 1) % 6].gives; });
  return { all, vertical };
}
