// Compact 4-tile asymmetric bento preview card for Cabinet on delineate's landing page.
// Mounts four contrasting live specimens inside one quiet tray wearing delineate's --paper
// and --ink tokens, runs at calm 24 fps when visible, sleeps at 0 fps off-screen, and opens
// cabinet/ on click.

import { CabinetScheduler } from "./scheduler.ts";
import { blueprintSpecimen } from "./specimens/blueprint.ts";
import { daylightBlindsSpecimen } from "./specimens/daylight-blinds.ts";
import { ditherConsoleSpecimen } from "./specimens/dither-console.ts";
import { SPECIMENS } from "./specimens/index.ts";
import { splitFlapSpecimen } from "./specimens/split-flap.ts";
import type { LightMode, SoundBus, SpecimenInstance, SpecimenSpec } from "./types.ts";

const SILENT_AUDIO: SoundBus = {
  isEnabled: () => false,
  setEnabled: async () => {},
  playChime: () => {},
  playTick: () => {},
  playFlap: () => {},
  playPaper: () => {},
  setRadio: () => {},
  stopRadio: () => {},
};

const PREVIEW_SLOTS: ReadonlyArray<{ spec: SpecimenSpec; cls: string }> = [
  { spec: blueprintSpecimen, cls: "cc-a" },
  { spec: ditherConsoleSpecimen, cls: "cc-b" },
  { spec: daylightBlindsSpecimen, cls: "cc-c" },
  { spec: splitFlapSpecimen, cls: "cc-d" },
];

export function mountCard(host: HTMLElement): { destroy(): void } {
  const reducedMotion =
    typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const readTheme = (): LightMode =>
    document.documentElement.dataset.theme === "night" ? "night" : "day";

  let light: LightMode = readTheme();
  const scheduler = new CabinetScheduler();
  scheduler.setPausedAll(true);

  const tray = document.createElement("div");
  tray.className = "cc-tray";
  tray.dataset.light = light;

  const grid = document.createElement("div");
  grid.className = "cc-grid";

  const foot = document.createElement("div");
  foot.className = "cc-foot";
  foot.innerHTML = `
    <span class="cc-meta">${String(SPECIMENS.length).padStart(2, "0")} live studies · paper · hardware · optics · typography · atmosphere</span>
    <span class="cc-cta">Open wall <span class="cc-arrow" aria-hidden="true">→</span></span>
  `;

  tray.append(grid, foot);
  host.replaceChildren(tray);

  const instances: Array<{ id: string; inst: SpecimenInstance; ro: ResizeObserver }> = [];

  for (const { spec, cls } of PREVIEW_SLOTS) {
    const cell = document.createElement("div");
    cell.className = `cc-cell ${cls}`;
    const bar = document.createElement("div");
    bar.className = "cc-bar";
    bar.innerHTML = `<span class="cc-bar-num">${spec.index}</span><span class="cc-bar-title">${spec.title}</span>`;
    const stage = document.createElement("div");
    stage.className = "cc-stage";
    cell.append(bar, stage);
    grid.append(cell);

    const rect = stage.getBoundingClientRect();
    const w = Math.max(160, rect.width || 280);
    const h = Math.max(110, rect.height || 164);
    const id = `card-${spec.slug}`;

    const inst = spec.mount(stage, {
      width: w,
      height: h,
      light,
      focused: false,
      compact: true,
      reducedMotion,
      soundEnabled: () => false,
      audio: SILENT_AUDIO,
      wake: () => scheduler.wake(id),
    });

    if (inst.step) {
      scheduler.register(id, 24, inst.step, true);
    }

    const ro = new ResizeObserver((entries) => {
      const box = entries[0]?.contentRect;
      if (!box || box.width < 10 || box.height < 10) return;
      inst.resize?.(box.width, box.height);
      scheduler.wake(id);
    });
    ro.observe(stage);
    instances.push({ id, inst, ro });
  }

  // Strict off-screen 0 fps sleep for the landing card
  const io = new IntersectionObserver(
    ([entry]) => {
      scheduler.setPausedAll(!entry.isIntersecting);
    },
    { rootMargin: "80px 0px" },
  );
  io.observe(tray);

  // Sync with delineate's page-wide Day/Night toggle
  const mo = new MutationObserver(() => {
    const next = readTheme();
    if (next === light) return;
    light = next;
    tray.dataset.light = light;
    for (const item of instances) {
      item.inst.setLight?.(light);
      scheduler.wake(item.id);
    }
  });
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  return {
    destroy() {
      io.disconnect();
      mo.disconnect();
      for (const item of instances) {
        item.ro.disconnect();
        item.inst.destroy();
      }
      scheduler.destroy();
      host.replaceChildren();
    },
  };
}
