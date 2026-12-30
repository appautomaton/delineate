// The Old Bank's agate: how far every point is from the letters, as the stone laid itself down round them, and the
// colours it was laid in.
import { chance, distance, fbm, hex, noise, soften } from "./kit.make.js?316b76f7";
export const SPAN = 1200; // how much stone there is, in units, before the colours come round again
const INK = {
    night: "#081d22", petrol: "#0e4650", teal: "#1f7f83", sea: "#6db5ae", mist: "#c6e0d6", milk: "#f4ecda",
    sand: "#e9c48a", amber: "#d98a35", rust: "#b2452a", ox: "#631d20", plum: "#4b2f46", lilac: "#b7a3bd",
};
// Each age of the stone: its colours, how thick it was laid, and for how long.
const AGES = [
    { inks: ["night", "petrol", "night", "teal"], thick: [3, 11], for: 34 },
    { inks: ["milk", "mist", "milk", "sea"], thick: [1.2, 6], for: 26 },
    { inks: ["rust", "amber", "rust", "ox"], thick: [2, 9], for: 38 },
    { inks: ["milk", "sand"], thick: [1.4, 4], for: 16 },
    { inks: ["teal", "sea", "petrol", "mist"], thick: [2, 13], for: 48 },
    { inks: ["ox", "plum", "ox"], thick: [4, 12], for: 26 },
    { inks: ["lilac", "milk", "lilac", "mist"], thick: [1.4, 7], for: 34 },
    { inks: ["amber", "sand", "rust", "milk"], thick: [1.4, 8], for: 36 },
    { inks: ["petrol", "night", "teal"], thick: [5, 16], for: 44 },
    { inks: ["mist", "milk", "sea"], thick: [1.2, 5], for: 22 },
];
export function rings(cover) {
    const { w, h } = cover, unit = 800 / w;
    const far = distance(cover);
    // Stone rounds a corner as it leaves it: the further out, the softer.
    const soft = soften(soften(Float32Array.from(far), w, h, 4), w, h, 5);
    const field = new Float32Array(w * h);
    for (let y = 0, i = 0; y < h; y++) {
        for (let x = 0; x < w; x++, i++) {
            const d = far[i];
            const px = x * unit, py = y * unit, out = Math.min(1, d / 46);
            if (d <= 0) {
                const deep = Math.min(1, -d / 12);
                field[i] = Math.min(-0.001, d - deep * (7 * fbm(px / 30, py / 30 + 4, 3) + 1.6 * (noise(px / 7, py / 7 + 50) - 0.5)));
                continue;
            }
            const base = d + (soft[i] - d) * Math.min(1, d / 30);
            // Into the corners, and at the sides between the name and the pebble, the stone climbs faster, so that its bands run
            // off the page there and never close to a blot.
            const corner = Math.max(0, Math.hypot(px / 400 - 1, py / 500 - 1) - 1.1) / 0.314;
            const side = Math.max(0, Math.abs(px / 400 - 1) - 0.62) / 0.38 * Math.exp(-(((py - 752) / 92) ** 2));
            field[i] = Math.max(0.001, base + 52 * corner ** 1.6 + 54 * side ** 1.6 + out * (62 * fbm(px / 210 + 3, py / 210, 3) + 15 * fbm(px / 46, py / 46 + 9, 3)) + Math.min(1, d / 8) * 2.4 * (noise(px / 9, py / 9) - 0.5));
        }
    }
    const { between, pick, random } = chance(41);
    const size = 4096, colours = new Uint8Array(size * 4), per = SPAN / size;
    let at = 0, age = 0, left = AGES[0].for, k = 0, before = "night";
    while (at < size) {
        const { inks, thick } = AGES[age % AGES.length];
        let ink = random() < 0.24 ? pick(inks) : inks[k++ % inks.length];
        if (ink === before)
            ink = inks[k++ % inks.length];
        before = ink;
        const wide = random() < 0.42 ? between(0.7, 1.6) : between(...thick);
        const [r, g, b] = hex(INK[ink]), turn = between(-9, 9), lean = between(-0.16, 0.2);
        for (let n = Math.max(1, Math.round(wide / per)), i = 0; i < n && at < size; i++, at++) {
            const t = i / n - 0.5, lit = 1 + lean * t * Math.min(1, wide / 5);
            colours.set([r * lit + turn, g * lit + turn, b * lit + turn].map((v) => Math.max(0, Math.min(255, v))), at * 4);
            colours[at * 4 + 3] = 255 * Math.min(1, wide / 12);
        }
        if ((left -= wide) < 0) {
            age++;
            k = 0;
            left = AGES[age % AGES.length].for * between(0.7, 1.3);
        }
    }
    return { w, h, field, colours, size };
}
