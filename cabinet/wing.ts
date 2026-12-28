// A beetle's hind wing: its outline, and its veins, drawn by how strong each is in red, and how thick the film between
// them in green. It is drawn from hinge to tip, left to right, over the ground the wing's own surface covers.

import { clamp } from "./shape.ts";

const WIDE = 1536, HIGH = 922;
/** What of the wing's plane the drawing covers: from the hinge out, and from its hind edge to its front. */
export const SPAN = 1.6, LOW = -0.68, TALL = 0.96;
/** How far the wing reaches, and its front and hind edges `x` of the way out. */
export const REACH = 1.5;
export const front = (x: number) => 0.07 + 0.13 * Math.sin(Math.min(1, (x / REACH) * 1.35) * Math.PI * 0.6) - 0.24 * (x / REACH) ** 3.2;
export const hind = (x: number) => -0.56 * Math.pow(Math.sin(Math.PI * Math.pow(clamp((x / REACH) * 0.97 + 0.03), 0.62)), 0.8) - 0.09 * (x / REACH);

type P = [number, number];
type Curve = P[];

const along = (points: Curve, t: number): P => {
  let p = points;
  while (p.length > 1) p = p.slice(1).map((q, k): P => [p[k][0] + (q[0] - p[k][0]) * t, p[k][1] + (q[1] - p[k][1]) * t]);
  return p[0];
};

export function wing(): OffscreenCanvas {
  const canvas = new OffscreenCanvas(WIDE, HIGH), pen = canvas.getContext("2d")!;
  pen.fillStyle = "#000";
  pen.fillRect(0, 0, WIDE, HIGH);
  // In the wing's own units, y up.
  pen.setTransform(WIDE / SPAN, 0, 0, -HIGH / TALL, 0, HIGH * (1 + LOW / TALL));
  pen.lineCap = pen.lineJoin = "round";
  const film = pen.createRadialGradient(0.2, 0, 0.05, 0.4, 0, 1.3);
  film.addColorStop(0, "#008800");
  film.addColorStop(1, "#002200");
  pen.fillStyle = film;
  pen.fillRect(0, LOW, SPAN, TALL);
  // A vein thins as it goes.
  const vein = (points: Curve, from: number, to: number) => {
    const n = points.length > 2 ? 40 : 1;
    for (let k = 0; k < n; k++) {
      pen.strokeStyle = `rgb(${Math.round(255 - 60 * (k / n))},120,0)`;
      pen.lineWidth = from + (to - from) * (k / n);
      pen.beginPath();
      pen.moveTo(...along(points, k / n));
      pen.lineTo(...along(points, (k + 1) / n));
      pen.stroke();
    }
  };
  // One that runs out to the hind edge, and meets it.
  const out = (points: Curve, x: number): Curve => [...points, [x, hind(x) + 0.008]];
  // The stiff front edge is two veins side by side, which part around a long cell before the fold and close it again.
  const fore = (x: number): P => [x, front(x) - 0.017 + 0.012 * (x / REACH)];
  const second: Curve = [[0, 0.02], [0.34, 0.1], [0.62, 0.06], [0.88, 0.06], fore(1)];
  // The long ones fan back from the hinge.
  const middle: Curve = out([[0, 0], [0.34, 0.035], [0.66, 0.02], [0.98, -0.06]], 1.3);
  const branch: Curve = out([along(middle, 0.5), [0.8, -0.05], [0.95, -0.16]], 1.08);
  const third: Curve = out([[0, -0.02], [0.3, -0.03], [0.62, -0.12]], 0.86);
  const fork: Curve = out([along(third, 0.42), [0.5, -0.14], [0.6, -0.28]], 0.65);
  const fourth: Curve = out([[0, -0.035], [0.18, -0.08], [0.36, -0.24]], 0.45);
  const last: Curve = out([[0, -0.045], [0.1, -0.12], [0.2, -0.28]], 0.23);
  for (let k = 0; k < 90; k++) vein([fore((k / 90) * REACH), fore(((k + 1) / 90) * REACH)], 0.032 - 0.027 * (k / 90), 0.032 - 0.027 * ((k + 1) / 90));
  vein(second, 0.02, 0.013);
  vein(middle, 0.02, 0.006);
  vein(branch, 0.011, 0.005);
  vein(third, 0.017, 0.006);
  vein(fork, 0.011, 0.005);
  vein(fourth, 0.014, 0.005);
  vein(last, 0.011, 0.005);
  // Short ones cross from each to the next and close the cells between them: from where on one to where on the other.
  const across: Array<[Curve, number, Curve, number]> = [
    [second, 0.52, middle, 0.44], [second, 0.86, middle, 0.63], [[fore(1.16), fore(1.17)], 0, middle, 0.84], [middle, 0.3, third, 0.34], [middle, 0.72, branch, 0.5],
    [branch, 0.36, third, 0.7], [third, 0.8, fork, 0.62], [third, 0.27, fourth, 0.36], [fork, 0.5, fourth, 0.8], [fourth, 0.5, last, 0.6],
  ];
  for (const [a, s, b, t] of across) {
    const p = along(a, s), q = along(b, t), bow = 0.1;
    vein([p, [(p[0] + q[0]) / 2 - (q[1] - p[1]) * bow, (p[1] + q[1]) / 2 + (q[0] - p[0]) * bow], q], 0.0085, 0.007);
  }
  // A thread along the hind edge holds the film.
  pen.strokeStyle = "rgb(190,110,0)";
  pen.lineWidth = 0.007;
  pen.beginPath();
  for (let k = 0; k <= 120; k++) pen.lineTo((k / 120) * REACH, hind((k / 120) * REACH) + 0.006);
  pen.stroke();
  return canvas;
}
