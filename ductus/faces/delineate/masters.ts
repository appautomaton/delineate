// Delineate's masters, beyond the default and each axis's extremes: the corners of weight and serif, whose letters are drawn
// between four numbers, and the middle of each side; grade crossed with weight.

import type { Location } from '../../src/face.ts';

export const MASTERS: Location[] = [
  ...[100, 400, 700].flatMap((wght) => [0, 100].map((SERF) => ({ wght, SERF }))),
  ...[100, 400, 700].flatMap((wght) => [-100, 100].map((GRAD) => ({ wght, GRAD }))),
];
