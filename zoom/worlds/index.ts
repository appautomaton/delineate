// The round, in order. Each world's painting is made by its own function, in the worker (worker.ts).

import type { Painting } from "../paint/brush.ts";
import { LAKE, paintLake } from "./lake.ts";
import { MEADOW, paintMeadow } from "./meadow.ts";
import { paintRoom, ROOM } from "./room.ts";
import { paintSea, SEA } from "./sea.ts";
import { paintSnow, SNOW } from "./snow.ts";
import { paintTree, TREE } from "./tree.ts";
import type { World } from "./types.ts";

export const WORLDS: readonly World[] = [LAKE, ROOM, SEA, SNOW, MEADOW, TREE];
export const PAINT: Readonly<Record<string, () => Painting>> = { lake: paintLake, room: paintRoom, sea: paintSea, snow: paintSnow, meadow: paintMeadow, tree: paintTree };
