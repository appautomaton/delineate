import type { SpecimenContext, SpecimenInstance, SpecimenSpec } from "../types.ts";

const DRUM = " ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.:-/";
const ROWS = 3;
const COLS = 14;

interface PresetBoard {
  id: string;
  label: string;
  lines: [string, string, string];
  badge: string;
  badgeColor: string;
}

const PRESETS: ReadonlyArray<PresetBoard> = [
  {
    id: "departures",
    label: "TERMINAL",
    lines: ["ZURICH   08:40", "KYOTO    11:15", "LISBOA   14:05"],
    badge: "GATE 42B · BOARDING",
    badgeColor: "#42D37E",
  },
  {
    id: "studio",
    label: "STUDIO",
    lines: ["DELINEATE 2026", "DRAW IN   CODE", "ZERO DEPS LIVE"],
    badge: "PRESS · RUNNING",
    badgeColor: "#F5A30A",
  },
  {
    id: "weather",
    label: "WEATHER",
    lines: ["52F RAINY GRAY", "TIDE RISING 4M", "CLEAR AT 18:00"],
    badge: "HARBOR · LIVE",
    badgeColor: "#63B3FF",
  },
  {
    id: "haiku",
    label: "VERSE",
    lines: ["PAPER FOLDS IN", "LIGHT CROSSES ", "INK STILL WET "],
    badge: "EDITION · 07",
    badgeColor: "#FF5C3E",
  },
];

interface FlapCell {
  cur: number;
  next: number;
  target: number;
  progress: number; // 0..1 while flipping from cur -> next
  delay: number;
  speed: number;
}

function charIndex(ch: string): number {
  const up = ch.toUpperCase();
  const idx = DRUM.indexOf(up);
  return idx >= 0 ? idx : 0;
}

export const splitFlapSpecimen: SpecimenSpec = {
  slug: "solari-split-flap",
  index: "07",
  title: "Solari Split-Flap",
  subtitle: "Mechanical cascading departure board with live clock and hinged flaps",
  medium: "hardware",
  span: "wide",
  hint: "Click a preset or type your own phrase below to cascade the mechanical flaps",
  fps: 60,
  mount(host: HTMLElement, ctx: SpecimenContext): SpecimenInstance {
    const wrap = document.createElement("div");
    wrap.style.cssText =
      "position:relative;width:100%;height:100%;display:flex;flex-direction:column;background:#111214;color:#F0EDE5;user-select:none;";

    const canvas = document.createElement("canvas");
    canvas.style.cssText = "display:block;width:100%;height:100%;cursor:pointer;";
    wrap.append(canvas);

    // Bottom preset / custom input control bar
    const bar = document.createElement("div");
    bar.style.cssText =
      "position:absolute;left:14px;right:14px;bottom:10px;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;";
    const btnGroup = document.createElement("div");
    btnGroup.style.cssText = "display:inline-flex;gap:5px;flex-wrap:wrap;";
    bar.append(btnGroup);

    let customInput: HTMLInputElement | null = null;
    if (ctx.focused) {
      customInput = document.createElement("input");
      customInput.type = "text";
      customInput.id = "sf-custom-input";
      customInput.name = "message";
      customInput.setAttribute("aria-label", "Custom split-flap message");
      customInput.maxLength = 42;
      customInput.placeholder = "Type message + Enter...";
      customInput.style.cssText =
        'width:220px;height:25px;padding:0 10px;border-radius:999px;border:1px solid rgba(240,237,229,0.22);background:rgba(255,255,255,0.06);color:#F0EDE5;font:500 10.5px/1 "IBM Plex Mono",monospace;outline:none;';
      bar.append(customInput);
    }
    if (!ctx.compact) {
      wrap.append(bar);
    }
    host.append(wrap);

    const g = canvas.getContext("2d")!;
    let width = ctx.width;
    let height = ctx.height;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    let presetIdx = 0;
    let lastSoundTime = 0;
    let clockSec = -1;

    const cells: FlapCell[] = [];
    for (let i = 0; i < ROWS * COLS; i++) {
      cells.push({ cur: 0, next: 0, target: 0, progress: 0, delay: 0, speed: 12 });
    }

    const buttons: HTMLButtonElement[] = [];
    const styleButtons = () => {
      buttons.forEach((b, i) => {
        const active = i === presetIdx;
        b.style.background = active ? "#F0EDE5" : "rgba(240,237,229,0.06)";
        b.style.color = active ? "#111214" : "rgba(240,237,229,0.68)";
        b.style.borderColor = active ? "#F0EDE5" : "rgba(240,237,229,0.16)";
      });
    };

    const applyLines = (lines: [string, string, string], immediate = false) => {
      for (let r = 0; r < ROWS; r++) {
        const str = lines[r].padEnd(COLS, " ").slice(0, COLS);
        for (let c = 0; c < COLS; c++) {
          const cell = cells[r * COLS + c];
          const t = charIndex(str[c]);
          cell.target = t;
          if (immediate || ctx.reducedMotion) {
            cell.cur = t;
            cell.next = t;
            cell.progress = 0;
            cell.delay = 0;
          } else {
            cell.delay = r * 0.08 + c * 0.022;
            cell.speed = 11 + ((r * 7 + c * 3) % 5) * 0.9;
            if (cell.cur !== cell.target && cell.progress === 0) {
              cell.next = (cell.cur + 1) % DRUM.length;
            }
          }
        }
      }
      ctx.wake();
    };

    PRESETS.forEach((p, i) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = p.label;
      btn.style.cssText =
        'appearance:none;border:1px solid;border-radius:999px;padding:3px 9px;font:500 9.5px/1 "IBM Plex Mono",monospace;letter-spacing:0.06em;cursor:pointer;transition:background .15s,color .15s;';
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        presetIdx = i;
        styleButtons();
        applyLines(p.lines, false);
      });
      btnGroup.append(btn);
      buttons.push(btn);
    });

    if (customInput) {
      customInput.addEventListener("keydown", (e) => {
        if (e.key === "Escape") return;
        e.stopPropagation();
        if (e.key !== "Enter") return;
        const raw = customInput!.value.trim().toUpperCase();
        if (!raw) return;
        // Split cleanly on "/" if present, otherwise wrap on word boundaries across 3 x 14 rows.
        const outLines: string[] = [];
        if (raw.includes("/")) {
          for (const part of raw.split("/")) {
            outLines.push(part.trim().slice(0, COLS));
          }
        } else {
          let cur = "";
          for (const word of raw.split(/\s+/)) {
            if (!cur) {
              cur = word.slice(0, COLS);
            } else if (cur.length + 1 + word.length <= COLS) {
              cur += ` ${word}`;
            } else {
              outLines.push(cur);
              cur = word.slice(0, COLS);
            }
            if (outLines.length >= 3) break;
          }
          if (cur && outLines.length < 3) outLines.push(cur);
        }
        applyLines(
          [outLines[0] || "DELINEATE 2026", outLines[1] || "CABINET BOARD", outLines[2] || "LIVE MECHANICS"],
          false,
        );
        customInput!.value = "";
      });
    }

    const sizeCanvas = (w: number, h: number) => {
      width = w;
      height = h;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    };
    sizeCanvas(width, height);

    const drawFlapGlyph = (
      x: number,
      y: number,
      cw: number,
      ch: number,
      glyph: string,
      half: "top" | "bot",
      shade = 0,
    ) => {
      const halfH = ch * 0.5;
      g.save();
      g.beginPath();
      if (half === "top") {
        g.roundRect(x, y, cw, halfH - 0.8, [4, 4, 0, 0]);
      } else {
        g.roundRect(x, y + halfH + 0.8, cw, halfH - 0.8, [0, 0, 4, 4]);
      }
      g.clip();

      // Matte dark phenolic flap surface with top/bottom tonal depth
      g.fillStyle = half === "top" ? "#1E2024" : "#181A1D";
      g.fillRect(x, y, cw, ch);

      if (shade > 0) {
        g.fillStyle = `rgba(0,0,0,${Math.min(0.65, shade).toFixed(2)})`;
        g.fillRect(x, y, cw, ch);
      }

      // Crisp condensed Solari character centered across split line
      g.fillStyle = "#F4F1E8";
      g.font = `500 ${Math.round(ch * 0.68)}px "Oswald", sans-serif`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(glyph, x + cw * 0.5, y + ch * 0.52);

      // Subtle center mechanical split groove
      g.fillStyle = "rgba(0,0,0,0.58)";
      g.fillRect(x, y + halfH - 1, cw, 2);
      g.restore();
    };

    const draw = () => {
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const w = width;
      const h = height;
      const preset = PRESETS[presetIdx];

      // Anodized dark aluminum housing
      g.fillStyle = "#101113";
      g.fillRect(0, 0, w, h);

      const padX = Math.max(14, w * 0.042);
      const topH = ctx.focused ? 52 : ctx.compact ? 26 : 38;
      const botH = ctx.focused ? 48 : ctx.compact ? 12 : 40;

      // Header row: status badge + live digital clock
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, "0");
      const mm = String(now.getMinutes()).padStart(2, "0");
      const ss = String(now.getSeconds()).padStart(2, "0");

      g.fillStyle = preset.badgeColor;
      g.beginPath();
      g.arc(padX + 4, topH * 0.52, 3.2, 0, Math.PI * 2);
      g.fill();

      g.fillStyle = "rgba(240,237,229,0.72)";
      g.font = `500 ${ctx.focused ? 11 : 9.5}px "IBM Plex Mono", monospace`;
      g.textAlign = "left";
      g.textBaseline = "middle";
      g.fillText(preset.badge, padX + 14, topH * 0.52);

      g.textAlign = "right";
      g.fillStyle = "rgba(240,237,229,0.56)";
      g.fillText(`${hh}:${mm}:${ss}`, w - padX, topH * 0.52);

      // Compute tight flap matrix geometry
      const availW = w - padX * 2;
      const availH = h - topH - botH;
      const gapX = ctx.focused ? 6 : 4;
      const gapY = ctx.focused ? 12 : 8;
      const cellW = Math.min((availW - gapX * (COLS - 1)) / COLS, ctx.focused ? 64 : 44);
      const cellH = Math.min((availH - gapY * (ROWS - 1)) / ROWS, cellW * 1.52);
      const gridW = cellW * COLS + gapX * (COLS - 1);
      const gridH = cellH * ROWS + gapY * (ROWS - 1);
      const startX = (w - gridW) * 0.5;
      const startY = topH + (availH - gridH) * 0.5;

      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const cell = cells[r * COLS + c];
          const x = startX + c * (cellW + gapX);
          const y = startY + r * (cellH + gapY);
          const curChar = DRUM[cell.cur];
          const nextChar = DRUM[cell.next];

          // Recessed housing slot
          g.fillStyle = "#08090B";
          g.beginPath();
          g.roundRect(x - 1, y - 1, cellW + 2, cellH + 2, 5);
          g.fill();

          if (cell.progress <= 0.001) {
            drawFlapGlyph(x, y, cellW, cellH, curChar, "top", 0);
            drawFlapGlyph(x, y, cellW, cellH, curChar, "bot", 0);
          } else {
            // Static top shows incoming nextChar; static bottom shows outgoing curChar
            drawFlapGlyph(x, y, cellW, cellH, nextChar, "top", (1 - cell.progress) * 0.35);
            drawFlapGlyph(x, y, cellW, cellH, curChar, "bot", cell.progress * 0.45);

            const halfY = y + cellH * 0.5;
            if (cell.progress < 0.5) {
              // Top flap folding downward (0 -> 90 deg)
              const t = cell.progress * 2;
              const scaleY = Math.max(0.04, Math.cos(t * Math.PI * 0.5));
              g.save();
              g.translate(0, halfY);
              g.scale(1, scaleY);
              g.translate(0, -halfY);
              drawFlapGlyph(x, y, cellW, cellH, curChar, "top", t * 0.42);
              g.restore();
            } else {
              // Bottom flap unfolding downward (90 -> 180 deg)
              const t = (cell.progress - 0.5) * 2;
              const scaleY = Math.max(0.04, Math.sin(t * Math.PI * 0.5));
              g.save();
              g.translate(0, halfY);
              g.scale(1, scaleY);
              g.translate(0, -halfY);
              drawFlapGlyph(x, y, cellW, cellH, nextChar, "bot", (1 - t) * 0.4);
              g.restore();
            }
          }

          // Left & right metallic hinge pins
          g.fillStyle = "rgba(240,237,229,0.22)";
          g.fillRect(x, y + cellH * 0.5 - 2, 1.5, 4);
          g.fillRect(x + cellW - 1.5, y + cellH * 0.5 - 2, 1.5, 4);
        }
      }
    };

    const onBoardClick = () => {
      presetIdx = (presetIdx + 1) % PRESETS.length;
      styleButtons();
      applyLines(PRESETS[presetIdx].lines, false);
    };

    canvas.addEventListener("click", onBoardClick);

    styleButtons();
    applyLines(PRESETS[0].lines, true);
    draw();

    // Update live clock cleanly every second without waking 60 fps unnecessarily
    const clockTimer = window.setInterval(() => {
      const sec = new Date().getSeconds();
      if (sec !== clockSec) {
        clockSec = sec;
        draw();
      }
    }, 1000);

    return {
      step(dt) {
        let moving = false;
        let clickedFlap = false;

        for (const cell of cells) {
          if (cell.cur === cell.target && cell.progress === 0) continue;
          moving = true;
          if (cell.delay > 0) {
            cell.delay -= dt;
            continue;
          }
          if (cell.progress === 0) {
            cell.next = (cell.cur + 1) % DRUM.length;
          }
          cell.progress += dt * cell.speed;
          if (cell.progress >= 1) {
            cell.cur = cell.next;
            cell.progress = 0;
            clickedFlap = true;
            if (cell.cur !== cell.target) {
              // Fast-forward long drum distances gracefully so transitions stay punchy (~1.2s)
              const dist = (cell.target - cell.cur + DRUM.length) % DRUM.length;
              const jump = dist > 10 ? 3 : dist > 5 ? 2 : 1;
              cell.next = (cell.cur + jump) % DRUM.length;
            }
          }
        }

        if (clickedFlap && ctx.soundEnabled()) {
          const now = performance.now();
          if (now - lastSoundTime > 42) {
            lastSoundTime = now;
            ctx.audio.playFlap();
          }
        }

        draw();
        return moving;
      },
      resize(w, h) {
        sizeCanvas(w, h);
        draw();
      },
      destroy() {
        clearInterval(clockTimer);
        canvas.removeEventListener("click", onBoardClick);
        host.innerHTML = "";
      },
    };
  },
};
