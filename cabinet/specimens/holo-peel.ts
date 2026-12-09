import type { LightMode, SpecimenContext, SpecimenInstance, SpecimenSpec } from "../types.ts";

type StickerShape = "rect" | "pill" | "circle" | "hex";

interface StickerItem {
  id: string;
  shape: StickerShape;
  x: number; // normalized 0..1
  y: number;
  w: number; // base width in CSS px
  h: number;
  rot: number;
  bg: string;
  fg: string;
  accent: string;
  holo: boolean;
  label: string;
  sub: string;
  peel: number;      // 0 flat -> 1 lifted
  peelTarget: number;
  tiltX: number;
  tiltY: number;
  tiltTX: number;
  tiltTY: number;
  z: number;
}

const INITIAL_STICKERS = (): StickerItem[] => [
  {
    id: "delineate",
    shape: "rect",
    x: 0.25,
    y: 0.37,
    w: 158,
    h: 92,
    rot: -0.09,
    bg: "#17181B",
    fg: "#F5F2EB",
    accent: "#FF5232",
    holo: true,
    label: "DELINEATE",
    sub: "EDITION 2026 · HOLO",
    peel: 0,
    peelTarget: 0,
    tiltX: 0,
    tiltY: 0,
    tiltTX: 0,
    tiltTY: 0,
    z: 1,
  },
  {
    id: "peel",
    shape: "pill",
    x: 0.69,
    y: 0.32,
    w: 150,
    h: 56,
    rot: 0.08,
    bg: "#F5C428",
    fg: "#161614",
    accent: "#161614",
    holo: false,
    label: "PEEL · STICK",
    sub: "VINYL DIE-CUT",
    peel: 0,
    peelTarget: 0,
    tiltX: 0,
    tiltY: 0,
    tiltTX: 0,
    tiltTY: 0,
    z: 2,
  },
  {
    id: "prism",
    shape: "hex",
    x: 0.47,
    y: 0.67,
    w: 112,
    h: 112,
    rot: -0.05,
    bg: "#EAE6DC",
    fg: "#141518",
    accent: "#3A68FF",
    holo: true,
    label: "PRISM",
    sub: "SPEC 04",
    peel: 0,
    peelTarget: 0,
    tiltX: 0,
    tiltY: 0,
    tiltTX: 0,
    tiltTY: 0,
    z: 3,
  },
  {
    id: "seal",
    shape: "circle",
    x: 0.78,
    y: 0.68,
    w: 98,
    h: 98,
    rot: 0.14,
    bg: "#2146C7",
    fg: "#F5F3EC",
    accent: "#9AE6FF",
    holo: true,
    label: "FOIL",
    sub: "ARCHIVE",
    peel: 0,
    peelTarget: 0,
    tiltX: 0,
    tiltY: 0,
    tiltTX: 0,
    tiltTY: 0,
    z: 4,
  },
];

function traceStickerPath(
  g: CanvasRenderingContext2D,
  shape: StickerShape,
  w: number,
  h: number,
  pad = 0,
): void {
  const hw = w * 0.5 + pad;
  const hh = h * 0.5 + pad;
  g.beginPath();
  if (shape === "rect") {
    g.roundRect(-hw, -hh, hw * 2, hh * 2, 11 + pad * 0.5);
  } else if (shape === "pill") {
    g.roundRect(-hw, -hh, hw * 2, hh * 2, hh);
  } else if (shape === "circle") {
    g.arc(0, 0, Math.min(hw, hh), 0, Math.PI * 2);
  } else {
    const r = Math.min(hw, hh);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 - Math.PI / 6;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.closePath();
  }
}

export const holoPeelSpecimen: SpecimenSpec = {
  slug: "holo-peel",
  index: "04",
  title: "Holo Peel",
  subtitle: "Die-cut vinyl and holographic foil stickers you peel and re-stick",
  medium: "paper",
  span: "wide",
  hint: "Hover to sweep rainbow foil sheen; drag any sticker to peel and slap it down elsewhere",
  fps: 60,
  mount(host: HTMLElement, ctx: SpecimenContext): SpecimenInstance {
    const canvas = document.createElement("canvas");
    canvas.style.cssText = "display:block;width:100%;height:100%;cursor:grab;touch-action:none;";
    host.append(canvas);
    const g = canvas.getContext("2d")!;

    let width = ctx.width;
    let height = ctx.height;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let light: LightMode = ctx.light;
    const stickers = INITIAL_STICKERS();
    let topZ = 10;
    let dragged: StickerItem | null = null;
    let hovered: StickerItem | null = null;
    let grabOffX = 0;
    let grabOffY = 0;
    let lastPX = 0;
    let lastPY = 0;

    const sizeCanvas = (w: number, h: number) => {
      width = w;
      height = h;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    };
    sizeCanvas(width, height);

    const scaleFactor = () => (ctx.focused ? Math.min(1.38, Math.max(1, width / 760)) : Math.min(1, width / 540));

    const hitTest = (mx: number, my: number): StickerItem | null => {
      const sc = scaleFactor();
      const sorted = [...stickers].sort((a, b) => b.z - a.z);
      for (const s of sorted) {
        const cx = s.x * width;
        const cy = s.y * height;
        const dx = mx - cx;
        const dy = my - cy;
        const c = Math.cos(-s.rot);
        const sn = Math.sin(-s.rot);
        const lx = (dx * c - dy * sn) / sc;
        const ly = (dx * sn + dy * c) / sc;
        if (Math.abs(lx) <= s.w * 0.56 && Math.abs(ly) <= s.h * 0.56) return s;
      }
      return null;
    };

    const drawSticker = (s: StickerItem, sc: number) => {
      const cx = s.x * width;
      const cy = s.y * height;
      const lift = s.peel;

      g.save();
      g.translate(cx, cy);
      g.rotate(s.rot + s.tiltX * 0.08);
      const sx = sc * (1 + lift * 0.075) * (1 - Math.abs(s.tiltX) * 0.04);
      const sy = sc * (1 + lift * 0.075) * (1 - Math.abs(s.tiltY) * 0.04);
      g.scale(sx, sy);

      // Distance-modulated cast shadow underneath
      g.save();
      g.shadowColor = light === "night" ? "rgba(0, 0, 0, 0.65)" : "rgba(18, 17, 14, 0.28)";
      g.shadowBlur = 8 + lift * 26;
      g.shadowOffsetX = 2 + lift * 12 + s.tiltX * 6;
      g.shadowOffsetY = 4 + lift * 20 + s.tiltY * 6;
      traceStickerPath(g, s.shape, s.w, s.h, 5.5);
      g.fillStyle = "#F7F5EF";
      g.fill();
      g.restore();

      // White die-cut vinyl rim
      traceStickerPath(g, s.shape, s.w, s.h, 5.5);
      g.fillStyle = "#F7F5EF";
      g.fill();

      // Inner artwork clipped cleanly
      g.save();
      traceStickerPath(g, s.shape, s.w, s.h, 0);
      g.clip();

      g.fillStyle = s.bg;
      g.fillRect(-s.w, -s.h, s.w * 2, s.h * 2);

      // Graphic motif inside each sticker
      if (s.shape === "rect") {
        g.strokeStyle = "rgba(255,255,255,0.18)";
        g.lineWidth = 1;
        g.strokeRect(-s.w * 0.44, -s.h * 0.4, s.w * 0.88, s.h * 0.8);
        g.fillStyle = s.accent;
        g.fillRect(-s.w * 0.44, -s.h * 0.4, 24, 5);
      } else if (s.shape === "hex") {
        g.strokeStyle = s.accent;
        g.lineWidth = 1.6;
        g.beginPath();
        g.moveTo(-26, 22);
        g.lineTo(0, -24);
        g.lineTo(26, 22);
        g.closePath();
        g.stroke();
      } else if (s.shape === "circle") {
        g.strokeStyle = "rgba(245,243,236,0.45)";
        g.lineWidth = 1;
        g.setLineDash([2, 3]);
        g.beginPath();
        g.arc(0, 0, s.w * 0.41, 0, Math.PI * 2);
        g.stroke();
        g.setLineDash([]);
      }

      // Sticker typography
      g.fillStyle = s.fg;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.font = `600 ${s.shape === "pill" ? 15 : 17}px "Oswald", sans-serif`;
      g.fillText(s.label, 0, s.shape === "pill" ? -5 : -4);
      g.font = `500 8.5px "IBM Plex Mono", monospace`;
      g.fillStyle = s.shape === "pill" ? "rgba(22,22,20,0.65)" : "rgba(245,243,236,0.7)";
      if (s.shape === "hex") g.fillStyle = "rgba(20,21,24,0.62)";
      g.fillText(s.sub, 0, s.shape === "pill" ? 12 : 15);

      // Velocity-coupled iridescent holographic foil sweep (overlay blend)
      if (s.holo) {
        const shift = (s.tiltX * 0.9 + s.tiltY * 0.5 + lift * 0.6) * s.w;
        const holoGrad = g.createLinearGradient(-s.w + shift, -s.h, s.w + shift, s.h);
        holoGrad.addColorStop(0.0, "rgba(255, 80, 140, 0)");
        holoGrad.addColorStop(0.28, "rgba(255, 196, 70, 0.32)");
        holoGrad.addColorStop(0.45, "rgba(86, 245, 210, 0.44)");
        holoGrad.addColorStop(0.62, "rgba(116, 130, 255, 0.42)");
        holoGrad.addColorStop(0.78, "rgba(255, 95, 200, 0.28)");
        holoGrad.addColorStop(1.0, "rgba(255, 80, 140, 0)");
        g.save();
        g.globalCompositeOperation = "screen";
        g.globalAlpha = 0.22 + Math.min(0.68, Math.hypot(s.tiltX, s.tiltY) * 0.65 + lift * 0.45);
        g.fillStyle = holoGrad;
        g.fillRect(-s.w, -s.h, s.w * 2, s.h * 2);
        g.restore();
      }

      // Glossy specular bend highlight across peeling edge
      if (lift > 0.02 || Math.hypot(s.tiltX, s.tiltY) > 0.04) {
        const band = (s.tiltX * 0.7 - lift * 0.35) * s.w;
        const spec = g.createLinearGradient(band - 34, -s.h, band + 34, s.h);
        spec.addColorStop(0, "rgba(255,255,255,0)");
        spec.addColorStop(0.5, `rgba(255,255,255,${(0.14 + lift * 0.26).toFixed(2)})`);
        spec.addColorStop(1, "rgba(255,255,255,0)");
        g.fillStyle = spec;
        g.fillRect(-s.w, -s.h, s.w * 2, s.h * 2);
      }

      // Curled peel corner shadow lip while lifted
      if (lift > 0.04) {
        const corner = lift * 24;
        const curl = g.createLinearGradient(s.w * 0.5 - corner, s.h * 0.5 - corner, s.w * 0.5, s.h * 0.5);
        curl.addColorStop(0, "rgba(0,0,0,0)");
        curl.addColorStop(0.55, "rgba(0,0,0,0.22)");
        curl.addColorStop(1, "rgba(255,255,255,0.65)");
        g.fillStyle = curl;
        g.fillRect(-s.w, -s.h, s.w * 2, s.h * 2);
      }

      g.restore();
      g.restore();
    };

    const draw = () => {
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const dark = light === "night";
      g.fillStyle = dark ? "#111214" : "#EAE6DC";
      g.fillRect(0, 0, width, height);

      // Subtle craft mat dot grid
      g.fillStyle = dark ? "rgba(240,237,229,0.08)" : "rgba(27,27,25,0.1)";
      const gap = 24;
      for (let x = gap; x < width; x += gap) {
        for (let y = gap; y < height; y += gap) {
          g.fillRect(x, y, 1.3, 1.3);
        }
      }

      // Corner desk label
      g.fillStyle = dark ? "rgba(240,237,229,0.34)" : "rgba(27,27,25,0.42)";
      g.font = `500 9.5px "IBM Plex Mono", monospace`;
      g.textAlign = "left";
      g.textBaseline = "bottom";
      g.fillText("DIE-CUT VINYL · DRAG TO PEEL & RE-STICK", 14, height - 11);

      const sc = scaleFactor();
      const sorted = [...stickers].sort((a, b) => a.z - b.z);
      for (const s of sorted) drawSticker(s, sc);
    };

    const onDown = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      const mx = e.clientX - r.left;
      const my = e.clientY - r.top;
      const hit = hitTest(mx, my);
      if (!hit) return;
      dragged = hit;
      hit.z = ++topZ;
      hit.peelTarget = 1;
      grabOffX = mx - hit.x * width;
      grabOffY = my - hit.y * height;
      lastPX = mx;
      lastPY = my;
      canvas.style.cursor = "grabbing";
      try { canvas.setPointerCapture(e.pointerId); } catch {}
      ctx.audio.playPaper(0.6);
      ctx.wake();
    };

    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      const mx = e.clientX - r.left;
      const my = e.clientY - r.top;

      if (dragged) {
        const vx = mx - lastPX;
        const vy = my - lastPY;
        lastPX = mx;
        lastPY = my;
        dragged.x = Math.max(0.1, Math.min(0.9, (mx - grabOffX) / width));
        dragged.y = Math.max(0.14, Math.min(0.86, (my - grabOffY) / height));
        dragged.tiltTX = Math.max(-1, Math.min(1, vx * 0.06));
        dragged.tiltTY = Math.max(-1, Math.min(1, vy * 0.06));
        ctx.wake();
        return;
      }

      const hit = hitTest(mx, my);
      hovered = hit;
      canvas.style.cursor = hit ? "grab" : "default";
      for (const s of stickers) {
        if (s === hit) {
          s.tiltTX = Math.max(-1, Math.min(1, (mx - s.x * width) / (s.w * 0.55)));
          s.tiltTY = Math.max(-1, Math.min(1, (my - s.y * height) / (s.h * 0.55)));
        } else {
          s.tiltTX = 0;
          s.tiltTY = 0;
        }
      }
      if (hit) ctx.wake();
    };

    const onUp = (e: PointerEvent) => {
      if (!dragged) return;
      dragged.peelTarget = 0;
      dragged.tiltTX = 0;
      dragged.tiltTY = 0;
      dragged = null;
      canvas.style.cursor = hovered ? "grab" : "default";
      try { if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId); } catch {}
      ctx.audio.playPaper(0.9);
      ctx.wake();
    };

    const onLeave = () => {
      if (dragged) return;
      hovered = null;
      for (const s of stickers) {
        s.tiltTX = 0;
        s.tiltTY = 0;
      }
      ctx.wake();
    };

    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);
    canvas.addEventListener("pointerleave", onLeave);

    draw();

    return {
      step(dt) {
        let awake = false;
        const rate = 1 - Math.exp(-dt * 14);
        for (const s of stickers) {
          const dp = s.peelTarget - s.peel;
          const dx = s.tiltTX - s.tiltX;
          const dy = s.tiltTY - s.tiltY;
          s.peel += dp * rate;
          s.tiltX += dx * rate;
          s.tiltY += dy * rate;
          if (Math.abs(dp) > 0.002 || Math.abs(dx) > 0.002 || Math.abs(dy) > 0.002) {
            awake = true;
          }
        }
        draw();
        return awake || dragged !== null;
      },
      resize(w, h) {
        sizeCanvas(w, h);
        draw();
      },
      setLight(next) {
        light = next;
        draw();
      },
      destroy() {
        canvas.removeEventListener("pointerdown", onDown);
        canvas.removeEventListener("pointermove", onMove);
        canvas.removeEventListener("pointerup", onUp);
        canvas.removeEventListener("pointercancel", onUp);
        canvas.removeEventListener("pointerleave", onLeave);
        host.innerHTML = "";
      },
    };
  },
};
