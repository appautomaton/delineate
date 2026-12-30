// The tree in the seed, grown old, in the last rain of its year. There is nothing here but grey light, wet bark and
// leaves; and, close to, one leaf with one drop on it. The lake one set out from is in the drop.
//
// It is clearing a long way off to the left, low down, and everything wet has that light along one edge.
import { Painter } from "../paint/brush.js?316b76f7";
import { add, ink, run, stir, times } from "../paint/colour.js?316b76f7";
import { blade, branch, clamp, forest, fox, hand, hills, leaves, lerp, lit, mist, mixed, plus, smooth, through } from "../paint/kit.js?316b76f7";
import { fbm, noise } from "../paint/noise.js?316b76f7";
import { through as spline } from "../paint/solid.js?316b76f7";
const LEVEL = 636;
const FLOOR = 1060;
const foot = (d) => LEVEL + (FLOOR - LEVEL) / d;
const BREAK = [140, 590];
const DROP = [470, 611];
const FAR = 2.7;
export const TREE = {
    id: "tree",
    line: "In the seed a tree stands in the rain.",
    scale: 46,
    heart: [600, 520],
    ground: [ink("#AEB9BA"), ink("#0E191C")],
    opening: {
        at: [DROP[0], DROP[1] + 1],
        half: [14.6, 15.4],
        square: 2,
        liquid: 0.22,
        soft: [0.12, 0.02],
        widens: 0.78,
        bulge: 0.34,
        clear: [25, 26, 25, 26],
        light: [[1.02, 1.04, 1.02], [1.5, 1.5, 1.45]],
        veil: [[0.84, 0.9, 0.86, 0.3], [0.2, 0.3, 0.32, 0.26]],
    },
};
const DAY = run([0, ink("#6E7D88")], [0.45, ink("#93A1A8")], [0.8, ink("#BFC9C8")], [1, ink("#D6DCD3")]);
const NIGHT = run([0, ink("#08131A")], [0.45, ink("#14252D")], [0.8, ink("#294146")], [1, ink("#3E5A5B")]);
const near = (x, y, [cx, cy], r, flat = 1) => 1 / (1 + ((x - cx) ** 2 + ((y - cy) * flat) ** 2) / (r * r));
function sky(x, y) {
    const t = clamp((y + 480) / (LEVEL + 480));
    const g = near(x, y, BREAK, 330, 2.1);
    return [add(DAY(t), ink("#FFF3CE"), g * 0.42), add(NIGHT(t), ink("#BFD6C4"), g * 0.44)];
}
const haze = (x) => sky(x, LEVEL - 70);
function paintSky(p) {
    const { rand } = p;
    p.depth = 60;
    for (let y = -760; y < LEVEL + 80; y += 18)
        p.stroke([-660, y], [2260, y], 32, sky(800, y), { brush: "flat" });
    // Rain cloud: broad, low, in long torn sheets.
    const cloud = (x, y) => fbm(x / 420 + 7, y / 92 + 2, 5);
    for (const [w, l, n] of [[96, 420, 620], [48, 280, 1300], [24, 170, 2000]])
        for (let i = 0; i < n; i++) {
            const [x, y] = [rand.between(-620, 2220), n === 620 ? lerp(-740, LEVEL + 20, (i + rand()) / n) : rand.between(-720, LEVEL)];
            const c = cloud(x, y);
            const under = cloud(x + 14, y - 16);
            const k = clamp(0.5 + (c - under) * 6);
            const heavy = smooth(0.42, 0.68, c) * smooth(LEVEL, LEVEL - 260, y);
            const tone = mixed(sky(x, y), [stir(ink("#66747F"), ink("#C6CFD0"), k), stir(ink("#0A1418"), ink("#33484C"), k)], heavy * 0.7);
            p.dab(x, y, l * rand.between(0.6, 1.3), w * rand.between(0.6, 1.2), rand.normal() * 0.08 - 0.05, hand(p, tone, 0.014, 0.01), { from: 0.3, to: 0.2, dry: 0.5, streak: 0.18 }, rand.normal() * 0.06);
        }
    p.dab(BREAK[0], BREAK[1], 1100, 700, 0, [times(ink("#FFF1C4"), 0.32), times(ink("#C6DDCB"), 0.13)], { brush: "glow", from: 1, to: 1 });
    // Where it is falling, far off, it hangs in veils.
    for (let i = 0; i < 70; i++) {
        const x = rand.between(300, 2200);
        p.dab(x, rand.between(240, 560), rand.between(380, 620), rand.between(40, 130), 1.44, rand.chance(0.5) ? [ink("#8E9CA3"), ink("#13211F")] : [ink("#C4CDCB"), ink("#2A3E41")], { brush: "air", alpha: 0.2, alphaNight: 0.2, streak: 0.8, depth: 40, sway: [2, 0] });
    }
}
function paintField(p) {
    const { rand } = p;
    const wood = (clear) => (x, y, light, down) => through(haze(x), [stir(ink("#4F6A6A"), ink("#93A79A"), smooth(0.4, 1, light)), stir(ink("#0A1517"), ink("#27393A"), smooth(0.5, 1, light))], clear * (1 - down * 0.4));
    const h1 = hills(4.4, 618, 84, 460);
    forest(p, { from: -620, to: 2220, ridge: h1, foot: LEVEL + 24, depth: 26, tree: 12, tone: wood(0.26) });
    mist(p, [-500, 590], [2200, 640], 30, [420, 30], haze, 0.5, 0.4, { depth: 20 });
    const h2 = hills(8.7, 634, 58, 330);
    forest(p, { from: -620, to: 2220, ridge: h2, foot: LEVEL + 24, depth: 14, tree: 18, tone: wood(0.46) });
    // A house, a long way off, and someone home.
    {
        const [x, y, d] = [262, 636, 12];
        const wall = through(haze(x), [ink("#7A4540"), ink("#0D1516")], 0.62);
        const roof = through(haze(x), [ink("#4E5A62"), ink("#0A1214")], 0.66);
        p.stroke([x - 9, y - 5], [x + 9, y - 5], 11, wall, { depth: d, from: 1, to: 1, dry: 0 });
        p.stroke([x - 12, y - 11], [x, y - 20], 2.6, roof, { depth: d, dry: 0 });
        p.stroke([x + 12, y - 11], [x, y - 20], 2.6, roof, { depth: d, dry: 0 });
        p.stroke([x - 7, y - 12], [x + 7, y - 12], 7, roof, { depth: d, dry: 0, from: 1, to: 1 });
        p.dab(x - 2, y - 5, 90, 90, 0, [times(ink("#FFC070"), 0.12), times(ink("#FFAC50"), 0.5)], { brush: "glow", depth: d, from: 1, to: 1 });
        p.dab(x - 2, y - 5, 5, 5, 0, [times(ink("#FFD88E"), 1.3), times(ink("#FFC878"), 2.6)], { depth: d, from: 1, to: 1, dry: 0 });
    }
    // The field: wet grass in long swells, and water standing where it dips.
    const wet = (x, y) => {
        const d = (FLOOR - LEVEL) / Math.max(5, y - LEVEL);
        const [X, Z] = [((x - 800) * d) / 300, d * 1.6];
        const n = fbm(X * 1.3 + 2, Z * 2.4, 4);
        const pool = smooth(0.60, 0.66, fbm(X * 0.8 + 9, Z * 3.1 + 4, 3)) * smooth(9, 5, d);
        const under = Math.exp(-(((x - 1040) * d) ** 2) / 6e5 - ((d - FAR) ** 2) * 0.9);
        const grass = [stir(stir(ink("#4B6455"), ink("#83957A"), smooth(0.3, 0.6, n)), ink("#C3CBAE"), smooth(0.58, 0.8, n) * 0.8), stir(stir(ink("#0A1614"), ink("#1C2D29"), smooth(0.3, 0.6, n)), ink("#42564F"), smooth(0.58, 0.8, n) * 0.8)];
        // Leaves lie thickest under the tree.
        const litter = clamp(under * 1.5 + (noise(X * 14, Z * 30) - 0.62) * under * 3);
        const copper = [stir(ink("#6E3F2A"), ink("#C98548"), noise(X * 24, Z * 50)), stir(ink("#0F1110"), ink("#33302A"), noise(X * 24, Z * 50))];
        const own = mixed(grass, copper, litter * 0.8 * (1 - pool));
        const mirror = sky(x, LEVEL - (y - LEVEL) * 1.5);
        const shade = 1 - under * 0.34;
        return { tone: through(haze(x), lit(mixed(own, lit(mirror, 0.92), pool * 0.86), shade), 0.1 + 0.9 * Math.exp(-(d - 1) * 0.17)), pool };
    };
    for (let y = LEVEL + 6; y < 1720; y += Math.max(3, (y - LEVEL) * 0.05)) {
        const [depth, w] = [Math.min(14, (FLOOR - LEVEL) / (y - LEVEL)), Math.max(9, (y - LEVEL) * 0.2)];
        p.stroke([-900, y + 3 + w * 0.2], [2500, y + 3 + w * 0.2], w, wet(1500, y).tone, { brush: "flat", depth });
        // Its near edge is grass and water, not a line: it rises and falls, and no two lengths of it are one colour.
        if (y > LEVEL + 40)
            for (let x = -900; x < 2500; x += w * 1.1) {
                const rise = (k) => (noise(k / (w * 1.7), y * 0.37) - 0.5) * w * 0.9;
                p.stroke([x - w * 0.3, y + 3 + rise(x)], [x + w * 1.5, y + 3 + rise(x + w * 1.8)], w * rand.between(0.7, 1.1), hand(p, wet(x + w * 0.6, y + rise(x)).tone, 0.03), { depth, from: 0.5, to: 0.4, dry: 0.15, streak: 0.3 }, rand.normal() * 0.05);
            }
    }
    for (const [fine, cover, long] of [[1.7, 1.6, 7], [0.95, 1.6, 7], [0.5, 1.1, 6]]) {
        let y = LEVEL + 7;
        while (y < 1600) {
            const d = Math.min(14, (FLOOR - LEVEL) / (y - LEVEL));
            const w = ((y - LEVEL) * 0.036 + 1) * fine;
            const n = Math.min(900, (2800 / (w * long)) * cover);
            for (let i = 0; i < n; i++) {
                const [x, yy] = [rand.between(-600, 2200), y + rand.normal() * w * 0.7];
                const { tone, pool } = wet(x, yy);
                const flat = pool > 0.4 || fine > 1;
                p.dab(x, yy, w * long * rand.between(0.5, 1.4) * (flat ? 1 : 0.5), w * rand.between(0.7, 1.3) * (flat ? 1 : 0.7), flat ? rand.normal() * 0.03 : -1.4 + rand.normal() * 0.5, hand(p, tone, flat ? 0.03 : 0.08, 0.02), { depth: d, from: 0.25, to: 0.12, dry: 0.4, streak: 0.3 }, rand.normal() * 0.08);
            }
            y += w * 0.9;
        }
    }
    // Where a drop strikes the water: a ring, there and gone.
    for (let i = 0; i < 900; i++) {
        const [x, y] = [rand.between(-500, 2100), LEVEL + 24 + 700 * rand() ** 1.4];
        if (wet(x, y).pool < 0.7)
            continue;
        const d = (FLOOR - LEVEL) / (y - LEVEL);
        const r = rand.between(8, 22) / d;
        for (const s of [-1, 1])
            p.curve([x - r, y], [x, y + s * r * 0.5], [x + r, y], 1.5 / d ** 0.5, [ink("#F4F6EC"), ink("#7E9A96")], { brush: "water", dry: 0, streak: 1, depth: d, alpha: 0.8, from: 0.3, to: 0.3 });
    }
}
// The tree: its trunk from the root up, and the boughs it has made in two hundred years.
const [CX, BASE] = [1036, foot(FAR) + 14];
const trunkLeft = spline([[CX - 218, BASE + 10], [CX - 128, BASE - 22], [CX - 96, BASE - 84], [CX - 88, BASE - 190], [CX - 88, BASE - 270], [CX - 82, BASE - 330]]);
const trunkRight = spline([[CX + 236, BASE + 14], [CX + 132, BASE - 16], [CX + 98, BASE - 78], [CX + 86, BASE - 190], [CX + 90, BASE - 270], [CX + 88, BASE - 330]]);
const BOUGHS = [
    { pts: [[CX - 48, 640], [CX - 50, 540], [CX - 66, 440], [CX - 126, 340], [CX - 236, 276], [CX - 356, 268], [CX - 470, 300], [CX - 540, 350]], from: 84, to: 9 },
    { pts: [[CX - 30, 620], [CX - 32, 500], [CX - 52, 380], [CX - 108, 250], [CX - 180, 96], [CX - 260, -40], [CX - 300, -210]], from: 88, to: 18 },
    { pts: [[CX + 2, 600], [CX + 6, 420], [CX + 20, 240], [CX - 14, 60], [CX + 30, -120], [CX + 10, -330]], from: 104, to: 24 },
    { pts: [[CX + 40, 640], [CX + 42, 520], [CX + 66, 410], [CX + 134, 300], [CX + 262, 206], [CX + 420, 160], [CX + 600, 176], [CX + 740, 236]], from: 88, to: 10 },
    { pts: [[CX + 62, 700], [CX + 62, 590], [CX + 86, 490], [CX + 180, 420], [CX + 330, 386], [CX + 480, 410], [CX + 590, 462]], from: 52, to: 6 },
    { pts: [[CX + 24, 620], [CX + 30, 490], [CX + 62, 340], [CX + 140, 170], [CX + 260, 0], [CX + 330, -190]], from: 72, to: 18 },
];
function oldMaple(p) {
    const { rand } = p;
    const air = (c, x) => through(haze(x), c, 0.86);
    const bark = (light, x, y) => {
        const moss = smooth(0.56, 0.72, fbm(x / 34 + 2, y / 48, 3)) * smooth(0.3, 0.7, light) * 0.6;
        const c = [stir(stir(ink("#22282B"), ink("#5F6361"), smooth(0, 0.6, light)), ink("#D9DDD0"), smooth(0.62, 1.1, light)), stir(stir(ink("#040A0C"), ink("#18262A"), smooth(0, 0.6, light)), ink("#6F8A88"), smooth(0.62, 1.1, light))];
        return air(mixed(c, [stir(ink("#3E5434"), ink("#93A567"), light), stir(ink("#0A1612"), ink("#334A3C"), light)], moss), x);
    };
    const touch = { depth: FAR };
    const crown = (at, dark) => {
        for (const [x, y, w, h, n] of at)
            leaves(p, {
                at: [x, y], size: [w, h], count: Math.round(n * 1.9), leaf: 13, clumps: 9, from: [-0.8, -0.35], hang: 0.55, maples: 0.42, through: 0.2, mass: 0.35,
                tone: (l, lx, _y, shone) => {
                    const turn = noise(lx / 120 + 3, _y / 90);
                    const own = stir(stir(ink("#4E4A34"), ink("#4A2E2A"), turn), stir(ink("#A98C4A"), ink("#B9643A"), turn), smooth(0, 0.6, l));
                    return through(haze(lx), [lit([shone ? stir(ink("#D98C3A"), ink("#F6D27A"), l) : stir(own, ink("#E6D7A6"), smooth(0.6, 1, l) * 0.7), [0, 0, 0]], dark)[0], stir(stir(ink("#060C0C"), ink("#1D2A28"), smooth(0, 0.6, l)), ink("#637A72"), smooth(0.6, 1.1, l) * dark)], 0.8);
                },
                touch: { ...touch, sway: [0.12, 0.3] },
            });
    };
    // Leaves behind the boughs first, in the shade of the rest.
    crown([[CX - 330, 150, 150, 90, 150], [CX - 90, 20, 170, 120, 170], [CX + 210, 60, 180, 120, 170], [CX + 470, 60, 170, 100, 150], [CX - 220, -180, 200, 130, 130], [CX + 120, -240, 240, 130, 130], [CX + 480, -160, 220, 140, 130], [CX + 640, 300, 110, 60, 80], [CX - 480, 210, 100, 60, 80]], 0.62);
    const limb = ({ pts, from, to }) => {
        const at = spline(pts);
        const wide = (t) => lerp(from, to, t ** 0.8);
        const n = 56;
        const along = Array.from({ length: n + 1 }, (_, i) => at(i / n));
        const norm = (i) => {
            const [a, b] = [along[Math.max(0, i - 1)], along[Math.min(n, i + 1)]];
            const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
            return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
        };
        const edge = (i, s) => { const [nx, ny] = norm(i); const w = wide(i / n) / 2; return [along[i][0] + nx * w * s, along[i][1] + ny * w * s]; };
        // Lit from the left and the sky; its own underside dark.
        const light = (i, s) => {
            const [nx, ny] = norm(i);
            const c = Math.sqrt(1 - s * s);
            return clamp(0.32 + (nx * s * -0.62 + ny * s * -0.52) * 0.62 + c * 0.06);
        };
        for (let i = 0; i < n; i++)
            for (let j = 0; j < 6; j++) {
                const [s0, s1] = [(j / 6) * 2 - 1, ((j + 1) / 6) * 2 - 1];
                const m = edge(i, (s0 + s1) / 2);
                p.cell(edge(i, s0), edge(i, s1), edge(i + 1, s1), bark(light(i, (s0 + s1) / 2), m[0], m[1]), FAR);
            }
        for (let k = 0; k < n * 16; k++) {
            const i = Math.floor(rand() * (n - 2));
            const s = rand() * 1.84 - 0.92;
            const [a, b] = [edge(i, s), edge(Math.min(n, i + 1 + Math.floor(rand() * 3)), s + rand.normal() * 0.1)];
            p.stroke(a, b, rand.between(0.8, 4), hand(p, bark(light(i, s) + rand.normal() * 0.16, a[0], a[1]), 0.05), { ...touch, dry: 0.4, from: 0.4, to: 0.2 });
        }
        const [ex, ey] = along[n];
        const [qx, qy] = along[n - 3];
        branch(p, ex, ey, Math.atan2(ey - qy, ex - qx), 96, to, 3, (x, y) => bark(0.24, x, y), touch, 0.2);
        for (const t of [0.55, 0.7, 0.86]) {
            const i = Math.floor(t * n);
            const [nx, ny] = norm(i);
            const up = ny > 0 ? -1 : 1;
            branch(p, along[i][0], along[i][1], Math.atan2(ny * up, nx * up) + rand.normal() * 0.5, 90, wide(t) * 0.17, 3, (x, y) => bark(0.24, x, y), touch, 0.12);
        }
    };
    // The trunk: ribs of bark that run down into the roots.
    // Between the roots the ground comes up; each root goes down into it at its own place.
    const root = (u) => 15 * (fbm(u * 6.4 + 3, 2, 2) - 0.36) + 7 * Math.sin(u * 23 + 1.2) * Math.sin(u * 3.14);
    const at = (u, v) => {
        const [a, b] = [trunkLeft(1 - v), trunkRight(1 - v)];
        return [lerp(a[0], b[0], u), lerp(a[1], b[1], u) + root(u) * smooth(0.8, 1, v)];
    };
    const ribs = (u, v) => fbm(u * 9 + 0.4 * Math.sin(v * 7), v * 2.2, 3);
    const light = (u, v) => {
        const round = 0.6 - 0.62 * u + 0.12 * Math.sin(u * 3.14);
        const f = (ribs(u + 0.012, v) - ribs(u - 0.012, v)) * 5.2;
        return clamp(round + f * 0.55 - 0.1 * smooth(0.3, 0, v));
    };
    const [cols, rows] = [40, 34];
    for (let j = 0; j < rows; j++)
        for (let i = 0; i < cols; i++) {
            const [a, b, c] = [at(i / cols, j / rows), at((i + 1) / cols, j / rows), at((i + 1) / cols, (j + 1) / rows)];
            p.cell(a, b, c, bark(light((i + 0.5) / cols, (j + 0.5) / rows), (a[0] + c[0]) / 2, (a[1] + c[1]) / 2), FAR);
        }
    // Each bough is a strand of the trunk before it leaves it, so they are painted together and the bark run over the joins.
    for (const i of [5, 2, 1, 3, 0, 4])
        limb(BOUGHS[i]);
    for (const [n, w, long] of [[1700, 5, 0.1], [4200, 2.2, 0.07], [3800, 1.1, 0.045]])
        for (let i = 0; i < n; i++) {
            const [u, v] = [rand(), rand()];
            if (rand() > smooth(0.02, 0.4, v))
                continue;
            const l = long * rand.between(0.5, 1.4);
            const drift = rand.normal() * 0.014;
            const [a, b] = [at(clamp(u), clamp(v - l / 2)), at(clamp(u + drift), clamp(v + l / 2))];
            p.stroke(a, b, w * rand.between(0.6, 1.3), hand(p, bark(light(u, v) + rand.normal() * 0.07, a[0], a[1]), 0.05), { ...touch, dry: 0.4, from: 0.4, to: 0.15 }, rand.normal() * 0.04);
        }
    // A hollow, where a limb came away long ago. Something lives there.
    {
        const [hx, hy] = [CX + 14, BASE - 226];
        for (let i = 0; i < 60; i++) {
            const a = rand() * 6.283;
            p.dab(hx + Math.cos(a) * 19, hy + Math.sin(a) * 27, 17, rand.between(2, 5), a + 1.57, hand(p, bark(clamp(0.34 - Math.cos(a) * 0.4 + 0.1 * Math.sin(a)), hx, hy), 0.08), touch, 0.2);
        }
        p.dab(hx, hy, 42, 27, 1.57, air([ink("#101416"), ink("#020507")], hx), { ...touch, brush: "disc", streak: 0.2 });
        for (const s of [-1, 1]) {
            p.dab(hx + s * 5.4, hy - 3, 6.4, 6.4, 0, air([ink("#C9B27A"), ink("#B9A95E")], hx), { ...touch, brush: "disc", streak: 0 });
            p.dab(hx + s * 5.4, hy - 3, 3.4, 3.8, 0, [ink("#14110D"), ink("#020303")], { ...touch, brush: "disc", streak: 0 });
        }
    }
    swing(p, bark);
    crown([[CX - 440, 236, 120, 62, 150], [CX - 300, 214, 110, 54, 120], [CX - 520, 320, 84, 44, 90], [CX - 210, 110, 120, 76, 130], [CX - 250, -60, 150, 100, 130], [CX - 20, -20, 130, 90, 110], [CX + 110, 130, 110, 60, 100], [CX + 310, 120, 140, 70, 150], [CX + 500, 120, 150, 66, 160], [CX + 660, 200, 120, 60, 130], [CX + 420, 350, 130, 50, 120], [CX + 580, 410, 90, 44, 80], [CX + 260, -90, 170, 110, 130], [CX + 540, -60, 190, 120, 130], [CX - 60, -260, 260, 130, 120], [CX - 420, 60, 90, 60, 80]], 1);
    // Leaves on the ground, by the root, that can be told from one another.
    for (let i = 0; i < 520; i++) {
        const x = CX + rand.normal() * 330;
        const d = lerp(4.2, 1.7, rand());
        // None on the trunk: those behind it are hidden by it.
        if (d > FAR - 0.12 && Math.abs(x - CX) < 190)
            continue;
        const s = rand.between(12, 24) / d;
        const l = rand();
        p.dab(x, foot(d) + rand.normal() * 3, s, s * rand.between(0.3, 0.6), rand.normal() * 0.5, hand(p, through(haze(x), [stir(ink("#7A3A26"), ink("#E0A254"), l), stir(ink("#10100E"), ink("#56503F"), l)], 0.9), 0.1), { depth: d, brush: "leaf" });
    }
    // Where the trunk meets the ground: earth and old leaves drawn up against it, then grass.
    const drawnUp = (u) => at(u, 1);
    for (let i = 0; i < 620; i++) {
        const u = rand.between(-0.12, 1.12);
        const [x, y] = drawnUp(clamp(u));
        const out = (u < 0 ? u : u > 1 ? u - 1 : 0) * 560;
        const yy = y + rand.between(-2, 13);
        const l = rand();
        const c = rand.chance(0.45) ? [stir(ink("#5B3A28"), ink("#B97A48"), l), stir(ink("#0C0E0C"), ink("#3B332A"), l)] : [stir(ink("#3D5143"), ink("#8A9A76"), l), stir(ink("#0A1412"), ink("#33463F"), l)];
        p.dab(x + out + rand.normal() * 5, yy, rand.between(8, 34), rand.between(2, 5.4), rand.normal() * 0.16, hand(p, through(haze(x), c, 0.82), 0.06), { depth: FAR - 0.03, from: 0.25, to: 0.15, dry: 0.4, streak: 0.4 }, rand.normal() * 0.12);
    }
    for (let i = 0; i < 420; i++) {
        const u = rand.between(-0.16, 1.16);
        const [x, y] = drawnUp(clamp(u));
        const out = (u < 0 ? u : u > 1 ? u - 1 : 0) * 560;
        const l = rand();
        blade(p, x + out + rand.normal() * 4, y + rand.between(4, 12), rand.between(8, 24), rand.between(-0.6, 0.6), rand.between(1.2, 2.6), hand(p, through(haze(x), [stir(ink("#4B6350"), ink("#B9BE92"), l), stir(ink("#0B1614"), ink("#486058"), l)], 0.84), 0.08), { depth: FAR - 0.04, sway: [0, 0.3] }, 0.6);
    }
    // It is dry just here.
    fox(p, CX - 192, BASE + 6, 84, (l) => through(haze(CX), [stir(ink("#4A2A24"), stir(ink("#B05E34"), ink("#F2BC86"), smooth(0.5, 1, l)), smooth(-0.3, 0.62, l)), stir(ink("#070C0D"), stir(ink("#33302B"), ink("#8FA094"), smooth(0.6, 1, l)), smooth(-0.2, 0.75, l))], 0.92), (l) => through(haze(CX), [stir(ink("#9AA3A3"), ink("#FBF6E6"), l), stir(ink("#1C2A2C"), ink("#93A8A2"), l)], 0.94), touch, 1, 0.06);
}
function swing(p, bark) {
    const [xa, xb, y0, y1] = [CX - 372, CX - 308, 268, foot(FAR) - 74];
    for (const x of [xa, xb]) {
        p.stroke([x + 12, y0 - 4], [x, y1], 2.2, bark(0.12, x, 400), { depth: FAR, from: 1, to: 1, dry: 0.1, sway: [0, 0.5] });
        p.stroke([x + 11, y0 - 4], [x - 1, y1], 0.6, bark(1, x, 400), { depth: FAR, from: 1, to: 1, sway: [0, 0.5], alpha: 0.7 });
    }
    p.stroke([xa - 10, y1 + 2], [xb + 12, y1 + 2], 6, bark(0.16, xa, y1), { depth: FAR, from: 1, to: 1, dry: 0.1, sway: [0.5, 0.5], seed: 40 });
    p.stroke([xa - 10, y1 - 0.6], [xb + 12, y1 - 0.6], 1.4, bark(1.1, xa, y1), { depth: FAR, from: 1, to: 1, dry: 0.3, sway: [0.5, 0.5], seed: 40 });
}
function rain(p, sheets) {
    const { rand } = p;
    for (const [n, d0, d1, long] of sheets)
        for (let i = 0; i < n; i++) {
            const d = lerp(d0, d1, rand());
            const x = 800 + ((rand() - 0.5) * 3100) / Math.min(1.2, d);
            const y = rand.between(-300, 1200);
            const l = (long * rand.between(0.6, 1.4)) / d ** 0.8;
            p.stroke([x, y], [x - l * 0.1, y + l], Math.max(0.7, 1.5 / d ** 0.6), rand.chance(0.8) ? [ink("#EEF2EC"), ink("#7F9A98")] : [ink("#7B8A90"), ink("#2E4346")], { brush: "rain", depth: d, alpha: rand.between(0.2, 0.55), alphaNight: rand.between(0.12, 0.4), from: 0.5, to: 0.5 + rand.between(0.3, 0.46) / d ** 0.35 });
        }
}
// ---- One leaf, near. Half its outline, from where the stalk joins it round to its point; the other half is its fellow.
const HALF = [[0, 0], [0.12, -0.055], [0.26, -0.1], [0.45, -0.13], [0.385, -0.02], [0.31, 0.065], [0.42, 0.1], [0.47, 0.19], [0.69, 0.33], [0.54, 0.4], [0.515, 0.52], [0.37, 0.455], [0.205, 0.44], [0.225, 0.58], [0.315, 0.7], [0.175, 0.735], [0.115, 0.86], [0, 1]];
const LOBES = [[[0.43, -0.125], 0, 0.3], [[0.67, 0.33], 0.3, 0.7], [[0, 0.985], 0.7, 1]];
/** A maple leaf with the light coming through it: drawn from its veins out, as it grew. Returns where a place on it lies. */
function leaf(p, { at: [bx, by], angle, size, left, right, bend = 0, depth = 1, fine = 1, ripe = 0.5, clear = 1, sway = 0 }) {
    const { rand } = p;
    const [c, s] = [Math.cos(angle), Math.sin(angle)];
    // v runs down the midrib, u across it.
    const q = (u, v) => {
        const x = u * (u < 0 ? left : right) + bend * v * v;
        const y = v - 0.1 * Math.abs(u) * (1 - (u < 0 ? left : right));
        return [bx + (x * c - y * s) * size, by + (x * s + y * c) * size];
    };
    const touch = { depth, sway: [sway, sway], seed: 90 };
    const tone = (u, v, edge) => {
        const side = u < 0 ? 1 : 0.62;
        const n = fbm(u * 6 + 3, v * 6 + size / 50, 3);
        const l = clamp(0.62 * side + 0.22 + (n - 0.5) * 0.7 - edge * 0.2);
        const turn = clamp(ripe + edge * 0.5 + (n - 0.5) * 0.8);
        const own = stir(stir(ink("#7E8A3A"), ink("#E39A34"), smooth(0, 0.45, turn)), ink("#B5302A"), smooth(0.42, 1, turn));
        const shone = stir(stir(ink("#D3D46A"), ink("#FFC65C"), smooth(0, 0.45, turn)), ink("#F0663C"), smooth(0.42, 1, turn));
        const shade = stir(ink("#3E3A22"), ink("#4E1D22"), turn);
        return [times(stir(stir(shade, own, smooth(0, 0.5, l)), shone, smooth(0.42, 0.95, l)), 1.05 * clear + (1 - clear) * 0.9), stir(stir(ink("#0B0C10"), ink("#45211F"), smooth(0, 0.6, l)), ink("#A8664A"), smooth(0.5, 1.05, l))];
    };
    const total = HALF.length - 1;
    const rim = (t) => { const f = clamp(t) * total; const i = Math.min(total - 1, Math.floor(f)); return [lerp(HALF[i][0], HALF[i + 1][0], f - i), lerp(HALF[i][1], HALF[i + 1][1], f - i)]; };
    // From the nearest place on its lobe's vein out to the edge.
    const root = (t) => {
        const [tip] = LOBES.find(([, , to]) => t <= to + 1e-9);
        const [x, y] = rim(t);
        const k = clamp((x * tip[0] + y * tip[1]) / (tip[0] ** 2 + tip[1] ** 2) - 0.1, 0.02, 0.94);
        return [tip[0] * k, tip[1] * k];
    };
    const n = Math.round(170 * (0.6 + 0.4 * fine));
    // Its ground, from the middle; then each lobe from its own vein.
    for (const side of [-1, 1])
        for (let i = 0; i <= n; i++) {
            const [x, y] = rim(i / n);
            p.stroke(q(0, 0.2), q(x * 0.97 * side, lerp(0.2, y, 0.97)), size * 0.034, tone(x * 0.5 * side, (y + 0.2) / 2, 0.1), { ...touch, from: 0.2, to: 0.9, dry: 0, streak: 0.3 });
        }
    for (const side of [-1, 1]) {
        for (let i = 0; i <= n; i++) {
            const t = i / n;
            const [[x0, y0], [x1, y1]] = [root(t), rim(t)];
            const [a, b] = [q(x0 * side, y0), q(x1 * side, y1)];
            p.stroke(a, b, size * 0.026, tone(((x0 + x1) / 2) * side, (y0 + y1) / 2, 0.4), { ...touch, from: 1, to: 0.8, dry: 0, streak: 0.3 });
        }
        for (let i = 0; i < 1300 * fine; i++) {
            const t = rand();
            const [[x0, y0], [x1, y1]] = [rand.chance(0.45) ? [0, 0.12 + rand() * 0.2] : root(t), rim(t)];
            const k = rand();
            const k1 = Math.min(1, k + rand.between(0.1, 0.4));
            const f = (m) => q(lerp(x0, x1, m) * side, lerp(y0, y1, m));
            p.stroke(f(k), f(k1), size * rand.between(0.003, 0.014), hand(p, tone(lerp(x0, x1, k) * side, lerp(y0, y1, k), k), 0.06), { ...touch, from: 0.4, to: 0.2, dry: 0.3, alpha: 0.85 }, rand.normal() * 0.08);
        }
        // The edge, a hair of light on the one side and of dark on the other.
        p.line(Array.from({ length: 70 }, (_, i) => { const [x, y] = rim(i / 69); return q(x * side, y); }), size * 0.008, side < 0 ? [times(ink("#FFE2A8"), 1.1), ink("#A9B7A6")] : [ink("#7A2420"), ink("#0B0D0E")], { ...touch, dry: 0.2, alpha: 0.75 });
    }
    const sap = (k) => [stir(ink("#8E3A22"), times(ink("#FFE39C"), 1.1), k), stir(ink("#0D0E0E"), ink("#A08C74"), k)];
    for (const [tip] of LOBES)
        for (const side of tip[0] === 0 ? [1] : [-1, 1]) {
            const on = (k) => q(tip[0] * k * side, tip[1] * k + (tip[0] ? 0.02 * Math.sin(k * 3.1) : 0));
            p.line(Array.from({ length: 9 }, (_, i) => on(i / 8)), (t) => size * 0.017 * (1 - 0.8 * t), sap(0.75), { ...touch, dry: 0.1 });
            p.line(Array.from({ length: 9 }, (_, i) => { const [x, y] = on(i / 8); return [x + size * 0.007, y + size * 0.004]; }), (t) => size * 0.006 * (1 - 0.8 * t), sap(0), { ...touch, brush: "line", alpha: 0.7 });
            // The second veins, and between them the net.
            for (let j = 1; j < 9; j++)
                for (const m of [-1, 1]) {
                    const k = j / 9.5;
                    const long = 0.3 * (tip[0] ? 0.72 : 1) * Math.sin(Math.min(1, k + 0.25) * 2.7) ** 1.2;
                    const a = Math.atan2(tip[1], tip[0] * side) + m * 0.72;
                    const [x, y] = [tip[0] * k * side, tip[1] * k];
                    const end = [x + Math.cos(a) * long, y + Math.sin(a) * long];
                    // Each stops short of the edge.
                    let reach = 0;
                    while (reach < 1 && within([lerp(x, end[0], reach + 0.14), lerp(y, end[1], reach + 0.14)]))
                        reach += 0.1;
                    if (reach < 0.2)
                        continue;
                    reach = Math.min(1, reach);
                    p.stroke(q(x, y), q(lerp(x, end[0], reach), lerp(y, end[1], reach)), size * 0.0062, sap(0.66), { ...touch, brush: "line", from: 1, to: 0.2, alpha: 0.85 }, m * 0.08);
                }
        }
    for (let i = 0; i < 900 * fine; i++) {
        const [u, v] = [rand.between(-0.62, 0.62), rand.between(-0.1, 0.95)];
        if (!within([u, v]))
            continue;
        const a = rand() * 3.14;
        const l = 0.012 * rand.between(0.6, 1.4);
        p.stroke(q(u, v), q(u + Math.cos(a) * l, v + Math.sin(a) * l), size * 0.0014, sap(0.4 + 0.3 * rand()), { ...touch, brush: "line", alpha: 0.3 });
    }
    return q;
}
/** Whether a place lies on the leaf. */
function within([u, v]) {
    const x = Math.abs(u);
    let inside = false;
    for (let i = 0, j = HALF.length - 1; i < HALF.length; j = i++) {
        const [[xi, yi], [xj, yj]] = [HALF[i], HALF[j]];
        if (yi > v !== yj > v && x < ((xj - xi) * (v - yi)) / (yj - yi) + xi)
            inside = !inside;
    }
    return inside;
}
/** A bead of rain: the light goes in at the top and gathers at the foot. */
function bead(p, x, y, r, own, touch = {}) {
    p.dab(x + r * 0.16, y + r * 0.3, r * 2.3, r * 1.9, 0, lit(own, 0.42), { ...touch, brush: "disc", alpha: 0.6, streak: 0 });
    p.dab(x, y, r * 2, r * 1.8, 0, lit(own, 0.78), { ...touch, brush: "disc", streak: 0.1 });
    p.curve([x - r * 0.7, y + r * 0.2], [x, y + r * 0.9], [x + r * 0.7, y + r * 0.2], r * 0.5, plus(lit(own, 1.3), [0.24, 0.24, 0.2], [0.1, 0.13, 0.13]), { ...touch, dry: 0, from: 0.2, to: 0.2, alpha: 0.9 });
    p.dab(x - r * 0.34, y - r * 0.36, r * 0.62, r * 0.42, -0.5, [[1.5, 1.5, 1.4], [0.75, 0.9, 0.9]], { ...touch, brush: "disc", streak: 0 });
}
function paintNear(p) {
    const { rand } = p;
    p.depth = 1;
    const wood = (l) => [stir(stir(ink("#241E1E"), ink("#6A5A52"), smooth(0, 0.6, l)), ink("#E9E6D6"), smooth(0.6, 1, l)), stir(stir(ink("#040809"), ink("#1D2829"), smooth(0, 0.6, l)), ink("#8FA8A2"), smooth(0.6, 1, l))];
    const twig = (pts, from, to) => {
        p.line(pts, (t) => lerp(from, to, t), wood(0.12), { dry: 0.05, streak: 0.5 });
        p.line(pts.map(([x, y], i) => [x - 1, y - lerp(from, to, i / pts.length) * 0.3]), (t) => lerp(from, to, t) * 0.2, wood(1), { dry: 0.3, alpha: 0.9 });
        for (let i = 0; i < 40; i++) {
            const k = Math.min(pts.length - 2, Math.floor(rand() * (pts.length - 1)));
            const f = rand();
            p.dab(lerp(pts[k][0], pts[k + 1][0], f), lerp(pts[k][1], pts[k + 1][1], f) + rand.normal() * from * 0.2, rand.between(4, 14), rand.between(0.5, 1.6), Math.atan2(pts[k + 1][1] - pts[k][1], pts[k + 1][0] - pts[k][0]), wood(rand.between(0.1, 0.6)), { dry: 0.4 });
        }
    };
    // The twigs come in from above, at the left, with what is left on them.
    leaf(p, { at: [196, 226], angle: 0.5, size: 150, left: 0.7, right: 0.5, depth: 1.12, fine: 0.5, ripe: 0.2, clear: 0.7 });
    leaf(p, { at: [60, 316], angle: 0.18, size: 176, left: 0.8, right: 0.62, depth: 1.08, fine: 0.6, ripe: 0.72, clear: 0.8 });
    twig([[-420, -60], [-240, 40], [-90, 122], [60, 196], [196, 250], [318, 318], [402, 372], [440, 398]], 21, 4.4);
    twig([[60, 196], [150, 180], [236, 188], [310, 172]], 8, 2.6);
    twig([[-90, 122], [-20, 214], [52, 288], [62, 320]], 9, 2.6);
    leaf(p, { at: [318, 176], angle: -0.5, size: 128, left: 0.86, right: 0.5, fine: 0.7, ripe: 0.32 });
    leaf(p, { at: [330, 338], angle: 0.86, size: 132, left: 0.62, right: 0.8, fine: 0.7, ripe: 0.6 });
    // Buds for another year.
    for (const [x, y, a] of [[438, 394, 0.4], [316, 168, -0.6], [200, 246, -0.9], [60, 190, -1.0]])
        for (const l of [0.2, 0.7])
            p.dab(x + Math.cos(a) * 6 + l * 1.4, y + Math.sin(a) * 6 - l, 15, 6 * (1.2 - l), a, [stir(ink("#4A1F1E"), ink("#C9785A"), l), stir(ink("#0A0B0C"), ink("#5E6A62"), l)], { brush: "leaf" });
    // The last leaf, on its stalk, and what hangs from its point.
    const [sx, sy] = [448, 446];
    p.line([[438, 398], [441, 412], [446, 430], [sx, sy]], (t) => 3.6 - 1 * t, [ink("#8E3428"), ink("#141212")], { dry: 0.05 });
    p.line([[437, 398], [440, 412], [445, 430], [sx - 1, sy]], 0.9, [times(ink("#FFC79A"), 1.05), ink("#93A096")], { dry: 0.2, alpha: 0.9 });
    const q = leaf(p, { at: [sx, sy], angle: -0.13, size: 148, left: 0.98, right: 0.84, bend: 0.02, fine: 2.4, ripe: 0.48 });
    for (const [u, v, r] of [[-0.3, 0.3, 4.6], [-0.12, 0.56, 3.4], [0.2, 0.24, 3.8], [0.34, 0.36, 2.5], [-0.42, 0.33, 2.3], [0.06, 0.74, 2.4], [-0.2, 0.05, 2.8], [0.1, 0.42, 1.8], [-0.24, 0.42, 1.6], [0.26, 0.02, 2], [-0.06, 0.24, 1.5], [0.44, 0.3, 1.7]]) {
        const [x, y] = q(u, v);
        bead(p, x, y, r, [stir(ink("#D9803A"), ink("#F2C070"), v), stir(ink("#2C2622"), ink("#5E5A4E"), v)]);
    }
    // Smaller ones along its edge, waiting their turn.
    for (const [t, side, r] of [[0.31, -1, 1.7], [0.47, -1, 3], [0.55, 1, 2.2], [0.62, -1, 1.5], [0.82, 1, 1.8], [0.84, -1, 1.3], [0.18, 1, 2.6], [0.18, -1, 1.6]]) {
        const f = t * (HALF.length - 1);
        const i = Math.floor(f);
        const [x, y] = q(lerp(HALF[i][0], HALF[i + 1][0], f - i) * side, lerp(HALF[i][1], HALF[i + 1][1], f - i));
        bead(p, x, y + r * 0.7, r, [ink("#C9D0C8"), ink("#4E6462")]);
    }
    drop(p);
}
/** The drop. Its shape is a circle that has begun to let go. */
function drop(p) {
    const { rand } = p;
    const [cx, cy] = DROP;
    const at = (r, a) => {
        const s = Math.sin(a);
        const neck = Math.max(0, -s);
        return [cx + Math.cos(a) * r * 17.4 * (1 - 0.5 * neck ** 2.2), cy + s * r * (s < 0 ? 17 + 11 * neck ** 5 : 17.6)];
    };
    // What it holds of the grey about it: the ground above, the sky below, for it shows all things upside down.
    const body = (r, a) => {
        const y = Math.sin(a) * r;
        const l = smooth(-0.9, 0.9, y);
        const c = [stir(stir(ink("#5E6A5A"), ink("#A9B6AE"), smooth(0, 0.5, l)), ink("#FBFBEE"), smooth(0.5, 1, l)), stir(stir(ink("#0C1614"), ink("#2C4042"), smooth(0, 0.5, l)), ink("#A9C2BC"), smooth(0.55, 1, l))];
        const rim = smooth(0.86, 1, r);
        return mixed(c, [stir(ink("#39443E"), ink("#D9DED2"), smooth(0, 0.9, y)), stir(ink("#060B0B"), ink("#7E9893"), smooth(0, 0.9, y))], rim * 0.72);
    };
    const [rings, turns] = [16, 72];
    for (let i = 0; i < rings; i++)
        for (let j = 0; j < turns; j++) {
            const [r0, r1] = [1 - i / rings, 1 - (i + 1) / rings];
            const [a0, a1] = [(j / turns) * 6.2832, ((j + 1) / turns) * 6.2832];
            p.cell(at(r0, a0), at(r0, a1), at(r1, a1), body((r0 + r1) / 2, (a0 + a1) / 2));
        }
    for (let i = 0; i < 1500; i++) {
        const [r, a] = [1 - rand() ** 1.6 * 0.96, rand() * 6.2832];
        const da = rand.between(0.05, 0.2);
        p.curve(at(r, a - da), at(r * 1.003, a), at(r, a + da), rand.between(0.16, 0.9), hand(p, body(r, a), 0.04), { from: 0.3, to: 0.2, dry: 0.2, alpha: 0.8 });
    }
    // The red of the leaf runs down into its neck.
    for (let i = 0; i < 130; i++) {
        const a = -1.57 + rand.normal() * 0.42;
        p.stroke(at(1, a), at(rand.between(0.66, 0.94), a), rand.between(0.3, 1.1), hand(p, [stir(ink("#7A2C22"), ink("#F09A56"), rand()), stir(ink("#0B0B0B"), ink("#5E5248"), rand())], 0.06), { from: 1, to: 0.1, alpha: 0.7 });
    }
    // Its edge, thin and dark above, bright below where it gathers the light.
    const ring = (r, a0, a1, w, c, touch = {}) => p.line(Array.from({ length: 40 }, (_, i) => at(r, lerp(a0, a1, i / 39))), (t) => w * Math.sin(clamp(t * 0.92 + 0.05) * 3.1), c, { dry: 0, streak: 0.1, ...touch });
    ring(0.99, 2.5, 4.6, 0.6, [ink("#3C443C"), ink("#070C0C")], { alpha: 0.85 });
    ring(0.99, 4.8, 6.7, 0.5, [ink("#58625A"), ink("#0C1413")], { alpha: 0.7 });
    ring(0.95, 0.2, 2.95, 1.5, [times(ink("#FFFFF2"), 1.14), ink("#C3DAD4")], { alpha: 0.95 });
    ring(0.99, 0.6, 2.5, 0.35, [ink("#7F8C80"), ink("#22312F")], { alpha: 0.8 });
    p.opening();
    // The light on it, which lies on its skin, and so goes as one goes in.
    const wet = { skin: true };
    ring(0.84, 3.4, 4.12, 1.15, [times(ink("#FFFFFF"), 1.4), ink("#DDEBE6")], { ...wet, alpha: 0.9 });
    ring(0.8, 0.9, 2.1, 1.6, [ink("#FFF9DC"), ink("#93B2AE")], { ...wet, alpha: 0.34 });
    p.dab(cx - 9.4, cy - 3.6, 1.7, 1.1, -0.9, [times(ink("#FFFFFF"), 1.5), ink("#E6F2EE")], { brush: "disc", streak: 0, ...wet });
    p.dab(cx + 7.4, cy + 8.4, 1.6, 0.7, -0.75, [times(ink("#FFFBE6"), 1.4), ink("#C3D8D2")], { brush: "disc", streak: 0, ...wet, alpha: 0.9 });
}
export function paintTree() {
    const p = new Painter(211);
    const { rand } = p;
    paintSky(p);
    paintField(p);
    rain(p, [[1500, 9, 4, 130]]);
    oldMaple(p);
    rain(p, [[620, 2.4, 1.1, 120]]);
    // What the boughs let fall, slower and rounder than the rain.
    for (let i = 0; i < 60; i++) {
        const x = rand.between(CX - 520, CX + 700);
        const y = rand.between(-300, 1200);
        p.stroke([x, y], [x, y + 13], 3.2, [ink("#F2F5EE"), ink("#93ACA8")], { brush: "rain", depth: 2.4, alpha: 0.8, alphaNight: 0.5, from: 0.5, to: 0.68 });
    }
    paintNear(p);
    // And between the eye and the leaf, a little more of it, soft with nearness.
    rain(p, [[90, 0.95, 0.6, 190]]);
    return p.done();
}
