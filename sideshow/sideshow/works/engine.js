// The Totality Line's engine, met head on: drawn with a compass and a rule in six flat inks. Its smokebox door is the
// moon. Everything is in the page's units; the drawing covers the page from TOP down.
const INK = "#0b0a17", DEEP = "#1d1938", DIM = "#38305f", MID = "#6a5c98", GOLD = "#eeb45a", PALE = "#fff0d6", RED = "#d4412c", DARK = "#8f2318";
const TAU = Math.PI * 2;
export const DOOR = { x: 400, y: 330, r: 165 };
function shape(c, fill, points, stroke, wide = 2) {
    c.beginPath();
    points.forEach(([x, y], k) => (k ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    if (fill) {
        c.fillStyle = fill;
        c.fill();
    }
    if (stroke) {
        c.strokeStyle = stroke;
        c.lineWidth = wide;
        c.stroke();
    }
}
function disc(c, x, y, r, fill, stroke, wide = 2) {
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    if (fill) {
        c.fillStyle = fill;
        c.fill();
    }
    if (stroke) {
        c.strokeStyle = stroke;
        c.lineWidth = wide;
        c.stroke();
    }
}
function arc(c, x, y, r, from, to, ink, wide) {
    c.beginPath();
    c.arc(x, y, r, from, to);
    c.strokeStyle = ink;
    c.lineWidth = wide;
    c.stroke();
}
function line(c, ink, wide, ...points) {
    c.beginPath();
    points.forEach(([x, y], k) => (k ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.strokeStyle = ink;
    c.lineWidth = wide;
    c.stroke();
}
const bolts = (c, x, y, r, n, size, ink, turn = 0) => { for (let k = 0; k < n; k++) {
    const a = turn + (k / n) * TAU;
    disc(c, x + Math.cos(a) * r, y + Math.sin(a) * r, size, ink);
} };
// Both sides of the engine from the drawing of one.
function twice(c, draw) {
    draw();
    c.save();
    c.translate(800, 0);
    c.scale(-1, 1);
    draw();
    c.restore();
}
function land(c) {
    // Poles along the line, going away on either side, and the wires between them.
    const poles = [[60, 548, 1], [122, 622, 0.62], [160, 668, 0.40], [184, 697, 0.27]];
    twice(c, () => {
        for (const [x, top, s] of poles) {
            line(c, INK, 7 * s, [x, top], [x, 800]);
            for (const [dy, w] of [[14, 34], [34, 28]])
                line(c, INK, 5 * s, [x - w * s, top + dy * s], [x + w * s, top + dy * s]);
            for (const dx of [-30, -14, 14, 30])
                line(c, INK, 4 * s, [x + dx * s, top + 14 * s], [x + dx * s, top + 4 * s]);
        }
        for (const dx of [-30, -14, 14, 30]) {
            c.beginPath();
            c.moveTo(-40 + dx, 470);
            poles.forEach(([x, top, s], k) => { const [px, py, ps] = k ? poles[k - 1] : [-40, 466, 1.3]; const [x1, y1, x2, y2] = [px + dx * ps, py + 4 * ps, x + dx * s, top + 4 * s]; c.moveTo(x1, y1); c.quadraticCurveTo((x1 + x2) / 2, (y1 + y2) / 2 + 13 * s, x2, y2); });
            c.strokeStyle = INK;
            c.lineWidth = 1.2;
            c.stroke();
        }
    });
    c.beginPath();
    c.moveTo(0, 776);
    for (let x = 0; x <= 800; x += 8)
        c.lineTo(x, 770 - 15 * Math.sin(x / 71 + 1) * Math.sin(x / 163) - 5 * Math.sin(x / 29));
    c.lineTo(800, 1000);
    c.lineTo(0, 1000);
    c.closePath();
    c.fillStyle = INK;
    c.fill();
}
function track(c) {
    // The track comes on beneath the reader's feet: sleepers, then the two rails with the light along them.
    for (const [y, t] of [[868, 6], [886, 8], [909, 11], [938, 14], [975, 19]]) {
        const s = (y - 740) / 100;
        shape(c, DEEP, [[400 - 190 * s, y], [400 + 190 * s, y], [400 + 199 * s, y + t], [400 - 199 * s, y + t]]);
    }
    twice(c, () => {
        shape(c, INK, [[279, 846], [309, 846], [196, 1000], [118, 1000]]);
        shape(c, MID, [[283, 846], [288, 846], [146, 1000], [132, 1000]]);
        shape(c, PALE, [[288, 846], [303, 846], [184, 1000], [146, 1000]]);
    });
}
function chassis(c) {
    shape(c, INK, [[236, 716], [564, 716], [540, 812], [260, 812]]);
    twice(c, () => {
        // A leading wheel, end on.
        shape(c, INK, [[268, 716], [318, 716], [318, 850], [268, 850]]);
        shape(c, DIM, [[276, 724], [282, 724], [282, 846], [276, 846]]);
        shape(c, PALE, [[282, 724], [286, 724], [286, 846], [282, 846]]);
        shape(c, DEEP, [[286, 724], [304, 724], [304, 846], [286, 846]]);
        shape(c, DIM, [[307, 716], [312, 716], [312, 854], [307, 854]]);
        // A cylinder, with its cover bolted on.
        c.beginPath();
        c.roundRect(126, 700, 126, 118, 14);
        c.fillStyle = INK;
        c.fill();
        line(c, DIM, 2, [131, 812], [131, 716]);
        disc(c, 190, 764, 47, DEEP, DIM, 2);
        bolts(c, 190, 764, 40, 14, 2.6, MID);
        disc(c, 190, 764, 31, INK, DIM, 2);
        for (let r = 7; r < 29; r += 4.4)
            arc(c, 190, 764, r, 3.5, 5.3, MID, 1.3);
        disc(c, 190, 764, 4.5, GOLD);
        // The step below it.
        shape(c, INK, [[110, 716], [118, 716], [118, 836], [110, 836]]);
        shape(c, INK, [[92, 830], [140, 830], [140, 838], [92, 838]]);
        line(c, MID, 1.6, [92, 830], [140, 830]);
    });
    line(c, DIM, 9, [318, 790], [482, 790]);
    line(c, MID, 2, [318, 786.5], [482, 786.5]);
}
function beam(c) {
    shape(c, INK, [[84, 622], [716, 622], [716, 640], [84, 640]]);
    line(c, GOLD, 2.4, [84, 623], [716, 623]);
    shape(c, RED, [[72, 640], [728, 640], [728, 716], [72, 716]]);
    shape(c, DARK, [[72, 704], [728, 704], [728, 716], [72, 716]]);
    c.strokeStyle = GOLD;
    c.lineWidth = 2;
    c.strokeRect(80, 648, 640, 49);
    for (let x = 92; x <= 708; x += 22)
        for (const y of [655, 690])
            disc(c, x, y, 2, DARK);
    // The coupling: a hook, and the links hung from it.
    c.beginPath();
    c.roundRect(374, 652, 52, 41, 6);
    c.fillStyle = INK;
    c.fill();
    bolts(c, 400, 672.5, 0, 1, 11, MID);
    disc(c, 400, 672.5, 7, INK);
    for (const [y, rx, ry] of [[706, 12, 21], [741, 10, 20], [774, 13, 22]]) {
        c.beginPath();
        c.ellipse(400, y, rx, ry, 0, 0, TAU);
        c.strokeStyle = INK;
        c.lineWidth = 11;
        c.stroke();
        c.strokeStyle = MID;
        c.lineWidth = 5;
        c.stroke();
        c.beginPath();
        c.ellipse(400, y, rx + 1.4, ry + 1.4, 0, 2.7, 4.6);
        c.strokeStyle = PALE;
        c.lineWidth = 1.6;
        c.stroke();
    }
    twice(c, () => {
        // The brake pipe, with its rings.
        c.beginPath();
        c.moveTo(340, 696);
        c.bezierCurveTo(334, 640, 306, 660, 312, 706);
        c.bezierCurveTo(316, 740, 344, 748, 346, 720);
        c.strokeStyle = INK;
        c.lineWidth = 15;
        c.stroke();
        c.strokeStyle = DIM;
        c.lineWidth = 9;
        c.stroke();
        c.setLineDash([2, 5]);
        c.strokeStyle = MID;
        c.lineWidth = 9;
        c.stroke();
        c.setLineDash([]);
        // A buffer: turned steel, catching the corona along its upper edge.
        const [x, y] = [168, 676];
        disc(c, x, y, 62, INK);
        disc(c, x, y, 56, DEEP, MID, 2);
        for (let r = 8; r < 54; r += 3.6) {
            const s = r / 54;
            arc(c, x, y, r, -2.55 - 0.5 * s, -0.85 + 0.35 * s, MID, 0.7 + 1.5 * s);
            arc(c, x, y, r, 0.7, 2.3, DIM, 1);
        }
        arc(c, x, y, 55, -2.75, -0.75, PALE, 3.4);
        arc(c, x, y, 49, -2.5, -1.2, GOLD, 1.8);
        disc(c, x, y, 5, INK, MID, 1.6);
    });
}
function boiler(c) {
    const { x, y, r } = DOOR;
    // The saddle it sits on.
    shape(c, INK, [[x - 128, y + 96], [x + 128, y + 96], [x + 176, 626], [x - 176, 626]]);
    twice(c, () => { line(c, DIM, 2, [x - 130, y + 120], [x - 170, 622]); line(c, MID, 1.4, [262, 560], [250, 622]); });
    // The chimney, with a copper lip.
    shape(c, INK, [[x - 37, y - r + 12], [x + 37, y - r + 12], [x + 31, y - r - 26], [x + 45, y - r - 40], [x + 45, y - r - 50], [x - 45, y - r - 50], [x - 45, y - r - 40], [x - 31, y - r - 26]]);
    shape(c, GOLD, [[x - 45, y - r - 50], [x + 45, y - r - 50], [x + 45, y - r - 42], [x - 45, y - r - 42]]);
    shape(c, PALE, [[x - 45, y - r - 50], [x - 14, y - r - 50], [x - 14, y - r - 47], [x - 45, y - r - 47]]);
    for (let k = 0; k < 7; k++) {
        const u = -27 + k * 4.4;
        line(c, DIM, 1.3, [x + u, y - r - 24], [x + u * 1.16, y - r + 4]);
    }
    disc(c, x, y, r, INK);
}
function door(c) {
    const { x, y, r } = DOOR;
    bolts(c, x, y, r - 9, 40, 2.1, DIM);
    arc(c, x, y, r - 18, 0, TAU, DIM, 1.8);
    arc(c, x, y, r - 22.5, 0, TAU, DEEP, 3.2);
    // Turned metal: rings so fine that it stays the black disc of the moon until it is looked into.
    for (let q = 24; q < r - 28; q += 5)
        arc(c, x, y, q, -2.9 + q / 300, -0.35 - q / 260, DEEP, 1.1);
    // The rail across it, the two hinge straps, and the handles, which stand as the hands of a clock do.
    arc(c, x, y, r - 40, -2.62, -0.52, INK, 8);
    arc(c, x, y, r - 40, -2.62, -0.52, DIM, 4.4);
    arc(c, x, y, r - 41.4, -2.62, -0.52, MID, 1.3);
    for (const a of [-2.62, -1.57, -0.52])
        disc(c, x + Math.cos(a) * (r - 40), y + Math.sin(a) * (r - 40), 6, DIM, INK, 2);
    for (const dy of [-46, 46]) {
        c.beginPath();
        c.roundRect(x - r + 24, y + dy - 7, r + 40, 14, 7);
        c.fillStyle = DEEP;
        c.fill();
        c.strokeStyle = DIM;
        c.lineWidth = 1.6;
        c.stroke();
        for (const dx of [-110, -70, -30, 10, 40])
            disc(c, x + dx, y + dy, 2.2, MID);
        disc(c, x - r + 26, y + dy, 9, INK, DIM, 2);
    }
    disc(c, x, y, 21, INK, DIM, 2.4);
    disc(c, x, y, 14, DEEP);
    for (const [a, l, w] of [[-1.05, 62, 7], [0.42, 44, 8]]) {
        c.lineCap = "round";
        line(c, INK, w + 4, [x, y], [x + Math.cos(a) * l, y + Math.sin(a) * l]);
        line(c, MID, w, [x, y], [x + Math.cos(a) * l, y + Math.sin(a) * l]);
        line(c, PALE, 1.4, [x + 6 * Math.cos(a), y + 6 * Math.sin(a) - w * 0.28], [x + Math.cos(a) * l, y + Math.sin(a) * l - w * 0.28]);
        c.lineCap = "butt";
    }
    disc(c, x, y, 6.5, GOLD);
}
// The headboard a named train carries, bent to the boiler, its name in the face the company is known by.
function headboard(c) {
    const cx = 400, cy = 1672, R = 1098, H = 130, half = 0.262;
    const plate = (r0, r1, a) => { c.beginPath(); c.arc(cx, cy, r1, -Math.PI / 2 - a, -Math.PI / 2 + a); c.arc(cx, cy, r0, -Math.PI / 2 + a, -Math.PI / 2 - a, true); c.closePath(); };
    // Wings, three feathers to a side, each reaching further than the one below it.
    for (const [k, ink] of [[0, GOLD], [1, PALE], [2, GOLD]])
        twice(c, () => {
            const r0 = R + 14 + k * 37, a0 = half + 0.004, a1 = half + 0.034 + 0.020 * k;
            const feather = (grow) => { c.beginPath(); c.arc(cx, cy, r0 + 28 + grow, -Math.PI / 2 - a1 - grow / R, -Math.PI / 2 - a0); c.arc(cx, cy, r0 - grow, -Math.PI / 2 - a0, -Math.PI / 2 - a1 + 0.014, true); c.closePath(); };
            feather(5);
            c.fillStyle = INK;
            c.fill();
            feather(0);
            c.fillStyle = ink;
            c.fill();
        });
    plate(R - 5, R + H + 5, half + 0.006);
    c.fillStyle = INK;
    c.fill();
    plate(R, R + H, half);
    c.fillStyle = RED;
    c.fill();
    plate(R + 7, R + H - 7, half - 0.008);
    c.strokeStyle = PALE;
    c.lineWidth = 3;
    c.stroke();
    plate(R + 13, R + H - 13, half - 0.015);
    c.strokeStyle = GOLD;
    c.lineWidth = 1.4;
    c.stroke();
    const word = "TOTALITY", size = 126;
    c.font = `400 ${size}px "Totality"`;
    c.textAlign = "center";
    const wide = [...word].map((ch) => c.measureText(ch).width), gap = 3, kern = [0, -1, 2, -12, 5, 1, 5, -7];
    const all = wide.reduce((a, b, k) => a + b + gap + kern[k], -gap);
    for (const [dx, dy, ink, weight] of [[3.4, 4.6, DARK, 4.4], [0, 0, PALE, 4.4]]) {
        let at = -all / 2;
        [...word].forEach((ch, k) => {
            at += (k ? kern[k] : 0) + wide[k] / 2;
            const a = at / (R + H / 2);
            c.save();
            c.translate(cx + dx + Math.sin(a) * (R + 18), cy + dy - Math.cos(a) * (R + 18));
            c.rotate(a);
            c.fillStyle = c.strokeStyle = ink;
            c.lineWidth = weight;
            c.lineJoin = "miter";
            c.fillText(ch, 0, 0);
            c.strokeText(ch, 0, 0);
            c.restore();
            at += wide[k] / 2 + gap;
        });
    }
}
/** The engine and the ground it stands on, on nothing: what is left clear is sky. */
export async function engine(scale) {
    await document.fonts.load('400 100px "Totality"', "TOTALITY");
    const canvas = Object.assign(document.createElement("canvas"), { width: 800 * scale, height: 1000 * scale }), c = canvas.getContext("2d");
    c.scale(scale, scale);
    for (const draw of [land, track, chassis, boiler, beam, door, headboard])
        draw(c);
    return canvas;
}
