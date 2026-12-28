// Works out the film's cloth and packs it into reels/. It takes about four minutes for all of it, and the film's code
// needs none of what is here: only the reels.
//
//   node cut/make/make.ts [sheet,hand,veil,fall,sky]        (npm run cut:make)

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { head, unpack } from "../film/reel.ts";
import { bar } from "../film/score.ts";
import { Struck } from "./beat.ts";
import type { Cloth } from "./cloth.ts";
import { LAYING, drape, fallen } from "./drape.ts";
import { type Cloths, pack, wider } from "./pack.ts";
import { Pressed } from "./press.ts";
import { Overhead } from "./weather.ts";

/** How each is kept: on how wide a net; how far off a node may be, in centimetres; and in what whole numbers it is
    handed on. Judged by eye: a node may be off by half a pixel where the camera is nearest. */
const KEPT = {
  sheet: { net: [161, 121], step: 0.055, grain: 0.005 },
  hand: { net: [231, 135], step: 0.012, grain: 0.002 },
  veil: { net: [545, 513], step: 0.006, grain: 0.0015 },
  fall: { net: [137, 129], step: 0.03, grain: 0.003 },
  sky: { net: [94, 361], step: 0.075, grain: 0.012 },
} as const;
type Name = keyof typeof KEPT;

const REELS = fileURLToPath(new URL("../reels/", import.meta.url));
const asked = (process.argv[2]?.split(",") ?? Object.keys(KEPT)) as Name[];
const began = Date.now();

/** Runs a cloth through the film, frame `first` to `last`, from where it stands. */
function run(it: { frame: number; next: () => void; readonly cloth: Cloth }, first: number, last: number): Cloths {
  const frames: Float32Array[] = [];
  while (it.frame <= last) {
    it.next();
    if (it.frame > first) frames.push(it.cloth.at.slice());
  }
  return { first, cols: it.cloth.cols, rows: it.cloth.rows, frames };
}
/** Read the other way: the veil's threads that carry the picture run from chin to crown. */
function turned({ first, cols, rows, frames }: Cloths): Cloths {
  return {
    first, cols: rows, rows: cols,
    frames: frames.map((at) => {
      const out = new Float32Array(at.length);
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) for (let e = 0; e < 3; e++) out[(i * rows + j) * 3 + e] = at[(j * cols + i) * 3 + e];
      return out;
    }),
  };
}

let laid: ReturnType<typeof drape> | undefined;
const MADE: Record<Name, () => Cloths> = {
  // Hung a bar earlier, so that the blows have found their rhythm.
  sheet: () => run(new Struck(undefined, bar(4)), bar(5), bar(7) - 1),
  hand: () => run(new Pressed(), bar(7), bar(8) + 29),
  veil: () => {
    laid ??= drape(LAYING);
    return turned({ first: 0, cols: laid.veil.cols, rows: laid.veil.rows, frames: [laid.veil.at] });
  },
  fall: () => {
    laid ??= drape(LAYING);
    return turned({ first: bar(8) + 30, ...fallen(laid.veil, laid.under) });
  },
  sky: () => run(new Overhead(), bar(10) + 6, 473),
};

mkdirSync(REELS, { recursive: true });
for (const name of asked) {
  const { net, step, grain } = KEPT[name];
  const bytes = pack(wider(MADE[name](), net[0], net[1]), step, grain);
  // Read back before it is kept.
  const { count } = head(bytes);
  if ([...unpack(bytes)].reduce((n, { frames }) => n + frames.length, 0) !== count) throw new Error(`${name} does not read back`);
  const path = `${REELS}${name}.reel`;
  const same = existsSync(path) && readFileSync(path).equals(bytes);
  if (!same) writeFileSync(path, bytes);
  console.log(`${name}: ${count} frames, ${Math.round(bytes.length / 1024)} KB${same ? ", as before" : ""}, at ${Math.round((Date.now() - began) / 1000)} s`);
}
