// The Office of North's filings: where each lies, and the pull of the letter under the paper, worked out once.
import { chance, distance, soften } from "./kit.make.js?316b76f7";
export const FILINGS = 5; // numbers to a filing: x, y, length, thickness, chance
export function filings(cover) {
    const { w, h } = cover, unit = 800 / w, far = distance(cover);
    // The letter is a magnet lying flat: its pull is strongest at its edge, and thins as it goes, near and far alike.
    const pull = new Float32Array(w * h * 2);
    for (const reach of [1, 2, 4, 8, 16, 32, 64]) {
        const a = soften(Float32Array.from(cover.cover, (v) => v / 255), w, h, reach);
        for (let y = 1; y < h - 1; y++)
            for (let x = 1; x < w - 1; x++) {
                const i = y * w + x;
                pull[i * 2] -= (a[i + 1] - a[i - 1]) / (2 * unit);
                pull[i * 2 + 1] -= (a[i + w] - a[i - w]) / (2 * unit);
            }
    }
    for (let x = 0; x < w; x++)
        for (const [to, from] of [[x, x + w], [(h - 1) * w + x, (h - 2) * w + x]])
            pull.copyWithin(to * 2, from * 2, from * 2 + 2);
    for (let y = 0; y < h; y++)
        for (const [to, from] of [[y * w, y * w + 1], [y * w + w - 1, y * w + w - 2]])
            pull.copyWithin(to * 2, from * 2, from * 2 + 2);
    const { random, between } = chance(19), out = [];
    const lay = (x, y, long, thick) => out.push(x, y, long, thick, random());
    const at = (x, y) => far[Math.min(h - 1, Math.max(0, Math.round(y / unit))) * w + Math.min(w - 1, Math.max(0, Math.round(x / unit)))];
    for (const [gap, long, thick] of [[9.2, 20, 1.55], [6.2, 13, 1.2], [5.6, 7.5, 0.95]]) {
        for (let y = -gap; y < 1000 + gap; y += gap)
            for (let x = -gap; x < 800 + gap; x += gap) {
                const px = x + between(-0.62, 0.62) * gap, py = y + between(-0.62, 0.62) * gap, d = at(px, py);
                if (d < 1.5)
                    continue;
                if (random() > 0.62 + 0.5 * Math.exp(-d / 60))
                    continue;
                lay(px, py, long * between(0.55, 1.3), thick * between(0.7, 1.35));
            }
    }
    // Thickest where it holds hardest: a bristle along the edge itself.
    for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
            const d = far[y * w + x];
            if (d > 1.5 && d < 11 && random() < 0.12)
                lay(x * unit + random() * unit, y * unit + random() * unit, between(9, 20), between(0.9, 1.5));
        }
    return { w, h, pull, filings: new Float32Array(out) };
}
