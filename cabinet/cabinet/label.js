// The label on the box of matches: a moth above a small fire, in three inks on yellow paper, each a hair off its place.
const WIDE = 768, HIGH = 1152;
const INK = "#17305E", RED = "#D23B22", PAPER = "#EFC04A", PALE = "#F8E3A6", CREAM = "#FBF0D2";
const TURN = Math.PI * 2;
// Capitals of one stroke's width, on a square 100 high: the few the label needs.
const LETTERS = {
    S: [64, (p) => {
            p.moveTo(60, 18);
            p.bezierCurveTo(48, -8, 4, -6, 5, 25);
            p.bezierCurveTo(6, 58, 60, 42, 60, 74);
            p.bezierCurveTo(60, 108, 10, 106, 2, 80);
        }],
    M: [88, (p) => { p.moveTo(4, 100); p.lineTo(12, 0); p.lineTo(44, 66); p.lineTo(76, 0); p.lineTo(84, 100); }],
    A: [78, (p) => { p.moveTo(2, 100); p.lineTo(39, 0); p.lineTo(76, 100); p.moveTo(15, 66); p.lineTo(63, 66); }],
    L: [54, (p) => { p.moveTo(5, 0); p.lineTo(5, 100); p.lineTo(52, 100); }],
    F: [54, (p) => { p.moveTo(54, 0); p.lineTo(5, 0); p.lineTo(5, 100); p.moveTo(5, 48); p.lineTo(44, 48); }],
    I: [10, (p) => { p.moveTo(5, 0); p.lineTo(5, 100); }],
    R: [66, (p) => { p.moveTo(5, 100); p.lineTo(5, 0); p.lineTo(34, 0); p.bezierCurveTo(70, 0, 70, 54, 34, 54); p.lineTo(5, 54); p.moveTo(34, 54); p.lineTo(64, 100); }],
    " ": [30, () => { }],
    E: [56, (p) => { p.moveTo(55, 0); p.lineTo(5, 0); p.lineTo(5, 100); p.lineTo(55, 100); p.moveTo(5, 48); p.lineTo(46, 48); }],
};
function word(pen, text, x, y, size, gap, weight) {
    const k = size / 100, wide = [...text].reduce((sum, c) => sum + LETTERS[c][0] * k + gap, -gap);
    let at = x - wide / 2;
    pen.lineCap = "butt";
    pen.lineJoin = "miter";
    pen.miterLimit = 1.6;
    for (const c of text) {
        const [w, draw] = LETTERS[c];
        pen.save();
        pen.translate(at, y);
        pen.scale(k, k);
        pen.lineWidth = weight / k;
        pen.beginPath();
        draw(pen);
        pen.stroke();
        pen.restore();
        at += w * k + gap;
    }
}
export function label() {
    const canvas = new OffscreenCanvas(WIDE, HIGH), pen = canvas.getContext("2d"), cx = WIDE / 2;
    pen.fillStyle = PAPER;
    pen.fillRect(0, 0, WIDE, HIGH);
    // The window the scene is in: an arch, with rays from the fire.
    const arch = () => {
        pen.beginPath();
        pen.moveTo(96, 910);
        pen.lineTo(96, 460);
        pen.arc(cx, 460, cx - 96, Math.PI, 0);
        pen.lineTo(WIDE - 96, 910);
        pen.closePath();
    };
    const fire = [cx, 742];
    pen.save();
    arch();
    pen.fillStyle = INK;
    pen.fill();
    pen.clip();
    for (let k = 0; k < 40; k++) {
        const a = (k / 40) * TURN, b = a + TURN / 40 * 0.46;
        pen.fillStyle = k % 2 ? "#28508C" : "#1F4279";
        pen.beginPath();
        pen.moveTo(...fire);
        pen.lineTo(fire[0] + Math.cos(a) * 900, fire[1] + Math.sin(a) * 900);
        pen.lineTo(fire[0] + Math.cos(b) * 900, fire[1] + Math.sin(b) * 900);
        pen.fill();
    }
    // Rings of light, dot by dot.
    pen.fillStyle = PALE;
    for (let ring = 0; ring < 5; ring++) {
        const r = 172 + ring * 62, n = 30 + ring * 10;
        for (let k = 0; k < n; k++) {
            const a = ((k + (ring % 2) * 0.5) / n) * TURN;
            pen.beginPath();
            pen.arc(fire[0] + Math.cos(a) * r, fire[1] + Math.sin(a) * r, 5.2 - ring * 0.72, 0, TURN);
            pen.fill();
        }
    }
    // The fire, and the match under it.
    const drop = (s, up) => {
        pen.beginPath();
        pen.moveTo(cx, fire[1] - 150 * s - up);
        pen.bezierCurveTo(cx + 34 * s, fire[1] - 76 * s, cx + 74 * s, fire[1] - 18 * s, cx + 56 * s, fire[1] + 36 * s);
        pen.bezierCurveTo(cx + 40 * s, fire[1] + 76 * s, cx - 40 * s, fire[1] + 76 * s, cx - 56 * s, fire[1] + 36 * s);
        pen.bezierCurveTo(cx - 74 * s, fire[1] - 18 * s, cx - 26 * s, fire[1] - 64 * s, cx, fire[1] - 150 * s - up);
        pen.fill();
    };
    pen.fillStyle = CREAM;
    pen.fillRect(cx - 9, fire[1] + 20, 18, 200);
    pen.fillStyle = RED;
    drop(1.06, 0);
    pen.fillStyle = PAPER;
    drop(0.72, -14);
    pen.fillStyle = CREAM;
    drop(0.4, -34);
    pen.fillStyle = INK;
    pen.beginPath();
    pen.ellipse(cx, fire[1] + 36, 13, 22, 0, 0, TURN);
    pen.fill();
    pen.restore();
    pen.strokeStyle = INK;
    pen.lineWidth = 9;
    arch();
    pen.stroke();
    // The moth. Its left side is its right, turned over.
    for (const s of [-1, 1]) {
        pen.save();
        pen.translate(cx, 398);
        pen.scale(s, 1);
        const wing = (path, fill, off = 0) => {
            pen.save();
            pen.translate(off, off);
            pen.fillStyle = fill;
            pen.beginPath();
            path();
            pen.fill();
            pen.restore();
        };
        const hind = () => { pen.moveTo(10, 24); pen.bezierCurveTo(90, 30, 176, 74, 152, 142); pen.bezierCurveTo(132, 196, 44, 176, 12, 92); };
        const fore = () => { pen.moveTo(8, -22); pen.bezierCurveTo(60, -96, 176, -142, 262, -122); pen.bezierCurveTo(246, -66, 236, -10, 196, 42); pen.bezierCurveTo(130, 66, 58, 54, 8, 34); };
        wing(hind, RED);
        pen.save();
        pen.beginPath();
        hind();
        pen.clip();
        pen.strokeStyle = CREAM;
        pen.lineWidth = 7;
        for (const r of [118, 142]) {
            pen.beginPath();
            pen.arc(6, 34, r, 0, 1.6);
            pen.stroke();
        }
        pen.restore();
        wing(fore, CREAM);
        pen.save();
        pen.beginPath();
        fore();
        pen.clip();
        pen.strokeStyle = INK;
        pen.lineWidth = 5;
        for (let k = 0; k < 9; k++) {
            pen.beginPath();
            pen.moveTo(8, -4 + k * 2);
            pen.quadraticCurveTo(110, -66 + k * 15, 282, -150 + k * 30);
            pen.stroke();
        }
        pen.lineWidth = 12;
        pen.strokeStyle = RED;
        pen.beginPath();
        pen.arc(-20, 20, 226, -1.0, 0.5);
        pen.stroke();
        pen.restore();
        for (const [r, c] of [[29, INK], [20, PAPER], [10, INK]]) {
            pen.fillStyle = c;
            pen.beginPath();
            pen.arc(132, -34, r, 0, TURN);
            pen.fill();
        }
        pen.strokeStyle = INK;
        pen.lineWidth = 6;
        pen.beginPath();
        fore();
        pen.stroke();
        pen.beginPath();
        hind();
        pen.stroke();
        // A feeler like a feather.
        pen.lineWidth = 5;
        pen.strokeStyle = CREAM;
        pen.beginPath();
        pen.moveTo(8, -52);
        pen.quadraticCurveTo(30, -112, 78, -138);
        pen.stroke();
        pen.lineWidth = 3.4;
        for (let k = 1; k < 9; k++) {
            const t = k / 9, x = 8 * (1 - t) ** 2 + 60 * t * (1 - t) + 78 * t * t, y = -52 * (1 - t) ** 2 - 224 * t * (1 - t) - 138 * t * t, l = 22 * Math.sin(Math.PI * (t * 0.8 + 0.12));
            for (const [dx, dy] of [[0.95, 0.1], [-0.35, -0.95]]) {
                pen.beginPath();
                pen.moveTo(x, y);
                pen.lineTo(x + dx * l, y + dy * l);
                pen.stroke();
            }
        }
        pen.restore();
    }
    pen.fillStyle = PAPER;
    pen.strokeStyle = INK;
    pen.lineWidth = 6;
    pen.beginPath();
    pen.ellipse(cx, 432, 23, 82, 0, 0, TURN);
    pen.fill();
    pen.stroke();
    for (let k = 0; k < 5; k++) {
        pen.beginPath();
        pen.moveTo(cx - 20, 430 + k * 15);
        pen.quadraticCurveTo(cx, 438 + k * 15, cx + 20, 430 + k * 15);
        pen.stroke();
    }
    pen.fillStyle = RED;
    pen.beginPath();
    pen.ellipse(cx, 356, 27, 30, 0, 0, TURN);
    pen.fill();
    pen.stroke();
    // The words, and the borders.
    pen.strokeStyle = RED;
    word(pen, "SMALL FIRE", cx, 968, 78, 15, 16);
    pen.strokeStyle = INK;
    pen.lineWidth = 12;
    pen.strokeRect(34, 34, WIDE - 68, HIGH - 68);
    pen.lineWidth = 4;
    pen.strokeRect(54, 54, WIDE - 108, HIGH - 108);
    for (const [x, y, a] of [[54, 54, 0], [WIDE - 54, 54, 1], [WIDE - 54, HIGH - 54, 2], [54, HIGH - 54, 3]]) {
        pen.save();
        pen.translate(x, y);
        pen.rotate((a * Math.PI) / 2);
        for (const r of [22, 38, 54]) {
            pen.beginPath();
            pen.arc(0, 0, r, 0, Math.PI / 2);
            pen.stroke();
        }
        pen.restore();
    }
    // Where the inks missed, and where the paper has yellowed.
    const image = pen.getImageData(0, 0, WIDE, HIGH), { data } = image;
    for (let k = 0; k < data.length; k += 4) {
        const n = ((Math.imul(k >> 2, 374761393) ^ ((k >> 2) * 7)) >>> 24) / 255 - 0.5;
        for (let c = 0; c < 3; c++)
            data[k + c] += n * 13;
    }
    pen.putImageData(image, 0, 0);
    return canvas;
}
