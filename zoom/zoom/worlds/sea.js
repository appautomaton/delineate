// The sea in the cup. Its steam stands over it as cloud, and what looks like an island has an eye.
//
// The light is low and comes from the left, out of the frame: everything is gold on that side and green or slate on the
// other. By night there is no moon. The stars are in the water, and the water lights up of itself where it is touched.
// Someone small has sailed out to look, with a lantern, and is being looked at.
import { Painter } from "../paint/brush.js?316b76f7";
import { add, fade, ink, run, stir, times, under } from "../paint/colour.js?316b76f7";
import { branch, clamp, cumulus, fox, hand, leaves, lerp, lit, mist, mixed, plus, smooth, through } from "../paint/kit.js?316b76f7";
import { fbm, noise } from "../paint/noise.js?316b76f7";
import { dot, through as spline, unit } from "../paint/solid.js?316b76f7";
// The horizon, and the eye.
const LEVEL = 262;
const EYE = [1048, 568];
const LID = 34;
const BOAT = [668, 716];
export const SEA = {
    id: "sea",
    line: "In the cup there is a sea.",
    scale: 64,
    heart: [1010, 540],
    lights: [[-60, 170], [-60, 170]],
    ground: [ink("#E9D5A6"), ink("#141338")],
    opening: {
        at: [EYE[0], EYE[1] - 1],
        half: [11.4, 8],
        square: 2,
        liquid: 0,
        soft: [0.16, 0.02],
        widens: 0.72,
        bulge: 0.18,
        clear: [19, 13.6, 19, 13.6],
        light: [[0.5, 0.62, 0.85], [0.8, 0.95, 1.2]],
        veil: [[0.012, 0.014, 0.024, 0.86], [0.006, 0.01, 0.022, 0.8]],
    },
};
const near = (x, y, [cx, cy], r, flat = 1) => 1 / (1 + ((x - cx) ** 2 + ((y - cy) * flat) ** 2) / (r * r));
const DAY = run([0, ink("#4F8F92")], [0.34, ink("#93B9A6")], [0.62, ink("#DDD5A4")], [0.84, ink("#F6D79A")], [1, ink("#FBE2B2")]);
const NIGHT = run([0, ink("#0B0A26")], [0.45, ink("#191742")], [0.8, ink("#26356A")], [1, ink("#3B6286")]);
const GLOW = [-40, 210];
function sky(x, y) {
    const t = clamp((y + 420) / (LEVEL + 420));
    const g = near(x, y, GLOW, 330, 1.2);
    const band = Math.exp(-((((x - 800) * 0.42 + (y + 40) * 0.9) / 120) ** 2));
    return [add(stir(DAY(t), ink("#8FB4AC"), smooth(500, 1900, x) * 0.6 * t), ink("#FFA23E"), g * 0.62), add(NIGHT(t), ink("#6A66B8"), band * 0.11)];
}
const haze = (x, y) => {
    const [day, night] = sky(x, lerp(y, 232, 0.8));
    return [fade(day, ink("#F2DFB6"), 0.35), night];
};
// How far off the sea is, down the picture; the eye lies at 1, and near it all is held at 1.
const off = (y) => ((655 - LEVEL) / Math.max(4, y - LEVEL)) ** 0.5;
const held = (d) => (Math.abs(d - 1) < 0.034 ? 1 : d - Math.sign(d - 1) * 0.034);
// The swell: long hills of water that come from the left, and what the wind does on them.
const place = (x, y) => {
    const d = 390 / Math.max(3, y - LEVEL);
    return [((x - 800) / 390) * d, d];
};
const ridge = (t) => 1 - Math.abs(Math.sin(t * 0.5)) ** 0.8;
function high(x, y) {
    const [X, Z] = place(x, y);
    const bend = (fbm(X * 0.7 + 3, Z * 0.7, 3) - 0.5) * 7;
    const clear = (long) => smooth(long * 14, long * 5, Z);
    let h = 0.5 * ridge(X * 1.5 + Z * 3.5 + bend) * clear(1.6);
    h += 0.27 * ridge(X * -2.2 + Z * 7.9 + bend * 1.6 + 1) * clear(0.8);
    h += 0.15 * ridge(X * 6 + Z * 19 + bend * 3) * clear(0.33);
    return h + 0.1 * (noise(X * 13, Z * 30) - 0.5) * clear(0.22);
}
/** The colour of a place on the water: the sky it turns to, and the deep it lets be seen. */
function water(x, y) {
    const s = (y - LEVEL) * 0.012 + 0.4;
    const h = high(x, y);
    const [gx, gy] = [(high(x + s * 3, y) - high(x - s * 3, y)) / (s * 6), (high(x, y + s) - high(x, y - s)) / (s * 2)];
    const d = place(x, y)[1];
    // Slopes on the water itself, from slopes on the picture.
    const k = 0.42;
    const [sx, sz] = [(gx * 390 * k) / d, (-gy * 390 * k) / (d * d)];
    const n = unit([-sx, 1, -sz]);
    const v = unit([(x - 800) / 900, -(y - LEVEL) / 900 - 0.02, 1]);
    const c = -dot(v, n);
    const r = [v[0] - 2 * -c * n[0], v[1] + 2 * c * n[1], v[2] + 2 * c * n[2]];
    const up = Math.max(0.01, r[1]) / Math.max(0.12, Math.abs(r[2]));
    const above = sky(x + (r[0] / Math.max(0.3, Math.abs(r[2]))) * 500, Math.max(-420, LEVEL - 6 - up * 620));
    const share = 0.1 + 0.58 * smooth(0.12, 1, (1 - clamp(c)) ** 2.2);
    const clear = smooth(0.42, 0.86, h) * smooth(0.02, 0.5, sz) * smooth(LEVEL + 10, LEVEL + 160, y);
    const deep = [stir(ink("#175256"), ink("#47AC90"), clear * 0.7), stir(ink("#0A0C2C"), ink("#1C3A78"), clear * 0.8)];
    const tone = [fade(deep[0], under(above[0], [0.94, 0.88, 0.76]), share), fade(deep[1], above[1], share * 0.8)];
    // Towards us one looks down into it, and it darkens.
    const under_ = 1 - 0.3 * smooth(640, 1050, y);
    return { tone: lit(tone, under_), h, angle: clamp(Math.atan2(-gx, gy || 1e-6) * (gy < 0 ? -1 : 1), -0.34, 0.34) };
}
// ---- The whale. Its back and where the sea takes it, across the picture; the line of its mouth.
const curve = (pts) => (x) => {
    let i = 1;
    while (i < pts.length - 1 && x > pts[i][0])
        i++;
    const g = (k) => pts[clamp(k, 0, pts.length - 1)];
    const [a, b, c, d] = [g(i - 2), g(i - 1), g(i), g(i + 1)];
    const t = clamp((x - b[0]) / (c[0] - b[0] || 1));
    const [m0, m1] = [((c[1] - a[1]) / (c[0] - a[0] || 1)) * (c[0] - b[0]), ((d[1] - b[1]) / (d[0] - b[0] || 1)) * (c[0] - b[0])];
    const [t2, t3] = [t * t, t * t * t];
    return (2 * t3 - 3 * t2 + 1) * b[1] + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * c[1] + (t3 - t2) * m1;
};
const [TAIL, NOSE] = [404, 1500];
const back = curve([[404, 462], [470, 438], [548, 424], [640, 402], [760, 376], [880, 354], [985, 336], [1012, 324], [1036, 330], [1120, 338], [1220, 362], [1320, 402], [1410, 458], [1468, 516], [1494, 566], [1500, 606]]);
const line = curve([[404, 463], [500, 484], [620, 512], [760, 552], [880, 594], [980, 632], [1080, 662], [1200, 688], [1320, 704], [1420, 700], [1476, 676], [1500, 610]]);
const mouth = curve([[900, 640], [1040, 634], [1086, 616], [1112, 584], [1150, 552], [1210, 528], [1290, 520], [1380, 530], [1450, 550], [1494, 572], [1500, 580]]);
const deep = (x) => held(off(line(x)));
// The eye's own measure: 1 along the edge of its lids, more outside.
const TILT = -0.09;
const toEye = (x, y) => {
    const [dx, dy] = [x - EYE[0], y - EYE[1]];
    const [u, v] = [dx * Math.cos(TILT) - dy * Math.sin(TILT), dx * Math.sin(TILT) + dy * Math.cos(TILT)];
    // An ellipse, drawn in towards its corners, so that they come to a point.
    const [p, q] = [Math.abs(u) / LID, Math.abs(v) / (v < 0 ? 19.5 : 15.5)];
    const t = q / (p + q || 1);
    return { u, v, rho: Math.hypot(p, q) * (1 + 1.15 * t * (1 - t) ** 2), a: Math.atan2(v / 17, u / LID) };
};
const fromEye = (rho, a) => {
    // Round the lids at a distance: found by walking out along the way.
    const [c, s] = [Math.cos(a) * LID, Math.sin(a) * 17];
    let [lo, hi] = [0, 12];
    for (let i = 0; i < 18; i++) {
        const m = (lo + hi) / 2;
        const p = toEye(EYE[0] + c * m * Math.cos(-TILT) - s * m * Math.sin(-TILT), EYE[1] + c * m * Math.sin(-TILT) + s * m * Math.cos(-TILT));
        if (p.rho < rho)
            lo = m;
        else
            hi = m;
    }
    const m = (lo + hi) / 2;
    return [EYE[0] + c * m * Math.cos(-TILT) - s * m * Math.sin(-TILT), EYE[1] + c * m * Math.sin(-TILT) + s * m * Math.cos(-TILT)];
};
// Its skin in relief: the folds round the eye, the pleats of the throat, the creases of an old animal.
function relief(x, y) {
    let h = 0;
    const m = mouth(x);
    if (x > 930 && y > m) {
        const t = (y - m) / Math.max(30, line(x) + 26 - m);
        h += 3.4 * Math.abs(Math.sin(t * 15 + 0.25 * Math.sin(x / 60))) ** 0.55 * smooth(0.06, 0.2, t) * smooth(940, 1060, x);
    }
    // The lips.
    h -= 7 * Math.exp(-(((y - m) / 3.6) ** 2)) * smooth(1074, 1100, x);
    h += 4 * Math.exp(-(((y - m - 12) / 9) ** 2)) * smooth(1074, 1120, x);
    const { rho, a, u } = toEye(x, y);
    if (rho < 9) {
        const r = rho - 1;
        const wander = (fbm(Math.cos(a) * 2.2 + 5, Math.sin(a) * 2.2 + r * 0.5, 3) - 0.5) * 1.5;
        const fold = Math.abs(Math.sin((Math.sqrt(Math.max(0, r)) * 2.9 + wander) * 2.1));
        h += 5.2 * (1 - fold ** 0.6) * -1 * Math.exp(-r / 2.4) * smooth(0, 0.16, r);
        // The heavy lids themselves, and the crow's feet at each corner.
        h += 7 * Math.exp(-(((r - 0.2) / 0.22) ** 2)) + 6 * Math.exp(-(((r - 0.95) / 0.5) ** 2)) * smooth(0.5, -0.6, Math.sin(a));
        const foot = Math.exp(-(((Math.abs(a) < 1.57 ? a : Math.PI - Math.abs(a)) / 0.62) ** 2)) * smooth(0.25, 0.7, r) * smooth(4.2, 1.6, r);
        h -= 2.2 * foot * Math.abs(Math.sin(a * 13 + r * 1.1 + u * 0.02)) ** 3;
    }
    const c = (fbm(x / 64 + 1, y / 11 + x / 90, 3) - 0.5) * 4.6 + (fbm(x / 15, y / 6, 3) - 0.5) * 1.1;
    return h + c * smooth(1, 3, rho);
}
const fine = (x, y) => (fbm(x / 1.9, y / 1.1, 3) - 0.5) * 0.34 + (noise(x * 2.3, y * 3.1) - 0.5) * 0.07;
const LAMP = [BOAT[0] + 30, BOAT[1] - 22];
const FROM = unit([-0.66, 0.6, -0.42]);
/** The skin's colour in its light, at a place. */
function skin(x, y, close = 0) {
    const [t, w] = [back(x), line(x)];
    const v = clamp((y - t) / Math.max(8, w - t));
    const s = close ? 0.35 : 1.6;
    const f = close ? (a, b) => relief(a, b) + fine(a, b) * close : relief;
    const [hx, hy] = [(f(x + s, y) - f(x - s, y)) / (2 * s), (f(x, y + s) - f(x, y - s)) / (2 * s)];
    const phi = lerp(-0.1, 1.78, v ** 0.86);
    const slope = ((back(x + 6) - back(x - 6)) / 12) * (1 - v);
    const front = smooth(1290, 1500, x) ** 1.5;
    const n = unit([slope * 0.8 + front * 1.5 - hx * 0.55, Math.cos(phi) - -hy * 0.55, -Math.sin(phi)]);
    const key = Math.max(0, dot(n, FROM));
    const upward = n[1] * 0.5 + 0.5;
    // Slate above, paler where it is worn, and white below the mouth, where it is spotted.
    const m = mouth(x);
    const below = smooth(-3, 12, y - m) * smooth(1060, 1110, x) + smooth(0, 40, y - m) * smooth(1110, 1000, x) * smooth(930, 1000, x);
    const patch = fbm(x / 46 + 9, y / 30, 4);
    const dark = [stir(ink("#2E3950"), ink("#6D7489"), smooth(0.34, 0.78, patch) * 0.6), stir(ink("#12142E"), ink("#33396A"), smooth(0.4, 0.74, patch))];
    const white = [stir(ink("#CFCDCB"), ink("#8B8F9E"), smooth(0.46, 0.7, fbm(x / 40, y / 13, 3))), stir(ink("#5A628C"), ink("#373D6C"), smooth(0.46, 0.7, fbm(x / 40, y / 13, 3)))];
    const { rho } = toEye(x, y);
    let c = mixed(dark, white, below * 0.86);
    // Round the eye it is lighter, and a little rosy.
    c = mixed(c, [ink("#8D8593"), ink("#454A7C")], 0.55 * Math.exp(-Math.max(0, rho - 1) / 1.7));
    const cavity = clamp(0.62 + (f(x, y) - (f(x + s * 4, y + s * 3) + f(x - s * 4, y - s * 3) + f(x + s * 3, y - s * 4) + f(x - s * 3, y + s * 4)) / 4) * 0.13, 0.22, 1.25);
    const bounce = Math.max(0, -n[1] + 0.35) * smooth(0.5, 1, v);
    const day = [
        (key * 2.15 + 0.36 * upward + bounce * 0.5 + 0.12) * cavity,
        (key * 1.52 + 0.45 * upward + bounce * 0.62 + 0.15) * cavity,
        (key * 0.94 + 0.52 * upward + bounce * 0.44 + 0.2) * cavity,
    ];
    // By night the sea's own light comes up its side, and the lantern reaches as far as the eye.
    const shine = Math.exp(-(1 - v) * 5.5) * (0.6 + 0.8 * noise(x / 26, 4));
    const [lx, ly] = [LAMP[0] - x, LAMP[1] - y];
    const far = lx * lx + ly * ly;
    const way = unit([lx, -ly, -230]);
    const warm = Math.max(0, dot(n, way)) * (1 / (1 + far / 62000)) * 1.15;
    const night = [
        (0.3 * upward + 0.07) * cavity + warm * 3 * cavity,
        (0.36 * upward + 0.08 + shine * 0.75) * cavity + warm * 1.55 * cavity,
        (0.66 * upward + 0.16 + shine * 0.85) * cavity + warm * 0.6 * cavity,
    ];
    return [under(c[0], day), under(c[1], night)];
}
function paintSky(p) {
    const { rand } = p;
    p.depth = 60;
    for (let y = -460; y < LEVEL + 60; y += 16)
        p.stroke([-660, y], [2260, y], 28, sky(800, y), { brush: "flat" });
    for (const [w, l, n] of [[90, 380, 420], [44, 240, 800], [22, 160, 1100]]) {
        for (let i = 0; i < n; i++) {
            const [x, y] = [rand.between(-600, 2200), lerp(-440, LEVEL + 10, (i + rand()) / n)];
            p.dab(x, y, l * rand.between(0.6, 1.3), w * rand.between(0.6, 1.2), rand.normal() * 0.08 - 0.05, hand(p, sky(x, y), 0.014, 0.012), { from: 0.3, to: 0.2, dry: 0.5, streak: 0.16 }, rand.normal() * 0.06);
        }
    }
    // The stars, and the road of them.
    for (let i = 0; i < 90; i++) {
        const x = rand.between(-500, 2100);
        const y = -40 - (x - 800) * 0.467 + rand.normal() * 90;
        p.dab(x, y, rand.between(160, 340), rand.between(50, 110), -0.44 + rand.normal() * 0.2, [[0, 0, 0], stir(ink("#4A4796"), ink("#8E7FC0"), rand())], { brush: "air", alpha: 0, alphaNight: 0.14, streak: 1 });
    }
    for (let i = 0; i < 1500; i++) {
        const road = rand.chance(0.56);
        const x = rand.between(-560, 2160);
        const y = road ? -40 - (x - 800) * 0.467 + rand.normal() * 78 : rand.between(-430, LEVEL - 6);
        if (y > LEVEL - 4 || y < -440)
            continue;
        const r = rand() ** (road ? 9 : 5);
        p.dab(x, y, 1.3 + r * 3.2, 1.3 + r * 3, 0, [[0, 0, 0], times(stir(ink("#BFD0FF"), ink("#FFE3C4"), rand() ** 2), 0.5 + r * 3.4)], { brush: "disc", alpha: 0, alphaNight: smooth(LEVEL, 150, y) * rand.between(0.35, 1), streak: 0 });
    }
    p.dab(GLOW[0], GLOW[1], 1300, 1300, 0, [times(ink("#FFAE52"), 0.42), [0, 0, 0]], { brush: "glow", from: 1, to: 1 });
    // The steam, standing over the sea as cloud: a great bank behind the head, and lower ones along the edge of the world.
    const cloud = (clear) => (l, x, y) => through(haze(x, y), [
        stir(stir(ink("#7E9497"), ink("#D9B79A"), smooth(0.12, 0.55, l)), ink("#FFF0CC"), smooth(0.5, 0.95, l)),
        stir(stir(ink("#141437"), ink("#2D3468"), smooth(0.1, 0.6, l)), ink("#6D7DB4"), smooth(0.6, 1, l)),
    ], Math.min(1, clear * smooth(LEVEL + 8, LEVEL - 150, y) + 0.12));
    const steam = (x, wide, tall, count, clear, depth) => cumulus(p, { at: [x, LEVEL + 8], wide, high: tall, count, billow: 0.27, from: [-0.8, -0.6], tone: cloud(clear), touch: { depth }, thin: 0.12 });
    steam(470, 280, 66, 9, 0.4, 34);
    steam(1980, 460, 400, 9, 0.6, 30);
    steam(1230, 430, 300, 9, 0.62, 26);
    steam(1680, 330, 470, 7, 0.78, 22);
    steam(850, 300, 90, 9, 0.56, 20);
    steam(1430, 250, 176, 7, 0.9, 18);
    steam(-330, 300, 150, 7, 0.5, 26);
    mist(p, [-500, LEVEL - 26], [2200, LEVEL + 10], 44, [520, 40], haze, 0.6, 0.5, { depth: 14 });
}
function seaItself(p) {
    const { rand } = p;
    p.mirror(LEVEL, 14);
    const air = (y) => 0.86 * Math.exp(-(y - LEVEL) / 52);
    for (let y = LEVEL - 1; y < 1520; y += Math.max(1.6, (y - LEVEL) * 0.03))
        p.stroke([-1000, y + 2], [2600, y + 2], Math.max(5, (y - LEVEL) * 0.12), mixed([ink("#2C6A66"), ink("#11143C")], haze(800, y), air(y)), { brush: "flat", depth: Math.min(8, off(y)) });
    for (const [fine_, cover, long, shy] of [[1.6, 1.5, 9, 0], [0.95, 1.6, 11, 0], [0.5, 1.1, 12, 0.25]]) {
        let y = LEVEL + 1;
        while (y < 1430) {
            const d = y - LEVEL;
            const w = (d * 0.03 + 0.7) * fine_;
            const depth = Math.min(8, off(y));
            const n = (2700 / (w * long)) * cover;
            for (let i = 0; i < n; i++) {
                const [x, yy] = [rand.between(-560, 2160), y + rand.normal() * w * 0.7];
                if (rand.chance(shy))
                    continue;
                if (yy < LEVEL + 0.6)
                    continue;
                const { tone, h, angle } = water(x, yy);
                // By night a crest that breaks lights itself.
                const lit_ = smooth(0.7, 0.92, h) * smooth(0.5, 0.72, noise(x / 60 + 3, yy / 24)) * smooth(LEVEL + 20, LEVEL + 120, yy);
                const c = mixed(plus(tone, [0, 0, 0], times(ink("#1FC9BE"), lit_ * 0.5)), haze(x, yy), air(yy));
                p.dab(x, yy, w * long * rand.between(0.5, 1.5), w * rand.between(0.7, 1.35), angle * 0.55 + rand.normal() * 0.02, hand(p, c, 0.05, 0.03), { depth, from: 0.12, to: 0.08, dry: 0.3, streak: 0.3, sway: [0.14, 0.14] }, rand.normal() * 0.05);
            }
            y += w * 0.86;
        }
    }
    // The gold road, and flecks that catch it anywhere.
    for (let i = 0; i < 2300; i++) {
        const y = LEVEL + 4 + 1000 * rand() ** 1.7;
        const x = -60 + rand.normal() * (150 + (y - LEVEL) * 0.95) + (y - LEVEL) * 0.3;
        const w = ((y - LEVEL) * 0.012 + 0.6) * rand.between(0.5, 1.2);
        if (high(x, y) < 0.36)
            continue;
        p.dab(x, y, w * rand.between(4, 11), w, rand.normal() * 0.08, [times(ink("#FFD48A"), 1.25), times(ink("#9FC3FF"), 0.7)], { brush: "water", dry: 0, streak: 0.85, depth: Math.min(8, off(y)), alpha: 0.75, alphaNight: 0.1, from: 0.05, to: 0.05 });
    }
    // Lace on the crests, close to.
    for (let i = 0; i < 2400; i++) {
        const [x, y] = [rand.between(-500, 2100), 420 + 900 * rand() ** 0.8];
        if (high(x, y) < 0.8 || noise(x / 90, y / 40 + 7) < 0.52)
            continue;
        const w = (y - LEVEL) * 0.009;
        p.dab(x, y, w * rand.between(2, 8), w * rand.between(0.5, 1.1), rand.normal() * 0.3, [ink("#E9F1DE"), times(ink("#4FE0CF"), 0.9)], { brush: "dry", depth: off(y), alpha: 0.75, alphaNight: 0.8, sway: [0.2, 0.2] });
    }
}
// Far off, where the light is, the other end of it: another of its kind, going down. The low sun is behind it and to the
// left, so its edges are lit, its underside is in shade, and the water it has lifted runs off it.
function flukes(p) {
    const { rand } = p;
    const [fx, fy] = [232, 372];
    const depth = 1.75;
    const at = (x, y) => [fx + x, fy + y];
    const tone = (l, x, y) => through(haze(x, y), [stir(stir(ink("#1C2D3D"), ink("#6E6C68"), smooth(0, 0.55, l)), times(ink("#FFD08A"), 1.1), smooth(0.5, 1, l)), stir(stir(ink("#0A0B24"), ink("#2A3168"), smooth(0, 0.55, l)), ink("#8C9CDA"), smooth(0.5, 1, l))], 0.76);
    const place = (q, l) => tone(l, q[0], q[1]);
    const touch = { depth, dry: 0.12, streak: 0.3 };
    // The stock, rising, narrow from this side, keeled: lit on the left of the keel, dark on the right.
    const stock = (u, v) => at(lerp(lerp(-20, -7, v ** 0.7), lerp(27, 8, v ** 0.6), u) + 2.4 * Math.sin(v * 3), 7 - 62 * v);
    for (let i = 0; i < 10; i++)
        for (let j = 0; j < 12; j++)
            p.cell(stock(i / 10, j / 12), stock((i + 1) / 10, j / 12), stock((i + 1) / 10, (j + 1) / 12), place(stock((i + 0.5) / 10, j / 12), i < 3 ? 0.5 - i * 0.1 : 0.2 - 0.014 * i), depth);
    for (let i = 0; i < 70; i++) {
        const [u, v] = [rand(), rand.between(0, 0.8)];
        p.stroke(stock(u, v), stock(clamp(u + rand.normal() * 0.05), v + 0.2), rand.between(1, 2.6), hand(p, place(stock(u, v), clamp((u < 0.34 ? 0.56 - u * 0.7 : 0.2) + rand.normal() * 0.06)), 0.03), { ...touch, from: 0.3, to: 0.2 });
    }
    // Where the halves grow from it.
    for (let i = 0; i <= 12; i++)
        p.stroke(at(lerp(-10, 9, i / 12), -40), at(lerp(-4, 3, i / 12), -80 + 5 * Math.abs(i / 6 - 1)), 3.4, place(at(0, -60), 0.26 - 0.012 * i), { depth, brush: "flat" });
    for (const s of [-1, 1]) {
        // Each half: its leading edge, thick, sweeping out and over; its trailing one thin, notched where the two meet.
        const [edge, wake] = [spline([[6, -36], [22, -55], [54, -75], [94, -89], [130, -93], [146, -88]]), spline([[0, -80], [14, -99], [44, -110], [84, -112], [122, -103], [146, -88]])];
        const turn = s < 0 ? 1 : 0.84;
        const blade_ = (t, v) => {
            const [[x0, y0], [x1, y1]] = [edge(t), wake(t)];
            const x = lerp(x0, x1, v);
            return at(s * x * turn, lerp(y0, y1, v) + s * x * 0.07 + v * 2 * Math.sin(t * 13 + s) * (1 - t));
        };
        // From beneath it is dark by the leading edge and along the root, and thins to where the light comes through.
        const l = (t, v) => clamp(0.1 + 0.34 * smooth(0.35, 1, v) + 0.16 * smooth(0.3, 1, t) + (s < 0 ? 0.1 : 0) - 0.08 * smooth(0.3, 0, t));
        for (let i = 0; i < 30; i++)
            for (let j = 0; j < 6; j++) {
                const q = blade_((i + 0.5) / 30, (j + 0.5) / 6);
                p.cell(blade_(i / 30, j / 6), blade_((i + 1) / 30, j / 6), blade_((i + 1) / 30, (j + 1) / 6), place(q, l((i + 0.5) / 30, (j + 0.5) / 6)), depth);
            }
        for (let i = 0; i < 90; i++) {
            const [t, v] = [rand() * 0.9, rand.between(0.06, 0.9)];
            p.stroke(blade_(t, v), blade_(Math.min(1, t + rand.between(0.08, 0.2)), clamp(v + rand.between(0, 0.2))), rand.between(1, 2.8), hand(p, place(blade_(t, v), clamp(l(t, v) + rand.normal() * 0.05)), 0.03), { ...touch, from: 0.3, to: 0.1 });
        }
        const run = (v, n = 24) => Array.from({ length: n }, (_, i) => blade_((i / (n - 1)) * 0.995, v));
        p.line(run(1), (t) => 1.1 + 1.6 * Math.sin(t * 3), place(at(s * 60, -100), 1), { ...touch, alpha: 0.95 });
        p.line(run(0.03), (t) => 3.2 * (1 - t * 0.75), place(at(s * 60, -70), s < 0 ? 0.86 : 0.42), touch);
        // The water it has lifted: sheets from the hollow of each half, then strings of drops, falling straight.
        for (let i = 0; i < 26; i++) {
            const t = rand() ** 1.2 * 0.92;
            const [x, y] = blade_(t, rand.between(0, 0.16));
            const long = rand.between(12, 58) * (1 - t * 0.35);
            const wet = [stir(ink("#D9C79C"), times(ink("#FFF1CC"), 1.15), rand()), stir(ink("#4F5FA6"), ink("#B9C8F6"), rand())];
            p.stroke([x, y], [x + 1.5, Math.min(fy + 2, y + long)], rand.between(0.5, 1.5), wet, { depth, brush: "line", alpha: rand.between(0.25, 0.7), from: 0.5, to: 0.05 });
            for (let k = 0; k < 3; k++)
                p.dab(x + 1.6 + rand.normal() * 1.4, Math.min(fy + 2, y + long + rand() * 16), rand.between(1, 2.2), rand.between(0.8, 1.7), 1.57, wet, { depth, brush: "disc", alpha: rand.between(0.3, 0.8), streak: 0 });
        }
    }
    // Where it goes in: white water round it, and its own dark on the sea.
    for (let i = 0; i < 60; i++)
        p.dab(fx + 4 + rand.normal() * 26, fy + 13 + rand() * 26, rand.between(10, 34), rand.between(1, 2.4), 0, hand(p, tone(0.12, fx, fy), 0.05), { depth: off(fy + 14), alpha: 0.5, from: 0.1, to: 0.1 });
    for (let i = 0; i < 130; i++)
        p.dab(fx + 5 + rand.normal() * 34, fy + 7 + rand.normal() * 4, rand.between(5, 26), rand.between(0.8, 2.6), rand.normal() * 0.1, rand.chance(0.7) ? [ink("#FFF0CF"), ink("#63D6D2")] : tone(0.1, fx, fy), { depth: off(fy + 8), alpha: 0.7, from: 0.1, to: 0.1 });
    for (let i = 0; i < 40; i++)
        p.dab(fx + 4 + rand.normal() * 26, fy - 2 - 14 * rand() ** 2, rand.between(1, 3.4), rand.between(1, 2.6), 0, [ink("#FFEFCB"), ink("#8FD9E0")], { depth, brush: "disc", alpha: rand.between(0.2, 0.7), streak: 0 });
}
function whale(p) {
    const { rand } = p;
    p.depth = 1;
    // A ground of small exact pieces, then the brush along it, coarse to fine.
    const [step, rows] = [10, 26];
    for (let x = TAIL; x < NOSE - 1; x += step) {
        const x1 = Math.min(NOSE - 0.5, x + step);
        const y = (a, j) => lerp(back(a), line(a) + 7, j / rows);
        for (let j = 0; j < rows; j++)
            p.cell([x, y(x, j)], [x, y(x, j + 1)], [x1, y(x1, j + 1)], skin((x + x1) / 2, (y(x, j + 0.5) + y(x1, j + 0.5)) / 2), deep(x), deep(x1));
    }
    const lay = (w, long, n, touch = {}) => {
        for (let i = 0; i < n; i++) {
            const x = rand.between(TAIL + 8, NOSE - 6);
            const [t, b] = [back(x), line(x) + 5];
            if (b - t < w * 1.2)
                continue;
            const v = rand();
            const y = lerp(t + w * 0.55, b, v);
            const angle = Math.atan(lerp((back(x + 9) - back(x - 9)) / 18, (line(x + 9) - line(x - 9)) / 18, v)) + rand.normal() * 0.1;
            const l = Math.min(long * rand.between(0.5, 1.3), (NOSE - x) * 1.7);
            const [dx, dy] = [(Math.cos(angle) * l) / 2, (Math.sin(angle) * l) / 2];
            if (y - dy - w * 0.4 < back(x - dx) || y + dy - w * 0.4 < back(Math.min(NOSE - 2, x + dx)))
                continue;
            if (toEye(x, y).rho < 1.5)
                continue;
            p.stroke([x - dx, y - dy], [x + dx, y + dy], w * rand.between(0.7, 1.25), hand(p, skin(x, y), 0.045, 0.03), { depth: deep(x), from: 0.4, to: 0.15, dry: 0.4, streak: 0.42, ...touch });
        }
    };
    lay(20, 84, 700);
    lay(10, 52, 2100);
    lay(5.4, 34, 5200);
    lay(2.8, 22, 7600, { dry: 0.5 });
    // The pleats of its throat, and the line of its mouth, drawn.
    const drawn = (from, to, y, width, tone, alpha = 1) => {
        // Only where it stands clear of the sea.
        while (from < to && y(from) > line(from) - 5)
            from += 4;
        while (to > from && y(to) > line(to) - 5)
            to -= 4;
        if (to - from < 60)
            return;
        const n = Math.ceil((to - from) / 14);
        p.line(Array.from({ length: n + 1 }, (_, i) => { const x = lerp(from, to, i / n); return [x, y(x)]; }), (t) => width * Math.sin(clamp(t * 0.94 + 0.05) * 3.1), (t) => { const x = lerp(from, to, t); return tone(x, y(x)); }, { depth: 1, alpha, dry: 0.1 });
    };
    for (let k = 1; k <= 7; k++) {
        const y = (x) => mouth(x) + ((k * Math.PI) / 15) * Math.max(30, line(x) + 26 - mouth(x));
        drawn(1000 + k * 9, 1470 - k * 8, y, 3, (x, yy) => lit(skin(x, yy), 0.42), 0.8);
        drawn(1010 + k * 9, 1450 - k * 8, (x) => y(x) + 3.4, 1.2, (x, yy) => lit(skin(x, yy + 2), 1.35), 0.7);
    }
    drawn(1078, 1492, mouth, 5, () => [ink("#141A28"), ink("#05061A")]);
    drawn(1090, 1480, (x) => mouth(x) + 5.4, 2, (x, y) => lit(skin(x, y + 5), 1.25), 0.8);
    // Its rim, where the light runs along the back, laid in exact pieces so that it stays on the back as the eye comes near.
    for (let i = 0; i < 240; i++) {
        const [x0, x1] = [lerp(TAIL + 60, NOSE - 8, i / 240), lerp(TAIL + 60, NOSE - 8, (i + 1) / 240)];
        const l = smooth(1420, 700, x0);
        const wide = 3.4 * Math.sin(clamp((i / 240) * 0.9 + 0.06) * 3.1) ** 0.4 * (0.55 + 0.7 * noise(x0 / 34, 6));
        p.cell([x0, back(x0) - 0.9], [x0, back(x0) - 0.9 + wide], [x1, back(x1) - 0.9 + wide], hand(p, [stir(ink("#9FB0AE"), times(ink("#FFD79B"), 1.25), l), stir(ink("#3C4A86"), ink("#6A86C8"), l)], 0.03), deep(x0), deep(x1));
    }
    // A small fin, far down the back.
    for (let i = 0; i < 40; i++) {
        const t = i / 39;
        p.stroke([516 + 44 * t, back(516 + 44 * t) + 3], [548 + 20 * t ** 2, back(548) - 27 * (1 - t ** 1.6)], 3.4, hand(p, lit(skin(540, 440), 0.7 + 0.5 * (1 - t)), 0.04), { depth: deep(540), from: 1, to: 0.7, dry: 0 });
    }
    // Knobs along the lip and the jaw, each with its one hair.
    const knobs = [
        [1168, 506, 5], [1206, 492, 6], [1248, 484, 7], [1292, 482, 6], [1334, 487, 7.5], [1376, 498, 6], [1414, 513, 7], [1448, 534, 5.4], [1230, 452, 4], [1318, 452, 5], [1392, 470, 4.4],
        [1452, 590, 5], [1410, 580, 6], [1356, 566, 5], [1300, 556, 4], [1470, 624, 4.6],
    ];
    for (const [x, y, r] of knobs) {
        p.dab(x + r * 0.4, y + r * 0.5, r * 2.4, r * 1.7, 0.3, lit(skin(x, y), 0.62), { brush: "body", dry: 0.2, alpha: 0.7 });
        for (let i = 0; i < 26; i++) {
            const [a, q] = [rand() * 6.283, Math.sqrt(rand()) * 0.86];
            const [nx, ny] = [Math.cos(a) * q, Math.sin(a) * q];
            const l = clamp(0.5 - nx * 0.42 - ny * 0.5);
            p.dab(x + nx * r, y + ny * r * 0.86, r * 0.8, r * 0.34, a + 1.57, hand(p, plus(lit(skin(x, y), 0.7 + 0.5 * l), times(ink("#FFD9A6"), 0.18 * l ** 3), times(ink("#5A78C0"), 0.2 * l ** 3)), 0.06), { from: 0.4, to: 0.2 }, 0.2);
        }
        p.dab(x - r * 0.34, y - r * 0.4, r * 0.7, r * 0.3, -0.7, [times(ink("#FFF1D6"), 1.1), ink("#9FBCEB")], { alpha: 0.85, dry: 0.3 });
        if (rand.chance(0.4))
            p.curve([x, y - r * 0.3], [x - r * 0.4, y - r * 1.4], [x - r * 1.1, y - r * 1.9], 0.7, [ink("#E9D9BC"), ink("#7C8CC0")], { brush: "line", alpha: 0.7, to: 0.1 });
    }
    // Barnacles, on the chin, the lip and the brow; a few have come as far as the eye.
    const barnacle = (x, y, r) => {
        p.dab(x + r * 0.2, y + r * 0.3, r * 2.5, r * 2.3, 0, lit(skin(x, y), 0.5), { brush: "disc", alpha: 0.6 });
        for (let i = 0; i < 11; i++) {
            const a = (i / 11) * 6.283 + rand() * 0.3;
            const l = clamp(0.5 - Math.cos(a) * 0.36 - Math.sin(a) * 0.4);
            p.stroke([x + Math.cos(a) * r * 0.32, y + Math.sin(a) * r * 0.3], [x + Math.cos(a) * r, y + Math.sin(a) * r * 0.92], r * 0.62, hand(p, [stir(ink("#5F646C"), ink("#F3E6CC"), l), stir(ink("#23284C"), ink("#7F8FC0"), l)], 0.08), { from: 0.5, to: 0.8, dry: 0.2 });
        }
        p.dab(x, y, r * 0.8, r * 0.62, 0.3, [ink("#1B2029"), ink("#060718")], { brush: "disc" });
    };
    for (const [x, y, n, wide, r] of [[1452, 640, 26, 26, 4.4], [1412, 610, 14, 20, 3.4], [1300, 652, 12, 34, 3], [1246, 396, 12, 24, 3.4], [1104, 404, 9, 18, 2.8], [980, 520, 5, 12, 2], [1118, 536, 5, 9, 1.5], [1010, 604, 4, 7, 1.2]]) {
        for (let i = 0; i < n; i++) {
            const [bx, by] = [x + rand.normal() * wide, y + rand.normal() * wide * 0.5];
            if (by < back(bx) + 6 || by > line(bx) - 4)
                continue;
            barnacle(bx, by, r * rand.between(0.5, 1.2));
        }
    }
    // Old scars, and water still running off it.
    for (let i = 0; i < 46; i++) {
        const [x, y] = [rand.between(560, 1440), 0];
        const yy = lerp(back(x) + 18, line(x) - 24, rand());
        if (toEye(x, yy).rho < 3 || line(x) - back(x) < 60)
            continue;
        const l = rand.between(18, 90);
        const a = rand.normal() * 0.5 + 0.2;
        p.stroke([x, yy], [x + Math.cos(a) * l, yy + Math.sin(a) * l * 0.6], rand.between(0.7, 1.6), lit(skin(x, yy), 1.55), { brush: "line", depth: deep(x), alpha: rand.between(0.3, 0.75), to: 0.1 }, rand.normal() * 0.1);
    }
    for (let i = 0; i < 70; i++) {
        const x = rand.between(620, 1440);
        const [y0, y1] = [lerp(back(x), line(x), rand.between(0.72, 0.86)), lerp(back(x), line(x), rand.between(0.9, 1))];
        if (Math.abs(x - EYE[0]) < 90)
            continue;
        p.line([[x, y0], [x + 3, lerp(y0, y1, 0.4)], [x + 1, lerp(y0, y1, 0.7)], [x + 5, y1]], rand.between(0.7, 2), lit(skin(x, (y0 + y1) / 2), 1.5), { brush: "line", depth: deep(x), alpha: rand.between(0.2, 0.5), from: 0.1, to: 0.3 });
    }
}
// It is so old that something has taken root on it.
function garden(p) {
    const { rand } = p;
    const x0 = 690;
    const depth = deep(x0);
    const [gold, wine] = [[ink("#C9A24C"), ink("#2E3568")], [ink("#4F6A4A"), ink("#151A3C")]];
    for (let i = 0; i < 260; i++) {
        const x = x0 + rand.normal() * 78;
        const y = back(x) + rand.between(-1, 7);
        p.dab(x, y, rand.between(7, 20), rand.between(3, 6), Math.atan(-0.2) + rand.normal() * 0.2, hand(p, mixed(wine, gold, clamp(0.5 - (y - back(x)) / 10 + rand.normal() * 0.2)), 0.1), { depth });
    }
    for (let i = 0; i < 210; i++) {
        const x = x0 + rand.normal() * 72;
        const h = rand.between(5, 13);
        p.curve([x, back(x) + 2], [x + h * 0.1, back(x) - h * 0.6], [x + h * rand.between(0.1, 0.7), back(x) - h], 1.1, hand(p, rand.chance(0.6) ? [ink("#F0CE82"), ink("#4A5A9A")] : wine, 0.1), { depth, brush: "line", from: 1, to: 0.1, sway: [0, 0.4] });
    }
    branch(p, x0, back(x0) + 3, -1.5, 30, 6, 3, () => [ink("#3B2E33"), ink("#0B0B22")], { depth, sway: [0, 0.2] }, -0.05);
    // Its crown, round, a little combed by the wind; the light comes in low from the left.
    const [cx, cy] = [x0 + 5, back(x0) - 62];
    for (const [x, y, r] of [[-37, 17, 0.9], [-14, 22, 1], [13, 21, 1], [39, 17, 1], [-40, 2, 1], [-12, 5, 1.2], [18, 4, 1.2], [6, -4, 1.3], [47, 2, 0.9], [-26, -13, 1], [2, -20, 1.1], [29, -14, 1.1], [58, 10, 0.6]])
        leaves(p, {
            at: [cx + x, cy + y], size: [21 * r, 16 * r], count: 90, leaf: 5.4, clumps: 8, from: [-0.9, -0.4], maples: 0.3, through: 0.26,
            tone: (l0, X, Y, shone) => {
                const l = clamp(l0 - 0.003 * (X - cx) - 0.004 * (Y - cy));
                return [shone ? times(stir(ink("#F0622E"), ink("#FFB84E"), l), 1.2) : stir(stir(ink("#5A2430"), ink("#B9432C"), smooth(0, 0.55, l)), ink("#FFB35E"), smooth(0.5, 1, l)), stir(ink("#0D0B22"), ink("#4F4A82"), l)];
            },
            touch: { depth, sway: [0.2, 0.5] },
        });
}
function breath(p) {
    const { rand } = p;
    const [bx, by] = [1016, 326];
    const tone = (l) => [stir(ink("#C9C6B0"), times(ink("#FFF2CF"), 1.15), l), stir(ink("#39427C"), ink("#A9BCEB"), l)];
    for (let i = 0; i < 150; i++) {
        const t = rand() ** 0.75;
        const side = rand.chance(0.5) ? -1 : 1;
        const x = bx + side * (6 + 34 * t) + rand.normal() * (3 + 26 * t) + 26 * t * t;
        const y = by - 200 * t + 46 * t * t + rand.normal() * 9 * t;
        p.dab(x, y, 26 + 62 * t, 15 + 44 * t, -1.5 + side * 0.34 + rand.normal() * 0.3, tone(clamp(0.8 - (x - bx) / 160)), { brush: "air", depth: 1.05, alpha: 0.24 * (1 - t * 0.7), alphaNight: 0.16 * (1 - t * 0.7), streak: 0.9, sway: [0.8 * t, 1] });
    }
    for (let i = 0; i < 420; i++) {
        const t = rand() ** 0.6;
        const side = rand.chance(0.5) ? -1 : 1;
        const [x, y] = [bx + side * 40 * t + rand.normal() * (4 + 34 * t) + 20 * t * t, by - 208 * t + 60 * t * t + rand.normal() * 12];
        p.dab(x, y, rand.between(1.2, 3.4), rand.between(1.1, 2.8), rand() * 3, tone(rand()), { brush: "disc", depth: 1.04, alpha: rand.between(0.3, 0.9), alphaNight: 0.5, sway: [0.3, 0.3], streak: 0 });
    }
    // Gulls, that follow it wherever it goes.
    for (const [x, y, s, a, beat] of [[884, 214, 21, -0.2, 0.8], [1150, 236, 17, 0.15, -0.3], [946, 128, 13, 0.1, 0.5], [780, 268, 15, -0.1, 0.2], [1236, 158, 12, -0.3, 0.9], [612, 330, 12, 0.2, -0.4], [840, 312, 10, -0.15, 0.6]]) {
        const [c, n] = [Math.cos(a), Math.sin(a)];
        const q = (u, v) => [x + (u * c - v * n) * s, y + (u * n + v * c) * s];
        const [white, shade] = [[ink("#FFF4DC"), ink("#8090CC")], [ink("#7F8E92"), ink("#2B3060")]];
        const touch = { depth: 1.5, dry: 0 };
        p.curve(q(0.05, 0), q(0.5, -0.5 * beat - 0.2), q(1.25, -0.24 * beat + 0.06), s * 0.2, shade, { ...touch, from: 1, to: 0.03 });
        p.curve(q(-0.44, 0.05), q(0, -0.08), q(0.5, 0.05), s * 0.22, white, { ...touch, from: 0.4, to: 0.2 });
        p.curve(q(-0.05, 0), q(-0.5, -0.55 * beat - 0.22), q(-1.2, -0.2 * beat + 0.02), s * 0.2, white, { ...touch, from: 1, to: 0.03 });
    }
}
/** The sea along its side: a dark of it in the water, then the white the water makes against it. */
function wash(p) {
    const { rand } = p;
    for (let i = 0; i < 1500; i++) {
        const x = rand.between(TAIL - 6, NOSE + 16);
        const t = rand() ** 1.5;
        const long = (line(x) - back(Math.min(x, NOSE - 2))) * 0.62;
        const y = line(x) + 2 + t * long;
        const { tone, h } = water(x, y);
        const dark = skin(clamp(x, TAIL + 10, NOSE - 10), lerp(line(x), back(Math.min(x, NOSE - 4)), t * 0.7));
        p.dab(x + rand.normal() * 6, y, rand.between(12, 52), rand.between(1.6, 5) * (0.5 + t), rand.normal() * 0.05, hand(p, mixed(tone, lit(dark, 0.55, 0.9), 0.78 - h * 0.34), 0.06), { depth: held(off(y)), alpha: 0.72 * (1 - t * 0.8), from: 0.08, to: 0.08, dry: 0.25, sway: [0.2, 0.2] });
    }
    for (let i = 0; i < 1300; i++) {
        const x = rand.between(TAIL - 10, NOSE + 14);
        const k = rand() ** 2.4;
        const y = line(x) + 1 + k * 26 * smooth(TAIL, 900, x) + 2.4 * Math.sin(x / 17);
        const s = lerp(0.5, 1, smooth(TAIL, 900, x));
        p.dab(x, y, rand.between(4, 22) * s, rand.between(0.8, 3) * s * (1 - k * 0.5), Math.atan((line(x + 5) - line(x - 5)) / 10) + rand.normal() * 0.14, hand(p, [stir(ink("#A9CDBE"), ink("#FFF6E0"), rand()), times(stir(ink("#155C80"), ink("#7FEFE2"), rand() ** 2 * (1 - k)), 0.95)], 0.04), { brush: rand.chance(0.5) ? "dry" : "body", depth: held(off(y)), alpha: 0.85 * (1 - k * 0.6), from: 0.2, to: 0.1, sway: [0.22, 0.22] });
    }
}
const oak = (l) => [stir(ink("#3A2427"), ink("#D9905A"), l), stir(ink("#0B0A1E"), ink("#C98A52"), l * 0.8)];
const cloth = (l) => [stir(ink("#A8503A"), times(ink("#FFB676"), 1.12), l), stir(ink("#2A1830"), ink("#C9683C"), l)];
/** The boat itself: its sails, its hull, and who has sailed it here. `q` puts a place on it into the picture and `s` is
    its size there, for it is seen twice, on the sea and in the eye. */
function boat(p, q, s, touch) {
    const { rand } = p;
    const swell = (u) => Math.sin(clamp(u, 0.001, 0.999) * Math.PI);
    const rim = (u) => q(lerp(-34, 38, u), -10 + 5 * swell(u) - 5 * u ** 3);
    const keel = (u) => q(lerp(-29, 32, u), 0.6 + 2.6 * swell(u));
    // The mast, its sail full, the light coming through.
    p.stroke(q(3, -6), q(0.6, -92), 1.7 * s, oak(0.4), { ...touch, from: 1, to: 0.7 });
    const [head, foot] = [[1, -88], [2.4, -19]];
    for (let i = 0; i < 40; i++) {
        const t = (i + 0.5) / 40;
        const full = Math.sin(clamp(t * 0.8 + 0.14) * 3.14);
        const [a, b] = [q(lerp(head[0], foot[0], t), lerp(head[1], foot[1], t)), q(2 - 5 - 26 * t ** 0.7 - 8 * full, lerp(-88, -14, t) + 4 * full)];
        p.curve(a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 2.7 * s], b, 2.6 * s, hand(p, cloth(clamp(0.44 + 0.5 * full - 0.3 * t + rand.normal() * 0.05)), 0.03), { ...touch, from: 1, to: 1, sway: [0.03, 0.12] });
    }
    for (const t of [0.24, 0.45, 0.66, 0.85]) {
        const full = Math.sin(clamp(t * 0.8 + 0.14) * 3.14);
        p.stroke(q(1.2, lerp(-88, -19, t)), q(-3 - 26 * t ** 0.7 - 8 * full, lerp(-88, -14, t) + 4 * full), 0.54 * s, cloth(0), { ...touch, brush: "line", alpha: 0.6 });
    }
    for (let i = 0; i < 20; i++) {
        const t = i / 19;
        p.stroke(q(3 + t * 1.4, -78 + t * 62), q(3.6 + 27 * t, -76 + 60 * t), 3.2 * s, hand(p, cloth(0.94 - 0.5 * t), 0.03), { ...touch, from: 1, to: 0.9, alpha: 0.96 });
    }
    p.stroke(q(2, -92), q(12, -94.5), 2.3 * s, [ink("#F4D28A"), ink("#6E6CA8")], { ...touch, brush: "leaf", sway: [0.02, 0.4] });
    // The hull.
    const [n, m] = [24, 5];
    for (let i = 0; i < n; i++)
        for (let j = 0; j < m; j++) {
            const f = (u, v) => { const [a, b] = [rim(u), keel(u)]; return [lerp(a[0], b[0], v), lerp(a[1], b[1], v)]; };
            p.cell(f(i / n, j / m), f((i + 1) / n, j / m), f((i + 1) / n, (j + 1) / m), oak(0.62 - 0.34 * (i / n) - 0.06 * j), touch.depth);
        }
    for (const v of [0.34, 0.66])
        p.line(Array.from({ length: 11 }, (_, i) => { const [a, b] = [rim(i / 10), keel(i / 10)]; return [lerp(a[0], b[0], v), lerp(a[1], b[1], v)]; }), 0.62 * s, oak(0), { ...touch, alpha: 0.7 });
    fox(p, ...q(20, -6.4), 27 * s, (l) => [stir(ink("#5A251C"), stir(ink("#D2652B"), ink("#FFC07A"), smooth(0.5, 1, l)), smooth(-0.3, 0.6, l)), stir(ink("#0B0A1E"), stir(ink("#8A4526"), ink("#FFB264"), smooth(0.5, 1, l)), smooth(-0.1, 0.8, l))], (l) => [stir(ink("#B9AFA8"), ink("#FFF4DE"), l), stir(ink("#3A3350"), ink("#FFD9A0"), l)], { depth: touch.depth }, -1, 0.5);
    p.line(Array.from({ length: 13 }, (_, i) => rim(i / 12)), 1.8 * s, oak(0.95), touch);
    p.line(Array.from({ length: 13 }, (_, i) => { const [x, y] = keel(i / 12); return [x, y + 0.6 * s]; }), 1.2 * s, [ink("#F1F3DC"), ink("#58E0D2")], { ...touch, alpha: 0.8 });
}
// A small boat on the open sea. It looks up.
function sail(p) {
    const { rand } = p;
    const depth = off(BOAT[1]);
    const [bx, by] = BOAT;
    const s = 1.12;
    const q = (x, y) => [bx + x * s, by + y * s];
    const touch = { depth, dry: 0.1 };
    // In the water under it.
    for (let i = 0; i < 190; i++) {
        const t = rand();
        const sail_ = t > 0.22;
        const x = sail_ ? 4 + rand.normal() * 13 * (1.2 - t) : rand.normal() * 20;
        p.dab(...q(x + Math.sin(t * 20) * 3, 4 + t * 84), rand.between(6, 22) * s, rand.between(1, 2.8), 0, hand(p, sail_ ? lit(cloth(0.4), 0.62, 0.55) : oak(0.06), 0.1), { depth, alpha: 0.62 * (1 - t * 0.75), from: 0.08, to: 0.08, sway: [0.2, 0.2] });
    }
    boat(p, q, s, touch);
    // Its lantern, on a pole at the stern.
    const [lx, ly] = q(-31, -26);
    p.stroke(q(-32, -8), q(-31, -27), 1.1, oak(0.3), touch);
    p.dab(lx, ly, 230, 230, 0, [times(ink("#FFB45A"), 0.12), times(ink("#FF9C3E"), 0.55)], { brush: "glow", depth, from: 1, to: 1 });
    p.stroke([lx, ly - 3], [lx, ly + 3], 4.4, [times(ink("#FFD48A"), 1.3), times(ink("#FFC878"), 3.2)], { ...touch, from: 1, to: 1 });
    p.stroke([lx - 2.6, ly - 3.6], [lx + 2.6, ly - 3.6], 1.2, oak(0), touch);
    p.stroke([lx - 2.6, ly + 3.6], [lx + 2.6, ly + 3.6], 1.2, oak(0), touch);
    for (let i = 0; i < 34; i++)
        p.dab(lx + rand.normal() * 3, by + 8 + i * 3.4, rand.between(6, 20), 1.7, 0, [times(ink("#FFD48A"), 0.8), times(ink("#FFB45A"), 1.7)], { brush: "water", dry: 0, streak: 0.8, depth, alpha: 0.24 * (1 - i / 36), alphaNight: 0.72 * (1 - i / 36), from: 0.05, to: 0.05 });
    for (let i = 0; i < 60; i++)
        p.dab(...q(-34 - rand() * 60, 2 + rand() * 9), rand.between(5, 20), rand.between(0.7, 1.7), 0.05, [ink("#EAF1DE"), ink("#4FE0CF")], { depth, alpha: 0.6 * rand(), brush: "dry", sway: [0.2, 0.2] });
}
// ---- The eye.
function eye(p) {
    const { rand } = p;
    const [ex, ey] = EYE;
    const c = [ex, ey - 1];
    const R = 24.5;
    const at = (r, a) => [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r];
    // The ball, dark at its corners, a little blue where it is white.
    for (let i = 0; i < 30; i++) {
        const y = -23 + i * 1.55;
        p.stroke([ex - 40, ey + y], [ex + 40, ey + y], 2.6, mixed([ink("#4D5A70"), ink("#141736")], [ink("#8E99A8"), ink("#353C72")], smooth(-10, 14, y) * 0.8), { brush: "flat" });
    }
    for (let i = 0; i < 700; i++) {
        const [x, y] = [rand.between(-36, 36), rand.between(-20, 17)];
        const side = Math.abs(x) / 36;
        p.dab(ex + x, ey + y, rand.between(3, 9), rand.between(0.4, 1.1), Math.atan2(y, x) * 0.6 * Math.sign(x) + rand.normal() * 0.12, hand(p, [stir(stir(ink("#5E6A80"), ink("#97A0AC"), smooth(-12, 12, y)), ink("#5B4548"), smooth(0.72, 1, side) * 0.8), stir(ink("#2C3468"), ink("#141430"), smooth(0.7, 1, side))], 0.06), { from: 0.2, to: 0.1, alpha: 0.7 });
    }
    // The iris: a dark ring, then fibres, amber and moss, burning low on the side away from the light.
    for (let k = 0; k < 24; k++) {
        const r = R * (1 - k / 24);
        p.dab(c[0], c[1], r * 2, r * 2, 0, [stir(ink("#120E12"), ink("#7A4416"), smooth(0, 0.3, k / 24)), stir(ink("#05050F"), ink("#2B1D2A"), smooth(0, 0.3, k / 24))], { brush: "disc", streak: 0.1 });
    }
    const glow = (a, r) => clamp(0.42 + 0.5 * Math.cos(a - 1.0) * (r / R) + (fbm(Math.cos(a) * 3 + 4, Math.sin(a) * 3 + r / 9, 3) - 0.5) * 0.9);
    const iris = (l, r) => {
        const out = smooth(R * 0.8, R, r);
        const inner = smooth(15, 11, r);
        const day = stir(stir(stir(ink("#3A1D10"), ink("#A2581A"), smooth(0, 0.5, l)), ink("#F4B64A"), smooth(0.5, 1, l)), ink("#7F8A4A"), inner * 0.45);
        const night = stir(stir(ink("#0C0812"), ink("#5E3218"), smooth(0.1, 0.6, l)), ink("#E08A3A"), smooth(0.6, 1.05, l));
        return [stir(day, ink("#0F0B10"), out * 0.9), stir(night, ink("#04040C"), out * 0.9)];
    };
    for (const [n, w, long] of [[420, 1.5, 9], [1100, 0.7, 7], [2100, 0.3, 5]]) {
        for (let i = 0; i < n; i++) {
            const a = rand() * 6.2832;
            const r0 = lerp(9, R - 0.4, rand());
            const r1 = Math.min(R - 0.2, r0 + long * rand.between(0.5, 1.3));
            const m = (r0 + r1) / 2;
            // One cut short at the rim is made thin as well, or it would stand out past it.
            const l = glow(a, m) + rand.normal() * 0.2;
            p.stroke(at(r0, a), at(r1, a + rand.normal() * 0.06), Math.min(w * rand.between(0.6, 1.3), (r1 - r0) * 0.36), hand(p, iris(l, m), 0.1), { from: 0.5, to: 0.2, dry: 0.3 }, rand.normal() * 0.07);
        }
    }
    // Where the fibres part and meet again, half way out; and freckles, as old eyes have.
    for (let i = 0; i < 260; i++) {
        const a = (i / 260) * 6.2832 + rand.normal() * 0.03;
        const r = 15.6 + 1.7 * Math.sin(a * 7) + rand.normal() * 0.9;
        p.stroke(at(r - 0.4, a), at(r + 0.5 + rand.normal() * 0.6, a + 0.05), 0.34, hand(p, iris(glow(a, r) + 0.26, r), 0.1), { from: 0.5, to: 0.2, alpha: 0.8 }, rand.normal() * 0.2);
    }
    for (let i = 0; i < 34; i++) {
        const [r, a] = [rand.between(12, 20.5), rand() * 6.28];
        p.dab(...at(r, a), rand.between(0.5, 1.7), rand.between(0.4, 1.1), rand() * 3, [ink("#2A140E"), ink("#0A060C")], { alpha: 0.75 });
    }
    // The lid's shade on it.
    for (let i = 0; i < 26; i++)
        p.dab(ex + rand.normal() * 20, ey - 17 + rand() * 6, 34, 13, 0, [ink("#0C0C16"), ink("#03030C")], { brush: "air", alpha: 0.4 });
    p.opening();
    // What it sees: the evening, the edge of the sea, and the boat. It lies on the wet of the eye, so it is bent as the ball
    // is, it is laid in the same short strokes, the iris shows through it, and it slides off as one comes in.
    const wet = { depth: 0.982 };
    const [wx, wy] = [ex - 9.6, ey - 8.6];
    const [wide, tall] = [9.6, 6.9];
    // A place in what is seen, -1 to 1 each way, put on the ball: level things bow, and all of it leans to the left.
    const ball = (x, y) => {
        const [a, b] = [x * wide * (1 - 0.1 * x * x), y * tall * (1 - 0.06 * y * y) + 1.7 * x * x];
        const lean = -0.2;
        return [wx + a * Math.cos(lean) - b * Math.sin(lean), wy + a * Math.sin(lean) + b * Math.cos(lean)];
    };
    const EDGE = 0.22;
    const view = (x, y) => {
        if (y < EDGE) {
            const t = clamp((y + 1) / (1 + EDGE));
            const cloud = smooth(0.5, 0.66, fbm(x * 1.6 + 7, y * 3.4 + 2, 3)) * smooth(-0.3, 0.6, x);
            return [stir(stir(ink("#A9C6B8"), times(ink("#FFE0A0"), 1.22), t), ink("#FBE9CC"), cloud * 0.6), stir(stir(ink("#232A66"), ink("#7C92D4"), t), ink("#A4B2E4"), cloud * 0.35)];
        }
        // The sea turns gold where it leans to the light, as it does out there.
        const gold = smooth(0.46, 0.6, fbm(x * 5 + 3, (y - EDGE) * 26 + 1, 3)) * smooth(0.9, -0.6, x);
        return [stir(ink("#2C6F6C"), ink("#F2CF94"), gold), stir(ink("#121A4C"), ink("#5C74BC"), gold)];
    };
    for (const [n, long, thick, alpha] of [[150, 5.4, 1.4, 0.34], [420, 3.2, 0.8, 0.42], [760, 1.8, 0.4, 0.5]])
        for (let i = 0; i < n; i++) {
            const [a, r] = [rand() * 6.2832, Math.sqrt(rand()) * 1.12];
            const [x, y] = [Math.cos(a) * r, Math.sin(a) * r];
            // Its edge is no line: it goes as the wet goes.
            const there = smooth(1.12, 0.6, r + (fbm(x * 2.4 + 5, y * 2.4, 2) - 0.5) * 0.5);
            if (there < 0.05)
                continue;
            const half = (long * rand.between(0.5, 1.2)) / wide / 2;
            p.curve(ball(x - half, y), ball(x, y), ball(x + half, y), thick * rand.between(0.7, 1.3), hand(p, view(x, y), 0.05), { ...wet, from: 0.2, to: 0.1, dry: 0.35, streak: 0.3, alpha: alpha * there, alphaNight: alpha * there * 0.72 });
        }
    const k = 0.062;
    const seen_ = (x, y) => ball(0.1 + (x * k) / wide, EDGE + 0.13 + (y * k) / tall);
    for (let i = 0; i < 40; i++) {
        const t = rand();
        p.dab(...seen_(2 + rand.normal() * 13, 5 + t * 34), rand.between(0.5, 1.6), rand.between(0.1, 0.24), -0.2, hand(p, lit(cloth(0.4), 0.7, 0.6), 0.08), { ...wet, alpha: 0.55 * (1 - t), from: 0.1, to: 0.1 });
    }
    boat(p, seen_, k, { ...wet, dry: 0.1 });
    p.dab(...seen_(-31, -26), 0.34, 0.4, 0, [times(ink("#FFD48A"), 1.3), times(ink("#FFC878"), 3.2)], { ...wet, brush: "disc" });
    p.dab(...seen_(-31, -26), 5, 5, 0, [[0, 0, 0], times(ink("#FF9C3E"), 0.6)], { ...wet, brush: "glow", from: 1, to: 1 });
    // The iris again, over the edge of it.
    for (let i = 0; i < 420; i++) {
        const [a, r] = [rand.between(-3.05, -1.35), rand.between(11.5, 21)];
        const [x, y] = at(r, a);
        const near_ = Math.hypot((x - wx) / wide, (y - wy) / tall);
        if (near_ < 0.46)
            continue;
        const l = glow(a, r) + rand.normal() * 0.2;
        p.stroke(at(r - 1.6, a), at(r + rand.between(1, 3), a + rand.normal() * 0.05), rand.between(0.2, 0.5), hand(p, iris(l, r), 0.1), { ...wet, from: 0.5, to: 0.15, dry: 0.3, alpha: 0.24 + 0.3 * smooth(0.5, 0.9, near_) }, rand.normal() * 0.07);
    }
    // The lids and the folds round them: a ground in rings, then the brush along the folds, finer and finer.
    const tone = (x, y, close) => {
        const { rho, v } = toEye(x, y);
        const c = skin(x, y, close);
        // The edge of the upper lid turns under, into shade; the lower one is wet, and shines.
        const edge = 1 - smooth(1, 1.14, rho);
        return v < 0 ? lit(c, 1 - edge * 0.72) : plus(lit(c, 1 - edge * 0.2), times(ink("#FFC9A0"), edge * 0.1), times(ink("#3A4A9A"), edge * 0.06));
    };
    const [rings, turns] = [34, 90];
    const out = (k) => 1.0 + 1.15 * (k / rings) ** 1.4;
    const grid = Array.from({ length: rings + 1 }, (_, i) => Array.from({ length: turns + 1 }, (_, j) => fromEye(out(i), (j / turns) * 6.28318)));
    for (let i = rings - 1; i >= 0; i--)
        for (let j = 0; j < turns; j++) {
            const [a, b, d] = [grid[i][j], grid[i][j + 1], grid[i + 1][j + 1]];
            p.cell(a, b, d, tone((a[0] + d[0]) / 2, (a[1] + d[1]) / 2, 0.5));
        }
    for (const [n, w, long, far, close] of [[1500, 3.4, 15, 3.4, 0.4], [3600, 1.6, 9, 2.8, 0.7], [6200, 0.74, 5.4, 1.9, 1], [6400, 0.34, 3, 1.0, 1]]) {
        for (let i = 0; i < n; i++) {
            const a = rand() * 6.28318;
            const rho = 1.03 + w * 0.024 + far * rand() ** 1.6;
            const turn = (long * rand.between(0.5, 1.3)) / (34 * rho) / 2;
            const [A, M, C] = [fromEye(rho, a - turn), fromEye(rho, a), fromEye(rho * (1 + rand.normal() * 0.012), a + turn)];
            p.curve(A, [M[0] * 2 - (A[0] + C[0]) / 2, M[1] * 2 - (A[1] + C[1]) / 2], C, w * rand.between(0.6, 1.25), hand(p, tone(M[0], M[1], close), 0.05, 0.03), { from: 0.3, to: 0.12, dry: 0.4, streak: 0.45 });
        }
    }
    // The deepest folds, drawn; the wet line along the lower lid; the shine on the upper.
    const ring = (rho, a0, a1, width, t_, alpha = 1, touch = {}) => {
        const pts = Array.from({ length: 30 }, (_, i) => { const a = lerp(a0, a1, i / 29); return fromEye(rho(a), a); });
        p.line(pts, (t) => width * Math.sin(clamp(t * 0.92 + 0.05) * 3.1), typeof t_ === "function" ? (t) => { const [x, y] = pts[Math.round(t * 29)]; return t_(x, y); } : t_, { alpha, dry: 0.15, ...touch });
    };
    const shade = (k) => (x, y) => lit(skin(x, y, 0.4), k);
    ring(() => 1.025, 3.1, 6.33, 2.2, [ink("#15131C"), ink("#04040F")]);
    ring((a) => 1.5 + 0.12 * Math.sin(a * 2), 3.34, 6.1, 1.7, shade(0.3));
    ring((a) => 1.58 + 0.12 * Math.sin(a * 2), 3.5, 5.9, 1, shade(1.7), 0.8);
    ring((a) => 2.15 + 0.16 * Math.sin(a * 2 + 1), 3.2, 6.0, 1.5, shade(0.36), 0.85);
    ring((a) => 2.24 + 0.16 * Math.sin(a * 2 + 1), 3.4, 5.8, 0.8, shade(1.6), 0.7);
    ring((a) => 1.62 + 0.1 * Math.sin(a * 3), 0.3, 2.9, 1.3, shade(0.36), 0.9);
    ring((a) => 1.7 + 0.1 * Math.sin(a * 3), 0.4, 2.7, 0.7, shade(1.6), 0.7);
    ring((a) => 2.3 + 0.14 * Math.sin(a * 2), 0.2, 2.8, 1.2, shade(0.42), 0.7);
    ring((a) => 3.1 + 0.2 * Math.sin(a * 3), 3.4, 5.7, 1.3, shade(0.44), 0.6);
    ring(() => 1.0, 0.06, 3.08, 1.5, [ink("#6A4346"), ink("#1C1A3E")]);
    ring(() => 0.985, 0.2, 2.9, 0.6, [times(ink("#FFE6C6"), 1.2), ink("#9DB4F0")], 0.95);
    ring(() => 1.16, 3.7, 5.4, 0.9, [times(ink("#FFE0B4"), 1.1), ink("#8299DC")], 0.7, { dry: 0.5 });
    // One tear, gathering at the corner, as an eye has that has been out in the wind.
    const [tx, ty] = fromEye(1.06, 2.86);
    p.dab(tx, ty + 0.6, 3, 2.2, 1.2, [ink("#A9B7BE"), ink("#4A5AA6")], { brush: "disc", alpha: 0.85, streak: 0 });
    p.dab(tx - 0.5, ty, 1, 0.7, 0.8, [[1.5, 1.36, 1.1], [0.7, 0.85, 1.3]], { brush: "disc", streak: 0 });
}
export function paintSea() {
    const p = new Painter(47);
    paintSky(p);
    seaItself(p);
    flukes(p);
    whale(p);
    garden(p);
    breath(p);
    wash(p);
    sail(p);
    eye(p);
    return p.done();
}
