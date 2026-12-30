// The papers the openings are lined with: small block prints, each a tile that repeats. White is where the ink goes.
const TILE = 512;
const TURN = Math.PI * 2;
const leaf = (pen, x, y, long, wide, turn) => {
    pen.save();
    pen.translate(x, y);
    pen.rotate(turn);
    pen.beginPath();
    pen.moveTo(0, 0);
    pen.bezierCurveTo(wide, -long * 0.3, wide * 0.8, -long * 0.75, 0, -long);
    pen.bezierCurveTo(-wide * 0.8, -long * 0.75, -wide, -long * 0.3, 0, 0);
    pen.fill();
    pen.restore();
};
const dot = (pen, x, y, r) => {
    pen.beginPath();
    pen.arc(x, y, r, 0, TURN);
    pen.fill();
};
/** Draws a motif at its place and again a tile away, so nothing is cut at the seam. */
const everywhere = (pen, x, y, motif) => {
    for (const dx of [-TILE, 0, TILE])
        for (const dy of [-TILE, 0, TILE]) {
            pen.save();
            pen.translate(x + dx, y + dy);
            motif();
            pen.restore();
        }
};
const half = (pen, motif) => {
    everywhere(pen, 0, 0, () => motif(1));
    everywhere(pen, TILE / 2, TILE / 2, () => motif(-1));
};
export const LININGS = {
    // Four seeds about a point, and a small ring between.
    grain(pen) {
        half(pen, () => {
            for (let k = 0; k < 4; k++)
                leaf(pen, 0, 0, 96, 34, (k * TURN) / 4 + Math.PI / 4);
        });
        for (const [x, y] of [[TILE / 2, 0], [0, TILE / 2]])
            everywhere(pen, x, y, () => {
                pen.lineWidth = 11;
                pen.beginPath();
                pen.arc(0, 0, 27, 0, TURN);
                pen.stroke();
                dot(pen, 0, 0, 8);
            });
    },
    // A sprig with a bud, leaning one way and then the other.
    sprig(pen) {
        half(pen, (flip) => {
            pen.scale(flip, 1);
            pen.lineWidth = 7;
            pen.beginPath();
            pen.moveTo(-34, 96);
            pen.quadraticCurveTo(-26, 0, 26, -78);
            pen.stroke();
            leaf(pen, 26, -74, 52, 20, 0.5);
            leaf(pen, -10, -4, 74, 21, -1.0);
            leaf(pen, 0, -24, 66, 19, 1.25);
            leaf(pen, -26, 42, 70, 20, -1.35);
            leaf(pen, -22, 28, 66, 19, 1.0);
            dot(pen, -52, -92, 8);
            dot(pen, 84, -40, 8);
            dot(pen, -84, 52, 6);
        });
    },
    // Stars, large and small.
    stars(pen) {
        const star = (r, points) => {
            for (let k = 0; k < points; k++)
                leaf(pen, 0, 0, r, r * 0.17, (k * TURN) / points);
        };
        half(pen, (flip) => {
            star(flip > 0 ? 62 : 44, flip > 0 ? 8 : 6);
            dot(pen, 0, 0, 9);
        });
        for (const [x, y, r] of [[TILE / 2, 0, 9], [0, TILE / 2, 9], [128, 128, 5], [384, 128, 5], [128, 384, 5], [384, 384, 5]])
            everywhere(pen, x, y, () => dot(pen, 0, 0, r));
    },
    // A lattice of leaves.
    lattice(pen) {
        half(pen, () => {
            for (const s of [-1, 1])
                for (const t of [-1, 1]) {
                    leaf(pen, s * 14, t * 14, 168, 30, Math.atan2(s, -t));
                    leaf(pen, s * 26, t * 128, 64, 17, s * t > 0 ? Math.PI / 2 : -Math.PI / 2);
                }
            dot(pen, 0, 0, 13);
        });
        for (const [x, y] of [[TILE / 2, 0], [0, TILE / 2]])
            everywhere(pen, x, y, () => dot(pen, 0, 0, 17));
    },
    // Fine combed lines with a knot in them.
    comb(pen) {
        pen.lineWidth = 9;
        for (let k = 0; k < 8; k++) {
            const x = 32 + k * 64;
            pen.beginPath();
            pen.moveTo(x, 0);
            pen.lineTo(x, TILE);
            pen.stroke();
            everywhere(pen, x, k % 2 ? 128 : 384, () => {
                leaf(pen, 0, 34, 68, 24, 0);
            });
        }
    },
    // Little crosses, as on squared paper.
    cross(pen) {
        for (let i = 0; i < 4; i++)
            for (let j = 0; j < 4; j++)
                everywhere(pen, 64 + i * 128, 64 + j * 128, () => {
                    const r = (i + j) % 2 ? 26 : 15;
                    pen.fillRect(-r, -4.5, r * 2, 9);
                    pen.fillRect(-4.5, -r, 9, r * 2);
                });
    },
};
export function lining(name) {
    const canvas = new OffscreenCanvas(TILE, TILE), pen = canvas.getContext("2d");
    pen.fillStyle = "#000";
    pen.fillRect(0, 0, TILE, TILE);
    pen.fillStyle = pen.strokeStyle = "#fff";
    pen.lineCap = "round";
    LININGS[name](pen);
    return canvas;
}
