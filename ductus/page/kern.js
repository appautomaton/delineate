// Kerning let in by degrees. The browser sets the words twice, with it and without, and every letter goes from the one place
// to the other; a strip fills what is still to be taken away.
import { mix, need, slide } from "./plate.js?316b76f7";
export function kern(host) {
    const box = need(host, "[data-kern]"), text = box.textContent;
    const chars = [...text].map((char) => Object.assign(document.createElement("span"), { textContent: char }));
    const strips = chars.slice(1).map(() => document.createElement("i"));
    const rule = Object.assign(document.createElement("span"), { className: "rule", textContent: text });
    box.replaceChildren(rule, ...strips, ...chars);
    // Where each letter starts with kerning and without, in ems.
    let [loose, tight] = [[], []];
    const measure = () => {
        const em = parseFloat(getComputedStyle(box).fontSize), from = box.getBoundingClientRect().left, node = rule.firstChild, range = document.createRange();
        const places = (kerning) => {
            rule.style.fontKerning = kerning;
            return chars.map((_, i) => {
                range.setStart(node, i);
                range.setEnd(node, i + 1);
                return (range.getBoundingClientRect().left - from) / em;
            });
        };
        [loose, tight] = [places("none"), places("normal")];
    };
    let at = 0;
    const put = (p) => {
        at = p;
        let [most, pair] = [0, ""];
        const x = chars.map((_, i) => mix(loose[i], tight[i], p));
        chars.forEach((el, i) => (el.style.transform = `translateX(${x[i].toFixed(4)}em)`));
        strips.forEach((el, i) => {
            const cut = loose[i + 1] - loose[i] - (tight[i + 1] - tight[i]), left = cut * (1 - p);
            if (cut > most)
                [most, pair] = [cut, chars[i].textContent + chars[i + 1].textContent];
            el.style.width = `${Math.max(0, left).toFixed(4)}em`;
            el.style.transform = `translateX(${(x[i + 1] - Math.max(0, left)).toFixed(4)}em)`;
        });
        return `${pair} ${-Math.round(most * 1000 * p) || 0}`.replace("-", "−");
    };
    measure();
    slide(host, { seconds: 2.4, at: put });
    document.fonts.ready.then(() => {
        measure();
        put(at);
    });
}
