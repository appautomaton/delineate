// Colour, kept as light: every colour in Zoom is linear RGB, so that two lights add as light does and a lamp can be
// brighter than the paper. Pigments are named in hex, as a palette is, and mixed in OKLab, as an eye mixes them.
const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const named = new Map();
/** A pigment by its hex. */
export function ink(hex) {
    let c = named.get(hex);
    if (!c) {
        const n = parseInt(hex.slice(1), 16);
        c = [toLinear((n >> 16) / 255), toLinear(((n >> 8) & 255) / 255), toLinear((n & 255) / 255)];
        named.set(hex, c);
    }
    return c;
}
export const clamp = (x, lo = 0, hi = 1) => (x < lo ? lo : x > hi ? hi : x);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => {
    const t = clamp((x - a) / (b - a));
    return t * t * (3 - 2 * t);
};
export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const times = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const under = (pigment, light) => [pigment[0] * light[0], pigment[1] * light[1], pigment[2] * light[2]];
/** Two lights, or two depths of air, in proportion. */
export const fade = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
function lab([r, g, b]) {
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return [
        0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
        1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
        0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
    ];
}
function unlab([L, a, b]) {
    const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
    return [
        Math.max(0, 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
        Math.max(0, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
        Math.max(0, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
    ];
}
/** Two pigments stirred together. */
export const stir = (a, b, t) => (t <= 0 ? a : t >= 1 ? b : unlab(fade(lab(a), lab(b), t)));
/** A run of pigments, each at its place from 0 to 1, stirred where it falls between two. */
export function run(...stops) {
    return (t) => {
        let i = 1;
        while (i < stops.length - 1 && t > stops[i][0])
            i++;
        const [a, b] = [stops[i - 1], stops[i]];
        return stir(a[1], b[1], smooth(a[0], b[0], t) * 0.5 + clamp((t - a[0]) / (b[0] - a[0])) * 0.5);
    };
}
/** A pigment a hand could have mixed instead: a little lighter or darker, warmer or cooler. */
export function vary(c, value, warmth) {
    const k = 1 + value;
    return [c[0] * k * (1 + warmth), c[1] * k * (1 + warmth * 0.12), c[2] * k * (1 - warmth)];
}
