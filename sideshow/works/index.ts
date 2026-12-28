import type { Act, Making } from "../work.ts";
import { freight, freightAct } from "./freight.ts";
import { moth, mothAct } from "./moth.ts";
import { north, northAct } from "./north.ts";
import { notyet, notyetAct } from "./notyet.ts";
import { old, oldAct } from "./old.ts";
import { totality, totalityAct } from "./totality.ts";
import { wind, windAct } from "./wind.ts";

export const MAKING: Record<string, Making> = { moth, wind, totality, notyet, old, north, freight };
export const ACTS: Record<string, Act> = { moth: mothAct, wind: windAct, totality: totalityAct, notyet: notyetAct, old: oldAct, north: northAct, freight: freightAct };
