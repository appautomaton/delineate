// The faces Ductus draws, by key: a serif and a sans made as one pair, which delineate is set in. The checks take
// both unless told which.

import type { Face } from "../src/face.ts";
import { sans } from "./sans/index.ts";
import { serif } from "./serif/index.ts";

export const FACES: Record<string, Face<any, any>> = { serif, sans };
/** Faces drawn to be used together are looked at together. */
export const SETS: string[][] = [["serif", "sans"]];
export const DEFAULT_FACE = "serif";
