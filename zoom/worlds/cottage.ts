// The cottage across the lake. It is seen three times over, across the water, from the shore, and at the window, so it
// is painted at three sizes of brush, the smallest around the window.

import type { Painter, Pt } from "../paint/brush.ts";
import { ink, stir, times, under, type RGB, type Tone } from "../paint/colour.ts";
import { blade, branch, clamp, hand, leaves, lerp, lit, mist, mixed, on, plane, plus, smooth, type Air, type Quad } from "../paint/kit.ts";
import { fbm } from "../paint/noise.ts";

/** The open window: its middle, and half its size. */
export const WINDOW = { at: [1012, 516] as Pt, half: [21, 17] as Pt } as const;

const RED: Tone = [ink("#8C4335"), ink("#141619")];
const RED_LIT: Tone = [ink("#C06A48"), ink("#2A3B42")];
const WHITE: Tone = [ink("#DCD3C2"), ink("#34505A")];
const SLATE: Tone = [ink("#4F5B5E"), ink("#0B1920")];
const STONE: Tone = [ink("#7C7A72"), ink("#12222A")];

export function cottage(p: Painter, haze: Air, shore: number): void {
  const { rand } = p;
  const [cx, cy] = WINDOW.at;
  const [hw, hh] = WINDOW.half;
  const at = (x: number, y: number): Pt => [cx + x, cy + y];
  // The window's light, on what lies in front of it.
  const spill = (x: number, y: number, k = 1): [RGB, RGB] => {
    const [dx, dy] = [Math.max(0, Math.abs(x - cx) - hw * 0.7), Math.max(0, Math.abs(y - cy) - hh * 0.5)];
    const s = k / (1 + (dx * dx + dy * dy * 0.7) / 110);
    return [times(ink("#FFB45A"), s * 0.34), times(ink("#FF9A3C"), s * 0.95)];
  };
  // It lights a thing in the thing's own colour, which its colour by day tells.
  const glow = (c: Tone, x: number, y: number, k = 1): Tone => {
    const [day, night] = spill(x, y, k);
    return plus(c, under(c[0], times(day, 1.5)), under(c[0], times(night, 2.1)));
  };
  const base = 40; // from the window's middle down to the footing

  p.depth = 1.03;
  // The bank it stands on.
  const bank = (x: number) => shore - 3 - 7 * Math.exp(-(((x - cx - 40) / 120) ** 4)) - 1.4 * Math.sin(x / 9);
  for (let x = cx - 180; x < cx + 270; x += 6) {
    const d = smooth(cx - 180, cx - 130, x) * smooth(cx + 270, cx + 200, x);
    p.stroke([x, bank(x) + 1], [x, shore + 3], 7, [ink("#4A583F"), ink("#0B1A1F")], { brush: "flat", alpha: d });
  }
  for (let i = 0; i < 900; i++) {
    const x = rand.between(cx - 175, cx + 270);
    const top = bank(x);
    const y = lerp(top, shore + 1, rand());
    const d = smooth(cx - 175, cx - 120, x) * smooth(cx + 270, cx + 190, x);
    const c: Tone = [stir(ink("#3C4D3A"), ink("#A39A5C"), clamp(fbm(x / 14, y / 5) * 1.6 - 0.5)), stir(ink("#061015"), ink("#1D3A3F"), clamp(fbm(x / 14, y / 5) * 1.6 - 0.5))];
    p.dab(x, y, rand.between(5, 13), rand.between(1.6, 3.4), rand.normal() * 0.16, glow(hand(p, c, 0.1), x, y, 0.5), { alpha: d, brush: "body" });
  }

  // The side of the house, going back to the right, out of the light.
  const side: Quad = [at(46, -31), at(128, -27), at(128, base - 4), at(46, base)];
  plane(p, side, 19, 15, (u, v) => hand(p, mixed(lit(RED, 0.62, 0.7), haze(cx + 90, cy), 0.12 + u * 0.12 + v * 0.02), 0.08), { over: 1.25, dry: 0.15 });
  for (let r = 1; r < 19; r++) p.stroke(on(side, 0, r / 19), on(side, 1, r / 19), 0.42, lit(RED, 0.3), { brush: "line", alpha: 0.6 });
  // A door in it, and one small dark pane.
  plane(p, [at(66, -12), at(82, -11.4), at(82, base - 2.6), at(66, base - 1)], 6, 12, () => hand(p, [ink("#39534F"), ink("#0A171C")], 0.1), { upright: true });
  plane(p, [at(98, -14), at(113, -13), at(113, 4), at(98, 4.4)], 5, 8, (u, v) => hand(p, [stir(ink("#40545A"), ink("#C9CDB8"), clamp(0.9 - u - v * 0.6)), stir(ink("#0A1A22"), ink("#3F6A74"), clamp(0.8 - u - v * 0.6))], 0.08));
  for (const [a, b] of [[at(98, -14), at(113, -13)], [at(98, 4.4), at(113, 4)], [at(98, -14), at(98, 4.4)], [at(113, -13), at(113, 4)], [at(105.4, -13.4), at(105.4, 4.2)], [at(98, -5), at(113, -4.6)]] as const) p.stroke(a, b, 1.3, lit(WHITE, 0.62), { from: 1, to: 1 });

  // The roof on that side, slates in courses, its light along the top.
  const roof: Quad = [at(-2, -88), at(88, -83), at(136, -24), at(50, -27.5)];
  for (let r = 0; r < 12; r++) for (let k = 0; k < 6; k++) p.cell(on(roof, k / 6, r / 12), on(roof, (k + 1) / 6, r / 12), on(roof, (k + 1) / 6, (r + 1) / 12), lit(SLATE, 0.62));
  for (let r = 0; r < 17; r++) {
    // Each course throws a thin shade on the one below.
    p.stroke(on(roof, 0, (r + 1) / 17), on(roof, 1, (r + 1) / 17), 0.8, lit(SLATE, 0.3), { alpha: 0.8, from: 1, to: 1, dry: 0.3 });
    for (let u = 0.012 + (r % 2) * 0.014; u < 0.99; u += rand.between(0.026, 0.034)) {
      const v = (r + 0.46 + rand.normal() * 0.06) / 17;
      const [x, y] = on(roof, u, v);
      const n = fbm(x / 10, y / 7);
      const c = mixed(SLATE, [ink("#A7A08A"), ink("#45707A")], clamp(n * 1.5 - 0.55) * (1 - v * 0.6));
      const moss: Tone = [ink("#78804C"), ink("#16302C")];
      p.dab(x, y, 4, 2.5, lerp(0.86, 0.9, v) + rand.normal() * 0.04, hand(p, mixed(c, moss, smooth(0.56, 0.72, fbm(x / 22 + 9, y / 16)) * 0.8), 0.07), { from: 0.95, to: 0.9, dry: 0.08 });
    }
  }
  p.stroke(on(roof, 1.004, -0.02), on(roof, 1.004, 1.02), 2.2, lit(WHITE, 0.6), { from: 1, to: 1, dry: 0.1 });
  p.stroke(on(roof, 0, 1.01), on(roof, 1.01, 1.01), 1.6, lit(SLATE, 0.32), { from: 1, to: 1, dry: 0.1 });
  p.stroke(at(-3, -88.6), at(89, -83.6), 2.4, [ink("#E9C791"), ink("#7FA7AB")], { dry: 0.2 });

  // The chimney, and its smoke going up and leaning with the air.
  const stack: Quad = [at(38, -106), at(50, -105.4), at(50, -78), at(38, -84)];
  plane(p, stack, 8, 5, (u, v) => hand(p, mixed(STONE, [ink("#F0CB97"), ink("#7FA3A6")], clamp(0.95 - u * 1.8 + v * 0.1)), 0.12), { over: 1.3 });
  p.stroke(at(36.6, -106.6), at(51.6, -106), 2.6, mixed(STONE, [ink("#F0CB97"), ink("#7FA3A6")], 0.4));
  for (let i = 0; i < 46; i++) {
    const t = i / 46;
    const x = 44 + 58 * t ** 1.3 + Math.sin(t * 7) * 5 * t + rand.normal() * (1.5 + 10 * t);
    const y = -109 - 150 * t ** 0.86;
    const r = 7 + 44 * t;
    const c = haze(cx + x, cy + y);
    p.dab(cx + x, cy + y, r * 1.7, r, rand.normal() * 0.5 - 0.9, [stir(c[0], ink("#FFF2DC"), 0.5), stir(c[1], ink("#9FBFC4"), 0.4)], { brush: "air", alpha: 0.34 * (1 - t) ** 0.8, alphaNight: 0.2 * (1 - t) ** 0.8, streak: 0.8, sway: [3 * t, 1] });
  }

  // The gable, facing the lake: boards laid flat, each its own red, with a shadow under each.
  p.depth = 1.005;
  const gable = (y: number): [number, number] => {
    const t = clamp((y + 86) / 56);
    return y < -30 ? [lerp(-2, -50, t), lerp(-2, 46, t)] : [-50, 46];
  };
  const board = 3.1;
  const light = (x: number, y: number): Tone => {
    const l = clamp(fbm((cx + x) / 24, (cy + y) / 40) * 1.2 - 0.35 + smooth(20, -50, x) * 0.32);
    // The eaves shade the wall beneath them.
    const [a, b] = gable(y);
    const eaves = y < -28 ? smooth(0, 9, Math.min(x - a, b - x)) : 1;
    return lit(mixed(RED, RED_LIT, l), lerp(0.55, 1, eaves) * lerp(1, 0.78, smooth(0, base, y)));
  };
  const opening = (x: number, y: number, m = 0) => Math.abs(x) < hw - m && Math.abs(y) < hh - m;
  for (let y = -87; y < base; y += board) {
    const [a, b] = gable(y + board * 0.5);
    p.stroke(at(a - 0.6, y + board / 2), at(b + 0.6, y + board / 2), board * 1.3, glow(lit(RED, 0.8), cx, cy + y, 0.2), { brush: "flat" });
    for (let pass = 0; pass < 2; pass++) {
      for (let x = a - rand() * 6; x < b; x += rand.between(9, 22)) {
        const [x0, x1] = [Math.max(a, x), Math.min(b, x + rand.between(16, 34))];
        if (x1 - x0 < 1) continue;
        const yy = y + board * rand.between(0.36, 0.62);
        const mid = (x0 + x1) / 2;
        p.stroke(at(x0, yy), at(x1, yy + rand.normal() * 0.12), board * (pass ? 0.62 : 1.24), glow(hand(p, light(mid, yy), pass ? 0.05 : 0.07), cx + mid, cy + yy, 0.42), { from: 1, to: 0.8, dry: pass ? 0.6 : 0.1, brush: pass ? "dry" : "body", alpha: pass ? 0.6 : 1 });
      }
    }
  }
  for (let y = -86; y < base; y += board) {
    const [a, b] = gable(y);
    p.stroke(at(a, y + board), at(b, y + board), 0.42, lit(RED, 0.26, 0.4), { brush: "line", alpha: 0.75, from: 1, to: 1 });
    p.stroke(at(a, y + board + 0.4), at(b, y + board + 0.4), 0.26, glow(lit(RED_LIT, 1.05, 1.3), cx, cy + y, 0.05), { brush: "line", alpha: 0.3, from: 1, to: 1 });
  }
  // The grain of the wood, and where the red has worn thin.
  for (let i = 0; i < 1500; i++) {
    const y = rand.between(-84, base);
    const [a, b] = gable(y);
    const x = rand.between(a, b);
    if (opening(x, y, -4)) continue;
    const l = rand.between(3, 16);
    const worn = rand.chance(0.35);
    p.stroke(at(Math.max(a, x - l), y), at(Math.min(b, x + l), y + rand.normal() * 0.1), rand.between(0.1, worn ? 0.5 : 0.24), glow(lit(worn ? [ink("#B88468"), ink("#3A4A4E")] : RED, worn ? 0.9 : rand.chance(0.6) ? 0.45 : 1.3), cx + x, cy + y, 0.2), { brush: worn ? "dry" : "line", alpha: 0.5, from: 0.3, to: 0.2, dry: 0.6 });
  }
  // Knots and nail heads, near the window, where the eye will come.
  for (let i = 0; i < 150; i++) {
    const [x, y] = [rand.between(-46, 42), rand.between(-34, 36)];
    if (opening(x, y, -5)) continue;
    p.dab(cx + x, cy + y, rand.between(0.3, 1.5), rand.between(0.2, 0.42), rand.normal() * 0.1, lit(RED, 0.3), { alpha: 0.5 });
  }

  // Corner boards and barge boards, white once.
  const trim = (a: Pt, b: Pt, w: number, k = 1): void => {
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const n = Math.max(1, Math.round(Math.hypot(dx, dy) / 14));
    for (let i = 0; i < n; i++) {
      const f = (t: number): Pt => [a[0] + dx * t, a[1] + dy * t];
      const [x, y] = f((i + 0.5) / n);
      p.stroke(f(Math.max(0, (i - 0.12) / n)), f(Math.min(1, (i + 1.12) / n)), w, glow(hand(p, lit(WHITE, k), 0.05), x, y, 0.4), { from: 1, to: 1, dry: 0.08, streak: 0.4 });
    }
  };
  trim(at(-49, -29), at(-49, base), 3.6, 0.98);
  trim(at(45, -28), at(45, base), 3.6, 0.8);
  p.stroke(at(-54, -25), at(-2, -88), 6.4, lit(WHITE, 0.4), { from: 1, to: 1 });
  p.stroke(at(-2, -88), at(51, -25), 6.4, lit(WHITE, 0.34), { from: 1, to: 1 });
  trim(at(-55, -26.5), at(-2, -90), 4, 1.12);
  trim(at(-2, -90), at(52, -26.5), 4, 0.86);
  // A little round window under the gable, holding the sky.
  p.dab(cx - 2, cy - 57, 11, 11, 0, [ink("#6E878A"), ink("#16303B")], { brush: "disc", streak: 0.1 });
  p.dab(cx - 3.2, cy - 58.4, 7, 4, -0.7, [ink("#E6DCBF"), ink("#4B7882")], { brush: "wash", alpha: 0.7 });
  const ring: Pt[] = Array.from({ length: 13 }, (_, i) => at(-2 + Math.cos((i / 12) * 6.283) * 5.6, -57 + Math.sin((i / 12) * 6.283) * 5.6));
  p.line(ring, 1.9, lit(WHITE, 0.95), { from: 1, to: 1 });
  trim(at(-7, -57), at(3, -57), 0.9);
  trim(at(-2, -62), at(-2, -52), 0.9);

  // The footing, of field stones.
  for (let i = 0; i < 74; i++) {
    const x = rand.between(-52, 128);
    const yy = base + rand.between(0, 5) - Math.max(0, x - 46) * 0.04;
    p.dab(cx + x, cy + yy, rand.between(4, 8), rand.between(2.6, 4.2), rand.normal() * 0.1, glow(hand(p, mixed(STONE, lit(STONE, 0.45), rand()), 0.12), cx + x, cy + yy, 0.5), { from: 0.6, to: 0.6 });
  }

  // The ground at the foot of the wall, held to it, and running out thin along the shore on either side.
  const rise = (x: number) => 6.5 * smooth(-470, -120, x) * smooth(560, 170, x) + 0.5 * Math.sin(x / 7) + 0.3 * Math.sin(x / 2.9);
  for (let x = -480; x < 580; x += 5) {
    const y = shore - cy + 1.4;
    p.stroke(at(x, y - rise(x) / 2 + 2), at(x + 5.4, y - rise(x + 5) / 2 + 2), rise(x) + 5, glow([ink("#465339"), ink("#0A181C")], cx + x, cy + base + 4, 0.5), { brush: "flat", depth: 1.002 });
  }
  for (let i = 0; i < 1900; i++) {
    const x = rand.between(-470, 560);
    const y = shore - cy + 1.4 - (rise(x) + 1) * rand() ** 0.8;
    const k = clamp(fbm(x / 11, y / 3) * 1.7 - 0.5);
    p.dab(cx + x, cy + y, rand.between(3, 9), rand.between(0.9, 2), rand.normal() * 0.2, glow(hand(p, [stir(ink("#39482F"), ink("#A1975A"), k), stir(ink("#071216"), ink("#21403F"), k)], 0.1), cx + x, cy + y, 0.6), { depth: 1.002 });
  }

  // What the window looks into; then its frame over the edge of that.
  p.opening();
  p.depth = 1;
  window_(p, glow);

  // A tree in its autumn, beside the wall: the one bright thing by day but the window.
  const bark = (x: number, y: number): Tone => glow([ink("#4B4138"), ink("#0A1318")], x, y, 0.5);
  p.depth = 0.97;
  const tips = branch(p, cx - 122, cy + base + 2, -1.62, 38, 5, 4, bark, { sway: [0.1, 0.6] });
  for (const [x, y] of tips) {
    leaves(p, {
      at: [x, y], size: [17, 12], count: 52, leaf: 4.4, clumps: 4, from: [-0.85, -0.45],
      tone: (l, lx, ly) => glow([
        stir(stir(ink("#80502C"), ink("#CB8434"), smooth(0.1, 0.5, l)), ink("#FBD07A"), smooth(0.5, 0.95, l)),
        stir(stir(ink("#0B1518"), ink("#22383A"), smooth(0.1, 0.55, l)), ink("#7C9C93"), smooth(0.58, 1, l)),
      ], lx, ly, 0.7),
      touch: { sway: [0.5, 0.95] },
    });
  }
  // Leaves it has let go.
  for (let i = 0; i < 70; i++) {
    const x = cx - 122 + rand.normal() * 40;
    p.dab(x, bank(x) + rand.between(1, 7), rand.between(1.6, 3), 1.2, rand() * 3, glow(hand(p, [ink("#D08C3C"), ink("#1D2F31")], 0.2), x, cy + base + 3, 0.6), { brush: "leaf" });
  }
  // Grasses along the bank.
  p.depth = 0.98;
  for (let i = 0; i < 900; i++) {
    const x = cx + 20 + rand.normal() * 190;
    const h = rand.between(4, 13);
    const g = glow(hand(p, rand.chance(0.3) ? [ink("#C2AC68"), ink("#33555A")] : [ink("#46593C"), ink("#0A181C")], 0.14), x, bank(x), 0.4);
    blade(p, x, shore + 0.6 - rise(x - cx) * rand() * 0.8, h * (0.5 + 0.08 * rise(x - cx)), rand.between(-0.5, 0.6), rand.between(0.45, 0.9), g, { sway: [0, h * 0.05] }, 0.6);
  }
  mist(p, [cx - 190, shore - 7], [cx + 260, shore + 3], 26, [120, 13], haze, 0.24, 0.16, { depth: 0.96 });
}

// The window at the size of a hand: frame, casements folded back, a box of geraniums, the hem of a curtain.
function window_(p: Painter, glow: (c: Tone, x: number, y: number, k?: number) => Tone): void {
  const { rand } = p;
  const [cx, cy] = WINDOW.at;
  const [hw, hh] = WINDOW.half;
  const at = (x: number, y: number): Pt => [cx + x, cy + y];
  // Curtains, drawn back, with the room's light coming through them.
  for (const s of [-1, 1]) {
    for (let i = 0; i < 26; i++) {
      const u = i / 26;
      const x = s * (hw + 0.6 - u * 5.4);
      const fold = 0.5 + 0.5 * Math.sin(u * 21 + s);
      const drift = s * -1.1 * Math.sin(u * 4);
      const c: Tone = [stir(ink("#B99A78"), ink("#FFEFD2"), fold * 0.9), times(stir(ink("#8E4F22"), ink("#FFC67A"), fold * 0.9), 1.25)];
      p.line([at(x, -hh - 0.5), at(x + drift * 0.3, -hh * 0.3), at(x + drift + s * u * 1.6, hh * 0.35), at(x + s * (u * 3.4), hh + 0.4)], 0.56, c, { sway: [0, 0.35], from: 1, to: 1, dry: 0.05 });
    }
  }
  // The frame: a shadow, then the boards of it.
  const bar = (a: Pt, b: Pt, w: number, k: number, warm = 0.6): void => {
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const n = Math.max(1, Math.round(Math.hypot(dx, dy) / 4.5));
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < n; i++) {
        const f = (t: number): Pt => [a[0] + dx * t, a[1] + dy * t];
        const [x, y] = f((i + 0.5) / n);
        p.stroke(f(Math.max(0, (i - 0.2) / n)), f(Math.min(1, (i + 1.2) / n)), w * (pass ? 0.5 : 1), glow(hand(p, lit(WHITE, k), 0.06), x, y, warm), { from: 1, to: 1, dry: pass ? 0.6 : 0, brush: pass ? "dry" : "body", streak: 0.5 });
      }
    }
    p.stroke(a, b, 0.16, lit(RED, 0.25), { brush: "line", alpha: 0.5 });
  };
  const o = 1.9;
  p.stroke(at(-hw - 4.6, hh + 4.9), at(hw + 4.6, hh + 4.9), 2.4, lit(RED, 0.3, 0.5), { alpha: 0.7 });
  bar(at(-hw - o, -hh - 3.6), at(-hw - o, hh + 2.4), 4, 1.02);
  bar(at(hw + o, -hh - 3.6), at(hw + o, hh + 2.4), 4, 0.86);
  bar(at(-hw - 4.6, -hh - 2), at(hw + 4.6, -hh - 2), 4.2, 0.95);
  // The inner edge takes the lamp.
  for (const [a, b] of [[at(-hw + 0.2, -hh), at(-hw + 0.2, hh)], [at(hw - 0.2, -hh), at(hw - 0.2, hh)], [at(-hw, -hh + 0.2), at(hw, -hh + 0.2)]] as const) p.stroke(a, b, 0.6, [ink("#E8C794"), times(ink("#F0A050"), 0.95)], { from: 1, to: 1, dry: 0.3, streak: 0.8 });
  // Casements, opened flat against the wall, their panes holding the sky.
  for (const s of [-1, 1]) {
    const x0 = s * (hw + 3.7);
    const x1 = s * (hw + 15.2);
    const leaf: Quad = [at(x0, -hh - 0.6), at(x1, -hh + 0.8), at(x1, hh + 2.6), at(x0, hh + 1.6)];
    const glass = (u: number, v: number, k = 0): Tone => {
      const sky = clamp(0.28 + 0.5 * (1 - v) + k);
      return [stir(ink("#55747C"), ink("#EADFC2"), sky), stir(ink("#0B1C26"), ink("#4F7F89"), sky)];
    };
    plane(p, leaf, 9, 9, (u, v) => hand(p, glass(u, v), 0.02), { over: 1.2, dry: 0.1, streak: 0.2 });
    // What the panes hold: the hills' dark edge, and the light sliding across.
    for (let i = 0; i < 30; i++) {
      const [u, v] = [rand.between(0.08, 0.92), rand.between(0.5, 0.92)];
      p.dab(...on(leaf, u, v), rand.between(1.5, 4), rand.between(0.8, 2), rand.normal() * 0.3, hand(p, [ink("#4B666A"), ink("#081820")], 0.06), { alpha: 0.5 });
    }
    for (const [u, w, k] of [[0.3, 3.4, 0.4], [0.52, 1.5, 0.3], [0.78, 2.4, 0.34]] as const) {
      p.stroke(on(leaf, u + 0.16, 0.05), on(leaf, clamp(u - 0.2), 0.95), w, glass(u, 0, 0.4), { brush: "wash", alpha: k, streak: 0.2, from: 1, to: 1 });
    }
    for (const u of [0.06, 0.94]) bar(on(leaf, u, 0), on(leaf, u, 1), 1.7, s < 0 ? 1 : 0.84, 0.35);
    for (const v of [0.03, 0.35, 0.66, 0.97]) bar(on(leaf, 0, v), on(leaf, 1, v), v === 0.35 || v === 0.66 ? 0.8 : 1.6, s < 0 ? 1 : 0.84, 0.35);
    p.stroke(at(x0 - s * 0.3, hh * 0.6), at(x0 + s * 1.2, hh * 0.6), 0.6, [ink("#3A3A36"), ink("#0A1216")]);
  }
  // The box, and what grows in it.
  const box: Quad = [at(-hw - 2.6, hh + 2.6), at(hw + 2.6, hh + 2.6), at(hw + 1.6, hh + 8.6), at(-hw - 1.6, hh + 8.6)];
  plane(p, box, 5, 9, (u, v) => glow(hand(p, [stir(ink("#4F6A62"), ink("#8FA08B"), 0.6 - v * 0.7), stir(ink("#0A1A1E"), ink("#2F5257"), 0.55 - v * 0.6)], 0.08), cx - hw + u * hw * 2, cy + hh + 4, 0.35), { over: 1.3 });
  bar(at(-hw - 4.4, hh + 1.4), at(hw + 4.4, hh + 1.4), 2.2, 1.06, 0.95);
  const leaf = (k: number): Tone => [stir(ink("#2F4B34"), ink("#9FB468"), k), stir(ink("#07130F"), ink("#46655A"), k)];
  for (let i = 0; i < 16; i++) {
    const x = lerp(-hw + 0.5, hw - 0.5, (i + 0.5) / 16) + rand.normal() * 0.7;
    const low = Math.abs(x) < hw * 0.55 ? 0.62 : 1;
    const h = rand.between(3.4, 7) * low;
    p.line([at(x, hh + 2.4), at(x + rand.normal(), hh + 2 - h * 0.6), at(x + rand.normal() * 1.4, hh + 1.6 - h)], 0.36, glow(leaf(0.3), cx + x, cy + hh, 0.5), { sway: [0, 0.12] });
    for (let k = 0; k < 9; k++) {
      const [lx, ly] = [x + rand.normal() * 1.9, hh + 2.6 - rand() * h * 0.75];
      p.dab(cx + lx, cy + ly, rand.between(1.3, 2.3), rand.between(1, 1.7), rand() * 3, glow(hand(p, leaf(clamp(0.45 + rand.normal() * 0.35)), 0.1), cx + lx, cy + ly, 0.7), { brush: "leaf", sway: [0.03, 0.1] });
    }
    for (let k = 0; k < 13; k++) {
      const [a, r] = [rand() * 6.28, Math.sqrt(rand()) * 1.5];
      const [fx, fy] = [x + Math.cos(a) * r, hh + 1.4 - h + Math.sin(a) * r * 0.8];
      const l = clamp(0.5 - Math.sin(a) * 0.4 * r - Math.cos(a) * 0.2 + rand.normal() * 0.12);
      p.dab(cx + fx, cy + fy, rand.between(0.7, 1.15), rand.between(0.55, 0.85), rand() * 3, glow([stir(ink("#8E2A2A"), ink("#F08A66"), l), stir(ink("#1A0E12"), ink("#6A5458"), l)], cx + fx, cy + fy, 0.55), { brush: "leaf", sway: [0.1, 0.13] });
    }
  }
  // A strand or two over the edge.
  for (let i = 0; i < 9; i++) {
    const x = rand.between(-hw, hw);
    const long = rand.between(3, 8);
    p.line([at(x, hh + 2.6), at(x + rand.normal(), hh + 3 + long * 0.5), at(x + rand.normal() * 1.6, hh + 3 + long)], 0.3, leaf(0.4), { sway: [0, 0.3] });
    for (let k = 0; k < 6; k++) p.dab(cx + x + rand.normal() * 0.8, cy + hh + 3 + (long * k) / 6, 1.4, 0.8, rand() * 3, hand(p, leaf(0.35 + rand() * 0.4), 0.1), { brush: "leaf", sway: [0.05, 0.2] });
  }
}

