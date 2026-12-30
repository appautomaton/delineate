// The lake, at first light or under the moon. Mist lies on the water; across it one window is lit, and the next world
// is behind it.
//
// The sun and the moon both stand to the left, over a gap in the hills: the sun low and veiled, the moon higher. The
// day is cold: its shadows are lilac and blue-green, there is frost on whatever lies flat, and what is warm is kept for
// the sun, the window, the tree, and a fox in a boat.
import { Painter } from "../paint/brush.js?316b76f7";
import { add, fade, ink, run, stir, times } from "../paint/colour.js?316b76f7";
import { blade, branch, clamp, fir, forest, fox, hand, hills, leaves, lerp, lit, massif, mist, mixed, plus, smooth, through } from "../paint/kit.js?316b76f7";
import { fbm } from "../paint/noise.js?316b76f7";
import { cottage, WINDOW } from "./cottage.js?316b76f7";
// The far shore, and the height of the eye.
const SHORE = 560;
const LEVEL = 540;
const SUN = [498, 322];
const MOON = [452, 176];
export const LAKE = {
    id: "lake",
    line: "Across the lake, one window is lit.",
    scale: 34,
    heart: [872, 560],
    lights: [SUN, MOON],
    ground: [ink("#B7C6DA"), ink("#2B5560")],
    opening: {
        at: WINDOW.at,
        half: WINDOW.half,
        square: 14,
        liquid: 0,
        soft: [0.004, 0.004],
        clear: [14.4, 15.8, 14.4, 9.4],
        light: [[1.7, 1.36, 0.95], [2.6, 2.1, 1.5]],
        veil: [[1.5, 0.92, 0.4, 0.5], [2.6, 1.3, 0.42, 0.42]],
    },
};
const DAY_SKY = run([0, ink("#6486B4")], [0.3, ink("#93ACD0")], [0.52, ink("#BEC5E0")], [0.7, ink("#DFCBDB")], [0.86, ink("#F3CDC2")], [1, ink("#F7D6BF")]);
const NIGHT_SKY = run([0, ink("#0A1624")], [0.34, ink("#10283C")], [0.66, ink("#1C4054")], [1, ink("#33606C")]);
const near = (x, y, [cx, cy], r, flat = 1) => 1 / (1 + ((x - cx) ** 2 + ((y - cy) * flat) ** 2) / (r * r));
function sky(x, y) {
    const t = clamp((y + 330) / 880);
    const [s, m] = [near(x, y, SUN, 150, 1.5), near(x, y, MOON, 120)];
    const cool = smooth(500, 1900, x);
    let day = stir(DAY_SKY(t), ink("#B3BEDD"), cool * 0.62 * t);
    day = add(day, ink("#FFAE62"), s * 0.66);
    let night = NIGHT_SKY(t);
    night = add(night, ink("#A9CFC8"), m * 0.34);
    return [day, night];
}
// Air low over the hills and the water: what far things turn into.
const haze = (x, y) => {
    const [day, night] = sky(x, lerp(y, 500, 0.75));
    const warm = near(x, 500, [SUN[0], 500], 210);
    return [stir(fade(day, ink("#C3D1E6"), 0.62), ink("#FFD9B4"), warm * 0.8), fade(night, ink("#3E6B76"), 0.3)];
};
function paintSky(p) {
    const { rand } = p;
    p.depth = 400;
    for (let y = -760; y < 660; y += 18)
        p.stroke([-620, y], [2220, y], 30, sky(900, y), { brush: "flat" });
    const cloud = (x, y) => fbm(x / 330 + 3.1, y / 74 + 8.2, 5) + 0.09 * Math.sin(x / 260 + y / 90);
    for (const [w, l, n, soft] of [[120, 420, 420, 0], [58, 260, 900, 0], [30, 150, 2100, 1], [15, 90, 2600, 1]]) {
        for (let i = 0; i < n; i++) {
            const x = rand.between(-560, 2160);
            const y = n === 420 ? lerp(-720, 640, (i + rand()) / n) : rand.between(-680, 620);
            let c = sky(x, y);
            if (soft) {
                const d = smooth(0.5, 0.74, cloud(x, y)) * smooth(-380, -40, y) * smooth(560, 430, y);
                if (d < 0.06 && rand.chance(0.55))
                    continue;
                // The side of a cloud towards the light, and under it.
                const [tx, ty] = [SUN[0] - x, SUN[1] - y];
                const k = 26 / Math.hypot(tx, ty);
                const edge = clamp(0.5 + (cloud(x, y) - cloud(x + tx * k, y + ty * k)) * 5.5);
                const [mx, my] = [MOON[0] - x, MOON[1] - y];
                const q = 26 / Math.hypot(mx, my);
                const edgeNight = clamp(0.5 + (cloud(x, y) - cloud(x + mx * q, y + my * q)) * 5.5);
                const glow = near(x, y, SUN, 420, 1.2);
                const pale = near(x, y, MOON, 300);
                const day = stir(stir(ink("#8193C0"), ink("#B79BB4"), glow), stir(ink("#F3D9DC"), ink("#FFCB8E"), glow), edge);
                const night = stir(ink("#12293B"), stir(ink("#38596A"), ink("#A8C4C0"), pale), edgeNight);
                c = [fade(c[0], times(day, 1 + glow * 0.35), d * 0.9), fade(c[1], night, d * 0.85)];
            }
            p.dab(x, y, l * rand.between(0.6, 1.3), w * rand.between(0.6, 1.2), rand.normal() * 0.07 - 0.03, hand(p, c, 0.014, 0.012), { brush: soft && rand.chance(0.4) ? "dry" : "body", alpha: soft ? 0.72 : 1, from: 0.3, to: 0.2, dry: 0.5, streak: 0.16 }, rand.normal() * 0.05);
        }
    }
    // Stars, few, and each where someone put it.
    for (let i = 0; i < 150; i++) {
        const [x, y] = [rand.between(-420, 2020), rand.between(-360, 330)];
        const far = 1 - near(x, y, MOON, 190);
        const r = rand() ** 4;
        p.dab(x, y, 1.6 + r * 2.6, 1.5 + r * 2.4, 0, [ink("#FFFFFF"), times(stir(ink("#CFE3EA"), ink("#FFE2B8"), rand()), 0.7 + r * 2.6)], { brush: "body", alpha: 0, alphaNight: far * smooth(400, 60, y) * rand.between(0.4, 1), from: 1, to: 1 });
    }
    const glow = (at, r, day, night) => p.dab(at[0], at[1], r * 2, r * 2, 0, [day, night], { brush: "glow", from: 1, to: 1 });
    glow(SUN, 420, times(ink("#FFA85A"), 0.34), [0, 0, 0]);
    glow(SUN, 190, times(ink("#FFD69A"), 0.8), [0, 0, 0]);
    glow(MOON, 420, [0, 0, 0], times(ink("#8FC0C4"), 0.2));
    glow(MOON, 120, [0, 0, 0], times(ink("#DCEBE0"), 0.42));
    p.dab(SUN[0], SUN[1], 46, 46, 0, [times(ink("#FFF3D6"), 1.7), [0, 0, 0]], { brush: "disc", alpha: 0.86, alphaNight: 0, streak: 0.06 });
    p.dab(MOON[0], MOON[1], 47, 47, 0.6, [[0, 0, 0], times(ink("#EEF1E2"), 1.12)], { brush: "disc", alpha: 0, alphaNight: 0.97, streak: 0.34 });
}
function paintHills(p) {
    // The far range, its first snow on it. The sun grazes it from the left, and so does the moon, from higher.
    massif(p, {
        from: -560, to: 2160, foot: 566, depth: 16, size: 15, rough: 96, seed: 39.714,
        peaks: [
            { at: [905, 210], high: 372, steep: 1.02 }, { at: [1010, 330], high: 330, steep: 0.95 }, { at: [742, 250], high: 262, steep: 0.86 },
            { at: [1270, 250], high: 268, steep: 0.72 }, { at: [1500, 330], high: 330, steep: 0.66 }, { at: [1790, 220], high: 372, steep: 0.74 }, { at: [2060, 260], high: 330, steep: 0.6 },
            { at: [250, 330], high: 232, steep: 0.68 }, { at: [30, 240], high: 300, steep: 0.74 }, { at: [-240, 300], high: 372, steep: 0.72 }, { at: [-480, 240], high: 330, steep: 0.6 },
            { at: [560, 420], high: 150, steep: 0.4 },
        ],
        day: [-0.86, 0.42, 0.28], night: [-0.62, 0.68, -0.38],
        tone: (x, y, day, night, steep, high) => {
            const air = haze(x, y);
            const snow = smooth(150, 262, high + (fbm(x / 21, y / 15, 3) - 0.5) * 130) * smooth(2.5, 1.2, steep);
            const [l, m] = [smooth(0.02, 0.62, day), smooth(0.1, 0.86, night)];
            const rock = [stir(ink("#5F7AAA"), ink("#EBAF98"), l), stir(ink("#0D2435"), ink("#4F7685"), m)];
            const white = [stir(ink("#93ADDB"), add(ink("#FFE4D6"), ink("#FFB98A"), 0.14), l), stir(ink("#28475A"), ink("#A9C4C8"), m)];
            return through(air, mixed(rock, white, snow), 0.78 * smooth(0, 170, high) + 0.04);
        },
    });
    mist(p, [-500, 470], [2100, 548], 54, [420, 46], haze, 0.42, 0.36, { depth: 12 });
    // Before it a long wooded hill, and before that another, each paler at its foot, where the mist stands.
    const gap = (x, deep, wide) => deep * Math.exp(-(((x - SUN[0] - 40) / wide) ** 2));
    const wooded = (clear) => (x, y, light, down) => {
        const c = [stir(ink("#2F5F70"), ink("#C9B7B4"), smooth(0.42, 1, light) * 0.7), stir(ink("#071A26"), ink("#4A7580"), smooth(0.45, 1, light) * 0.85)];
        return through(haze(x, y), c, clear * (1 - smooth(0.05, 0.92, down)) + 0.05);
    };
    const back = hills(9.7, 480, 112, 330);
    forest(p, { from: -560, to: 2160, ridge: (x) => back(x) + gap(x, 46, 260) - smooth(1000, 1700, x) * 44 - smooth(300, -260, x) * 56, foot: 566, depth: 7, tree: 15, tone: wooded(0.58) });
    mist(p, [-500, 500], [2100, 556], 50, [380, 34], haze, 0.5, 0.42, { depth: 6 });
    const front = hills(3.3, 520, 70, 250);
    forest(p, { from: -560, to: 1020, ridge: (x) => front(x) - smooth(240, -260, x) * 40 + smooth(700, 1000, x) * 34, foot: 566, depth: 4.4, tree: 22, tone: wooded(0.7) });
    mist(p, [-500, 520], [2100, 562], 60, [360, 28], haze, 0.5, 0.42, { depth: 4 });
}
// The near hill comes down from the right to the water, and the cottage stands at its foot.
const slope = (x) => lerp(548, 300, smooth(840, 1720, x) ** 1.25) + 16 * Math.sin(x / 120) * smooth(900, 1200, x);
function wood(p, x, y, h, depth, clear, detail = 1) {
    const warm = p.rand.between(-0.4, 1);
    fir(p, x, y, h, (side, down) => {
        const yy = y - h * (1 - down);
        const light = side < 0 ? 0.62 - down * 0.25 : 0.16;
        const c = [
            stir(stir(ink("#163D49"), ink("#2F625C"), warm), ink("#E8C3AC"), light * 0.8 * (1 - down * 0.6)),
            stir(ink("#050E14"), ink("#3E6A70"), light * 0.9),
        ];
        return through(haze(x, yy), c, clear * (1 - smooth(0.35, 1.15, down) * 0.62));
    }, { depth }, detail);
}
function paintNearHill(p) {
    const { rand } = p;
    const ground = (x, y, light, down) => through(haze(x, y), [stir(ink("#2C5A62"), ink("#A9B9B4"), smooth(0.45, 1, light)), stir(ink("#08171E"), ink("#24474F"), smooth(0.5, 1, light))], 0.62 - down * 0.3);
    forest(p, { from: 850, to: 2160, ridge: slope, foot: 566, depth: 2.7, tree: 34, tone: (x, y, light, down) => ground(x, y, light, down * 1.5) });
    // Row upon row of firs, clearer as they come nearer, with mist between the rows.
    const rows = [[2.6, 0.02, 60, 0.5, 64], [2.1, 0.3, 74, 0.64, 60], [1.75, 0.58, 92, 0.78, 50], [1.42, 0.86, 112, 0.9, 34]];
    for (const [depth, down, high, clear, n] of rows) {
        const spots = Array.from({ length: n }, () => rand.between(905, 2120)).sort((a, b) => slope(b) - slope(a));
        for (const x of spots) {
            const y = lerp(slope(x), 562, down) + rand.between(-6, 8);
            // A clearing round the cottage, for its smoke and its light.
            const clearing = Math.abs(x - 1030) / 130;
            if (depth < 1.6 && clearing < 1.05)
                continue;
            wood(p, x, y, high * rand.between(0.55, 1.2) * lerp(0.62, 1, clamp(clearing)), depth, clear, 1);
        }
        mist(p, [880, lerp(420, 540, down)], [2100, lerp(500, 566, down)], 26, [280, 34], haze, 0.5, 0.36, { depth: depth - 0.12 });
    }
    // The low ground between the hills and the shore, which opens as the eye comes across.
    for (const depth of [5, 3.6, 2.8, 2.3, 1.95, 1.7, 1.5, 1.34, 1.22, 1.12]) {
        for (let x = -600; x < 2200; x += 70) {
            const c = through(haze(x, 560), [ink("#6F9A9C"), ink("#12262D")], 0.12 + 0.3 / depth);
            p.stroke([x - 8, 582 + rand.normal() * 1.5], [x + 80, 582 + rand.normal() * 1.5], 40, hand(p, c, 0.02), { depth, brush: "flat" });
        }
        for (let i = 0; i < 160; i++) {
            const x = rand.between(500, 1500);
            p.dab(x, 562 + rand.normal() * 1.6, rand.between(8, 26), rand.between(1.4, 3.4), rand.normal() * 0.05, hand(p, through(haze(x, 560), [stir(ink("#4F7F80"), ink("#DCE8EC"), rand()), ink("#142B32")], 0.14 + 0.36 / depth), 0.06), { depth, brush: "body" });
        }
    }
    // Long grass standing in it, by the cottage.
    for (let i = 0; i < 1100; i++) {
        const depth = lerp(1.62, 1.06, i / 1100);
        const x = rand.between(720, 1420);
        const g = through(haze(x, 556), rand.chance(0.22) ? [ink("#C2D2D8"), ink("#3E626A")] : rand.chance(0.3) ? [ink("#8FAFB0"), ink("#1D3A42")] : [ink("#4C7C78"), ink("#102730")], 0.2 + 0.62 / depth ** 2.4);
        blade(p, x, 565 + rand.normal() * 1.5, rand.between(6, 15), rand.between(-0.4, 0.6), rand.between(0.8, 1.5), hand(p, g, 0.08), { depth, sway: [0, 0.6] }, 0.6);
    }
    // The far left shore, a low point of land with older trees, going to nothing in the mist at its end.
    const point = (x) => 563 - smooth(345, 60, x) * 26 - smooth(200, -200, x) * 34 - 3 * Math.sin(x / 40) * smooth(340, 200, x);
    forest(p, { from: -520, to: 360, ridge: point, foot: 562, depth: 1.95, tree: 26, tone: (x, y, light, down) => mixed(ground(x, y, light, down), haze(x, y), smooth(60, 330, x)) });
    for (let i = 0; i < 46; i++) {
        const x = 330 - 830 * rand() ** 1.2;
        const end = smooth(330, 40, x);
        wood(p, x, point(x) + rand.between(-2, 8), rand.between(46, 128) * lerp(0.34, 1.15, end), 1.8 - i * 0.004, lerp(0.28, 0.74, end), 1);
    }
    mist(p, [-500, 524], [420, 566], 30, [260, 30], haze, 0.5, 0.36, { depth: 1.7 });
    mist(p, [150, 540], [520, 564], 22, [220, 26], haze, 0.6, 0.42, { depth: 1.6 });
}
const REEDS = [
    [ink("#244A50"), ink("#081318")], [ink("#3F6C62"), ink("#0D1F24")], [ink("#86A08A"), ink("#16323A")], [ink("#D8CDB4"), ink("#24474F")],
];
function paintWater(p) {
    const { rand } = p;
    p.mirror(SHORE, 1);
    const own = (x, y) => {
        const t = smooth(SHORE, 1200, y);
        return [stir(ink("#4E8BA3"), ink("#16566A"), t), stir(ink("#0B2434"), ink("#04131F"), t)];
    };
    const rows = (from, to, x0, x1, cover, fine, close = 0.8, held = 0) => {
        let y = from;
        while (y < to) {
            const d = y - LEVEL;
            const w = (d * 0.034 + 0.5) * fine;
            const long = w * 11;
            const n = ((x1 - x0) / long) * cover;
            const depth = held || (20 / d) ** 0.42;
            const t = smooth(SHORE, 1150, y);
            for (let i = 0; i < n; i++) {
                const x = rand.between(x0, x1);
                const yy = y + rand.normal() * w * 0.6;
                p.dab(x, yy, long * rand.between(0.5, 1.6), w * rand.between(0.7, 1.4), rand.normal() * 0.012, lit(own(x, yy), 0.3 + 0.4 * t, 0.2 + 0.3 * t), {
                    brush: "water", depth, dry: lerp(0.92, 0.6, t), streak: lerp(0.35, 1, smooth(SHORE, SHORE + 160, y)), from: 0.1, to: 0.1,
                });
            }
            y += w * close;
        }
    };
    // A ground of plain light first, so that no stroke of water lies on nothing.
    // First one that is held to the shore, then one that lies as the lake does, nearer and nearer.
    const under = (y) => mixed(lit(mixed(haze(800, 2 * SHORE - y), sky(900, 2 * SHORE - y - 60), smooth(SHORE, SHORE + 140, y)), 0.66, 0.42), own(800, y), 0.24 + 0.62 * smooth(SHORE, 1080, y));
    for (let y = SHORE + 0.4; y < 1800; y += (y - LEVEL) * 0.12)
        p.stroke([-900, y + (y - LEVEL) * 0.07], [2500, y + (y - LEVEL) * 0.07], (y - LEVEL) * 0.24, under(y), { brush: "flat", depth: 1 });
    for (let y = SHORE + 0.4; y < 1780; y += (y - LEVEL) * 0.022) {
        p.stroke([-900, y + (y - LEVEL) * 0.05], [2500, y + (y - LEVEL) * 0.05], (y - LEVEL) * 0.26, under(y), { brush: "flat", depth: (20 / (y - LEVEL)) ** 0.42 });
    }
    // Close in, the lake that is held to the shore is painted too, for the eye passes over the rest.
    rows(SHORE + 0.3, SHORE + 44, 660, 1330, 2.2, 1, 0.5, 1);
    rows(SHORE + 0.6, 1720, -700, 2300, 1.5, 1.5);
    rows(SHORE + 0.5, 1720, -560, 2160, 1.15, 0.72);
    rows(SHORE + 0.3, SHORE + 60, 850, 1240, 1.6, 0.42);
    // Close in under the shore, where the water opens as the eye crosses it.
    rows(SHORE + 0.2, SHORE + 13, 740, 1300, 2.6, 0.8, 0.26);
    rows(SHORE + 10, SHORE + 64, 520, 1500, 1.5, 0.9, 0.34);
    // The path of the sun, or of the moon: flecks that lie across it, a hundred to its edge.
    for (let i = 0; i < 2600; i++) {
        const y = SHORE + 3 + 1080 * rand() ** 1.7;
        const d = y - LEVEL;
        const w = (d * 0.017 + 0.5) * rand.between(0.5, 1.15);
        const half = w * rand.between(2.4, 6);
        const x = clamp(rand.normal() * 78, -190, 190);
        p.stroke([x - half, y], [x + half, y], w, [times(ink("#FFD7A0"), 1.3), times(ink("#DCEBE2"), 1.15)], { brush: "glint", depth: (20 / d) ** 0.42, alpha: rand.between(0.5, 1), from: 0.05, to: 0.05 });
    }
    // Mist lying on the water, thick by the shore and in rags nearer.
    for (const [x0, x1, n, k] of [[-500, 850, 44, 1], [1200, 2100, 26, 1], [850, 1200, 9, 0.4]])
        mist(p, [x0, SHORE - 10], [x1, SHORE + 14], n, [300, 20], haze, 0.6 * k, 0.4 * k, { depth: 0.93 });
    for (let i = 0; i < 80; i++) {
        const y = SHORE + 14 + 250 * rand() ** 2.2;
        const x = rand.between(-500, 2100);
        // Not over the window's own light.
        if (Math.abs(x - WINDOW.at[0]) < 150 && y < SHORE + 60)
            continue;
        const d = y - LEVEL;
        p.dab(x, y, 90 + d * 2.4, 7 + d * 0.2, 0, haze(x, y - 40), { brush: "air", depth: (20 / d) ** 0.42, alpha: rand.between(0.12, 0.42), alphaNight: rand.between(0.06, 0.26), streak: 0.9, sway: [16, 1] });
    }
}
// A boat that has been let go, lying in the water to its waterline, and who is in it. Its near side is a surface: along
// it from stern to stem, down it from the gunwale to where the lake takes it.
function boat(p, x, y, s, depth) {
    const { rand } = p;
    const wood = (l) => [stir(ink("#232B33"), ink("#B9A48C"), l), stir(ink("#050B10"), ink("#4F7078"), l)];
    const lake = (l) => [stir(ink("#2C6278"), ink("#B9C6DE"), l), stir(ink("#061722"), ink("#3E6B78"), l)];
    const q = (px, py) => [x + px * s, y + py * s];
    const swell = (u, k) => Math.sin(clamp(u, 0.001, 0.999) * Math.PI) ** k;
    // v is 1 at the water, which it meets in a shallow curve.
    const near = (u, v) => q(lerp(lerp(-55, 60, u), lerp(-46, 50, u), v), lerp(-14.5 + 10.5 * swell(u, 0.8) - 2.5 * u, 0.4 + 3.6 * swell(u, 0.7), v));
    const far = (u) => q(lerp(-55, 60, u), -14.5 + 2.4 * swell(u, 0.8) - 2.5 * u);
    const N = 26;
    const touch = { depth, from: 0.06, to: 0.06 };
    // Its shadow on the water, and beneath that itself, upside down, broken where the lake moves.
    for (let i = 0; i < 26; i++)
        p.dab(...q(rand.normal() * 24 + 3, 3.4 + rand() * 4), rand.between(26, 60) * s, 2.4 * s, 0, lake(0), { ...touch, alpha: 0.55 });
    for (let i = 0; i < 210; i++) {
        const v = rand() ** 0.8;
        const u = rand.between(0.03, 0.97);
        const [wx, wy] = near(u, 1);
        const [, top] = near(u, 0);
        const up = (wy - top) * v;
        const l = 0.42 - 0.3 * v + (v > 0.86 ? 0.34 : 0);
        p.dab(wx + (u - 0.5) * 10 * v * s + rand.normal() * 1.6 * s, wy + up * 1.05 + 0.6 * s, rand.between(6, 17) * s, rand.between(0.9, 1.9) * s, 0, hand(p, wood(l * 0.7), 0.1), { ...touch, alpha: 0.74 * (1 - v * 0.42) });
    }
    // The passenger is there too, a warm streak.
    for (let i = 0; i < 46; i++) {
        const v = rand();
        p.dab(...q(-24 + rand.normal() * (3.4 - v), 14 + v * 32), rand.between(3, 9) * s, rand.between(0.8, 1.5) * s, 0, hand(p, [stir(ink("#8A4A30"), ink("#D98A54"), rand()), ink("#0A141A")], 0.1), { ...touch, alpha: 0.62 * (1 - v * 0.6) });
    }
    // Inside, dark, with its ribs; then the boards one sits on.
    for (let i = 0; i < N; i++)
        p.cell(far(i / N), far((i + 1) / N), near((i + 1) / N, 0.05), wood(0.03 + 0.1 * (i / N)), depth);
    for (let i = 1; i < 12; i++) {
        const [a, b] = [far(i / 12), near(i / 12, 0)];
        p.curve([a[0], a[1] + 0.6 * s], [a[0] + 1.6 * s, (a[1] + b[1]) / 2 + 1.4 * s], b, 0.8 * s, wood(0.26), { depth, from: 1, to: 0.6, dry: 0.1 });
    }
    for (const u of [0.27, 0.52, 0.76]) {
        const [a, b] = [far(u), near(u + 0.012, 0)];
        p.stroke([a[0], a[1] + 1.5 * s], [b[0], b[1] - 0.4 * s], 4.6 * s, wood(0.5), { depth, from: 0.9, to: 1, dry: 0.15 });
        p.stroke([a[0] - 2.2 * s, a[1] + 1.4 * s], [b[0] - 2.2 * s, b[1] - 0.6 * s], 0.7 * s, wood(1.1), { depth, from: 1, to: 1, dry: 0.1 });
    }
    p.line(Array.from({ length: 15 }, (_, i) => far(i / 14)), 1.1 * s, wood(0.8), { depth, dry: 0.1 });
    p.stroke(q(2, -8), q(47, -15.6), 1 * s, wood(0.85), { depth, from: 0.8, to: 1, dry: 0 });
    p.dab(...q(53, -16.6), 13 * s, 2.7 * s, -0.16, wood(0.8), { depth, brush: "leaf" });
    // It sits in the stern and looks across at the window.
    fox(p, x - 25 * s, y - 5.4 * s, 38 * s, (l) => [stir(ink("#4A221C"), stir(ink("#C2602C"), ink("#FFB56C"), smooth(0.5, 1, l)), smooth(-0.3, 0.62, l)), stir(ink("#070B0E"), stir(ink("#2B2A2B"), ink("#7F9796"), smooth(0.66, 1.05, l)), smooth(-0.2, 0.7, l))], (l) => [stir(ink("#9FA9C4"), ink("#FFF0DE"), l), stir(ink("#22333B"), ink("#B9CCCA"), l)], { depth }, -1, 0.12);
    // The near side: its ground, its strakes, the light on its round and along its rim.
    for (let i = 0; i < N; i++)
        for (let j = 0; j < 4; j++)
            p.cell(near(i / N, j / 4), near((i + 1) / N, j / 4), near((i + 1) / N, (j + 1) / 4), wood(0.42 - 0.08 * j - 0.12 * Math.abs(i / N - 0.4)), depth);
    for (let i = 0; i < 110; i++) {
        const [u, v] = [rand.between(0.04, 0.94), rand.between(0.06, 0.92)];
        p.stroke(near(u - 0.03, v), near(u + 0.05, v), 1.5 * s, hand(p, wood(0.5 - 0.36 * v - 0.12 * Math.abs(u - 0.4)), 0.12), { depth, brush: "dry", alpha: 0.7, from: 0.3, to: 0.2 });
    }
    for (const v of [0.3, 0.6]) {
        const strake = (dv) => Array.from({ length: 17 }, (_, i) => near(lerp(0.012, 0.988, i / 16), v + dv));
        p.line(strake(0), 0.5 * s, wood(-0.2), { depth, dry: 0, alpha: 0.8 });
        p.line(strake(0.05), 0.3 * s, wood(0.8), { depth, dry: 0.3, alpha: 0.6 });
    }
    const rim = Array.from({ length: 19 }, (_, i) => near(i / 18, 0));
    p.line(rim, 1.6 * s, wood(0.62), { depth, dry: 0 });
    p.line(rim.map(([a, b]) => [a, b - 0.5 * s]), 0.55 * s, [[1.05, 0.78, 0.56], [0.36, 0.48, 0.5]], { depth, dry: 0.15 });
    // The waterline: wet wood, a dark seam, and the lake lifting a little against it.
    const wet = (dv, dy) => Array.from({ length: 19 }, (_, i) => { const [a, b] = near(lerp(0.004, 0.996, i / 18), 1 + dv); return [a, b + dy * s]; });
    p.line(wet(-0.12, 0), 1.6 * s, wood(0), { depth, dry: 0.2, alpha: 0.7 });
    p.line(wet(0, 0.1), 0.9 * s, lake(-0.1), { depth, dry: 0 });
    p.line(wet(0, 0.9), 0.5 * s, lake(1.15), { depth, dry: 0.4, alpha: 0.9 });
    for (let i = 0; i < 26; i++) {
        const [u, k] = [rand.between(-0.12, 1.12), rand()];
        p.dab(...q(lerp(-50, 54, u), 5 + k * 9), rand.between(12, 34) * s, 0.7 * s, 0, lake(rand.chance(0.6) ? 0.95 : 0.1), { ...touch, alpha: 0.6 * (1 - k * 0.6) });
    }
    // The rope it was held by, over the side.
    p.line([q(54, -16.6), q(63, -12), q(66, -4), q(72, 0.6), q(86, 1.6)], 0.7 * s, wood(0.7), { depth, dry: 0, to: 0.2 });
}
// The landing, running out from the bank towards us, a lantern on its last post.
function jetty(p) {
    const { rand } = p;
    const [x0, x1] = [WINDOW.at[0] - 54, WINDOW.at[0] - 168];
    // Along it: how far below the eye it lies, and so how near.
    const down = (t) => 21 + 25 * t ** 1.4;
    const place = (t, side, up = 0) => {
        const d = down(t);
        const k = d / 21;
        return { q: [lerp(x0, x1, t) + side * 9 * k, LEVEL + d - (3.4 + up) * k], depth: (20 / d) ** 0.42, k };
    };
    const wood = (l) => [stir(ink("#3E4A52"), ink("#DCE3E6"), l), stir(ink("#08161C"), ink("#7499A0"), l)];
    const posts = [0.05, 0.24, 0.43, 0.62, 0.81, 0.98];
    const post = (t, side) => {
        const [a, b] = [place(t, side, 4.4), place(t, side, -9)];
        p.stroke(a.q, b.q, 2.1 * a.k, wood(0.12), { depth: a.depth, from: 1, to: 1, dry: 0.1 });
        p.stroke([a.q[0] - 0.7 * a.k, a.q[1]], [a.q[0] - 0.7 * a.k, b.q[1]], 0.6 * a.k, wood(0.85), { depth: a.depth, from: 1, to: 0.5, dry: 0.2 });
        // And in the water, shaken.
        for (let i = 0; i < 5; i++)
            p.dab(a.q[0] + rand.normal() * a.k, b.q[1] + (1 + i * 2.2) * a.k, 4.5 * a.k, 0.9 * a.k, 0, wood(0.04), { depth: a.depth, alpha: 0.5 - i * 0.08, from: 0.1, to: 0.1 });
    };
    for (const t of posts)
        post(t, -1);
    const N = 64;
    for (let i = 0; i < N; i++) {
        const [a, b, c, d] = [place(i / N, -1), place(i / N, 1), place((i + 1) / N, 1), place((i + 1) / N, -1)];
        // Its edge towards us, hanging from the deck, then the plank, and the dark between it and the next.
        p.cell(b.q, [b.q[0], b.q[1] + 2.4 * b.k], [c.q[0], c.q[1] + 2.4 * c.k], wood(0.14), a.depth, c.depth);
        p.cell(a.q, b.q, c.q, hand(p, wood(rand.between(0.4, 0.62)), 0.08), a.depth, c.depth);
        p.stroke(a.q, b.q, 0.24 * a.k, wood(0), { depth: a.depth, brush: "line", alpha: 0.75 });
        if (rand.chance(0.8))
            p.stroke([lerp(a.q[0], b.q[0], rand() * 0.5), a.q[1] + 0.12 * a.k], [lerp(a.q[0], b.q[0], rand.between(0.6, 1)), b.q[1] + 0.12 * b.k], 0.16 * a.k, wood(1), { depth: a.depth, brush: "line", alpha: 0.6 });
    }
    // A board along each side, which the planks are nailed to.
    for (const side of [-1, 1])
        for (let i = 0; i < N; i += 2) {
            const [a, b] = [place(i / N, side), place((i + 2) / N, side)];
            p.cell([a.q[0], a.q[1] - 0.45 * a.k], [a.q[0], a.q[1] + 0.35 * a.k], [b.q[0], b.q[1] + 0.35 * b.k], hand(p, wood(0.74), 0.05), a.depth, b.depth);
        }
    const end = [place(1, -1), place(1, 1)];
    p.stroke([end[0].q[0], end[0].q[1] + 1.1 * end[0].k], [end[1].q[0], end[1].q[1] + 1.1 * end[1].k], 2.2 * end[0].k, wood(0.16), { depth: end[0].depth, from: 1, to: 1, dry: 0.05 });
    for (const t of posts)
        post(t, 1);
    post(0.98, -1);
    // The lantern: a small second light, for whoever took the boat.
    const { q: [lx, ly], k, depth } = place(0.98, -1, 4.4);
    const at = (x, y) => [lx + x * k, ly + y * k];
    p.dab(lx, ly - 3.6 * k, 70 * k, 70 * k, 0, [times(ink("#FFB45A"), 0.22), times(ink("#FF9C3E"), 0.5)], { brush: "glow", depth, from: 1, to: 1 });
    p.stroke(at(0, -5.4), at(0, -1), 3.3 * k, [times(ink("#FFCB7A"), 1.35), times(ink("#FFBE68"), 2.6)], { depth, from: 1, to: 1, dry: 0 });
    for (const x of [-1.7, 1.7, 0])
        p.stroke(at(x, -5.6), at(x, -0.8), 0.5 * k, wood(0), { depth, from: 1, to: 1, dry: 0 });
    p.stroke(at(-2.3, -0.7), at(2.3, -0.7), 0.9 * k, wood(0.05), { depth, from: 1, to: 1, dry: 0 });
    p.stroke(at(-2.5, -5.7), at(2.5, -5.7), 0.9 * k, wood(0.1), { depth, from: 1, to: 1, dry: 0 });
    p.stroke(at(-1.4, -6.6), at(1.4, -6.6), 1.1 * k, wood(0.1), { depth, from: 1, to: 1, dry: 0 });
    p.curve(at(-1.2, -7), at(0, -10.4), at(1.2, -7), 0.4 * k, wood(0.2), { depth, brush: "line" });
    for (let i = 0; i < 16; i++)
        p.dab(lx + rand.normal() * 1.4 * k, ly + (13 + i * 1.7) * k, rand.between(4, 9) * k, 0.9 * k, 0, [times(ink("#FFCB7A"), 0.9), times(ink("#FFB45A"), 1.5)], { brush: "water", dry: 0, streak: 0.8, depth, alpha: 0.6 * (1 - i / 17), from: 0.05, to: 0.05 });
}
// Geese, going over, in the ragged line they keep.
function geese(p) {
    const { rand } = p;
    for (let i = 0; i < 11; i++) {
        const arm = i % 2 ? 1 : -1;
        const n = Math.ceil(i / 2);
        const [x, y] = [742 + n * 21 + rand.normal() * 3, 170 + (arm > 0 ? n * 11 : n * -5) + rand.normal() * 2.4];
        const s = 7.4 * rand.between(0.85, 1.1);
        const beat = rand.between(-0.5, 0.9);
        const c = [ink("#5D6B75"), ink("#0A1822")];
        const touch = { depth: 60, dry: 0, alphaNight: 0.7 };
        p.curve([x - s * 0.9, y + 0.5], [x, y - 0.7], [x + s * 0.75, y + 0.3], 1.7, c, { ...touch, from: 0.25, to: 0.2 });
        for (const k of [0.1, -0.35])
            p.curve([x, y - 0.3], [x + s * (0.35 + k), y - s * beat * 0.7], [x + s * (0.75 + k), y - s * beat * 0.55 + s * 0.12], 1.3, c, { ...touch, from: 1, to: 0.05 });
    }
}
function paintNear(p) {
    const { rand } = p;
    jetty(p);
    boat(p, 640, 668, 1, 0.56);
    mist(p, [380, 676], [1000, 700], 7, [260, 18], (x, y) => haze(x, y - 90), 0.3, 0.2, { depth: 0.55 });
    // Reeds, in stands, those in front darker; the light catches the edges of some.
    const stand = (cx, foot, wide, high, n, depth, dark) => {
        for (let i = 0; i < n; i++) {
            const x = cx + rand.normal() * wide;
            const h = high * rand.between(0.45, 1.1) * (1 - Math.min(0.5, Math.abs(x - cx) / wide / 4));
            const lean = rand.between(-0.35, 0.55) * 0.6;
            const c = REEDS[Math.min(3, Math.floor(rand() ** (1 + dark * 2.4) * 4))];
            const glow = smooth(700, 200, Math.abs(x - SUN[0])) * rand();
            const sway = [0, h * 0.045];
            const tone = (t) => plus(through(haze(x, foot), c, 0.96), times(ink("#FFC878"), glow * t * 0.5), times(ink("#7FB0B2"), 0.1 * t * rand()));
            const tip = blade(p, x, foot + rand.between(-0.03, 0.08) * high, h, lean, rand.between(3.4, 7.5) * (high < 110 ? 0.36 : 0.6 + high / 500), tone, { depth, sway }, rand.between(0.1, 0.9));
            if (rand.chance(0.15) && h > high * 0.55) {
                // A plume, gone to seed.
                const a = -Math.PI / 2 + lean * 1.3;
                for (let k = 0; k < 14; k++) {
                    const u = k / 14;
                    p.dab(tip[0] - Math.cos(a) * u * h * 0.17 + rand.normal() * 4, tip[1] - Math.sin(a) * u * h * 0.17, h * 0.055, h * 0.012, a + rand.normal() * 0.7, hand(p, [stir(ink("#7B6447"), ink("#F5D8A0"), clamp(glow + rand() * 0.5)), stir(ink("#12262D"), ink("#88AEB0"), rand() * 0.8)], 0.1), { depth, brush: "body", sway: [h * 0.045, h * 0.05], from: 0.6, to: 0.05 });
                }
            }
        }
    };
    // Two far beds standing in the lake itself, small, with their own dark beneath them.
    for (const [x, y, wide, high] of [[318, 606, 62, 62], [1352, 612, 78, 70], [226, 648, 70, 96]]) {
        const depth = (20 / (y - LEVEL)) ** 0.42;
        for (let i = 0; i < 60; i++)
            p.dab(x + rand.normal() * wide * 0.9, y + rand() ** 1.5 * high * 0.5, rand.between(9, 30), rand.between(1.2, 2.6), 0, [ink("#4E6A5C"), ink("#06141B")], { depth, alpha: 0.34, from: 0.05, to: 0.05 });
        stand(x, y, wide * 0.7, high, 90, depth, 0.35);
    }
    stand(190, 905, 120, 210, 90, 0.6, 0.15);
    stand(1420, 930, 110, 200, 80, 0.6, 0.25);
    stand(40, 1060, 170, 400, 130, 0.46, 0.7);
    stand(1570, 1080, 130, 370, 110, 0.46, 0.8);
    stand(420, 1130, 130, 230, 70, 0.44, 0.9);
    stand(980, 1400, 260, 260, 60, 0.42, 0.9);
    // A bough of maple over the water, near enough to touch.
    const bark = () => [ink("#2C2A25"), ink("#040A0E")];
    const ends = [
        ...branch(p, 1760, -90, 2.78, 190, 15, 4, bark, { depth: 0.5, sway: [1, 2.5] }, 0.25),
        ...branch(p, 1800, 90, 3.0, 120, 9, 3, bark, { depth: 0.5, sway: [1, 2.5] }, 0.3),
        ...branch(p, 1500, -420, 2.0, 210, 14, 4, bark, { depth: 0.5, sway: [1, 2.5] }, 0.1),
    ];
    for (const [x, y] of ends) {
        leaves(p, {
            at: [x, y + 10], size: [50, 34], count: 20, leaf: 25, clumps: 4, hang: 0.62, maples: 0.85, through: 0.3, from: [-0.8, 0.35],
            tone: (light, lx, _ly, shone) => [
                shone ? times(stir(ink("#E8792E"), ink("#FFC258"), light), 1.25) : add(stir(stir(ink("#4A2C33"), ink("#A34B2F"), light), ink("#EE9F45"), smooth(0.5, 0.95, light)), ink("#FFB45C"), smooth(1700, 1100, lx) * light * 0.12),
                stir(ink("#060D12"), ink("#2C4C53"), smooth(0.35, 1, light)),
            ],
            touch: { depth: 0.5, sway: [2.4, 4.4] },
        });
    }
}
export function paintLake() {
    const p = new Painter(11);
    paintSky(p);
    geese(p);
    paintHills(p);
    paintNearHill(p);
    cottage(p, haze, SHORE);
    paintWater(p);
    paintNear(p);
    return p.done();
}
export { haze };
