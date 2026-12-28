// What every thing in the cabinet can do. A thing is still until it is touched, and says so.

import type { Lamp, Room } from "../light.ts";
import type { Matter, Pass, Studio, Kit } from "../studio.ts";
import type { V3 } from "../shape.ts";

/** Where the reader points: the line from the eye through the opening, and where it is `z` in front of the back wall. */
export type Aim = { at(z: number): V3 };

export interface Thing {
  /** Moves by `dt` seconds; says whether anything moved. */
  step(dt: number): boolean;
  draw(pass: Pass): void;
  /** The room has a new size, in units. */
  fit(room: Room): void;
  /** A flame it holds, for the light: where, and how bright. */
  flame?(): [number, number, number, number] | null;
  /** The pointer passes over; null when it has gone. */
  pass?(aim: Aim | null): void;
  press(aim: Aim): void;
  drag(aim: Aim, dt: number): void;
  release(tapped: boolean, aim: Aim): void;
  /** What it does for a pointer that comes only to look, and undoes when it goes. */
  greet?(here: boolean): void;
  /** Enter or Space: what the thing does by itself. */
  act(): void;
  /** Arrow keys. */
  nudge?(x: number, y: number): void;
}

export type Prints = Record<string, TexImageSource>;

export type Spec = {
  slug: string;
  name: string;
  /** What the hand does, said in a few words. */
  verb: string;
  /** For a reader who cannot see it. */
  says: string;
  /** The least room it needs, in units: width, height; and how deep its opening is. */
  room: [number, number, number];
  lining: { paper: string; ink: string; print: string | null; across: number };
  /** Its lamp by night, if it needs another than the rest have. */
  lamp?: (room: Room) => Lamp;
  /** Drawings it wears, by their names in prints.ts. */
  needs?: string[];
  matters: Matter[];
  make(studio: Studio, kits: Kit[], prints: Prints, calm: boolean): Thing;
};
