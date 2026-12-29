// The dozen ways to set the vase. Ikebana builds on lines of unequal length and direction, a lopsided
// triangle, and empty space with a shape of its own; each form here is one such triangle, written as a
// map: where every stem goes, by heading and place, on a card 1200 by 1600.

import type { Heading } from "./pen.ts";
import type { Part } from "./plants.ts";

/** A leg of a stem: a heading, and where it goes to, a height for n and s and else a place across the card. */
export type Leg = readonly [Heading, number];
export type Place = {
  part: Part;
  /** Which way it leaves the mouth: straight up, or on the diagonal to one side. */
  side: -1 | 0 | 1;
  legs: Leg[];
  free?: 1 | -1;
  /** Its branches may go out only above this height, clear of what stands beside it. */
  above?: number;
};
/** A way to set the vase: where it stands, and its places in the order their lines stand in the mouth, left to right. */
export type Form = { name: string; axis: number; places(m: number): Place[] };

// Every form is drawn facing right and may be dealt mirrored. `m` is the height of the mouth. There are a
// dozen, so a round of the deck is a dozen cards with no two set alike.
export const FORMS: Form[] = [
  // the line leans out and stands up; the hero low over the mouth, a second flower reaching past the line
  { name: "slant", axis: 430, places: (m) => [
    { part: "leaf", side: -1, legs: [["nw", 140], ["n", 250]] },
    { part: "hero", side: 0, legs: [["n", m - 190]] },
    { part: "line", side: 1, legs: [["ne", 740], ["n", -70]], free: 1, above: m - 600 },
    { part: "accent", side: 1, legs: [["ne", 780], ["e", 868]] },
  ] },
  // one line straight up through the card, flowers to either side of it at two heights
  { name: "upright", axis: 590, places: (m) => [
    { part: "hero", side: -1, legs: [["nw", 380], ["n", m - 330]] },
    { part: "line", side: 0, legs: [["n", -70]], free: 1, above: m - 640 },
    { part: "accent", side: 1, legs: [["ne", 900], ["n", m - 440]] },
    { part: "fill", side: 1, legs: [["ne", 730], ["e", 970]] },
  ] },
  // a line that goes up, over, and comes down across the empty side
  { name: "cascade", axis: 800, places: (m) => [
    { part: "hang", side: 0, legs: [["n", 330], ["nw", 640], ["w", 240]], free: -1 },
    { part: "hero", side: 0, legs: [["n", m - 180]] },
    { part: "leaf", side: 1, legs: [["ne", 1080], ["n", 330]] },
  ] },
  // a line that leaves by the side of the card
  { name: "horizon", axis: 330, places: (m) => [
    { part: "leaf", side: -1, legs: [["nw", 130], ["n", 290]] },
    { part: "hero", side: 0, legs: [["n", m - 200]] },
    { part: "line", side: 1, legs: [["ne", 830], ["e", 1270]], free: -1 },
    { part: "accent", side: 1, legs: [["ne", 590], ["e", 860]] },
  ] },
  // the same over-reaching line from the other foot, with small flowers under it
  { name: "arch", axis: 356, places: (m) => [
    { part: "leaf", side: -1, legs: [["nw", 120], ["n", 330]] },
    { part: "hero", side: 0, legs: [["n", m - 190]] },
    { part: "hang", side: 0, legs: [["n", 250], ["ne", 500], ["e", 970]], free: 1 },
    { part: "fill", side: 1, legs: [["ne", 540], ["e", 700]] },
  ] },
  // two diagonals from one point, and an upright between them
  { name: "valley", axis: 610, places: (m) => [
    { part: "accent", side: -1, legs: [["nw", 460], ["w", 340]] },
    { part: "line", side: -1, legs: [["nw", 300], ["n", -70]], free: -1, above: m - 640 },
    { part: "leaf", side: 0, legs: [["n", 330]] },
    { part: "hero", side: 1, legs: [["ne", 830]] },
  ] },
  // a line that turns back on itself like lightning
  { name: "bolt", axis: 790, places: (m) => [
    { part: "accent", side: -1, legs: [["nw", 650], ["w", 420]] },
    { part: "line", side: -1, legs: [["nw", 480], ["n", 480], ["ne", 640], ["n", -70]], free: -1 },
    { part: "hero", side: 0, legs: [["n", m - 190]] },
  ] },
  // the hero high on a long stem, everything else low
  { name: "tower", axis: 740, places: () => [
    { part: "accent", side: -1, legs: [["nw", 620], ["w", 430]] },
    { part: "line", side: -1, legs: [["nw", 390], ["w", -70]], free: 1 },
    { part: "hero", side: 0, legs: [["n", 500]] },
    { part: "leaf", side: 1, legs: [["ne", 1040], ["n", 720]] },
  ] },
  // the hero pushed out until the card cuts it
  { name: "verge", axis: 400, places: (m) => [
    { part: "accent", side: -1, legs: [["nw", 230], ["n", m - 330]] },
    { part: "line", side: 0, legs: [["n", -70]], free: 1, above: m - 640 },
    { part: "hero", side: 1, legs: [["ne", 1065], ["n", m - 760]] },
    { part: "fill", side: 1, legs: [["ne", 570], ["e", 800]] },
  ] },
  // the second flower stands highest, and the hero leans out below it
  { name: "guest", axis: 430, places: (m) => [
    { part: "leaf", side: -1, legs: [["nw", 170], ["n", m - 400]] },
    { part: "accent", side: 0, legs: [["n", 430]] },
    { part: "line", side: 1, legs: [["ne", 790], ["n", 150]], free: 1, above: m - 620 },
    { part: "hero", side: 1, legs: [["ne", 770]] },
  ] },
  // a roof over the whole card, and the hero under it
  { name: "canopy", axis: 850, places: (m) => [
    { part: "hero", side: -1, legs: [["nw", 620]] },
    { part: "hang", side: 0, legs: [["n", 290], ["nw", 700], ["w", 150]], free: -1 },
    { part: "accent", side: 1, legs: [["ne", 1095], ["n", m - 320]] },
  ] },
  // a line that climbs by steps
  { name: "stair", axis: 352, places: (m) => [
    { part: "hero", side: 0, legs: [["n", m - 200]] },
    { part: "line", side: 1, legs: [["ne", 520], ["n", m - 470], ["ne", 800], ["n", -70]], free: 1 },
    { part: "accent", side: 1, legs: [["ne", 640], ["e", 860]] },
  ] },
];
