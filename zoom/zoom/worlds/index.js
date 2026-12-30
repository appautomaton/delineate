// The round, in order. Each world's painting is made by its own function, in the worker (worker.ts).
import { LAKE, paintLake } from "./lake.js?316b76f7";
import { MEADOW, paintMeadow } from "./meadow.js?316b76f7";
import { paintRoom, ROOM } from "./room.js?316b76f7";
import { paintSea, SEA } from "./sea.js?316b76f7";
import { paintSnow, SNOW } from "./snow.js?316b76f7";
import { paintTree, TREE } from "./tree.js?316b76f7";
export const WORLDS = [LAKE, ROOM, SEA, SNOW, MEADOW, TREE];
export const PAINT = { lake: paintLake, room: paintRoom, sea: paintSea, snow: paintSnow, meadow: paintMeadow, tree: paintTree };
