// The opening: the families' own names, each set in itself. A press goes along the three of them in turn, and the letters
// under it swell and grow their serifs; under a hand they answer the hand.
import { calm, clamp, mix, need, perform, wake } from "./plate.js?316b76f7";
/** What weight each name goes between, and how far its serif's axis runs, where it has one. */
const NAMES = {
    delineate: { light: 100, bold: 700, serif: 100 },
    renocrypt: { light: 100, bold: 900, serif: 200 },
    appautomaton: { light: 300, bold: 700, serif: 0 },
};
/** Letters a second for the press, and how many it goes over from one name to the next. */
const STROLL = 3.4;
const APART = 3;
const LINGER = 2;
export function opening(host) {
    const letters = [];
    let end = 0;
    for (const name of host.querySelectorAll("[data-name]")) {
        for (const line of name.children) {
            const text = line.textContent;
            line.replaceChildren(...[...text].map((char) => {
                const el = Object.assign(document.createElement("span"), { textContent: char });
                letters.push({ el, name: name.dataset.name, place: end++, weight: 0, serif: 0, put: "" });
                return el;
            }));
        }
        end += APART;
    }
    const put = (l) => {
        const { light, bold, serif } = NAMES[l.name];
        const words = `"wght" ${Math.round(mix(light, bold, l.weight))}${serif ? `, "SERF" ${Math.round(l.serif * serif)}` : ""}`;
        if (words !== l.put)
            l.el.style.fontVariationSettings = l.put = words;
    };
    if (calm) {
        // Standing still, a name goes from thin to black as it is read.
        for (const name of Object.keys(NAMES)) {
            const own = letters.filter((l) => l.name === name);
            own.forEach((l, i) => (l.weight = l.serif = i / (own.length - 1)));
        }
        return letters.forEach(put);
    }
    letters.forEach(put);
    let at = -1.5;
    let [x, y, hand, quiet] = [0, 0, false, 0];
    host.addEventListener("pointermove", (e) => {
        [x, y, hand] = [e.clientX, e.clientY, true];
        wake();
    });
    for (const gone of ["pointerleave", "pointercancel"])
        host.addEventListener(gone, () => {
            [hand, quiet] = [false, LINGER];
            wake();
        });
    perform({
        host: need(host, "a").parentElement,
        step(dt, front) {
            let goals;
            if (hand) {
                goals = letters.map(({ el }) => {
                    const o = el.getBoundingClientRect(), wide = o.height * 0.42;
                    const [dx, dy] = [(x - (o.left + o.right) / 2) / wide, Math.max(0, Math.abs(y - (o.top + o.bottom) / 2) / o.height - 0.45) * 3];
                    return Math.exp(-(dx * dx + dy * dy));
                });
            }
            else {
                if (quiet > 0)
                    quiet -= dt;
                else if (front)
                    at = at > end - APART + 1.5 ? -1.5 : at + STROLL * dt;
                goals = letters.map(({ place }) => (quiet > 0 ? 0 : Math.exp(-(((place - at) / 1.25) ** 2))));
            }
            let moving = false;
            letters.forEach((l, i) => {
                // The weight comes at once; the serif comes after it and stays a while.
                const [w, s] = [goals[i] - l.weight, goals[i] - l.serif];
                l.weight = clamp(l.weight + w * (1 - Math.exp(-dt * (w > 0 ? 13 : 5))));
                l.serif = clamp(l.serif + s * (1 - Math.exp(-dt * (s > 0 ? 7 : 2.2))));
                if (Math.abs(w) > 0.004 || Math.abs(s) > 0.004)
                    moving = true;
                put(l);
            });
            return moving || front;
        },
    });
}
