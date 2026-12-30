// The sheet the map is folded from: an island nobody has been to. Its hills come from noise; everything drawn on it is
// read off them, the way a survey would: contours, hachures down the slopes, rivers that find their way to the sea,
// the ruled lines that follow a coast, and soundings, which are the true depths of this sea.
import { clamp, dice, mix, smooth } from "./shape.js?316b76f7";
export const WIDE = 2304, HIGH = 1728;
const CELL = 4, NX = WIDE / CELL + 1, NY = HIGH / CELL + 1;
const EDGE = 74; // the margin outside the neat line
const TURN = Math.PI * 2;
const INK = "#22344A", RED = "#C63A22";
const hash = (x, y) => {
    let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const noise = (x, y) => {
    const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j;
    const u = a * a * a * (a * (a * 6 - 15) + 10), v = b * b * b * (b * (b * 6 - 15) + 10);
    return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v);
};
const fbm = (x, y, rounds) => {
    let sum = 0, a = 0.5;
    for (let k = 0; k < rounds; k++, a *= 0.5, x = x * 2.03 + 11.3, y = y * 2.03 + 5.7)
        sum += a * noise(x, y);
    return sum;
};
/** Height above the sea, from about -1 to 1. */
function height(px, py) {
    const x = (px / WIDE) * 4, y = (py / HIGH) * 3;
    const wx = x + (fbm(x * 1.3 + 3, y * 1.3, 4) - 0.5) * 0.9, wy = y + (fbm(x * 1.3, y * 1.3 + 9, 4) - 0.5) * 0.9;
    const hill = (cx, cy, rx, ry, turn) => {
        const c = Math.cos(turn), s = Math.sin(turn), dx = wx - cx, dy = wy - cy;
        return Math.exp(-(((dx * c + dy * s) / rx) ** 2 + ((-dx * s + dy * c) / ry) ** 2));
    };
    const land = hill(2.35, 1.35, 1.02, 0.6, 0.5) * 1.0 + hill(1.55, 2.0, 0.42, 0.3, -0.5) * 0.62 + hill(3.25, 0.62, 0.3, 0.2, 0.3) * 0.55 + hill(0.72, 0.78, 0.24, 0.34, 0.4) * 0.6 + hill(3.42, 2.35, 0.16, 0.22, 0) * 0.5;
    const ridge = 1 - Math.abs(fbm(x * 1.7 + 20, y * 1.7 + 3, 4) * 2 - 0.94) * 1.5;
    return land * (0.62 + 0.5 * ridge) + (fbm(x * 2.2 + 40, y * 2.2, 5) - 0.47) * 0.52 - 0.31;
}
const rgb = (hex) => [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16));
const SEA = ["#7FAEB4", "#93BDBF", "#A9CCC8", "#C0DAD1", "#D5E6DA"].map(rgb);
const LAND = ["#EBE3BE", "#DFD6A2", "#DEC588", "#D3A969", "#C28B54", "#AF7350", "#E9DDCB"].map(rgb);
export function chart() {
    const canvas = new OffscreenCanvas(WIDE, HIGH), pen = canvas.getContext("2d");
    const field = new Float32Array(NX * NY);
    for (let j = 0; j < NY; j++)
        for (let i = 0; i < NX; i++)
            field[j * NX + i] = height(i * CELL, j * CELL);
    const read = (f, x, y) => {
        const a = clamp(x / CELL, 0, NX - 1.001), b = clamp(y / CELL, 0, NY - 1.001), i = a | 0, j = b | 0, k = j * NX + i;
        return mix(mix(f[k], f[k + 1], a - i), mix(f[k + NX], f[k + NX + 1], a - i), b - j);
    };
    const slope = (x, y) => [(read(field, x + 6, y) - read(field, x - 6, y)) / 12, (read(field, x, y + 6) - read(field, x, y - 6)) / 12];
    const roll = dice(41);
    // Flat tints, one to each step of height.
    const sea = pen.createImageData(WIDE, HIGH), land = pen.createImageData(WIDE, HIGH);
    for (let y = 0, o = 0; y < HIGH; y++) {
        const j = Math.min(NY - 2, (y / CELL) | 0), b = y / CELL - j;
        for (let x = 0; x < WIDE; x++, o += 4) {
            const i = Math.min(NX - 2, (x / CELL) | 0), a = x / CELL - i, k = j * NX + i;
            const h = (field[k] * (1 - a) + field[k + 1] * a) * (1 - b) + (field[k + NX] * (1 - a) + field[k + NX + 1] * a) * b;
            const c = h < 0 ? SEA[h < -0.42 ? 0 : h < -0.29 ? 1 : h < -0.18 ? 2 : h < -0.08 ? 3 : 4] : LAND[Math.min(6, (h / 0.115) | 0)];
            // A tint washed on by hand is never quite even.
            const wash = ((hash(x, y) - 0.5) * 7 + (hash(x >> 2, y >> 2) - 0.5) * 4) | 0;
            const data = h < 0 ? sea.data : land.data;
            data[o] = c[0] + wash;
            data[o + 1] = c[1] + wash;
            data[o + 2] = c[2] + wash;
            data[o + 3] = 255;
        }
    }
    pen.fillStyle = "#D5E6DA";
    pen.fillRect(0, 0, WIDE, HIGH);
    const dry = new OffscreenCanvas(WIDE, HIGH), wet = new OffscreenCanvas(WIDE, HIGH);
    dry.getContext("2d").putImageData(land, 0, 0);
    wet.getContext("2d").putImageData(sea, 0, 0);
    pen.drawImage(wet, 0, 0);
    pen.lineCap = pen.lineJoin = "round";
    // Rhumb lines, ruled from the rose across the sea.
    const rose = [352, 1392];
    pen.save();
    pen.strokeStyle = RED;
    for (let k = 0; k < 32; k++) {
        const a = (k / 32) * TURN;
        pen.globalAlpha = k % 4 ? 0.2 : 0.42;
        pen.lineWidth = k % 4 ? 1.4 : 2;
        pen.beginPath();
        pen.moveTo(rose[0] + Math.cos(a) * 150, rose[1] + Math.sin(a) * 150);
        pen.lineTo(rose[0] + Math.cos(a) * 3000, rose[1] + Math.sin(a) * 3000);
        pen.stroke();
    }
    pen.restore();
    // The land goes over them.
    pen.drawImage(dry, 0, 0);
    // Lines of one value through a field.
    const trace = (f, at) => {
        pen.beginPath();
        for (let j = 0; j < NY - 1; j++)
            for (let i = 0; i < NX - 1; i++) {
                const k = j * NX + i, a = f[k] - at, b = f[k + 1] - at, c = f[k + NX + 1] - at, d = f[k + NX] - at;
                const n = (a > 0 ? 1 : 0) | (b > 0 ? 2 : 0) | (c > 0 ? 4 : 0) | (d > 0 ? 8 : 0);
                if (n === 0 || n === 15)
                    continue;
                const x = i * CELL, y = j * CELL, p = [];
                if (a > 0 !== b > 0)
                    p.push(x + (CELL * a) / (a - b), y);
                if (b > 0 !== c > 0)
                    p.push(x + CELL, y + (CELL * b) / (b - c));
                if (c > 0 !== d > 0)
                    p.push(x + (CELL * d) / (d - c), y + CELL);
                if (d > 0 !== a > 0)
                    p.push(x, y + (CELL * a) / (a - d));
                for (let q = 0; q + 3 < p.length; q += 4) {
                    pen.moveTo(p[q], p[q + 1]);
                    pen.lineTo(p[q + 2], p[q + 3]);
                }
            }
        pen.stroke();
    };
    // How far every point is from the coast, for the lines that follow it.
    const off = new Float32Array(NX * NY);
    for (let k = 0; k < off.length; k++)
        off[k] = field[k] > 0 ? 0 : 1e6;
    const pass = (from, to, by, near) => {
        for (let k = from; k !== to; k += by) {
            const i = k % NX, j = (k / NX) | 0;
            for (const [di, dj] of near) {
                if (i + di < 0 || i + di >= NX || j + dj < 0 || j + dj >= NY)
                    continue;
                off[k] = Math.min(off[k], off[k + di + dj * NX] + Math.hypot(di, dj));
            }
        }
    };
    pass(0, off.length, 1, [[-1, 0], [0, -1], [-1, -1], [1, -1], [-2, -1], [2, -1], [-1, -2], [1, -2]]);
    pass(off.length - 1, -1, -1, [[1, 0], [0, 1], [1, 1], [-1, 1], [2, 1], [-2, 1], [1, 2], [-1, 2]]);
    pen.strokeStyle = "#2E6074";
    [1.9, 4.0, 6.5, 9.6, 13.4, 18.2, 24].forEach((d, k) => {
        pen.lineWidth = 2.5 - k * 0.24;
        pen.globalAlpha = 0.86 - k * 0.105;
        trace(off, d);
    });
    pen.globalAlpha = 1;
    // Contours, every fifth one heavier.
    pen.strokeStyle = "#94603A";
    for (let k = 1; k < 24; k++) {
        pen.lineWidth = k % 5 ? 1.25 : 2.6;
        pen.globalAlpha = k % 5 ? 0.62 : 0.85;
        trace(field, k * 0.0383);
    }
    pen.globalAlpha = 1;
    // Hachures: short strokes down the slope, heavier where it is steeper.
    pen.strokeStyle = "#5B3A28";
    for (let k = 0; k < 42000; k++) {
        let x = EDGE + roll() * (WIDE - EDGE * 2), y = EDGE + roll() * (HIGH - EDGE * 2);
        const h = read(field, x, y);
        if (h < 0.07)
            continue;
        const [gx, gy] = slope(x, y), g = Math.hypot(gx, gy);
        const steep = smooth(0.0011, 0.0042, g);
        // Light falls from the upper left, so the far sides are drawn darker.
        const shade = clamp(0.55 - ((gx * -0.7 + gy * -0.7) / (g + 1e-6)) * 0.75);
        if (roll() > steep * (0.12 + 0.88 * shade))
            continue;
        pen.lineWidth = 0.6 + steep * shade * 0.95;
        pen.globalAlpha = 0.28 + 0.4 * shade;
        pen.beginPath();
        pen.moveTo(x, y);
        for (let s = 0; s < 3; s++) {
            const [ax, ay] = slope(x, y), l = Math.hypot(ax, ay) || 1;
            x -= (ax / l) * 4.4;
            y -= (ay / l) * 4.4;
            pen.lineTo(x, y);
        }
        pen.stroke();
    }
    pen.globalAlpha = 1;
    // Rivers: downhill until the sea.
    const taken = new Uint8Array(NX * NY);
    const springs = [];
    for (let k = 0; k < 2600; k++) {
        const x = roll() * WIDE, y = roll() * HIGH, h = read(field, x, y);
        if (h > 0.2 && h < 0.7)
            springs.push([x, y, h]);
    }
    springs.sort((a, b) => b[2] - a[2]);
    const sources = [];
    for (const [sx, sy] of springs) {
        if (sources.length > 17)
            break;
        if (sources.some(([a, b]) => Math.hypot(a - sx, b - sy) < 105))
            continue;
        const line = [[sx, sy]];
        let x = sx, y = sy, vx = 0, vy = 0, joined = false;
        for (let s = 0; s < 700; s++) {
            const [gx, gy] = slope(x, y), l = Math.hypot(gx, gy) || 1e-6;
            vx = vx * 0.72 - (gx / l) * 0.28;
            vy = vy * 0.72 - (gy / l) * 0.28;
            const v = Math.hypot(vx, vy) || 1;
            x += (vx / v) * 4;
            y += (vy / v) * 4;
            line.push([x + Math.sin(s * 0.45) * 1.6, y + Math.cos(s * 0.38) * 1.6]);
            const k = ((y / CELL) | 0) * NX + ((x / CELL) | 0);
            if (taken[k] && s > 12)
                joined = true;
            if (joined || read(field, x, y) < -0.004)
                break;
        }
        if (line.length < 30 || (!joined && read(field, x, y) > 0.0))
            continue;
        sources.push([sx, sy]);
        pen.strokeStyle = "#2E7088";
        line.forEach(([a, b], k) => {
            if (!k)
                return;
            for (const [di, dj] of [[0, 0], [1, 0], [0, 1], [-1, 0], [0, -1]])
                taken[(((b / CELL) | 0) + dj) * NX + ((a / CELL) | 0) + di] = 1;
            pen.lineWidth = 1.2 + (k / line.length) * 2.8;
            pen.beginPath();
            pen.moveTo(...line[k - 1]);
            pen.lineTo(a, b);
            pen.stroke();
        });
    }
    // The coast itself, over everything that meets it.
    pen.strokeStyle = INK;
    pen.lineWidth = 3.4;
    trace(field, 0.0);
    // Woods, tree by tree, each with its shadow.
    const trees = [];
    for (let k = 0; k < 26000 && trees.length < 620; k++) {
        const x = roll() * WIDE, y = roll() * HIGH, h = read(field, x, y), [gx, gy] = slope(x, y);
        if (h < 0.035 || h > 0.3 || Math.hypot(gx, gy) > 0.0026 || fbm(x / 190 + 60, y / 190, 3) < 0.46 || taken[((y / CELL) | 0) * NX + ((x / CELL) | 0)])
            continue;
        if (trees.some(([a, b]) => Math.hypot(a - x, (b - y) * 1.3) < 15))
            continue;
        trees.push([x, y]);
    }
    for (const [x, y] of trees.sort((a, b) => a[1] - b[1])) {
        pen.fillStyle = "rgba(60,52,30,.42)";
        pen.beginPath();
        pen.ellipse(x + 5, y + 2, 7, 3, 0, 0, TURN);
        pen.fill();
        pen.fillStyle = "#6F8B4E";
        pen.strokeStyle = "#33492F";
        pen.lineWidth = 1.5;
        pen.beginPath();
        pen.arc(x - 3.6, y - 5, 4.6, 0, TURN);
        pen.arc(x + 3.6, y - 5, 4.6, 0, TURN);
        pen.arc(x, y - 10, 5, 0, TURN);
        pen.fill();
        pen.beginPath();
        pen.arc(x, y - 10, 5, -2.8, 0.4);
        pen.arc(x + 3.6, y - 5, 4.6, -1.0, 2.0);
        pen.stroke();
        pen.beginPath();
        pen.moveTo(x, y - 1);
        pen.lineTo(x, y + 3);
        pen.stroke();
    }
    // Soundings, in the sea where there is room for them.
    pen.fillStyle = INK;
    pen.textAlign = "center";
    pen.textBaseline = "middle";
    const said = [];
    for (let k = 0; k < 4000 && said.length < 130; k++) {
        const x = EDGE + 40 + roll() * (WIDE - EDGE * 2 - 80), y = EDGE + 40 + roll() * (HIGH - EDGE * 2 - 80);
        const h = read(field, x, y), d = read(off, x, y);
        if (d < 27 || Math.hypot(x - rose[0], y - rose[1]) < 205 || Math.hypot(x - 1490, y - 1490) < 150 || said.some(([a, b]) => Math.hypot(a - x, b - y) < 92))
            continue;
        said.push([x, y]);
        pen.globalAlpha = 0.72;
        pen.font = "italic 21px Georgia, 'Times New Roman', serif";
        pen.fillText(String(Math.round(-h * 100)), x, y);
    }
    pen.globalAlpha = 1;
    compass(pen, ...rose, 132);
    ship(pen, 1480, 1500);
    border(pen);
    return canvas;
}
function compass(pen, x, y, r) {
    pen.save();
    pen.translate(x, y);
    pen.fillStyle = "#EFE6CB";
    pen.beginPath();
    pen.arc(0, 0, r * 1.02, 0, TURN);
    pen.fill();
    pen.strokeStyle = INK;
    for (const [k, w] of [[1.02, 3], [0.96, 1.2], [0.8, 1.2], [0.4, 1.2]]) {
        pen.lineWidth = w;
        pen.beginPath();
        pen.arc(0, 0, r * k, 0, TURN);
        pen.stroke();
    }
    for (let k = 0; k < 72; k++) {
        const a = (k / 72) * TURN;
        pen.lineWidth = k % 6 ? 1.2 : 2.6;
        pen.beginPath();
        pen.moveTo(Math.cos(a) * r * 0.96, Math.sin(a) * r * 0.96);
        pen.lineTo(Math.cos(a) * r * (k % 6 ? 0.9 : 0.82), Math.sin(a) * r * (k % 6 ? 0.9 : 0.82));
        pen.stroke();
    }
    const point = (a, long, wide, dark, pale) => {
        for (const s of [-1, 1]) {
            pen.fillStyle = s < 0 ? dark : pale;
            pen.beginPath();
            pen.moveTo(0, 0);
            pen.lineTo(Math.sin(a) * long, -Math.cos(a) * long);
            pen.lineTo(Math.sin(a + s * 0.5) * wide, -Math.cos(a + s * 0.5) * wide);
            pen.closePath();
            pen.fill();
            pen.lineWidth = 1.6;
            pen.stroke();
        }
    };
    for (let k = 0; k < 8; k++)
        point((k / 8 + 1 / 16) * TURN, r * 0.62, r * 0.15, "#2E7088", "#DCE7DA");
    for (let k = 0; k < 4; k++)
        point((k / 4 + 1 / 8) * TURN, r * 0.8, r * 0.2, "#D9A03A", "#F1E2B4");
    for (let k = 0; k < 4; k++)
        point((k / 4) * TURN, r * (k ? 1.06 : 1.3), r * 0.25, RED, "#F0D9C2");
    pen.restore();
}
function ship(pen, x, y) {
    pen.save();
    pen.translate(x, y);
    pen.scale(1.5, 1.5);
    pen.strokeStyle = INK;
    pen.lineWidth = 1.7;
    const sail = (mx, top, low, wide, fill) => {
        pen.fillStyle = fill;
        pen.beginPath();
        pen.moveTo(mx, top);
        pen.quadraticCurveTo(mx + wide * 1.25, (top + low) / 2 - 4, mx + wide * 0.86, low);
        pen.quadraticCurveTo(mx + wide * 0.3, low - 5, mx - 3, low);
        pen.quadraticCurveTo(mx + 5, (top + low) / 2, mx, top);
        pen.fill();
        pen.stroke();
    };
    pen.beginPath();
    for (const m of [-24, 2, 26]) {
        pen.moveTo(m, 8);
        pen.lineTo(m, m === 2 ? -58 : -46);
    }
    pen.moveTo(40, 6);
    pen.lineTo(62, -8);
    pen.stroke();
    sail(-24, -44, -22, 20, "#F4EBD2");
    sail(-24, -20, 3, 23, "#F4EBD2");
    sail(2, -56, -32, 20, RED);
    sail(2, -29, 3, 24, "#F4EBD2");
    sail(26, -42, -20, 17, "#F4EBD2");
    sail(26, -18, 3, 19, "#F4EBD2");
    pen.fillStyle = "#6B432B";
    pen.beginPath();
    pen.moveTo(-42, 2);
    pen.lineTo(46, 6);
    pen.quadraticCurveTo(42, 20, 28, 24);
    pen.lineTo(-26, 24);
    pen.quadraticCurveTo(-40, 18, -42, 2);
    pen.fill();
    pen.stroke();
    pen.strokeStyle = "#E9D9B4";
    pen.lineWidth = 1.5;
    pen.beginPath();
    pen.moveTo(-37, 10);
    pen.lineTo(42, 12);
    pen.stroke();
    pen.strokeStyle = "#2E6074";
    for (const [a, b, w] of [[-60, 28, 34], [-14, 32, 44], [40, 28, 30], [-36, 38, 24], [14, 40, 34]]) {
        pen.beginPath();
        pen.moveTo(a, b);
        pen.quadraticCurveTo(a + w * 0.25, b - 5, a + w * 0.5, b);
        pen.quadraticCurveTo(a + w * 0.75, b + 5, a + w, b);
        pen.stroke();
    }
    pen.restore();
}
function border(pen) {
    pen.fillStyle = "#F0E7CE";
    pen.fillRect(0, 0, WIDE, EDGE);
    pen.fillRect(0, HIGH - EDGE, WIDE, EDGE);
    pen.fillRect(0, 0, EDGE, HIGH);
    pen.fillRect(WIDE - EDGE, 0, EDGE, HIGH);
    pen.strokeStyle = INK;
    const frame = (at, w) => {
        pen.lineWidth = w;
        pen.strokeRect(at, at, WIDE - at * 2, HIGH - at * 2);
    };
    frame(30, 4.5);
    frame(42, 1.6);
    frame(EDGE - 14, 1.6);
    frame(EDGE, 2.6);
    pen.fillStyle = INK;
    const a = 42, b = EDGE - 14, steps = 48, down = 36;
    for (let k = 0; k < steps; k += 2) {
        const w = (WIDE - b * 2) / steps;
        pen.fillRect(b + k * w, a, w, b - a);
        pen.fillRect(b + k * w, HIGH - b, w, b - a);
    }
    for (let k = 0; k < down; k += 2) {
        const h = (HIGH - b * 2) / down;
        pen.fillRect(a, b + k * h, b - a, h);
        pen.fillRect(WIDE - b, b + k * h, b - a, h);
    }
}
