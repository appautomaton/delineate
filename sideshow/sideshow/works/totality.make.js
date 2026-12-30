// The Totality Line's corona, drawn stroke by stroke: each a thread that leaves the sun and runs out along its field, in
// to a streamer's point or away from a pole, in one flat ink, wide at the root and gone at the tip.
import { chance } from "./kit.make.js?316b76f7";
export const DISC = 158; // the sun
// The streamers: where each points (from the top, clockwise), how wide its root is, and how far it reaches, in suns.
const STREAMERS = [[0.34, 0.34, 2.5], [0.98, 0.46, 4.0], [1.64, 0.42, 3.0], [2.24, 0.36, 3.4], [3.40, 0.40, 2.4], [4.10, 0.40, 3.5], [4.74, 0.42, 3.1], [5.40, 0.46, 4.1], [6.00, 0.32, 2.3]];
const STEPS = 12;
export const POINT = 6; // numbers to a point: x, y, side x, side y, ink, how far along
export function corona() {
    const { random, between } = chance(23), out = [], order = [], TAU = Math.PI * 2;
    const turn = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
    function stroke(a, long, wide, ink) {
        // The streamer it belongs to draws it in; a stroke that belongs to none leans away from it.
        let near = STREAMERS[0], off = 9;
        for (const s of STREAMERS) {
            const d = turn(a, s[0]) / s[1];
            if (Math.abs(d) < Math.abs(off)) {
                off = d;
                near = s;
            }
        }
        const inside = Math.abs(off) < 1, reach = 1 + (near[2] - 1) * (inside ? (1 - Math.abs(off) ** 0.9 * 0.86) : 0.14) * long;
        const wave = between(-0.02, 0.02), first = out.length / POINT;
        const at = (t) => {
            const r = 0.985 + (reach - 0.985) * t, in_ = 1 - Math.exp(-(r - 1) * 1.7);
            const b = inside ? near[0] + turn(a, near[0]) * (1 - 0.42 * in_) : a + turn(a, near[0]) * 0.10 * in_;
            const c = b + wave * Math.sin(t * 5);
            return [Math.sin(c) * r * DISC, -Math.cos(c) * r * DISC];
        };
        for (let k = 0; k <= STEPS; k++) {
            const t = (k / STEPS) ** 1.2, [x, y] = at(t), [x2, y2] = at(t + 0.01), l = Math.hypot(x2 - x, y2 - y) || 1;
            const w = (wide * (1 - t) ** 0.8 + 0.35) * 0.5;
            for (const side of [1, -1])
                out.push(x, y, (-(y2 - y) / l) * w * side, ((x2 - x) / l) * w * side, ink, t);
            if (k)
                order.push(first + k * 2 - 2, first + k * 2 - 1, first + k * 2, first + k * 2, first + k * 2 - 1, first + k * 2 + 1);
        }
    }
    // Furthest first, in the deepest ink; then lighter, shorter and finer over them.
    for (const [n, lo, hi, w0, w1, ink] of [[520, 0.70, 1.08, 4, 9, 0], [560, 0.50, 0.96, 2.4, 6.4, 1], [620, 0.30, 0.86, 1.6, 5, 2], [560, 0.10, 0.40, 2.2, 5.6, 3], [240, 0.42, 0.98, 0.8, 2, 3]]) {
        for (let k = 0; k < n; k++)
            stroke(((k + between(-0.5, 0.5)) / n) * TAU, between(lo, hi) * (random() < 0.08 ? 1.12 : 1), between(w0, w1), ink);
    }
    return { points: new Float32Array(out), order: new Uint32Array(order) };
}
