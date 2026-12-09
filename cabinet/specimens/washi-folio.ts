import type { LightMode, SpecimenContext, SpecimenInstance, SpecimenSpec } from "../types.ts";

interface FolioPlate {
  id: string;
  zhTitle: string;
  enTitle: string;
  verticalLines: readonly string[];
  translation: string;
  freqLabel: string;
  baseFreq: number;
  damping: number;
}

const PLATES: ReadonlyArray<FolioPlate> = [
  {
    id: "I",
    zhTitle: "檐雨",
    enTitle: "Rain on Eaves",
    verticalLines: ["夜雨敲青瓦", "檐滴成疏律", "一灯听微澜"],
    translation: "Night rain strikes slate tile; eaves drop in sparse meter beside one lamp.",
    freqLabel: "218 HZ · SPARSE METER",
    baseFreq: 1.9,
    damping: 0.42,
  },
  {
    id: "II",
    zhTitle: "松风",
    enTitle: "Pine Wind",
    verticalLines: ["松涛过石阶", "远壑起清籁", "风息见山骨"],
    translation: "Pine swell crosses stone steps; a clear resonance rises and settles on bare rock.",
    freqLabel: "342 HZ · RIDGE HARMONIC",
    baseFreq: 2.8,
    damping: 0.28,
  },
  {
    id: "III",
    zhTitle: "寒港",
    enTitle: "Winter Harbor",
    verticalLines: ["潮平雾未收", "孤灯照晚渡", "钟声落水纹"],
    translation: "Tide flat beneath mist; a lone lamp over the ferry while a bell ripples the water.",
    freqLabel: "144 HZ · LOW DECAY",
    baseFreq: 1.35,
    damping: 0.54,
  },
];

export const washiFolioSpecimen: SpecimenSpec = {
  slug: "washi-folio",
  index: "03",
  title: "Washi Folio",
  subtitle: "Bilingual archival specimen sheet with vertical CJK and spore waves",
  medium: "typography",
  span: "tall",
  hint: "Switch plates I–III or sweep across the acoustic stem bed along the foot",
  fps: 24,
  mount(host: HTMLElement, ctx: SpecimenContext): SpecimenInstance {
    let light: LightMode = ctx.light;
    let plateIdx = 0;
    let pointerX = 0.5;
    let pointerActive = false;
    let phase = 0;

    const root = document.createElement("div");
    root.style.cssText =
      "position:relative;width:100%;height:100%;display:grid;grid-template-columns:30px minmax(0,1fr);overflow:hidden;";

    // Left rotated museum colophon strip
    const colophon = document.createElement("div");
    colophon.style.cssText =
      'display:flex;align-items:center;justify-content:center;border-right:1px solid;font:500 9px/1 "IBM Plex Mono",monospace;letter-spacing:0.16em;text-transform:uppercase;writing-mode:vertical-rl;transform:rotate(180deg);padding:12px 0;user-select:none;';
    colophon.textContent = "COLLECTION INDEX · VOL. VII · ACOUSTIC SPECIMEN";

    // Main archival body
    const body = document.createElement("div");
    body.style.cssText =
      "display:flex;flex-direction:column;justify-content:space-between;gap:14px;min-width:0;min-height:0;padding:18px 20px 16px;";

    // Top row: plate switchers + specimen number
    const topBar = document.createElement("div");
    topBar.style.cssText = "display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;";
    const tabs = document.createElement("div");
    tabs.style.cssText = "display:inline-flex;gap:5px;";
    const specNo = document.createElement("span");
    specNo.style.cssText = 'font:500 9.5px/1 "IBM Plex Mono",monospace;letter-spacing:0.1em;';
    topBar.append(tabs, specNo);

    // Center editorial display + calligraphic curly brace + vertical CJK
    const center = document.createElement("div");
    center.style.cssText =
      "display:flex;flex-direction:column;justify-content:space-evenly;flex:1 1 auto;gap:16px;padding:6px 0;";

    const headBlock = document.createElement("div");
    const enHeading = document.createElement("div");
    enHeading.style.cssText =
      'font:400 clamp(28px,3.2vw,44px)/0.98 "EB Garamond",Georgia,serif;letter-spacing:-0.015em;';
    const zhSub = document.createElement("div");
    zhSub.style.cssText =
      'margin-top:8px;display:flex;align-items:center;gap:8px;font:400 15px/1.2 "Noto Serif SC",serif;letter-spacing:0.14em;';
    headBlock.append(enHeading, zhSub);

    const braceRow = document.createElement("div");
    braceRow.style.cssText =
      "display:flex;align-items:stretch;gap:16px;padding:16px 0;border-top:1px solid;border-bottom:1px solid;";

    // Oversized calligraphic brace SVG
    const braceSvg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    braceSvg.setAttribute("viewBox", "0 0 28 160");
    braceSvg.style.cssText = "flex:0 0 22px;height:164px;overflow:visible;";
    const bracePath = document.createElementNS("http://www.w3.org/2000/svg", "path");
    bracePath.setAttribute(
      "d",
      "M24 4 C13 4 12 16 12 34 L12 60 C12 72 8 78 2 80 C8 82 12 88 12 100 L12 126 C12 144 13 156 24 156",
    );
    bracePath.setAttribute("fill", "none");
    bracePath.setAttribute("stroke", "currentColor");
    bracePath.setAttribute("stroke-width", "1.35");
    bracePath.setAttribute("stroke-linecap", "round");
    braceSvg.append(bracePath);

    // Vertical CJK column block
    const vertBlock = document.createElement("div");
    vertBlock.style.cssText =
      'writing-mode:vertical-rl;text-orientation:upright;display:flex;flex-direction:column;gap:14px;font:400 18px/1.45 "Noto Serif SC",serif;letter-spacing:0.24em;height:164px;justify-content:center;';

    // English gloss note beside vertical lines
    const gloss = document.createElement("p");
    gloss.style.cssText =
      'margin:0;align-self:flex-end;flex:1 1 110px;font:italic 400 13.5px/1.6 "EB Garamond",Georgia,serif;max-width:24ch;';

    braceRow.append(braceSvg, vertBlock, gloss);

    // Quiet archival provenance row giving the tall folio sheet balanced graphic density
    const noteRow = document.createElement("div");
    noteRow.style.cssText =
      'display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;font:500 9.5px/1.45 "IBM Plex Mono",monospace;letter-spacing:0.08em;text-transform:uppercase;';
    const noteA = document.createElement("div");
    noteA.innerHTML = `<div style="opacity:0.55">STOCK</div><div>ARCHIVAL WASHI 90G</div>`;
    const noteB = document.createElement("div");
    noteB.innerHTML = `<div style="opacity:0.55">FIELD RECORDING</div><div>MONO · AMBIENT</div>`;
    noteRow.append(noteA, noteB);

    center.append(headBlock, braceRow, noteRow);

    // Foot band: live botanical spore-stem acoustic canvas
    const footWrap = document.createElement("div");
    footWrap.style.cssText = "display:flex;flex-direction:column;gap:6px;";
    const footMeta = document.createElement("div");
    footMeta.style.cssText =
      'display:flex;justify-content:space-between;gap:10px;font:500 8.5px/1.2 "IBM Plex Mono",monospace;letter-spacing:0.1em;';
    const footLeft = document.createElement("span");
    footLeft.textContent = "ACOUSTIC GROWTH";
    const footRight = document.createElement("span");
    footMeta.append(footLeft, footRight);

    const canvas = document.createElement("canvas");
    canvas.style.cssText = "display:block;width:100%;height:112px;cursor:crosshair;";
    footWrap.append(footMeta, canvas);

    body.append(topBar, center, footWrap);
    root.append(colophon, body);
    host.append(root);

    const g = canvas.getContext("2d")!;
    let cw = Math.max(200, ctx.width - 70);
    let ch = 78;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const tabBtns: HTMLButtonElement[] = [];

    const applyTheme = () => {
      const dark = light === "night";
      const paper = dark ? "#141519" : "#F4F3EC";
      const ink = dark ? "#ECEAE2" : "#1A1A1A";
      const soft = dark ? "rgba(236,234,226,0.58)" : "rgba(26,26,26,0.56)";
      const rule = dark ? "rgba(236,234,226,0.14)" : "#D6D4CC";
      const copper = dark ? "#D9925B" : "#B56734";

      root.style.background = paper;
      root.style.color = ink;
      colophon.style.borderRightColor = rule;
      colophon.style.color = soft;
      specNo.style.color = soft;
      braceRow.style.borderColor = rule;
      braceSvg.style.color = copper;
      gloss.style.color = soft;
      footMeta.style.color = soft;

      tabBtns.forEach((b, i) => {
        const active = i === plateIdx;
        b.style.background = active ? ink : "transparent";
        b.style.color = active ? paper : soft;
        b.style.borderColor = active ? ink : rule;
      });
    };

    const renderPlateContent = () => {
      const p = PLATES[plateIdx];
      specNo.textContent = `№ 04${plateIdx + 2}`;
      enHeading.textContent = p.enTitle;
      const copper = light === "night" ? "#D9925B" : "#B56734";
      zhSub.innerHTML = `<span style="display:inline-block;width:6px;height:6px;border-radius:50%;background:${copper}"></span><span>声韵标本 · ${p.zhTitle}</span>`;
      vertBlock.innerHTML = p.verticalLines.map((line) => `<span>${line}</span>`).join("");
      gloss.textContent = p.translation;
      footRight.textContent = p.freqLabel;
      applyTheme();
    };

    PLATES.forEach((p, i) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = `${p.id} · ${p.zhTitle}`;
      btn.style.cssText =
        'appearance:none;border:1px solid;border-radius:999px;padding:3px 9px;font:500 10px/1.2 "IBM Plex Mono","Noto Serif SC",monospace;cursor:pointer;transition:background .15s,color .15s;';
      btn.addEventListener("click", () => {
        plateIdx = i;
        ctx.audio.playPaper(0.45);
        renderPlateContent();
        ctx.wake();
      });
      tabs.append(btn);
      tabBtns.push(btn);
    });

    const sizeCanvas = () => {
      const r = canvas.getBoundingClientRect();
      cw = Math.max(180, r.width || ctx.width - 70);
      ch = ctx.focused ? 136 : 112;
      canvas.style.height = `${ch}px`;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(cw * dpr);
      canvas.height = Math.round(ch * dpr);
    };

    const drawWaves = () => {
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, cw, ch);
      const dark = light === "night";
      const ink = dark ? "rgba(236,234,226,0.72)" : "rgba(26,26,26,0.74)";
      const rule = dark ? "rgba(236,234,226,0.16)" : "rgba(26,26,26,0.16)";
      const copper = dark ? "#D9925B" : "#B56734";
      const p = PLATES[plateIdx];

      const baseY = ch - 12;
      g.strokeStyle = rule;
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(0, baseY + 0.5);
      g.lineTo(cw, baseY + 0.5);
      g.stroke();

      // Damped acoustic sine curve
      g.strokeStyle = dark ? "rgba(217,146,91,0.52)" : "rgba(181,103,52,0.48)";
      g.lineWidth = 1.15;
      g.beginPath();
      for (let x = 0; x <= cw; x += 3) {
        const u = x / cw;
        const env = Math.exp(-Math.abs(u - pointerX) * (pointerActive ? 3.2 : 1.6)) * (1 - u * p.damping);
        const y = baseY - 14 - Math.sin(u * Math.PI * 6 * p.baseFreq - phase * 2.1) * (ch * 0.24) * env;
        if (x === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.stroke();

      // Swaying botanical spore stems anchored along the frequency baseline
      const count = ctx.focused ? 34 : 22;
      for (let i = 0; i < count; i++) {
        const u = (i + 0.5) / count;
        const x = u * cw;
        const prox = Math.exp(-Math.pow((u - pointerX) * 4.5, 2));
        const hNorm =
          0.26 +
          0.42 * Math.abs(Math.sin(u * Math.PI * p.baseFreq + 0.4)) +
          (pointerActive ? prox * 0.28 : 0);
        const stemH = Math.min(ch - 18, hNorm * (ch - 16));
        const sway = Math.sin(phase * 1.45 + i * 0.55) * (3 + prox * 5);

        g.strokeStyle = ink;
        g.lineWidth = 0.95;
        g.beginPath();
        g.moveTo(x, baseY);
        g.quadraticCurveTo(x + sway * 0.45, baseY - stemH * 0.55, x + sway, baseY - stemH);
        g.stroke();

        g.fillStyle = i % 3 === 0 || prox > 0.45 ? copper : ink;
        g.beginPath();
        g.arc(x + sway, baseY - stemH, 2.0 + prox * 1.1, 0, Math.PI * 2);
        g.fill();
      }
    };

    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      pointerX = Math.max(0.05, Math.min(0.95, (e.clientX - r.left) / r.width));
      pointerActive = true;
      ctx.wake();
    };
    const onLeave = () => {
      pointerActive = false;
    };

    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerleave", onLeave);

    renderPlateContent();
    sizeCanvas();
    drawWaves();

    return {
      step(dt) {
        if (ctx.reducedMotion) return false;
        phase += dt;
        drawWaves();
        return true;
      },
      resize() {
        sizeCanvas();
        drawWaves();
      },
      setLight(next) {
        light = next;
        renderPlateContent();
        drawWaves();
      },
      destroy() {
        canvas.removeEventListener("pointermove", onMove);
        canvas.removeEventListener("pointerleave", onLeave);
        host.innerHTML = "";
      },
    };
  },
};
