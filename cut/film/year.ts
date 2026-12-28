// Frames 0 to 39. A white page and the year in ink, its last figure on a wheel. On the kick the 7 comes round, and the
// page is night: the same letters stand there, clear glass with the light in it. We go into the 0, and through it.

import type { Scene } from "./stage.ts";
import { crisp, page, wheel, type View } from "./year-page.ts";
import { night } from "./year-night.ts";

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const mix = (a: number, b: number, s: number) => a + (b - a) * s;
const heavy = (x: number) => ((x = clamp(x)), x * x * x * (x * (x * 6 - 15) + 10));

/** The camera over the page. It begins where `mark.ts` leaves it, straight over the wheel, and goes back and round to
    the left until the whole line lies before it, a little from below; there it stays, breathing. */
export function over(t: number, plan: { wheel: [number, number]; wide: number }): Pick<View, "at" | "away" | "from" | "level"> {
  const k = heavy((t + 5) / 15), slow = t / 20;
  return { at: [mix(plan.wheel[0], plan.wide / 2 + 0.05, k), mix(plan.wheel[1], 0.34, k)], away: mix(3.5, 4.2, k) - 0.10 * slow, from: [mix(0, -0.40, k) + 0.03 * slow, mix(0, -0.30, k)], level: 1.25 };
}
export const day = (t: number, plan: Parameters<typeof over>[1]): View => ({ ...over(t, plan), ...wheel(t), ink: clamp((t + 0.5) / 8.5) });

export default async (gl: WebGL2RenderingContext): Promise<Scene> => {
  const paper = await page(gl), dark = await night(gl, paper);
  const moments = (f: number) => (f < 11 || (f > 15 && f < 20) ? 14 : f < 20 ? 6 : f > 33 || f < 24 ? 14 : f > 27 ? 12 : 10);
  return {
    draw(ask) {
      const many = moments(Math.floor(ask.t)), t = crisp(ask.t);
      if (ask.t < 20) paper.draw(ask, day(t, paper.plan), day(Math.min(t + 0.25 / many, 19.999), paper.plan)); else dark.draw(ask, many, over);
    },
    moments,
    taken: (f) => ({ spill: f < 20 ? 0.02 : 0.06 - 0.01 * clamp((f - 30) / 8) }),
  };
};
