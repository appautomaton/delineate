// Everything in the cabinet that was drawn flat first, by name: the linings, and what is printed on the things.

import { chart } from "./chart.ts";
import { label } from "./label.ts";
import { wing } from "./wing.ts";
import { LININGS, lining } from "./linings.ts";

export const PRINTS: Record<string, () => OffscreenCanvas> = {
  ...Object.fromEntries(Object.keys(LININGS).map((name) => [name, () => lining(name)])),
  chart,
  label,
  wing,
};
