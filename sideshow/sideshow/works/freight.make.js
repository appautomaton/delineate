// Slow Freight's sand: how high it lies, and how it leans. The dunes are drawn, crest by crest, and the sand falls away
// from each crest as sand does: long and hollow on the side the wind comes from, straight and steep on the side it
// drops down. The company's name is heaped among them, at the angle sand will hold.
import { distance, soften } from "./kit.make.js?316b76f7";
import { PARCELS } from "./parcels.js?316b76f7";
const HOLDS = 0.62; // how steep sand can stand
// Each crest from left to right, the wind behind it, and how high it stands along its length. They run from edge to edge,
// near enough side by side, as crests do: one that bent or ended on the page made an animal of its shadow.
const CRESTS = [
    { along: [[-90, 126], [40, 88], [170, 66], [320, 82], [480, 40], [630, 38], [760, 6], [900, -34]], high: [9, 13, 25, 21, 30, 24, 15, 10] },
    { along: [[-90, 334], [40, 300], [180, 294], [320, 312], [470, 274], [620, 280], [760, 248], [900, 206]], high: [24, 27, 20, 13, 21, 31, 25, 14] },
];
const LEE = 0.72, WINDWARD = 178;
const spline = (list, f) => {
    const i = Math.min(list.length - 2, Math.floor(f)), t = f - i, at = (k) => list[Math.max(0, Math.min(list.length - 1, k))], [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3);
};
const on = (crest, t) => { const f = Math.max(0, Math.min(1, t)) * (crest.along.length - 1); return { x: spline(crest.along.map((p) => p[0]), f), y: spline(crest.along.map((p) => p[1]), f), high: Math.max(0, spline(crest.high, f)) }; };
/** `cover` is the name alone, from `top` down, at twice the sheet's detail, so that a curve is heaped as cleanly as a line. */
export function sand(cover, top_) {
    const w = cover.w / 2, h = w * 1.25, unit = 800 / w, far = distance(cover), first = Math.round(top_ / unit), height = new Float32Array(w * h), heaps = new Float32Array(w * h), from = new Float32Array(w * h).fill(1e3), ripples = new Float32Array(w * h).fill(1);
    for (const crest of CRESTS) {
        // The nearest of a few long steps along the crest, then the nearest of many short ones about it.
        const N = 640, LONG = 16, pts = Array.from({ length: N + 1 }, (_, k) => on(crest, k / N));
        const top = Math.max(0, Math.floor((Math.min(...pts.map((p) => p.y)) - WINDWARD) / unit)), end = Math.min(h, Math.ceil((Math.max(...pts.map((p) => p.y)) + 100) / unit));
        for (let j = top; j < end; j++)
            for (let i = 0; i < w; i++) {
                const x = i * unit, y = j * unit;
                let near = 1e9, side = 1, high = 0, about = 0;
                for (let k = 0; k <= N; k += LONG) {
                    const dx = x - pts[k].x, dy = y - pts[k].y, d = dx * dx + dy * dy;
                    if (d < near) {
                        near = d;
                        about = k;
                    }
                }
                near = 1e9;
                for (let k = Math.max(0, about - LONG), last = Math.min(N, about + LONG); k < last; k++) {
                    const a = pts[k], b = pts[k + 1], ex = b.x - a.x, ey = b.y - a.y, px = x - a.x, py = y - a.y;
                    const t = Math.max(0, Math.min(1, (px * ex + py * ey) / (ex * ex + ey * ey))), dx = px - ex * t, dy = py - ey * t, d = dx * dx + dy * dy;
                    if (d < near) {
                        near = d;
                        side = ex * py - ey * px;
                        high = a.high + (b.high - a.high) * t;
                    }
                }
                const d = Math.sqrt(near), rise = side > 0 ? high - d * LEE : high * Math.max(0, 1 - d / WINDWARD) ** 1.6;
                const at = j * w + i;
                if (rise > height[at]) {
                    height[at] = rise;
                    ripples[at] = side > 0 ? 0 : 1;
                }
                from[at] = Math.min(from[at], d);
            }
    }
    for (let y = 0, i = 0; y < h; y++)
        for (let x = 0; x < w; x++, i++) {
            const px = x * unit, py = y * unit;
            height[i] += 0.6 * Math.sin(px / 88 + py / 210 + 1) * Math.sin(py / 97 - px / 260 + 2);
        }
    for (let y = 0; y < cover.h; y++)
        for (let x = 0; x < cover.w; x++)
            heaps[(first + (y >> 1)) * w + (x >> 1)] += HOLDS * Math.max(0, -far[y * cover.w + x]) * 0.25;
    // Away from its crests sand lies smooth: only a crest, and the side it drops down, keep their edges.
    const smooth_ = soften(Float32Array.from(height), w, h, 20);
    soften(height, w, h, 1, 2);
    for (let i = 0; i < height.length; i++) {
        const t = Math.max(0, Math.min(1, (from[i] - 14) / 46));
        height[i] += (smooth_[i] - height[i]) * t * t * (3 - 2 * t);
    }
    soften(heaps, w, h, 1, 2);
    // Ripples run over everything but the sides that slide: a dune's lee, and the letters.
    for (let i = 0; i < ripples.length; i++)
        if (heaps[i] > 0.05)
            ripples[i] = 0;
    soften(ripples, w, h, 1, 2);
    for (let i = 0; i < height.length; i++)
        height[i] = Math.max(height[i], height[i] * 0.4 + heaps[i]);
    const lean = new Float32Array(w * h * 2);
    for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
            const i = y * w + x, l = x ? i - 1 : i, r = x < w - 1 ? i + 1 : i, u = y ? i - w : i, b = y < h - 1 ? i + w : i;
            lean[i * 2] = (height[r] - height[l]) / ((r - l || 1) * unit);
            lean[i * 2 + 1] = (height[b] - height[u]) / (((b - u) / w || 1) * unit);
        }
    return { w, h, height, lean, ripples: Uint8Array.from(ripples, (v) => v * 255), at: Float32Array.from(PARCELS, ({ x, y }) => height[Math.round(y / unit) * w + Math.round(x / unit)]) };
}
