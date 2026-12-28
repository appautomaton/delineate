// What a world says about itself: where the next one is hidden, and how the eye goes there. How it looks is its
// painting (a Painting, from the world's own paint function), which a worker makes.

import type { RGB, Tone } from "../paint/colour.ts";

/** The picture a world is composed in, in its own units, at the moment it becomes the one you are in. */
export const PICTURE = { wide: 1600, high: 1000 } as const;
export const MIDDLE = [PICTURE.wide / 2, PICTURE.high / 2] as const;

export type Opening = {
  /** Its middle, and half its width and height, in this world's units. */
  at: readonly [number, number];
  half: readonly [number, number];
  /** 2 is an ellipse; the higher, the squarer. */
  square: number;
  /** How much its surface moves, as liquid does. */
  liquid: number;
  /** How soft its edge is, against its own size: from afar, and once the eye is there. */
  soft: readonly [far: number, near: number];
  /** How much larger it has grown by the time the eye is there, as a pupil does in the dark. */
  widens?: number;
  /** How much it bends what is seen in it, as a drop does. */
  bulge?: number;
  /** Where nothing of this world lies over the next: left, top, right and bottom of the middle, in units. When all that
      can be seen is inside it, this world is behind the eye, and is let go. */
  clear: readonly [left: number, top: number, right: number, bottom: number];
  /** What the next world's light is multiplied by, seen from afar, by day and by night: it comes to 1 as you arrive. */
  light: readonly [day: RGB, night: RGB];
  /** What lies over the next world from afar, and how thickly, by day and by night. */
  veil: readonly [day: readonly [...RGB, number], night: readonly [...RGB, number]];
};

export type World = {
  id: string;
  /** Its line of the rhyme. */
  line: string;
  /** How many times larger the next world is than its picture here. */
  scale: number;
  opening: Opening;
  /** The sun and the moon, for the water to find. */
  lights?: readonly [day: readonly [number, number], night: readonly [number, number]];
  /** What lies behind everything. */
  ground: Tone;
  /** Where a narrow window should look, before it falls: it cannot see the whole picture. */
  heart: readonly [number, number];
};
