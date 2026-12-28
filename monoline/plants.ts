// The flowers a vase can hold, gathered by the gardens they grow in (the Garden's own climates).
//
// Each plant names the parts it can play in an arrangement, how many lines it would bring, and its
// kinds: the true colours it is grown in. A kind is a short ladder of inks, light to deep, that the
// drawing paints with; how it is drawn is in fynbos.ts and eastasia.ts.

import type { Mark, Pt, Route } from "./pen.ts";
import type { Lch } from "./palette.ts";
import * as cape from "./fynbos.ts";
import * as east from "./eastasia.ts";

/**
 * line     the gesture that sets the height or the reach: a bundle of lines
 * hang     a gesture that goes over and comes down
 * hero     the one great flower
 * accent   a second flower that answers it
 * leaf     foliage, a branch or a sprig
 * fill     small flowers, low, where the stems part
 */
export type Part = "line" | "hang" | "hero" | "accent" | "leaf" | "fill";

/** Inks by name, as finished colours. Every drawing has the card's own: paper, stem, leaf, wood and the rest. */
export type Inks = Record<string, string>;

export type Stem = {
  way: Route;
  /** Its lines, each by how far it runs to the right of the way. */
  offs: number[];
  /** The colour of each, the same in the glass as above it. */
  tones: string[];
  /** How far along the way the glass ends, and how far before the stem stands clear of the others. */
  mouth: number;
  clear: number;
  /** Where its last straight begins. */
  last: number;
  /** The side left open to it: 1 to the right of the way, -1 to the left. */
  free: 1 | -1;
  /** Where others stand close: its lines leave to the open side only, or not so far. */
  only?: boolean;
  near?: boolean;
};

export type Kind = Record<string, Lch>;

export type Plant = {
  name: string;
  parts: Part[];
  /** The most lines it brings, and the fewest it can be drawn with. */
  lines: readonly [number, number];
  /** The inks its lines take, one after another. */
  wood: string[];
  kinds: Kind[];
  /** It hangs of itself, from a vine that stays level; anything else that goes over bends down at its end. */
  hangs?: true;
  /** Marks for the stem and all it carries. The head begins to open when the front has come to `at`. */
  draw(stem: Stem, ink: Inks, at: number, r: () => number): Mark[];
  /** What a hero has let fall on the table. */
  fallen?(p: Pt, deg: number, ink: Inks, at: number): Mark[];
};

export type Garden = { key: string; name: string; region: string; plants: Plant[] };

const gold: Lch = [0.86, 0.17, 90];

const reed: Plant = {
  name: "Cape thatching reed", parts: ["line", "hang"], lines: [6, 2], wood: ["light", "mid", "deep", "spot", "mid", "light"], draw: cape.reed,
  kinds: [
    { light: [0.86, 0.07, 82], mid: [0.75, 0.095, 74], deep: [0.64, 0.095, 62], dark: [0.47, 0.09, 50] },
    { light: [0.66, 0.1, 68], mid: [0.54, 0.095, 58], deep: [0.44, 0.08, 48], dark: [0.32, 0.06, 40] },
  ],
};
const protea: Plant = {
  name: "King protea", parts: ["hero"], lines: [1, 1], wood: ["stem"], draw: cape.protea, fallen: cape.shed,
  kinds: [
    { light: [0.87, 0.075, 12], mid: [0.74, 0.135, 8], deep: [0.6, 0.17, 6], under: [0.45, 0.14, 8], heart: [0.97, 0.02, 70], heartDeep: [0.87, 0.05, 30] },
    { light: [0.72, 0.17, 18], mid: [0.58, 0.2, 20], deep: [0.46, 0.17, 18], under: [0.33, 0.12, 14], heart: [0.95, 0.035, 70], heartDeep: [0.84, 0.07, 35] },
    { light: [0.98, 0.02, 100], mid: [0.89, 0.055, 108], deep: [0.77, 0.09, 116], under: [0.58, 0.1, 130], heart: [0.93, 0.07, 85], heartDeep: [0.82, 0.11, 70] },
  ],
};
const pincushion: Plant = {
  name: "Pincushion", parts: ["accent"], lines: [1, 1], wood: ["stem"], draw: cape.pincushion,
  kinds: [
    { light: [0.89, 0.16, 92], mid: [0.76, 0.18, 58], deep: [0.66, 0.21, 42], under: [0.5, 0.18, 32] },
    { light: [0.95, 0.05, 80], mid: [0.63, 0.22, 32], deep: [0.52, 0.2, 28], under: [0.38, 0.15, 25] },
    { light: [0.97, 0.07, 100], mid: [0.87, 0.17, 92], deep: [0.77, 0.165, 76], under: [0.6, 0.16, 55] },
  ],
};
const silverTree: Plant = {
  name: "Silver tree", parts: ["leaf", "line", "hang"], lines: [1, 1], wood: ["stem"], draw: cape.silverTree,
  kinds: [
    { light: [0.95, 0.012, 210], mid: [0.77, 0.03, 222] },
    { light: [0.74, 0.03, 200], mid: [0.54, 0.04, 215] },
  ],
};
const everlasting: Plant = {
  name: "Cape everlasting", parts: ["fill"], lines: [3, 3], wood: ["stem"], draw: cape.everlasting,
  kinds: [
    { light: [0.985, 0.01, 90], mid: [0.86, 0.035, 60], deep: [0.66, 0.16, 58], heart: gold },
    { light: [0.88, 0.08, 355], mid: [0.75, 0.14, 356], deep: [0.55, 0.17, 5], heart: gold },
    { light: [0.9, 0.16, 96], mid: [0.8, 0.165, 82], deep: [0.55, 0.15, 50], heart: [0.72, 0.18, 58] },
  ],
};

const plum: Plant = {
  name: "Plum", parts: ["line", "leaf"], lines: [5, 2], wood: ["wood", "bark"], draw: east.plum,
  kinds: [
    { light: [0.93, 0.045, 5], mid: [0.83, 0.1, 5], deep: [0.6, 0.19, 8], heart: gold, calyx: [0.45, 0.14, 15] },
    { light: [0.99, 0.008, 90], mid: [0.89, 0.03, 100], deep: [0.68, 0.15, 65], heart: gold, calyx: [0.55, 0.12, 130] },
    { light: [0.68, 0.21, 12], mid: [0.55, 0.21, 14], deep: [0.38, 0.14, 12], heart: gold, calyx: [0.35, 0.1, 15] },
  ],
};
const peony: Plant = {
  name: "Peony", parts: ["hero"], lines: [1, 1], wood: ["stem"], draw: east.peony, fallen: east.fallen,
  kinds: [
    { light: [0.88, 0.085, 5], mid: [0.78, 0.14, 6], deep: [0.66, 0.19, 8], under: [0.47, 0.17, 10], heart: gold, heartDeep: [0.72, 0.16, 65] },
    { light: [0.985, 0.012, 80], mid: [0.92, 0.04, 20], deep: [0.82, 0.085, 5], under: [0.5, 0.2, 355], heart: gold, heartDeep: [0.72, 0.16, 65] },
    { light: [0.67, 0.2, 14], mid: [0.55, 0.205, 16], deep: [0.44, 0.17, 16], under: [0.31, 0.12, 14], heart: gold, heartDeep: [0.72, 0.16, 65] },
    { light: [0.96, 0.09, 103], mid: [0.9, 0.145, 98], deep: [0.81, 0.16, 86], under: [0.56, 0.19, 32], heart: gold, heartDeep: [0.68, 0.18, 50] },
    { light: [0.88, 0.085, 45], mid: [0.77, 0.15, 36], deep: [0.67, 0.19, 32], under: [0.48, 0.17, 26], heart: gold, heartDeep: [0.72, 0.16, 65] },
  ],
};
const hydrangea: Plant = {
  name: "Hydrangea", parts: ["accent"], lines: [1, 1], wood: ["stem"], draw: east.hydrangea,
  kinds: [
    { light: [0.82, 0.1, 262], mid: [0.68, 0.16, 266], deep: [0.54, 0.19, 270], under: [0.38, 0.16, 274], heart: [0.96, 0.06, 100] },
    { light: [0.8, 0.12, 310], mid: [0.66, 0.18, 308], deep: [0.52, 0.19, 304], under: [0.37, 0.16, 300], heart: [0.96, 0.06, 100] },
    { light: [0.98, 0.02, 120], mid: [0.92, 0.065, 122], deep: [0.8, 0.11, 126], under: [0.56, 0.11, 135], heart: [0.8, 0.14, 100] },
    { light: [0.85, 0.1, 350], mid: [0.73, 0.17, 352], deep: [0.6, 0.2, 354], under: [0.43, 0.17, 356], heart: [0.96, 0.06, 100] },
  ],
};
const spiderLily: Plant = {
  name: "Red spider lily", parts: ["accent"], lines: [1, 1], wood: ["stem"], draw: east.spiderLily,
  kinds: [{ light: [0.7, 0.2, 30], mid: [0.62, 0.225, 28], deep: [0.49, 0.195, 26], heart: gold }],
};
const maple: Plant = {
  name: "Japanese maple", parts: ["leaf", "line"], lines: [5, 2], wood: ["wood", "bark"], draw: east.maple,
  kinds: [
    { light: [0.79, 0.165, 72], mid: [0.68, 0.18, 55], deep: [0.55, 0.18, 40] },
    { light: [0.64, 0.21, 34], mid: [0.52, 0.2, 30], deep: [0.4, 0.155, 26] },
    { light: [0.8, 0.16, 125], mid: [0.68, 0.155, 132], deep: [0.54, 0.13, 142] },
  ],
};
const wisteria: Plant = {
  name: "Japanese wisteria", parts: ["hang"], lines: [4, 2], hangs: true, wood: ["wood"], draw: east.wisteria,
  kinds: [
    { light: [0.82, 0.09, 302], mid: [0.68, 0.145, 300], deep: [0.53, 0.175, 298], heart: [0.93, 0.1, 100] },
    { light: [0.99, 0.01, 120], mid: [0.9, 0.05, 125], deep: [0.76, 0.1, 128], heart: gold },
    { light: [0.87, 0.085, 345], mid: [0.75, 0.14, 345], deep: [0.6, 0.17, 342], heart: [0.93, 0.1, 100] },
  ],
};

export const GARDENS: Garden[] = [
  { key: "fynbos", name: "Fynbos", region: "Western Cape", plants: [reed, protea, pincushion, silverTree, everlasting] },
  { key: "eastasian", name: "East Asia", region: "China, Korea, Japan", plants: [plum, peony, hydrangea, spiderLily, maple, wisteria] },
];
