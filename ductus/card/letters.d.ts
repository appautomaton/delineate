// What bake.ts writes to letters.js when the card is built.

/** A letter: its strokes in the order they are made, each as the kinds of its segments, `l` straight and `c` curved, in
    parts: its left side, across its end, its right side coming back, and across its beginning. A ring, marked `o`, has two
    parts, its sides; `+` marks a serif. And its points at every place it is taken at (pack.ts), its advance the last of them. */
export type BakedLetter = { strokes: string; points: string };
/** A face: how far it leans, in degrees, the weights it is taken at, how far its serifs are out at each stop, from 0 to
    1, its letters, and the kerning of each pair that has any, at every weight of every stop. */
export type Baked = { slant: number; weights: number[]; serifs: number[]; letters: Record<string, BakedLetter>; kerning: Record<string, number[]> };
export const BAKED: Record<string, Baked>;
