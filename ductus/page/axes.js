// The plates that are one move along an axis: the font does all of it, and what is written under each is the setting itself.
import { mix, need, slide } from "./plate.js?316b76f7";
const set = (el, axes) => {
    const words = Object.entries(axes).map(([tag, v]) => `"${tag}" ${Math.round(v)}`).join(", ");
    el.style.fontVariationSettings = words;
    return words;
};
export function serif(host) {
    const text = need(host, "[data-text]");
    slide(host, { seconds: 3.4, at: (p) => set(text, { wght: mix(300, 700, p), SERF: p * 100 }) });
}
export function hand(host) {
    const text = need(host, "[data-text]");
    slide(host, { seconds: 3.4, at: (p) => set(text, { wght: mix(360, 460, p), SERF: p * 100 }) });
}
/** One line goes to black as the other goes to a hairline. */
export function weight(host) {
    const [first, last] = need(host, "[data-text]").querySelectorAll("span");
    slide(host, {
        seconds: 3.6,
        at(p) {
            set(first, { wght: mix(100, 900, p), opsz: 120 });
            set(last, { wght: mix(900, 100, p), opsz: 120 });
            return `"wght" ${Math.round(mix(100, 900, p))}`;
        },
    });
}
/** The size goes evenly to the eye, each step the same share larger. */
export function size(host) {
    const [large, small] = ["[data-enlarged]", "[data-true]"].map((which) => [...host.querySelectorAll(which)]);
    // As large as the word may stand at its true size: 96 px, or what a phone has room for.
    const most = Math.min(96, Math.floor(small[0].clientWidth / 4.3 / 8) * 8), rail = need(host, "[data-rail]");
    rail.dataset.ends = `16 px, ${most} px`;
    slide(host, {
        start: 1,
        seconds: 3.8,
        at(p) {
            const px = 16 * (most / 16) ** p;
            for (const el of large)
                el.style.fontVariationSettings = `"opsz" ${px.toFixed(1)}`;
            for (const el of small)
                el.style.fontSize = `${px.toFixed(1)}px`;
            return `font-size: ${Math.round(px)}px`;
        },
    });
}
export function grade(host) {
    const [heavier, darker] = [need(host, "[data-weight]"), need(host, "[data-grade]")], names = [heavier, darker].map((el) => el.previousElementSibling);
    slide(host, {
        seconds: 3,
        start: 0.5,
        at(p) {
            const [wght, GRAD] = [mix(300, 700, p), mix(-100, 100, p)];
            names[0].textContent = `Weight ${Math.round(wght)}`;
            names[1].textContent = `Grade ${Math.round(GRAD)}`.replace("-", "−");
            set(heavier, { wght, GRAD: 0 });
            return set(darker, { wght: 400, GRAD });
        },
    });
}
/** The plate is cut across, as the card on delineate's page is: roman to the right of the edge, italic to the left of it. */
export function cut(host) {
    const box = need(host, ".cut"), [roman, italic] = [need(host, "[data-roman]"), need(host, "[data-italic]")];
    const LEAN = Math.tan((10 * Math.PI) / 180);
    slide(host, {
        seconds: 3.2,
        start: 0.5,
        at(p) {
            const { clientWidth: w, clientHeight: h } = box, lean = (LEAN * h) / 2, x = mix(-lean - 1, w + lean + 1, p);
            const [top, foot] = [`${(x + lean).toFixed(1)}px 0`, `${(x - lean).toFixed(1)}px 100%`];
            italic.style.clipPath = `polygon(-9999px 0, ${top}, ${foot}, -9999px 100%)`;
            roman.style.clipPath = `polygon(9999px 0, ${top}, ${foot}, 9999px 100%)`;
            return `font-style: ${p < 0.5 ? "normal" : "italic"}`;
        },
    });
}
