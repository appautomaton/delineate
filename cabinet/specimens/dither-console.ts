import type { LightMode, SpecimenContext, SpecimenInstance, SpecimenSpec } from "../types.ts";

type KernelMode = "floyd" | "atkinson" | "bayer";

const KERNEL_LABELS: Record<KernelMode, string> = {
  floyd: "FLOYD-STEINBERG",
  atkinson: "ATKINSON 1984",
  bayer: "BAYER 4×4",
};

const BAYER4 = [
  0 / 16, 8 / 16, 2 / 16, 10 / 16,
  12 / 16, 4 / 16, 14 / 16, 6 / 16,
  3 / 16, 11 / 16, 1 / 16, 9 / 16,
  15 / 16, 7 / 16, 13 / 16, 5 / 16,
];

export const ditherConsoleSpecimen: SpecimenSpec = {
  slug: "dither-console",
  index: "06",
  title: "1-Bit Dither",
  subtitle: "Real-time Floyd-Steinberg, Atkinson, and Bayer monochrome optical console",
  medium: "optics",
  span: "square",
  hint: "Move pointer to orbit the directional light; click to switch 1-bit dithering kernels",
  fps: 24,
  mount(host: HTMLElement, ctx: SpecimenContext): SpecimenInstance {
    let light: LightMode = ctx.light;
    let kernel: KernelMode = "floyd";
    let lx = 0.55;
    let ly = -0.5;
    let phase = 0;
    let fillPct = 42;

    const root = document.createElement("div");
    root.style.cssText = ctx.compact
      ? 'position:relative;width:100%;height:100%;display:flex;flex-direction:column;padding:6px;font-family:"IBM Plex Mono",monospace;user-select:none;'
      : 'position:relative;width:100%;height:100%;display:flex;flex-direction:column;padding:12px;gap:8px;font-family:"IBM Plex Mono",monospace;user-select:none;';

    const top = document.createElement("div");
    top.style.cssText =
      "display:flex;align-items:center;justify-content:space-between;gap:8px;font:500 9.5px/1 'IBM Plex Mono',monospace;letter-spacing:0.08em;";
    const idSpan = document.createElement("span");
    idSpan.textContent = "OPTIC_SIM // 1-BIT";
    const modeRow = document.createElement("div");
    modeRow.style.cssText = "display:inline-flex;gap:4px;";
    top.append(idSpan, modeRow);

    const frame = document.createElement("div");
    frame.style.cssText =
      "position:relative;flex:1 1 auto;min-height:0;border:1px solid;overflow:hidden;cursor:crosshair;";
    const canvas = document.createElement("canvas");
    canvas.style.cssText = "display:block;width:100%;height:100%;image-rendering:pixelated;";
    frame.append(canvas);

    const foot = document.createElement("div");
    foot.style.cssText =
      "display:flex;align-items:center;justify-content:space-between;gap:8px;font:500 9px/1 'IBM Plex Mono',monospace;letter-spacing:0.08em;";
    const footLeft = document.createElement("span");
    const footRight = document.createElement("span");
    foot.append(footLeft, footRight);

    if (ctx.compact) {
      root.append(frame);
    } else {
      root.append(top, frame, foot);
    }
    host.append(root);

    const g = canvas.getContext("2d")!;
    const modeBtns = new Map<KernelMode, HTMLButtonElement>();
    const modes: KernelMode[] = ["floyd", "atkinson", "bayer"];
    const shortLabels: Record<KernelMode, string> = { floyd: "FS", atkinson: "ATK", bayer: "B4" };

    const applyChrome = () => {
      const dark = light === "night";
      const bg = dark ? "#0B0B0B" : "#FFFFFF";
      const fg = dark ? "#F0EDE5" : "#000000";
      root.style.background = bg;
      root.style.color = fg;
      frame.style.borderColor = fg;
      for (const [m, b] of modeBtns) {
        const active = m === kernel;
        b.style.background = active ? fg : "transparent";
        b.style.color = active ? bg : fg;
        b.style.borderColor = fg;
      }
      footLeft.textContent = `KERNEL: ${KERNEL_LABELS[kernel]}`;
    };

    for (const m of modes) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = shortLabels[m];
      btn.style.cssText =
        'appearance:none;border:1px solid;padding:2px 6px;font:500 9px/1 "IBM Plex Mono",monospace;cursor:pointer;';
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        kernel = m;
        ctx.audio.playTick(m === "floyd" ? 960 : m === "atkinson" ? 760 : 620, 0.05);
        applyChrome();
        renderDither();
      });
      modeRow.append(btn);
      modeBtns.set(m, btn);
    }

    // Crisp binary pixel buffer (~156px wide in wall tile, ~280px wide in lightbox)
    let bw = 156;
    let bh = 104;
    let luma = new Float32Array(bw * bh);
    let imgData = g.createImageData(bw, bh);

    const resizeBuf = () => {
      const r = frame.getBoundingClientRect();
      const fw = Math.max(120, r.width || 240);
      const fh = Math.max(90, r.height || 180);
      const scale = ctx.focused ? 3 : 2.2;
      bw = Math.max(88, Math.min(300, Math.round(fw / scale)));
      bh = Math.max(64, Math.min(200, Math.round(fh / scale)));
      canvas.width = bw;
      canvas.height = bh;
      luma = new Float32Array(bw * bh);
      imgData = g.createImageData(bw, bh);
    };

    const renderDither = () => {
      const dark = light === "night";
      const fgR = dark ? 240 : 0;
      const fgG = dark ? 237 : 0;
      const fgB = dark ? 229 : 0;
      const bgR = dark ? 11 : 255;
      const bgG = dark ? 11 : 255;
      const bgB = dark ? 11 : 255;

      // Normalize directional light from pointer
      const lz = 0.78;
      const lLen = Math.hypot(lx, ly, lz);
      const nlx = lx / lLen;
      const nly = ly / lLen;
      const nlz = lz / lLen;

      const aspect = bw / bh;
      const cx = 0;
      const cy = -0.04;
      const rad = 0.62;
      const ringTilt = 0.42 + Math.sin(phase * 0.7) * 0.14;

      // 1. Evaluate crisp continuous 3D shaded scene:
      //    Day: black ink dots on bright white archival sky.
      //    Night: bright phosphor bone dots on deep obsidian sky (no inverted glaring white box).
      for (let y = 0; y < bh; y++) {
        const ny = (y / bh) * 2 - 1;
        for (let x = 0; x < bw; x++) {
          const nx = ((x / bw) * 2 - 1) * aspect;
          // Sky background: 0.94 (white) in Day, 0.05 (obsidian) in Night
          let v = dark ? 0.04 + (y / bh) * 0.05 : 0.94 - (y / bh) * 0.14;

          // Wave-ribbed ground plane along bottom 32%
          if (ny > 0.36) {
            const gz = (ny - 0.34) * 5.2;
            const wave = Math.sin(nx * 5.5 + phase * 1.4) * Math.cos(gz * 3.1 - phase * 1.1);
            v = dark
              ? 0.16 + wave * 0.18 + (ny - 0.36) * 0.22
              : 0.64 + wave * 0.24 - (ny - 0.36) * 0.35;
          }

          // Tilted orbital ring behind/front of sphere
          const rx = nx;
          const ry = (ny - cy) / ringTilt;
          const rDist = Math.hypot(rx, ry);
          const onRing = Math.abs(rDist - 0.94) < 0.085;
          const ringInFront = ny > cy;

          // Center sphere analytic intersection
          const dx = nx - cx;
          const dy = ny - cy;
          const r2 = dx * dx + dy * dy;

          if (onRing && !ringInFront) {
            const ringWave = 0.5 + 0.5 * Math.sin(Math.atan2(ry, rx) * 2 - phase);
            v = dark ? 0.36 + ringWave * 0.42 : 0.24 + ringWave * 0.4;
          }

          if (r2 < rad * rad) {
            const nz = Math.sqrt(rad * rad - r2) / rad;
            const snx = dx / rad;
            const sny = dy / rad;
            const diff = Math.max(0, snx * nlx + sny * nly + nz * nlz);
            const hx = nlx;
            const hy = nly;
            const hz = nlz + 1;
            const hLen = Math.hypot(hx, hy, hz);
            const spec = Math.pow(Math.max(0, (snx * hx + sny * hy + nz * hz) / hLen), 22);
            const rim = Math.pow(1 - nz, 3) * 0.28;
            v = Math.min(1, 0.08 + diff * 0.78 + spec * 0.58 + rim);
          }

          if (onRing && ringInFront) {
            const ringWave = 0.5 + 0.5 * Math.cos(Math.atan2(ry, rx) + phase);
            v = dark ? 0.42 + ringWave * 0.46 : 0.16 + ringWave * 0.52;
          }

          luma[y * bw + x] = v;
        }
      }

      // 2. Apply selected 1-bit dithering kernel
      //    Day: dot = black ink where luma < threshold.
      //    Night: dot = lit phosphor where luma >= threshold.
      const data = imgData.data;
      let dotCount = 0;

      for (let y = 0; y < bh; y++) {
        for (let x = 0; x < bw; x++) {
          const idx = y * bw + x;
          const oldVal = luma[idx];
          let drawDot: boolean;

          if (kernel === "bayer") {
            const thresh = BAYER4[((y & 3) << 2) | (x & 3)];
            drawDot = dark ? oldVal > thresh : oldVal <= thresh;
          } else {
            const quantized = oldVal >= 0.5 ? 1 : 0;
            drawDot = dark ? quantized === 1 : quantized === 0;
            const err = oldVal - quantized;

            if (kernel === "floyd") {
              if (x + 1 < bw) luma[idx + 1] += err * (7 / 16);
              if (y + 1 < bh) {
                if (x > 0) luma[idx + bw - 1] += err * (3 / 16);
                luma[idx + bw] += err * (5 / 16);
                if (x + 1 < bw) luma[idx + bw + 1] += err * (1 / 16);
              }
            } else {
              // Atkinson 1984 (distributes 6/8 of error for crisp sculptural contrast)
              const e = err * 0.125;
              if (x + 1 < bw) luma[idx + 1] += e;
              if (x + 2 < bw) luma[idx + 2] += e;
              if (y + 1 < bh) {
                if (x > 0) luma[idx + bw - 1] += e;
                luma[idx + bw] += e;
                if (x + 1 < bw) luma[idx + bw + 1] += e;
              }
              if (y + 2 < bh) luma[idx + bw * 2] += e;
            }
          }

          const p = idx * 4;
          if (drawDot) {
            dotCount++;
            data[p] = fgR;
            data[p + 1] = fgG;
            data[p + 2] = fgB;
          } else {
            data[p] = bgR;
            data[p + 1] = bgG;
            data[p + 2] = bgB;
          }
          data[p + 3] = 255;
        }
      }

      g.putImageData(imgData, 0, 0);
      fillPct = Math.round((dotCount / (bw * bh)) * 100);
      const az = Math.round(((Math.atan2(ly, lx) * 180) / Math.PI + 360) % 360);
      footRight.textContent = `${dark ? "LIT" : "INK"} ${fillPct}% · AZ ${String(az).padStart(3, "0")}°`;
    };

    const onMove = (e: PointerEvent) => {
      const r = frame.getBoundingClientRect();
      lx = ((e.clientX - r.left) / r.width) * 2 - 1;
      ly = ((e.clientY - r.top) / r.height) * 2 - 1;
      ctx.wake();
    };

    const onClick = () => {
      const idx = modes.indexOf(kernel);
      kernel = modes[(idx + 1) % modes.length];
      ctx.audio.playTick(840, 0.05);
      applyChrome();
      renderDither();
      ctx.wake();
    };

    frame.addEventListener("pointermove", onMove);
    frame.addEventListener("click", onClick);

    applyChrome();
    resizeBuf();
    renderDither();

    return {
      step(dt) {
        if (ctx.reducedMotion) return false;
        phase += dt * 0.9;
        renderDither();
        return true;
      },
      resize() {
        resizeBuf();
        renderDither();
      },
      setLight(next) {
        light = next;
        applyChrome();
        renderDither();
      },
      destroy() {
        frame.removeEventListener("pointermove", onMove);
        frame.removeEventListener("click", onClick);
        host.innerHTML = "";
      },
    };
  },
};
