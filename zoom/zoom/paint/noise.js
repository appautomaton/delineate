// Chance with a memory: the same seed always paints the same picture.
export function rng(seed) {
    let s = (seed * 2654435761) >>> 0 || 1;
    const next = () => {
        s = (s + 0x6d2b79f5) >>> 0;
        let t = s;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    return Object.assign(next, {
        between: (a, b) => a + (b - a) * next(),
        normal: () => (next() + next() + next() + next() - 2) * 1.2,
        chance: (p) => next() < p,
        pick: (from) => from[Math.min(from.length - 1, Math.floor(next() * from.length))],
    });
}
function lattice(ix, iy) {
    let h = Math.imul(ix, 374761393) + Math.imul(iy, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
/** Smooth noise from 0 to 1. */
export function noise(x, y) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    let fx = x - ix;
    let fy = y - iy;
    fx = fx * fx * fx * (fx * (fx * 6 - 15) + 10);
    fy = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
    const a = lattice(ix, iy);
    const b = lattice(ix + 1, iy);
    const c = lattice(ix, iy + 1);
    const d = lattice(ix + 1, iy + 1);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
/** Noise over noise, each half the size of the last. From 0 to 1, mostly near the middle. */
export function fbm(x, y, octaves = 4) {
    let sum = 0;
    let amp = 0.5;
    let all = 0;
    for (let i = 0; i < octaves; i++) {
        sum += noise(x, y) * amp;
        all += amp;
        amp *= 0.5;
        const nx = x * 1.62 - y * 1.18 + 17.3;
        y = x * 1.18 + y * 1.62 - 9.7;
        x = nx;
    }
    return sum / all;
}
/** Noise folded into sharp crests, for rock. */
export function crest(x, y, octaves = 4) {
    let sum = 0;
    let amp = 0.5;
    let all = 0;
    let last = 1;
    for (let i = 0; i < octaves; i++) {
        const n = (1 - Math.abs(noise(x, y) * 2 - 1)) ** 2;
        sum += n * amp * last;
        all += amp;
        last = clamp01(n * 1.6);
        amp *= 0.5;
        const nx = x * 1.62 - y * 1.18 + 31.7;
        y = x * 1.18 + y * 1.62 - 4.1;
        x = nx;
    }
    return sum / all;
}
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
