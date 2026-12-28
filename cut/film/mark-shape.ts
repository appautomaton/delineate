// delineate's d, from its two pieces: a bracket above on the left and, across a slanting cut, the stem with its foot. What
// they stand round is a window of 16 by 9. The shape is the mark's own and is not to be changed; what it is made of may be.
//
// Its measures are the ones it was drawn in, y upward here, leaning by 0.085.

const LEANS = 0.085;
const lean = (points: number[][]) => points.map(([x, down]) => [x - LEANS * down, -down]);
export const BRACKET = lean([[-39, -17.6], [8.4, -17.6], [8.4, 1.9], [-20, 1.9], [-20, 16.5], [-39, 24.96]]);
export const STEM = lean([[14, -41.5], [33.5, -50.2], [33.5, 40.6], [-39, 40.6], [-39, 31.09], [-16.56, 21.1], [14, 21.1]]);

const all = [...BRACKET, ...STEM], [xs, ys] = [all.map((p) => p[0]), all.map((p) => p[1])];
/** Its middle and its height. */
export const MIDDLE = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2] as const;
export const TALL = Math.max(...ys) - Math.min(...ys);
/** The middle of the window, half its height, and how far from there the bracket's farthest corner is. */
export const WINDOW = lean([[-3, 11.5]])[0] as [number, number];
export const HALF = 9.6;
export const REACH = Math.max(...BRACKET.map(([x, y]) => Math.hypot(x - WINDOW[0], y - WINDOW[1]))) + 1.2;
/** Down the middle of the stem, from its foot to its slanting top, and half its width. */
export const SPINE = lean([[23.75, 40.6], [23.75, -2.6], [23.75, -45.85]]) as [number, number][];
export const BROAD = 9.75;

const vec = (points: number[][]) => points.map(([x, y]) => `vec2(${x.toFixed(4)}, ${y.toFixed(4)})`).join(", ");
const inside = (name: string, points: number[][]) => `float ${name}(vec2 p) { const vec2 v[${points.length}] = vec2[](${vec(points)}); float d = dot(p - v[0], p - v[0]), s = -1.;
  for (int i = 0, j = ${points.length - 1}; i < ${points.length}; j = i, i++) { vec2 e = v[j] - v[i], w = p - v[i], b = w - e * clamp(dot(w, e) / dot(e, e), 0., 1.); d = min(d, dot(b, b)); bvec3 c = bvec3(p.y >= v[i].y, p.y < v[j].y, e.x * w.y > e.y * w.x); if (all(c) || all(not(c))) s = -s; }
  return s * sqrt(d); }`;
/** GLSL: how far a place, in the mark's measures, is inside a piece; less than 0 outside. */
export const PIECES = `${inside("bracket", BRACKET)}
${inside("stem", STEM)}`;
