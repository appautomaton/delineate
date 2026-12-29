// The colours of a card, set by structure in OKLCH, where lightness is a number the structure controls.
//
// A card is a poster of two flat fields, the paper and the table, dealt from one deck; a dozen cards in a
// row show a dozen posters. The flowers come after: each plant grows in a few true colours (its kinds,
// in plants.ts), and a card takes one that stands clear of its paper and of the flowers already chosen.
// Then what lies between is worked out from the two fields: glass is the paper a step lighter, water the
// paper a step deeper, and whatever is seen through water keeps its own hue and strength, so nothing
// turns to mud. One line on a card may take the spot colour, which nothing else on it has.

export type Lch = readonly [number, number, number];

/** OKLCH to a colour a screen can show: chroma gives way first, so lightness and hue hold. */
export function ink([l, c, h]: Lch): string {
  for (let k = c; ; k -= 0.004) {
    const rgb = srgb(l, Math.max(0, k), h);
    if (k <= 0 || rgb.every((v) => v >= -0.002 && v <= 1.002)) {
      return "#" + rgb.map((v) => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, "0")).join("");
    }
  }
}

function srgb(l: number, c: number, h: number): number[] {
  const a = c * Math.cos((h * Math.PI) / 180), b = c * Math.sin((h * Math.PI) / 180);
  const L = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const M = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const S = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S,
    -1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S,
    -0.0041960863 * L - 0.7034186147 * M + 1.707614701 * S,
  ].map((v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055));
}

const R = Math.PI / 180;
/** How far apart two colours are to the eye, 0 to about 1. */
export const apart = ([l, c, h]: Lch, [m, d, i]: Lch): number =>
  Math.hypot(l - m, c * Math.cos(h * R) - d * Math.cos(i * R), c * Math.sin(h * R) - d * Math.sin(i * R));

/** One colour part of the way to another, round the wheel by the short side. */
export function blend([l, c, h]: Lch, [m, d, i]: Lch, k: number): Lch {
  return [l + (m - l) * k, c + (d - c) * k, h + ((((i - h) % 360) + 540) % 360 - 180) * k];
}

export type Paper = { name: string; paper: Lch; table: Lch; spot: Lch };

// The deck. Light, strong and dark papers in turn, each against a table from across the wheel or from far
// down the ladder of lightness.
export const PAPERS: Paper[] = [
  { name: "cobalt", paper: [0.42, 0.19, 264], table: [0.72, 0.17, 34], spot: [0.88, 0.17, 95] },
  { name: "yellow", paper: [0.87, 0.155, 93], table: [0.62, 0.2, 33], spot: [0.45, 0.19, 264] },
  { name: "celadon", paper: [0.85, 0.055, 172], table: [0.4, 0.085, 172], spot: [0.62, 0.21, 33] },
  { name: "ink", paper: [0.27, 0.05, 268], table: [0.48, 0.19, 264], spot: [0.7, 0.19, 38] },
  { name: "coral", paper: [0.73, 0.15, 34], table: [0.36, 0.11, 18], spot: [0.95, 0.05, 90] },
  { name: "cream", paper: [0.94, 0.035, 88], table: [0.45, 0.19, 264], spot: [0.62, 0.22, 32] },
  { name: "pine", paper: [0.37, 0.075, 168], table: [0.83, 0.09, 8], spot: [0.88, 0.17, 95] },
  { name: "sky", paper: [0.83, 0.085, 232], table: [0.87, 0.165, 94], spot: [0.6, 0.22, 30] },
  { name: "vermilion", paper: [0.61, 0.2, 33], table: [0.28, 0.075, 268], spot: [0.93, 0.05, 90] },
  { name: "shell", paper: [0.88, 0.06, 12], table: [0.5, 0.19, 18], spot: [0.47, 0.19, 264] },
  { name: "aubergine", paper: [0.31, 0.09, 338], table: [0.72, 0.17, 34], spot: [0.86, 0.09, 172] },
  { name: "lilac", paper: [0.81, 0.075, 302], table: [0.4, 0.13, 300], spot: [0.88, 0.17, 95] },
];

/** What every card needs besides its flowers. */
export type Setting = Record<
  "paper" | "table" | "shade" | "glass" | "wall" | "base" | "water" | "sunk" | "rim" | "shine" | "stem" | "leaf" | "leafDeep" | "wood" | "bark" | "spot", Lch
>;

export function setting({ paper, table, spot }: Paper): Setting {
  const [l, c, h] = paper, [tl, tc, th] = table;
  const pale = l > 0.78, dark = l < 0.5;
  // water leans to blue-green on a pale paper, and stays in the paper's own hue on a strong one
  const water: Lch = pale ? blend([l - 0.1, Math.max(0.07, c * 0.8), h], [l - 0.1, 0.09, 205], c > 0.12 ? 0.3 : 0.6) : [l - 0.085, c * 0.95, h];
  const wall: Lch = pale ? blend([l - 0.07, Math.max(0.05, c * 0.7), h], [l - 0.07, 0.06, 205], 0.45) : [l + 0.16, c * 0.75, h];
  return {
    paper, table, spot,
    shade: [tl - 0.1, tc * 0.95, th],
    glass: pale ? blend([l + 0.035, c * 0.55, h], [0.96, 0.03, 200], 0.35) : [l + 0.075, c * 0.86, h],
    wall,
    base: blend([tl + (tl > 0.65 ? 0.05 : 0.1), tc * 0.8, th], [wall[0], 0, th], 0.25),   // the foot, thick enough to take up the table
    water,
    sunk: blend([tl - 0.07, tc * 0.95, th], water, 0.12),
    rim: pale ? [0.36, 0.07, c > 0.12 ? 190 : 220] : [0.95, 0.025, h],
    shine: [0.995, 0.005, h],
    stem: dark ? [0.75, 0.13, 140] : pale ? [0.45, 0.1, 150] : [0.34, 0.075, 158],
    leaf: dark ? [0.7, 0.13, 142] : pale ? [0.53, 0.115, 147] : [0.42, 0.09, 155],
    leafDeep: dark ? [0.53, 0.11, 150] : pale ? [0.39, 0.085, 155] : [0.31, 0.065, 160],
    // old wood and its lighter bark: dark on a pale paper, catching the light on a dark one
    wood: dark ? [0.7, 0.06, 62] : pale ? [0.36, 0.045, 40] : [0.27, 0.05, 30],
    bark: dark ? [0.56, 0.07, 52] : pale ? [0.5, 0.055, 50] : [0.4, 0.06, 35],
  };
}

/** A small seeded generator (mulberry32). */
export function random(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * The card a seed is dealt from a deck of `count`: the deck is shuffled afresh for every round, so
 * neighbouring seeds never share a card, and a round of them shows the whole deck.
 */
export function deal(seed: number, count: number, salt: number): number {
  const order = (round: number) => {
    const r = random(round * 7919 + salt), deck = Array.from({ length: count }, (_, i) => i);
    for (let i = count - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    return deck;
  };
  const turn = seed - 1, round = Math.floor(turn / count), deck = order(round);   // seeds count from 1
  // the first of a round is never the last of the one before
  if (round > 0 && deck[0] === order(round - 1)[count - 1]) deck.push(deck.shift()!);
  return deck[turn % count];
}
