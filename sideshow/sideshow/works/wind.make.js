// Borrowed Wind's silk as it hangs when nobody is using it: how far each part of it stands from the wall.
import { noise } from "./kit.make.js?316b76f7";
export const SILK = { w: 512, h: 640 };
const crest = (x) => { const s = 0.5 + 0.5 * Math.sin(x); return (s ** 1.5) * 2 - 0.86; }; // folds round in front, tight behind
export function hang() {
    const { w, h } = SILK, out = new Float32Array(w * h);
    for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
            const s = x / (w - 1), t = y / (h - 1), T = Math.PI * 2;
            const sway = 0.22 * Math.sin(t * 3.4 + 0.6) + 0.10 * Math.sin(t * 7.1 + s * 4) + 0.5 * (noise(s * 2.4 + 5, t * 1.7 + 2) - 0.5);
            const big = crest(T * (3.35 * s + 0.30 * Math.sin(s * 5.2 + 0.8) + sway * 0.8) + 1.1);
            const small = crest(T * (8.2 * s + 0.4 * Math.sin(s * 9) - sway * 1.5 + 0.3 * t) + 2);
            const loose = 0.42 + 0.58 * Math.pow(t, 1.15);
            out[y * w + x] = loose * (41 * big * (0.72 + 0.5 * noise(s * 3 + 1, t * 1.3)) + 9 * small * (0.25 + 0.75 * t) * noise(s * 4 + 9, t * 2)) + 5 * (noise(s * 5, t * 4 + 7) - 0.5);
        }
    return { out };
}
