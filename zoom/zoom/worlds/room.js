// The room behind the window. Someone has only just left it: the lamp, a book lying open, a cat asleep, and a cup of
// tea still warm. The next world is in the cup.
//
// By day the sun comes low through the window at the back and lies across the cloth towards us; by night the lamp has
// the table, and the moon comes in where the sun did. Lengths are centimetres; the table's top is at 74.
import { Painter } from "../paint/brush.js?316b76f7";
import { add, ink, stir, times } from "../paint/colour.js?316b76f7";
import { branch, clamp, fir, hand, leaves, lerp, mixed, plane, smooth } from "../paint/kit.js?316b76f7";
import { fbm, noise } from "../paint/noise.js?316b76f7";
import { ball, between, box, drawn, drum, Eye, light, pipe, smoothed, sum, through, turned, unit, wrap } from "../paint/solid.js?316b76f7";
const EYE = new Eye([0, 128, -45], 0.297, 1094, [800, 500]);
const TOP = 74;
const CUP = { x: -20, z: 50, rim: 82.2, tea: 81.5, r: 5.7 };
EYE.far = EYE.away([CUP.x, CUP.tea, CUP.z]);
const WALL = 290;
// The window in the back wall: its sides, its sill and its head.
const PANE = { x0: -130, x1: -40, y0: 92, y1: 198 };
const SUN = unit([-60, 66, 236]);
const LAMP = [36, 104, 100];
// The tea, as much of it as can be seen over the near side of the cup.
const tea = (() => {
    const r = CUP.r - 0.42;
    const [far, near] = [EYE.see([CUP.x, CUP.tea, CUP.z + r]), EYE.see([CUP.x, CUP.rim, CUP.z - CUP.r])];
    const side = EYE.see([CUP.x + r, CUP.tea, CUP.z]);
    const middle = EYE.see([CUP.x, CUP.tea, CUP.z]);
    return { at: [middle[0], (far[1] + near[1]) / 2 + 0.6], half: [(side[0] - middle[0]) * 0.93, ((near[1] - far[1]) / 2) * 0.98] };
})();
export const ROOM = {
    id: "room",
    line: "In the room, a cup of tea is still warm.",
    scale: 32,
    heart: [690, 560],
    ground: [ink("#4B4438"), ink("#120D08")],
    opening: {
        at: tea.at,
        half: tea.half,
        square: 2,
        liquid: 1,
        soft: [0.13, 0.02],
        clear: [40, 17, 40, 17],
        light: [[0.98, 0.62, 0.34], [1.5, 1.3, 1.05]],
        veil: [[0.36, 0.085, 0.01, 0.56], [0.2, 0.075, 0.018, 0.45]],
    },
};
// How much of the sky a way through the back window finds, its bars and all.
function window_(p, way) {
    if (way[2] <= 0)
        return 0;
    const t = (WALL - p[2]) / way[2];
    const [x, y] = [p[0] + way[0] * t, p[1] + way[1] * t];
    const { x0, x1, y0, y1 } = PANE;
    if (x < x0 || x > x1 || y < y0 || y > y1)
        return 0;
    const [u, v] = [((x - x0) / (x1 - x0)) * 2, ((y - y0) / (y1 - y0)) * 3];
    const bar = Math.min(Math.abs(u - 1) * 45, Math.abs(v - 1) * 35, Math.abs(v - 2) * 35);
    return bar < 2.4 ? 0 : 1;
}
const BLOCKS = [
    drum(CUP.x, CUP.z, 75, CUP.rim, 3.4, CUP.r), // the cup
    drum(CUP.x, CUP.z, TOP, 75.6, 7, 8.6), // its saucer
    drum(LAMP[0], LAMP[2], TOP, 78, 8, 7), // the lamp's foot, its body and its globe
    drum(LAMP[0], LAMP[2], 78, 92, 5.6, 3.4),
    drum(-66, 90, TOP, 90, 5, 4.4), // the jar
    ball([67, 80.5, 74], [18, 8, 13]), // the cat, and its head
    ball([53.5, 80, 63], [6, 5.2, 5.6]),
    ball([-46, 77.4, 32], [3.6, 3.6, 3.6]), // the pear
    ball([-46.4, 81, 32.4], [2, 2.8, 2]),
    box([-10, 40, 158], [36, 99, 161]), // the chair
];
const DAY = {
    lamps: [
        { colour: [3.75, 2.95, 1.85], from: SUN, size: 0.014, through: window_, looks: 8 },
        { colour: [0.34, 0.42, 0.46], at: [-85, 146, WALL - 4], size: 26, looks: 4, wrap: 0.4 },
    ],
    fill: { above: [0.17, 0.215, 0.265], below: [0.25, 0.2, 0.15], front: [0.12, 0.165, 0.2] },
};
const GLOBE = BLOCKS.filter((_, i) => i !== 3);
const NIGHT = {
    lamps: [
        { colour: [0.5, 0.265, 0.098], at: LAMP, size: 4.5, looks: 8, wrap: 0.1 },
        { colour: [0.3, 0.5, 0.62], from: SUN, size: 0.02, through: window_, looks: 4 },
    ],
    fill: { above: [0.022, 0.026, 0.034], below: [0.04, 0.022, 0.01], front: [0.01, 0.019, 0.027] },
};
// The cloth shows every shadow, so its sun is looked at longest. The cat has the light the cloth throws back.
const ON_CLOTH = { ...DAY, lamps: [{ ...DAY.lamps[0], looks: 14, size: 0.03 }, DAY.lamps[1]] };
const BY_CLOTH = {
    lamps: [...DAY.lamps, { colour: [0.2, 0.158, 0.1], at: [8, 88, 40], size: 14, looks: 3, wrap: 0.7 }],
    fill: { above: [0.4, 0.44, 0.52], below: [0.34, 0.27, 0.19], front: [0.2, 0.23, 0.27] },
};
export function paintRoom() {
    const p = new Painter(29);
    const { rand } = p;
    // By day the cloth throws the sun back, warm, on all that stands round it; most on what looks down at it.
    const back_ = (q, n, { colour, open = 1 }) => {
        const way = [-22 - q[0], TOP - q[1], 70 - q[2]];
        const far = Math.hypot(...way) + 1e-6;
        const facing_ = Math.max(0, (n[0] * way[0] + n[1] * way[1] + n[2] * way[2]) / far + 0.3) / 1.3;
        const got = (1.7e5 * facing_ * Math.max(0, -way[1] / far)) / (far * far + 22500);
        const k = (got / (1 + got * 0.95)) * open;
        return [colour[0] * k, colour[1] * k * 0.74, colour[2] * k * 0.44];
    };
    const shaded = (skin, bump, day = DAY) => (q, n, u, v) => {
        const s = skin(u, v, q);
        const m = bump ? bump(u, v, q, n) : n;
        const sun = light(q, m, s, day, BLOCKS, EYE.at, rand);
        return hand(p, [day === DAY ? add(sun, back_(q, m, s)) : sun, light(q, m, s, NIGHT, GLOBE, EYE.at, rand)], 0.025);
    };
    const flat = (a, b, c) => (u, v) => sum(sum(a, [b[0] - a[0], b[1] - a[1], b[2] - a[2]], u), [c[0] - a[0], c[1] - a[1], c[2] - a[2]], v);
    const quad = (a, b, c, d) => [EYE.see(a), EYE.see(b), EYE.see(c), EYE.see(d)];
    // ---- Out of the window at the back: the same morning, the same moon.
    p.depth = 40;
    const seen = (x, y) => {
        const t = clamp((y - 90) / 330);
        const g = 1 / (1 + ((x - 440) ** 2 + (y - 210) ** 2) / 14000);
        return [add(stir(ink("#CFE0DC"), ink("#FBE6BD"), t), ink("#FFC879"), 0.02 + g * 0.55), add(stir(ink("#12283A"), ink("#386472"), t), ink("#A9CFC8"), g * 0.32)];
    };
    for (let i = 0; i < 420; i++) {
        const [x, y] = [rand.between(260, 760), rand.between(-200, 480)];
        if (i < 66)
            p.stroke([240, -230 + i * 11], [780, -230 + i * 11], 14, seen(510, -230 + i * 11), { brush: "flat" });
        p.dab(x, y, rand.between(40, 110), rand.between(12, 34), rand.normal() * 0.12, hand(p, seen(x, y), 0.02), { streak: 0.2 });
    }
    p.depth = 14;
    for (let i = 0; i < 260; i++) {
        const x = rand.between(280, 740);
        const y = 262 + 34 * Math.sin(x / 70) + rand() * 200;
        p.dab(x, y, rand.between(20, 46), rand.between(10, 20), Math.PI / 2 + rand.normal() * 0.5, hand(p, mixed([ink("#9DB0A6"), ink("#173241")], seen(x, y), 0.15 + 0.75 * smooth(270, 430, y)), 0.04));
    }
    p.depth = 7;
    for (const [x, foot, h] of [[400, 480, 330], [446, 486, 210], [548, 490, 180], [632, 490, 270], [588, 480, 390]]) {
        fir(p, x, foot, h, (side, down) => mixed([side < 0 ? ink("#7F9482") : ink("#5B776C"), side < 0 ? ink("#27464F") : ink("#0A1C26")], seen(x, foot), 0.2 + 0.4 * down));
    }
    // ---- The walls, and a dark behind everything low.
    EYE.upright(120);
    for (let y = 480; y < 1500; y += 60)
        p.stroke([-700, y], [2300, y], 70, [ink("#3A352C"), ink("#0C0906")], { brush: "flat", depth: 3 });
    const { x0, x1, y0, y1 } = PANE;
    const open = (q, m = 0) => q[0] > x0 - m && q[0] < x1 + m && q[1] > y0 - m && q[1] < y1 + m;
    const plaster = (_u, _v, q) => {
        const low = q[1] < 95.8;
        const n = fbm(q[0] / 26 + 4, q[1] / 22 + q[2] / 30, 3);
        const c = low ? stir(ink("#66776C"), ink("#8B9A86"), n) : stir(ink("#B09E8E"), ink("#DCCCB6"), n);
        // Corners gather shade.
        const corner = smooth(0, 60, 205 - Math.abs(q[0] - 8)) * 0.18 + 0.82;
        return { colour: c, open: corner * smooth(-40, 120, q[1]) };
    };
    const wall = shaded(plaster);
    const back = flat([-196, 250, WALL], [212, 250, WALL], [-196, 0, WALL]);
    const clear = (_u, _v, q) => (open(q, 2) || Math.abs(q[1] - 95.8) < 6 ? 0 : 1);
    // The corners first, so that nothing shows where two walls meet.
    for (const x of [-196, 212])
        for (let y = 300; y > -20; y -= 5)
            p.stroke(EYE.see([x - 14, y, WALL]), EYE.see([x + 14, y, WALL]), 24, wall([x - Math.sign(x) * 6, y, WALL], [0, 0, -1], 0, 0), { brush: "flat", depth: EYE.depth([0, 0, WALL]) });
    // Four grounds round the window, then the brush.
    for (const [a, b, c, d] of [[-196, 212, 300, y1], [-196, x0, y1, 95.8], [x1, 212, y1, 95.8], [-196, 212, 97, -20]]) {
        plane(p, quad([a, c, WALL], [b, c, WALL], [b, d, WALL], [a, d, WALL]), 14, 60, (u, v) => {
            const q = [lerp(a, b, u), lerp(c, d, v), WALL];
            return wall(q, [0, 0, -1], 0, 0);
        }, { depth: EYE.depth([0, 110, WALL]), over: 1.2, streak: 0.25 });
    }
    wrap(p, EYE, back, wall, [
        // (its grounds are laid above, round the window)
        { wide: 24, long: 80, cover: 1.6, where: clear, touch: { streak: 0.28 }, slant: 0.12 },
        { wide: 13, long: 44, cover: 1.1, where: clear, touch: { streak: 0.35, alpha: 0.7, brush: "dry" }, slant: -0.25 },
    ], { both: true, ground: 0 });
    for (const s of [-1, 1]) {
        const x = s < 0 ? -196 : 212;
        const side = shaded((u, v, q) => ({ ...plaster(u, v, q), open: s < 0 ? 0.92 : 1.12 }));
        // Laid from the front to the corner, so that each piece keeps its depth at both its ends.
        wrap(p, EYE, (u, v) => [x, lerp(300, -20, u), lerp(40, WALL, v)], (q, _n, u, v) => side(q, [-s, 0, 0], u, v), [
            { wide: 22, long: 80, cover: 1.4, down: true, touch: { streak: 0.25 }, where: (_u, _v, q) => (Math.abs(q[1] - 95.8) < 5 || q[2] > WALL - 9 ? 0 : 1) },
        ], { both: true, ground: 2.6 });
    }
    // The rail along the panelling, and its uprights.
    const woodwork = (c, k = 1) => shaded((_u, _v, q) => ({ colour: times(stir(c, ink("#C9C6AE"), fbm(q[0] / 9, q[1] / 9) * 0.25), k), gloss: 0.02 }));
    const sage = woodwork(ink("#7E8F80"));
    const strip = (a, b, wide, n, tone, touch = {}) => {
        const steps = Math.max(1, Math.round(Math.hypot(...EYE.see(a).map((v, i) => v - EYE.see(b)[i])) / 26));
        const middle = (i) => between(a, b, (i + 0.5) / steps);
        const tones = smoothed(Array.from({ length: steps }, (_, i) => tone(middle(i), n, 0, 0)), 5);
        const seed = Math.floor(rand() * 256);
        for (let i = 0; i < steps; i++) {
            const m = middle(i);
            p.stroke(EYE.see(between(a, b, Math.max(0, (i - 0.05) / steps))), EYE.see(between(a, b, Math.min(1, (i + 1.05) / steps))), wide * EYE.size(m), tones[i], { depth: EYE.depth(m), from: 1, to: 1, dry: 0.05, streak: 0.4, joined: 3, seed, ...touch });
        }
    };
    for (let x = -180; x < 212; x += 24) {
        strip([x, 90, WALL - 1], [x, 0, WALL - 1], 0.9, [0, 0, -1], woodwork(ink("#4F5F57")));
        strip([x + 1.2, 90, WALL - 1], [x + 1.2, 0, WALL - 1], 0.6, [-0.6, 0, -0.8], woodwork(ink("#9FAE9C")));
    }
    strip([-196, 95, WALL - 2], [212, 95, WALL - 2], 4.4, unit([0, 0.5, -1]), sage);
    for (const x of [-195, 211])
        strip([x, 95, 60], [x, 95, WALL - 2], 4.4, unit([x < 0 ? 1 : -1, 0.5, 0]), sage);
    strip([-196, 92, WALL - 1], [212, 92, WALL - 1], 1.2, [0, -1, 0], woodwork(ink("#4F5F57")));
    // The window's own woodwork, dark against its light, and its sill, which the sun rakes.
    const cream = () => hand(p, [[0.36, 0.34, 0.3], [0.034, 0.034, 0.034]], 0.05);
    const rim = [[1.25, 0.98, 0.62], [0.16, 0.26, 0.3]];
    for (const [a, b, w] of [
        [[x0, y1, WALL - 3], [x0, y0, WALL - 3], 7], [[x1, y1, WALL - 3], [x1, y0, WALL - 3], 7], [[x0 - 5, y1 + 1, WALL - 3], [x1 + 5, y1 + 1, WALL - 3], 8],
        [[(x0 + x1) / 2, y1, WALL - 1], [(x0 + x1) / 2, y0, WALL - 1], 3.4], [[x0, lerp(y0, y1, 1 / 3), WALL - 1], [x1, lerp(y0, y1, 1 / 3), WALL - 1], 2.8], [[x0, lerp(y0, y1, 2 / 3), WALL - 1], [x1, lerp(y0, y1, 2 / 3), WALL - 1], 2.8],
    ]) {
        strip(a, b, w, [0, 0, -1], cream);
        const o = a[0] === b[0] ? [w * 0.42, 0, 0] : [0, w * -0.42, 0];
        p.stroke(EYE.see(sum(a, o)), EYE.see(sum(b, o)), 2.4, rim, { depth: EYE.depth(a), from: 1, to: 1, dry: 0.3 });
    }
    // The sill, a board as deep as a hand: its top in the sun, its front in its own shade, and a dark under it.
    {
        const [a, b, front] = [x0 - 8, x1 + 8, WALL - 11];
        const top = quad([a, y0, WALL], [b, y0, WALL], [b, y0, front], [a, y0, front]);
        const face = quad([a, y0, front], [b, y0, front], [b, y0 - 3.4, front], [a, y0 - 3.4, front]);
        const depth = EYE.depth([0, 0, front]);
        p.stroke(EYE.see([a + 2, y0 - 5, WALL]), EYE.see([b - 1, y0 - 5, WALL]), 7, [ink("#27352F"), ink("#080B0B")], { depth, alpha: 0.6, from: 0.8, to: 0.8 });
        plane(p, top, 4, 46, (u) => hand(p, [times(ink("#FFE3B0"), 0.8 + 0.5 * Math.sin(clamp(u) * 3.1)), [0.17, 0.27, 0.31]], 0.05), { depth, dry: 0.2, streak: 0.3 });
        plane(p, face, 3, 40, (_u, v) => hand(p, [stir(ink("#C9B596"), ink("#8D8172"), v), [0.06, 0.066, 0.066]], 0.05), { depth, dry: 0.1, streak: 0.3 });
    }
    // A curtain at each side, thin, holding the light.
    for (const s of [-1, 1]) {
        const edge = s < 0 ? x0 - 12 : x1 + 12;
        for (let i = 0; i < 52; i++) {
            const u = i / 52;
            const fold = 0.5 + 0.5 * Math.sin(u * 25 + s * 2 + Math.sin(u * 9));
            const x = edge - s * u * 25;
            const lit_ = smooth(0.25, 0.9, u) * 0.75 + 0.25;
            const c = [times(stir(ink("#C8AE86"), ink("#FFF1D6"), fold), 0.42 + 0.95 * lit_ * (0.5 + 0.5 * fold)), times(stir(ink("#4E3F33"), ink("#C79C6B"), fold), s > 0 ? 0.2 : 0.09)];
            const cold = [c[0], add(c[1], ink("#6F9CA8"), 0.2 * lit_ * fold)];
            const pts = [208, 176, 144, 112, 80 - 2.2 * fold - 1.5 * Math.sin(u * 5)].map((y, k) => EYE.see([x + Math.sin(k * 1.3 + u * 6) * 0.7 - s * Math.sin(k * 0.8) * u * 4, y, WALL - 9]));
            p.line(pts, 5, cold, { depth: EYE.depth([x, 140, WALL - 9]), from: 1, to: 1, dry: 0.1, sway: [0, 1.6] });
        }
    }
    // A picture, of the sea.
    {
        const [ax, bx, ay, by] = [62, 122, 168, 124];
        const z = WALL - 2;
        const depth = EYE.depth([90, 145, z]);
        const f = (u, v) => [lerp(ax, bx, u), lerp(ay, by, v), z];
        const lit_ = shaded(() => ({ colour: [1, 1, 1] }));
        const at = (u, v, c) => {
            const [d, n] = lit_(f(u, v), [0, 0, -1], u, v);
            return [[c[0] * d[0], c[1] * d[1], c[2] * d[2]], [c[0] * n[0], c[1] * n[1], c[2] * n[2]]];
        };
        for (const [v0, v1, rows] of [[-0.03, 0.57, 9], [0.57, 1.03, 8]]) {
            plane(p, quad(f(-0.02, v0), f(1.02, v0), f(1.02, v1), f(-0.02, v1)), rows, 30, (u, v) => {
                const c = v0 < 0 ? stir(ink("#7E9FA8"), ink("#EED2A0"), v ** 1.4) : stir(ink("#6FA0A0"), ink("#1F4A56"), v);
                return hand(p, at(u, lerp(v0, v1, v), c), 0.05);
            }, { depth, over: 1.25, dry: 0.15 });
        }
        p.curve(EYE.see(f(0.6, 0.56)), EYE.see(f(0.7, 0.42)), EYE.see(f(0.615, 0.2)), 12, at(0.6, 0.4, ink("#F4E6CB")), { depth, from: 1, to: 0.05, dry: 0.1 });
        p.curve(EYE.see(f(0.585, 0.56)), EYE.see(f(0.55, 0.46)), EYE.see(f(0.6, 0.3)), 8, at(0.6, 0.4, ink("#C9B898")), { depth, from: 1, to: 0.05, dry: 0.1 });
        p.curve(EYE.see(f(0.52, 0.58)), EYE.see(f(0.6, 0.635)), EYE.see(f(0.7, 0.575)), 5, at(0.6, 0.6, ink("#4A2E26")), { depth, from: 0.2, to: 0.2, dry: 0.1 });
        const gilt = shaded((_u, _v, q) => ({ colour: stir(ink("#6A4C26"), ink("#C99C52"), fbm(q[0] / 3, q[1] / 3)), gloss: 0.12, tight: 12 }));
        strip(f(-0.05, -0.05), f(1.05, -0.05), 4, unit([0, 0.7, -1]), gilt);
        strip(f(-0.05, 1.05), f(1.05, 1.05), 4, unit([0, -0.5, -1]), gilt);
        strip(f(-0.05, -0.09), f(-0.05, 1.09), 4, unit([-0.6, 0, -1]), gilt);
        strip(f(1.05, -0.09), f(1.05, 1.09), 4, unit([0.6, 0, -1]), gilt);
    }
    EYE.upright();
    // ---- The chair, pushed back, a shawl over it.
    EYE.hold([13, 80, 158]);
    {
        const oak = shaded((_u, v, q) => ({ colour: stir(ink("#5B3E28"), ink("#94693F"), noise(q[0] / 2 + v * 3, q[1] / 14)), gloss: 0.05, tight: 18 }));
        const coat = [{ wide: 5, long: 34, cover: 1.6, down: true }, { wide: 2.4, long: 22, cover: 1.6, down: true, touch: { brush: "dry" } }];
        for (const x of [-9, 35])
            wrap(p, EYE, pipe([[x, 40, 158], [x * 1.02, 72, 159], [x * 1.04, 100, 164]], (t) => 1.9 - t * 0.5), oak, coat);
        for (const y of [70, 82, 94])
            wrap(p, EYE, pipe([[-9, y, 159], [13, y + 1.6, 162.5], [35, y, 159]], () => 2.1), oak, coat);
        // The shawl hangs in folds, and is fringed.
        const cloth = (u, v) => {
            const x = lerp(-3, 24, u);
            const fold = Math.sin(u * 17 + v * 2.2) * 1.3 * (0.35 + v) + Math.sin(u * 7) * 0.8;
            return [x + v * 2.2 * (u - 0.5), 99.5 - v * 42 - Math.abs(u - 0.5) * 3, 156.5 - 1.7 * smooth(0, 0.14, v) + fold];
        };
        const wool = shaded((u, v) => {
            const stripe = Math.abs(((v * 9) % 1) - 0.5) < 0.16;
            const wide = Math.abs(((v * 9) % 3) - 1.5) < 0.3;
            return { colour: wide ? ink("#B5533C") : stripe ? ink("#D7B56F") : stir(ink("#2F5358"), ink("#4B777A"), noise(u * 40, v * 60)), thin: 0.12 };
        });
        wrap(p, EYE, cloth, wool, [{ wide: 11, long: 26, cover: 2.6 }, { wide: 5, long: 13, cover: 2.6, split: 0.3 }], { both: true });
    }
    EYE.hold();
    // The sun's own way through the room, seen where the air is not quite clear.
    for (let i = 0; i < 26; i++) {
        const [u, v, t] = [rand(), rand.between(0.1, 1), rand.between(0.1, 0.8)];
        const from = [lerp(x0, x1, u), lerp(y0, y1, v), WALL];
        const q = sum(from, SUN, -330 * t);
        const e = sum(from, SUN, -330 * Math.min(1, t + 0.3));
        if (q[1] < TOP + 4 || e[1] < TOP)
            continue;
        p.stroke(EYE.see(q), EYE.see(e), rand.between(50, 130), [[1.25, 0.98, 0.6], [0.2, 0.34, 0.4]], { brush: "air", depth: EYE.depth(q), alpha: 0.085, alphaNight: 0.05, streak: 0.5, sway: [1, 1] });
    }
    for (let i = 0; i < 34; i++) {
        const q = sum([lerp(x0, x1, rand()), lerp(y0, y1, rand.between(0.3, 1)), WALL], SUN, -rand.between(90, 270));
        const [x, y] = EYE.see(q);
        p.dab(x, y, 2.4, 2.4, 0, [[1.6, 1.3, 0.8], [0.5, 0.6, 0.6]], { brush: "disc", depth: EYE.depth(q), alpha: rand.between(0.2, 0.6), alphaNight: rand.between(0.05, 0.2), sway: [0.6, 0.6] });
    }
    // ---- The table, in its linen.
    const TABLE = { x0: -96, x1: 97, z0: -14, z1: 119 };
    // Creases from the iron, and the slight waves of cloth that has been leaned on.
    const lie = (x, z) => {
        const crease = (d) => 0.2 * Math.exp(-((d / 0.8) ** 2));
        return crease(x + 47) + crease(x - 3.4) + crease(x - 52) + crease(z - 71) + (fbm(x / 26 + 2, z / 15 + 5, 3) - 0.5) * 2.1 + (noise(x / 5, z / 7) - 0.5) * 0.12;
    };
    const linen = (x, z) => stir(ink("#D9CFBE"), ink("#EFE8DA"), noise(x / 8, z / 8));
    const top = (u, v) => [lerp(TABLE.x0, TABLE.x1, u), TOP, lerp(TABLE.z1, TABLE.z0, v)];
    const cloth = shaded((_u, _v, [x, , z]) => {
        // What stands on it keeps the sky off it.
        let open_ = 1;
        for (const [bx, bz, r] of [[CUP.x, CUP.z, 8.4], [LAMP[0], LAMP[2], 8], [-66, 90, 5], [67, 74, 17], [-46, 32, 3.6]])
            open_ *= 1 - 0.6 * Math.exp(-(Math.max(0, Math.hypot(x - bx, z - bz) - r) ** 2) / (r * 1.6));
        return { colour: linen(x, z), open: open_, thin: 0 };
    }, (_u, _v, [x, , z]) => unit([-(lie(x + 0.3, z) - lie(x - 0.3, z)) / 0.6, 1, -(lie(x, z + 0.3) - lie(x, z - 0.3)) / 0.6]), ON_CLOTH);
    const upright = [0, 1, 0];
    // Which way the edge of a shadow runs, near a place on the cloth: the sun's, or where there is none the lamp's.
    const lies = (o, lamp) => {
        const way = lamp ?? unit([LAMP[0] - o[0], LAMP[1] - o[1], LAMP[2] - o[2]]);
        const far = lamp ? 900 : Math.hypot(LAMP[0] - o[0], LAMP[1] - o[1], LAMP[2] - o[2]) - 12;
        return (!lamp || window_(o, way) > 0) && !(lamp ? BLOCKS : GLOBE).some((b) => b(o, way, far));
    };
    const along = (q, reach) => {
        // Nothing may stand up over the table's far edge.
        if (q[2] > TABLE.z1 - 10)
            return null;
        for (const lamp of [SUN, null]) {
            // Round a small circle, where does light turn to shadow? Between two such places runs the edge.
            const n = 20;
            const at = (k) => [q[0] + Math.cos((k / n) * 6.2832) * reach, TOP + 0.1, q[2] + Math.sin((k / n) * 6.2832) * reach];
            const turns = [];
            let last = lies(at(n - 1), lamp);
            for (let k = 0; k < n; k++) {
                const now = lies(at(k), lamp);
                if (now !== last)
                    turns.push(at(k - 0.5));
                last = now;
            }
            if (!turns.length)
                continue;
            if (turns.length !== 2)
                return [0.3, 0];
            const [dx, dz] = [turns[1][0] - turns[0][0], turns[1][2] - turns[0][2]];
            const l = Math.hypot(dx, dz) || 1;
            return [dx / l, (-dz / l) * ((TABLE.x1 - TABLE.x0) / (TABLE.z1 - TABLE.z0))];
        }
        return null;
    };
    const inside = (_u, _v, [x, , z]) => (z < TABLE.z1 - 1.6 && x > TABLE.x0 + 1 && x < TABLE.x1 - 1 ? 1 : 0);
    // A dark for the table's own far edge, then the ground of the cloth in strips across.
    strip([TABLE.x0, TOP - 1.6, TABLE.z1], [TABLE.x1, TOP - 1.6, TABLE.z1], 3, [0, 0, 1], woodwork(ink("#3B2C20")));
    for (let j = 0; j < 90; j++) {
        for (let i = 0; i < 72; i++) {
            const f = (a, b) => [lerp(TABLE.x0, TABLE.x1, a / 72), TOP, lerp(TABLE.z1, TABLE.z0, b / 90)];
            const [a, b, c] = [f(i, j), f(i + 1, j), f(i + 1, j + 1)];
            p.cell(EYE.see(a), EYE.see(b), EYE.see(c), cloth(f(i + 0.5, j + 0.5), upright, 0, 0), EYE.depth(b), EYE.depth(c));
        }
    }
    wrap(p, EYE, top, cloth, [
        { wide: 17, long: 74, cover: 1.6, along, where: inside, split: 0.12, touch: { streak: 0.16, dry: 0.12 } },
        { wide: 9, long: 48, cover: 1.8, along, where: inside, slant: 0.12, split: 0.1, touch: { streak: 0.2, dry: 0.15 } },
        { wide: 4.2, long: 24, cover: 1.1, along, slant: -0.1, split: 0.12, touch: { streak: 0.24, alpha: 0.9 }, where: (u, v, q) => inside(u, v, q) * (Math.exp(-(((q[0] - CUP.x) ** 2 + (q[2] - CUP.z) ** 2) / 1500)) + 0.35) },
        { wide: 2, long: 10, cover: 2.2, along, touch: { streak: 0.25 }, where: (_u, _v, q) => { const d = Math.hypot(q[0] - CUP.x, q[2] - CUP.z); return d > 7.6 && d < 17 ? 1 - (d - 7.6) / 12 : 0; } },
    ], { ground: 0 });
    // Its two blue stripes, and its hem.
    const dyed = shaded(() => ({ colour: ink("#4C6C86") }));
    const hem = shaded(() => ({ colour: ink("#F4EDDE") }));
    for (const [d, w, tone] of [[7.3, 2.3, dyed], [10.3, 0.8, dyed], [0.35, 1.1, hem]]) {
        drawn(p, EYE, (u) => [lerp(TABLE.x0 + d, TABLE.x1 - d, u), TOP, TABLE.z1 - d], Array.from({ length: 41 }, (_, i) => [i / 40, 0.5]), w * 0.42, (q, _n, u, v) => tone(q, upright, u, v), { streak: 0.5, dry: 0.2 });
        for (const x of [TABLE.x0 + d, TABLE.x1 - d])
            drawn(p, EYE, (_u, v) => [x, TOP, lerp(TABLE.z1 - d, TABLE.z0, v)], Array.from({ length: 31 }, (_, i) => [0.5, i / 30]), w, (q, _n, u, v) => tone(q, upright, u, v), { streak: 0.5, dry: 0.2 });
    }
    // Leaves let fall from the jar: five points to each, and its own small shadow.
    for (const [lx, lz, size, turn] of [[-51, 71, 3.3, 0.5], [-3, 82, 2.7, 2.2], [-38, 26, 3.7, -0.7], [9, 60, 2.3, 3.6]]) {
        const [n0, up_] = [[lx, TOP + 0.1, lz], upright];
        const [day, dark] = cloth([lx + 5, TOP, lz], up_, 0, 0);
        const lay = (tone, dx, dz, k) => {
            for (const [a, l] of [[0, 1], [0.95, 0.82], [-0.95, 0.82], [1.95, 0.5], [-1.95, 0.5]]) {
                for (const off of [-0.16, 0.16, 0]) {
                    const w = turn + a + off;
                    const c = [n0[0] + dx + Math.cos(w) * size * l * k, TOP, n0[2] + dz + Math.sin(w) * size * l * k];
                    p.stroke(EYE.see([n0[0] + dx, TOP, n0[2] + dz]), EYE.see(c), size * EYE.size(n0) * 0.24, hand(p, tone, 0.1), { depth: EYE.depth(n0), brush: "leaf" });
                }
            }
        };
        lay([times(day, 0.46), times(dark, 0.4)], 0.5, -1, 1.02);
        const [d, n] = shaded(() => ({ colour: ink(size > 3 ? "#C9702B" : "#D9A040"), thin: 0.3 }))(n0, up_, 0, 0);
        lay([d, n], 0, 0, 1);
        for (const a of [0, 0.95, -0.95])
            p.stroke(EYE.see(n0), EYE.see([n0[0] + Math.cos(turn + a) * size * 0.8, TOP, n0[2] + Math.sin(turn + a) * size * 0.8]), 0.9, [times(d, 0.5), times(n, 0.5)], { depth: EYE.depth(n0), brush: "line" });
        p.stroke(EYE.see(n0), EYE.see([n0[0] - Math.cos(turn) * size * 0.8, TOP + 0.6, n0[2] - Math.sin(turn + 0.3) * size * 0.8]), 1.3, [times(d, 0.55), times(n, 0.5)], { depth: EYE.depth(n0), brush: "line" });
    }
    // The weave, where the eye comes near: warp and weft, thread by thread, each lit as the cloth is.
    {
        const near = 15;
        const threads = (across) => {
            for (let s = -near; s < near; s += 0.27) {
                for (let t = -near * 1.4 - rand(); t < near * 1.4; t += rand.between(1.1, 2.2)) {
                    const [x, z] = across ? [CUP.x + t, CUP.z + s] : [CUP.x + s, CUP.z + t];
                    const far = Math.hypot(x - CUP.x, z - CUP.z);
                    if (far < 7 || far > near + 5 || rand() < (far - 9) / 12)
                        continue;
                    const q = [x, TOP + 0.02, z];
                    const c = cloth(q, upright, 0, 0);
                    const k = rand.chance(0.5) ? 1.09 : 0.86;
                    const e = across ? [x + 1.5, TOP, z] : [x, TOP, z + 1.5];
                    p.stroke(EYE.see(q), EYE.see(e), 1.15, [times(c[0], k), times(c[1], k)], { depth: EYE.depth(q), brush: "line", alpha: 0.34, streak: 0.2 });
                }
            }
        };
        threads(true);
        threads(false);
    }
    // ---- The lamp.
    EYE.hold([LAMP[0], 90, LAMP[2] - 4]);
    {
        const [lx, , lz] = LAMP;
        const side = through([[8, 74], [8.2, 75], [7.4, 76.6], [4, 78], [3.2, 79.4], [5.4, 82], [6.4, 85], [5.8, 88.4], [3.6, 91], [3.2, 92.4], [4.4, 93.4], [4.6, 95]]);
        const brass = shaded((_u, v, q) => ({ colour: v > 0.35 && v < 0.82 ? stir(ink("#2D5150"), ink("#4F7F78"), noise(q[0], q[1] * 2)) : stir(ink("#7D5A28"), ink("#D3A656"), noise(q[0] * 2, q[1])), gloss: 0.5, tight: 24 }));
        wrap(p, EYE, turned(lx, lz, (v) => side(1 - v)), brass, [{ wide: 8, long: 24, cover: 1.6 }, { wide: 4, long: 18, cover: 2, split: 0.3 }, { wide: 2, long: 11, cover: 1.2, split: 0.3 }], { ground: 1.7 });
        // The globe: paper-white glass, dim by day, by night the light itself.
        const globe = through([[2.6, 118], [4.4, 116.4], [8, 113.6], [10.4, 109], [11, 104], [10, 99], [7.4, 95.6], [4.6, 94]]);
        const glass = (q, n) => {
            const [d] = shaded(() => ({ colour: ink("#EFE9DA"), gloss: 0.1, tight: 40, thin: 0.5 }))(q, n, 0, 0);
            const hot = Math.max(0, -n[2] * 0.8 - n[1] * 0.25 + 0.08) ** 1.7;
            return hand(p, [d, add(times(ink("#F2913A"), 0.95), ink("#FFDFA6"), hot * 2.3)], 0.02);
        };
        wrap(p, EYE, turned(lx, lz, (v) => globe(v)), glass, [{ wide: 13, long: 40, cover: 2, down: true, touch: { streak: 0.1, dry: 0.1 } }, { wide: 6, long: 26, cover: 1.4, down: true, touch: { streak: 0.14 } }], { ground: 1.6 });
        const [gx, gy] = EYE.see(LAMP);
        const depth = EYE.depth(LAMP);
        // The glass above it: thin, seen by its edges and one long light.
        const chimney = turned(lx, lz, (v) => [2.7 - 0.7 * Math.sin(v * 2.7), lerp(129, 114.5, v)]);
        const clear_ = [[0.62, 0.66, 0.64], [0.95, 0.5, 0.19]];
        const side_ = (k) => [0, 0.2, 0.4, 0.6, 0.8, 1].map((v) => { const q = chimney(0, v); return EYE.see([lx + k * (q[0] - lx), q[1], lz]); });
        for (let k = -0.9; k <= 0.9; k += 0.15)
            p.line(side_(k), 5, clear_, { depth, alpha: 0.12 + 0.1 * k * k, alphaNight: 0.2 + 0.14 * k * k, from: 1, to: 1, dry: 0, streak: 0.1 });
        for (const s of [-1, 1])
            p.line(side_(s), 1.7, [[0.86, 0.86, 0.78], [1.3, 0.76, 0.3]], { depth, alpha: 0.9, from: 1, to: 1, dry: 0 });
        p.line(side_(-0.5).slice(1, 5), 3, [[1.2, 1.16, 1.02], [1.8, 1.2, 0.55]], { depth, alpha: 0.7, from: 0.1, to: 0.1, dry: 0 });
        p.line(Array.from({ length: 19 }, (_, i) => EYE.see([lx + Math.cos((i / 18) * 6.283) * 2.7, 129, lz + Math.sin((i / 18) * 6.283) * 2.7])), 1.6, [[0.95, 0.94, 0.84], [1.4, 0.86, 0.36]], { depth, dry: 0 });
        // Its light in the air of the room.
        for (const [r, k] of [[820, 0.16], [430, 0.24], [210, 0.4]])
            p.dab(gx, gy, r * 2, r * 2, 0, [[0, 0, 0], times(ink("#FF9F43"), k)], { brush: "glow", depth, from: 1, to: 1, alpha: 0, alphaNight: 1 });
    }
    // ---- A jar of twigs from the tree outside.
    EYE.hold([-66, 84, 86]);
    {
        const [jx, jz] = [-66, 90];
        const side = through([[3.4, 74], [4.8, 75], [5.2, 79], [5, 84], [3.9, 87.4], [3.7, 89.4], [4.3, 90.6]]);
        const stone = shaded((_u, v, q) => ({ colour: v < 0.34 ? stir(ink("#3E5E6E"), ink("#5E8290"), noise(q[0], q[1])) : stir(ink("#A8957A"), ink("#D9C9AC"), noise(q[0], q[1] * 1.6)), gloss: 0.16, tight: 20 }));
        const tips = [];
        const depth = EYE.depth([jx, 100, jz]);
        const [mx, my] = EYE.see([jx, 90, jz]);
        const bark = [ink("#5A4634"), ink("#2E1D10")];
        for (const [a, l] of [[-1.95, 96], [-1.55, 118], [-1.2, 92], [-2.4, 74], [-0.86, 70]])
            tips.push(...branch(p, mx + (a + 1.57) * 14, my + 6, a, l, 4.6, 2, () => bark, { depth, sway: [0, 0.12] }, 0.18));
        // Each spray takes the sun through its leaves from behind, or the lamp from the right.
        for (const [x, y] of tips) {
            leaves(p, {
                at: [x, y], size: [34, 25], count: 13, leaf: 25, clumps: 3, from: [-0.5, -0.8], hang: 0.6, maples: 0.75, through: 0.34,
                tone: (l, lx, _ly, shone) => {
                    const warm = smooth(80, 420, lx);
                    return [
                        shone ? stir([1.05, 0.36, 0.08], [1.5, 0.86, 0.24], l) : stir(stir(ink("#6E3026"), ink("#C4682C"), smooth(0.1, 0.55, l)), [1.25, 0.76, 0.28], smooth(0.5, 1, l) * 0.8),
                        stir(ink("#1C120E"), times(stir(ink("#A5521F"), ink("#F0A24A"), l), 0.75), smooth(0.2, 1, l) * (0.35 + 0.65 * warm)),
                    ];
                },
                touch: { depth, sway: [0.12, 0.3] },
            });
        }
        wrap(p, EYE, turned(jx, jz, (v) => side(1 - v)), stone, [{ wide: 8, long: 26, cover: 1.8, down: true }, { wide: 4.4, long: 17, cover: 1.8, split: 0.3 }], { ground: 1.4 });
        // Berries.
        for (let i = 0; i < 26; i++) {
            const [bx, by] = [mx + 26 + rand.normal() * 13, my - 44 + rand.normal() * 13];
            p.dab(bx, by, 7.6, 7.6, 0, hand(p, [ink("#A9341F"), ink("#5E1F10")], 0.14), { brush: "disc", depth, streak: 0.3 });
            p.dab(bx - 1.5, by - 1.8, 2.2, 1.7, 0.5, [[1.2, 0.9, 0.7], [0.6, 0.36, 0.2]], { depth, alpha: 0.8 });
        }
    }
    // ---- The cat.
    EYE.hold([60, 78, 62]);
    cat(p, shaded);
    // ---- The saucer, and the cup up to its tea. The eye comes so near these that they must hold together as they pass.
    EYE.hold([CUP.x, CUP.tea, CUP.z], 0.08);
    const china = (c, extra = {}) => ({ colour: c, gloss: 0.55, tight: 60, thin: 0.1, ...extra });
    const WHITE = ink("#EFEDE4");
    const BLUE = ink("#2F5688");
    {
        const side = through([[8.7, 75.95], [8.5, 75.98], [7.6, 75.3], [6.2, 74.75], [5, 74.7], [4.2, 74.9], [2, 74.8], [0.01, 74.8]]);
        const level = (_u, _v, _q, n) => (n[1] < 0 ? [-n[0], -n[1], -n[2]] : n);
        const dish = shaded(() => china(WHITE), level);
        const dishBlue = shaded((u, v) => china(stir(BLUE, WHITE, 0.12 + 0.4 * noise(u * 70, v * 9))), level);
        const plate = turned(CUP.x, CUP.z, (v) => side(v));
        wrap(p, EYE, plate, dish, [{ wide: 6, long: 24, cover: 1.6 }, { wide: 3, long: 14, cover: 2, split: 0.2 }, { wide: 1.5, long: 6, cover: 2, split: 0.2, where: (_u, v) => (v < 0.8 ? 1 : 0.2) }], { both: true, ground: 1.7 });
        // Sprigs round its rim, each three touches of the brush, and two fine rings.
        for (let i = 0; i < 10; i++) {
            const u = (i + 0.3) / 10;
            const pointed = (w) => (t) => w * Math.sin(clamp(t * 0.92 + 0.04) * 3.1415) ** 0.7;
            drawn(p, EYE, plate, Array.from({ length: 9 }, (_, k) => [u + k * 0.0075, 0.27 + 0.05 * Math.sin(k * 0.8)]), 0.06, dishBlue, {}, true);
            for (const [k, side] of [[1, -1], [2.5, 1], [4, -1], [5.5, 1], [7.4, -0.3]]) {
                const [u0, v0] = [u + k * 0.0075, 0.27 + 0.05 * Math.sin(k * 0.8)];
                drawn(p, EYE, plate, Array.from({ length: 6 }, (_, n) => [u0 + (n / 5) * 0.017, v0 + side * 0.13 * Math.sin((n / 5) * 1.4)]), pointed(0.34), dishBlue, {}, true);
            }
        }
        for (const [v, w] of [[0.085, 0.13], [0.52, 0.07], [0.555, 0.05]])
            drawn(p, EYE, plate, Array.from({ length: 121 }, (_, i) => [i / 120, v]), w, dishBlue, {}, true);
        // Its edge, on which the light runs.
        ring(8.72, 75.98, 0.16, (q, a) => light2(q, unit([Math.cos(a) * 0.7, 0.8, Math.sin(a) * 0.7]), china(WHITE, { gloss: 1 })), 220, 1.6);
        spoon(p, shaded);
    }
    function light2(q, n, s) {
        return [light(q, n, s, DAY, BLOCKS, EYE.at, rand), light(q, n, s, NIGHT, GLOBE, EYE.at, rand)];
    }
    // A line of paint round the cup at one height; `half_` keeps only the far (1) or the near (-1) side.
    function ring(r, y, thick, tone, n, over = 1.3, half_ = 0) {
        const f = (a) => [CUP.x + Math.cos(a) * r, y, CUP.z + Math.sin(a) * r];
        const at = Array.from({ length: n }, (_, i) => ((i + 0.5) / n) * 6.2832).filter((a) => !half_ || Math.sign(Math.sin(a)) === half_);
        const tones = smoothed(at.map((a) => tone(f(a), a)), 4);
        const seed = Math.floor(rand() * 256);
        at.forEach((a, i) => {
            const w = (0.54 / n) * 6.2832;
            const [A, M, C] = [EYE.see(f(a - w)), EYE.see(f(a)), EYE.see(f(a + w))];
            p.curve(A, [M[0] * 2 - (A[0] + C[0]) / 2, M[1] * 2 - (A[1] + C[1]) / 2], C, thick * EYE.size(f(a)) * over, tones[i], { depth: EYE.depth(f(a)), from: 1, to: 1, dry: 0.05, streak: 0.2, joined: 3, seed });
        });
    }
    {
        // Inside, down to the tea.
        const inside = shaded((_u, v) => china(stir(WHITE, ink("#B8602A"), smooth(0.55, 1, v) * 0.6)));
        const inner = (u, v) => {
            const a = u * 6.2832;
            const r = lerp(CUP.r - 0.18, CUP.r - 0.4, v);
            return [CUP.x + Math.cos(a) * r, lerp(CUP.rim, CUP.tea - 0.1, v), CUP.z + Math.sin(a) * r];
        };
        const turnedIn = (q, _n, u, v) => inside(q, unit([CUP.x - q[0], 0.5, CUP.z - q[2]]), u, v);
        wrap(p, EYE, inner, turnedIn, [{ wide: 3, long: 11, cover: 5 }, { wide: 0.9, long: 6, cover: 4 }], { both: true });
        // The tea: dark at its edge, where it is seen deepest.
        const r = CUP.r - 0.36;
        for (let k = 0; k < 60; k++) {
            const d = r * (1 - k / 60);
            const deep = (d / r) ** 5;
            const c = [stir(ink("#8A3410"), ink("#4A1707"), deep), stir(ink("#4A2410"), ink("#1E0D06"), deep)];
            ring(d - r / 120, CUP.tea, r / 60, () => c, Math.max(10, Math.round(72 * (d / r))), 2.4);
        }
    }
    p.opening();
    // ---- The near side of the cup, its handle behind it.
    {
        const handle = pipe([[CUP.x + 4.6, 80.7, CUP.z - 1], [CUP.x + 7.6, 81.2, CUP.z - 1.7], [CUP.x + 9, 79.6, CUP.z - 2.1], [CUP.x + 8.2, 77.6, CUP.z - 1.9], [CUP.x + 5.9, 76.9, CUP.z - 1.2], [CUP.x + 3.4, 77.6, CUP.z - 0.8]], (t) => 0.62 + 0.14 * Math.cos(t * 6.28));
        wrap(p, EYE, handle, shaded(() => china(WHITE)), [{ wide: 4, long: 12, cover: 3.4, down: true }, { wide: 1.5, long: 7, cover: 3, down: true, split: 0.2 }]);
        const side = through([[CUP.r, CUP.rim], [CUP.r - 0.06, 81.6], [5.45, 80], [5.05, 78.4], [4.2, 76.8], [3.3, 75.9], [3.1, 75.4], [3.2, 74.9]]);
        const at = turned(CUP.x, CUP.z, (v) => side(v));
        const glaze = shaded(() => china(WHITE));
        const blue = shaded((u, v) => china(stir(BLUE, WHITE, 0.06 + 0.5 * noise(u * 110, v * 30) ** 2)));
        wrap(p, EYE, at, glaze, [
            { wide: 9, long: 22, cover: 2.4, touch: { streak: 0.2 }, where: (_u, v) => (v > 0.15 ? 1 : 0) },
            { wide: 3.2, long: 13, cover: 2.6, split: 0.16, touch: { streak: 0.2 }, where: (_u, v) => (v > 0.09 ? 1 : 0) },
            { wide: 1.1, long: 7, cover: 1.3, split: 0.2, touch: { streak: 0.25 }, where: (_u, v) => (v > 0.05 ? 1 : 0) },
        ], { ground: 2 });
        // The sea, in a blue that ran a little in the kiln: three waves one under another, and gulls.
        const N = 150;
        const wave = (v, high, n, off) => Array.from({ length: N + 1 }, (_, i) => {
            const x = (i / N) * 6.2832 * n + off;
            return [i / N, v + high * (Math.sin(x) + 0.35 * Math.sin(2 * x + 0.8))];
        });
        const swelling = (n, w, off) => (t) => w * (0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 6.2832 * n + off + 1.2)) ** 1.4);
        drawn(p, EYE, at, wave(0.37, 0.03, 9, 0), swelling(9, 0.42, 0), blue);
        drawn(p, EYE, at, wave(0.46, 0.026, 9, 1.4), swelling(9, 0.3, 1.4), blue);
        drawn(p, EYE, at, wave(0.535, 0.02, 9, 2.8), swelling(9, 0.2, 2.8), blue);
        drawn(p, EYE, at, Array.from({ length: N + 1 }, (_, i) => [i / N, 0.075]), 0.16, blue);
        drawn(p, EYE, at, Array.from({ length: N + 1 }, (_, i) => [i / N, 0.112]), 0.05, blue);
        drawn(p, EYE, at, Array.from({ length: N + 1 }, (_, i) => [i / N, 0.86]), 0.12, blue);
        for (const [u, v] of [[0.7, 0.2], [0.725, 0.245], [0.79, 0.21], [0.82, 0.18], [0.62, 0.23]]) {
            for (const k of [-1, 1])
                drawn(p, EYE, at, [[u, v], [u + k * 0.006, v - 0.022], [u + k * 0.014, v - 0.012]], (t) => 0.11 * (1 - t * 0.8), blue);
        }
        // The rim, near and far, and a hair of gold along it.
        const lip = (q, a) => light2(q, unit([Math.cos(a) * 0.5, 0.9, Math.sin(a) * 0.5]), china(WHITE, { gloss: 1.4 }));
        ring(CUP.r - 0.1, CUP.rim, 0.24, lip, 260, 1.2);
        ring(CUP.r - 0.02, CUP.rim - 0.05, 0.05, (q, a) => light2(q, unit([Math.cos(a), 0.6, Math.sin(a)]), { colour: ink("#C08A3A"), gloss: 1.6, tight: 20 }), 260, 1.2, -1);
    }
    // What the tea shows of the window: a bright skin along its far edge, in three pieces, as the panes are.
    for (const [d, w, a0, a1] of [[0.55, 0.17, 1.86, 2.16], [0.55, 0.17, 2.2, 2.5], [0.86, 0.08, 1.95, 2.42]]) {
        const pts = Array.from({ length: 7 }, (_, i) => EYE.see([CUP.x + Math.cos(lerp(a0, a1, i / 6)) * (CUP.r - d), CUP.tea, CUP.z + Math.sin(lerp(a0, a1, i / 6)) * (CUP.r - d)]));
        for (const over of [1, 1.8])
            p.curve(pts[0], [pts[3][0] * 2 - (pts[0][0] + pts[6][0]) / 2, pts[3][1] * 2 - (pts[0][1] + pts[6][1]) / 2], pts[6], w * EYE.size([CUP.x, CUP.tea, CUP.z]) * 1.7 * over, [[1.35, 1.14, 0.84], [0.36, 0.48, 0.52]], { brush: "air", depth: 1.004, alpha: 0.6, alphaNight: 0.45, streak: 0 });
    }
    // Steam, turning as it goes up.
    {
        const [sx, sy] = EYE.see([CUP.x, CUP.tea, CUP.z]);
        for (let k = 0; k < 3; k++) {
            for (let i = 0; i < 34; i++) {
                const t = (i + k / 3) / 34;
                const bend = (at) => (k - 1) * 11 * (1 - at) + Math.sin(at * (5.2 + k) + k * 2.3) * (4 + 24 * at) + (18 + k * 9) * at * at;
                const [x, y] = [sx + bend(t), sy - 4 - (230 + k * 30) * t];
                const angle = Math.atan2(-(230 + k * 30) * 0.05, bend(t + 0.05) - bend(t));
                p.dab(x, y, 34 + 44 * t, (9 + 26 * t) * (0.8 + 0.3 * k), angle, [[1.5, 1.32, 1.02], [0.7, 0.52, 0.36]], { brush: "air", depth: 0.995, alpha: 0.19 * (1 - t) ** 0.8, alphaNight: 0.14 * (1 - t) ** 0.8, streak: 0.7, sway: [4 * t, 2] });
            }
        }
    }
    EYE.hold();
    // ---- The book, its picture half seen; the glasses laid on it; a pear.
    EYE.hold([23, 75, 32]);
    book(p, shaded);
    EYE.hold([-46, 77, 29]);
    pear(p, shaded);
    EYE.hold();
    return p.done();
}
function spoon(p, shaded) {
    const silver = shaded((u) => ({ colour: stir(ink("#A9AFB2"), ink("#E6E6DF"), Math.sin(u * 12) * 0.5 + 0.5), gloss: 1.3, tight: 26 }));
    const stem = pipe([[CUP.x - 8.4, 76.4, CUP.z - 7.6], [CUP.x - 5.2, 76, CUP.z - 7.4], [CUP.x - 1, 75.5, CUP.z - 7]], (t) => (0.3 - 0.14 * Math.sin(t * 3)) * Math.min(1, 0.35 + t * 9));
    wrap(p, EYE, stem, silver, [{ wide: 1.6, long: 14, cover: 3, down: true }], { outline: 1 });
    p.line([[CUP.x - 8.2, 76.72, CUP.z - 7.6], [CUP.x - 5.2, 76.24, CUP.z - 7.4], [CUP.x - 1, 75.72, CUP.z - 7]].map((q) => EYE.see(q)), 1.1, [[1.1, 1.08, 1], [0.5, 0.42, 0.34]], { depth: EYE.depth([CUP.x, 76, CUP.z]), alpha: 0.85, dry: 0.2, from: 0.2, to: 0.2 });
    const bowl = (u, v) => {
        const [a, r] = [u * 6.2832, v];
        return [CUP.x + 1.2 + Math.cos(a) * r * 2.3, 75.5 + r * r * 0.4, CUP.z - 6.9 + Math.sin(a) * r * 1.35];
    };
    wrap(p, EYE, bowl, silver, [{ wide: 3, long: 9, cover: 4 }, { wide: 1.1, long: 6, cover: 3, split: 0.2 }], { both: true });
}
function pear(p, shaded) {
    const [x, z] = [-46, 32];
    const side = through([[0.1, 84], [1.5, 83.6], [2, 82], [2.3, 80.4], [3.3, 78.6], [3.8, 76.8], [3.4, 75], [1.6, 74.1], [0.1, 74.2]]);
    const at = (u, v) => {
        const [r, y] = side(v);
        const a = u * 6.2832;
        return [x + Math.cos(a) * r + (y - 78) * 0.13, y, z + Math.sin(a) * r];
    };
    const skin = shaded((u, v, q) => ({ colour: stir(stir(ink("#7E8436"), ink("#D3B24A"), noise(u * 7, v * 6)), ink("#B0592C"), smooth(0.5, 0.85, noise(u * 5 + 3, v * 3)) * 0.7 + (noise(q[0] * 9, q[1] * 9) > 0.86 ? 0.4 : 0)), gloss: 0.2, tight: 26, thin: 0.06 }));
    wrap(p, EYE, at, skin, [{ wide: 13, long: 26, cover: 3.4 }, { wide: 6, long: 17, cover: 3, down: true }, { wide: 2.6, long: 9, cover: 2, split: 0.2 }]);
    p.line([EYE.see([x + 0.7, 83.8, z]), EYE.see([x + 1.1, 85.4, z]), EYE.see([x + 2, 86.8, z])], 3.4, [ink("#4A3722"), ink("#1C120A")], { depth: EYE.depth([x, 85, z]), to: 1.4 });
}
function book(p, shaded) {
    const { rand } = p;
    const [cx, cz] = [23, 35];
    const turn = -0.2;
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    const [wide, high] = [18.5, 25];
    // A leaf rises from the spine and falls to its edge.
    const rise = (a) => 1.9 * Math.sin(clamp(a) ** 0.62 * Math.PI) * (1 - 0.35 * a) + 0.75 * (1 - a * 0.7);
    const leaf = (side) => (u, v) => {
        const x = side * u * wide;
        const z = (0.5 - v) * high;
        return [cx + x * c - z * s, TOP + 0.3 + rise(u), cz + x * s + z * c];
    };
    const up = (_u, _v, _q, n) => (n[1] < 0 ? [-n[0], -n[1], -n[2]] : n);
    // The cover beneath, and the thickness of the pages.
    const boards = shaded(() => ({ colour: ink("#7A2F2A"), gloss: 0.04 }));
    const cover = (u, v) => {
        const [x, z] = [(u - 0.5) * 2 * (wide + 0.8), (0.5 - v) * (high + 1.4)];
        return [cx + x * c - z * s, TOP + 0.3, cz + x * s + z * c];
    };
    wrap(p, EYE, cover, boards, [{ wide: 12, long: 40, cover: 3 }], { both: true });
    for (const side of [-1, 1]) {
        for (let k = 0; k < 7; k++) {
            const a = leaf(side);
            const f = (u) => {
                const q = a(u, 1);
                return EYE.see([q[0], q[1] * (k / 7) + (TOP + 0.3) * (1 - k / 7), q[2]]);
            };
            const m = a(0.5, 1);
            p.line([0, 0.15, 0.35, 0.6, 0.8, 1].map(f), 2.6, hand(p, shaded(() => ({ colour: k % 2 ? ink("#E8DDC4") : ink("#A8977A") }))(m, [0, 0.3, -1], 0, 0), 0.05), { depth: EYE.depth(m), brush: "body" });
        }
    }
    const paper = ink("#EFE6D2");
    const printed = shaded((_u, v) => ({ colour: stir(paper, ink("#DDCDAE"), Math.abs(v - 0.5) * 0.5), thin: 0.05 }), up);
    const tones = shaded(() => ({ colour: [1, 1, 1] }), up);
    for (const side of [-1, 1]) {
        const at = leaf(side);
        const page = (u, v) => (u > 0.05 && u < 0.95 && v > 0.05 && v < 0.95 ? 1 : 0);
        wrap(p, EYE, at, printed, [{ wide: 9, long: 40, cover: 1.4, down: true, where: page, touch: { streak: 0.12 } }, { wide: 5, long: 26, cover: 1.4, down: true, where: page, split: 0.12, touch: { streak: 0.14 } }], { both: true, ground: 1.6 });
        // On the left a picture: a whale, under a small boat. On the right, words.
        if (side < 0) {
            const lay = (u, v, colour, w, l, angle = 0, brush = "body") => {
                const q = at(u, v);
                const [d, n] = tones(q, [0, 1, 0], u, v);
                const [x, y] = EYE.see(q);
                const [x2, y2] = EYE.see(at(clamp(u + 0.02), v));
                p.dab(x, y, l, w, Math.atan2(y2 - y, x2 - x) * 1 + angle, hand(p, [[colour[0] * d[0], colour[1] * d[1], colour[2] * d[2]], [colour[0] * n[0], colour[1] * n[1], colour[2] * n[2]]], 0.04), { depth: EYE.depth(q), brush, from: 0.4, to: 0.3 });
            };
            for (let i = 0; i < 620; i++) {
                const [u, v] = [rand.between(0.13, 0.9), rand.between(0.12, 0.86)];
                const sea = v > 0.34 + 0.012 * Math.sin(u * 30);
                lay(u, v, sea ? stir(ink("#7FA8A6"), ink("#1F4A5C"), smooth(0.34, 0.86, v)) : stir(ink("#E8CF9E"), ink("#A9BDB6"), smooth(0.34, 0.12, v)), 5, 17);
            }
            // The whale: a long back in one sweep, the pale of its throat, a flipper, its flukes, a small eye. Its head is
            // to the right, and u runs from the spine outward, to the left.
            const pen = (points, w, c, by = 0.05) => drawn(p, EYE, at, points, w, (q, _n, u, v) => {
                const [d, n] = tones(q, [0, 1, 0], u, v);
                return hand(p, [[c[0] * d[0], c[1] * d[1], c[2] * d[2]], [c[0] * n[0], c[1] * n[1], c[2] * n[2]]], by);
            }, { from: 0.4, to: 0.1 }, true);
            const along = (off, t0 = 0, t1 = 1) => Array.from({ length: 13 }, (_, i) => {
                const t = lerp(t0, t1, i / 12);
                return [0.22 + 0.62 * t, 0.6 + 0.055 * Math.sin(t * 3.4 - 0.4) - 0.05 * t + off * Math.sin(clamp(t * 0.96 + 0.04, 0, 0.999) * 3.1415) ** 0.7];
            });
            const girth = (k) => (t) => k * (0.12 + 0.88 * Math.sin(clamp((1 - t) * 0.94 + 0.04, 0, 0.999) * 3.1415) ** 0.62 * (1 - 0.45 * t));
            pen(along(0), girth(4.4), ink("#2B3B47"));
            pen(along(0.034, 0.02, 0.6), (t) => 1.6 * Math.sin(clamp(t * 0.9 + 0.08, 0, 0.999) * 3.1415) ** 0.8, ink("#C9D0C4"));
            for (const off of [0.026, 0.036, 0.046])
                pen(along(off, 0.06, 0.5), () => 0.12, ink("#6D838A"));
            pen(along(-0.036, 0.1, 0.72), (t) => 0.7 * Math.sin(t * 3.1), ink("#5F7C88"));
            pen([[0.45, 0.63], [0.49, 0.68], [0.55, 0.71]], (t) => 1.3 * (1 - t * 0.8), ink("#22303B"));
            for (const k of [-1, 1])
                pen([[0.82, 0.585], [0.865, 0.575 + k * 0.03], [0.885, 0.57 + k * 0.075]], (t) => 1.1 * (1 - t * 0.85), ink("#2B3B47"));
            pen([[0.3, 0.598], [0.308, 0.598]], () => 0.42, ink("#F1E6CC"));
            pen([[0.302, 0.598], [0.307, 0.598]], () => 0.24, ink("#10161A"));
            // The boat over it, and its one sail.
            pen([[0.5, 0.335], [0.545, 0.352], [0.6, 0.334]], (t) => 0.7 * Math.sin(t * 2.6 + 0.3), ink("#7A3C2C"));
            pen([[0.545, 0.335], [0.552, 0.25], [0.55, 0.2]], (t) => 2 * (1 - t), ink("#F6EBD2"));
        }
        else {
            for (let r = 0; r < 15; r++) {
                const v = 0.15 + r * 0.047;
                const last = r % 5 === 4 ? rand.between(0.4, 0.7) : 0.88;
                for (let u = r % 5 === 0 ? 0.2 : 0.14; u < last;) {
                    const w = rand.between(0.025, 0.085);
                    const [a, b] = [at(u, v), at(Math.min(last, u + w), v)];
                    const [d, n] = tones(a, [0, 1, 0], u, v);
                    const k = 0.2;
                    p.stroke(EYE.see(a), EYE.see(b), 2.2, [[d[0] * k, d[1] * k * 0.94, d[2] * k * 0.86], [n[0] * k, n[1] * k, n[2] * k]], { depth: EYE.depth(a), brush: "dry", alpha: 0.72, dry: 0.5 });
                    u += w + 0.017;
                }
            }
        }
    }
    // The glasses, folded on the page of words.
    const wire = shaded(() => ({ colour: ink("#6B4A26"), gloss: 1.6, tight: 20 }));
    const on = (u, v, lift = 0.5) => {
        const q = leaf(1)(u, v);
        return [q[0], q[1] + lift, q[2]];
    };
    for (const [u0, v0] of [[0.4, 0.72], [0.7, 0.66]]) {
        const lens = Array.from({ length: 17 }, (_, i) => on(u0 + Math.cos((i / 16) * 6.283) * 0.125, v0 + Math.sin((i / 16) * 6.283) * 0.077));
        // The lens, and the bright shape it throws.
        const [mx, my] = EYE.see(on(u0, v0));
        p.dab(mx + 4, my + 7, 52, 34, 0.05, [[0.5, 0.42, 0.3], [0.05, 0.03, 0.02]], { brush: "wash", depth: EYE.depth(on(u0, v0)), alpha: 0.24, alphaNight: 0.4 });
        p.dab(mx - 3, my - 2, 38, 22, -0.2, [[1.6, 1.42, 1.1], [0.5, 0.32, 0.18]], { brush: "wash", depth: EYE.depth(on(u0, v0)), alpha: 0.32, alphaNight: 0.3 });
        for (let i = 0; i < 16; i++)
            p.stroke(EYE.see(lens[i]), EYE.see(lens[i + 1]), 2.6, wire(lens[i], unit([Math.cos((i / 16) * 6.283), 0.8, -Math.sin((i / 16) * 6.283)]), 0, 0), { depth: EYE.depth(lens[i]), from: 1, to: 1, joined: 3, dry: 0 });
    }
    const bridge = [on(0.52, 0.69), on(0.55, 0.665, 0.9), on(0.58, 0.68)].map((q) => EYE.see(q));
    p.line(bridge, 2.6, wire(on(0.55, 0.68), [0, 1, 0], 0, 0), { depth: EYE.depth(on(0.55, 0.68)) });
    p.line([on(0.28, 0.72), on(0.36, 0.6, 0.8), on(0.62, 0.56, 0.7), on(0.8, 0.57, 0.4)].map((q) => EYE.see(q)), 2.4, wire(on(0.5, 0.6), [0, 1, 0], 0, 0), { depth: EYE.depth(on(0.5, 0.6)) });
}
function cat(p, by) {
    const shaded = (skin, bump) => by(skin, bump, BY_CLOTH);
    const { rand } = p;
    // Curled: a low round of back and haunch, the head laid on the tail.
    const body = (u, v) => {
        const [a, b] = [u * 6.2832, v * Math.PI * 0.5];
        const haunch = 1 + 0.1 * Math.cos(a - 0.5) - 0.05 * Math.cos(2 * a + 0.8);
        const r = Math.cos(b) ** 0.72;
        return [67 + Math.cos(a) * r * 18.5 * haunch, TOP + 0.4 + 13.6 * Math.sin(b) ** 0.86 * (1 + 0.07 * Math.cos(a - 0.4)), 74 + Math.sin(a) * r * 13.5];
    };
    const coat = (q, k) => {
        const stripe = smooth(0.52, 0.66, noise(k, q[1] * 0.12 + 3) * 0.7 + 0.3 * noise(q[0] * 0.5, q[2] * 0.5));
        return stir(stir(ink("#9C8C7E"), ink("#C6B6A2"), noise(q[0] * 0.4, q[1] * 0.4)), ink("#4A3E38"), stripe * 0.74);
    };
    const fur = [
        { wide: 12, long: 32, cover: 3 },
        { wide: 5, long: 24, cover: 3, slant: 0.16, touch: { to: 0.05, dry: 0.5 } },
        { wide: 2.2, long: 17, cover: 2.6, slant: 0.22, touch: { to: 0.02, from: 0.5, dry: 0.4, streak: 0.7 } },
    ];
    const outward = (_u, _v, q, n) => {
        const d = [q[0] - 67, q[1] - 78, q[2] - 74];
        return n[0] * d[0] + n[1] * d[1] + n[2] * d[2] < 0 ? [-n[0], -n[1], -n[2]] : n;
    };
    wrap(p, EYE, body, shaded((u, _v, q) => ({ colour: coat(q, u * 26), thin: 0.12 }), outward), fur, { both: true });
    // The tail comes round the front, thick and ringed.
    const tail = pipe([[87, 76.4, 73], [86, 76.6, 63], [77, 76.6, 57.6], [66, 76.4, 55.4], [57, 76.2, 55.6], [50.5, 76, 57.6]], (t) => 2.9 * (1 - 0.4 * t ** 3));
    wrap(p, EYE, tail, shaded((_u, v, q) => ({ colour: stir(coat(q, 3), ink("#3A312B"), smooth(0.2, 0.7, Math.sin(v * 44)) * 0.7 + smooth(0.9, 1, v)), thin: 0.12 })), [
        { wide: 8, long: 24, cover: 3, down: true }, { wide: 3, long: 18, cover: 3, down: true, slant: 0.12, touch: { to: 0.03, dry: 0.4 } },
    ]);
    // The head, low, its chin on the tail.
    const [hx, hy, hz] = [53.5, 80.4, 63];
    const head = (u, v) => {
        const [a, b] = [u * 6.2832, v * Math.PI];
        const cheek = 1 + 0.1 * Math.sin(b) ** 4;
        return [hx + Math.sin(b) * Math.cos(a) * 6.3 * cheek, hy + Math.cos(b) * 4.9, hz + Math.sin(b) * Math.sin(a) * 5.4];
    };
    const face = shaded((_u, _v, q) => {
        const [dx, dy] = [q[0] - hx + 0.6, q[1] - hy];
        const muzzle = Math.exp(-((dx / 2.5) ** 2 + ((dy + 2.3) / 1.7) ** 2));
        const mark = dy > 0.6 ? smooth(0.1, 0.8, Math.sin(dx * 2.6 + 1.5)) * smooth(0.6, 2.4, dy) : 0;
        return { colour: stir(stir(ink("#A08C77"), ink("#40362E"), mark * 0.75), ink("#E6DAC6"), muzzle * 0.9), thin: 0.12 };
    });
    // Ears first, behind it.
    for (const s of [-1, 1]) {
        const [root0, root1, tip] = [[hx + s * 5.4 - 0.3, hy + 1.9, hz], [hx + s * 1.5 - 0.3, hy + 4.4, hz], [hx + s * 5.2 - 0.3, hy + 8.4, hz - 0.4]];
        const depth = EYE.depth(root0);
        const shell = shaded(() => ({ colour: ink("#5E4F43"), thin: 0.7 }));
        const pink = shaded(() => ({ colour: ink("#C58F78"), thin: 0.8 }));
        for (let i = 0; i < 16; i++) {
            const base = between(root0, root1, (i + 0.5) / 16);
            const q = between(base, tip, 0.4);
            p.stroke(EYE.see(base), EYE.see(between(base, tip, 0.96)), 4.6, hand(p, (i > 3 && i < 12 ? pink : shell)(q, unit([s * 0.3, 0.2, -1]), 0, 0), 0.08), { depth, from: 1, to: 0.08, dry: 0.1 });
        }
        p.stroke(EYE.see(root0), EYE.see(tip), 2.4, shell(tip, unit([s, 0.4, -0.3]), 0, 0), { depth, to: 0.2 });
        p.stroke(EYE.see(root1), EYE.see(tip), 2.2, shell(tip, unit([-s, 0.4, -0.3]), 0, 0), { depth, to: 0.2 });
    }
    wrap(p, EYE, head, face, [
        { wide: 9, long: 18, cover: 3, down: true }, { wide: 3.4, long: 13, cover: 3, down: true, touch: { to: 0.05 } }, { wide: 1.7, long: 9, cover: 2.4, down: true, touch: { to: 0.02, dry: 0.4 } },
    ]);
    // Asleep: two lines, a nose, a few whiskers.
    const on = (x, y) => {
        const z = hz - Math.sqrt(Math.max(0, 1 - ((x / 6.6) ** 2 + (y / 5) ** 2))) * 5.4;
        return EYE.see([hx + x, hy + y, z - 0.1]);
    };
    const depth = EYE.depth([hx, hy, hz - 5]) * 0.998;
    const dark = [ink("#1E1713"), ink("#0A0705")];
    for (const s of [-1, 1]) {
        p.line([on(-0.7 + s * 1.5, -0.35), on(-0.7 + s * 2.3, -0.85), on(-0.7 + s * 3.2, -0.72), on(-0.7 + s * 4, -0.05)], (t) => 1.5 + Math.sin(t * 3) * 1.5, dark, { depth, brush: "body", dry: 0, from: 0.3, to: 0.2 });
        for (let i = 0; i < 4; i++)
            p.curve(on(-0.7 + s * 1.5, -2.2 - i * 0.22), on(-0.7 + s * 4.6, -1.7 - i * 0.7), EYE.see([hx - 0.7 + s * (8.6 - i * 0.4), hy - 1.5 - i * 1.1, hz - 3.6]), 0.8, [[1.1, 0.98, 0.8], [0.5, 0.32, 0.18]], { depth, brush: "line", alpha: 0.75, from: 0.8, to: 0.1 });
    }
    p.dab(...on(-0.7, -1.7), 6, 4.2, 0, [ink("#9E5A50"), ink("#3A1A14")], { depth, brush: "leaf" });
    p.stroke(on(-0.7, -2), on(-0.7, -2.7), 1, dark, { depth, brush: "line" });
    for (const s of [-1, 1])
        p.stroke(on(-0.7, -2.7), on(-0.7 + s * 1.2, -3.05), 1, dark, { depth, brush: "line" }, s * 0.2);
    // A paw, tucked by the chin.
    const paw = shaded(() => ({ colour: ink("#DCCDB6"), thin: 0.1 }));
    const foot = (u, v) => {
        const [a, b] = [u * 6.2832, v * Math.PI];
        return [48.6 + Math.sin(b) * Math.cos(a) * 3, TOP + 1.4 + Math.cos(b) * 1.35, 59.8 + Math.sin(b) * Math.sin(a) * 2];
    };
    wrap(p, EYE, foot, paw, [{ wide: 6, long: 13, cover: 3 }, { wide: 2.4, long: 9, cover: 3, touch: { to: 0.05 } }]);
    for (const x of [-0.9, 0.7])
        p.stroke(EYE.see([47 + x, TOP + 1.5, 57.6]), EYE.see([46.8 + x, TOP + 0.7, 57.4]), 1.2, dark, { depth: EYE.depth([48, 75, 57]), brush: "line", alpha: 0.7 });
    // Loose hairs along its back, where the light finds them.
    for (let i = 0; i < 170; i++) {
        const u = rand.between(0.02, 0.98);
        const q = body(u, rand.between(0.55, 0.95));
        const n = unit([q[0] - 67, (q[1] - 76) * 1.6, q[2] - 74]);
        const tone = shaded(() => ({ colour: ink("#CDBBA2"), thin: 0.9 }))(q, n, 0, 0);
        const tip = sum(sum(q, n, rand.between(0.5, 1)), [rand.normal() * 0.6, 0.1, 0], 1);
        p.stroke(EYE.see(q), EYE.see(tip), 1.1, tone, { depth: EYE.depth(q), brush: "line", alpha: 0.6, to: 0.05 });
    }
}
