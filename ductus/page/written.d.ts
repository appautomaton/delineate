// The letters the build takes from the drawings (bake.ts), as the page reads them.

/** A letter's strokes in the order they are written. Each side runs x, y, x, y in the direction of travel, point across from point. */
export type Strokes = { wide: number; span: number; strokes: { left: number[]; right: number[] }[] };
export type Written = Record<string, Strokes>;
