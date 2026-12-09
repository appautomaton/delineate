import type { LightMode, SpecimenContext, SpecimenInstance, SpecimenSpec } from "../types.ts";

type FieldMode = "survey" | "stave";

const STAVE_TITLES = [
  "I. CALCULUS OF RHYTHM",
  "II. VELLUM & VECTOR",
  "III. ALEATORY FIELD",
  "IV. ECHOIC CHAMBER",
];

// Marching-squares lookup for 16 corner bitmasks -> pairs of edge indices (0:top, 1:right, 2:bottom, 3:left)
const MS_SEGMENTS: ReadonlyArray<ReadonlyArray<[number, number]>> = [
  [],
  [[3, 2]],
  [[2, 1]],
  [[3, 1]],
  [[0, 1]],
  [[3, 0], [2, 1]],
  [[0, 2]],
  [[3, 0]],
  [[0, 3]],
  [[0, 2]],
  [[0, 1], [3, 2]],
  [[0, 1]],
  [[1, 3]],
  [[1, 2]],
  [[2, 3]],
  [],
];

export const contourStaveSpecimen: SpecimenSpec = {
  slug: "contour-stave",
  index: "08",
  title: "Contour & Stave",
  subtitle: "Live marching-squares elevation contours and harmonic musical staves",
  medium: "typography",
  span: "feature",
  hint: "Move or drag across the parchment to sculpt contours or pluck the musical staves",
  fps: 24,
  mount(host: HTMLElement, ctx: SpecimenContext): SpecimenInstance {
    let light: LightMode = ctx.light;
    let mode: FieldMode = "survey";
    let px = 0.62;
    let py = 0.52;
    let pointerBoost = 0;
    let targetBoost = 0;
    let phase = 0;

    const wrap = document.createElement("div");
    wrap.style.cssText = "position:relative;width:100%;height:100%;overflow:hidden;user-select:none;";
    const canvas = document.createElement("canvas");
    canvas.style.cssText = "display:block;width:100%;height:100%;cursor:crosshair;touch-action:none;";
    wrap.append(canvas);

    // Compact bottom-right mode switch (Survey <-> Stave)
    const controls = document.createElement("div");
    controls.style.cssText =
      "position:absolute;right:14px;bottom:12px;display:inline-flex;gap:5px;z-index:2;";
    const surveyBtn = document.createElement("button");
    const staveBtn = document.createElement("button");
    for (const [btn, label, targetMode] of [
      [surveyBtn, "SURVEY", "survey"],
      [staveBtn, "STAVE", "stave"],
    ] as const) {
      btn.type = "button";
      btn.textContent = label;
      btn.style.cssText =
        'appearance:none;border:1px solid;border-radius:999px;padding:4px 10px;font:500 9.5px/1 "IBM Plex Mono",monospace;letter-spacing:0.08em;cursor:pointer;transition:background .15s,color .15s;';
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        mode = targetMode;
        ctx.audio.playPaper(0.5);
        styleButtons();
        ctx.wake();
      });
      controls.append(btn);
    }
    wrap.append(controls);
    host.append(wrap);

    const g = canvas.getContext("2d")!;
    let width = ctx.width;
    let height = ctx.height;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const styleButtons = () => {
      const dark = light === "night";
      const ink = dark ? "#ECEAE2" : "#1C1C1A";
      const bg = dark ? "#121622" : "#F2EFE9";
      const rule = dark ? "rgba(236,234,226,0.22)" : "rgba(28,28,26,0.2)";
      const setBtn = (b: HTMLButtonElement, active: boolean) => {
        b.style.background = active ? ink : bg;
        b.style.color = active ? bg : ink;
        b.style.borderColor = active ? ink : rule;
      };
      setBtn(surveyBtn, mode === "survey");
      setBtn(staveBtn, mode === "stave");
    };

    const sizeCanvas = (w: number, h: number) => {
      width = w;
      height = h;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    };
    sizeCanvas(width, height);

    const cols = 42;
    const rows = 22;
    const field = new Float32Array((cols + 1) * (rows + 1));

    const drawSurvey = () => {
      const dark = light === "night";
      const bg = dark ? "#121622" : "#F2EFE9";
      const ink = dark ? "#ECEAE2" : "#1A1A18";
      const lineCol = dark ? "rgba(236, 234, 226, 0.25)" : "rgba(26, 26, 24, 0.24)";
      const majorCol = dark ? "rgba(236, 234, 226, 0.48)" : "rgba(26, 26, 24, 0.44)";
      const accent = dark ? "#86B5FF" : "#B8472A";

      g.fillStyle = bg;
      g.fillRect(0, 0, width, height);

      // Evaluate smooth coastal elevation scalar field
      for (let j = 0; j <= rows; j++) {
        const v = j / rows;
        for (let i = 0; i <= cols; i++) {
          const u = i / cols;
          const w1 = Math.sin(u * 4.2 + phase * 0.42) * Math.cos(v * 3.6 - phase * 0.28);
          const w2 = 0.55 * Math.sin((u * 2.8 - v * 3.1) * 1.6 + phase * 0.35);
          const d2 = Math.pow((u - px) * 1.45, 2) + Math.pow(v - py, 2);
          const peak = (0.45 + pointerBoost * 0.72) * Math.exp(-d2 * 8.5);
          field[j * (cols + 1) + i] = 0.5 + 0.28 * w1 + 0.16 * w2 + peak * 0.42;
        }
      }

      const cellW = width / cols;
      const cellH = height / rows;
      const levels = [0.22, 0.34, 0.46, 0.58, 0.7, 0.82, 0.94];

      const edgePt = (edge: number, i: number, j: number, a: number, b: number, c: number, d: number, iso: number): [number, number] => {
        const interp = (v0: number, v1: number) => {
          const den = v1 - v0;
          return Math.abs(den) < 1e-5 ? 0.5 : Math.max(0, Math.min(1, (iso - v0) / den));
        };
        if (edge === 0) return [(i + interp(a, b)) * cellW, j * cellH];
        if (edge === 1) return [(i + 1) * cellW, (j + interp(b, c)) * cellH];
        if (edge === 2) return [(i + interp(d, c)) * cellW, (j + 1) * cellH];
        return [i * cellW, (j + interp(a, d)) * cellH];
      };

      const labels: Array<{ x: number; y: number; ang: number; text: string; major: boolean }> = [];

      levels.forEach((iso, li) => {
        const major = li % 2 === 1;
        g.strokeStyle = li === levels.length - 1 ? accent : major ? majorCol : lineCol;
        g.lineWidth = major ? 1.1 : 0.75;
        g.beginPath();
        let segCount = 0;

        for (let j = 0; j < rows; j++) {
          for (let i = 0; i < cols; i++) {
            const a = field[j * (cols + 1) + i];
            const b = field[j * (cols + 1) + i + 1];
            const c = field[(j + 1) * (cols + 1) + i + 1];
            const d = field[(j + 1) * (cols + 1) + i];
            const mask = (a > iso ? 8 : 0) | (b > iso ? 4 : 0) | (c > iso ? 2 : 0) | (d > iso ? 1 : 0);
            const segs = MS_SEGMENTS[mask];
            if (!segs.length) continue;
            for (const [e0, e1] of segs) {
              const p0 = edgePt(e0, i, j, a, b, c, d, iso);
              const p1 = edgePt(e1, i, j, a, b, c, d, iso);
              g.moveTo(p0[0], p0[1]);
              g.lineTo(p1[0], p1[1]);
              segCount++;
              // Sample clean inline contour elevation numerals away from top-left title zone
              if (major && segCount === 18 + li * 7 && p0[0] > width * 0.34 && p0[1] > 40 && p0[1] < height - 42) {
                let ang = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]);
                if (ang > Math.PI * 0.5) ang -= Math.PI;
                if (ang < -Math.PI * 0.5) ang += Math.PI;
                labels.push({ x: (p0[0] + p1[0]) * 0.5, y: (p0[1] + p1[1]) * 0.5, ang, text: iso.toFixed(2), major });
              }
            }
          }
        }
        g.stroke();
      });

      // Knock out contour ink behind each rotated elevation numeral
      g.font = `500 ${ctx.focused ? 10 : 8.5}px "IBM Plex Mono", monospace`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      for (const lbl of labels) {
        g.save();
        g.translate(lbl.x, lbl.y);
        g.rotate(lbl.ang);
        g.fillStyle = bg;
        g.fillRect(-14, -6, 28, 12);
        g.fillStyle = majorCol;
        g.fillText(lbl.text, 0, 0);
        g.restore();
      }

      // Tightly stacked condensed display typography directly over living contour field (zero box!)
      const pad = Math.max(18, Math.min(width, height) * 0.068);
      const titleSize = ctx.focused ? 54 : Math.min(34, width * 0.056);
      g.textAlign = "left";
      g.textBaseline = "top";

      g.fillStyle = accent;
      g.font = `500 ${ctx.focused ? 10.5 : 9}px "IBM Plex Mono", monospace`;
      g.fillText("COASTAL DATUM · ELEVATION FIELD", pad, pad);

      g.fillStyle = ink;
      g.font = `600 ${titleSize}px "Oswald", sans-serif`;
      const lines = ["THE SHIFTING", "TOPOGRAPHY OF", "QUIET FORMS"];
      lines.forEach((ln, idx) => {
        g.fillText(ln, pad, pad + (ctx.focused ? 24 : 18) + idx * (titleSize * 0.96));
      });
    };

    const drawStave = () => {
      const dark = light === "night";
      const bg = dark ? "#121622" : "#F3F2EC";
      const ink = dark ? "#ECEAE2" : "#1B1B19";
      const soft = dark ? "rgba(236, 234, 226, 0.64)" : "rgba(27, 27, 25, 0.62)";
      const staffLine = dark ? "rgba(236, 234, 226, 0.2)" : "rgba(27, 27, 25, 0.2)";
      const waveCol = dark ? "rgba(236, 234, 226, 0.72)" : "rgba(27, 27, 25, 0.76)";
      const accent = dark ? "#86B5FF" : "#B8472A";

      g.fillStyle = bg;
      g.fillRect(0, 0, width, height);

      const padX = Math.max(20, width * 0.055);
      const padY = ctx.focused ? 32 : 20;
      const availH = height - padY * 2 - 22;
      const bandH = availH / 4;

      for (let r = 0; r < 4; r++) {
        const cy = padY + bandH * (r + 0.6);
        const staveSpan = Math.min(36, bandH * 0.58);

        // Label row above stave
        g.textAlign = "left";
        g.textBaseline = "top";
        g.fillStyle = soft;
        g.font = `500 ${ctx.focused ? 10 : 8.5}px "IBM Plex Mono", monospace`;
        g.fillText(STAVE_TITLES[r], padX + 34, padY + bandH * r + 2);

        // Five musical stave hairlines
        g.strokeStyle = staffLine;
        g.lineWidth = 0.85;
        g.beginPath();
        for (let s = -2; s <= 2; s++) {
          const sy = Math.round(cy + (s / 2) * (staveSpan * 0.5)) + 0.5;
          g.moveTo(padX, sy);
          g.lineTo(width - padX, sy);
        }
        g.stroke();

        // Treble / bass clef anchor symbol
        g.fillStyle = ink;
        g.font = `400 ${ctx.focused ? 24 : 18}px "EB Garamond", Georgia, serif`;
        g.textBaseline = "middle";
        g.fillText(r % 2 === 0 ? "𝄞" : "𝄢", padX + 4, cy);

        // Multi-strand harmonic sine bundle intensifying across rows I -> IV
        const strands = r + 2;
        const rowNormY = (cy / height);
        const rowProx = Math.exp(-Math.pow((rowNormY - py) * 4.5, 2)) * pointerBoost;
        const startX = padX + 32;
        const endX = width - padX;
        const len = endX - startX;

        for (let st = 0; st < strands; st++) {
          const frac = strands === 1 ? 0 : st / (strands - 1) - 0.5;
          g.strokeStyle = st === 0 && rowProx > 0.2 ? accent : waveCol;
          g.lineWidth = st === 0 ? 1.25 : 0.75;
          g.globalAlpha = st === 0 ? 0.92 : 0.42;
          g.beginPath();
          for (let x = 0; x <= len; x += 3) {
            const u = x / len;
            const env = Math.sin(u * Math.PI);
            const pluck = Math.exp(-Math.pow((u - px) * 5.2, 2)) * rowProx;
            const freq = (2.4 + r * 1.35 + st * 0.45) * Math.PI;
            const amp = (staveSpan * 0.46 + pluck * 14) * env;
            const y = cy + Math.sin(u * freq - phase * (1.2 + st * 0.22) + frac * 1.4) * amp;
            if (x === 0) g.moveTo(startX + x, y);
            else g.lineTo(startX + x, y);
          }
          g.stroke();
        }
        g.globalAlpha = 1;
      }
    };

    const draw = () => {
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (mode === "survey") drawSurvey();
      else drawStave();
    };

    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      px = Math.max(0.05, Math.min(0.95, (e.clientX - r.left) / r.width));
      py = Math.max(0.05, Math.min(0.95, (e.clientY - r.top) / r.height));
      targetBoost = 1;
      ctx.wake();
    };

    const onLeave = () => {
      targetBoost = 0;
      ctx.wake();
    };

    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerdown", onMove);
    canvas.addEventListener("pointerleave", onLeave);

    styleButtons();
    draw();

    return {
      step(dt) {
        pointerBoost += (targetBoost - pointerBoost) * (1 - Math.exp(-dt * 8));
        if (ctx.reducedMotion) {
          draw();
          return Math.abs(targetBoost - pointerBoost) > 0.01;
        }
        phase += dt;
        draw();
        return true;
      },
      resize(w, h) {
        sizeCanvas(w, h);
        draw();
      },
      setLight(next) {
        light = next;
        styleButtons();
        draw();
      },
      destroy() {
        canvas.removeEventListener("pointermove", onMove);
        canvas.removeEventListener("pointerdown", onMove);
        canvas.removeEventListener("pointerleave", onLeave);
        host.innerHTML = "";
      },
    };
  },
};
