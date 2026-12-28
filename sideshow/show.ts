import { PAGES, renderPages } from "./pages.ts";

const HOLD = 2200;
const SETTLE = 160;

export function show(root: HTMLElement): void {
  root.innerHTML = renderPages();
  const pages = Array.from(root.querySelectorAll<HTMLElement>(".page"));
  const status = document.querySelector<HTMLElement>("[data-status]");
  const play = document.querySelector<HTMLButtonElement>("[data-play]");
  const previous = document.querySelector<HTMLButtonElement>("[data-previous]");
  const next = document.querySelector<HTMLButtonElement>("[data-next]");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const params = new URLSearchParams(location.search);
  let current = 0;
  let playing = false;
  let holdTimer: ReturnType<typeof setTimeout> | undefined;
  let settleTimer: ReturnType<typeof setTimeout> | undefined;

  function update(): void {
    current = Math.max(0, Math.min(pages.length - 1, Math.round(root.scrollTop / root.clientHeight)));
    const visible = current % PAGES.length;
    pages.forEach((page, index) => {
      if (index === current) page.setAttribute("data-active", "true");
      else page.removeAttribute("data-active");
      if (index < PAGES.length) {
        if (index === current) page.setAttribute("aria-current", "true");
        else page.removeAttribute("aria-current");
      }
    });
    if (status) status.textContent = `${String(visible + 1).padStart(2, "0")} / ${String(PAGES.length).padStart(2, "0")} · ${PAGES[visible].title}`;
  }

  function schedule(): void {
    clearTimeout(holdTimer);
    if (!playing || document.hidden) return;
    holdTimer = setTimeout(() => go(current + 1), HOLD);
  }

  function settled(): void {
    update();
    // The closing patches are identical to the opening ones. Reset only after that page has settled.
    if (current === PAGES.length) root.scrollTo({ top: 0, behavior: "auto" });
    schedule();
  }

  function go(index: number, smooth = true): void {
    clearTimeout(holdTimer);
    const target = Math.max(0, Math.min(pages.length - 1, index));
    root.scrollTo({ top: target * root.clientHeight, behavior: smooth && !reduced.matches ? "smooth" : "auto" });
    if (target === current) schedule();
  }

  function setPlaying(value: boolean): void {
    playing = value;
    if (play) {
      play.textContent = playing ? "Pause" : "Play";
      play.setAttribute("aria-pressed", String(playing));
      play.setAttribute("aria-label", playing ? "Pause automatic playback" : "Start automatic playback");
    }
    if (playing) schedule();
    else clearTimeout(holdTimer);
  }

  root.addEventListener("scroll", () => {
    update();
    clearTimeout(settleTimer);
    settleTimer = setTimeout(settled, SETTLE);
  }, { passive: true });
  // A reader's gesture always wins over the reel; only the Play button starts it again.
  root.addEventListener("wheel", () => setPlaying(false), { passive: true });
  root.addEventListener("touchstart", () => setPlaying(false), { passive: true });
  root.addEventListener("pointerdown", () => setPlaying(false), { passive: true });
  root.addEventListener("keydown", (event) => {
    const moves: Record<string, () => void> = {
      ArrowDown: () => go(current + 1), PageDown: () => go(current + 1), " ": () => go(current + 1),
      ArrowUp: () => go(current - 1), PageUp: () => go(current - 1),
      Home: () => go(0), End: () => go(PAGES.length - 1),
    };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    setPlaying(false);
    move();
  });
  previous?.addEventListener("click", () => { setPlaying(false); go(current - 1); });
  next?.addEventListener("click", () => { setPlaying(false); go(current + 1); });
  play?.addEventListener("click", () => setPlaying(!playing));
  document.addEventListener("visibilitychange", schedule);
  reduced.addEventListener("change", () => { if (reduced.matches) setPlaying(false); });

  const requested = PAGES.findIndex((page) => page.slug === params.get("page"));
  if (requested >= 0) go(requested, false);
  update();
  setPlaying(!reduced.matches && !params.has("still") && requested < 0);
}
