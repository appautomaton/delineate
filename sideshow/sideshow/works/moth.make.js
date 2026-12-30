// The Moth Post's carrier, scale by scale. A moth's wing is a roof of scales, each of one colour, and its picture is
// whatever they add up to; so it is here. The picture is a postal one: the eyes on the wings are postmarks, and the
// wavy lines that cross them are the lines that cancel a stamp.
import { chance, fbm, hex, noise, soften } from "./kit.make.js?316b76f7";
export const EACH = 32; // bytes to a scale
export const SHADE = { w: 400, h: 300, top: -290, unit: 2 }; // the moth's shadow, flat, about its middle
const EYE = { x: 197, y: -92, r: 52 }; // the postmark on a forewing
export const MARK = 256; // the postmarks' lettering: two sheets of MARK square, side by side
const FORE = [[6, -18], [40, -50], [104, -106], [184, -162], [262, -204], [326, -226], [352, -218], [350, -190], [330, -146], [317, -98], [308, -44], [290, 8], [262, 46], [232, 58], [170, 44], [104, 28], [44, 14], [8, 6]];
const HIND = [[4, -4], [50, -6], [120, 4], [196, 22], [250, 52], [280, 100], [284, 152], [262, 206], [226, 246], [188, 276], [158, 268], [128, 252], [92, 222], [58, 172], [30, 112], [10, 54]];
const INK = {
    umber: "#4a2430", wine: "#64162f", rose: "#c9566a", pink: "#e88d92", salmon: "#f0ae98", shell: "#f7d6bb", cream: "#fbecd0",
    gold: "#cf9a3a", olive: "#8b7c3e", night: "#170d18", sky: "#a9cfe0", white: "#fffaf0", plum: "#8d3c6b", lilac: "#c9a2c6",
};
const TONES = Object.fromEntries(Object.entries(INK).map(([k, v]) => [k, hex(v)]));
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const step = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const line = (v, at, half, soft = half * 0.6) => 1 - step(half, half + soft, Math.abs(v - at));
// A closed curve through the points given.
function curve(points, each = 14) {
    const n = points.length, out = [];
    for (let k = 0; k < n; k++) {
        const [a, b, c, d] = [-1, 0, 1, 2].map((i) => points[(k + i + n) % n]);
        for (let i = 0; i < each; i++) {
            const t = i / each, f = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3);
            out.push([f(0), f(1)]);
        }
    }
    return out;
}
function wing(points, root, from, to) {
    const edge = curve(points), N = 900, table = new Float32Array(N + 1);
    for (let k = 0; k <= N; k++) {
        const a = from + ((to - from) * k) / N, dx = Math.cos(a), dy = Math.sin(a);
        let far = 0;
        for (let i = 0; i < edge.length; i++) {
            const [x1, y1] = edge[i], [x2, y2] = edge[(i + 1) % edge.length], ex = x2 - x1, ey = y2 - y1, den = dx * ey - dy * ex;
            if (Math.abs(den) < 1e-9)
                continue;
            const t = ((x1 - root[0]) * ey - (y1 - root[1]) * ex) / den, s = ((x1 - root[0]) * dy - (y1 - root[1]) * dx) / den;
            if (t > 0 && s >= 0 && s <= 1)
                far = Math.max(far, t);
        }
        table[k] = far;
    }
    soften(table, N + 1, 1, 3, 2);
    return { edge, root, from, to, reach: (a) => { const f = ((a - from) / (to - from)) * N, i = Math.max(0, Math.min(N - 1, Math.floor(f))); return table[i] + (table[i + 1] - table[i]) * Math.max(0, Math.min(1, f - i)); } };
}
export function moth(mark) {
    const { random, between } = chance(5);
    const fore = wing(FORE, [2, -4], -0.66, 0.26), hind = wing(HIND, [0, 0], -0.10, 1.42);
    const bytes = [];
    let count = 0, sheet = new ArrayBuffer(EACH * 4096), view = new DataView(sheet), at = 0;
    // One scale, or one hair: where, which way it lies, how long and wide, how far out it is, its colour and its lean.
    function lay(x, y, angle, long, wide, out, tone, shine, lean, part, hair) {
        if (at === sheet.byteLength) {
            bytes.push(sheet);
            sheet = new ArrayBuffer(EACH * 4096);
            view = new DataView(sheet);
            at = 0;
        }
        [x, y, angle, long, wide, out].forEach((v, k) => view.setFloat32(at + k * 4, v, true));
        tone.forEach((v, k) => view.setUint8(at + 24 + k, Math.max(0, Math.min(255, v))));
        view.setUint8(at + 27, shine * 255);
        view.setInt8(at + 28, Math.max(-1, Math.min(1, lean[0])) * 127);
        view.setInt8(at + 29, Math.max(-1, Math.min(1, lean[1])) * 127);
        view.setInt8(at + 30, part);
        view.setInt8(at + 31, hair);
        at += EACH;
        count++;
    }
    // An eye: rings of night, gold and rose about a dark pupil that has caught a window.
    function eye(c, dx, dy, r, side, sheetOf) {
        const d = Math.hypot(dx, dy) / r;
        if (d > 1.16)
            return [c, 0];
        const T = TONES, wob = d + 0.012 * Math.sin(Math.atan2(dy, dx) * 9);
        let t = mix(c, T.shell, step(1.16, 1.04, d) * 0.7);
        t = mix(t, T.wine, line(wob, 1.0, 0.035));
        if (sheetOf >= 0) {
            t = mix(t, T.cream, step(0.985, 0.965, wob));
            // Its lettering, read the right way round on both wings.
            const u = Math.floor(((dx * side) / (r * 2.2) + 0.5) * MARK), v = Math.floor((dy / (r * 2.2) + 0.5) * MARK);
            if (d < 1 && u >= 0 && u < MARK && v >= 0 && v < MARK)
                t = mix(t, T.night, step(90, 170, mark[v * MARK * 2 + sheetOf * MARK + u]));
            t = mix(t, T.wine, line(wob, 0.64, 0.03));
        }
        else {
            t = mix(t, T.gold, step(0.965, 0.93, wob));
            t = mix(t, T.rose, step(0.80, 0.74, wob) * 0.9);
            t = mix(t, T.shell, line(wob, 0.665, 0.03));
        }
        t = mix(t, T.night, step(0.615, 0.58, wob));
        const q = Math.hypot(dx / r + 0.10 * side, dy / r + 0.10);
        t = mix(t, T.plum, step(0.60, 0.3, Math.hypot(dx / r - 0.16 * side, dy / r - 0.18)) * 0.8 * step(0.6, 0.5, d));
        t = mix(t, T.sky, step(0.45, 0.42, q) * step(0.33, 0.37, Math.hypot(dx / r - 0.02 * side, dy / r - 0.02)) * step(0.05, -0.1, (dx * side + dy) / r));
        t = mix(t, T.white, step(0.10, 0.07, Math.hypot(dx / r + 0.18 * side, dy / r + 0.20)));
        return [t, d < 1 ? 0.5 : 0];
    }
    function paint(hindwing, side, r, a, x, y) {
        const T = TONES, wander = fbm(x / 60 + 4, y / 60 + (hindwing ? 30 : 0), 3), mottle = noise(x / 7, y / 7) - 0.5;
        // The veins run out from the wing's cell; between them it is slack, and its markings swag.
        const veins = hindwing ? 8 : 9, va = a * veins + 0.35 * Math.sin(r * 3), swag = Math.abs(Math.sin(Math.PI * va)), vein = (1 - step(0.0, 0.09, Math.abs(va - Math.round(va)))) * step(0.36, 0.5, r);
        let c, shine = 0.25;
        if (!hindwing) {
            c = mix(T.umber, T.rose, step(0.04, 0.24, r + wander * 0.12));
            const inner = r + 0.018 * Math.sin(a * 17) + 0.05 * (a - 0.5) ** 2;
            c = mix(c, T.wine, line(inner, 0.318, 0.012));
            c = mix(c, T.cream, line(inner, 0.345, 0.011));
            const field = step(0.352, 0.375, inner);
            c = mix(c, mix(T.pink, T.salmon, step(0.38, 0.66, r + wander * 0.2)), field);
            c = mix(c, T.shell, field * step(0.50, 0.68, r + wander * 0.16) * 0.9);
            c = mix(c, mix(T.olive, T.umber, step(0.2, 0.9, noise(r * 40, 3))), step(0.10, 0.045, a) * step(0.98, 0.9, r)); // the leading edge
        }
        else {
            c = mix(T.wine, T.rose, step(0.06, 0.30, r + wander * 0.1));
            c = mix(c, T.pink, step(0.26, 0.5, r + wander * 0.16));
            const inner = r + 0.02 * Math.sin(a * 14 + 1);
            c = mix(c, T.wine, line(inner, 0.292, 0.011));
            c = mix(c, T.cream, line(inner, 0.318, 0.010));
            c = mix(c, T.shell, step(0.56, 0.70, r + wander * 0.14) * 0.85);
        }
        // The lines that cancel: five together, in step.
        const wave = r + 0.0125 * Math.sin(a * (hindwing ? 40 : 34) + (hindwing ? 0.6 : 0)) + 0.012 * wander;
        for (let k = 0; k < 5; k++)
            c = mix(c, k === 0 ? T.night : T.wine, line(wave, 0.688 + k * 0.031, 0.0074 - k * 0.0006, 0.003) * (0.96 - 0.06 * k));
        c = mix(c, mix(T.gold, T.olive, step(-0.12, 0.25, wander + mottle * 0.2)), step(0.838, 0.856, r));
        c = mix(c, T.night, line(r, 0.862 + 0.014 * swag, 0.010) * 0.85);
        c = mix(c, T.lilac, step(0.012, 0.004, Math.abs(r - 0.886 - 0.012 * swag)) * 0.9);
        c = mix(c, T.wine, step(0.905, 0.918, r + 0.016 * swag));
        c = mix(c, T.night, step(0.95, 0.97, r + 0.018 * (1 - swag)) * 0.7);
        c = mix(c, T.cream, step(0.968, 0.984, r)); // the fringe
        c = mix(c, r > 0.84 ? T.shell : T.wine, vein * (r > 0.84 ? 0.55 : 0.42));
        const m = hindwing ? { x: 158, y: 118, r: 45 } : EYE;
        let lit;
        [c, lit] = eye(c, x - m.x, y - m.y, m.r, side, hindwing ? -1 : side > 0 ? 1 : 0);
        if (!hindwing && a < 0.30 && r > 0.86 && r < 0.97)
            for (const [e, f] of [[0.10, 0.918], [0.205, 0.915]])
                c = mix(c, T.night, step(8.5, 6.5, Math.hypot((a - e) * 210, (r - f) * 330)));
        shine += lit * 0.6 + mottle * 0.3;
        const deep = 1 + 0.13 * mottle + 0.22 * wander;
        // It is not flat: it arches from root to edge, and is pleated along the veins.
        const pleat = Math.cos(Math.PI * va) * Math.sin(Math.PI * va) * 0.55 * step(0.25, 0.6, r), arch = 0.34 * (0.42 - r);
        const an = Math.atan2(y, x), lean = [Math.cos(an) * -arch - Math.sin(an) * pleat, Math.sin(an) * -arch + Math.cos(an) * pleat];
        return [c.map((v) => v * deep), Math.max(0, Math.min(1, shine)), lean];
    }
    for (const hindwing of [true, false]) {
        const w = hindwing ? hind : fore, ROW = 1.7, NEXT = 1.34;
        let far = 0;
        for (let a = w.from; a < w.to; a += 0.01)
            far = Math.max(far, w.reach(a));
        // Laid from the edge inwards, as a roof is from the eaves up, so that each row covers the feet of the one before.
        for (let d = far; d > 9; d -= ROW) {
            const off = random() * NEXT;
            for (let along = off; along < (w.to - w.from) * d; along += NEXT) {
                const angle = w.from + along / d + between(-0.25, 0.25) * (NEXT / d), R = w.reach(angle), dd = d + between(-0.8, 0.8);
                if (dd > R)
                    continue;
                const r = dd / R, a = (angle - w.from) / (w.to - w.from), x = w.root[0] + Math.cos(angle) * dd, y = w.root[1] + Math.sin(angle) * dd;
                const fringe = r > 0.974;
                for (const side of [1, -1]) {
                    const [tone, shine, lean] = paint(hindwing, side, r, a, x, y), jit = between(-9, 9);
                    const spread = hindwing ? angle : angle + 0.10 * (a - 0.5);
                    lay(x * side, y, side > 0 ? spread + between(-0.13, 0.13) : Math.PI - spread + between(-0.13, 0.13), (fringe ? between(7, 11) : between(4.1, 5.6)), fringe ? 1.3 : between(1.75, 2.35), r, [tone[0] + jit, tone[1] + jit, tone[2] + jit], shine, [lean[0] * side + between(-0.09, 0.09), lean[1] + between(-0.09, 0.09)], (hindwing ? 2 : 0) + (side > 0 ? 0 : 1), 0);
                }
            }
        }
        // Long soft hair over the roots.
        for (let k = 0; k < 900; k++) {
            const angle = between(w.from + 0.05, w.to - 0.05), d = 6 + 50 * random() ** 1.4, x = Math.cos(angle) * d, y = Math.sin(angle) * d, tone = mix(mix(TONES.umber, TONES.rose, random()), TONES.shell, random() ** 2 * 0.7);
            for (const side of [1, -1])
                lay(x * side, y, side > 0 ? angle + between(-0.2, 0.2) : Math.PI - angle + between(-0.2, 0.2), between(16, 30), between(0.9, 1.5), 0.1, tone, 0.2, [0.2 * side * random(), 0], (hindwing ? 2 : 0) + (side > 0 ? 0 : 1), 1);
        }
    }
    const strand = (x, y, angle, long, wide, tone, lean, shine = 0.2) => lay(x, y, angle, long, wide, 0, tone, shine, lean, 4, 1);
    // The feelers: a stem to each side, feathered to both sides of it.
    for (const side of [1, -1]) {
        const stem = (t) => [side * (7 + 74 * t + 10 * Math.sin(t * 2.6)), -48 - 66 * t + 34 * t * t];
        for (let k = 118; k >= 0; k--) {
            const t = k / 118, [x, y] = stem(t), [x2, y2] = stem(t + 0.01), dir = Math.atan2(y2 - y, x2 - x), long = 25 * Math.sin(Math.PI * Math.min(1, 0.10 + t * 0.9)) ** 0.7 * (1 - 0.35 * t);
            const tone = mix(TONES.gold, TONES.shell, 0.25 + 0.5 * random());
            for (const way of [1, -1])
                strand(x, y, dir + way * (1.02 - 0.35 * t) + between(-0.04, 0.04), long * between(0.92, 1.06), 1.15, mix(tone, TONES.umber, way * side > 0 ? 0.25 : 0), [0, way * -0.3]);
        }
        for (let k = 0; k < 60; k++) {
            const t = k / 60, [x, y] = stem(t), [x2, y2] = stem(t + 0.02);
            strand(x, y, Math.atan2(y2 - y, x2 - x), 4, 2.3 - 1.2 * t, TONES.umber, [0, -0.2]);
        }
    }
    // The body, furred from the tail up, each tuft over the last.
    const tuft = (cx, cy, rx, ry, n, tone, long, down = Math.PI / 2, flare = 0.9) => {
        for (let k = 0; k < n; k++) {
            const v = 1 - (k / n) * 2 + between(-0.12, 0.12), u = between(-1, 1) * Math.sqrt(Math.max(0, 1 - v * v));
            strand(cx + u * rx, cy + v * ry, down - u * flare + between(-0.16, 0.16), between(...long), between(1.1, 1.9), tone(u, v), [u * 0.85, v * 0.35], 0.25);
        }
    };
    const T = TONES;
    for (let k = 8; k >= 0; k--) {
        const t = k / 8, y = 40 + 128 * t, wide = 21 * Math.sin(Math.PI * (0.32 + 0.62 * t)) ** 0.8 + 3;
        tuft(0, y, wide, 12, 520, (u, v) => { const band = v > 0.15 ? mix(T.wine, T.night, 0.3) : mix(T.pink, T.shell, 0.55 + 0.4 * random()); return mix(band.map((c) => c * (1 - 0.34 * Math.abs(u))), T.umber, 0.12 * random()); }, [9, 15], Math.PI / 2, 0.55);
    }
    for (let k = 0; k < 220; k++)
        strand(between(-7, 7), 168 + between(-3, 4), Math.PI / 2 + between(-0.5, 0.5), between(10, 19), 1.4, mix(T.shell, T.pink, random()), [0, 0.3]);
    tuft(0, 6, 31, 40, 4200, (u, v) => { const c = v > 0.62 ? mix(T.cream, T.shell, random()) : mix(mix(T.umber, T.rose, 0.25 + 0.5 * random()), T.cream, line(Math.abs(u), 0.46, 0.05, 0.05) * 0.8 + step(-0.5, -0.8, v) * 0.6); return c.map((q) => q * (1 - 0.35 * u * u)); }, [12, 22]);
    tuft(0, -34, 26, 12, 1300, (u) => mix(T.cream, T.salmon, 0.6 * random() + 0.2 * Math.abs(u)), [10, 17], Math.PI / 2, 0.7);
    tuft(0, -46, 13, 9, 700, () => mix(T.umber, T.salmon, 0.3 + 0.6 * random()), [7, 11], Math.PI / 2, 0.8);
    bytes.push(sheet.slice(0, at));
    const scales = new Uint8Array(count * EACH);
    let to = 0;
    for (const b of bytes) {
        scales.set(new Uint8Array(b), to);
        to += b.byteLength;
    }
    // The shadow each pair of wings throws, softened: forewing and hindwing of the right side, and the body.
    const { w, h, top, unit } = SHADE, half = w / 2, shade = new Float32Array(half * h);
    const inside = (edge, x, y) => { let c = false; for (let i = 0, j = edge.length - 1; i < edge.length; j = i++) {
        const [x1, y1] = edge[i], [x2, y2] = edge[j];
        if (y1 > y !== y2 > y && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1)
            c = !c;
    } return c; };
    for (let j = 0; j < h; j++)
        for (let i = 0; i < half; i++) {
            const x = i * unit, y = top + j * unit;
            shade[j * half + i] = inside(fore.edge, x, y) || inside(hind.edge, x, y) ? 1 : 0;
        }
    soften(shade, half, h, 3);
    return { scales, count, shade, shadeW: half, shadeH: h };
}
