// What build.ts writes beside the page's modules, from the drawings.

import type { Written } from "./written.d.ts";

/** Letters of Delineate's serif, stroke by stroke. */
export const WRITTEN: Written;
/** For each letter of the field, the places in weight and serif where it was drawn beyond the six corners and sides. */
export const DRAWN: Record<string, [wght: number, SERF: number][]>;
