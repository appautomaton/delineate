// Frames 300 to 399: a line of light, the room it opens, the glass it goes into, and the sky it comes out as.
//
// It begins as one white point in the dark, at x 0, y -0.445 (from -1 to 1, up), 0.0046 of the picture's width across; it
// is there for the whole of frame 300, and from the next one it lies down.
//
// It ends looking straight into a covered light. Frame 399: black within a circle about the exact middle of the picture,
// its radius 0.42 of half the height, its edge ragged with the ends of threads, some longer, some shorter. From it thousands
// of fine threads run straight outward to the frame, bright and dark in uneven bundles: gold at the edge of the dark, then
// coral and rose, then violet, with blue and sea-green in the corners, and deep violet-blue between them. Each was a bird
// a few frames ago. They stream outward as we go in. Nothing leans and nothing turns any more.

import { kick } from "./score.ts";
import type { Scene } from "./stage.ts";
import { type, word } from "./words.ts";
import { burst } from "./light-burst.ts";
import { ROUND, form, leans, type Streak } from "./light-glass.ts";
import { sky, type Flight } from "./light-sky.ts";
import { LEAN_A, OPEN, TALL, puffs, room, wall, type Eye, type Line } from "./light-room.ts";

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const mix = (a: number, b: number, x: number) => a + (b - a) * x;
/** Starts and stops softly, like a heavy thing moved by hand. */
const heavy = (x: number) => ((x = clamp(x)), x * x * x * (x * (x * 6 - 15) + 10));
/** Leaves at once and lands softly. */
const land = (x: number, k = 3) => 1 - (1 - clamp(x)) ** k;

/** How many moments make a picture: while the line stands up, while the room is still, with the glass, and in the sky. */
const MANY = { turning: 16, still: 6, glass: 8, sky: 7 };

/** The line lies this wide, in metres; 12 metres are the width of the picture where it is. */
const LONG = 9.4;

function line(t: number): Line {
  if (t < 320) {
    const out = land((t - 300.5) / 9, 4);
    return { long: 0.055 + LONG * out, wide: mix(0.055, 0.013, land((t - 300.5) / 3)), stood: 0, swing: 0, pan: 0 };
  }
  const step = 0.5 / MANY.turning, up = (t: number) => (Math.PI / 2) * heavy((t - 319.4) / 7.6);
  return { long: mix(LONG + 0.055, TALL, heavy((t - 319.4) / 7)), wide: mix(0.013, OPEN, heavy((t - 324.5) / 10.5) ** 1.25), stood: up(t), swing: up(t + step / 2) - up(t - step / 2), pan: 12 * (eye(t - step / 2).turn - eye(t + step / 2).turn) };
}

function eye(t: number): Eye {
  const k = heavy((t - 319) / 15), on = Math.max(0, t - 324) * 0.012 * heavy((t - 324) / 10);
  return { at: [mix(12 * Math.sin(LEAN_A), 2.5, k), 1.5, mix(12 * Math.cos(LEAN_A), 12, k) - on], turn: mix(LEAN_A, 0, k), shift: [0, mix(0, 0.2, k)], wide: 0.5 };
}

// Form. The sun has come round, so its beam goes through the glass on its way to the wall, and what the glass makes of it
// falls about the word. Then the slit closes to a line again: the narrower it is, the purer the colours it gives, and the
// light that went in stays in the glass, for a breath.
function near(t: number): Eye {
  const k = heavy((t - 336) / 28);
  return { at: [mix(2.0, 1.75, k), mix(1.6, 1.45, k), mix(8.0, 7.2, k)], turn: 0, shift: [0, mix(-0.13, -0.16, k)], wide: 0.5 };
}
const turned = (t: number) => 0.3 + 0.05 * (t - 340);
const held = (t: number) => heavy((t - 351) / 9);

// The sky. We come out with the light and fly toward it, through its colours; at the last it is covered.
function flight(t: number): Flight {
  const f = t - 360, beat = Math.floor(f / 10) * 10, since = f - beat, hit = kick(360 + beat);
  // Each kick throws us forward, and the way it gives runs out before the next.
  const gone = (f: number) => f * 1.0 + 11 * [0, 1, 2, 3].reduce((s, k) => s + land((f - k * 10) / 10, 3), 0);
  const last = heavy((f - 22) / 17), bank = Math.sin(Math.PI * heavy((f - 2) / 30));
  return {
    at: [2.2 * bank, 0.5 * bank, gone(f)], aside: 0.16 * (1 - heavy(f / 9)) - 0.2 * bank, up: 0.05 * bank, lean: 0.3 * bank, wide: 0.85,
    round: last, drawn: mix(1, 0.12, last), hole: 0.22 * heavy((f - 25) / 14.5), sun: 1 - heavy((f - 26) / 6), goes: gone(f + 0.25 / MANY.sky) - gone(f - 0.25 / MANY.sky), burst: f < 0.5 ? 0 : 0.03 * (1 - heavy(f / 4.5)),
    wave: [0.05 + since * 0.13, hit * (1 - since / 10), 0.45 * hit * Math.exp(-since * 0.45) - 0.55 * heavy((f - 25) / 5) * (1 - heavy((f - 32) / 6))],
  };
}

export default async (gl: WebGL2RenderingContext): Promise<Scene> => {
  await type();
  const soft = puffs(gl), dark = room(gl, soft);
  const living = wall(gl, { word: word(gl, "Living", { em: 420 }), at: [1.05, 1.4], em: 1.6 });
  const glass = form(gl, soft), shape = wall(gl, { word: word(gl, "Form", { em: 420 }), at: [1.9, 1.2], em: 0.98 }, ROUND);
  const veils = sky(gl), out = burst(gl, soft);
  return {
    draw({ t, size, shift }) {
      if (t >= 360)
        return veils.look({ t, size, shift }, flight, 0.5 / MANY.sky, t < 364 ? (f) => {
          // We go in through it as it opens.
          const from = near(360);
          out.look({ f, size, shift }, { ...from, at: [from.at[0], from.at[1], from.at[2] - 0.8 * f] }, turned(360), leans(turned(360)));
        } : undefined);
      if (t >= 340) {
        const h = held(t), g = t - 340, wide = mix(mix(0.05, 0.3, heavy((t - 339) / 8)), 0.012, heavy((t - 351) / 8)), on = heavy((t - 339) / 6), reach = mix(9, 0.7, heavy((t - 353) / 6));
        // Two of the flats that face the beam lay their light on the wall, and a third on the floor. They sweep down as it turns.
        const lays = (way: number, parts: number, strong: number, bend: number, half: number): Streak => ({ way, parts, strong: strong * on, bend, half, reach });
        return glass.look({ t, size, shift }, near(t), { long: TALL, wide, stood: Math.PI / 2, swing: 0, pan: 0 }, shape, {
          turn: turned(t), spread: mix(0.05, 0.12, h), fire: h, throws: [lays(0.16 - 0.022 * g, 0.36, 9, 0.10, 0.10), lays(-0.30 - 0.012 * g, 0.17, 6, -0.04, 0.05), lays(-0.1 - 0.02 * g, 0.3, 7, 0, 0.06)],
        });
      }
      const step = 0.25 / MANY.turning;
      dark.look({ t, size, shift }, eye(t), line(t), living, [eye(t - step), eye(t + step)]);
    },
    moments: (f) => (f >= 360 ? MANY.sky : f >= 340 ? MANY.glass : f >= 320 && f < 334 ? MANY.turning : MANY.still),
    // The glass stands against the dark, so little spills there until the light is held.
    // The room is a dark one, and stays dark but where the slit reaches.
    taken: (f) => ({ exposure: f >= 320 && f < 340 ? mix(1, 0.36, heavy((f - 324) / 6)) : 1, spill: f >= 340 && f < 360 ? mix(0.02, 0.045, held(f)) : 0.07 }),
  };
};
