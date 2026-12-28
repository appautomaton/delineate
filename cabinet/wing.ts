// A beetle's hind wing, by its veins: how strong each is in red, and how thick the film between them in green.
// It is drawn from hinge to tip, left to right, over the ground the wing's own surface covers.

const WIDE = 1024, HIGH = 512;
/** What of the wing's plane the drawing covers: from the hinge out, and from its hind edge to its front. */
export const SPAN = 1.6, LOW = -0.68, TALL = 0.96;

type P = [number, number];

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
  const vein = (points: P[], from: number, to: number) => {
    const n = 26, at = (t: number): P => {
      let p = points;
      while (p.length > 1) p = p.slice(1).map((q, k): P => [p[k][0] + (q[0] - p[k][0]) * t, p[k][1] + (q[1] - p[k][1]) * t]);
      return p[0];
    };
    for (let k = 0; k < n; k++) {
      pen.strokeStyle = `rgb(${Math.round(255 - 70 * (k / n))},120,0)`;
      pen.lineWidth = from + (to - from) * (k / n);
      pen.beginPath();
      pen.moveTo(...at(k / n));
      pen.lineTo(...at((k + 1) / n));
      pen.stroke();
    }
  };
  // The stiff front edge, two veins laid side by side, and the hook where the wing folds.
  vein([[0, 0.05], [0.3, 0.2], [0.72, 0.2], [0.98, 0.135]], 0.034, 0.018);
  vein([[0, 0.02], [0.32, 0.13], [0.7, 0.15], [0.98, 0.135]], 0.022, 0.014);
  vein([[0.98, 0.135], [1.02, 0.11], [0.98, 0.07], [0.9, 0.075]], 0.014, 0.01);
  vein([[0.9, 0.075], [0.8, 0.1], [0.74, 0.12], [0.68, 0.142]], 0.011, 0.009);
  vein([[0.98, 0.135], [1.2, 0.12], [1.38, 0.05], [1.5, -0.06]], 0.013, 0.004);
  // The long ones, fanning back to the hind edge.
  vein([[0, 0], [0.34, 0.04], [0.64, 0.02], [0.92, -0.06], [1.24, -0.24]], 0.021, 0.005);
  vein([[0.62, 0.012], [0.8, -0.05], [0.94, -0.16], [1.06, -0.36]], 0.011, 0.004);
  vein([[0, -0.02], [0.3, -0.03], [0.6, -0.12], [0.84, -0.46]], 0.017, 0.004);
  vein([[0.34, -0.062], [0.5, -0.14], [0.6, -0.28], [0.66, -0.52]], 0.011, 0.004);
  vein([[0, -0.035], [0.18, -0.08], [0.36, -0.24], [0.45, -0.54]], 0.014, 0.004);
  vein([[0, -0.045], [0.1, -0.12], [0.2, -0.28], [0.24, -0.46]], 0.011, 0.004);
  // And the short ones between them.
  for (const [a, b] of [[[0.5, 0.032], [0.52, -0.075]], [[0.74, -0.005], [0.72, 0.13]], [[0.3, -0.05], [0.26, -0.135]], [[0.62, -0.19], [0.71, -0.24]], [[0.9, -0.1], [0.98, -0.085]], [[0.42, -0.36], [0.56, -0.3]], [[0.2, -0.27], [0.33, -0.24]], [[1.04, 0.128], [1.03, -0.13]]] as Array<[P, P]>) {
    vein([a, [(a[0] + b[0]) / 2 + 0.02, (a[1] + b[1]) / 2], b], 0.008, 0.007);
  }
  return canvas;
}
