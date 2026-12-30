// The lake as a still, for a browser without WebGL2: the same strokes, laid down once by the plain canvas. It has no
// bristles and nothing in it moves, but it is the same picture, and it is whole.
import { BRUSH, STRIDE } from "./paint/brush.js?316b76f7";
import { MIDDLE, PICTURE } from "./worlds/types.js?316b76f7";
import { WORLDS } from "./worlds/index.js?316b76f7";
// Half floats, as the strokes keep their colours.
function float(h) {
    const e = (h >> 10) & 31;
    const m = (h & 1023) / 1024;
    return (h & 0x8000 ? -1 : 1) * (e ? 2 ** (e - 15) * (1 + m) : 2 ** -14 * m);
}
// The same way from light to paper as the shader's.
const A = 0.52;
const shoulder = (x) => (x > A ? A + (1 - A) * (1 - Math.exp(-(x - A) / (1 - A))) : x);
const paper = (x) => {
    const c = Math.min(1, shoulder(Math.max(0, x)));
    return Math.round(255 * (c < 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055));
};
let painting = null;
// Painted off the page's thread, where that can be had.
function painted(ids) {
    return (painting ??= new Promise((done, fail) => {
        const worker = new Worker(new URL("./worlds/worker.js?316b76f7", import.meta.url), { type: "module" });
        const got = new Map();
        worker.onmessage = ({ data }) => {
            got.set(data.id, data.painting);
            if (got.size < ids.length)
                return;
            worker.terminate();
            done(got);
        };
        worker.onerror = fail;
        for (const id of ids)
            worker.postMessage(id);
    }));
}
function draw({ data, parts }, { c, night, at, k, sun }, opening) {
    const [F, H, B] = [new Float32Array(data), new Uint16Array(data), new Uint8Array(data)];
    let above = null;
    let edge = 0;
    let shore = 0;
    const { width, height } = c.canvas;
    c.lineJoin = "round";
    for (const part of parts) {
        if (part.kind === "opening") {
            opening();
            continue;
        }
        if (part.kind === "mirror") {
            edge = at(0, part.at)[1];
            shore = part.at;
            above = c.getImageData(0, 0, width, Math.max(1, Math.min(height, Math.round(edge))));
            continue;
        }
        for (let i = part.first; i < part.first + part.count; i++) {
            const [f, h, b] = [(i * STRIDE) / 4, (i * STRIDE) / 2 + 16, i * STRIDE + 48];
            const brush = B[b] & 15;
            let alpha = Math.min(1, float(H[h + (night ? 7 : 3)]));
            let [x0, x1, x2] = [F[f], F[f + 2], F[f + 4]];
            if (brush === BRUSH.glint && sun) {
                // A fleck keeps only how far out in the light's path it lies, a hundred to its edge: the path is under the light.
                const [half, y] = [Math.abs(x2 - x0) / 2, F[f + 3]];
                const [down, foot, out] = [Math.max(0, y - shore), shore - sun[1], (x0 + x2) / 200];
                alpha *= Math.exp(-out * out * 1.6) * (0.3 + 0.7 * Math.exp(-(((down - foot) / (70 + foot * 0.7)) ** 2))) * 0.8;
                x1 = sun[0] + out * (13 + down * 0.13);
                [x0, x2] = [x1 - half, x1 + half];
            }
            if (alpha < 0.02)
                continue;
            const [[ax, ay], [bx, by], [cx, cy]] = [at(x0, F[f + 1]), at(x1, F[f + 3]), at(x2, F[f + 5])];
            const wide = F[f + 6] * k;
            const reach = brush === BRUSH.cell ? 40 : wide;
            if (Math.max(ax, bx, cx) + reach < 0 || Math.min(ax, bx, cx) - reach > width || Math.max(ay, by, cy) + reach < 0 || Math.min(ay, by, cy) - reach > height)
                continue;
            const light = [0, 1, 2].map((n) => float(H[h + (night ? 4 : 0) + n]));
            let share = alpha;
            if (brush === BRUSH.water && above) {
                // What stands as far over the water's edge as this lies under it.
                const mx = Math.max(0, Math.min(width - 1, Math.round((ax + cx) / 2)));
                const my = Math.max(0, Math.min(above.height - 1, Math.round(2 * edge - (ay + cy) / 2)));
                const p = (my * width + mx) * 4;
                const dry = (B[b + 2] / 255) * 0.8;
                light.forEach((v, n) => (light[n] = v + (above.data[p + n] / 255) ** 2.2 * dry));
            }
            const colour = `rgb(${light.map(paper).join(" ")})`;
            c.globalAlpha = share;
            if (brush === BRUSH.cell) {
                c.fillStyle = colour;
                c.beginPath();
                c.moveTo(ax, ay);
                c.lineTo(bx, by);
                c.lineTo(cx, cy);
                c.lineTo(ax + cx - bx, ay + cy - by);
                c.fill();
                continue;
            }
            if (brush === BRUSH.air || brush === BRUSH.glow || brush === BRUSH.disc) {
                const [mx, my, long] = [(ax + cx) / 2, (ay + cy) / 2, Math.hypot(cx - ax, cy - ay)];
                c.save();
                c.translate(mx, my);
                c.rotate(Math.atan2(cy - ay, cx - ax));
                c.scale(Math.max(0.5, long / 2), Math.max(0.5, wide / 2));
                if (brush === BRUSH.disc)
                    c.fillStyle = colour;
                else {
                    const most = Math.max(1e-3, ...light);
                    const own = brush === BRUSH.glow ? `${light.map((v) => paper(v / most)).join(" ")}` : light.map(paper).join(" ");
                    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
                    for (const [r, a] of [[0, 1], [0.3, 0.62], [0.6, 0.2], [1, 0]])
                        g.addColorStop(r, `rgb(${own} / ${a * (brush === BRUSH.glow ? Math.min(1, most * 0.7) : 0.8)})`);
                    c.fillStyle = g;
                    if (brush === BRUSH.glow)
                        c.globalCompositeOperation = "screen";
                }
                c.beginPath();
                c.arc(0, 0, 1, 0, 6.2832);
                c.fill();
                c.restore();
                continue;
            }
            if (brush === BRUSH.dry)
                share *= 0.7;
            c.globalAlpha = share;
            const [dx, dy] = [cx - ax, cy - ay];
            const long = Math.hypot(dx, dy) || 1;
            if (wide < 1.6 || brush === BRUSH.line || brush === BRUSH.rain || brush === BRUSH.flat) {
                c.strokeStyle = colour;
                c.lineCap = brush === BRUSH.flat || B[b] >> 4 ? "butt" : "round";
                c.lineWidth = Math.max(0.6, wide);
                c.beginPath();
                c.moveTo(ax, ay);
                c.quadraticCurveTo(bx, by, cx, cy);
                c.stroke();
                continue;
            }
            // A stroke with a belly: two curves from end to end.
            const [nx, ny] = [(-dy / long) * wide * 0.5, (dx / long) * wide * 0.5];
            const leaf = brush === BRUSH.leaf || brush === BRUSH.water || brush === BRUSH.glint;
            const [w0, w1] = leaf ? [0, 0] : [B[b + 6] / 255, B[b + 7] / 255];
            c.fillStyle = colour;
            c.beginPath();
            c.moveTo(ax + nx * w0, ay + ny * w0);
            c.quadraticCurveTo(bx + nx * 1.5, by + ny * 1.5, cx + nx * w1, cy + ny * w1);
            c.lineTo(cx - nx * w1, cy - ny * w1);
            c.quadraticCurveTo(bx - nx * 1.5, by - ny * 1.5, ax - nx * w0, ay - ny * w0);
            c.fill();
        }
    }
    c.globalAlpha = 1;
}
/** Paints the first world on a canvas, with the second in its opening. */
export async function paintStill(canvas, night) {
    const [world, next] = WORLDS;
    const got = await painted([world.id, next.id]);
    const fine = Math.min(2, devicePixelRatio);
    const [w, h] = [Math.round(canvas.clientWidth * fine), Math.round(canvas.clientHeight * fine)];
    if (!w || !h)
        return;
    [canvas.width, canvas.height] = [w, h];
    const c = canvas.getContext("2d", { willReadFrequently: true });
    if (!c)
        return;
    // As the camera fits it: a narrow window looks towards the world's heart.
    const k = Math.max(w / PICTURE.wide, h / PICTURE.high);
    const narrow = w / h < 1 ? 1 : 0;
    const [hx, hy] = [narrow ? world.heart[0] : MIDDLE[0], MIDDLE[1]];
    const ground = world.ground[night ? 1 : 0].map(paper).join(" ");
    c.fillStyle = `rgb(${ground})`;
    c.fillRect(0, 0, w, h);
    const { at: [ox, oy], half: [ow, oh] } = world.opening;
    draw(got.get(world.id), { c, night, k, sun: world.lights?.[night ? 1 : 0], at: (x, y) => [w / 2 + (x - hx) * k, h / 2 + (y - hy) * k] }, () => {
        const inner = k / world.scale;
        const [x, y] = [w / 2 + (ox - hx) * k, h / 2 + (oy - hy) * k];
        c.save();
        c.beginPath();
        c.rect(x - ow * k, y - oh * k, ow * k * 2, oh * k * 2);
        c.clip();
        draw(got.get(next.id), { c, night, k: inner, at: (px, py) => [x + (px - MIDDLE[0]) * inner, y + (py - MIDDLE[1]) * inner] }, () => { });
        c.globalAlpha = 0.4;
        c.fillStyle = night ? "#FFB24D" : "#FFD9A0";
        c.fillRect(x - ow * k, y - oh * k, ow * k * 2, oh * k * 2);
        c.restore();
        c.globalAlpha = 1;
    });
}
