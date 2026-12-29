// A letter written: its strokes are laid down one after another, each along its own middle with the ribs it was drawn on,
// and where they overlap the ink is doubled. Then the ink closes over them and it is a letter.

import { WRITTEN } from "./letters.js";
import type { Strokes } from "./written.d.ts";
import { choose, clamp, mix, need, slide } from "./plate.ts";

const ABOUT: Record<string, string> = {
  Q: "The tail is one stroke at 38°. Its top edge falls away from the bowl and leaves a notch, so the corner stays open when it is bold.",
  "&": "It runs from the arm round the lower bowl, over the loop, and then straight down a long leg. The loop sets the lean of the leg.",
  R: "The leg strides out from the foot of the bowl, and is bitten free of it the way the tail of the Q is.",
  f: "The hook goes over the top, turns right round, widens as it goes, and is cut on a slant.",
  g: "Two storeys, and an ear shaped like a sail. The loop is a stroke of its own.",
  e: "The bar tilts 7°. There is an e in every line, so a whole page leans up a little.",
};
/** What is worth a closer look in each: the middle of it. */
const NEAR: Record<string, [x: number, y: number]> = { Q: [566, 14], "&": [196, -440], R: [446, -306], f: [280, -640], g: [478, -446], e: [396, -286] };
const [WIDE, HIGH] = [300, 180];
/** How much of the rail the writing takes; over the rest the ink closes. */
const WRITING = 0.8;
const SVG = "http://www.w3.org/2000/svg";
const make = (tag: string, kind: string) => {
  const el = document.createElementNS(SVG, tag);
  el.setAttribute("class", kind);
  return el;
};

/** A stroke as it is seen from both distances. */
type Laid = { ink: Element[]; ribs: Element[]; left: number[]; right: number[]; far: number[] };

export function strokes(host: HTMLElement): void {
  const [svg, near] = ["[data-written]", "[data-near]"].map((which) => need<SVGSVGElement>(host, which)), about = need(host, "[data-about]"), pick = need(host, "[data-pick]");
  const names = [...pick.dataset.pick!];
  let laid: Laid[] = [];
  let [whole, span] = [0, 1];

  const take = ({ wide, span: per, strokes }: Strokes, [x, y]: [number, number]) => {
    svg.setAttribute("viewBox", `0 -780 ${wide + 40} 1040`);
    svg.setAttribute("preserveAspectRatio", "xMinYMid");
    span = per;
    whole = 0;
    laid = strokes.map(({ left, right }) => {
      const far = [whole];
      for (let i = 2; i < left.length; i += 2) far.push((whole += Math.hypot(left[i] + right[i] - left[i - 2] - right[i - 2], left[i + 1] + right[i + 1] - left[i - 1] - right[i - 1]) / 2));
      return { ink: [make("path", "ink"), make("path", "ink")], ribs: [make("path", "ribs"), make("path", "ribs")], left, right, far };
    });
    const guides = make("path", "guides");
    guides.setAttribute("d", "M-4000 0H4000M-4000 -513H4000M-4000 -690H4000");
    const frame = make("rect", "frame"), at = [x - WIDE / 2, y - HIGH / 2, WIDE, HIGH];
    ["x", "y", "width", "height"].forEach((name, i) => frame.setAttribute(name, String(at[i])));
    near.setAttribute("viewBox", at.join(" "));
    svg.replaceChildren(guides, ...laid.map((s) => s.ink[0]), ...laid.map((s) => s.ribs[0]), frame);
    near.replaceChildren(...laid.map((s) => s.ink[1]), ...laid.map((s) => s.ribs[1]));
  };

  const draw = (p: number): string => {
    const gone = clamp(p / WRITING) * whole, closed = clamp((p - WRITING) / (1 - WRITING) * 1.4);
    let now = 0;
    laid.forEach(({ ink, ribs, left, right, far }, k) => {
      if (gone >= far[0] && (gone > far[0] || p > 0)) now = k + 1;
      let i = far.findIndex((d) => d > gone);
      if (i < 0) i = far.length;
      const [l, r]: string[][] = [[], []];
      for (let j = 0; j < i; j++) [l[j], r[j]] = [`${left[2 * j]} ${left[2 * j + 1]}`, `${right[2 * j]} ${right[2 * j + 1]}`];
      if (i && i < far.length) {
        const t = (gone - far[i - 1]) / (far[i] - far[i - 1] || 1), [a, b] = [2 * (i - 1), 2 * i];
        l.push(`${mix(left[a], left[b], t).toFixed(1)} ${mix(left[a + 1], left[b + 1], t).toFixed(1)}`);
        r.push(`${mix(right[a], right[b], t).toFixed(1)} ${mix(right[a + 1], right[b + 1], t).toFixed(1)}`);
      }
      const shape = l.length > 1 ? `M${l.join("L")}L${r.reverse().join("L")}Z` : "";
      for (const el of ink) el.setAttribute("d", shape);
      let d = "";
      for (let j = 0; j < i; j += span) {
        const [x, y, z, w] = [left[2 * j], left[2 * j + 1], right[2 * j], right[2 * j + 1]], n = 14 / (Math.hypot(z - x, w - y) || 1);
        d += `M${(x - (z - x) * n).toFixed(1)} ${(y - (w - y) * n).toFixed(1)}L${(z + (z - x) * n).toFixed(1)} ${(w + (w - y) * n).toFixed(1)}`;
      }
      for (const el of ribs) el.setAttribute("d", d);
    });
    host.style.setProperty("--closed", closed.toFixed(3));
    return closed ? `${laid.length} strokes, one letter` : `stroke ${Math.max(1, now)} of ${laid.length}`;
  };

  let rail: { to(p: number): void } | undefined;
  let up = names[0];
  const press = choose(pick, names, (name, by) => {
    up = name;
    about.textContent = ABOUT[name];
    svg.setAttribute("aria-label", `${name}, written stroke by stroke`);
    take(WRITTEN[name], NEAR[name]);
    if (by === "hand") rail?.to(0);
  });
  press(up);
  rail = slide(host, { seconds: 3.6, start: 1, at: draw, round: () => press(names[(names.indexOf(up) + 1) % names.length]) });
}
