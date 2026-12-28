// The plume of tile 03, before any of it is drawn: the box of air, the slits that let the smoke go, what stirs it, the dyes,
// and the camera. All of it is numbers; air.ts moves them and shaders/plume.ts holds the programs.
//
// The stream has a frame of its own: x runs along it, y across it, z in depth, and a picture of the wide tile is about 0.7
// high. The air is always the same; a tile of another shape only looks at it from another side.

import type { V2, V3 } from "./types.ts";

/** The box of air: how many cells along the stream, across it and in depth; how many slices lie side by side in its
    texture; how wide a cell is; and where the box begins. */
export const AIR = { cells: [104, 48, 24], across: 6, cell: 0.0268, low: [-0.26, -0.173, -0.3216] } as const;

/** The smoke: how many slits there are, how many points go round each, how many rows of them are alive, the time between
    one row and the next, and how many rows can be let go in one picture. */
export const NET = { loops: 3, points: 224, rows: 600, every: 1 / 50, born: 4 } as const;

/** The air is solved in steps of this length, whatever the pace of the pictures; and the plume is seen a little slowed, as
    smoke is in a film. */
export const STEP = 1 / 30;
export const PACE = 0.6;

/** The moment the plume is first seen at, which ?still keeps, and how long the air has been moving by then. */
export const BEST = 76;
export const BEFORE = 20;

/** What moves the air. */
export const WIND = {
  /** The still wind along the stream, and how much faster it blows out of the slits. */
  along: 0.16, jet: 0.24,
  /** How fast the slits turn the smoke about the stream, so that the plumes wind round each other. */
  swirl: 2,
  /** How strongly warm smoke is lifted across the stream, and how fast it cools. */
  lift: 0.03, cool: 0.12,
  /** Slow waves of force that never repeat together: how strong, where along the stream they begin and are at full strength,
      and how much of them there is before that. So the smoke comes in as smooth as glass and breaks into curls. */
  stir: 0.13, from: 0.3, full: 1.5, early: 0.2,
  /** How strongly eddies are kept alive; how fast the smallest rub themselves out; how fast all of it calms to the wind. */
  curl: 0.12, rub: 0.015, calm: 0.05,
};

/** How rough the air is at a moment: calm most of the time, so that the long folds are the picture, with a rougher passage
    now and then. */
export const roughAt = (t: number): number => 0.72 + 0.5 * Math.max(0, Math.sin(0.12 * t + 1.4 * Math.sin(0.047 * t))) ** 4;

/** The way each wave runs (the longer this is, the closer its crests), and how fast its clock goes. */
export const WAVES: readonly (readonly [number, number, number, number])[] = [
  [4.1, 2.2, 3, 0.53], [2.3, 5.2, -2, 0.71], [6.2, -3.1, 4, 0.97], [3.1, 6.3, 5, 0.61], [7.9, 4.4, -6, 1.31], [5.3, -7.7, 3, 1.13],
];

/** Where the slits lie along the stream, out of the picture. */
export const FROM = -0.14;

/** The three slits at a moment: four clocks that change their curves, and of each its middle across and in depth, and how
    wide and how deep it is. */
export function slitsAt(t: number): { clocks: number[]; mouths: number[] } {
  const y = 0.42 + 0.05 * Math.sin(0.37 * t) + 0.03 * Math.sin(0.83 * t + 1);
  return {
    clocks: [0.62 * t, 0.46 * t + 1, 0.82 * t + 2, 0.74 * t + 4],
    mouths: [
      y + 0.09 + 0.03 * Math.sin(0.29 * t), 0.03, 0.082, 0.063,
      y, -0.02, 0.12, 0.09,
      y - 0.1 + 0.03 * Math.sin(0.43 * t + 2), 0.02, 0.075, 0.054,
    ],
  };
}

/** How wide the reader's hand is in the air. */
export const HAND = 0.075;

/** The dyes of a palette, one for each slit: what a unit of it takes from white light by day, and the light it gives by
    night. The three of a palette all let the same colour through, so however they lie over one another what is left is
    clean, and never grey: red for the hot ones, sea green for the minerals, blue for the orchids. */
export type Dyes = { take: readonly [V3, V3, V3]; give: readonly [V3, V3, V3] };
export const DYES: readonly Dyes[] = [
  // Thermal: coral at the edges of the middle one, with cinnabar and amber on either side.
  { take: [[0.03, 1.6, 0.86], [0, 0.95, 0.95], [0, 0.42, 1.6]], give: [[1, 0.09, 0.22], [1, 0.2, 0.05], [1, 0.46, 0.06]] },
  // Mineral: azurite, turquoise, malachite.
  { take: [[1.5, 0.78, 0.1], [1.6, 0.3, 0.22], [1.55, 0.28, 0.58]], give: [[0.03, 0.3, 0.9], [0.02, 0.62, 0.6], [0.06, 0.8, 0.44]] },
  // Orchid: magenta, violet, periwinkle.
  { take: [[0.06, 1.5, 0.4], [0.72, 1.4, 0.04], [1.3, 0.62, 0]], give: [[1, 0.1, 0.42], [0.42, 0.14, 1], [0.1, 0.42, 1]] },
];

/** The camera: the place in the stream it looks at, how much of it is seen from top to bottom, how steeply the stream runs
    upwards in the picture, and how far in from its left, right, lower and upper edge the smoke is whole, half the picture being 1. */
export type View = { at: V2; high: number; lean: number; rim: [number, number, number, number] };

/** The wide tile sees the whole life of the plume, from left to right. In a square one the stream climbs across it, and in
    the card on the front page it rises. */
export function viewOf(aspect: number, compact: number): View {
  if (compact > 0.5) return { at: [1.12, 0.54], high: 1.1, lean: 1.2, rim: [0.2, 0.2, 0.42, 0.36] };
  const t = Math.min(Math.max((2.2 - aspect) / 1.2, 0), 1), of = (a: number, b: number) => a + (b - a) * t;
  return { at: [of(1.215, 1.08), of(0.495, 0.47)], high: of(0.78, 1), lean: of(0.1, 0.42), rim: [of(0.4, 0.42), of(0.4, 0.32), 0.26, 0.26] };
}
