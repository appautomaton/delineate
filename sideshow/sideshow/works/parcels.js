// Slow Freight's loads: parcels as they look from straight above, wrapped and tied, drawn once in flat inks. Beside each
// lies its relief, white where cord or lid stands proud of the paper, so that the sun can light it from wherever it is.
/** Where each lies, half its length and breadth, how tall it stands and how it is turned: a file across the dune's back. */
export const PARCELS = [
    { x: 74, y: 214, w: 31, h: 25, tall: 10, turn: -0.16 },
    { x: 171, y: 199, w: 29, h: 29, tall: 11, turn: 0.10, round: true },
    { x: 289, y: 214, w: 43, h: 23, tall: 8, turn: -0.10 },
    { x: 395, y: 191, w: 24, h: 24, tall: 10, turn: 0.34 },
    { x: 497, y: 166, w: 40, h: 33, tall: 8, turn: -0.24 },
    { x: 620, y: 167, w: 44, h: 14, tall: 8, turn: 0.13 },
    { x: 726, y: 143, w: 31, h: 31, tall: 12, turn: -0.12 },
];
export const CELL = 104, ACROSS = 4, DOWN = 2, FINE = 3; // units to a cell, cells to the sheet, and points to a unit
const INK = { cream: "#fff0d2", milk: "#fffaf0", kraft: "#dfa46c", bark: "#b87443", red: "#c4351f", deep: "#8c1f1c", plum: "#54264f", night: "#2a1744" };
export function parcels() {
    const sheet = () => Object.assign(document.createElement("canvas"), { width: CELL * ACROSS * FINE, height: CELL * DOWN * FINE });
    const paint = sheet(), relief = sheet(), c = paint.getContext("2d"), r = relief.getContext("2d");
    r.fillRect(0, 0, relief.width, relief.height);
    const both = (draw) => [c, r].forEach(draw);
    /** Cord, laid along `path`: twisted of two strands, and round. */
    const cord = (path, ink, dark, wide = 3) => {
        c.lineCap = c.lineJoin = r.lineCap = r.lineJoin = "round";
        c.strokeStyle = dark;
        c.lineWidth = wide + 1;
        c.stroke(path);
        c.strokeStyle = ink;
        c.lineWidth = wide - 0.2;
        c.stroke(path);
        c.save();
        c.lineCap = "butt";
        c.setLineDash([0.7, 2.1]);
        c.strokeStyle = dark;
        c.globalAlpha = 0.55;
        c.lineWidth = wide - 0.6;
        c.stroke(path);
        c.restore();
        for (const [w, tone] of [[wide + 0.8, "#666"], [wide - 0.6, "#bbb"], [wide * 0.4, "#fff"]]) {
            r.strokeStyle = tone;
            r.lineWidth = w;
            r.stroke(path);
        }
    };
    const line = (...at) => { const p = new Path2D(); p.moveTo(at[0], at[1]); for (let k = 2; k < at.length; k += 2)
        p.lineTo(at[k], at[k + 1]); return p; };
    /** A bow where the cords cross: two loops, two ends and the knot. */
    const bow = (x, y, size, turn, ink, dark) => {
        both((g) => { g.save(); g.translate(x, y); g.rotate(turn); g.scale(size, size); });
        cord(new Path2D("M0 0C4 7 9 13 13 15"), ink, dark, 2.6);
        cord(new Path2D("M0 0C-5 6 -7 12 -14 13"), ink, dark, 2.6);
        cord(new Path2D("M0 0C6 -11 19 -14 20 -6C21 1 8 3 0 0"), ink, dark, 3);
        cord(new Path2D("M0 0C-6 -11 -19 -14 -20 -6C-21 1 -8 3 0 0"), ink, dark, 3);
        both((g) => { g.beginPath(); g.ellipse(0, 0, 3.6, 3.1, 0, 0, 7); g.fillStyle = g === c ? dark : "#fff"; g.fill(); });
        c.beginPath();
        c.ellipse(0, 0, 2.7, 2.2, 0, 0, 7);
        c.fillStyle = ink;
        c.fill();
        both((g) => g.restore());
    };
    const knot = (x, y, ink, dark) => { both((g) => { g.beginPath(); g.ellipse(x, y, 3.4, 2.9, 0.6, 0, 7); g.fillStyle = g === c ? dark : "#fff"; g.fill(); }); c.beginPath(); c.ellipse(x, y, 2.5, 2, 0.6, 0, 7); c.fillStyle = ink; c.fill(); };
    /** A stamp, cut from its sheet by its row of holes. */
    const stamp = (x, y, ink) => {
        c.fillStyle = INK.milk;
        c.fillRect(x - 6.5, y - 8, 13, 16);
        for (let k = 0; k < 5; k++)
            for (const s of [-1, 1]) {
                c.beginPath();
                c.arc(x - 5.2 + k * 2.6, y + 8 * s, 0.75, 0, 7);
                c.arc(x + 6.5 * s, y - 5.6 + k * 2.8, 0.75, 0, 7);
                c.fillStyle = INK.cream;
                c.fill();
            }
        c.fillStyle = ink;
        c.fillRect(x - 4.6, y - 6, 9.2, 12);
        c.fillStyle = INK.milk;
        c.beginPath();
        c.arc(x, y + 0.6, 2.7, 0, 7);
        c.fill();
    };
    /** Paper round a box: its ground, the lap down one side, and the creases where the ends were folded in. */
    const paper = ({ w, h }, ink, lap, crease, seam = -0.42) => {
        c.fillStyle = ink;
        c.fillRect(-w - 2, -h - 2, 2 * w + 4, 2 * h + 4);
        c.fillStyle = lap;
        c.fillRect(-w - 2, -h - 2, 2 * w + 4, h * (1 + seam) + 2);
        c.strokeStyle = crease;
        c.lineWidth = 0.9;
        c.stroke(line(-w, h * seam, w, h * seam));
        c.fillStyle = lap;
        for (const s of [-1, 1]) {
            const p = line(s * (w + 2), -h - 2, s * (w - h * 0.42), h * 0.06, s * (w + 2), h + 2);
            c.globalAlpha = 0.6;
            c.fill(p);
            c.globalAlpha = 1;
            c.stroke(p);
        }
        r.fillStyle = "#1c1c1c";
        r.fillRect(-w - 2, -h - 2, 2 * w + 4, h * (1 + seam) + 2);
    };
    const at = (k, draw) => {
        both((g) => { g.save(); g.scale(FINE, FINE); g.translate((k % ACROSS + 0.5) * CELL, (Math.floor(k / ACROSS) + 0.5) * CELL); g.beginPath(); g.rect(-CELL / 2, -CELL / 2, CELL, CELL); g.clip(); });
        draw(PARCELS[k]);
        both((g) => g.restore());
    };
    at(0, (p) => {
        paper(p, INK.kraft, "#d2935a", INK.bark);
        cord(line(-p.w - 2, 3, p.w + 2, 3), INK.milk, INK.bark);
        cord(line(-6, -p.h - 2, -6, p.h + 2), INK.milk, INK.bark);
        bow(-6, 3, 0.86, -0.2, INK.milk, INK.bark);
    });
    at(1, ({ w }) => {
        c.fillStyle = INK.milk;
        c.beginPath();
        c.arc(0, 0, w + 2, 0, 7);
        c.fill();
        c.fillStyle = INK.plum;
        for (let k = 0; k < 16; k++) {
            c.beginPath();
            c.moveTo(0, 0);
            c.arc(0, 0, w + 2, (k * Math.PI) / 8, ((k + 0.5) * Math.PI) / 8);
            c.fill();
        }
        c.strokeStyle = INK.night;
        c.lineWidth = 1;
        c.beginPath();
        c.arc(0, 0, w - 4, 0, 7);
        c.stroke();
        r.fillStyle = "#777";
        r.beginPath();
        r.arc(0, 0, w - 4, 0, 7);
        r.fill();
        cord(line(-w - 2, 0, w + 2, 0), INK.red, INK.deep, 3.4);
        cord(line(0, -w - 2, 0, w + 2), INK.red, INK.deep, 3.4);
        bow(0, 0, 0.95, 0.5, INK.red, INK.deep);
    });
    at(2, (p) => {
        paper(p, INK.cream, INK.milk, "#d9b78c", 0.36);
        cord(line(-p.w - 2, -3, p.w + 2, -3), INK.red, INK.deep);
        for (const x of [-18, 17]) {
            cord(line(x, -p.h - 2, x, p.h + 2), INK.red, INK.deep);
            knot(x, -3, INK.red, INK.deep);
        }
        stamp(31, -13, INK.plum);
    });
    at(3, (p) => {
        paper(p, INK.red, "#b02c1b", INK.deep);
        cord(line(-p.w - 2, 0, p.w + 2, 0), INK.cream, INK.deep);
        cord(line(0, -p.h - 2, 0, p.h + 2), INK.cream, INK.deep);
        knot(0, 0, INK.cream, INK.deep);
        both((g) => { g.fillStyle = g === c ? INK.cream : "#444"; g.fillRect(5, 5, 14, 10); });
    });
    at(4, (p) => {
        paper(p, INK.cream, INK.milk, "#d9b78c", -0.5);
        cord(line(-p.w - 2, -5, p.w + 2, -5), "#7a3f72", INK.night, 3.4);
        cord(line(-11, -p.h - 2, -11, p.h + 2), "#7a3f72", INK.night, 3.4);
        bow(-11, -5, 1.05, 0.22, "#7a3f72", INK.night);
        stamp(29, -20, INK.red);
        both((g) => { g.fillStyle = g === c ? INK.red : "#444"; g.fillRect(8, 7, 26, 18); });
        c.fillStyle = INK.milk;
        c.fillRect(10, 9, 22, 14);
    });
    at(5, (p) => {
        c.fillStyle = INK.kraft;
        c.fillRect(-p.w - 2, -p.h - 2, 2 * p.w + 4, 2 * p.h + 4);
        c.fillStyle = "#d2935a";
        for (let x = -p.w - 30; x < p.w; x += 15)
            c.fill(line(x, p.h + 2, x + 30, -p.h - 2, x + 37, -p.h - 2, x + 7, p.h + 2));
        const round = r.createLinearGradient(0, -p.h, 0, p.h);
        [["0", "#000"], ["0.25", "#999"], ["0.5", "#c8c8c8"], ["0.75", "#999"], ["1", "#000"]].forEach(([t, tone]) => round.addColorStop(+t, tone));
        r.fillStyle = round;
        r.fillRect(-p.w - 2, -p.h - 2, 2 * p.w + 4, 2 * p.h + 4);
        for (const x of [-32, 32])
            cord(line(x, -p.h - 2, x, p.h + 2), INK.milk, INK.bark, 3.4);
        cord(line(0, -p.h - 2, 0, p.h + 2), INK.milk, INK.bark, 3.4);
    });
    at(6, (p) => {
        paper(p, "#a55f8f", "#8f4d7e", INK.plum, 0.3);
        cord(line(-p.w - 2, -4, p.w + 2, -4), INK.cream, INK.night, 3.2);
        cord(line(6, -p.h - 2, 6, p.h + 2), INK.cream, INK.night, 3.2);
        bow(6, -4, 0.98, -0.3, INK.cream, INK.night);
    });
    return { paint, relief };
}
