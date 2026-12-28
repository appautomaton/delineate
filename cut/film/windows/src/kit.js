// What the pages share: chance that is the same every time, noise, contours, smooth paths, and a shader on a canvas.

export function seed(n) {
  let a = n >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const hash = (x, y, s) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function noise(x, y, s = 0) {
  const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * f * (f * (f * 6 - 15) + 10), v = g * g * g * (g * (g * 6 - 15) + 10);
  return (hash(i, j, s) * (1 - u) + hash(i + 1, j, s) * u) * (1 - v) + (hash(i, j + 1, s) * (1 - u) + hash(i + 1, j + 1, s) * u) * v;
}
export function fbm(x, y, n = 6, s = 0, fall = 0.5) {
  let sum = 0, a = 1, all = 0;
  for (let k = 0; k < n; k++) { sum += a * noise(x, y, s + k); all += a; a *= fall; [x, y] = [x * 1.6 + y * 1.2 + 3.1, y * 1.6 - x * 1.2 + 7.7]; }
  return sum / all;
}

/** The lines where a field of w by h values passes `level`, as lists of points in cells; a closed one ends where it began. */
export function contours(field, w, h, level) {
  const next = new Map(), key = (x, y, down) => (y * w + x) * 2 + down;
  const place = (x, y, down) => { const a = field[y * w + x], b = field[down ? (y + 1) * w + x : y * w + x + 1], t = (level - a) / (b - a); return down ? [x, y + t] : [x + t, y]; };
  const at = new Map();
  for (let y = 0; y < h - 1; y++) for (let x = 0; x < w - 1; x++) {
    const a = field[y * w + x] > level, b = field[y * w + x + 1] > level, c = field[(y + 1) * w + x + 1] > level, d = field[(y + 1) * w + x] > level;
    const n = a | (b << 1) | (c << 2) | (d << 3);
    if (n === 0 || n === 15) continue;
    const T = [x, y, 0], R = [x + 1, y, 1], B = [x, y + 1, 0], L = [x, y, 1];
    const go = (p, q) => { const [i, j] = [key(...p), key(...q)]; next.set(i, j); at.set(i, place(...p)); at.set(j, place(...q)); };
    ({ 1: () => go(T, L), 2: () => go(R, T), 3: () => go(R, L), 4: () => go(B, R), 5: () => (go(T, R), go(B, L)), 6: () => go(B, T), 7: () => go(B, L),
      8: () => go(L, B), 9: () => go(T, B), 10: () => (go(L, T), go(R, B)), 11: () => go(R, B), 12: () => go(L, R), 13: () => go(T, R), 14: () => go(L, T) })[n]();
  }
  const ends = new Set(next.values()), lines = [];
  const walk = (from) => { const line = [at.get(from)]; let k = from; while (next.has(k)) { const to = next.get(k); next.delete(k); line.push(at.get(to)); k = to; } lines.push(line); };
  for (const k of [...next.keys()]) if (!ends.has(k) && next.has(k)) walk(k);
  for (const k of [...next.keys()]) if (next.has(k)) walk(k);
  return lines;
}

const n2 = (v) => +v.toFixed(2);
/** An SVG path through the points, bent by Catmull and Rom's rule. */
export function curve(points, closed = false, tight = 1 / 6) {
  const p = points, n = p.length, at = (k) => (closed ? p[(k + n) % n] : p[Math.max(0, Math.min(n - 1, k))]);
  let d = `M${n2(p[0][0])} ${n2(p[0][1])}`;
  for (let k = 0; k < (closed ? n : n - 1); k++) {
    const [a, b, c, e] = [at(k - 1), at(k), at(k + 1), at(k + 2)];
    d += `C${n2(b[0] + (c[0] - a[0]) * tight)} ${n2(b[1] + (c[1] - a[1]) * tight)} ${n2(c[0] - (e[0] - b[0]) * tight)} ${n2(c[1] - (e[1] - b[1]) * tight)} ${n2(c[0])} ${n2(c[1])}`;
  }
  return d + (closed ? "Z" : "");
}
export const straight = (points, closed = false) => "M" + points.map((p) => `${n2(p[0])} ${n2(p[1])}`).join("L") + (closed ? "Z" : "");

const SVG = "http://www.w3.org/2000/svg";
/** Adds an SVG element; text goes in as the last argument. */
export function add(to, tag, set = {}, text) {
  const e = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(set)) e.setAttribute(k, v);
  if (text !== undefined) e.textContent = text;
  to.append(e);
  return e;
}

/** Draws a fragment shader over a whole canvas. `fields` are { name: { data: Float32Array, w, h } }, smooth to read, and
    `arrays` { name: [numbers in each, all of them] }. The
    shader has vec2 at (pixels from the top left) and size, and writes colour in numbers as the screen has them. */
export function shade(canvas, source, { values = {}, arrays = {}, fields = {} } = {}) {
  const gl = canvas.getContext("webgl2", { antialias: false, preserveDrawingBuffer: true, premultipliedAlpha: true });
  gl.getExtension("OES_texture_float_linear");
  const p = gl.createProgram();
  for (const [type, text] of [
    [gl.VERTEX_SHADER, "#version 300 es\nvoid main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0., 1.); }"],
    [gl.FRAGMENT_SHADER, `#version 300 es\nprecision highp float; precision highp int; precision highp sampler2D; uniform vec2 size; out vec4 colour;\n#define at vec2(gl_FragCoord.x, size.y - gl_FragCoord.y)\n${source}`],
  ]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, text);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  gl.useProgram(p);
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.uniform2f(gl.getUniformLocation(p, "size"), canvas.width, canvas.height);
  for (const [k, v] of Object.entries(values)) gl[`uniform${[].concat(v).length}fv`](gl.getUniformLocation(p, k), [].concat(v));
  for (const [k, [n, v]] of Object.entries(arrays)) gl[`uniform${n}fv`](gl.getUniformLocation(p, k), v);
  Object.entries(fields).forEach(([k, f], unit) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, f.w, f.h, 0, gl.RED, gl.FLOAT, f.data);
    for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
    gl.uniform1i(gl.getUniformLocation(p, k), unit);
  });
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}
