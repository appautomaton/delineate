/**
 * A variable letter as the solid it is: every weight it has, stacked in depth, the lightest in
 * front. The letter on the page is the face left where a blade stands in that stack; matter
 * lighter than the cut is gone, and what flares out behind it is the weight still to come.
 *
 * The walls are lofted straight from the drawing. Every weight of a glyph has the same points in
 * the same order, so the same point at two weights is one edge of the solid and nothing has to be
 * matched. The face is filled by winding in the stencil buffer, as a font renderer fills it, so
 * overlapping strokes need no union.
 *
 * One canvas, one frame at a time: a frame is drawn when something has changed or is still
 * settling, and never otherwise.
 */

import type { CubicContour, CubicSegment, Point } from '../sfnt/types.ts';

/** One weight of one letter. */
export interface Slice {
  contours: CubicContour[];
  advance: number;
}

/** Where a letter stands on the canvas, in CSS pixels: the middle of its advance, its baseline, and an em. */
export interface Stand {
  x: number;
  y: number;
  em: number;
}

export type Rgb = [number, number, number];

export interface Inks {
  ground: Rgb;
  shade: Rgb;
  /** Per letter: its cut face, and its walls from light to dark. */
  letters: { face: Rgb; lit: Rgb; dim: Rgb; line: Rgb }[];
}

/** Straight spans need two samples; a curve this many. */
const CURVE = 24;
/** Shares of an em: the depth from the lightest weight to the heaviest, and the foot below it. */
const DEPTH = 0.4;
const FOOT = 0.06;
/** Lines drawn round the walls: one to every eighth of the way, fifty of weight in the pair. */
const LINES = 8;
/** The eye's distance from the page, in CSS pixels. */
const EYE = 2600;

const WALL_VS = `#version 300 es
layout(location=0) in vec3 p; // x, y in units of an em; depth 0…1 through the weights, past 1 the foot
layout(location=1) in vec3 n;
uniform vec4 uStand; // x, y, em, rise
uniform vec2 uView;
uniform mat3 uTurn;
uniform vec3 uLight;
uniform float uCast; // 1: flat on the ground, as the light throws it
out vec3 vN;
out float vD;
const float DEPTH = ${DEPTH.toFixed(3)};
const float FOOT = ${FOOT.toFixed(3)};
void main() {
  float z = p.z <= 1.0 ? -p.z * DEPTH : -DEPTH - (p.z - 1.0) * FOOT;
  float back = -DEPTH - FOOT;
  z = back + (z - back) * uStand.w;
  vec3 q = vec3(p.xy, z);
  if (uCast > 0.5) q = vec3(q.xy - uLight.xy / uLight.z * (z - back), back);
  // Turned about the middle of a capital, so the letter leans without walking off its line.
  vec3 pivot = vec3(0.0, 0.35, -DEPTH * 0.5);
  q = uTurn * (q - pivot) + pivot;
  vec3 w = vec3(uStand.x + q.x * uStand.z, uStand.y - q.y * uStand.z, q.z * uStand.z);
  float eye = ${EYE.toFixed(1)};
  vec2 c = (w.xy - uView * 0.5) / (uView * 0.5);
  float depth = eye - w.z;
  gl_Position = vec4(c.x * eye, -c.y * eye, (depth - eye) * 0.9 , depth);
  vN = uTurn * n;
  vD = p.z;
}`;

const WALL_FS = `#version 300 es
precision highp float;
in vec3 vN;
in float vD;
uniform vec3 uLight;
uniform vec3 uLit;
uniform vec3 uDim;
uniform vec3 uLine;
uniform float uSteps;
uniform float uCast;
uniform vec3 uShade;
out vec4 o;
void main() {
  if (uCast > 0.5) { o = vec4(uShade, 1.0); return; }
  float k = clamp(dot(normalize(vN), uLight), -1.0, 1.0) * 0.5 + 0.5;
  vec3 c = mix(uDim, uLit, smoothstep(0.12, 0.92, k));
  // Lines at even weights: how far apart they lie is how fast the stroke gathers.
  float s = vD * uSteps;
  float at = abs(fract(s - 0.5) - 0.5) / max(fwidth(s), 1e-5);
  float line = 1.0 - smoothstep(0.35, 1.25, at);
  // Where a wall is seen edge on the lines close up: let them grey together instead of flickering.
  line = mix(line, 0.45, smoothstep(0.25, 0.55, fwidth(s)));
  o = vec4(mix(c, uLine, line * step(vD, 1.001)), 1.0);
}`;

const FLAT_FS = `#version 300 es
precision highp float;
in vec3 vN;
in float vD;
uniform vec3 uShade;
out vec4 o;
void main() { o = vec4(uShade, 1.0); }`;

function program(gl: WebGL2RenderingContext, vs: string, fs: string) {
  const p = gl.createProgram()!;
  for (const [kind, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
    const s = gl.createShader(kind)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? 'the shader did not link');
  const at = new Map<string, WebGLUniformLocation | null>();
  return { p, u: (name: string) => (at.has(name) ? at.get(name)! : (at.set(name, gl.getUniformLocation(p, name)), at.get(name)!)) };
}

/** The columns of a letter: which samples of its outline join into walls, and which into faces. */
interface Mould {
  columns: number;
  rows: number;
  /** x, y, tx, ty for every column of every row. */
  points: Float32Array;
  wallVao: WebGLVertexArrayObject;
  wallBuf: WebGLBuffer;
  topVao: WebGLVertexArrayObject;
  topBuf: WebGLBuffer;
  bandIndex: WebGLBuffer;
  /** Indices in one band of walls, and in the fan that fills a face. */
  band: number;
  fanVao: WebGLVertexArrayObject;
  fanIndex: WebGLBuffer;
  fan: number;
  top: Float32Array;
  box: [number, number, number, number];
}

function sample(seg: CubicSegment, from: Point, t: number, out: Float32Array, o: number, ox: number): void {
  const u = 1 - t;
  if (seg.type === 'line') {
    out[o] = (from.x * u + seg.to.x * t - ox) / 1000;
    out[o + 1] = (from.y * u + seg.to.y * t) / 1000;
    out[o + 2] = seg.to.x - from.x;
    out[o + 3] = seg.to.y - from.y;
    return;
  }
  const { c1, c2, to } = seg;
  const a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
  out[o] = (a * from.x + b * c1.x + c * c2.x + d * to.x - ox) / 1000;
  out[o + 1] = (a * from.y + b * c1.y + c * c2.y + d * to.y) / 1000;
  const e = Math.min(1 - 1e-3, Math.max(1e-3, t)), v = 1 - e;
  out[o + 2] = v * v * (c1.x - from.x) + 2 * v * e * (c2.x - c1.x) + e * e * (to.x - c2.x);
  out[o + 3] = v * v * (c1.y - from.y) + 2 * v * e * (c2.y - c1.y) + e * e * (to.y - c2.y);
}

const STRIDE = 24;

/** A value moving to where it is wanted, critically damped, and there once it is within `close`. */
interface Spring { at: number; want: number; v: number; rate: number; close: number }
const spring = (at: number, rate: number, close = 2e-4): Spring => ({ at, want: at, v: 0, rate, close });

export interface Solid {
  /** The letters, each at `rows` weights evenly from the lightest to the heaviest. */
  shape(letters: Slice[][], fresh: boolean): void;
  /** Moves the letters to where they should stand, at once or by gliding there. */
  stand(stands: Stand[], now: boolean): void;
  ink(inks: Inks): void;
  /** Where the blade stands, 0 at the lightest weight to 1 at the heaviest. */
  cut(at: number, now?: boolean): void;
  /** Where the light comes from: -1…1 across and up the canvas. */
  light(x: number, y: number): void;
  resize(): void;
  /** Whether anyone can see it: an unseen solid is not drawn. */
  watch(seen: boolean): void;
  /** Whether it goes where it is asked at once, for a reader who wants no motion. */
  still(quiet: boolean): void;
}

export function createSolid(canvas: HTMLCanvasElement): Solid | null {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: true, stencil: true, depth: true, powerPreference: 'low-power' });
  if (!gl) return null;
  const wall = program(gl, WALL_VS, WALL_FS);
  const flat = program(gl, WALL_VS, FLAT_FS);
  const quadVao = gl.createVertexArray()!;
  const quadBuf = gl.createBuffer()!;
  gl.bindVertexArray(quadVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, STRIDE, 0);

  let moulds: Mould[] = [];
  let stands: { x: Spring; y: Spring; em: Spring }[] = [];
  let inks: Inks | null = null;
  let quiet = false;
  let watched = true;

  const blade = spring(0.25, 26);
  const lx = spring(-0.5, 9);
  const ly = spring(0.62, 9);
  const rise = spring(0, 11);
  const settling = [blade, lx, ly, rise];
  let due = 0;
  let last = 0;

  const ask = () => { if (watched) due ||= requestAnimationFrame(frame); };

  function frame(now: number): void {
    due = 0;
    const dt = last ? Math.min(0.032, (now - last) / 1000) : 1 / 60;
    let moving = false;
    for (const s of [...settling, ...stands.flatMap((p) => [p.x, p.y, p.em])]) {
      const x = s.at - s.want;
      if (quiet || (Math.abs(x) < s.close && Math.abs(s.v) < s.close * 10)) { s.at = s.want; s.v = 0; continue; }
      const k = Math.exp(-s.rate * dt);
      const c = s.v + s.rate * x;
      s.at = s.want + (x + c * dt) * k;
      s.v = (s.v - s.rate * c * dt) * k;
      moving = true;
    }
    draw();
    last = moving ? now : 0;
    if (moving) ask();
  }

  function build(letter: Slice[]): Mould {
    const rows = letter.length;
    const spans: { contour: number; segment: number; n: number }[] = [];
    letter[0].contours.forEach((c, i) => c.segments.forEach((s, j) => {
      // A sharp corner is a round one of no radius: a span with no length at any weight has no wall.
      const long = letter.some((slice) => {
        const seg = slice.contours[i].segments;
        const from = j ? seg[j - 1].to : slice.contours[i].start;
        return Math.hypot(seg[j].to.x - from.x, seg[j].to.y - from.y) > 0.6;
      });
      if (long) spans.push({ contour: i, segment: j, n: s.type === 'line' ? 2 : CURVE });
    }));
    const columns = spans.reduce((n, s) => n + s.n, 0);
    const points = new Float32Array(columns * rows * 4);
    letter.forEach((slice, r) => {
      let o = r * columns * 4;
      for (const { contour, segment, n } of spans) {
        const c = slice.contours[contour];
        const from = segment ? c.segments[segment - 1].to : c.start;
        for (let k = 0; k < n; k++, o += 4) sample(c.segments[segment], from, k / (n - 1), points, o, slice.advance / 2);
      }
    });
    const band: number[] = [];
    const fan: number[] = [];
    let at = 0;
    let first = 0;
    let of = -1;
    for (const { contour, n } of spans) {
      if (contour !== of) { of = contour; first = at; }
      for (let k = 0; k < n - 1; k++) {
        const a = at + k, b = a + 1;
        band.push(a, b, a + columns, b, b + columns, a + columns);
        if (a !== first) fan.push(first, a, b);
      }
      // The next span starts where this one ends, so the fan needs nothing between them.
      at += n;
    }
    const bands = rows; // the last one is the foot
    const index = new Uint32Array(band.length * bands);
    for (let r = 0; r < bands; r++) for (let i = 0; i < band.length; i++) index[r * band.length + i] = band[i] + r * columns;

    const mesh = new Float32Array(columns * (rows + 1) * 6);
    const box: [number, number, number, number] = [1e9, 1e9, -1e9, -1e9];
    for (let r = 0; r <= rows; r++) for (let c = 0; c < columns; c++) vertex(points, columns, rows, Math.min(r, rows - 1), c, r <= rows - 1 ? r / (rows - 1) : 2, mesh, (r * columns + c) * 6, r >= rows - 1 && r === rows, box);

    const vao = (buf: WebGLBuffer, idx: WebGLBuffer) => {
      const v = gl!.createVertexArray()!;
      gl!.bindVertexArray(v);
      gl!.bindBuffer(gl!.ARRAY_BUFFER, buf);
      gl!.enableVertexAttribArray(0);
      gl!.vertexAttribPointer(0, 3, gl!.FLOAT, false, STRIDE, 0);
      gl!.enableVertexAttribArray(1);
      gl!.vertexAttribPointer(1, 3, gl!.FLOAT, false, STRIDE, 12);
      gl!.bindBuffer(gl!.ELEMENT_ARRAY_BUFFER, idx);
      return v;
    };
    gl!.bindVertexArray(null);
    const wallBuf = gl!.createBuffer()!;
    gl!.bindBuffer(gl!.ARRAY_BUFFER, wallBuf);
    gl!.bufferData(gl!.ARRAY_BUFFER, mesh, gl!.STATIC_DRAW);
    const top = new Float32Array(columns * 2 * 6);
    const topBuf = gl!.createBuffer()!;
    gl!.bindBuffer(gl!.ARRAY_BUFFER, topBuf);
    gl!.bufferData(gl!.ARRAY_BUFFER, top, gl!.DYNAMIC_DRAW);
    const bandIndex = gl!.createBuffer()!;
    gl!.bindBuffer(gl!.ELEMENT_ARRAY_BUFFER, bandIndex);
    gl!.bufferData(gl!.ELEMENT_ARRAY_BUFFER, index, gl!.STATIC_DRAW);
    const fanIndex = gl!.createBuffer()!;
    gl!.bindBuffer(gl!.ELEMENT_ARRAY_BUFFER, fanIndex);
    gl!.bufferData(gl!.ELEMENT_ARRAY_BUFFER, new Uint32Array(fan), gl!.STATIC_DRAW);
    const m: Mould = { columns, rows, points, wallBuf, topBuf, bandIndex, fanIndex, band: band.length, fan: fan.length, top, box, wallVao: vao(wallBuf, bandIndex), topVao: vao(topBuf, bandIndex), fanVao: vao(topBuf, fanIndex) };
    gl!.bindVertexArray(null);
    return m;
  }

  /** One point of the solid, with its normal from the outline's direction and the wall's slope. */
  function vertex(P: Float32Array, columns: number, rows: number, row: number, c: number, d: number, out: Float32Array, o: number, foot: boolean, box?: number[]): void {
    const r0 = Math.min(rows - 1, Math.floor(row)), r1 = Math.min(rows - 1, r0 + 1), f = row - r0;
    const a = (r0 * columns + c) * 4, b = (r1 * columns + c) * 4;
    const mix = (k: number) => P[a + k] + (P[b + k] - P[a + k]) * f;
    const x = mix(0), y = mix(1), tx = mix(2), ty = mix(3);
    const lo = (Math.max(0, r0 - (f ? 0 : 1)) * columns + c) * 4, hi = (r1 * columns + c) * 4;
    const span = (hi - lo) / 4 / columns / (rows - 1);
    const sx = foot || !span ? 0 : (P[hi] - P[lo]) / span, sy = foot || !span ? 0 : (P[hi + 1] - P[lo + 1]) / span;
    // Ink lies to the right of travel, so the wall looks left; its slope gives it a share towards the eye.
    const l = Math.hypot(tx, ty) || 1;
    let nx = -ty / l, ny = tx / l;
    let nz = foot ? 0 : (nx * sx + ny * sy) / DEPTH;
    const m = Math.hypot(nx, ny, nz);
    out[o] = x; out[o + 1] = y; out[o + 2] = d;
    out[o + 3] = nx / m; out[o + 4] = ny / m; out[o + 5] = nz / m;
    if (box) { box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], y); box[2] = Math.max(box[2], x); box[3] = Math.max(box[3], y); }
  }

  const turn = new Float32Array(9);
  function draw(): void {
    if (!inks || !stands.length) return;
    const dpr = canvas.width / canvas.clientWidth;
    const w = canvas.width / dpr, h = canvas.height / dpr;
    gl!.viewport(0, 0, canvas.width, canvas.height);
    gl!.clearColor(...inks.ground, 1);
    gl!.stencilMask(0xff);
    gl!.clear(gl!.COLOR_BUFFER_BIT | gl!.DEPTH_BUFFER_BIT | gl!.STENCIL_BUFFER_BIT);

    // The page stays square to the reader; the letter leans a few degrees with the light.
    const ry = lx.at * 0.2, rx = ly.at * -0.16;
    const [cy, sy, cx, sx] = [Math.cos(ry), Math.sin(ry), Math.cos(rx), Math.sin(rx)];
    turn.set([cy, sx * sy, -cx * sy, 0, cx, sx, sy, -sx * cy, cx * cy]);
    const L = [lx.at * 0.9, ly.at * 0.9, 0.85];
    const len = Math.hypot(...L);

    for (const prog of [wall, flat]) {
      gl!.useProgram(prog.p);
      gl!.uniform2f(prog.u('uView'), w, h);
      gl!.uniformMatrix3fv(prog.u('uTurn'), false, turn);
      gl!.uniform3f(prog.u('uLight'), L[0] / len, L[1] / len, L[2] / len);
    }

    const n = Math.min(moulds.length, stands.length);
    for (let i = 0; i < n; i++) cutTop(moulds[i]);
    for (const cast of [1, 0]) for (let i = 0; i < n; i++) letter(moulds[i], { x: stands[i].x.at, y: stands[i].y.at, em: stands[i].em.at }, inks.letters[i], cast);
  }

  /** The row where the blade stands, and the band of wall from it to the next weight. */
  function cutTop(m: Mould): void {
    const row = blade.at * (m.rows - 1);
    const next = Math.min(m.rows - 1, Math.floor(row) + 1);
    for (let c = 0; c < m.columns; c++) {
      vertex(m.points, m.columns, m.rows, row, c, blade.at, m.top, c * 6, false);
      vertex(m.points, m.columns, m.rows, next, c, next / (m.rows - 1), m.top, (m.columns + c) * 6, false);
    }
    gl!.bindBuffer(gl!.ARRAY_BUFFER, m.topBuf);
    gl!.bufferSubData(gl!.ARRAY_BUFFER, 0, m.top);
  }

  function letter(m: Mould, s: Stand, ink: Inks['letters'][number], cast: number): void {
    const g = gl!;
    const next = Math.min(m.rows - 1, Math.floor(blade.at * (m.rows - 1)) + 1);
    g.useProgram(wall.p);
    g.uniform4f(wall.u('uStand'), s.x, s.y, s.em, rise.at);
    g.uniform1f(wall.u('uCast'), cast);
    g.uniform1f(wall.u('uSteps'), LINES);
    g.uniform3f(wall.u('uShade'), ...inks!.shade);
    g.uniform3f(wall.u('uLit'), ...ink.lit);
    g.uniform3f(wall.u('uDim'), ...ink.dim);
    g.uniform3f(wall.u('uLine'), ...ink.line);
    if (cast) g.disable(g.DEPTH_TEST);
    else { g.enable(g.DEPTH_TEST); g.depthFunc(g.LEQUAL); }
    g.disable(g.STENCIL_TEST);
    g.bindVertexArray(m.wallVao);
    g.drawElements(g.TRIANGLES, m.band * (m.rows - next), g.UNSIGNED_INT, m.band * next * 4);
    g.bindVertexArray(m.topVao);
    g.drawElements(g.TRIANGLES, m.band, g.UNSIGNED_INT, 0);

    // The face: count the outline's turns round every pixel, then paint where they do not cancel.
    g.useProgram(flat.p);
    g.uniform4f(flat.u('uStand'), s.x, s.y, s.em, rise.at);
    g.uniform1f(flat.u('uCast'), cast);
    g.uniform3f(flat.u('uShade'), ...(cast ? inks!.shade : ink.face));
    g.disable(g.DEPTH_TEST);
    g.enable(g.STENCIL_TEST);
    g.colorMask(false, false, false, false);
    g.stencilFunc(g.ALWAYS, 0, 0xff);
    g.stencilOpSeparate(g.FRONT, g.KEEP, g.KEEP, g.INCR_WRAP);
    g.stencilOpSeparate(g.BACK, g.KEEP, g.KEEP, g.DECR_WRAP);
    g.bindVertexArray(m.fanVao);
    g.drawElements(g.TRIANGLES, m.fan, g.UNSIGNED_INT, 0);
    g.colorMask(true, true, true, true);
    g.stencilFunc(g.NOTEQUAL, 0, 0xff);
    g.stencilOp(g.ZERO, g.ZERO, g.ZERO);
    const [x0, y0, x1, y1] = m.box;
    const e = 0.02;
    const q = new Float32Array(24);
    [[x0 - e, y0 - e], [x1 + e, y0 - e], [x0 - e, y1 + e], [x1 + e, y1 + e]].forEach(([x, y], k) => q.set([x, y, blade.at], k * 6));
    g.bindVertexArray(quadVao);
    g.bindBuffer(g.ARRAY_BUFFER, quadBuf);
    g.bufferData(g.ARRAY_BUFFER, q, g.DYNAMIC_DRAW);
    g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
    g.disable(g.STENCIL_TEST);
    g.bindVertexArray(null);
  }

  return {
    shape(letters, fresh) {
      for (const m of moulds) {
        for (const v of [m.wallVao, m.topVao, m.fanVao]) gl.deleteVertexArray(v);
        for (const b of [m.wallBuf, m.topBuf, m.bandIndex, m.fanIndex]) gl.deleteBuffer(b);
      }
      moulds = letters.map(build);
      if (fresh) { rise.at = quiet ? 1 : 0.12; rise.v = 0; rise.want = 1; }
      ask();
    },
    stand(next, now) {
      if (now || next.length !== stands.length) stands = next.map((s) => ({ x: spring(s.x, 12, 0.05), y: spring(s.y, 12, 0.05), em: spring(s.em, 12, 0.05) }));
      else next.forEach((s, i) => { stands[i].x.want = s.x; stands[i].y.want = s.y; stands[i].em.want = s.em; });
      ask();
    },
    ink(next) { inks = next; ask(); },
    cut(at, now) { blade.want = at; if (now) { blade.at = at; blade.v = 0; } ask(); },
    light(x, y) { lx.want = x; ly.want = y; ask(); },
    resize() {
      const dpr = Math.min(2, devicePixelRatio || 1);
      const w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      ask();
    },
    watch(seen) { watched = seen; last = 0; ask(); },
    still(q) { quiet = q; ask(); },
  };
}
