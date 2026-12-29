// The faces Ductus draws, by key: a serif and a sans made as one pair, which delineate is set in; Renocrypt, a grotesque that
// grows from sans to slab, with its italic; and Delineate, a sans and a serif cut by one chisel, with its italic.
// The checks take the serif unless told which.

import type { Face } from "../src/face.ts";
import { delineateItalic } from "./delineate-italic/index.ts";
import { delineate } from "./delineate/index.ts";
import { renocryptItalic } from "./renocrypt-italic/index.ts";
import { renocrypt } from "./renocrypt/index.ts";
import { sans } from "./sans/index.ts";
import { serif } from "./serif/index.ts";

export const FACES: Record<string, Face<any, any>> = { serif, sans, renocrypt, "renocrypt-italic": renocryptItalic, delineate, "delineate-italic": delineateItalic };
/** Faces drawn to be used together are looked at together; the first set is the one the site's pages take (type.ts). */
export const SETS: string[][] = [["serif", "sans"], ["renocrypt", "renocrypt-italic"], ["delineate", "delineate-italic"]];
export const DEFAULT_FACE = "serif";
