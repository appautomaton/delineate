// The score, "Deep", as the picture needs it. 144 beats a minute at 24 frames a second: a beat is 10 frames, a bar 40,
// a sixteenth two and a half. Twelve bars, 480 frames, no seam.

export const FPS = 24;
export const BEAT = 10;
export const BAR = 40;
export const FRAMES = 480;

/** The first frame of a bar, counted from 1. */
export const bar = (n: number) => (n - 1) * BAR;

const LOUD = [1, 0.95, 0.98, 0.94];
/** How hard the kick lands on this frame, or 0: every beat of every bar but the ninth. */
export function kick(frame: number): number {
  const f = ((frame % FRAMES) + FRAMES) % FRAMES;
  return f % BEAT === 0 && Math.floor(f / BAR) !== 8 ? LOUD[(f % BAR) / BEAT] : 0;
}

// The figure: eleven sixteenths against the bar's sixteen, begun in bar 10 and run through the seam, so it lies
// differently in every bar and closes where the kick leaves. Of each step, how high it is, 0 to 1, and how loud.
const FIGURE: Record<number, [number, number]> = {
  0: [0.71, 1], 2: [0.71, 0.41], 3: [0, 0.88], 5: [0.43, 0.59], 6: [0.71, 0.93], 8: [1, 0.7], 9: [0, 0.84], 10: [0.43, 0.36],
};
/** The figure's notes that begin in the frame that starts at `frame`: when within it, how high, how loud, and which. */
export function touches(frame: number): { when: number; high: number; loud: number; step: number }[] {
  const since = (((frame - bar(10)) % FRAMES) + FRAMES) % FRAMES;
  const out = [];
  for (let step = Math.ceil(since / 2.5); step * 2.5 < since + 1; step++) {
    const note = FIGURE[step % 11];
    // Sixteen turns, and one more in bar 9 that nothing answers, fainter with each step.
    if (note && step < 187) out.push({ when: step * 2.5 - since, high: note[0], loud: note[1] * (step < 176 ? 1 : 0.8 - 0.035 * (step - 176)), step });
  }
  return out;
}

/** The frame in bar 9 at which the two drones stop beating against each other, and nothing moves. */
export const STILL = bar(9) + 0.62 * BAR;
/** The drones' beating as it slows through bar 9: how wide they stand apart, 1 to 0, and where in its swing the beat
    is, in turns. The veil's last tremor is this and nothing else. */
export function drones(frame: number): { apart: number; turns: number } {
  const q = Math.min(1, Math.max(0, (frame - bar(9)) / (STILL - bar(9))));
  // Three beats a second at their widest; the curve is the score's own, and the turns are its sum.
  const all = ((STILL - bar(9)) / FPS) * 2.8;
  return { apart: (1 - q) ** 1.4, turns: (all * (1 - (1 - q) ** 2.4)) / 2.4 };
}
