import type { SpecimenContext, SpecimenInstance, SpecimenSpec } from "../types.ts";

// Draws the architectural pavilion plate in either Trace Vellum or Cobalt Cyanotype palette.
function drawArchitecture(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  mode: "vellum" | "cyanotype" | "backface",
  solarPhase: number,
  focused: boolean,
): void {
  const isCyan = mode === "cyanotype";
  const isBack = mode === "backface";

  const bg = isCyan ? "#103784" : isBack ? "#EAE5D7" : "#F6F2E7";
  const grid = isCyan ? "rgba(218, 238, 255, 0.14)" : "rgba(28, 30, 34, 0.08)";
  const ink = isCyan ? "#E8F4FF" : isBack ? "rgba(28, 30, 34, 0.28)" : "#1C1E22";
  const soft = isCyan ? "rgba(216, 236, 255, 0.62)" : isBack ? "rgba(28, 30, 34, 0.18)" : "rgba(28, 30, 34, 0.52)";
  const accent = isCyan ? "#7CC4FF" : isBack ? "rgba(201, 62, 43, 0.25)" : "#C93E2B";

  if (!isBack) {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
  }

  const pad = Math.max(18, Math.min(w, h) * 0.068);
  const innerW = w - pad * 2;
  const innerH = h - pad * 2;

  // Fine drafting grid
  const step = focused ? 28 : 22;
  ctx.strokeStyle = grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = pad; x <= w - pad + 0.5; x += step) {
    ctx.moveTo(Math.round(x) + 0.5, pad);
    ctx.lineTo(Math.round(x) + 0.5, h - pad);
  }
  for (let y = pad; y <= h - pad + 0.5; y += step) {
    ctx.moveTo(pad, Math.round(y) + 0.5);
    ctx.lineTo(w - pad, Math.round(y) + 0.5);
  }
  ctx.stroke();

  // Outer drafting border & title block
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.25;
  ctx.strokeRect(pad, pad, innerW, innerH);

  // Header metadata row
  const monoSize = focused ? 11 : 9.5;
  ctx.fillStyle = soft;
  ctx.font = `500 ${monoSize}px "IBM Plex Mono", monospace`;
  ctx.textBaseline = "top";
  ctx.fillText(isCyan ? "CYANOTYPE · SHEET 04B" : "TRACE VELLUM · SHEET 04A", pad + 12, pad + 10);
  const scaleTag = "1:100 · NORTH PAVILION";
  const tagW = ctx.measureText(scaleTag).width;
  ctx.fillText(scaleTag, w - pad - 12 - tagW, pad + 10);

  // Architectural floorplan on left 60%
  const planX = pad + 18;
  const planY = pad + (focused ? 44 : 34);
  const planW = innerW * 0.56;
  const planH = innerH - (focused ? 76 : 58);

  // Structural envelope walls (double-line drafting walls)
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2;
  ctx.strokeRect(planX, planY, planW, planH * 0.84);
  ctx.lineWidth = 0.8;
  ctx.strokeRect(planX + 4, planY + 4, planW - 8, planH * 0.84 - 8);

  // Interior room partitions & curved gallery alcove
  const midX = planX + planW * 0.54;
  const midY = planY + planH * 0.44;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(midX, planY);
  ctx.lineTo(midX, planY + planH * 0.27);
  ctx.moveTo(midX, planY + planH * 0.56);
  ctx.lineTo(midX, planY + planH * 0.84);
  ctx.moveTo(planX, midY);
  ctx.lineTo(planX + planW * 0.34, midY);
  ctx.stroke();

  // Door swing arcs (clean non-overlapping single-leaf swings)
  ctx.strokeStyle = soft;
  ctx.lineWidth = 1;
  ctx.setLineDash([3, 3]);
  const doorR1 = Math.min(planW * 0.14, planH * 0.22);
  const doorR2 = Math.min(planW * 0.14, planH * 0.18);
  ctx.beginPath();
  ctx.arc(midX, planY + planH * 0.27, doorR1, Math.PI * 0.5, Math.PI, false);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(planX + planW * 0.22, midY, doorR2, 0, Math.PI * 0.5, false);
  ctx.stroke();
  ctx.setLineDash([]);

  // Curved courtyard rotunda
  const rotR = Math.min(planW, planH) * 0.21;
  const rotX = planX + planW * 0.77;
  const rotY = planY + planH * 0.42;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(rotX, rotY, rotR, 0, Math.PI * 2);
  ctx.stroke();

  // Structural column dots
  ctx.fillStyle = ink;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    ctx.beginPath();
    ctx.arc(rotX + Math.cos(a) * (rotR + 7), rotY + Math.sin(a) * (rotR + 7), 2.1, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cyanotype diagonal structural truss hatching vs vellum cinnabar markup
  if (isCyan) {
    ctx.strokeStyle = "rgba(124, 196, 255, 0.36)";
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    for (let x = planX + 8; x < planX + planW * 0.52; x += 12) {
      ctx.moveTo(x, planY + 6);
      ctx.lineTo(x + 18, planY + planH * 0.42);
    }
    ctx.stroke();
  } else {
    // Red pencil architectural dimension line & revision callout
    ctx.strokeStyle = accent;
    ctx.fillStyle = accent;
    ctx.lineWidth = 1.15;
    const dimY = planY + planH * 0.84 + 14;
    ctx.beginPath();
    ctx.moveTo(planX, dimY);
    ctx.lineTo(planX + planW, dimY);
    ctx.moveTo(planX, dimY - 4);
    ctx.lineTo(planX, dimY + 4);
    ctx.moveTo(planX + planW, dimY - 4);
    ctx.lineTo(planX + planW, dimY + 4);
    ctx.stroke();
    ctx.font = `500 ${focused ? 10 : 8.5}px "IBM Plex Mono", monospace`;
    ctx.fillText("14,800 mm · CLEAR SPAN", planX + planW * 0.22, dimY + 4);
  }

  // Right column: Live synchronized solar azimuth dial + schedule
  const colX = planX + planW + (focused ? 28 : 18);
  const colW = Math.max(80, w - pad - 14 - colX);
  const dialR = Math.min(colW * 0.38, planH * 0.28, focused ? 74 : 48);
  const dialX = colX + colW * 0.5;
  const dialY = planY + dialR + 10;

  ctx.strokeStyle = soft;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(dialX, dialY, dialR, 0, Math.PI * 2);
  ctx.stroke();

  // Solar arc & live azimuth needle (synchronized across both vellum & cyanotype!)
  const sunAngle = -Math.PI * 0.82 + (Math.sin(solarPhase) * 0.5 + 0.5) * Math.PI * 0.64;
  const pct = Math.round(58 + Math.sin(solarPhase) * 19);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(dialX, dialY, dialR - 5, -Math.PI * 0.85, sunAngle);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(dialX, dialY);
  ctx.lineTo(dialX + Math.cos(sunAngle) * (dialR - 5), dialY + Math.sin(sunAngle) * (dialR - 5));
  ctx.stroke();

  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(dialX + Math.cos(sunAngle) * (dialR - 5), dialY + Math.sin(sunAngle) * (dialR - 5), 3.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = ink;
  ctx.font = `500 ${focused ? 16 : 12.5}px "IBM Plex Mono", monospace`;
  const pctStr = `${pct}%`;
  ctx.fillText(pctStr, dialX - ctx.measureText(pctStr).width * 0.5, dialY + 6);

  // Schedule rows below dial
  const rowsY = dialY + dialR + (focused ? 22 : 14);
  const rows: ReadonlyArray<[string, string]> = isCyan
    ? [
        ["STEEL", "IPE 240"],
        ["GLAZE", "LOW-E 28"],
        ["LOAD", "4.2 kN"],
      ]
    : [
        ["TIMBER", "CEDAR"],
        ["PLASTER", "LIME"],
        ["DAYLIGHT", `${pct}%`],
      ];
  ctx.font = `400 ${focused ? 10.5 : 9}px "IBM Plex Mono", monospace`;
  rows.forEach(([k, v], i) => {
    const ry = rowsY + i * (focused ? 20 : 16);
    if (ry + 12 > h - pad - 10) return;
    ctx.fillStyle = soft;
    ctx.fillText(k, colX, ry);
    ctx.fillStyle = ink;
    const vw = ctx.measureText(v).width;
    ctx.fillText(v, colX + colW - vw, ry);
    ctx.strokeStyle = grid;
    ctx.beginPath();
    ctx.moveTo(colX, ry + 13);
    ctx.lineTo(colX + colW, ry + 13);
    ctx.stroke();
  });
}

// Clips a convex polygon against half-plane dot(p - M, N) <= 0 (keepSign = -1) or >= 0 (+1)
function clipPoly(
  poly: Array<[number, number]>,
  mx: number,
  my: number,
  nx: number,
  ny: number,
  keepSign: -1 | 1,
): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  const n = poly.length;
  for (let i = 0; i < n; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % n];
    const da = ((a[0] - mx) * nx + (a[1] - my) * ny) * keepSign;
    const db = ((b[0] - mx) * nx + (b[1] - my) * ny) * keepSign;
    const aIn = da >= 0;
    const bIn = db >= 0;
    if (aIn) out.push(a);
    if (aIn !== bIn) {
      const t = da / (da - db);
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  }
  return out;
}

function tracePoly(ctx: CanvasRenderingContext2D, poly: Array<[number, number]>): void {
  if (!poly.length) return;
  ctx.beginPath();
  ctx.moveTo(poly[0][0], poly[0][1]);
  for (let i = 1; i < poly.length; i++) ctx.lineTo(poly[i][0], poly[i][1]);
  ctx.closePath();
}

export const blueprintSpecimen: SpecimenSpec = {
  slug: "blueprint-fold",
  index: "01",
  title: "Blueprint Fold",
  subtitle: "True geometric vellum reflection fold over live cyanotype",
  medium: "paper",
  span: "wide",
  hint: "Drag the peeled corner diagonally across the drafting sheet, or click to fold open",
  fps: 60,
  mount(host: HTMLElement, ctx: SpecimenContext): SpecimenInstance {
    const canvas = document.createElement("canvas");
    canvas.style.cssText = "display:block;width:100%;height:100%;cursor:grab;touch-action:none;";
    host.append(canvas);
    const g = canvas.getContext("2d")!;

    let width = ctx.width;
    let height = ctx.height;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    // Corner pull point P in normalized [0..1] sheet coordinates; starts gently dog-eared.
    let px = 0.72;
    let py = 0.64;
    let tx = px;
    let ty = py;
    let vx = 0;
    let vy = 0;
    let dragging = false;
    let moved = false;
    let downX = 0;
    let downY = 0;
    let openState = false;
    let solarPhase = 0.4;

    const sizeCanvas = (w: number, h: number) => {
      width = w;
      height = h;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    };
    sizeCanvas(width, height);

    const clampTarget = (nx: number, ny: number): [number, number] => {
      // Keep pulled corner inside a realistic fold envelope so crease stays well-conditioned.
      const cx = Math.max(0.06, Math.min(0.95, nx));
      const cy = Math.max(0.06, Math.min(0.94, ny));
      if (cx > 0.92 && cy > 0.90) return [0.91, 0.89];
      return [cx, cy];
    };

    const draw = () => {
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const w = width;
      const h = height;
      const rect: Array<[number, number]> = [
        [0, 0],
        [w, 0],
        [w, h],
        [0, h],
      ];

      const cx = w;
      const cy = h;
      const curX = px * w;
      const curY = py * h;
      const dx = cx - curX;
      const dy = cy - curY;
      const dist = Math.hypot(dx, dy);

      if (dist < 4) {
        drawArchitecture(g, w, h, "vellum", solarPhase, ctx.focused);
        return;
      }

      const nx = dx / dist;
      const ny = dy / dist;
      const mx = (cx + curX) * 0.5;
      const my = (cy + curY) * 0.5;

      const vellumSide = clipPoly(rect, mx, my, nx, ny, -1);
      const cyanSide = clipPoly(rect, mx, my, nx, ny, 1);

      // 1. Base cyanotype layer (visible where corner has folded back)
      g.save();
      tracePoly(g, cyanSide);
      g.clip();
      drawArchitecture(g, w, h, "cyanotype", solarPhase, ctx.focused);

      // Soft cast shadow dropped by the crease onto the cyanotype
      const shGrad = g.createLinearGradient(mx, my, mx + nx * 34, my + ny * 34);
      shGrad.addColorStop(0, "rgba(3, 12, 34, 0.54)");
      shGrad.addColorStop(0.45, "rgba(3, 12, 34, 0.16)");
      shGrad.addColorStop(1, "rgba(3, 12, 34, 0)");
      g.fillStyle = shGrad;
      g.fillRect(0, 0, w, h);
      g.restore();

      // 2. Unfolded vellum top sheet
      g.save();
      tracePoly(g, vellumSide);
      g.clip();
      drawArchitecture(g, w, h, "vellum", solarPhase, ctx.focused);

      // Shadow cast by the curled flap onto the flat vellum beside it
      const flapShadow = g.createLinearGradient(mx, my, mx - nx * 42, my - ny * 42);
      flapShadow.addColorStop(0, "rgba(18, 20, 26, 0.22)");
      flapShadow.addColorStop(0.55, "rgba(18, 20, 26, 0.05)");
      flapShadow.addColorStop(1, "rgba(18, 20, 26, 0)");
      g.fillStyle = flapShadow;
      g.fillRect(0, 0, w, h);
      g.restore();

      // 3. Reflected curled backface flap (exact mirror reflection across crease line)
      const reflect = ([x, y]: [number, number]): [number, number] => {
        const d = (x - mx) * nx + (y - my) * ny;
        return [x - 2 * d * nx, y - 2 * d * ny];
      };
      const flapPoly = cyanSide.map(reflect);

      g.save();
      tracePoly(g, flapPoly);
      g.clip();

      // Translucent warm backface paper fill + cylindrical shading gradient
      const curlGrad = g.createLinearGradient(mx, my, curX, curY);
      curlGrad.addColorStop(0, "#DDD6C5");
      curlGrad.addColorStop(0.24, "#F7F3E9");
      curlGrad.addColorStop(0.75, "#ECE7DA");
      curlGrad.addColorStop(1, "#DED7C6");
      g.fillStyle = curlGrad;
      g.fillRect(0, 0, w, h);

      // Reflect coordinate system across crease line to draw translucent reverse ink
      const a = 1 - 2 * nx * nx;
      const b = -2 * nx * ny;
      const c = -2 * nx * ny;
      const d = 1 - 2 * ny * ny;
      const txRef = mx - (a * mx + c * my);
      const tyRef = my - (b * mx + d * my);
      g.transform(a, b, c, d, txRef, tyRef);
      drawArchitecture(g, w, h, "backface", solarPhase, ctx.focused);
      g.restore();

      // Crisp specular paper ridge along the crease edge
      g.save();
      tracePoly(g, flapPoly);
      g.strokeStyle = "rgba(255, 255, 255, 0.72)";
      g.lineWidth = 1.1;
      g.stroke();
      g.restore();

      // Subtle corner pull cue when mostly closed (hidden in compact landing preview)
      if (!ctx.compact && !dragging && px > 0.55) {
        g.save();
        g.fillStyle = "rgba(232, 244, 255, 0.78)";
        g.font = `500 ${ctx.focused ? 10 : 8.5}px "IBM Plex Mono", monospace`;
        const hint = "DRAG FOLD";
        const hw = g.measureText(hint).width;
        g.fillText(hint, w - hw - 18, h - 18);
        g.restore();
      }
    };

    const onDown = (e: PointerEvent) => {
      dragging = true;
      moved = false;
      downX = e.clientX;
      downY = e.clientY;
      canvas.style.cursor = "grabbing";
      try { canvas.setPointerCapture(e.pointerId); } catch {}
      const r = canvas.getBoundingClientRect();
      [tx, ty] = clampTarget((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
      ctx.audio.playPaper(0.45);
      ctx.wake();
    };

    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) moved = true;
      const r = canvas.getBoundingClientRect();
      [tx, ty] = clampTarget((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
      ctx.wake();
    };

    const onUp = (e: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      canvas.style.cursor = "grab";
      try { if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId); } catch {}
      if (!moved) {
        openState = !openState;
        [tx, ty] = openState ? [0.16, 0.16] : [0.72, 0.64];
      } else {
        // Snap lightly if pulled past halfway
        const pull = Math.hypot(1 - tx, 1 - ty);
        if (pull > 0.72) {
          openState = true;
          [tx, ty] = [0.14, 0.14];
        } else if (pull < 0.25) {
          openState = false;
          [tx, ty] = [0.76, 0.68];
        }
      }
      ctx.audio.playPaper(0.75);
      ctx.wake();
    };

    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);

    draw();

    return {
      step(dt) {
        solarPhase += dt * 0.45;
        const k = dragging ? 260 : 120;
        const damp = dragging ? 22 : 16;
        const ax = (tx - px) * k - vx * damp;
        const ay = (ty - py) * k - vy * damp;
        vx += ax * dt;
        vy += ay * dt;
        px += vx * dt;
        py += vy * dt;
        draw();
        // Keep solar dial ticking softly at calm cadence when visible unless reducedMotion
        if (ctx.reducedMotion) {
          return dragging || Math.hypot(tx - px, ty - py) > 0.001 || Math.hypot(vx, vy) > 0.002;
        }
        return true;
      },
      resize(w, h) {
        sizeCanvas(w, h);
        draw();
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
