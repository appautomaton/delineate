// Every character of Renocrypt in a case, going from the sans over the slab to the serif where a hand, or a wave, goes over them.
import { calm, clamp, mix, need, perform, wake } from "./plate.js?316b76f7";
const LINGER = 2;
/** How far the wave reaches, in cells, and how many it goes in a second. */
const REACH = 3.4;
const PACE = 7;
/** Where the axis comes to the serif. The slab is halfway. */
const SERIF = 200;
export function sorts(host) {
    const box = need(host, "[data-case]"), said = need(host, "output");
    const cells = [...box.children].map((el) => ({ el: el, x: 0, y: 0, v: 0, put: -1 }));
    let [cell, right, foot] = [1, 1, 1];
    const lay = () => {
        const from = box.getBoundingClientRect();
        cell = cells[0].el.offsetWidth || 1;
        for (const c of cells) {
            const o = c.el.getBoundingClientRect();
            [c.x, c.y] = [(o.left + o.right) / 2 - from.left, (o.top + o.bottom) / 2 - from.top];
        }
        [right, foot] = [from.width, from.height];
        wake();
    };
    new ResizeObserver(lay).observe(box);
    let [x, y, hand, quiet, far, most] = [0, 0, false, 0, 0, -1];
    box.addEventListener("pointermove", (e) => {
        const o = box.getBoundingClientRect();
        [x, y, hand] = [e.clientX - o.left, e.clientY - o.top, true];
        wake();
    });
    for (const type of ["pointerleave", "pointercancel"])
        box.addEventListener(type, () => {
            [hand, quiet] = [false, LINGER];
            wake();
        });
    const put = (c) => {
        const v = Math.round(c.v * 40) / 40; // in forty steps, so the browser may keep the shapes it has made
        if (v === c.put)
            return;
        c.put = v;
        c.el.style.fontVariationSettings = `"wght" ${Math.round(mix(300, 800, v))}, "SERF" ${Math.round(v * SERIF)}, "opsz" 48`;
    };
    if (calm)
        cells.forEach((c, i) => ((c.v = i / (cells.length - 1)), put(c)));
    perform({
        host,
        step(dt, front) {
            if (calm && !hand)
                return false;
            const reach = REACH * cell;
            if (!hand) {
                if (quiet > 0)
                    quiet -= dt;
                else if (front)
                    far = far > right + foot + 2 * reach ? -reach : far + PACE * cell * dt;
            }
            let [moving, top] = [false, 0];
            for (const c of cells) {
                const d = hand ? Math.hypot(c.x - x, c.y - y) : quiet > 0 ? Infinity : Math.abs(c.x + c.y - far) * 0.7;
                const goal = d < reach ? (1 + Math.cos((Math.PI * d) / reach)) / 2 : 0, gap = goal - c.v;
                if (Math.abs(gap) < 0.003)
                    c.v = goal;
                else {
                    c.v = clamp(c.v + gap * (1 - Math.exp(-dt * (gap > 0 ? 12 : 4))));
                    moving = true;
                }
                top = Math.max(top, c.v);
                put(c);
            }
            const now = Math.round(top * 20) * (SERIF / 20);
            if (now !== most)
                said.textContent = `"SERF" ${(most = now)}`;
            return moving || front;
        },
    });
}
