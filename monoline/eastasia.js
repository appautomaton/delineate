// East Asia: a spring-to-autumn vase of the gardens of China, Korea and Japan.
import { disc, dot, GAP, leaf, mix, OPEN, PEN, PITCH, place, poly, rad, ribbon, route, run, shape, stalk, toward } from "./pen.js?316b76f7";
const n = (v) => +v.toFixed(2);
const lit = (deg) => (Math.sin(rad(deg + 45)) > 0 ? -1 : 1);
/** Half a peony petal, on side s: a broad fan with a frilled edge, notched at the spine. */
function half(foot, deg, len, width, s, k, notch = 0.91) {
    const to = place(foot, deg);
    const at = (x, y) => { const [[a, b]] = to([[x * s * width * k, y * len * k]]); return `${n(a)} ${n(b)}`; };
    return `M${at(0, 0)}C${at(0.2, 0.12)} ${at(0.46, 0.34)} ${at(0.5, 0.62)}C${at(0.52, 0.76)} ${at(0.47, 0.88)} ${at(0.36, 0.9)}C${at(0.33, 0.99)} ${at(0.2, 1.03)} ${at(0.12, 0.98)}C${at(0.07, 0.98)} ${at(0.02, notch + 0.04)} ${at(0, notch)}z`;
}
/** A peony facing its reader: rings of frilled petals, each edged as if a second and a third line ran inside the first. */
export function peony(stem, ink, at) {
    const { way, mouth } = stem, { p: neck, deg: tilt } = way.at(way.length), c = toward(neck, tilt, 110);
    // the stem runs on behind the flower to its middle, and the flower opens from there
    const out = [stalk(way, mouth, ink.stem), stalk(route(neck, [[tilt, 110]]), 0, ink.stem, at)];
    at += 90;
    // leaves on the stem, and three that show from behind the flower
    let hand = 1;
    for (let u = way.length - 130; u > mouth + 50; u -= 84) {
        if (Math.abs(way.straight(u) - u) > 1)
            continue; // a leaf stands on a straight
        const { p, deg: d } = way.at(u);
        out.push(...broad(p, d + hand * 45, 150, 62, ink, u));
        hand = -hand;
    }
    for (const [lean, len] of [[148, 176], [-122, 190], [-150, 150]]) {
        // they open with the flower, from its middle
        for (const m of broad(toward(c, tilt + lean, 150), tilt + lean, len, 84, ink, at + 60))
            out.push(m.kind === "shape" ? { ...m, origin: c } : m);
    }
    const tones = [ink.light, ink.mid, ink.deep, ink.under];
    const ring = (k, count, skew, len, width, seat, first) => {
        for (let i = 0; i < count; i++) {
            const deg = tilt + ((i + skew) / count) * 360, foot = toward(c, deg, seat);
            const more = { turn: 26, span: OPEN * 1.7 }, when = at + k * 90 + i * 12;
            const s = lit(deg);
            out.push(shape(half(foot, deg, len, width, 1, 1) + half(foot, deg, len, width, -1, 1), tones[first + 1], when, c, { ...more, cased: ink.paper, casing: 5 }));
            for (const [b, size] of [1, 0.88, 0.75].entries()) {
                out.push(shape(half(foot, deg, len, width, s, size), tones[Math.min(3, first + b)], when, c, more));
                out.push(shape(half(foot, deg, len, width, -s, size), tones[Math.min(3, first + b + 1)], when, c, more));
            }
        }
    };
    ring(0, 8, 0.5, 178, 172, 52, 0);
    ring(1, 8, 0, 150, 150, 36, 0);
    ring(2, 7, 0.5, 118, 128, 26, 0);
    ring(3, 6, 0, 88, 104, 16, 0);
    // the heart: carpels in a boss of stamens
    const boss = at + 420;
    for (const [count, len, skew] of [[20, 58, 0], [16, 44, 0.5]])
        for (let i = 0; i < count; i++) {
            const deg = ((i + skew) / count) * 360, ray = route(c, [[deg, len]]);
            out.push(run(ray, 8, len, 0, ink.heartDeep, boss, { width: 4 }), dot(ray.at(len).p, 6.5, ink.heart, boss + len, { cased: ink.under, casing: 2 }));
        }
    for (let i = 0; i < 5; i++)
        out.push(...leaf(c, i * 72, 30, 20, { light: ink.leaf, dark: ink.leafDeep, paper: ink.under }, boss + 100, { belly: 0.55, neck: 0.5, casing: 2.5 }));
    return out;
}
/** A petal the peony has let fall. */
export function fallen(p, deg, ink, at) {
    const s = lit(deg), size = (h, k) => half(p, deg, 112, 88, h, k, 0.99);
    return [shape(size(1, 1) + size(-1, 1), ink.mid, at, p), shape(size(s, 1), ink.light, at, p), shape(size(-s, 0.8), ink.deep, at, p), shape(size(s, 0.8), ink.mid, at, p)];
}
/** A branch's lines in the order they leave it: from the outside in, or all from its open side; the last goes on to the end. */
function leaving({ offs, only, free }) {
    return offs.map((off, i) => ({ off, i })).sort((a, b) => (only ? (b.off - a.off) * free : Math.abs(b.off) - Math.abs(a.off) || a.off - b.off));
}
/** A plum: old wood that turns on the pen's angles, every spur a line of its own, round blossoms on the line. */
export function plum(stem, ink, _at, r) {
    const { way, offs, mouth } = stem, wood = [], out = [];
    const blossom = (p, deg, size, at) => {
        const R = 23 * size, d = 27 * size;
        for (let i = 0; i < 5; i++)
            out.push(dot(toward(p, deg + i * 72, d), R, ink.light, at, { cased: ink.paper, casing: 5 }));
        for (let i = 0; i < 5; i++) {
            const a = deg + i * 72, q = toward(p, a, d), s = -lit(a);
            const e0 = toward(q, a, R), e1 = toward(q, a + 180, R);
            out.push(dot(q, R, ink.light, at), shape(`M${n(e0[0])} ${n(e0[1])}A${n(R)} ${n(R)} 0 0 ${s > 0 ? 1 : 0} ${n(e1[0])} ${n(e1[1])}z`, ink.mid, at, q));
        }
        out.push(dot(p, 9 * size, ink.deep, at + 80));
        for (let i = 0; i < 10; i++) {
            const len = (i % 2 ? 25 : 33) * size, ray = route(p, [[deg + 36 + i * 36, len]]);
            out.push(run(ray, 0, len, 0, ink.deep, at + 100, { width: 3 }), dot(ray.at(len).p, 3.6 * size, ink.heart, at + 100 + len));
        }
    };
    const bud = (p, deg, at) => {
        out.push(...leaf(toward(p, deg, 2), deg, 26, 20, { light: ink.calyx, dark: ink.calyx, paper: ink.paper }, at, { belly: 0.4, neck: 0.8, casing: 4 }));
        out.push(dot(toward(p, deg, 24), 11, ink.light, at + 60, { cased: ink.paper, casing: 3 }), shape(poly([]), ink.mid, at, p));
    };
    void bud;
    // lines leave from the outside in, each to its own side
    const lines = leaving(stem);
    const top = way.length;
    // where the lines leave: evenly up the open part, two to a level, and each twig short of the next above it
    const from = stem.clear + 50, levels = Math.max(1, Math.ceil((lines.length - 1) / 2)), gap = (top - 170 - from) / levels;
    const gone = new Map();
    lines.forEach(({ off, i }, k) => {
        const last = k === lines.length - 1, tone = stem.tones[i];
        const stop = last ? top : way.straight(from + (Math.floor(k / 2) + (k % 2) * 0.5) * gap);
        gone.set(off, stop);
        wood.push(run(way, mouth, stop, off, tone, mouth));
        const { p, deg } = way.at(stop, off);
        if (last)
            return blossom(p, deg, 1.12, stop);
        const s = stem.only ? stem.free : off < 0 ? -1 : 1, up = Math.max(20, Math.min(130, gap - 130)) * (0.8 + r() * 0.2);
        const own = route(p, [[deg, 16], [deg + s * 45, 96 + r() * 36], [deg, up]], 50), end = own.at(own.length);
        wood.push(run(own, 0, own.length, 0, tone, stop));
        if (up > 84) {
            const u = own.straight(own.length * 0.42), q = own.at(u);
            blossom(q.p, q.deg, 0.72, stop + u);
        }
        blossom(end.p, end.deg, 1, stop + own.length);
    });
    // buds along the old wood, each on the outermost line still there; a sprig among others has none
    let s = 1;
    for (let v = mouth + 110; !stem.only && v < top - 110; v += 140 + r() * 60) {
        const u = way.straight(v), here = offs.filter((off) => gone.get(off) > u + 30), edge = s > 0 ? Math.max(...here) : Math.min(...here);
        const { p, deg } = way.at(u, edge + s * 9);
        out.push(dot(toward(p, deg + s * 90, 10), 12, ink.light, u, { cased: ink.paper, casing: 4 }), dot(p, 8, ink.calyx, u));
        s = -s;
    }
    return [...wood, ...out];
}
/** A hydrangea: a globe of four-sepalled florets on one lattice, the globe itself cut into light and dark. */
export function hydrangea(stem, ink, at) {
    const { way, mouth } = stem, { p: c, deg } = way.at(way.length);
    const out = [stalk(way, mouth, ink.stem), stalk(route(c, [[deg, 112]]), 0, ink.stem, at)];
    const mid = toward(c, deg, 112), R = 160, s = 45, wide = R * 1.22;
    const tone = [[ink.light, ink.mid], [ink.mid, ink.deep], [ink.deep, ink.under]];
    for (const lean of [-112, 112])
        out.push(...broad(toward(c, deg, -36), deg + lean, 176, 94, ink, at - 36));
    // One square lattice laid over a globe: toward the rim the florets turn away, so they close up and shrink.
    const spots = [];
    for (let i = -8; i <= 8; i++)
        for (let j = -8; j <= 8; j++) {
            const flat = Math.hypot(i, j) * s;
            if ((i + j) % 2 || flat > wide)
                continue;
            const t = flat / wide, d = R * Math.sin(t * 1.3), k = flat ? d / flat : 1;
            spots.push({ p: [mid[0] + i * s * k, mid[1] + j * s * k], d, size: mix(1, 0.72, t * t), i, j });
        }
    out.push(dot(mid, R * 0.96, ink.under, at + 90, { span: 420, cased: ink.paper }));
    spots.sort((a, b) => b.d - a.d);
    for (const { p, d, size, i, j } of spots) {
        const side = i + j, [a, b] = tone[side < 0 ? 0 : side < 5 ? 1 : 2], when = at + 90 + d * 1.25;
        for (const k of [0, 90, 180, 270]) {
            const to = place(p, k), half = (h) => [[0, 0], [h * 21 * size, 21 * size], [h * 12 * size, 41 * size], [0, 44 * size]];
            const h = lit(k), round = [0, 9 * size, 8 * size, 0];
            out.push(shape(poly(to([...half(1), ...half(-1).slice(1, 3).reverse()]), [0, 9, 8, 0, 8, 9].map((v) => v * size)), b, when, p, { cased: ink.under, casing: 2.5 }));
            out.push(shape(poly(to(half(h)), round), a, when, p));
        }
        out.push(dot(p, 5.5 * size, ink.heart, when + 120));
    }
    return out;
}
/** A broad leaf with its side veins cut into it, square to the pen: hydrangea's, and any like it. */
export function broad(foot, deg, len, width, ink, at) {
    const out = leaf(foot, deg, len, width, { light: ink.leaf, dark: ink.leafDeep, paper: ink.paper }, at, { belly: 0.46, neck: 0.1 });
    const s = lit(deg);
    for (const side of [-1, 1])
        for (let k = 0; k < 4; k++) {
            const y = len * (0.2 + k * 0.17), reach = (width / 2) * (k < 1 ? 0.62 : k < 3 ? 0.78 - k * 0.06 : 0.44);
            const ray = route(toward(foot, deg, y), [[deg + side * 45, reach * Math.SQRT2 * 0.8]]);
            out.push(run(ray, 6, ray.length, 0, side === s ? ink.leafDeep : ink.leaf, at + 170 + k * 30, { width: 4.5 }));
        }
    return out;
}
/** A red spider lily: narrow petals that rise and curl right over, and stamens that sweep out and up side by side. */
export function spiderLily(stem, ink, at) {
    const { way: up, mouth } = stem, { p: c, deg } = up.at(up.length);
    const out = [stalk(up, mouth, ink.stem)];
    const way = (steps, round) => route(c, steps.map(([a, len]) => [deg + a, len]), round);
    const stamen = (steps, round, color, when) => {
        const w = way(steps, round);
        out.push(run(w, 10, w.length, 0, color, when, { width: 7, cased: ink.paper, casing: 3.5 }), dot(w.at(w.length).p, 9.5, ink.heart, when + w.length, { cased: ink.paper, casing: 3 }));
    };
    // a bundle to either side, turning together, stepping down to the outside; and three that stand
    for (const s of [-1, 1])
        for (let i = 0; i < 6; i++)
            stamen([[s * 90, 214 - i * 26], [0, 96 + i * 32]], 110 - i * 16, i % 2 ? ink.mid : ink.light, at + i * 20);
    for (const s of [-1, 1])
        stamen([[s * 45, 26 * Math.SQRT2], [0, 262]], 30, ink.mid, at + 120);
    stamen([[0, 316]], 0, ink.light, at + 120);
    // petals: narrow, flung out all round in two ranks, each rolled back toward its tip
    const petal = (lean, len, curl, front, when) => {
        const s = Math.sign(lean), w = way([[lean, len], [lean + s * 60, curl], [lean + s * 120, curl], [lean + s * 175, curl * 1.2]], curl * 1.1);
        out.push(...ribbon(w, 25, 0.42, front ? { light: ink.light, dark: ink.mid, paper: ink.paper } : { light: ink.mid, dark: ink.deep, paper: ink.paper }, when, { casing: 3.5, turn: -lean * 0.8 }));
    };
    for (const [lean, len, curl] of [[104, 92, 27], [78, 116, 29], [50, 134, 30], [18, 146, 30]])
        for (const s of [-1, 1])
            petal(s * lean, len, curl, false, at + 60);
    for (const [lean, len, curl] of [[120, 62, 23], [91, 82, 25], [64, 98, 26], [34, 110, 27]])
        for (const s of [-1, 1])
            petal(s * lean, len, curl, true, at + 140);
    out.push(dot(c, 15, ink.leafDeep, at, { cased: ink.paper, casing: 3.5 }), dot(c, 7, ink.leaf, at + 40));
    return out;
}
/** A Japanese maple: twigs in flat tiers, a seven-pointed leaf at the end of each and at every joint. */
export function maple(stem, ink, _at, r) {
    const { way, mouth } = stem, wood = [], out = [];
    const hand = (p, deg, size, at, k) => {
        const [a, b] = [[ink.light, ink.mid], [ink.mid, ink.deep]][k % 2];
        const lobes = [[-122, 0.44], [122, 0.44], [-80, 0.76], [80, 0.76], [-39, 0.93], [39, 0.93], [0, 1]];
        for (const [lean, len] of lobes)
            out.push(...leaf(p, deg + lean, 92 * len * size, 30 * size, { light: a, dark: b, paper: ink.paper }, at, { belly: 0.46, neck: 0.42, turn: -lean * 0.7, casing: 3.5 }));
    };
    const lines = leaving(stem);
    const top = way.length;
    let k = 0;
    lines.forEach(({ off, i }, j) => {
        const last = j === lines.length - 1;
        const stop = last ? top : way.straight(mix(stem.clear + 40, top - 150, lines.length < 3 ? 0.5 : j / (lines.length - 2)));
        const s = stem.only ? stem.free : off < 0 ? -1 : 1, { p, deg } = way.at(stop, off);
        wood.push(run(way, mouth, stop, off, stem.tones[i], mouth));
        if (last)
            return hand(p, deg, 1.25, top, k++);
        const own = route(p, [[deg, 10], [deg + s * 45, 84], [deg + s * 90, (stem.near ? 56 : 120) + r() * 40]], 44);
        wood.push(run(own, 0, own.length, 0, stem.tones[i], stop));
        // one leaf stands on the tier, one hangs from it, and one is its end
        for (const [k0, up, size] of [[0.45, 0, 0.92], [0.8, 180, 0.84]]) {
            const u = own.straight(own.length * k0), at = own.at(u), stalk = route(at.p, [[deg + up, 34]]);
            wood.push(run(stalk, 0, 34, 0, ink.wood, stop + u, { width: 6 }));
            hand(stalk.at(34).p, deg + up, size, stop + u + 34, k++);
        }
        const e = own.at(own.length);
        hand(e.p, e.deg, 1.1, stop + own.length, k++);
    });
    return [...wood, ...out];
}
/** Wisteria: a vine whose lines turn down one after another, and each runs out in a hanging raceme. */
export function wisteria(stem, ink, _at, r) {
    const { way, offs, mouth } = stem, wood = [], out = [];
    const end = way.at(way.length), turn = stem.free, down = end.deg + turn * 90;
    // a feathered leaf or two on the outside of the vine, where it turns
    const edge = turn > 0 ? Math.min(...offs) : Math.max(...offs);
    for (const u of [way.straight(way.length * 0.46), way.straight(way.length * 0.72)]) {
        const { p, deg } = way.at(u, edge), rib = route(p, [[deg - turn * 45, 128]]);
        wood.push(run(rib, 0, 122, 0, ink.leafDeep, u, { width: 5 }));
        for (let k = 0; k < 4; k++)
            for (const s of [-1, 1])
                out.push(...leaf(rib.at(34 + k * 26).p, deg - turn * 45 + s * 45, 52 - k * 4, 19, { light: ink.leaf, dark: ink.leafDeep, paper: ink.paper }, u + 34 + k * 26, { belly: 0.45, casing: 3 }));
        out.push(...leaf(rib.at(120).p, deg - turn * 45, 54, 20, { light: ink.leaf, dark: ink.leafDeep, paper: ink.paper }, u + 128, { belly: 0.45, casing: 3 }));
    }
    // the line on the inside of the turn goes down first
    const lines = [...offs].sort((a, b) => (b - a) * turn);
    lines.forEach((off, i) => {
        const stop = way.straight(way.length - (lines.length - 1 - i) * 112), { p, deg } = way.at(stop, off);
        const own = route(p, [[deg, 40], [down, 60]], 40);
        wood.push(run(way, mouth, stop, off, ink.wood, mouth), run(own, 0, own.length, 0, ink.wood, stop));
        // The raceme: pea flowers in pairs on a green thread, each a pale banner with its keel hanging out of it, wide open
        // near the top; toward the tip they stand further apart, and end as buds.
        const from = own.at(own.length).p, long = [210, 350, 255, 430][i % 4] + r() * 36, start = stop + own.length;
        const thread = route(from, [[down, long]]), florets = [];
        wood.push(run(thread, 0, long - 6, 0, ink.leaf, start, { width: 5 }));
        let y = 12;
        for (let k = 0; y < long; k++) {
            const t = y / long, open = t < 0.66, R = open ? mix(20, 11, t / 0.66) : mix(9.5, 6.5, (t - 0.66) / 0.34), when = start + y;
            const row = [];
            for (const s of !open ? [k % 2 ? 1 : -1] : k % 2 ? [0] : [-1, 1]) {
                const c = toward(toward(from, down, y), down - 90, s * R * (open ? 1.2 : 0.4)), way = down - s * (open ? 26 : 45);
                const keel = { light: ink.mid, dark: ink.deep };
                if (open)
                    row.push(dot(c, R, ink.light, when, { cased: ink.paper, casing: 4 }), ...leaf(toward(c, way, -R * 0.35), way, R * 2.15, R * 1.2, keel, when, { belly: 0.52, neck: 0.4 }), dot(toward(c, way, -R * 0.35), R * 0.2, ink.heart, when));
                else
                    row.push(...leaf(c, way, R * 2.3, R * 1.35, { ...keel, paper: ink.paper }, when, { belly: 0.55, neck: 0.4, casing: 3 }));
            }
            florets.unshift(row);
            y += R * (open ? 1.28 : 1.7);
        }
        out.push(...florets.flat());
    });
    return [...wood, ...out];
}
void [disc, GAP, PEN, PITCH];
