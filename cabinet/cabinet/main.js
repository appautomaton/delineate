// The page: the openings cut into it, the light, and coming closer.
import { Cabinet } from "./cabinet.js?316b76f7";
import { THINGS } from "./things/index.js?316b76f7";
const root = document.documentElement;
const sheet = document.querySelector("[data-sheet]");
const lightButton = document.querySelector("[data-light]");
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const places = THINGS.map((spec) => {
    const figure = document.createElement("figure");
    figure.className = "thing";
    figure.style.setProperty("--at", spec.slug);
    figure.innerHTML = `<div class="opening" role="button" tabindex="0" style="--lining:${spec.lining.paper}"><canvas></canvas></div>
    <figcaption><a href="?look=${spec.slug}">${spec.name}</a> <span>${spec.verb}</span></figcaption>`;
    const el = figure.querySelector(".opening");
    el.setAttribute("aria-label", `${spec.name}. ${spec.says}`);
    sheet.append(figure);
    return { spec, el, canvas: figure.querySelector("canvas"), figure, link: figure.querySelector("a") };
});
// The reader stands before the middle of the sheet, so each opening is seen from its own side, as openings in a wall
// are. On a page that scrolls it is the middle of the screen they stand before, whichever opening is there.
const cabinet = new Cabinet(places, (el, near) => {
    const tall = innerWidth <= 1088;
    const x = innerWidth / 2 - el.offsetLeft, foot = el.offsetTop + el.offsetHeight;
    const y = tall ? el.offsetHeight * 0.66 : foot - Math.max(innerHeight, 608) * 0.46, far = Math.max(1000, innerWidth * 1.25);
    if (!near)
        return { x, y, far };
    // Coming closer, they come before it.
    const [w, h] = [el.offsetWidth, el.offsetHeight];
    return { x: w / 2 + (x - w / 2) * 0.35, y: h * 0.62 + (y - h * 0.62) * 0.35, far: far * 0.8 };
});
const back = document.createElement("button");
back.className = "back";
back.type = "button";
back.textContent = "Step back";
document.body.append(back);
let near = null;
const place = (slug) => places.find(({ spec }) => spec.slug === slug) ?? null;
/** Brings the sheet nearer until one opening fills the window, or puts it back. */
function look(to, now = false) {
    if (near && near !== to) {
        near.figure.classList.remove("is-near");
        const was = near.el;
        // It keeps its sharpness until the sheet is back in its place.
        setTimeout(() => near?.el !== was && cabinet.approach(was, 1), now || calm ? 0 : 760);
    }
    near = to;
    root.classList.toggle("is-near", !!to);
    back.tabIndex = to ? 0 : -1;
    if (now)
        sheet.style.transition = "none";
    if (!to)
        sheet.style.transform = "";
    else {
        to.figure.classList.add("is-near");
        const { offsetLeft: x, offsetTop: y, offsetWidth: w, offsetHeight: h } = to.figure;
        const [vw, vh] = [innerWidth, innerHeight], rim = Math.min(vw, vh) * 0.035;
        // The strand is far taller than any window: come close enough to see its stones, at its lower end.
        const fits = Math.min((vw - rim * 2) / w, (vh - rim * 2) / h), k = Math.max(fits, Math.min((vw - rim * 2) / w, h > w * 2.4 ? 2 : 0));
        const left = (vw - w * k) / 2, top = h * k > vh ? vh - rim - h * k : (vh - h * k) / 2;
        sheet.style.transform = `translate(${left - x * k}px, ${top - y * k + scrollY}px) scale(${k})`;
        cabinet.approach(to.el, Math.max(1, k));
    }
    if (now)
        requestAnimationFrame(() => (sheet.style.transition = ""));
}
for (const p of places) {
    p.link.addEventListener("click", (e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey)
            return;
        e.preventDefault();
        if (near === p)
            return stepBack();
        history.pushState({ look: p.spec.slug }, "", `?look=${p.spec.slug}`);
        look(p);
        p.el.focus({ preventScroll: true });
    });
}
function stepBack() {
    const { link } = near ?? {};
    if (history.state?.look)
        history.back();
    else {
        history.replaceState(null, "", location.pathname);
        look(null);
    }
    link?.focus({ preventScroll: true });
}
back.addEventListener("click", stepBack);
addEventListener("popstate", () => look(place(new URLSearchParams(location.search).get("look"))));
addEventListener("keydown", (e) => {
    if (e.key === "Escape" && near)
        stepBack();
});
// Pressing the paper round an opening steps back too.
sheet.addEventListener("click", (e) => {
    if (near && !near.figure.contains(e.target))
        stepBack();
});
addEventListener("resize", () => near && look(near, true));
const showLight = () => (lightButton.textContent = root.dataset.theme === "night" ? "Day" : "Night");
lightButton.addEventListener("click", () => {
    const next = root.dataset.theme === "night" ? "day" : "night";
    const turn = () => {
        root.dataset.theme = next; // the cabinet watches for this and paints itself anew
        showLight();
    };
    try {
        localStorage.setItem("delineate-theme", next);
    }
    catch { }
    if (!calm && "startViewTransition" in document)
        document.startViewTransition(turn);
    else
        turn();
});
showLight();
look(place(new URLSearchParams(location.search).get("look")), true);
// Where the things cannot be made, each opening shows a still of its own.
const still = () => {
    for (const { spec, el } of places) {
        el.setAttribute("role", "img");
        el.removeAttribute("tabindex");
        const image = new Image();
        image.alt = "";
        image.onload = () => el.append(image);
        image.src = new URL(`./still/${spec.slug}-${root.dataset.theme}.webp`, import.meta.url).href;
    }
};
cabinet.open().then(() => root.classList.add("is-ready"), (error) => {
    console.warn(error);
    still();
});
// For measuring, and for the stills the site keeps of each opening (site/raster.ts).
Object.assign(window, { __cabinet: cabinet });
