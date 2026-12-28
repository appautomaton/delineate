// AppAutomaton Serif's Flex masters beyond the default and single-axis extremes.
//
// Because every resolved metric is a sum of terms piecewise-linear in one axis or a product of
// at most two axes (with knees strictly at axis defaults: wght=400, APRT=40, CNTR=50),
// pairwise interactions over axis extremes reproduce the design space cleanly (32 Flex / 12 Web
// masters) with exact dyadic F2Dot14 coordinates everywhere.

import type { Location } from '../../src/face.ts';
import { AXES } from './space.ts';

const levels = (tag: string): number[] => {
  const a = AXES.find((x) => x.tag === tag)!;
  return [...new Set([a.min, a.default, a.max])];
};

const grid = (tags: string[]): Location[] =>
  tags.reduce<Location[]>((locs, tag) => locs.flatMap((l) => levels(tag).map((v) => ({ ...l, [tag]: v }))), [{}]);

export const MASTERS: Location[] = [
  ...grid(['wght', 'opsz']),
  ...grid(['wght', 'CNTR']),
  ...grid(['opsz', 'CNTR']),
  ...grid(['wght', 'APRT']),
  ...grid(['opsz', 'APRT']),
  ...grid(['APRT', 'CNTR']),
  ...grid(['wght', 'GRAD']),
];
