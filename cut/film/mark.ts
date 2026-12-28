// Frames 440 to 479. The pupil closes on the kick, and the eye goes dark round its iris: a ring of coloured threads. The
// slit of light that lay on it all this time slides across to the other side, straightens, and stands there. One line,
// one eye: a d. On the next kick its light goes out into the page, and the line is left standing in ink. The ring looks
// about, and opens and closes a little, and then goes round on the wheel, and the film begins again.
//
// The letter in one colour is `mark.svg`. Its measures are `D` in year-page.ts.

import type { Scene } from "./stage.ts";
import { RING, eye, film } from "./eye.ts";
import { living } from "./eye-gaze.ts";
import { D, crisp, page, type View } from "./year-page.ts";
import { day } from "./year.ts";

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const mix = (a: number, b: number, s: number) => a + (b - a) * s;
const heavy = (x: number) => ((x = clamp(x)), x * x * x * (x * (x * 6 - 15) + 10));
/** Quick away, a hair too far, and back. */
const spring = (x: number) => (x <= 0 ? 0 : 1 - Math.exp(-5.2 * x) * Math.cos(5 * x));

const END = 480, OPENS = 450;
/** One of the letter's measures in the eye's millimetres. */
const MM = RING / D.round;
/** How much of the picture's height the letter has when the page opens, and when it stands. */
const [TALL, STANDS] = [0.74, 0.52];

/** The slit of light as the wet dome mirrors it, from below upward, when it stands `turn` to the side of an eye that
    looks this way. */
function mirrored(turn: number, x: number, y: number): [number, number][] {
  const [a, b] = [(x * Math.PI) / 180, (y * Math.PI) / 180], [SET, DOME] = [6.46, 7.8];
  return [-0.77, -0.22, 0.33].map((tall) => {
    const w = [Math.sin(turn) * Math.cos(tall), Math.sin(tall), Math.cos(turn) * Math.cos(tall) + 1], long = Math.hypot(...w);
    return [SET * Math.sin(a) * Math.cos(b) + (DOME * w[0]) / long, SET * Math.sin(b) + (DOME * w[1]) / long];
  });
}

export default async (gl: WebGL2RenderingContext): Promise<Scene> => {
  const [seen, paper] = [await eye(gl), await page(gl)];
  const moments = (f: number) => (f < OPENS ? 10 : f < 454 ? 10 : f < 464 ? 6 : 12);

  function dark(ask: Parameters<Scene["draw"]>[0]): void {
    const { t } = ask, alone = film(t), s = living.look(ask, alone), home = 1 - heavy((t - 440) / 6);
    // It shuts on the words, and opens a little again when they are gone.
    const shut = 1 - (1 - clamp((t - 439.8) / 3.6)) ** 2.2, eases = heavy((t - 443.4) / 4), [x, y] = [s.x * home, s.y * home], slides = heavy((t - 440.6) / 5.4), standing = (at: number) => heavy((at - 444.4) / 3.9), stands = standing(t);
    // From the dome to the ring's side: there it is as tall and as broad as a stem.
    const [left, right] = D.stem, middle = (left + right) / 2 - D.bowl[0], from = mirrored(mix(-1.3, 1.12, slides), x, y);
    const stem = [0, D.tall / 2, D.tall].map((at) => [middle * MM, (at - D.bowl[1]) * MM]);
    seen.draw(ask, {
      ...alone, x, y, pupil: mix(mix(s.pupil, 0.22, shut), 1.3, eases), said: alone.said!.map((x) => x * (1 - heavy((t - 441.4) / 1.8))) as [number, number, number, number], tall: mix(alone.tall, (D.tall * MM) / TALL, heavy((t - 440.5) / 7.5)), aside: [mix(0, (D.stem[1] / 2 - D.bowl[0]) * MM, slides), mix(alone.aside![1], (D.tall / 2 - D.bowl[1]) * MM, heavy((t - 440.5) / 7.5))],
      alone: heavy((t - 440) / 6), mirror: 1 - heavy((t - 440) / 5), slit: 1 - heavy((t - 440) / 5),
      line: { along: from.map(([a, b], k) => [mix(a, stem[k][0], stands), mix(b, stem[k][1], stands)]), half: mix(0.32, ((right - left) / 2) * MM, stands), light: 6, goes: (standing(t + 0.05) - stands) * (stem[2][1] - from[2][1]) },
    });
  }
  function light(ask: Parameters<Scene["draw"]>[0], t: number): View {
    const back = day(t - END, paper.plan), s = living.look(ask, { x: 0, y: 0, pupil: 2.5 }), rest = heavy((t - 463) / 11), away = (share: number) => D.tall * 0.0072 / (0.6 * share) + 0.095;
    const near = mix(away(TALL), away(STANDS), spring((t - OPENS) / 9)), turned = heavy((t - OPENS) / 9) * (1 - rest), opens = spring((t - OPENS) / 5);
    return {
      ...back, away: mix(near, back.away, rest), from: [-0.16 * turned + back.from![0] * rest, -0.20 * turned + back.from![1] * rest], ink: 0,
      mark: {
        counter: mix(1.3 / MM, D.counter, opens) + 0.45 * Math.sin((t - OPENS) * 0.33) * opens + (s.pupil - 2.5) * 1.2, looks: [(s.x / 24) * 5.5, (s.y / 11) * 4],
        dawn: clamp((t - OPENS + 0.35) / 2.2), glow: 1 - heavy((t - OPENS + 0.2) / 1.9),
      },
    };
  }
  return {
    draw(ask) {
      if (ask.t < OPENS) return dark(ask);
      const turns = ask.t >= 464, t = turns ? crisp(ask.t) : ask.t, now = light(ask, t), after = day(t + (turns ? 0.25 : 0.5) / moments(Math.floor(ask.t)) - END, paper.plan);
      paper.draw(ask, now, { ...now, wheel: after.wheel, lift: after.lift });
    },
    moments,
    taken: (f) => ({ spill: f < OPENS ? 0.045 : mix(0.06, 0.02, heavy((f - OPENS) / 5)), most: 8 }),
  };
};
