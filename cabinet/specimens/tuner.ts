import type { LightMode, SpecimenContext, SpecimenInstance, SpecimenSpec } from "../types.ts";

interface Station {
  freq: number;
  name: string;
  tag: string;
}

const STATIONS: ReadonlyArray<Station> = [
  { freq: 88.3, name: "ARCHIVE", tag: "FIFTHS" },
  { freq: 91.7, name: "RAIN", tag: "SUS4" },
  { freq: 96.4, name: "MONOLITH", tag: "DRONE" },
  { freq: 101.5, name: "CHAMBER", tag: "TRIAD" },
  { freq: 106.2, name: "BEACON", tag: "PULSE" },
];

const MIN_FREQ = 87.5;
const MAX_FREQ = 108.0;

export const tunerSpecimen: SpecimenSpec = {
  slug: "analog-tuner",
  index: "02",
  title: "Analog Tuner",
  subtitle: "Braun-minimal FM scale with inertial flick and procedural static",
  medium: "hardware",
  span: "square",
  hint: "Drag or scroll the dial across stations; enable Sound to hear analog static lock in",
  fps: 60,
  mount(host: HTMLElement, ctx: SpecimenContext): SpecimenInstance {
    const wrap = document.createElement("div");
    wrap.style.cssText =
      "position:relative;width:100%;height:100%;display:flex;flex-direction:column;user-select:none;touch-action:none;";
    const canvas = document.createElement("canvas");
    canvas.style.cssText = "display:block;width:100%;height:100%;cursor:ew-resize;";
    wrap.append(canvas);

    // Tactile station preset strip pinned cleanly along bottom edge
    const presets = document.createElement("div");
    presets.style.cssText =
      "position:absolute;left:12px;right:12px;bottom:10px;display:flex;justify-content:center;gap:5px;flex-wrap:wrap;pointer-events:auto;";
    wrap.append(presets);
    host.append(wrap);

    const g = canvas.getContext("2d")!;
    let width = ctx.width;
    let height = ctx.height;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let light: LightMode = ctx.light;

    let freq = 88.3;
    let vel = 0;
    let targetFreq: number | null = null;
    let dragging = false;
    let lastX = 0;
    let lastMoveTime = 0;
    let activePresetIdx = 0;
    let radioEngaged = false;
    let phase = 0;

    const buttons: HTMLButtonElement[] = [];

    const stylePresetButtons = () => {
      const dark = light === "night";
      const activeBg = dark ? "#F5A30A" : "#B36400";
      const activeInk = dark ? "#141413" : "#F8F7F2";
      buttons.forEach((btn, i) => {
        const active = i === activePresetIdx;
        btn.style.background = active
          ? activeBg
          : dark
            ? "rgba(255,255,255,0.06)"
            : "rgba(24,25,27,0.06)";
        btn.style.color = active ? activeInk : dark ? "rgba(240,237,229,0.72)" : "rgba(24,25,27,0.72)";
        btn.style.borderColor = active
          ? activeBg
          : dark
            ? "rgba(255,255,255,0.12)"
            : "rgba(24,25,27,0.14)";
      });
    };

    STATIONS.forEach((st, i) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = st.freq.toFixed(1);
      btn.style.cssText =
        'appearance:none;border:1px solid;border-radius:999px;padding:3px 8px;font:500 10px/1 "IBM Plex Mono",monospace;cursor:pointer;transition:background .15s,color .15s;';
      btn.addEventListener("pointerdown", (e) => e.stopPropagation());
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        targetFreq = st.freq;
        vel = 0;
        radioEngaged = true;
        ctx.audio.playTick(880 + i * 55, 0.055);
        ctx.wake();
      });
      presets.append(btn);
      buttons.push(btn);
    });

    const sizeCanvas = (w: number, h: number) => {
      width = w;
      height = h;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    };
    sizeCanvas(width, height);

    const nearestStation = (f: number): { index: number; station: Station; clarity: number } => {
      let bestIdx = 0;
      let bestDist = Infinity;
      for (let i = 0; i < STATIONS.length; i++) {
        const d = Math.abs(STATIONS[i].freq - f);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      }
      const clarity = Math.max(0, Math.min(1, 1 - bestDist / 0.55));
      return { index: bestIdx, station: STATIONS[bestIdx], clarity };
    };

    const draw = () => {
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const w = width;
      const h = height;
      const dark = light === "night";

      // Braun hardware chassis surface
      const bg = dark ? "#161719" : "#ECECE7";
      const well = dark ? "#0D0E10" : "#E1E0D9";
      const ink = dark ? "#F0EDE5" : "#1A1B1D";
      const soft = dark ? "rgba(240, 237, 229, 0.54)" : "rgba(26, 27, 29, 0.54)";
      const hairline = dark ? "rgba(240, 237, 229, 0.14)" : "rgba(26, 27, 29, 0.15)";
      const amber = dark ? "#F5A30A" : "#A65C00";
      const red = "#D9412B";

      g.fillStyle = bg;
      g.fillRect(0, 0, w, h);

      const { index, station, clarity } = nearestStation(freq);
      if (activePresetIdx !== index) {
        activePresetIdx = index;
        stylePresetButtons();
      }

      const pad = Math.max(16, Math.min(w, h) * 0.065);

      // Top readout: MHz numerals + station callsign + signal LED
      g.fillStyle = soft;
      g.font = `500 ${ctx.focused ? 11 : 9.5}px "IBM Plex Mono", monospace`;
      g.textBaseline = "top";
      g.fillText("FM · STEREO TUNER", pad, pad);

      // Signal lock LED
      const ledX = w - pad - 5;
      const ledY = pad + 5;
      g.fillStyle = clarity > 0.72 ? amber : hairline;
      g.beginPath();
      g.arc(ledX, ledY, 4, 0, Math.PI * 2);
      g.fill();
      if (clarity > 0.72) {
        g.fillStyle = "rgba(245, 163, 10, 0.28)";
        g.beginPath();
        g.arc(ledX, ledY, 9, 0, Math.PI * 2);
        g.fill();
      }

      // Giant crisp frequency digits
      const digitSize = ctx.focused ? 62 : Math.min(46, w * 0.13);
      g.fillStyle = ink;
      g.font = `500 ${digitSize}px "Oswald", sans-serif`;
      const freqStr = freq.toFixed(1);
      g.fillText(freqStr, pad, pad + (ctx.focused ? 24 : 18));
      const freqW = g.measureText(freqStr).width;

      g.fillStyle = soft;
      g.font = `500 ${ctx.focused ? 14 : 11}px "IBM Plex Mono", monospace`;
      g.fillText("MHz", pad + freqW + 7, pad + (ctx.focused ? 58 : 42));

      // Station name + signal clarity bar
      const callY = pad + (ctx.focused ? 96 : 70);
      g.fillStyle = clarity > 0.5 ? amber : soft;
      g.font = `500 ${ctx.focused ? 12 : 10}px "IBM Plex Mono", monospace`;
      const label = clarity > 0.45 ? `${station.name} · ${station.tag}` : "STATIC · SCANNING";
      g.fillText(label, pad, callY);

      // Right-side Braun perforated circular speaker grille (pulses softly with signal)
      const grilleR = Math.min(ctx.focused ? 66 : 38, w * 0.13, h * 0.16);
      const gx = w - pad - grilleR - 4;
      const gy = pad + (ctx.focused ? 62 : 46);
      const ringStep = ctx.focused ? 9 : 7.5;
      for (let r = ringStep; r <= grilleR; r += ringStep) {
        const count = Math.max(6, Math.round((2 * Math.PI * r) / ringStep));
        for (let k = 0; k < count; k++) {
          const a = (k / count) * Math.PI * 2;
          const breathe = clarity > 0.4 ? Math.sin(phase * 3.2 - r * 0.12) * 0.25 * clarity : 0;
          g.fillStyle = dark ? "rgba(240,237,229,0.22)" : "rgba(26,27,29,0.22)";
          g.beginPath();
          g.arc(gx + Math.cos(a) * r, gy + Math.sin(a) * r, 1.55 + breathe, 0, Math.PI * 2);
          g.fill();
        }
      }

      // Recessed horizontal precision FM ruler track
      const trackY = h * 0.56;
      const trackH = ctx.focused ? 84 : 62;
      const trackW = w - pad * 2;
      g.fillStyle = well;
      g.beginPath();
      g.roundRect(pad, trackY - trackH * 0.5, trackW, trackH, 10);
      g.fill();
      g.strokeStyle = hairline;
      g.lineWidth = 1;
      g.stroke();

      // Clip ticks inside ruler well — ruler slides smoothly under the centered vermilion needle
      g.save();
      g.beginPath();
      g.roundRect(pad + 1, trackY - trackH * 0.5 + 1, trackW - 2, trackH - 2, 9);
      g.clip();

      const centerX = pad + trackW * 0.5;
      const pxPerMHz = ctx.focused ? 74 : 54;

      // Amber station glow zones on the ruler
      for (const st of STATIONS) {
        const sx = centerX + (st.freq - freq) * pxPerMHz;
        if (sx < pad - 60 || sx > w - pad + 60) continue;
        const glow = g.createRadialGradient(sx, trackY, 2, sx, trackY, 28);
        glow.addColorStop(0, "rgba(245, 163, 10, 0.42)");
        glow.addColorStop(1, "rgba(245, 163, 10, 0)");
        g.fillStyle = glow;
        g.fillRect(sx - 28, trackY - trackH * 0.5, 56, trackH);
      }

      // Fine hairline 0.2 MHz ticks + major 1.0 MHz numerals
      const startTick = Math.floor(MIN_FREQ * 5);
      const endTick = Math.ceil(MAX_FREQ * 5);
      for (let t = startTick; t <= endTick; t++) {
        const f = t / 5;
        const x = centerX + (f - freq) * pxPerMHz;
        if (x < pad - 16 || x > w - pad + 16) continue;
        const isMajor = t % 5 === 0;
        const isHalf = t % 5 === 2 || t % 5 === 3 ? false : false;
        const tickH = isMajor ? trackH * 0.34 : trackH * 0.17;
        g.strokeStyle = isMajor ? ink : soft;
        g.lineWidth = isMajor ? 1.25 : 0.85;
        g.beginPath();
        g.moveTo(Math.round(x) + 0.5, trackY + trackH * 0.5 - 6);
        g.lineTo(Math.round(x) + 0.5, trackY + trackH * 0.5 - 6 - tickH);
        g.stroke();

        if (isMajor && !isHalf) {
          g.fillStyle = soft;
          g.font = `500 ${ctx.focused ? 10.5 : 9}px "IBM Plex Mono", monospace`;
          const s = String(Math.round(f));
          g.fillText(s, x - g.measureText(s).width * 0.5, trackY - trackH * 0.5 + 8);
        }
      }

      // Translucent glass magnifier band + crisp vermilion tuning needle
      g.fillStyle = dark ? "rgba(255,255,255,0.05)" : "rgba(255,255,255,0.42)";
      g.fillRect(centerX - 14, trackY - trackH * 0.5, 28, trackH);
      g.strokeStyle = red;
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(centerX, trackY - trackH * 0.5 + 3);
      g.lineTo(centerX, trackY + trackH * 0.5 - 3);
      g.stroke();

      // Subtle left/right edge fade masks so scrolling numerals dissolve cleanly into the housing
      const edgeW = Math.min(28, trackW * 0.1);
      const fadeL = g.createLinearGradient(pad, 0, pad + edgeW, 0);
      fadeL.addColorStop(0, well);
      fadeL.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = fadeL;
      g.fillRect(pad, trackY - trackH * 0.5, edgeW, trackH);

      const fadeR = g.createLinearGradient(pad + trackW, 0, pad + trackW - edgeW, 0);
      fadeR.addColorStop(0, well);
      fadeR.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = fadeR;
      g.fillRect(pad + trackW - edgeW, trackY - trackH * 0.5, edgeW, trackH);
      g.restore();

      // Subtle analog signal-meter bar beneath ruler
      const barY = trackY + trackH * 0.5 + (ctx.focused ? 18 : 12);
      const segs = 18;
      const segGap = 4;
      const segW = (trackW - segGap * (segs - 1)) / segs;
      const activeSegs = Math.round(clarity * segs);
      for (let i = 0; i < segs; i++) {
        g.fillStyle = i < activeSegs ? (i > segs - 4 ? red : amber) : hairline;
        g.fillRect(pad + i * (segW + segGap), barY, segW, 3);
      }
    };

    const onDown = (e: PointerEvent) => {
      dragging = true;
      targetFreq = null;
      radioEngaged = true;
      lastX = e.clientX;
      lastMoveTime = performance.now();
      vel = 0;
      try { canvas.setPointerCapture(e.pointerId); } catch {}
      ctx.wake();
    };

    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      const now = performance.now();
      const dt = Math.max(0.008, (now - lastMoveTime) / 1000);
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      lastMoveTime = now;
      const pxPerMHz = ctx.focused ? 74 : 54;
      const df = -dx / pxPerMHz;
      freq = Math.max(MIN_FREQ, Math.min(MAX_FREQ, freq + df));
      vel = df / dt;
      ctx.wake();
    };

    const onUp = (e: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      try { if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId); } catch {}
      ctx.wake();
    };

    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY) || ctx.focused) {
        e.preventDefault();
        targetFreq = null;
        radioEngaged = true;
        const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
        freq = Math.max(MIN_FREQ, Math.min(MAX_FREQ, freq + delta * 0.0045));
        vel = delta * 0.025;
        ctx.wake();
      }
    };

    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);
    canvas.addEventListener("wheel", onWheel, { passive: false });

    stylePresetButtons();
    draw();

    return {
      step(dt) {
        phase += dt;
        let moving = false;

        if (!dragging) {
          if (targetFreq !== null) {
            const err = targetFreq - freq;
            const a = err * 95 - vel * 15;
            vel += a * dt;
            freq += vel * dt;
            if (Math.abs(err) < 0.008 && Math.abs(vel) < 0.02) {
              freq = targetFreq;
              vel = 0;
              targetFreq = null;
            } else {
              moving = true;
            }
          } else {
            // Inertial coast + soft magnetic detent onto nearby station
            freq += vel * dt;
            vel *= Math.exp(-dt * 4.8);
            if (freq < MIN_FREQ) {
              freq = MIN_FREQ;
              vel = 0;
            } else if (freq > MAX_FREQ) {
              freq = MAX_FREQ;
              vel = 0;
            }
            const { station } = nearestStation(freq);
            const dist = station.freq - freq;
            if (Math.abs(vel) < 1.6 && Math.abs(dist) < 0.35) {
              vel += dist * 22 * dt;
            }
            if (Math.abs(vel) > 0.015 || (Math.abs(dist) < 0.35 && Math.abs(dist) > 0.006)) {
              moving = true;
            } else {
              vel = 0;
            }
          }
        } else {
          moving = true;
        }

        const { index, clarity } = nearestStation(freq);
        if (radioEngaged && ctx.soundEnabled()) {
          const staticLvl = Math.min(1, (1 - clarity) * 0.95 + Math.min(0.4, Math.abs(vel) * 0.08));
          ctx.audio.setRadio(true, staticLvl, index, clarity);
        } else {
          ctx.audio.stopRadio();
        }

        draw();
        return moving || (radioEngaged && ctx.soundEnabled());
      },
      resize(w, h) {
        sizeCanvas(w, h);
        draw();
      },
      setLight(next) {
        light = next;
        stylePresetButtons();
        draw();
      },
      destroy() {
        ctx.audio.stopRadio();
        canvas.removeEventListener("pointerdown", onDown);
        canvas.removeEventListener("pointermove", onMove);
        canvas.removeEventListener("pointerup", onUp);
        canvas.removeEventListener("pointercancel", onUp);
        canvas.removeEventListener("wheel", onWheel);
        host.innerHTML = "";
      },
    };
  },
};
