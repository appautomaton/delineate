// The round, in order. Each world's painting is made by its own function, in the worker (worker.ts).

import type { Painting } from "../paint/brush.ts";
import { LAKE, paintLake } from "./lake.ts";
import { paintRoom, ROOM } from "./room.ts";
import type { World } from "./types.ts";

export const WORLDS: readonly World[] = [LAKE, ROOM];
export const PAINT: Readonly<Record<string, () => Painting>> = { lake: paintLake, room: paintRoom };
