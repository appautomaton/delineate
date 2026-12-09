import { CabinetScheduler } from "./scheduler.ts";
import { CabinetSound } from "./sound.ts";
import { SPECIMENS } from "./specimens/index.ts";
import { MEDIUM_LABELS, type LightMode, type Medium, type SpecimenInstance, type SpecimenSpec } from "./types.ts";

interface MountedCard {
  spec: SpecimenSpec;
  card: HTMLElement;
  stage: HTMLElement;
  instance: SpecimenInstance;
  ro: ResizeObserver;
}

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const wall = document.querySelector<HTMLElement>("[data-wall]")!;
const filtersEl = document.querySelector<HTMLElement>("[data-filters]")!;
const countBadge = document.querySelector<HTMLElement>("[data-count-badge]")!;
const statusEl = document.querySelector<HTMLElement>("[data-status]")!;
const modalEl = document.querySelector<HTMLElement>("[data-modal]")!;
const modalStage = document.querySelector<HTMLElement>("[data-modal-stage]")!;
const modalIdx = document.querySelector<HTMLElement>("[data-modal-idx]")!;
const modalTitle = document.querySelector<HTMLElement>("[data-modal-title]")!;
const modalMed = document.querySelector<HTMLElement>("[data-modal-med]")!;
const modalHint = document.querySelector<HTMLElement>("[data-modal-hint]")!;

const sound = new CabinetSound();
const scheduler = new CabinetScheduler();

let activeLight: LightMode = document.documentElement.dataset.theme === "day" ? "day" : "night";
let activeFilter: Medium | "all" = "all";
let order: SpecimenSpec[] = [...SPECIMENS];
let mirrorTail = false;
const mounted = new Map<string, MountedCard>();
let shimmerCards: HTMLElement[] = [];

// Lightbox state
let openSlug: string | null = null;
let modalInstance: SpecimenInstance | null = null;
let modalRo: ResizeObserver | null = null;
const modalScheduler = new CabinetScheduler();

// Gentle Variant-style auto-drift state (opt-in)
let driftEnabled = false;
let driftPausedUntil = 0;
let driftRaf = 0;
let driftLast = 0;

// World-space synchronized dashed shimmer state (24 fps when active, 0 fps when hidden/reducedMotion)
let shimmerRaf = 0;
let shimmerPos = 0;
let shimmerLast = 0;

function readThemeBtn(): HTMLButtonElement | null {
  return document.querySelector<HTMLButtonElement>('[data-action="theme"]');
}
function readSoundBtn(): HTMLButtonElement | null {
  return document.querySelector<HTMLButtonElement>('[data-action="sound"]');
}
function readDriftBtn(): HTMLButtonElement | null {
  return document.querySelector<HTMLButtonElement>('[data-action="drift"]');
}

function setLight(mode: LightMode, persist = true): void {
  activeLight = mode;
  document.documentElement.dataset.theme = mode;
  if (persist) {
    try {
      localStorage.setItem("delineate-theme", mode);
    } catch {}
  }
  const btn = readThemeBtn();
  if (btn) btn.textContent = mode === "night" ? "Day" : "Night";
  for (const m of mounted.values()) {
    m.instance.setLight?.(mode);
    scheduler.wake(m.spec.slug);
  }
  if (modalInstance) {
    modalInstance.setLight?.(mode);
    modalScheduler.wake("modal");
  }
}

function makeDashSvg(): SVGSVGElement {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("class", "cb-dash-svg");
  svg.setAttribute("aria-hidden", "true");
  const base = document.createElementNS(ns, "rect");
  base.setAttribute("class", "cb-dash-base");
  base.setAttribute("x", "0.5");
  base.setAttribute("y", "0.5");
  base.setAttribute("rx", "15");
  base.setAttribute("width", "calc(100% - 1px)");
  base.setAttribute("height", "calc(100% - 1px)");
  const glint = document.createElementNS(ns, "rect");
  glint.setAttribute("class", "cb-dash-glint");
  glint.setAttribute("x", "0.5");
  glint.setAttribute("y", "0.5");
  glint.setAttribute("rx", "15");
  glint.setAttribute("width", "calc(100% - 1px)");
  glint.setAttribute("height", "calc(100% - 1px)");
  svg.append(base, glint);
  return svg;
}

function cacheShimmerOffsets(): void {
  for (const el of shimmerCards) {
    const r = el.getBoundingClientRect();
    el.style.setProperty("--card-x", `${Math.round(r.left)}px`);
    el.style.setProperty("--card-y", `${Math.round(r.top)}px`);
  }
}

function startShimmer(): void {
  if (reducedMotion || shimmerRaf || !shimmerCards.length) return;
  shimmerLast = performance.now();
  const step = (now: number) => {
    shimmerRaf = 0;
    if (document.hidden || openSlug !== null || !shimmerCards.length) return;
    if (now - shimmerLast >= 42) {
      const dt = Math.min(0.1, (now - shimmerLast) / 1000);
      shimmerLast = now;
      shimmerPos = (shimmerPos + dt * 155) % 2200;
      document.documentElement.style.setProperty("--shimmer-x", `${shimmerPos.toFixed(1)}px`);
      document.documentElement.style.setProperty("--shimmer-y", `${(shimmerPos * 0.5).toFixed(1)}px`);
    }
    shimmerRaf = requestAnimationFrame(step);
  };
  shimmerRaf = requestAnimationFrame(step);
}

function stopShimmer(): void {
  if (!shimmerRaf) return;
  cancelAnimationFrame(shimmerRaf);
  shimmerRaf = 0;
}

// Per-card visibility observer for strict 0 fps offscreen sleep
const cardIO = new IntersectionObserver(
  (entries) => {
    for (const e of entries) {
      const slug = (e.target as HTMLElement).dataset.slug;
      if (!slug) continue;
      scheduler.setVisible(slug, e.isIntersecting);
    }
  },
  { rootMargin: "120px 0px" },
);

function unmountAll(): void {
  stopShimmer();
  for (const m of mounted.values()) {
    cardIO.unobserve(m.card);
    m.ro.disconnect();
    scheduler.unregister(m.spec.slug);
    m.instance.destroy();
  }
  mounted.clear();
  shimmerCards = [];
  wall.innerHTML = "";
}

function filteredList(): SpecimenSpec[] {
  if (activeFilter === "all") return order;
  return order.filter((s) => s.medium === activeFilter);
}

function shuffleArray<T>(arr: T[]): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// Slot-preserving 12-column bento shuffle: shuffles within span pools, shuffles row blocks,
// and randomly mirrors row pairs so every shuffle packs flush 12/12 with zero empty voids.
function buildShuffledLayout(): SpecimenSpec[] {
  const wides = shuffleArray(SPECIMENS.filter((s) => s.span === "wide"));
  const squares = shuffleArray(SPECIMENS.filter((s) => s.span === "square"));
  const talls = shuffleArray(SPECIMENS.filter((s) => s.span === "tall"));
  const features = shuffleArray(SPECIMENS.filter((s) => s.span === "feature"));

  const blocks: SpecimenSpec[][] = [];
  if (wides.length >= 4 && squares.length >= 2 && talls.length >= 1) {
    const row1 = Math.random() < 0.5 ? [wides[0], squares[0]] : [squares[0], wides[0]];
    const tallBlock =
      Math.random() < 0.5
        ? [talls[0], wides[1], wides[2]]
        : [wides[1], talls[0], wides[2]];
    const row3 = Math.random() < 0.5 ? [squares[1], wides[3]] : [wides[3], squares[1]];
    blocks.push(...shuffleArray([row1, tallBlock, row3]));
    const used = new Set([...row1, ...tallBlock, ...row3, ...features]);
    const rest = SPECIMENS.filter((s) => !used.has(s));
    mirrorTail = Math.random() < 0.5;
    return [...blocks.flat(), ...rest, ...features];
  }
  return shuffleArray([...SPECIMENS]);
}

function renderWall(animate = false): void {
  unmountAll();
  const list = filteredList();
  const isFiltered = activeFilter !== "all";
  wall.classList.toggle("is-filtered", isFiltered);
  wall.classList.toggle("is-single", isFiltered && list.length === 1);
  countBadge.textContent = `${String(list.length).padStart(2, "0")} LIVE`;

  const makeOpenSlot = (): HTMLElement => {
    const nextNum = String(SPECIMENS.length + 1).padStart(2, "0");
    const slot = document.createElement("aside");
    slot.className = `cb-open-slot${animate ? " is-entering" : ""}`;
    slot.setAttribute("aria-label", "Open slot for future specimens");
    slot.append(makeDashSvg());
    slot.insertAdjacentHTML(
      "beforeend",
      `
        <div class="cb-slot-head">
          <span>Slot ${nextNum}</span>
          <span>Open</span>
        </div>
        <div class="cb-slot-body">
          <h3 class="cb-slot-title">Room for the next study</h3>
          <p class="cb-slot-copy">Drop one module into the specimen registry and it joins this wall with zero extra chrome.</p>
        </div>
        <div class="cb-slot-code">cabinet/specimens/index.ts</div>
      `,
    );
    return slot;
  };

  let insertedMirroredSlot: HTMLElement | null = null;

  list.forEach((spec, idx) => {
    // In unfiltered view, if tail row is mirrored, insert Slot 09 right before the final feature card (4 + 8 = 12).
    if (!isFiltered && mirrorTail && spec.span === "feature" && !insertedMirroredSlot) {
      insertedMirroredSlot = makeOpenSlot();
      wall.append(insertedMirroredSlot);
    }

    const card = document.createElement("article");
    card.className = `cb-card cb-span-${spec.span}${animate ? " is-entering" : ""}`;
    if (animate) card.style.animationDelay = `${Math.min(idx * 38, 260)}ms`;
    card.dataset.slug = spec.slug;
    card.setAttribute("aria-label", `${spec.title} — ${spec.subtitle}`);

    const bar = document.createElement("div");
    bar.className = "cb-card-bar";
    bar.innerHTML = `
      <div class="cb-card-id">
        <span class="cb-card-num">${spec.index}</span>
        <span class="cb-card-title">${spec.title}</span>
      </div>
      <div class="cb-card-right">
        <span class="cb-card-med">${MEDIUM_LABELS[spec.medium]}</span>
        <button class="cb-expand" type="button" aria-label="Expand ${spec.title}">Expand ↗</button>
      </div>
    `;
    const expandBtn = bar.querySelector<HTMLButtonElement>(".cb-expand")!;
    expandBtn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      sound.playTick(840, 0.05);
      openModal(spec.slug);
    });
    bar.addEventListener("dblclick", () => openModal(spec.slug));

    const stage = document.createElement("div");
    stage.className = "cb-stage";

    card.append(bar, stage);
    wall.append(card);

    const rect = stage.getBoundingClientRect();
    const width = Math.max(240, rect.width || 420);
    const height = Math.max(220, rect.height || 300);

    const instance = spec.mount(stage, {
      width,
      height,
      light: activeLight,
      focused: false,
      reducedMotion,
      soundEnabled: () => sound.isEnabled(),
      audio: sound,
      wake: () => scheduler.wake(spec.slug),
    });

    if (instance.step) {
      scheduler.register(spec.slug, spec.fps ?? 60, instance.step, true);
    }

    const ro = new ResizeObserver((entries) => {
      const box = entries[0]?.contentRect;
      if (!box || box.width < 10 || box.height < 10) return;
      instance.resize?.(box.width, box.height);
      scheduler.wake(spec.slug);
    });
    ro.observe(stage);
    cardIO.observe(card);

    mounted.set(spec.slug, { spec, card, stage, instance, ro });
  });

  // Append perforated "next slot" only on full unfiltered wall so filtered views pack evenly.
  if (!isFiltered) {
    if (insertedMirroredSlot) {
      shimmerCards = [insertedMirroredSlot];
    } else {
      const slot = makeOpenSlot();
      wall.append(slot);
      shimmerCards = [slot];
    }
  } else {
    shimmerCards = [];
  }

  requestAnimationFrame(() => {
    cacheShimmerOffsets();
    startShimmer();
  });
}

function renderFilters(): void {
  const counts = new Map<Medium, number>();
  for (const s of SPECIMENS) {
    counts.set(s.medium, (counts.get(s.medium) ?? 0) + 1);
  }
  const items: Array<{ key: Medium | "all"; label: string; count: number }> = [
    { key: "all", label: "All", count: SPECIMENS.length },
    ...(Object.keys(MEDIUM_LABELS) as Medium[])
      .filter((m) => (counts.get(m) ?? 0) > 0)
      .map((m) => ({ key: m, label: MEDIUM_LABELS[m], count: counts.get(m) ?? 0 })),
  ];

  filtersEl.innerHTML = "";
  for (const item of items) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "cb-pill";
    btn.setAttribute("aria-pressed", String(activeFilter === item.key));
    btn.innerHTML = `${item.label}<span class="cb-pill-n">${String(item.count).padStart(2, "0")}</span>`;
    btn.addEventListener("click", () => {
      if (activeFilter === item.key) return;
      sound.playTick(760, 0.045);
      activeFilter = item.key;
      renderFilters();
      renderWall(true);
      statusEl.textContent =
        item.key === "all"
          ? `Showing all ${SPECIMENS.length} live specimens.`
          : `Filtered to ${item.label} (${item.count}).`;
    });
    filtersEl.append(btn);
  }
}

function syncUrl(slug: string | null): void {
  const url = new URL(location.href);
  if (slug) url.searchParams.set("specimen", slug);
  else url.searchParams.delete("specimen");
  history.replaceState(null, "", url.toString());
}

function closeModal(): void {
  if (!openSlug) return;
  openSlug = null;
  modalRo?.disconnect();
  modalRo = null;
  modalScheduler.unregister("modal");
  modalInstance?.destroy();
  modalInstance = null;
  modalStage.innerHTML = "";
  modalEl.hidden = true;
  document.body.style.overflow = "";
  syncUrl(null);
  scheduler.setPausedAll(false);
  startShimmer();
}

function openModal(slug: string): void {
  const spec = SPECIMENS.find((s) => s.slug === slug);
  if (!spec) return;
  if (openSlug) {
    modalRo?.disconnect();
    modalScheduler.unregister("modal");
    modalInstance?.destroy();
    modalInstance = null;
    modalStage.innerHTML = "";
  }
  openSlug = spec.slug;
  scheduler.setPausedAll(true);
  stopShimmer();
  sound.stopRadio();

  modalIdx.textContent = spec.index;
  modalTitle.textContent = spec.title;
  modalMed.textContent = MEDIUM_LABELS[spec.medium];
  modalHint.textContent = spec.hint;
  modalEl.hidden = false;
  document.body.style.overflow = "hidden";
  syncUrl(spec.slug);

  requestAnimationFrame(() => {
    if (openSlug !== spec.slug) return;
    const rect = modalStage.getBoundingClientRect();
    const width = Math.max(320, rect.width || 960);
    const height = Math.max(320, rect.height || 620);
    const inst = spec.mount(modalStage, {
      width,
      height,
      light: activeLight,
      focused: true,
      reducedMotion,
      soundEnabled: () => sound.isEnabled(),
      audio: sound,
      wake: () => modalScheduler.wake("modal"),
    });
    modalInstance = inst;
    if (inst.step) {
      modalScheduler.register("modal", spec.fps ?? 60, inst.step, true);
    }
    modalRo = new ResizeObserver((entries) => {
      const box = entries[0]?.contentRect;
      if (!box || box.width < 10 || box.height < 10) return;
      inst.resize?.(box.width, box.height);
      modalScheduler.wake("modal");
    });
    modalRo.observe(modalStage);
  });
}

function stepModal(delta: number): void {
  if (!openSlug) return;
  const list = filteredList();
  const idx = list.findIndex((s) => s.slug === openSlug);
  const next = list[((idx < 0 ? 0 : idx) + delta + list.length) % list.length];
  if (next) {
    sound.playTick(delta > 0 ? 940 : 720, 0.05);
    openModal(next.slug);
  }
}

// Auto-drift loop (Variant-inspired gentle vertical glide, pausing immediately on user scroll/touch)
function stopDrift(): void {
  if (driftRaf) {
    cancelAnimationFrame(driftRaf);
    driftRaf = 0;
  }
}

function runDrift(): void {
  if (!driftEnabled || reducedMotion || driftRaf) return;
  driftLast = performance.now();
  const tick = (now: number) => {
    driftRaf = 0;
    if (!driftEnabled || document.hidden) return;
    const dt = Math.min(0.05, (now - driftLast) / 1000);
    driftLast = now;
    if (!openSlug && now >= driftPausedUntil) {
      const maxY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      if (maxY > 40) {
        const nextY = window.scrollY + dt * 52;
        window.scrollTo(0, nextY >= maxY - 2 ? 0 : nextY);
      }
    }
    driftRaf = requestAnimationFrame(tick);
  };
  driftRaf = requestAnimationFrame(tick);
}

const pauseDriftBriefly = () => {
  if (driftEnabled) driftPausedUntil = performance.now() + 2600;
};
window.addEventListener("wheel", pauseDriftBriefly, { passive: true });
window.addEventListener("touchstart", pauseDriftBriefly, { passive: true });
window.addEventListener("pointerdown", pauseDriftBriefly, { passive: true });

// Wire left-rail actions
document.querySelector('[data-action="shuffle"]')?.addEventListener("click", () => {
  sound.playPaper(0.75);
  let next = buildShuffledLayout();
  let tries = 0;
  while (next.every((s, i) => s.slug === order[i].slug) && tries < 6) {
    next = buildShuffledLayout();
    tries++;
  }
  order = next;
  renderWall(true);
  statusEl.textContent = "Shuffled the specimen wall.";
});

document.querySelector('[data-action="surprise"]')?.addEventListener("click", () => {
  const list = filteredList();
  const pool = list.filter((s) => s.slug !== openSlug);
  const pick = (pool.length ? pool : list)[Math.floor(Math.random() * (pool.length || list.length))];
  if (!pick) return;
  sound.playTick(1040, 0.06);
  openModal(pick.slug);
});

readDriftBtn()?.addEventListener("click", () => {
  driftEnabled = !driftEnabled;
  const btn = readDriftBtn()!;
  btn.setAttribute("aria-pressed", String(driftEnabled));
  sound.playTick(driftEnabled ? 880 : 620, 0.05);
  if (driftEnabled) {
    driftPausedUntil = 0;
    runDrift();
    statusEl.textContent = "Gentle scroll drift active. Scroll or drag to pause.";
  } else {
    stopDrift();
    statusEl.textContent = "Drift paused.";
  }
});

readSoundBtn()?.addEventListener("click", async () => {
  const next = !sound.isEnabled();
  await sound.setEnabled(next);
  const btn = readSoundBtn()!;
  btn.setAttribute("aria-pressed", String(next));
  btn.textContent = next ? "Sound: On" : "Sound: Off";
  statusEl.textContent = next
    ? "Procedural Web Audio active (radio static, split-flaps, paper ticks)."
    : "Sound muted.";
});

readThemeBtn()?.addEventListener("click", () => {
  sound.playTick(activeLight === "night" ? 960 : 660, 0.045);
  setLight(activeLight === "night" ? "day" : "night");
});

// Modal wiring
modalEl.querySelectorAll("[data-modal-close]").forEach((el) => {
  el.addEventListener("click", () => closeModal());
});
modalEl.querySelector("[data-modal-prev]")?.addEventListener("click", () => stepModal(-1));
modalEl.querySelector("[data-modal-next]")?.addEventListener("click", () => stepModal(1));

window.addEventListener("keydown", (e) => {
  if (!openSlug) return;
  if (e.key === "Escape") {
    e.preventDefault();
    closeModal();
  } else if (e.key === "ArrowRight") {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag !== "INPUT" && tag !== "TEXTAREA") {
      e.preventDefault();
      stepModal(1);
    }
  } else if (e.key === "ArrowLeft") {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag !== "INPUT" && tag !== "TEXTAREA") {
      e.preventDefault();
      stepModal(-1);
    }
  }
});

// Re-cache shimmer offsets cleanly on resize / scroll settle (never inside RAF)
let scrollCacheTimer: ReturnType<typeof setTimeout> | undefined;
const queueOffsetCache = () => {
  clearTimeout(scrollCacheTimer);
  scrollCacheTimer = setTimeout(() => cacheShimmerOffsets(), 110);
};
window.addEventListener("resize", queueOffsetCache, { passive: true });
window.addEventListener("scroll", queueOffsetCache, { passive: true });
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    stopShimmer();
    sound.stopRadio();
  } else {
    if (!openSlug) startShimmer();
    if (driftEnabled) runDrift();
  }
});

// Boot
setLight(activeLight, false);
renderFilters();
renderWall(false);

const params = new URLSearchParams(location.search);
const initialSlug = params.get("specimen");
if (initialSlug && SPECIMENS.some((s) => s.slug === initialSlug)) {
  openModal(initialSlug);
}

// Expose readiness flag for Playwright / share card capture
(window as unknown as { __CABINET_READY__?: boolean }).__CABINET_READY__ = true;
