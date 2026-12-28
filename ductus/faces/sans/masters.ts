/**
 * AppAutomaton Sans Flex masters beyond the default and single-axis extremes.
 *
 * Covers every pairwise interaction across the 5 axes (wght, opsz, GRAD, APRT, CNTR) so
 * every bilinear term in space.ts interpolates cleanly (~32 Flex masters total, projecting
 * down to 12 compact masters for the Web target).
 */

import type { Location } from '../../src/face.ts';

const pair = (a: string, av: number[], b: string, bv: number[]): Location[] =>
  av.flatMap((x) => bv.map((y) => ({ [a]: x, [b]: y })));

export const MASTERS: Location[] = [
  ...pair('wght', [300, 700], 'opsz', [72]),
  ...pair('wght', [300, 700], 'CNTR', [0, 100]),
  ...pair('wght', [300, 700], 'APRT', [0, 100]),
  ...pair('wght', [300, 700], 'GRAD', [-100, 100]),
  ...pair('opsz', [72], 'APRT', [0, 100]),
  ...pair('opsz', [72], 'CNTR', [0, 100]),
  ...pair('APRT', [0, 100], 'CNTR', [0, 100]),
];
