// Features switched on and off, each letter going from where it stood to where it now stands.
import { calm, need, perform, wake } from "./plate.js?316b76f7";
const FEATURES = [["tnum", "Tabular figures"], ["zero", "Dotted zero"], ["case", "Marks for capitals"], ["ss01", "Et ampersand"], ["ss02", "One-storey a"]];
/** How long a switch stays before the next is thrown, and how long the plate waits for a hand that has thrown one, in seconds. */
const EACH = 1.7;
const LINGER = 9;
export function figures(host) {
    const parts = [...host.querySelectorAll("dd, [data-line]")], said = need(host, "output"), row = need(host, "[data-switches]");
    const letters = parts.flatMap((part) => {
        const text = part.textContent;
        part.setAttribute("role", "text");
        part.setAttribute("aria-label", text);
        const own = [...text].map((char) => Object.assign(document.createElement("span"), { textContent: char, ariaHidden: "true" }));
        part.replaceChildren(...own);
        return own;
    });
    const on = new Set();
    const throwOne = (tag) => {
        const from = letters.map((el) => el.getBoundingClientRect().left);
        if (!on.delete(tag))
            on.add(tag);
        const words = [...on].map((t) => `"${t}"`).join(", ") || "normal";
        for (const part of parts)
            part.style.fontFeatureSettings = words;
        said.textContent = `font-feature-settings: ${words}`;
        buttons.forEach((b, i) => b.setAttribute("aria-pressed", String(on.has(FEATURES[i][0]))));
        if (calm)
            return;
        letters.forEach((el, i) => {
            const by = from[i] - el.getBoundingClientRect().left;
            if (Math.abs(by) > 0.2)
                el.animate([{ transform: `translateX(${by}px)` }, { transform: "none" }], { duration: 620, easing: "cubic-bezier(.3, 1.35, .45, 1)" });
        });
    };
    let wait = EACH;
    const buttons = FEATURES.map(([tag, name]) => {
        const b = Object.assign(document.createElement("button"), { type: "button", textContent: name });
        b.setAttribute("aria-pressed", "false");
        b.addEventListener("click", () => {
            wait = LINGER;
            throwOne(tag);
            wake();
        });
        return b;
    });
    row.append(...buttons);
    said.textContent = "font-feature-settings: normal";
    let next = 0;
    perform({
        host,
        step(dt, front) {
            if (!front)
                return false;
            wait -= dt;
            if (wait < 0) {
                throwOne(FEATURES[next % FEATURES.length][0]);
                [next, wait] = [next + 1, EACH];
            }
            return true;
        },
    });
}
