// What is in the cabinet, in the order a reader comes to it.

import { beetle } from "./beetle.ts";
import { map } from "./map.ts";
import { match } from "./match.ts";
import { pins } from "./pins.ts";
import { strand } from "./strand.ts";
import type { Spec } from "./thing.ts";
import { top } from "./top.ts";

export const THINGS: Spec[] = [beetle, strand, map, match, pins, top];
