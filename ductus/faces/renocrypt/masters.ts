// Renocrypt's masters, beyond the default and each axis's extremes.
//
// Every axis but grade on a full grid of its levels (`LEVELS` in space.ts): the outlines multiply weight, size,
// roundness, aperture and contrast together, a serif is as thick as the contrast makes it and lies as
// deep as a round end is cut, and a beak holds still the very end that the aperture moves. Only a full
// grid interpolates such products exactly. Grade is a small offset in proportion to the stem, kept off
// the grid as Roboto Flex keeps it; it is crossed with weight, with the serif, whose own strokes stay as
// they are (the slab, halfway, needs no master for it), and with roundness, whose arcs it widens: a thin round end has no room for their error.

import type { Location } from '../../src/face.ts';
import { LEVELS } from './space.ts';

const grid = (tags: string[]): Location[] =>
  tags.reduce<Location[]>((locs, tag) => locs.flatMap((l) => LEVELS[tag].map((v) => ({ ...l, [tag]: v }))), [{}]);

export const MASTERS: Location[] = [
  ...grid(['wght', 'SERF', 'opsz', 'ROND', 'APRT', 'CNTR']),
  ...grid(['wght', 'SERF', 'GRAD']).filter((l) => l.SERF !== 100),
  ...grid(['wght', 'GRAD', 'ROND']),
];
