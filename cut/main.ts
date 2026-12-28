// Cut on a page of its own: the film, as large as the window lets it be.
//
//   ?frame=<0..479>   stands on that frame
//   ?bare             the picture alone, for stills

import { bar, wakes } from "./bar.ts";
import { paper } from "./film/film.ts";
import { type Look, Show } from "./film/show.ts";

/** The frame the film rests on where it does not begin by itself: the street of windows. */
const REST = 141;
const root = new URL("./", import.meta.url).href;
const asked = new URLSearchParams(location.search);
const film = document.querySelector<HTMLElement>("[data-film]")!;
const canvas = film.querySelector("canvas")!;
const still = asked.has("frame");
const bare = asked.has("bare");
if (bare) film.classList.add("is-bare");
const waits = still || matchMedia("(prefers-reduced-motion: reduce)").matches;

let started = false;
function begin(show: Show): void {
  // From the still it rests on, the film begins at its beginning.
  if (waits && !still && !started) show.seek(0);
  started = true;
  void show.play();
}
try {
  let hand: ReturnType<typeof bar> | null = null;
  const tell = (look: Look) => {
    film.classList.toggle("is-playing", look.playing);
    film.classList.toggle("is-paper", paper(look.frame));
    hand?.show(look);
  };
  const show = new Show(canvas, { root, frame: still ? Number(asked.get("frame")) || 0 : waits ? REST : 0, tell });
  Object.assign(window, { __cut: show });
  if (!bare) {
    hand = bar(() => show, () => begin(show), [...film.querySelectorAll<HTMLElement>("[data-more] > *")]);
    film.append(hand.element);
    hand.show({ frame: show.frame, playing: false, sound: false, waiting: false });
    wakes(film);
    canvas.addEventListener("click", () => (show.playing ? show.pause() : begin(show)));
    addEventListener("keydown", (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || (e.key === " " && (e.target as Element).closest?.("button, a"))) return;
      if (e.key === "f") void (document.fullscreenElement ? document.exitFullscreen() : film.requestFullscreen?.());
      else if (!hand!.press(e.key)) return;
      e.preventDefault();
    });
  }
  if (!waits) begin(show);
} catch (e) {
  // Without WebGL2 the film cannot be drawn. One picture of it can still be shown.
  console.warn(e);
  film.classList.add("is-still");
}
