// Renocrypt's masters, beyond the default and each axis's extremes.
//
// Every axis but serif and grade on a full grid of its min, default and max: the outlines multiply
// weight, size, roundness, aperture and contrast together, and only a full grid of them
// interpolates such products exactly. A serif is as thick as the contrast makes it and lies as deep
// as a round end is cut, so its axis has a grid with those, but no aperture: the ends that open bear
// none. Grade is a small offset in proportion to the stem, kept off the grid as Roboto Flex keeps
// it; it is crossed with weight, and with roundness, whose arcs it widens: a thin round end has no
// room for their error.

import type { Location } from '../../src/face.ts';
import { AXES } from './space.ts';

const levels = (tag: string) => {
  const a = AXES.find((x) => x.tag === tag)!;
  return [...new Set([a.min, a.default, a.max])];
};
const grid = (tags: string[]): Location[] =>
  tags.reduce<Location[]>((locs, tag) => locs.flatMap((l) => levels(tag).map((v) => ({ ...l, [tag]: v }))), [{}]);

export const MASTERS: Location[] = [
  ...grid(['wght', 'opsz', 'ROND', 'APRT', 'CNTR']),
  ...grid(['wght', 'SERF', 'opsz', 'ROND', 'CNTR']),
  ...grid(['wght', 'GRAD', 'ROND']),
];
