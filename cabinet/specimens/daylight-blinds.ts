import type { SpecimenContext, SpecimenInstance, SpecimenSpec } from "../types.ts";

interface DustMote {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  phase: number;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpRgb(c1: [number, number, number], c2: [number, number, number], t: number): string {
  const r = Math.round(lerp(c1[0], c2[0], t));
  const g = Math.round(lerp(c1[1], c2[1], t));
  const b = Math.round(lerp(c1[2], c2[2], t));
  return `rgb(${r}, ${g}, ${b})`;
}

export const daylightBlindsSpecimen: SpecimenSpec = {
  slug: "daylight-blinds",
  index: "05",
  title: "Daylight Blinds",
  subtitle: "Venetian sunbeams, drifting dust motes, and diurnal plaster dusk",
  medium: "atmosphere",
  span: "wide",
  hint: "Drag vertically across the wall or click the louvered switch to close the afternoon light",
  fps: 60,
  mount(host: HTMLElement, ctx: SpecimenContext): SpecimenInstance {
    const canvas = document.createElement("canvas");
    canvas.style.cssText = "display:block;width:100%;height:100%;cursor:ns-resize;touch-action:none;";
    host.append(canvas);
    const g = canvas.getContext("2d")!;

    let width = ctx.width;
    let height = ctx.height;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    // open = 1 (bright afternoon sunbeams) -> 0 (blinds shut, warm sepia dusk)
    let open = ctx.light === "night" ? 0.24 : 0.78;
    let target = open;
    let vel = 0;
    let dragging = false;
    let moved = false;
    let downY = 0;
    let startOpen = open;
    let elapsed = 0;

    const motes: DustMote[] = [];
    for (let i = 0; i < 36; i++) {
      const s = Math.sin(i * 78.233) * 43758.5453;
      const f1 = s - Math.floor(s);
      const s2 = Math.sin(i * 19.19) * 19283.12;
      const f2 = s2 - Math.floor(s2);
      motes.push({
        x: f1,
        y: f2,
        r: 0.9 + (i % 4) * 0.45,
        vx: 0.005 + (i % 5) * 0.0018,
        vy: -0.003 + ((i % 3) - 1) * 0.002,
        phase: i * 1.37,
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

    const draw = () => {
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const w = width;
      const h = height;
      const o = Math.max(0, Math.min(1, open));

      // Warm plaster wall shifting continuously between sunlit cream and intimate sepia dusk
      const wallTop = lerpRgb([34, 27, 23], [244, 237, 224], o);
      const wallBot = lerpRgb([22, 18, 16], [228, 217, 198], o);
      const bgGrad = g.createLinearGradient(0, 0, w * 0.4, h);
      bgGrad.addColorStop(0, wallTop);
      bgGrad.addColorStop(1, wallBot);
      g.fillStyle = bgGrad;
      g.fillRect(0, 0, w, h);

      // Soft warm ambient glow behind the blinds even when closed
      const amb = g.createRadialGradient(w * 0.72, h * 0.25, 10, w * 0.72, h * 0.25, Math.max(w, h) * 0.85);
      amb.addColorStop(0, `rgba(255, 224, 168, ${(0.08 + o * 0.28).toFixed(3)})`);
      amb.addColorStop(1, "rgba(255, 214, 148, 0)");
      g.fillStyle = amb;
      g.fillRect(0, 0, w, h);

      // Projected diagonal Venetian-blind sunlight stripes across the plaster wall
      const slats = 7;
      const bandPitch = (h * 1.15) / slats;
      const aperture = Math.max(0.02, o * 0.74);
      const beamH = bandPitch * aperture;
      const skew = -0.34; // diagonal afternoon solar incidence

      if (o > 0.015) {
        g.save();
        g.transform(1, skew, 0, 1, 0, h * 0.26);
        for (let i = -1; i < slats + 2; i++) {
          const y0 = i * bandPitch;
          // Soft penumbra beam gradient (sharp core + warm edge diffusion)
          const penumbra = g.createLinearGradient(0, y0 - 8, 0, y0 + beamH + 8);
          const alphaCore = (0.14 + o * 0.56).toFixed(3);
          const alphaMid = (0.06 + o * 0.26).toFixed(3);
          penumbra.addColorStop(0, "rgba(255, 244, 216, 0)");
          penumbra.addColorStop(0.18, `rgba(255, 240, 206, ${alphaMid})`);
          penumbra.addColorStop(0.5, `rgba(255, 249, 232, ${alphaCore})`);
          penumbra.addColorStop(0.82, `rgba(255, 240, 206, ${alphaMid})`);
          penumbra.addColorStop(1, "rgba(255, 244, 216, 0)");
          g.fillStyle = penumbra;
          g.fillRect(-40, y0 - 8, w + 80, beamH + 16);
        }

        // Illuminated golden dust motes drifting inside the sun stripes
        for (const m of motes) {
          const mx = ((m.x + elapsed * m.vx) % 1) * w;
          const my = ((m.y + elapsed * m.vy + 10) % 1) * h;
          const slotPhase = (((my - h * 0.26 - mx * skew) % bandPitch) + bandPitch) % bandPitch;
          const inBeam = slotPhase < beamH;
          if (!inBeam) continue;
          const twinkle = 0.45 + 0.55 * Math.sin(elapsed * 1.9 + m.phase);
          g.fillStyle = `rgba(255, 248, 224, ${(twinkle * o * 0.65).toFixed(3)})`;
          g.beginPath();
          g.arc(mx, my - h * 0.26 - mx * skew, m.r, 0, Math.PI * 2);
          g.fill();
        }
        g.restore();
      }

      // Editorial room caption on left (constrained cleanly clear of the right-hand louver switch)
      const pad = Math.max(18, Math.min(w, h) * 0.072);
      const swW = ctx.focused ? 68 : ctx.compact ? 38 : 48;
      const swH = ctx.focused ? 168 : ctx.compact ? 96 : 122;
      const swX = w - pad - swW;
      const swY = (h - swH) * 0.5;
      const maxTextW = Math.max(120, swX - pad - 14);

      // Subtle bottom dusk scrim so pale caption stays effortlessly legible over angled sun stripes
      if (o < 0.6) {
        const scrim = g.createLinearGradient(0, h, 0, h * 0.42);
        scrim.addColorStop(0, `rgba(18, 14, 12, ${((0.6 - o) * 0.72).toFixed(3)})`);
        scrim.addColorStop(1, "rgba(18, 14, 12, 0)");
        g.fillStyle = scrim;
        g.fillRect(0, 0, w, h);
      }

      const inkColor = lerpRgb([246, 236, 222], [38, 31, 24], o);
      const softColor = lerpRgb([224, 208, 186], [96, 80, 62], o);

      g.fillStyle = softColor;
      g.font = `500 ${ctx.focused ? 11 : ctx.compact ? 8.5 : 9.5}px "IBM Plex Mono", monospace`;
      g.textBaseline = "top";
      const deg = Math.round((1 - o) * 90);
      g.fillText(`LOUVER ANGLE · ${String(deg).padStart(2, "0")}°`, pad, pad);

      const titleSize = ctx.focused ? 44 : ctx.compact ? Math.min(20, maxTextW * 0.1) : Math.min(29, maxTextW * 0.095);
      g.fillStyle = inkColor;
      g.font = `400 ${titleSize}px "EB Garamond", Georgia, serif`;
      const headline = o > 0.45 ? "A bright, noisy afternoon." : "Blinds drawn. Quiet room.";
      const titleY = ctx.compact
        ? h - pad - titleSize - 2
        : h - pad - titleSize - (ctx.focused ? 24 : 18);
      g.fillText(headline, pad, titleY, maxTextW);

      if (!ctx.compact) {
        g.fillStyle = softColor;
        g.font = `400 ${ctx.focused ? 12.5 : 10.5}px "IBM Plex Mono", monospace`;
        const shortSub = maxTextW < 280;
        const sub = o > 0.45
          ? shortSub
            ? "Drag down to close slats"
            : "Drag downward to tilt the slats closed"
          : shortSub
            ? "Drag up to open daylight"
            : "Drag upward to let afternoon sun return";
        g.fillText(sub, pad, h - pad - (ctx.focused ? 12 : 10), maxTextW);
      }

      // Switch housing bezel
      g.save();
      g.fillStyle = lerpRgb([46, 37, 31], [216, 204, 184], o);
      g.strokeStyle = lerpRgb([96, 79, 66], [160, 146, 124], o);
      g.lineWidth = 1.25;
      g.beginPath();
      g.roundRect(swX, swY, swW, swH, swW * 0.5);
      g.fill();
      g.stroke();

      // Inner window sky glow behind mini slats
      g.beginPath();
      g.roundRect(swX + 5, swY + 5, swW - 10, swH - 10, (swW - 10) * 0.5);
      g.clip();
      const winGrad = g.createLinearGradient(swX, swY, swX, swY + swH);
      winGrad.addColorStop(0, lerpRgb([30, 26, 36], [255, 241, 204], o));
      winGrad.addColorStop(1, lerpRgb([58, 42, 32], [244, 212, 152], o));
      g.fillStyle = winGrad;
      g.fillRect(swX, swY, swW, swH);

      // Individual rotating mini Venetian slats inside the pill
      const miniCount = 8;
      const miniStep = (swH - 16) / miniCount;
      const slatThick = lerp(miniStep * 0.94, 2.2, o);
      for (let i = 0; i < miniCount; i++) {
        const sy = swY + 8 + i * miniStep + (miniStep - slatThick) * 0.5;
        g.fillStyle = lerpRgb([66, 53, 44], [245, 240, 232], o * 0.85);
        g.fillRect(swX + 5, sy, swW - 10, slatThick);
        g.fillStyle = "rgba(0,0,0,0.18)";
        g.fillRect(swX + 5, sy + slatThick - 1, swW - 10, 1);
      }
      g.restore();

      // Hanging wooden pull cord tassel below the switch
      const cordLen = lerp(34, 16, o);
      const cordX = swX + swW * 0.5;
      const cordY0 = swY + swH;
      g.strokeStyle = softColor;
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(cordX, cordY0);
      g.lineTo(cordX, cordY0 + cordLen);
      g.stroke();
      g.fillStyle = lerpRgb([184, 134, 88], [136, 94, 56], o);
      g.beginPath();
      g.arc(cordX, cordY0 + cordLen + 4, 4, 0, Math.PI * 2);
      g.fill();
    };

    const onDown = (e: PointerEvent) => {
      dragging = true;
      moved = false;
      downY = e.clientY;
      startOpen = open;
      try { canvas.setPointerCapture(e.pointerId); } catch {}
      ctx.wake();
    };

    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dy = e.clientY - downY;
      if (Math.abs(dy) > 5) moved = true;
      target = Math.max(0, Math.min(1, startOpen - dy / Math.max(120, height * 0.55)));
      ctx.wake();
    };

    const onUp = (e: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      try { if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId); } catch {}
      if (!moved) {
        target = target > 0.45 ? 0.06 : 0.86;
        ctx.audio.playTick(target > 0.45 ? 780 : 520, 0.06);
      } else {
        ctx.audio.playTick(640, 0.04);
      }
      ctx.wake();
    };

    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);

    draw();

    return {
      step(dt) {
        elapsed += dt;
        const k = dragging ? 210 : 88;
        const damp = dragging ? 20 : 14;
        const acc = (target - open) * k - vel * damp;
        vel += acc * dt;
        open += vel * dt;
        open = Math.max(0, Math.min(1, open));
        draw();
        if (ctx.reducedMotion) {
          return dragging || Math.abs(target - open) > 0.002 || Math.abs(vel) > 0.003;
        }
        return open > 0.02 || dragging || Math.abs(target - open) > 0.002 || Math.abs(vel) > 0.003;
      },
      resize(w, h) {
        sizeCanvas(w, h);
        draw();
      },
      setLight(next) {
        if (!dragging) {
          target = next === "night" ? 0.16 : 0.82;
          ctx.wake();
        }
      },
      destroy() {
        canvas.removeEventListener("pointerdown", onDown);
        canvas.removeEventListener("pointermove", onMove);
        canvas.removeEventListener("pointerup", onUp);
        canvas.removeEventListener("pointercancel", onUp);
        host.innerHTML = "";
      },
    };
  },
};
