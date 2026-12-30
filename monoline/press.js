// The press: marks put on a canvas, at a given moment of their growing.
//
// The moment is `front`, how far the lines have travelled. A line is drawn as far as the front has come
// along it; a shape opens about its origin once the front has reached it. Nothing here keeps any state,
// so a moment is always the same picture, and taking a card back is growing it backwards.
const paths = new WeakMap();
const pathOf = (m) => {
    let p = paths.get(m);
    if (!p)
        paths.set(m, (p = new Path2D(m.d)));
    return p;
};
/** Leaves a bud quickly and comes to rest slowly, and never passes its place. */
const open = (k) => 1 - (1 - k) ** 3;
/** Sets out slowly and lands slowly, as a petal comes down. */
const fall = (k) => k * k * (3 - 2 * k);
export function press(c, marks, front = Infinity) {
    c.lineJoin = "round";
    for (const m of marks) {
        if (front <= m.at)
            continue;
        c.globalAlpha = m.alpha ?? 1;
        if (m.kind === "run") {
            c.beginPath();
            m.way.trace(c, m.u0, Math.min(m.u1, m.u0 + (front - m.at) * m.rate), m.off);
            if (m.cased) {
                c.lineCap = "butt";
                c.strokeStyle = m.cased;
                c.lineWidth = m.width + m.casing * 2;
                c.stroke();
            }
            c.lineCap = m.flat ? "butt" : "round";
            c.strokeStyle = m.color;
            c.lineWidth = m.width;
            c.stroke();
            continue;
        }
        const k = Math.min(1, (front - m.at) / m.span), path = pathOf(m), moved = k < 1 || m.clip;
        if (moved) {
            c.save();
            if (m.clip)
                c.clip(new Path2D(m.clip));
            if (k < 1) {
                const [x, y] = m.origin, s = m.from ? fall(k) : open(k), size = m.from ? Math.min(1, k * 5) : s;
                c.translate(x + (m.from ? m.from[0] * (1 - s) : 0), y + (m.from ? m.from[1] * (1 - s) : 0));
                c.rotate((m.turn * (1 - s) * Math.PI) / 180);
                c.scale(size, size);
                c.translate(-x, -y);
            }
        }
        if (m.cased) {
            c.strokeStyle = m.cased;
            c.lineWidth = m.casing * 2;
            c.stroke(path);
        }
        if (m.color !== "none") {
            c.fillStyle = m.color;
            c.fill(path);
        }
        if (moved)
            c.restore();
    }
    c.globalAlpha = 1;
}
/** The front at which every mark is as drawn. */
export const finish = (marks) => marks.reduce((t, m) => Math.max(t, m.at + (m.kind === "run" ? (m.u1 - m.u0) / m.rate : m.span)), 0);
