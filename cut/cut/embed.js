// Cut on delineate's own page, in the place its still holds. Nothing of it is loaded until the reader presses Play, and
// when it is closed nothing of it is left running.
import { bar, wakes } from "./bar.js?316b76f7";
import { paper } from "./film/film.js?316b76f7";
import { Show, anew } from "./film/show.js?316b76f7";
/** Puts the film into `stage` and plays it, with its score where there is a `context` made in the reader's click. */
export async function embed(stage, { context, closed }) {
    const root = new URL("./", import.meta.url).href;
    if (!document.querySelector("link[data-cut]")) {
        const link = Object.assign(document.createElement("link"), { rel: "stylesheet", href: `${root}bar.css` });
        link.dataset.cut = "";
        await new Promise((done) => {
            link.onload = link.onerror = done;
            document.head.append(link);
        });
    }
    const film = Object.assign(document.createElement("div"), { className: "cut-film" });
    const canvas = document.createElement("canvas");
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", "Cut, a film of twenty seconds");
    film.append(canvas);
    stage.append(film);
    const close = Object.assign(document.createElement("button"), { type: "button", textContent: "Close" });
    let hand = null;
    const tell = (look) => {
        film.classList.toggle("is-playing", look.playing);
        film.classList.toggle("is-paper", paper(look.frame));
        hand?.show(look);
    };
    let show;
    try {
        show = new Show(canvas, { root, tell });
    }
    catch (e) {
        film.remove();
        throw e;
    }
    hand = bar(() => show, () => void show.play(), [close]);
    film.append(hand.element);
    const sleep = wakes(film);
    const end = () => {
        removeEventListener("keydown", key);
        sleep();
        show.close();
        film.remove();
        closed();
    };
    const key = (e) => {
        if (e.key === "Escape")
            end();
        else if (film.contains(document.activeElement) && !(e.key === " " && document.activeElement instanceof HTMLButtonElement) && hand.press(e.key))
            e.preventDefault();
    };
    addEventListener("keydown", key);
    close.addEventListener("click", end);
    canvas.addEventListener("click", () => hand.press("k"));
    Object.assign(film, { show });
    if (context)
        show.hear(true, context);
    try {
        await show.play();
    }
    catch (e) {
        end();
        void anew(root);
        throw e;
    }
    film.querySelector("button")?.focus({ preventScroll: true });
}
