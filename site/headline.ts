// The headline, written in crayon: each letter stroke by stroke, a stem down, then its arch, then its serifs, the tip
// going up and down the stroke between its two sides until it is as wide as it should be. The strokes are the ones the
// page's own serif is drawn with (ductus/), so what is written is the type itself, and it is written as the flowers
// beside it are: along the form, never across it. Once the hand is done, a wash of the same ink settles under the
// strokes so the words read as dark as type.

import { FACES } from "../ductus/faces/index.ts";
import { setLine, type Written } from "../ductus/setting.ts";
import { Hand } from "../footers/crayon/hand.ts";
import { Sheet } from "../footers/crayon/shapes.ts";
import { f, fixed } from "../footers/lib/number.ts";

type Pt = [number, number];

const LINES = ["Drawings", "that move", "when you do."];
const SERIF = FACES.serif;
// The drawing's scale: px to one em of the page's headline. The page sets the same words under it, unseen, at the same
// weight, tracking and leading (.headline in page.html), so the two always lie on one another.
const SIZE = 240;
const [WEIGHT, OPTICAL, TRACKING, LEADING] = [460, 64, -0.015, 1.04];
// Room at each side of a line, in ems, so that no strand is cut.
const PAD = 0.12;
// How far apart the passes of the tip lie, in px, and how fast it goes, in px a second: long strokes in one sweep,
// serifs quicker still.
const PASS = 5.4, SPEED = 5200, FLICK = 9000;
// Seconds from one letter to the next, and from one line to the next.
const LETTER = 0.12, LINE = 0.42;

const reach = (pts: readonly Pt[]) => pts.reduce((sum, [x, y], i) => (i ? sum + Math.hypot(x - pts[i - 1][0], y - pts[i - 1][1]) : 0), 0);

// One stroke of a letter: the tip runs along it as many times as its width asks for, down and up in turn.
function write(hand: Hand, { role, left, right }: Written): void {
  const wide = Math.max(...left.map(([x, y], i) => Math.hypot(x - right[i][0], y - right[i][1])));
  const passes = Math.max(1, Math.round(wide / PASS));
  for (let k = 0; k < passes; k++) {
    const across = passes === 1 ? 0.5 : (k + 0.35) / (passes - 0.3);
    const pass = left.map(([x, y], i): Pt => [x + (right[i][0] - x) * across, y + (right[i][1] - y) * across]);
    if (k % 2) pass.reverse();
    const long = reach(pass);
    hand.stroke(pass, "ink", { width: 4.6, n: 2, weight: [2.5, 4.1], alpha: [0.72, 1], wander: 0.9, chunk: [50, 150], step: 7, secs: Math.max(0.02, long / (role === "bar" && long < 80 ? FLICK : SPEED)) });
  }
}

// Each line of the headline as an <svg> laid over its own words.
export function headline(): string[] {
  const { ascender, descender } = SERIF.vertical(SERIF.resolve(Object.fromEntries(SERIF.axes.map((a) => [a.tag, a.default])), SERIF.design));
  // Where the browser puts the baseline in a line of this leading.
  const [left, base] = [PAD * SIZE, ((LEADING + (ascender + descender) / 1000) / 2) * SIZE];
  return LINES.map((text, n) => {
    const { width, letters } = setLine(SERIF, text, { size: SIZE, at: { wght: WEIGHT, opsz: OPTICAL }, tracking: TRACKING });
    const sheet = new Sheet(`hl${n}-`), hand = new Hand(101 + n, 0);
    const parts: string[] = [], tones: string[] = [];
    letters.forEach(({ outline, strokes }, k) => {
      hand.clock = 0.15 + n * LINE + k * LETTER;
      for (const stroke of strokes) write(hand, stroke);
      parts.push(`<g clip-path="${sheet.clip(outline)}">${hand.take()}</g>`);
      tones.push(`<path class="tone" d="${outline}"/>`);
    });
    const [w, h] = [width + 2 * left, LEADING * SIZE];
    return (
      `<svg class="wax lettered" viewBox="${f(-left)} ${f(-base)} ${f(w)} ${f(h)}" style="width:${fixed(w / SIZE, 4)}em;height:${fixed(LEADING, 4)}em" aria-hidden="true">` +
      `<defs>${sheet.defs()}</defs><g>${tones.join("")}${parts.join("")}</g></svg>`
    );
  });
}
