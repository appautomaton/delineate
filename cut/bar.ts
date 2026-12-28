// What the reader holds the film by: play, sound, and the film's length as a thread, red as far as it has run. It goes away while the film plays and nobody moves.

import { FPS, FRAMES } from "./film/score.ts";
import type { Look, Show } from "./film/show.ts";

export type Bar = { element: HTMLElement; show: (look: Look) => void; press: (key: string) => boolean; close: () => void };

const button = (label: string, press: () => void) => {
  const b = Object.assign(document.createElement("button"), { type: "button", textContent: label });
  b.addEventListener("click", press);
  return b;
};
const clock = (frame: number) => `0:${String(Math.floor(frame / FPS)).padStart(2, "0")}`;

/** `begin` starts the film, or starts it again; `more` is what stands at the right end. */
export function bar(film: () => Show, begin: () => void, more: HTMLElement[] = []): Bar {
  const element = Object.assign(document.createElement("div"), { className: "cut-bar" });
  let waits = false;
  // While the film is being made there is nothing to pause: it begins by itself as soon as it can.
  const play = button("Play", () => !waits && (film().playing ? film().pause() : begin()));
  const sound = button("Sound", () => film().hear(!film().sound));
  const thread = Object.assign(document.createElement("div"), { className: "cut-thread", tabIndex: 0 });
  thread.setAttribute("role", "slider");
  thread.setAttribute("aria-label", "Place in the film");
  thread.setAttribute("aria-valuemin", "0");
  thread.setAttribute("aria-valuemax", String(FRAMES / FPS));
  thread.append(document.createElement("i"));
  element.append(play, sound, thread, ...more);

  let held = false;
  const to = (e: PointerEvent, still: boolean) => {
    const { left, width } = thread.getBoundingClientRect();
    film().seek(Math.min(FRAMES - 1, Math.max(0, Math.floor(((e.clientX - left) / width) * FRAMES))), still);
  };
  thread.addEventListener("pointerdown", (e) => {
    held = true;
    thread.setPointerCapture(e.pointerId);
    to(e, true);
  });
  thread.addEventListener("pointermove", (e) => held && to(e, true));
  for (const end of ["pointerup", "pointercancel"] as const)
    thread.addEventListener(end, (e) => {
      if (held) to(e, false);
      held = false;
    });

  const press = (key: string): boolean => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[key];
    if (step) {
      if (film().playing) film().pause();
      film().seek(film().frame + step);
    } else if (key === " " || key === "k") play.click();
    else if (key === "m") sound.click();
    else return false;
    return true;
  };

  return {
    element, press,
    show({ frame, playing, sound: on, waiting, made }) {
      waits = waiting;
      play.textContent = waiting ? "Loading" : playing ? "Pause" : "Play";
      thread.style.setProperty("--made", String(waiting ? made : 0));
      sound.setAttribute("aria-pressed", String(on));
      sound.textContent = on ? "Sound on" : "Sound off";
      element.classList.toggle("is-waiting", waiting);
      thread.style.setProperty("--run", String(frame / (FRAMES - 1)));
      if (!playing || frame % FPS === 0) {
        thread.setAttribute("aria-valuenow", String(Math.floor(frame / FPS)));
        thread.setAttribute("aria-valuetext", clock(frame));
      }
    },
    close: () => element.remove(),
  };
}

/** Marks `on` as awake while the reader moves over it, and for two seconds after. */
export function wakes(on: HTMLElement): () => void {
  let last: ReturnType<typeof setTimeout> | undefined;
  const wake = () => {
    on.classList.add("is-awake");
    clearTimeout(last);
    last = setTimeout(() => on.classList.remove("is-awake"), 2000);
  };
  for (const e of ["pointermove", "pointerdown", "keydown"]) on.addEventListener(e, wake);
  wake();
  return () => clearTimeout(last);
}
