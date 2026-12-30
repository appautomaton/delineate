// Weight and serif as a field: one letter at thirty-five places, six of them drawn, and a ring that goes among them while the
// same letter, large, is whatever the font makes of that place.
import { DRAWN } from "./letters.js?316b76f7";
import { calm, choose, clamp, mix, need, perform, wake } from "./plate.js?316b76f7";
const [WEIGHTS, SERIFS] = [[100, 200, 300, 400, 500, 600, 700], [0, 25, 50, 75, 100]];
const LINGER = 2.4;
export function space(host) {
    const one = need(host, "[data-one]"), field = need(host, "[data-field]"), said = need(host, "output"), pick = need(host, "[data-pick]");
    const cells = SERIFS.flatMap((SERF) => WEIGHTS.map((wght) => {
        const cell = document.createElement("span");
        cell.style.fontVariationSettings = `"wght" ${wght}, "SERF" ${SERF}`;
        cell.classList.toggle("drawn", [100, 400, 700].includes(wght) && SERF % 100 === 0);
        return cell;
    }));
    const ring = Object.assign(document.createElement("b"), { className: "ring" });
    // Where a place in the axes lies in the field, as shares of it: the middles of its cells.
    const [col, row] = [1 / WEIGHTS.length, 1 / SERIFS.length];
    const spot = (u, v) => [col / 2 + u * (1 - col), row / 2 + v * (1 - row)];
    let [u, v, gu, gv] = [0.5, 0, 0.5, 0]; // where the ring is and where it is going, each from 0 to 1
    let [t, hand, quiet] = [0, false, 0];
    const put = () => {
        const [x, y] = spot(u, v), [wght, SERF] = [Math.round(mix(100, 700, u)), Math.round(v * 100)];
        ring.style.left = `${(x * 100).toFixed(2)}%`;
        ring.style.top = `${(y * 100).toFixed(2)}%`;
        one.style.fontVariationSettings = `"wght" ${wght}, "SERF" ${SERF}, "GRAD" 0`;
        said.textContent = `"wght" ${wght}, "SERF" ${SERF}`;
    };
    choose(pick, [...pick.dataset.pick], (letter) => {
        one.textContent = letter;
        for (const cell of cells)
            cell.textContent = letter;
        field.replaceChildren(...cells, ...DRAWN[letter].map(([wght, SERF]) => {
            const dot = document.createElement("u"), [x, y] = spot((wght - 100) / 600, SERF / 100);
            Object.assign(dot.style, { left: `${x * 100}%`, top: `${y * 100}%` });
            return dot;
        }), ring);
    })("a");
    put();
    const point = (e) => {
        const o = field.getBoundingClientRect();
        gu = clamp(((e.clientX - o.left) / o.width - col / 2) / (1 - col));
        gv = clamp(((e.clientY - o.top) / o.height - row / 2) / (1 - row));
        hand = true;
        wake();
    };
    for (const type of ["pointermove", "pointerdown"])
        field.addEventListener(type, point);
    for (const type of ["pointerleave", "pointercancel"])
        field.addEventListener(type, () => {
            [hand, quiet] = [false, LINGER];
            wake();
        });
    perform({
        host,
        step(dt, front) {
            if (!hand) {
                if (quiet > 0)
                    quiet -= dt;
                else if (front) {
                    t += dt;
                    // Through every corner in time, and never the same way twice in a row.
                    [gu, gv] = [0.5 - 0.5 * Math.cos(t * 0.9 + Math.PI / 2), 0.5 - 0.5 * Math.cos(t * 0.62)];
                }
                else
                    return false;
            }
            const k = 1 - Math.exp(-dt * (hand ? 12 : 4)), far = Math.hypot(gu - u, gv - v);
            u += (gu - u) * k;
            v += (gv - v) * k;
            if (far > 0.0005)
                put();
            return !calm || far > 0.0005;
        },
    });
}
