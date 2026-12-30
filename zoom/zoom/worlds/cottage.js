// The cottage across the lake. It is seen three times over, across the water, from the shore, and at the window, so it
// is painted at three sizes of brush, the smallest around the window.
import { ink, stir, times, under } from "../paint/colour.js?316b76f7";
import { blade, branch, clamp, hand, leaves, lerp, lit, mist, mixed, on, plane, plus, smooth } from "../paint/kit.js?316b76f7";
import { fbm, rng } from "../paint/noise.js?316b76f7";
/** The open window: its middle, and half its size. */
export const WINDOW = { at: [1012, 516], half: [21, 17] };
// Its red has been painted over red for a hundred years, and the lake's side of it has gone grey.
const RED = [ink("#8A3A36"), ink("#141619")];
const RED_LIT = [ink("#BC5B47"), ink("#2A3B42")];
const GREY = [ink("#8C8A92"), ink("#1C2C34")];
const WHITE = [ink("#D3D8DE"), ink("#34505A")];
const SLATE = [ink("#48586C"), ink("#0B1920")];
const STONE = [ink("#747C88"), ink("#12222A")];
const FROST = [ink("#E9F0F6"), ink("#5B7F89")];
const LAMPLIT = [ink("#F3C9A4"), ink("#7FA3A6")];
export function cottage(p, haze, shore) {
    const { rand } = p;
    const [cx, cy] = WINDOW.at;
    const [hw, hh] = WINDOW.half;
    const at = (x, y) => [cx + x, cy + y];
    // The window's light, on what lies in front of it.
    const spill = (x, y, k = 1) => {
        const [dx, dy] = [Math.max(0, Math.abs(x - cx) - hw * 0.7), Math.max(0, Math.abs(y - cy) - hh * 0.5)];
        const s = k / (1 + (dx * dx + dy * dy * 0.7) / 110);
        return [times(ink("#FFB45A"), s * 0.34), times(ink("#FF9A3C"), s * 0.95)];
    };
    // It lights a thing in the thing's own colour, which its colour by day tells.
    const glow = (c, x, y, k = 1) => {
        const [day, night] = spill(x, y, k);
        return plus(c, under(c[0], times(day, 1.5)), under(c[0], times(night, 2.1)));
    };
    const base = 40; // from the window's middle down to the footing
    p.depth = 1.03;
    // The bank it stands on.
    const bank = (x) => shore - 3 - 7 * Math.exp(-(((x - cx - 40) / 120) ** 4)) - 1.4 * Math.sin(x / 9);
    for (let x = cx - 180; x < cx + 270; x += 6) {
        const d = smooth(cx - 180, cx - 130, x) * smooth(cx + 270, cx + 200, x);
        p.stroke([x, bank(x) + 1], [x, shore + 26], 7, [ink("#3E6668"), ink("#0B1A1F")], { brush: "flat", alpha: d });
    }
    // It goes on down under the water, for the eye comes close enough to look over the edge of the ground before it.
    const chance = rng(61);
    for (let i = 0; i < 700; i++) {
        const [x, y] = [chance.between(cx - 175, cx + 270), shore + 26 * chance()];
        const k = clamp(fbm(x / 14, y / 5) * 1.6 - 0.55 + chance.normal() * 0.08);
        p.dab(x, y, chance.between(5, 13), chance.between(1.4, 3), chance.normal() * 0.2, [stir(ink("#2B4F50"), ink("#93ABA4"), k), stir(ink("#061015"), ink("#1A3438"), k)], { alpha: smooth(cx - 175, cx - 120, x) * smooth(cx + 270, cx + 190, x), seed: i & 255 });
    }
    for (let i = 0; i < 900; i++) {
        const x = rand.between(cx - 175, cx + 270);
        const top = bank(x);
        const y = lerp(top, shore + 1, rand());
        const d = smooth(cx - 175, cx - 120, x) * smooth(cx + 270, cx + 190, x);
        const c = [stir(ink("#2F5557"), ink("#C2D2CE"), clamp(fbm(x / 14, y / 5) * 1.6 - 0.5)), stir(ink("#061015"), ink("#1D3A3F"), clamp(fbm(x / 14, y / 5) * 1.6 - 0.5))];
        p.dab(x, y, rand.between(5, 13), rand.between(1.6, 3.4), rand.normal() * 0.16, glow(hand(p, c, 0.1), x, y, 0.5), { alpha: d, brush: "body" });
    }
    // The lean-to at the far end, of grey boards nobody painted, its door off the latch.
    const shed = [at(124, -8), at(163, 4), at(163, base - 4), at(124, base - 3)];
    plane(p, shed, 11, 17, (u, v) => hand(p, lit(mixed(GREY, STONE, clamp(fbm(u * 9, v * 3) * 1.4 - 0.3)), lerp(0.78, 0.5, v) * lerp(1, 0.8, u)), 0.13), { upright: true, over: 1.1, dry: 0.4 });
    for (let i = 1; i < 11; i++)
        p.stroke(on(shed, i / 11 + rand.normal() * 0.006, 0), on(shed, i / 11 + rand.normal() * 0.012, 1), 0.5, lit(GREY, 0.22), { brush: "line", alpha: 0.8 });
    plane(p, [at(140, 6), at(153, 9), at(153, base - 4), at(140, base - 4)], 4, 14, () => lit(GREY, 0.16), { upright: true });
    plane(p, [at(150, 7.4), at(158, 11), at(158, base - 1.4), at(150, base - 3.6)], 3, 14, () => hand(p, lit(GREY, 0.72), 0.12), { upright: true });
    const tin = [at(121, -17), at(163, -5), at(169, 6), at(121, -6)];
    plane(p, tin, 5, 18, (u, v) => hand(p, mixed(mixed(SLATE, [ink("#8E5B4C"), ink("#1A2226")], clamp(fbm(u * 6, v * 3) * 2 - 0.8)), FROST, (1 - v) * 0.5), 0.1), { over: 1.2 });
    // The side of the house, going back to the right, out of the light: its boards are not all of an age, and it has
    // settled a little towards the lake.
    const side = [at(46, -30), at(128, -25), at(127, base - 4), at(46, base)];
    const settle = (u) => 1.3 * Math.sin(u * 3.1);
    const along = (u, v) => { const [x, y] = on(side, u, v); return [x, y + settle(u) * (1 - v)]; };
    plane(p, side, 10, 24, () => lit(RED, 0.5, 0.62), {});
    for (let r = 0; r < 18; r++) {
        for (let u = -rand() * 0.2; u < 1;) {
            const long = rand.between(0.16, 0.5);
            const [u0, u1] = [clamp(u), clamp(u + long)];
            const v = (r + 0.5) / 18;
            const age = rand();
            const worn = clamp(fbm(u * 5 + 2, v * 6) * 1.9 - 0.62 + v * 0.22);
            const c = lit(mixed(mixed(RED, RED_LIT, age * 0.5), GREY, worn * 0.8), lerp(0.94, 0.66, v) * lerp(0.98, 0.74, u) * rand.between(0.86, 1.08));
            if (u1 > u0)
                p.stroke(along(u0, v + rand.normal() * 0.004), along(u1, v + rand.normal() * 0.006), 4.1, hand(p, mixed(c, haze(cx + 90, cy), 0.05 + u * 0.08), 0.07), { from: 1, to: 1, dry: 0.12, streak: 0.8, joined: 3 });
            if (u1 < 1 && u1 > 0)
                p.stroke(along(u1, r / 18), along(u1, (r + 1) / 18), 0.4, lit(RED, 0.2), { brush: "line", alpha: 0.7 });
            u += long;
        }
        p.stroke(along(0, (r + 1) / 18), along(1, (r + 1) / 18), 0.55, lit(RED, 0.2), { brush: "line", alpha: 0.75, from: 1, to: 0.7 });
    }
    for (let i = 0; i < 150; i++) {
        const [u, v] = [rand(), rand()];
        p.stroke(along(u, v), along(clamp(u + rand.between(0.03, 0.14)), v), rand.between(0.2, 0.7), lit(rand.chance(0.5) ? GREY : RED, rand.chance(0.5) ? 0.95 : 0.36), { brush: "dry", alpha: 0.6, dry: 0.6 });
    }
    // Damp, from the ground up, and moss where it stays.
    for (let i = 0; i < 120; i++) {
        const [u, v] = [rand(), 1 - rand() ** 2 * 0.24];
        p.dab(...along(u, v), rand.between(2, 7), rand.between(0.8, 2.2), rand.normal() * 0.2, hand(p, rand.chance(0.4) ? [ink("#5F7D62"), ink("#12241F")] : lit(RED, 0.36), 0.1), { alpha: 0.6, brush: "dry" });
    }
    // The eaves' shade along the top of it.
    for (let i = 0; i < 14; i++)
        p.stroke(along(i / 14, 0.03), along((i + 1.2) / 14, 0.035), 4.4, lit(RED, 0.2), { alpha: 0.5 });
    // Its door, blue-green once, a little out of true, with a stone step worn in the middle.
    const door = [at(65, -11), at(81.4, -10), at(80.8, base - 2.4), at(65.4, base - 1.4)];
    for (const [a_, b_] of [[at(64.3, -12), at(64.6, base - 1.4)], [at(82, -10.8), at(81.6, base - 2.2)], [at(63.2, -12), at(83, -10.8)]])
        p.stroke(a_, b_, 2.3, lit(WHITE, 0.62), { from: 1, to: 1, dry: 0.12, streak: 0.8 });
    plane(p, door, 6, 14, (u, v) => hand(p, lit(mixed([ink("#2F5C62"), ink("#0A171C")], GREY, clamp(fbm(u * 5, v * 7) * 1.7 - 0.55 + v * v * 0.3) * 0.7), 1), 0.09), { upright: true, dry: 0.4, streak: 0.8 });
    for (let i = 1; i < 6; i++)
        p.stroke(on(door, i / 6, 0), on(door, i / 6, 1), 0.36, lit(GREY, 0.18), { brush: "line", alpha: 0.8 });
    for (const v of [0.12, 0.84])
        p.stroke(on(door, 0.03, v), on(door, 0.62, v), 0.9, [ink("#2A2F36"), ink("#05090C")], { from: 1, to: 0.3 });
    p.dab(...on(door, 0.86, 0.52), 1.6, 1.6, 0, [ink("#C6A468"), ink("#4C6266")], { brush: "disc" });
    for (const [y, w, x0] of [[base - 0.4, 23, 62], [base + 3.2, 29, 59]]) {
        for (let i = 0; i < 7; i++)
            p.stroke(at(x0 + rand.between(-0.6, 0.6), y - 1 + i * 0.4), at(x0 + w + rand.between(-0.6, 0.6), y - 1.3 + i * 0.4), 1.5, hand(p, lit(STONE, 1.1 - i * 0.11), 0.09), { from: 0.9, to: 0.9, dry: 0.3 });
        p.stroke(at(x0 + 0.6, y - 1.7), at(x0 + w - 0.6, y - 2), 0.9, lit(FROST, 0.92, 0.8), { dry: 0.6, brush: "dry", from: 0.8, to: 0.8 });
    }
    // A pair of small yellow boots on it, one fallen over.
    const boot = (x, y, a) => {
        const [c, n] = [Math.cos(a), Math.sin(a)];
        const q = (u, v) => at(x + u * c - v * n, y + u * n + v * c);
        const rubber = (l) => [stir(ink("#8E5C14"), ink("#FFD257"), l), stir(ink("#171A14"), ink("#6E8472"), l)];
        p.line([q(0, -7), q(0.1, -3.4), q(-0.1, -0.9)], 2.9, rubber(0.55), { from: 1, to: 1, dry: 0 });
        p.line([q(0.4, -1.2), q(-1.6, -0.9), q(-3.5, -0.6)], 2, rubber(0.5), { from: 1, to: 0.8, dry: 0 });
        p.stroke(q(-0.9, -6.6), q(-0.9, -1.6), 0.6, rubber(1), { from: 0.6, to: 0.4, dry: 0.2 });
        p.stroke(q(-1.4, -7.1), q(1.5, -7.1), 0.7, rubber(0.05), { from: 1, to: 1, dry: 0 });
        p.stroke(q(-4.3, 0.4), q(1.5, 0.3), 0.7, [ink("#4A3A28"), ink("#06090B")], { from: 1, to: 1, dry: 0 });
    };
    boot(70, base - 2, 0);
    boot(77.6, base - 2.6, 1.42);
    // One small dark pane, its lace drawn, and the wood stacked beneath it for the winter.
    const pane = [at(97, -14), at(113, -12.6), at(113, 4.4), at(97, 4.6)];
    plane(p, pane, 6, 9, (u, v) => hand(p, [stir(ink("#2F4658"), ink("#C6CFE2"), clamp(0.9 - u - v * 0.6)), stir(ink("#0A1A22"), ink("#3F6A74"), clamp(0.8 - u - v * 0.6))], 0.06));
    for (let i = 0; i < 18; i++)
        p.stroke(on(pane, i / 17, 0.02), on(pane, i / 17 + 0.01, 0.34 + 0.07 * Math.sin(i * 1.9)), 0.8, lit(WHITE, 0.66, 0.5), { alpha: 0.75, from: 0.9, to: 0.6 });
    for (const [a_, b_] of [[at(97, -14), at(113, -12.6)], [at(97, 4.6), at(113, 4.4)], [at(97, -14), at(97, 4.6)], [at(113, -12.6), at(113, 4.4)], [at(105, -13.3), at(105, 4.5)], [at(97, -4.7), at(113, -4)]])
        p.stroke(a_, b_, 1.4, hand(p, lit(WHITE, 0.72), 0.06), { from: 1, to: 1, dry: 0.2 });
    p.stroke(at(95.4, 6), at(114.6, 5.8), 1.3, lit(FROST, 0.85, 0.8), { from: 1, to: 1, dry: 0.3 });
    for (let r = 0; r < 6; r++) {
        for (let i = 0; i < 11 - (r % 2); i++) {
            const [x, y] = [88.6 + i * 3.7 + (r % 2) * 1.8 + rand.normal() * 0.3, base - 5.6 - r * 3.05 + rand.normal() * 0.25 - i * 0.05];
            const k = rand();
            p.dab(cx + x, cy + y, 3.9, 3.7, rand() * 3, hand(p, lit(mixed([ink("#C9A27C"), ink("#233238")], [ink("#8A6A58"), ink("#141F25")], k), rand.between(0.72, 1.05)), 0.08), { brush: "disc", streak: 0.6 });
            p.dab(cx + x + 0.3, cy + y + 0.2, 1.7, 1.5, 0, lit([ink("#9A6E4C"), ink("#172226")], 0.8), { brush: "disc", alpha: 0.6 });
        }
    }
    for (let i = 0; i < 26; i++)
        p.stroke(at(87 + rand() * 42, base - 23.6 + rand.normal() * 0.5), at(90 + rand() * 40, base - 23.8), 0.7, lit(FROST, 0.95, 0.8), { alpha: 0.5, brush: "dry" });
    // A creeper that has got as far as the eaves, its leaves in fives, the last ones at the ends let go already.
    for (const [x0, lean_, high] of [[119, -0.36, 60], [116, -0.7, 44], [125, 0.02, 66], [121, -0.16, 52], [113, -0.95, 30]]) {
        const pts = Array.from({ length: 10 }, (_, i) => at(x0 + lean_ * i * 4 + Math.sin(i * 1.3 + x0) * 2, base - 3 - (high * i) / 9));
        p.line(pts, (t) => 1 * (1 - t * 0.75), lit(GREY, 0.3), { brush: "line" });
        for (let i = 0; i < 74; i++) {
            const t = rand() ** 0.8;
            const [a_, b_] = [pts[Math.floor(t * 9)], pts[Math.min(9, Math.floor(t * 9) + 1)]];
            const [x, y] = [lerp(a_[0], b_[0], (t * 9) % 1) + rand.normal() * lerp(4.4, 2, t), lerp(a_[1], b_[1], (t * 9) % 1) + rand.normal() * 2.6];
            const l = clamp(0.36 + rand.normal() * 0.3 + (fbm(x / 9, y / 9) - 0.5) * 1.3);
            const c = [stir(stir(ink("#4A2030"), ink("#A93A34"), smooth(0, 0.6, l)), ink("#EE8A5C"), smooth(0.6, 1, l)), stir(ink("#0A1115"), ink("#3E5054"), l)];
            for (let k = 0; k < 4; k++)
                p.dab(x + rand.normal() * 0.8, y + 0.8 + rand.normal() * 0.6, rand.between(1.8, 3.4), rand.between(0.9, 1.6), 0.5 + k * 0.72 + rand.normal() * 0.2, hand(p, c, 0.1), { brush: "leaf", sway: [0, 0.12] });
        }
    }
    // The roof on that side: its ridge has sunk in the middle, and its slates lie as they were last mended.
    const flat = [at(-2, -88), at(88, -83), at(136, -23), at(50, -27.5)];
    const roof = (u, v) => { const [x, y] = on(flat, u, v); return [x, y + 3.6 * Math.sin(clamp(u) * 3.1416) * (1 - v * 0.62) + 0.7 * Math.sin(u * 11) * v]; };
    for (let r = 0; r < 12; r++)
        for (let k = 0; k < 10; k++)
            p.cell(roof(k / 10, r / 12), roof((k + 1) / 10, r / 12), roof((k + 1) / 10, (r + 1) / 12), lit(SLATE, 0.55));
    for (let r = 0; r < 17; r++) {
        // Each course throws a thin shade on the one below.
        for (let k = 0; k < 6; k++)
            p.stroke(roof(k / 6, (r + 1) / 17), roof((k + 1.05) / 6, (r + 1) / 17), 0.8, lit(SLATE, 0.28), { alpha: 0.8, from: 1, to: 1, dry: 0.3 });
        for (let u = 0.012 + (r % 2) * 0.014; u < 0.99; u += rand.between(0.024, 0.036)) {
            const slipped = rand.chance(0.035);
            const v = (r + 0.46 + rand.normal() * 0.07 + (slipped ? 0.35 : 0)) / 17;
            if (rand.chance(0.012))
                continue;
            const [x, y] = roof(u, v);
            const n = fbm(x / 10, y / 7);
            const c = mixed(SLATE, [ink("#96A4B8"), ink("#45707A")], clamp(n * 1.5 - 0.55) * (1 - v * 0.6));
            const moss = [ink("#66817A"), ink("#16302C")];
            p.dab(x, y, 4, 2.5, lerp(0.86, 0.9, v) + rand.normal() * (slipped ? 0.2 : 0.05), hand(p, mixed(c, moss, smooth(0.54, 0.68, fbm(x / 13 + 9, y / 9)) * 0.62), 0.08), { from: 0.95, to: 0.9, dry: 0.08 });
            // Frost, thickest near the ridge, where the smoke's warmth does not come.
            if (rand.chance(0.5 * (1 - v) * smooth(0.12, 0.4, Math.abs(u - 0.47))))
                p.dab(x - 0.5, y - 0.8, 3.4, 1, lerp(0.86, 0.9, v), lit(FROST, 0.95, 0.75), { brush: "dry", alpha: 0.75 });
        }
    }
    const edge = (u, v0, v1, w, tone) => { for (let k = 0; k < 4; k++)
        p.stroke(roof(u, lerp(v0, v1, k / 4)), roof(u, lerp(v0, v1, (k + 1.05) / 4)), w, tone, { from: 1, to: 1, dry: 0.1, joined: 3 }); };
    edge(1.004, -0.02, 1.02, 2.2, lit(WHITE, 0.62));
    p.line(Array.from({ length: 9 }, (_, i) => roof(i / 8, 1.012)), 1.7, lit(SLATE, 0.3), { dry: 0.1 });
    p.line(Array.from({ length: 11 }, (_, i) => { const [x, y] = roof(i / 10, 0); return [x, y - 0.6]; }), 2.3, LAMPLIT, { dry: 0.25 });
    // The chimney, which leans, and its smoke going up and leaning with the air.
    const stack = [at(39.4, -104), at(51.2, -102.4), at(50.4, -76), at(38, -80)];
    plane(p, stack, 9, 4.6, (u, v) => hand(p, mixed(STONE, LAMPLIT, clamp(0.95 - u * 1.8 + v * 0.1)), 0.16), { over: 1.15, rough: 1.4 });
    p.stroke(at(37.6, -104.8), at(53, -102.8), 3, mixed(STONE, LAMPLIT, 0.4), { from: 1, to: 1 });
    p.stroke(at(37.4, -106), at(52.8, -104), 0.9, lit(FROST, 0.9, 0.8), { from: 1, to: 1, dry: 0.4 });
    for (let i = 0; i < 46; i++) {
        const t = i / 46;
        const x = 45 + 58 * t ** 1.3 + Math.sin(t * 7) * 5 * t + rand.normal() * (1.5 + 10 * t);
        const y = -107 - 150 * t ** 0.86;
        const r = 7 + 44 * t;
        const c = haze(cx + x, cy + y);
        p.dab(cx + x, cy + y, r * 1.7, r, rand.normal() * 0.5 - 0.9, [stir(c[0], ink("#FFF2EC"), 0.6), stir(c[1], ink("#9FBFC4"), 0.4)], { brush: "air", alpha: 0.34 * (1 - t) ** 0.8, alphaNight: 0.2 * (1 - t) ** 0.8, streak: 0.8, sway: [3 * t, 1] });
    }
    // And on the peak of the gable a weathervane, cut out of tin by someone who had seen a whale, or wished to.
    {
        const iron = (l) => [stir(ink("#232C38"), ink("#E9B48C"), l), stir(ink("#04090D"), ink("#8FB3B8"), l)];
        p.stroke(at(-2, -86), at(-1.4, -115), 1.1, iron(0.1), { from: 1, to: 0.8, dry: 0, depth: 1.012 });
        const q = (x, y) => at(-1.4 + x * 1.15, -112.4 + y * 1.15);
        const vane = { depth: 1.012, dry: 0, from: 0.6, to: 0.12 };
        p.line([q(-14, 0.6), q(-9, -2.6), q(-1, -3), q(7, -1.2), q(13, -2.4), q(16.4, -5)], (t) => 8.6 * (Math.min(1, 0.62 + t * 3) * (1 - t) ** 0.9 + 0.09), iron(0.14), vane);
        p.stroke(q(15.4, -4), q(20.6, -4.4), 2.6, iron(0.1), { ...vane, brush: "leaf" });
        p.stroke(q(15.8, -4), q(15.6, -9.6), 2.6, iron(0.1), { ...vane, brush: "leaf" });
        p.stroke(q(-6, 0), q(-2.6, 3.4), 2, iron(0.08), { ...vane, brush: "leaf" });
        p.line([q(-13.4, -1.6), q(-8, -5), q(-1, -5.8), q(6, -4)], 0.6, iron(0.95), { ...vane, to: 0.3 });
        p.dab(...q(-10.4, -1), 0.9, 0.9, 0, iron(1), { ...vane, brush: "disc" });
    }
    // The gable, facing the lake: boards laid flat, each its own red, with a shadow under each.
    p.depth = 1.005;
    const gable = (y) => {
        const t = clamp((y + 86) / 56);
        return y < -30 ? [lerp(-2, -50, t), lerp(-2, 46, t)] : [-50, 46];
    };
    const board = 3.1;
    // Every board has moved a little since it was nailed, and three have been replaced.
    const slip = (y) => 0.5 * Math.sin(y * 7.7) + 0.34 * Math.sin(y * 3.1);
    const patch = new Set([5, 17, 31]);
    const light = (x, y) => {
        const l = clamp(fbm((cx + x) / 24, (cy + y) / 40) * 1.2 - 0.35 + smooth(20, -50, x) * 0.32);
        // The eaves shade the wall beneath them.
        const [a, b] = gable(y);
        const eaves = y < -28 ? smooth(0, 9, Math.min(x - a, b - x)) : 1;
        return lit(mixed(RED, RED_LIT, l), lerp(0.55, 1, eaves) * lerp(1, 0.78, smooth(0, base, y)));
    };
    const opening = (x, y, m = 0) => Math.abs(x) < hw - m && Math.abs(y) < hh - m;
    for (let y = -87; y < base; y += board) {
        const [a, b] = gable(y + board * 0.5);
        p.stroke(at(a - 0.6, y + board / 2), at(b + 0.6, y + board / 2), board * 1.3, glow(lit(RED, 0.8), cx, cy + y, 0.2), { brush: "flat" });
        for (let pass = 0; pass < 2; pass++) {
            for (let x = a - rand() * 6; x < b; x += rand.between(9, 22)) {
                const [x0, x1] = [Math.max(a, x), Math.min(b, x + rand.between(16, 34))];
                if (x1 - x0 < 1)
                    continue;
                const yy = y + board * rand.between(0.36, 0.62) + slip(y) * (x / 60);
                const mid = (x0 + x1) / 2;
                p.stroke(at(x0, yy), at(x1, yy + rand.normal() * 0.12), board * (pass ? 0.62 : 1.24), glow(hand(p, mixed(light(mid, yy), patch.has(Math.round((y + 87) / board)) ? RED_LIT : GREY, patch.has(Math.round((y + 87) / board)) ? 0.7 : clamp(fbm(mid / 17 + 4, yy / 9) * 2.1 - 0.95 + smooth(14, base, yy) * 0.34) * 0.72), pass ? 0.05 : 0.08), cx + mid, cy + yy, 0.42), { from: 1, to: 0.8, dry: pass ? 0.6 : 0.1, brush: pass ? "dry" : "body", alpha: pass ? 0.6 : 1 });
            }
        }
    }
    for (let y = -86; y < base; y += board) {
        const [a, b] = gable(y);
        const [ya, yb] = [y + board + slip(y) * (a / 60), y + board + slip(y) * (b / 60)];
        p.stroke(at(a, ya), at(b, yb), rand.between(0.34, 0.6), lit(RED, 0.24, 0.4), { brush: "line", alpha: 0.8, from: 1, to: 1 });
        p.stroke(at(a, ya + 0.4), at(b, yb + 0.4), 0.26, glow(lit(RED_LIT, 1.05, 1.3), cx, cy + y, 0.05), { brush: "line", alpha: 0.3, from: 1, to: 1 });
    }
    // The grain of the wood, and where the red has worn thin.
    for (let i = 0; i < 1500; i++) {
        const y = rand.between(-84, base);
        const [a, b] = gable(y);
        const x = rand.between(a, b);
        if (opening(x, y, -4))
            continue;
        const l = rand.between(3, 16);
        const worn = rand.chance(0.35);
        p.stroke(at(Math.max(a, x - l), y), at(Math.min(b, x + l), y + rand.normal() * 0.1), rand.between(0.1, worn ? 0.5 : 0.24), glow(lit(worn ? [ink("#B88468"), ink("#3A4A4E")] : RED, worn ? 0.9 : rand.chance(0.6) ? 0.45 : 1.3), cx + x, cy + y, 0.2), { brush: worn ? "dry" : "line", alpha: 0.5, from: 0.3, to: 0.2, dry: 0.6 });
    }
    // Knots and nail heads, near the window, where the eye will come.
    for (let i = 0; i < 150; i++) {
        const [x, y] = [rand.between(-46, 42), rand.between(-34, 36)];
        if (opening(x, y, -5))
            continue;
        p.dab(cx + x, cy + y, rand.between(0.3, 1.5), rand.between(0.2, 0.42), rand.normal() * 0.1, lit(RED, 0.3), { alpha: 0.5 });
    }
    // Corner boards and barge boards, white once.
    const trim = (a, b, w, k = 1) => {
        const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
        const n = Math.max(1, Math.round(Math.hypot(dx, dy) / 14));
        for (let i = 0; i < n; i++) {
            const f = (t) => [a[0] + dx * t, a[1] + dy * t];
            const [x, y] = f((i + 0.5) / n);
            p.stroke(f(Math.max(0, (i - 0.12) / n)), f(Math.min(1, (i + 1.12) / n)), w, glow(hand(p, lit(WHITE, k), 0.05), x, y, 0.4), { from: 1, to: 1, dry: 0.08, streak: 0.4 });
        }
    };
    trim(at(-49, -29), at(-49, base), 3.6, 0.98);
    trim(at(45, -28), at(45, base), 3.6, 0.8);
    p.stroke(at(-54, -25), at(-2, -88), 6.4, lit(WHITE, 0.4), { from: 1, to: 1 });
    p.stroke(at(-2, -88), at(51, -25), 6.4, lit(WHITE, 0.34), { from: 1, to: 1 });
    trim(at(-55, -26.5), at(-2, -90), 4, 1.12);
    trim(at(-2, -90), at(52, -26.5), 4, 0.86);
    // A little round window under the gable, holding the sky.
    p.dab(cx - 2, cy - 57, 11, 11, 0, [ink("#6E878A"), ink("#16303B")], { brush: "disc", streak: 0.1 });
    p.dab(cx - 3.2, cy - 58.4, 7, 4, -0.7, [ink("#E6DCBF"), ink("#4B7882")], { brush: "wash", alpha: 0.7 });
    const ring = Array.from({ length: 13 }, (_, i) => at(-2 + Math.cos((i / 12) * 6.283) * 5.6, -57 + Math.sin((i / 12) * 6.283) * 5.6));
    p.line(ring, 1.9, lit(WHITE, 0.95), { from: 1, to: 1 });
    trim(at(-7, -57), at(3, -57), 0.9);
    trim(at(-2, -62), at(-2, -52), 0.9);
    // The footing, of field stones.
    for (let i = 0; i < 74; i++) {
        const x = rand.between(-52, 128);
        const yy = base + rand.between(0, 5) - Math.max(0, x - 46) * 0.04;
        p.dab(cx + x, cy + yy, rand.between(4, 8), rand.between(2.6, 4.2), rand.normal() * 0.1, glow(hand(p, mixed(STONE, lit(STONE, 0.45), rand()), 0.12), cx + x, cy + yy, 0.5), { from: 0.6, to: 0.6 });
    }
    // The ground at the foot of the wall, held to it, and running out thin along the shore on either side.
    const rise = (x) => 6.5 * smooth(-470, -120, x) * smooth(560, 170, x) + 0.5 * Math.sin(x / 7) + 0.3 * Math.sin(x / 2.9);
    for (let x = -480; x < 580; x += 5) {
        const y = shore - cy + 1.4;
        p.stroke(at(x, y - rise(x) / 2 + 2), at(x + 5.4, y - rise(x + 5) / 2 + 2), rise(x) + 5, glow([ink("#3A6062"), ink("#0A181C")], cx + x, cy + base + 4, 0.5), { brush: "flat", depth: 1.002 });
    }
    for (let i = 0; i < 1900; i++) {
        const x = rand.between(-470, 560);
        const y = shore - cy + 1.4 - (rise(x) + 1) * rand() ** 0.8;
        const k = clamp(fbm(x / 11, y / 3) * 1.7 - 0.5);
        p.dab(cx + x, cy + y, rand.between(3, 9), rand.between(0.9, 2), rand.normal() * 0.2, glow(hand(p, [stir(ink("#2C5150"), ink("#C6D6D2"), k), stir(ink("#071216"), ink("#21403F"), k)], 0.1), cx + x, cy + y, 0.6), { depth: 1.002 });
    }
    // A bucket turned over, and a rod leant in the corner by the trim, still baited.
    {
        const tin_ = (l) => [stir(ink("#3C4B5C"), ink("#D9E1EA"), l), stir(ink("#0A151B"), ink("#5C7F88"), l)];
        p.depth = 0.998;
        for (let i = 0; i < 9; i++) {
            const u = i / 8;
            p.stroke(at(-41.4 + u * 7.4, base - 6.8), at(-42.6 + u * 9.8, base + 1.6), 1.6, glow(tin_(0.2 + 0.7 * Math.sin(u * 2.6)), cx - 38, cy + base, 0.7), { from: 1, to: 1, dry: 0.1 });
        }
        p.line([at(-41.6, -7 + base), at(-37.8, -7.8 + base), at(-33.8, -7 + base)], 1.5, tin_(0.9), { dry: 0.2 });
        p.line([at(-42.8, 1.6 + base), at(-37.8, 2.4 + base), at(-32.6, 1.6 + base)], 0.9, tin_(0.05), { dry: 0 });
        p.line([at(-55, base + 2), at(-49.4, 2), at(-43.6, -38)], (t) => 0.8 - 0.5 * t, glow([ink("#9C7B5E"), ink("#26363C")], cx - 49, cy, 0.5), { brush: "line" });
        p.line([at(-43.6, -38), at(-42.4, -20), at(-46.6, -8)], 0.2, tin_(0.8), { brush: "line", alpha: 0.7, sway: [0, 0.3] });
        p.dab(cx - 46.6, cy - 6.8, 1.6, 1.6, 0, [ink("#C8452F"), ink("#33201D")], { brush: "disc", sway: [0.3, 0.3] });
        p.depth = 1.005;
    }
    // What the window looks into; then its frame over the edge of that.
    p.opening();
    p.depth = 1;
    window_(p, glow);
    // A tree in its autumn, beside the wall: the one bright thing by day but the window.
    const bark = (x, y) => glow([ink("#4B4138"), ink("#0A1318")], x, y, 0.5);
    p.depth = 0.97;
    const tips = branch(p, cx - 122, cy + base + 2, -1.62, 38, 5, 4, bark, { sway: [0.1, 0.6] });
    for (const [x, y] of tips) {
        leaves(p, {
            at: [x, y], size: [17, 12], count: 54, leaf: 4.8, clumps: 4, from: [-0.85, -0.45], maples: 0.35, through: 0.24,
            tone: (l, lx, ly, shone) => glow([
                shone ? times(stir(ink("#F08A34"), ink("#FFCB62"), l), 1.18) : stir(stir(ink("#6B3B34"), ink("#C4742F"), smooth(0.1, 0.5, l)), ink("#F9C671"), smooth(0.5, 0.95, l)),
                stir(stir(ink("#0B1518"), ink("#22383A"), smooth(0.1, 0.55, l)), ink("#7C9C93"), smooth(0.58, 1, l)),
            ], lx, ly, 0.7),
            touch: { sway: [0.5, 0.95] },
        });
    }
    // Leaves it has let go.
    for (let i = 0; i < 70; i++) {
        const x = cx - 122 + rand.normal() * 40;
        p.dab(x, bank(x) + rand.between(1, 7), rand.between(1.6, 3), 1.2, rand() * 3, glow(hand(p, [ink("#D08C3C"), ink("#1D2F31")], 0.2), x, cy + base + 3, 0.6), { brush: "leaf" });
    }
    // Grasses along the bank.
    p.depth = 0.98;
    for (let i = 0; i < 900; i++) {
        const x = cx + 20 + rand.normal() * 190;
        const h = rand.between(4, 13);
        const g = glow(hand(p, rand.chance(0.2) ? [ink("#BFD0D4"), ink("#42646A")] : rand.chance(0.3) ? [ink("#C9A06A"), ink("#33555A")] : [ink("#3F6C66"), ink("#0A181C")], 0.14), x, bank(x), 0.4);
        blade(p, x, shore + 0.6 - rise(x - cx) * rand() * 0.8, h * (0.5 + 0.08 * rise(x - cx)), rand.between(-0.5, 0.6), rand.between(0.45, 0.9), g, { sway: [0, h * 0.05] }, 0.6);
    }
    mist(p, [cx - 190, shore - 7], [cx + 260, shore + 3], 26, [120, 13], haze, 0.24, 0.16, { depth: 0.96 });
}
// The window at the size of a hand: frame, casements folded back, a box of geraniums, the hem of a curtain.
function window_(p, glow) {
    const { rand } = p;
    const [cx, cy] = WINDOW.at;
    const [hw, hh] = WINDOW.half;
    const at = (x, y) => [cx + x, cy + y];
    // Curtains, drawn back, with the room's light coming through them.
    for (const s of [-1, 1]) {
        for (let i = 0; i < 26; i++) {
            const u = i / 26;
            const x = s * (hw + 0.6 - u * 5.4);
            const fold = 0.5 + 0.5 * Math.sin(u * 21 + s);
            const drift = s * -1.1 * Math.sin(u * 4);
            const c = [stir(ink("#B99A78"), ink("#FFEFD2"), fold * 0.9), times(stir(ink("#8E4F22"), ink("#FFC67A"), fold * 0.9), 1.25)];
            p.line([at(x, -hh - 0.5), at(x + drift * 0.3, -hh * 0.3), at(x + drift + s * u * 1.6, hh * 0.35), at(x + s * (u * 3.4), hh + 0.4)], 0.56, c, { sway: [0, 0.35], from: 1, to: 1, dry: 0.05 });
        }
    }
    // The frame: a shadow, then the boards of it.
    const bar = (a, b, w, k, warm = 0.6) => {
        const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
        const n = Math.max(1, Math.round(Math.hypot(dx, dy) / 4.5));
        for (let pass = 0; pass < 2; pass++) {
            for (let i = 0; i < n; i++) {
                const f = (t) => [a[0] + dx * t, a[1] + dy * t];
                const [x, y] = f((i + 0.5) / n);
                p.stroke(f(Math.max(0, (i - 0.2) / n)), f(Math.min(1, (i + 1.2) / n)), w * (pass ? 0.5 : 1), glow(hand(p, lit(WHITE, k), 0.06), x, y, warm), { from: 1, to: 1, dry: pass ? 0.6 : 0, brush: pass ? "dry" : "body", streak: 0.5 });
            }
        }
        p.stroke(a, b, 0.16, lit(RED, 0.25), { brush: "line", alpha: 0.5 });
    };
    const o = 1.9;
    p.stroke(at(-hw - 4.6, hh + 4.9), at(hw + 4.6, hh + 4.9), 2.4, lit(RED, 0.3, 0.5), { alpha: 0.7 });
    bar(at(-hw - o, -hh - 3.6), at(-hw - o, hh + 2.4), 4, 1.02);
    bar(at(hw + o, -hh - 3.6), at(hw + o, hh + 2.4), 4, 0.86);
    bar(at(-hw - 4.6, -hh - 2), at(hw + 4.6, -hh - 2), 4.2, 0.95);
    // The inner edge takes the lamp.
    for (const [a, b] of [[at(-hw + 0.2, -hh), at(-hw + 0.2, hh)], [at(hw - 0.2, -hh), at(hw - 0.2, hh)], [at(-hw, -hh + 0.2), at(hw, -hh + 0.2)]])
        p.stroke(a, b, 0.6, [ink("#E8C794"), times(ink("#F0A050"), 0.95)], { from: 1, to: 1, dry: 0.3, streak: 0.8 });
    // Casements, opened flat against the wall, their panes holding the sky.
    for (const s of [-1, 1]) {
        const x0 = s * (hw + 3.7);
        const x1 = s * (hw + 15.2);
        const leaf = [at(x0, -hh - 0.6), at(x1, -hh + 0.8), at(x1, hh + 2.6), at(x0, hh + 1.6)];
        const glass = (u, v, k = 0) => {
            const sky = clamp(0.28 + 0.5 * (1 - v) + k);
            return [stir(ink("#55747C"), ink("#EADFC2"), sky), stir(ink("#0B1C26"), ink("#4F7F89"), sky)];
        };
        plane(p, leaf, 9, 9, (u, v) => hand(p, glass(u, v), 0.02), { over: 1.2, dry: 0.1, streak: 0.2 });
        // What the panes hold: the hills' dark edge, and the light sliding across.
        for (let i = 0; i < 30; i++) {
            const [u, v] = [rand.between(0.08, 0.92), rand.between(0.5, 0.92)];
            p.dab(...on(leaf, u, v), rand.between(1.5, 4), rand.between(0.8, 2), rand.normal() * 0.3, hand(p, [ink("#4B666A"), ink("#081820")], 0.06), { alpha: 0.5 });
        }
        for (const [u, w, k] of [[0.3, 3.4, 0.4], [0.52, 1.5, 0.3], [0.78, 2.4, 0.34]]) {
            p.stroke(on(leaf, u + 0.16, 0.05), on(leaf, clamp(u - 0.2), 0.95), w * 1.3, glass(u, 0, 0.32), { brush: "dry", alpha: k * 0.8, dry: 0.7, streak: 0.6, from: 0.3, to: 0.1 });
        }
        for (const u of [0.06, 0.94])
            bar(on(leaf, u, 0), on(leaf, u, 1), 1.7, s < 0 ? 1 : 0.84, 0.35);
        for (const v of [0.03, 0.35, 0.66, 0.97])
            bar(on(leaf, 0, v), on(leaf, 1, v), v === 0.35 || v === 0.66 ? 0.8 : 1.6, s < 0 ? 1 : 0.84, 0.35);
        p.stroke(at(x0 - s * 0.3, hh * 0.6), at(x0 + s * 1.2, hh * 0.6), 0.6, [ink("#3A3A36"), ink("#0A1216")]);
    }
    // The box, and what grows in it.
    const box = [at(-hw - 2.6, hh + 2.6), at(hw + 2.6, hh + 2.6), at(hw + 1.6, hh + 8.6), at(-hw - 1.6, hh + 8.6)];
    plane(p, box, 5, 9, (u, v) => glow(hand(p, [stir(ink("#3F646C"), ink("#9FB4B4"), 0.6 - v * 0.7), stir(ink("#0A1A1E"), ink("#2F5257"), 0.55 - v * 0.6)], 0.08), cx - hw + u * hw * 2, cy + hh + 4, 0.35), { over: 1.3 });
    bar(at(-hw - 4.4, hh + 1.4), at(hw + 4.4, hh + 1.4), 2.2, 1.06, 0.95);
    const leaf = (k) => [stir(ink("#2F4B34"), ink("#9FB468"), k), stir(ink("#07130F"), ink("#46655A"), k)];
    for (let i = 0; i < 16; i++) {
        const x = lerp(-hw + 0.5, hw - 0.5, (i + 0.5) / 16) + rand.normal() * 0.7;
        const low = Math.abs(x) < hw * 0.55 ? 0.62 : 1;
        const h = rand.between(3.4, 7) * low;
        p.line([at(x, hh + 2.4), at(x + rand.normal(), hh + 2 - h * 0.6), at(x + rand.normal() * 1.4, hh + 1.6 - h)], 0.36, glow(leaf(0.3), cx + x, cy + hh, 0.5), { sway: [0, 0.12] });
        for (let k = 0; k < 9; k++) {
            const [lx, ly] = [x + rand.normal() * 1.9, hh + 2.6 - rand() * h * 0.75];
            p.dab(cx + lx, cy + ly, rand.between(1.3, 2.3), rand.between(1, 1.7), rand() * 3, glow(hand(p, leaf(clamp(0.45 + rand.normal() * 0.35)), 0.1), cx + lx, cy + ly, 0.7), { brush: "leaf", sway: [0.03, 0.1] });
        }
        for (let k = 0; k < 13; k++) {
            const [a, r] = [rand() * 6.28, Math.sqrt(rand()) * 1.5];
            const [fx, fy] = [x + Math.cos(a) * r, hh + 1.4 - h + Math.sin(a) * r * 0.8];
            const l = clamp(0.5 - Math.sin(a) * 0.4 * r - Math.cos(a) * 0.2 + rand.normal() * 0.12);
            p.dab(cx + fx, cy + fy, rand.between(0.7, 1.15), rand.between(0.55, 0.85), rand() * 3, glow([stir(ink("#8E2A2A"), ink("#F08A66"), l), stir(ink("#1A0E12"), ink("#6A5458"), l)], cx + fx, cy + fy, 0.55), { brush: "leaf", sway: [0.1, 0.13] });
        }
    }
    // A strand or two over the edge.
    for (let i = 0; i < 9; i++) {
        const x = rand.between(-hw, hw);
        const long = rand.between(3, 8);
        p.line([at(x, hh + 2.6), at(x + rand.normal(), hh + 3 + long * 0.5), at(x + rand.normal() * 1.6, hh + 3 + long)], 0.3, leaf(0.4), { sway: [0, 0.3] });
        for (let k = 0; k < 6; k++)
            p.dab(cx + x + rand.normal() * 0.8, cy + hh + 3 + (long * k) / 6, 1.4, 0.8, rand() * 3, hand(p, leaf(0.35 + rand() * 0.4), 0.1), { brush: "leaf", sway: [0.05, 0.2] });
    }
}
