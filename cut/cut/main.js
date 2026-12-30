// Cut on a page of its own: the film, as large as the window lets it be.
//
//   ?frame=<0..479>   stands on that frame
//   ?bare             the picture alone, for stills
import { bar, wakes } from "./bar.js?316b76f7";
import { paper } from "./film/film.js?316b76f7";
import { Show, anew } from "./film/show.js?316b76f7";
/** The frame the film rests on where it does not begin by itself: the street of windows. */
const REST = 141;
const root = new URL("./", import.meta.url).href;
const asked = new URLSearchParams(location.search);
const film = document.querySelector("[data-film]");
const canvas = film.querySelector("canvas");
const still = asked.has("frame");
const bare = asked.has("bare");
if (bare)
    film.classList.add("is-bare");
const waits = still || matchMedia("(prefers-reduced-motion: reduce)").matches;
let started = false;
function begin(show) {
    // From the still it rests on, the film begins at its beginning.
    if (waits && !still && !started)
        show.seek(0);
    started = true;
    show.play().then(() => sessionStorage.removeItem(TRIED), again);
}
/** The film did not come. Most often a file of an older release is still kept beside the new ones, so they are all fetched
    anew, once; after that there is its still. */
const TRIED = "delineate-cut-again";
async function again(why) {
    console.warn(why);
    if (sessionStorage.getItem(TRIED))
        return film.classList.add("is-still");
    sessionStorage.setItem(TRIED, "1");
    await fetch(location.href, { cache: "reload" }).catch(() => { });
    await anew(root);
    location.reload();
}
try {
    let hand = null;
    const tell = (look) => {
        film.classList.toggle("is-playing", look.playing);
        film.classList.toggle("is-paper", paper(look.frame));
        hand?.show(look);
    };
    const show = new Show(canvas, { root, frame: still ? Number(asked.get("frame")) || 0 : waits ? REST : 0, tell });
    Object.assign(window, { __cut: show });
    if (!bare) {
        hand = bar(() => show, () => begin(show), [...film.querySelectorAll("[data-more] > *")]);
        film.append(hand.element);
        hand.show({ frame: show.frame, playing: false, sound: false, waiting: false, made: 0 });
        wakes(film);
        canvas.addEventListener("click", () => hand.press("k"));
        addEventListener("keydown", (e) => {
            if (e.metaKey || e.ctrlKey || e.altKey || (e.key === " " && e.target.closest?.("button, a")))
                return;
            if (e.key === "f")
                void (document.fullscreenElement ? document.exitFullscreen() : film.requestFullscreen?.());
            else if (!hand.press(e.key))
                return;
            e.preventDefault();
        });
    }
    if (!waits)
        begin(show);
}
catch (e) {
    // Without WebGL2 the film cannot be drawn. One picture of it can still be shown.
    console.warn(e);
    film.classList.add("is-still");
}
