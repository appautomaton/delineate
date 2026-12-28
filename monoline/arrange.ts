// An arrangement: a garden, a bottle, and flowers set in it as ikebana sets them, dealt from one seed.
//
// A setting is a form: where the bottle stands on the table, and a few places, each with a part to play
// and a way to go. One line makes the gesture and may leave the card; the hero is one great flower; a
// second flower answers it from another height; the rest of the card is left empty, and the emptiness
// has a shape. There are a dozen forms, a dozen papers and half a dozen bottles, each dealt from a deck
// of its own, so a dozen seeds in a row show no two cards alike; the gardens take turns.
//
// Every stem is a line of one trunk. They stand in the mouth one step apart, in the order their places
// go off, left to right; those that turn to one side turn on one centre and run side by side until they
// part. Ordered so, two plants' stems never cross. A narrow neck takes fewer lines: the bundles are
// thinned first, and then the small places are given up.

import { FORMS, type Leg, type Place } from "./forms.ts";
import { mix, PITCH, route, type Heading, type Mark, type Pt, type Route, type Step } from "./pen.ts";
import { apart, deal, ink, PAPERS, random, setting, type Lch, type Setting } from "./palette.ts";
import { BOTTLES, glass, vessel, type Glass, type Standing } from "./vessel.ts";
import { GARDENS, type Garden, type Inks, type Kind, type Part, type Plant, type Stem } from "./plants.ts";
import { shadow } from "./ground.ts";

export const W = 1200, H = 1600;
/** Where a bottle stands, and where the table begins behind it. */
export const FOOT = 1462, HORIZON = 1340;
const REST = 56;          // how far above the foot a stem ends
const LIP = 9;            // how far above the lip, which passes before it, a stem is drawn from

/** One plant as it stands: its marks, the lines it has in the glass, and when its stem reaches its head. */
export type Planted = { plant: Plant; part: Part; marks: Mark[]; standing: Standing[]; arrives: number; fallen: Mark[] };

export type Arrangement = {
  seed: number;
  garden: Garden;
  form: string;
  bottle: string;
  paper: string;
  /** Everything the vessel is drawn from, so it can be drawn empty, or on its way to the next. */
  stand: Stand;
  planted: Planted[];
};
export type Stand = { axis: number; half: Pt[]; water: number; setting: Setting };

const flip: Record<Heading, Heading> = { n: "n", s: "s", e: "w", w: "e", ne: "nw", nw: "ne", se: "sw", sw: "se" };

export function arrange(seed: number): Arrangement {
  const r = random(seed);
  const garden = GARDENS[seed % GARDENS.length];
  const paper = PAPERS[deal(seed, PAPERS.length, 11)], set = setting(paper);
  const form = FORMS[deal(seed, FORMS.length, 5)], mirror = deal(seed, 4, 31) % 2 ? -1 : 1;
  const bottles = Object.keys(BOTTLES), bottle = bottles[deal(seed, bottles.length, 23)], half = BOTTLES[bottle];
  const stand: Stand = { axis: mirror > 0 ? form.axis : W - form.axis, half, water: 0.42 + r() * 0.2, setting: set };
  const v = vessel(form.axis, FOOT, half, stand.water);
  const cast = casting(form.places(v.top), garden, set, Math.floor((2 * v.mouth) / PITCH) + 1, r);

  // Lines stand in the mouth in the order of their places, one step apart. Those that turn to a side
  // together turn on one centre, so they run side by side until they part.
  const common: Inks = Object.fromEntries(Object.entries(set).map(([k, c]) => [k, ink(c)]));
  const edge = ((cast.reduce((t, p) => t + p.lines, 0) - 1) / 2) * PITCH, mouth = FOOT - REST - v.top + LIP;
  let slot = form.axis - edge;
  const planted = cast.map(({ part, side, legs, free = 1, above, plant, kind, lines }): Planted => {
    const spread = ((lines - 1) / 2) * PITCH, x = slot + spread, out = side ? edge - side * (x - form.axis) : 0;
    slot += lines * PITCH;
    const go: Leg[] = side ? [["n", v.top - 64 - out * Math.tan(Math.PI / 8)], ...legs] : [...legs];
    if (part === "hang" && !plant.hangs) {
      // a branch or a sheaf goes over sooner, and comes down on the diagonal
      const [h, to] = go.pop()!, dir = h === "e" ? 1 : -1;
      go.push([h, to - dir * 170], [dir > 0 ? "se" : "sw", to + dir * 90]);
    }
    const { way, last } = walk(x, FOOT - REST, go, [side ? 44 + out : spread + 44, spread + 44], mirror);
    const inks: Inks = { ...common, ...Object.fromEntries(Object.entries(kind).map(([k, c]) => [k, ink(c)])) };
    const offs = Array.from({ length: lines }, (_, i) => i * PITCH - spread);
    const tones = offs.map((_, i): Lch => {
      const name = plant.wood[i % plant.wood.length];
      return kind[name] ?? set[name as keyof Setting];
    });
    const stem: Stem = {
      way, offs, tones: tones.map(ink), mouth, last, free: (free * mirror) as 1 | -1,
      clear: Math.max(last, mouth + (above === undefined ? 200 : v.top - above)), only: part === "fill", near: part === "leaf",
    };
    return {
      plant, part, arrives: way.length,
      marks: plant.draw(stem, inks, way.length, r),
      fallen: plant.fallen ? fall(plant, way.at(way.length).p, stand.axis < W / 2, inks, r) : [],
      standing: offs.map((off, i) => ({ way, off, color: ink(tones[i]), sunk: ink(sink(tones[i], set.water)) })),
    };
  });
  const depth: Part[] = ["line", "hang", "leaf", "fill", "accent", "hero"];
  planted.sort((a, b) => depth.indexOf(a.part) - depth.indexOf(b.part));
  return { seed, garden, form: form.name, bottle, paper: paper.name, stand, planted };
}

type Cast = Place & { plant: Plant; kind: Kind; lines: number };

/** Which plant plays which part, in which of its colours, and with how many lines, in a mouth with `room` for so many. */
function casting(places: Place[], garden: Garden, set: Setting, room: number, r: () => number): Cast[] {
  // The hero is coloured first, then the rest, each in any of its kinds that stands clear of the paper and of
  // the flowers already there; or, for want of one, of the paper alone; or in the one that stands clearest.
  const taken: Lch[] = [];
  const clear = (kind: Kind, beside = taken) => {
    const steps = [kind.light, kind.mid, kind.deep ?? kind.mid].map((c) => apart(c, set.paper));
    // on a dark paper it must also be the lighter of the two by a good step, or the edges between them shimmer
    const lift = set.paper[0] < 0.5 ? (kind.mid[0] - set.paper[0]) / 0.24 : 1;
    return Math.min(lift, Math.min(...steps) / 0.08, (Math.min(...steps) + steps[1] + Math.max(...steps)) / 3 / 0.19, ...beside.map((t) => apart(kind.mid, t) / 0.14));
  };
  const pick = <T,>(list: T[]) => list[Math.floor(r() * list.length)];
  const colour = (plant: Plant): Kind => {
    let good = plant.kinds.filter((k) => clear(k) >= 1);
    if (!good.length) good = plant.kinds.filter((k) => clear(k, []) >= 1);
    const kind = good.length ? pick(good) : plant.kinds.reduce((a, k) => (clear(k, []) > clear(a, []) ? k : a));
    taken.push(kind.mid);
    return kind;
  };

  const weight: Part[] = ["hero", "line", "hang", "accent", "leaf", "fill"], used = new Set<Plant>(), chosen = new Map<Place, Cast>();
  for (const place of [...places].sort((a, b) => weight.indexOf(a.part) - weight.indexOf(b.part))) {
    const able = (part: Part) => garden.plants.filter((x) => x.parts.includes(part) && !used.has(x));
    let from = able(place.part);
    if (!from.length) from = able(place.part === "fill" ? "leaf" : "line");
    if (!from.length) continue;
    if (place.part === "accent") {
      // an accent answers the hero in another colour
      const good = from.filter((x) => x.kinds.some((k) => clear(k) >= 1));
      if (good.length) from = good;
    }
    const plant = pick(from), small = place.part === "leaf" || place.part === "fill";
    used.add(plant);
    chosen.set(place, { ...place, plant, kind: colour(plant), lines: Math.min(small ? 3 : 9, plant.lines[0]) });
  }

  // A mouth too narrow thins the bundles first, the small ones before the great; then small places go; then all is thinned.
  let cast = places.flatMap((p) => chosen.get(p) ?? []);
  const over = () => cast.reduce((t, p) => t + p.lines, 0) - room;
  const thin = (part: Part, least: number) => {
    for (const p of cast) if (p.part === part) p.lines = Math.max(Math.min(p.lines, Math.max(least, p.plant.lines[1])), p.lines - Math.max(0, over()));
  };
  for (const part of ["leaf", "fill"] as Part[]) thin(part, 1);
  for (const part of ["hang", "line"] as Part[]) thin(part, 3);
  for (const part of ["fill", "leaf", "accent"] as Part[]) if (over() > 0) cast = cast.filter((p) => p.part !== part);
  for (const part of ["hang", "line"] as Part[]) thin(part, 1);
  return cast;
}

/** The petal a hero lets fall from `head`, on the side of the table left empty. */
function fall(plant: Plant, head: Pt, right: boolean, inks: Inks, r: () => number): Mark[] {
  const to: Pt = right ? [W - 330 + r() * 160, FOOT + 66] : [170 + r() * 160, FOOT - 8];
  return plant.fallen!(to, right ? 90 : -90, inks, 0).map((m) =>
    m.kind === "shape" ? { ...m, origin: to, from: [head[0] - to[0], head[1] - to[1]] as Pt, turn: right ? -225 : 225 } : m);
}

/** A stem's colour under water: nearer the water in lightness, its hue and strength its own. */
const sink = ([l, c, h]: Lch, water: Lch): Lch => [mix(l, water[0], 0.34), Math.min(0.14, c * 1.35), h];

/** A route through legs that say where they go to. `last` is where its last leg begins. */
function walk(x: number, y: number, legs: Leg[], round: number[], mirror: number): { way: Route; last: number } {
  const steps: Step[] = [];
  const x0 = x;
  for (const [h, to] of legs) {
    const [dx, dy] = [h.includes("e") ? 1 : h.includes("w") ? -1 : 0, h.includes("s") ? 1 : h.includes("n") ? -1 : 0];
    const go = Math.max(0, dx ? (to - x) * dx : (to - y) * dy);
    x += dx * go;
    y += dy * go;
    steps.push([mirror > 0 ? h : flip[h], go * (dx && dy ? Math.SQRT2 : 1)]);
  }
  const way = route([mirror > 0 ? x0 : W - x0, FOOT - REST], steps, round);
  return { way, last: Math.max(0, way.length - steps[steps.length - 1][1]) };
}

/** The vessel on its table, layer by layer, with whatever stands in it. */
export function vase(s: Stand, standing: Standing[] = []): Glass & { light: Mark[]; top: number } {
  const v = vessel(s.axis, FOOT, s.half, s.water);
  return { ...glass(v, s.setting, standing, HORIZON), light: shadow(s.axis + s.half[s.half.length - 1][0], FOOT, W, s.setting), top: v.top };
}

const VASES: Record<string, string> = { jar: "glass jar", tumbler: "glass tumbler", milk: "milk bottle", carafe: "glass carafe", egg: "round glass vase", prism: "faceted glass vase" };

/** Words for what a card shows, for those who cannot see it. */
export function describe(a: Arrangement): string {
  const names = a.planted.map((p) => p.plant.name).map((n) => (/^(Japanese|Cape)/.test(n) ? n : n.toLowerCase()));
  const list = `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
  return `${list[0].toUpperCase()}${list.slice(1)} in a ${VASES[a.bottle]}, from ${a.garden.name}`;
}
