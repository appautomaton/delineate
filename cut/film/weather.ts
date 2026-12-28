// The cloth as weather: what the air does with the threads that come loose from it.

import type { Hairs, Sheet } from "./burin.ts";
import { chance, mix, smooth, type V3 } from "./space.ts";

/** Air that turns: the curl of a few slow waves, so it nowhere bunches up or thins out. */
export function eddies(seed: number, size: number, speed: number): (p: V3, t: number, out: V3) => void {
  const random = chance(seed);
  const waves = Array.from({ length: 7 }, (_, n) => {
    const k = ((2 * Math.PI) / size) * (0.6 + 0.5 * n);
    const [a, b] = [random() * 2 * Math.PI, Math.acos(2 * random() - 1)];
    const way: V3 = [Math.sin(b) * Math.cos(a), Math.sin(b) * Math.sin(a), Math.cos(b)];
    const turn = random() * 2 * Math.PI;
    const side: V3 = [Math.cos(turn), Math.sin(turn), 0.4 * (random() - 0.5)];
    return { k, way, swirl: [way[1] * side[2] - way[2] * side[1], way[2] * side[0] - way[0] * side[2], way[0] * side[1] - way[1] * side[0]] as V3, phase: random() * 6.28, rate: 1.4 * (random() - 0.5), size: speed / (1 + 0.55 * n) };
  });
  return (p, t, out) => {
    out[0] = out[1] = out[2] = 0;
    for (const { k, way, swirl, phase, rate, size: s } of waves) {
      const c = s * Math.cos(k * (way[0] * p[0] + way[1] * p[1] + way[2] * p[2]) + phase + rate * t);
      for (let e = 0; e < 3; e++) out[e] += swirl[e] * c;
    }
  };
}

/** Where the weft has gone the warp comes down alone: from the loose edge of the sheet, one thread at a time, falling
    and leaning with the wind, as rain does under a cloud. Seen from below, that is what it is. */
export function rain(cloth: Sheet, threads: number, eye: V3, how: { lean: V3; long: number; near: number; seed: number }): Hairs {
  const random = chance(how.seed);
  const air = eddies(how.seed, 420, 1);
  const cols = 96;
  const at = new Float32Array(cols * threads * 4);
  const wind: V3 = [0, 0, 0];
  for (let k = 0; k < threads; k++) {
    const x = ((k + 0.5) / threads) * (cloth.cols - 1);
    const i = Math.min(cloth.cols - 2, Math.floor(x));
    const node = (j: number): V3 => [0, 1, 2].map((e) => mix(cloth.at[(j * cloth.cols + i) * 3 + e], cloth.at[(j * cloth.cols + i + 1) * 3 + e], x - i)) as V3;
    const [end, before] = [node(0), node(3)];
    const l = Math.hypot(end[0] - before[0], end[1] - before[1], end[2] - before[2]);
    const p: V3 = [...end];
    const length = how.long * (0.35 + 1.1 * random() ** 1.5);
    // It comes in sheets, thick and thin.
    const own = (0.7 + 0.5 * random()) * (0.75 + 0.45 * Math.sin(k * 0.021 + 2 * Math.sin(k * 0.0063)));
    let kept = true;
    for (let n = 0; n < cols; n++) {
      const s = n / (cols - 1);
      const far = Math.hypot(p[0] - eye[0], p[1] - eye[1], p[2] - eye[2]);
      // Far off the threads stand closer than the eye can part, so fewer are drawn; none is drawn thinner than a hair.
      if (n === 0) kept = random() < Math.min(1, (how.near / far) ** 1.35);
      at.set([...p, n === cols - 1 || !kept ? 0 : own * Math.max(0.55, Math.min(2.4, how.near / far)) * mix(1, 0.45, s)], (k * cols + n) * 4);
      air(p, 0, wind);
      // It leaves along the cloth, and soon only falls.
      const falls = smooth(0, 0.3, (s * length) / 60);
      const d: V3 = [0, 1, 2].map((e) => mix((end[e] - before[e]) / l, how.lean[e] + 0.05 * wind[e], falls)) as V3;
      const m = Math.hypot(...d);
      for (let e = 0; e < 3; e++) p[e] += (d[e] / m) * (length / cols);
    }
  }
  return { cols, rows: threads, at };
}
