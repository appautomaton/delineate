import { paragraphs, repeat, sheet } from "../svg.ts";

export function observation(id: string): string {
  const screen = repeat(22, (row) => repeat(112, (column) => {
    const x = 112 + column * 6.2, y = 232 + row * 2.7;
    const radius = 0.35 + 1.15 * (1 - row / 22);
    return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${radius.toFixed(2)}"/>`;
  }));
  const radarDots = Array.from({ length: 8 }, (_, index) => {
    const angle = index * Math.PI / 4;
    return `<circle cx="${650 + 118 * Math.cos(angle)}" cy="${625 + 118 * Math.sin(angle)}" r="5"/>`;
  }).join("");
  return sheet(id, "Observation Corp — persistent sensing", "observation-art", `
    <rect width="800" height="1000" fill="#ecece7"/>
    <g fill="#111" class="micro">
      <circle cx="25" cy="28" r="6"/><circle cx="305" cy="28" r="6"/><circle cx="725" cy="28" r="6"/>
      ${paragraphs(25, 49, ["OPERATIONS DIVISION 01", "ADVANCED DETECTION UNIT", "DOCUMENT CONTROL REV.03"], 10)}
      ${paragraphs(305, 49, ["FIELD INTELLIGENCE DIVISION", "SENSOR SYSTEMS PROGRAM", "PROGRAM MANAGEMENT OFFICE"], 10)}
      ${paragraphs(650, 49, ["OBSERVATION CORP", "[ SYSTEMS ENGINEERING OFFICE ]", "EST. 2020 — NYC / USA"], 10)}
    </g>
    <rect x="24" y="106" width="145" height="19" fill="#111"/><text x="96.5" y="119" fill="#ecece7" font-size="8" text-anchor="middle" class="mono">[ ADVANCED DETECTION UNIT ]</text>
    <g fill="#111" font-weight="850" font-size="69" letter-spacing="-4" style="font-variation-settings:'wdth' 72">
      <rect x="300" y="105" width="403" height="60" fill="#f4e90d"/><text x="298" y="158" textLength="403" lengthAdjust="spacingAndGlyphs">OBSERVATION</text>
      <rect x="300" y="174" width="403" height="60" fill="#f4e90d"/><text x="298" y="227">CORP</text><text x="584" y="227">NYC</text>
    </g>
    <rect x="0" y="210" width="140" height="91" fill="#ff2b0a"/><text x="24" y="207" font-size="60" font-weight="750" letter-spacing="-4">001</text>
    <g fill="#111">${screen}</g>
    <g fill="#111">
      <text x="25" y="353" font-size="31" font-weight="750">SYS.</text><text x="25" y="384" font-size="31" font-weight="750">LAYER</text>
      <text x="305" y="353" font-size="31" font-weight="750">SIG.</text><text x="305" y="384" font-size="31" font-weight="750">NODE</text>
      <text x="580" y="383" font-size="70" font-weight="300">|</text>
      ${paragraphs(25, 411, ["Observation Corp develops advanced", "sensing and awareness systems for", "environments where incomplete", "information creates operational risk.", "Our technology is designed to detect", "meaningful activity earlier, maintain", "persistent awareness, and transform", "fragmented sensor inputs into a", "clear understanding of the field.", "", "Modern operating environments are", "increasingly defined by complexity.", "Autonomous systems, distributed", "threats and compressed decisions", "create conditions that are difficult", "to read. Individual observations", "become connected events. Movement", "becomes behaviour. Signals become", "context. The result is an operational", "picture that evolves as the", "environment changes.", "", "Our systems combine detection,", "classification, tracking and", "information into a continuous layer.", "Observation must move at the same", "speed as the environment itself."], 11.2, "bodycopy")}
      ${paragraphs(305, 411, ["Observation Corp. // [ Advanced", "Sensing + Field Intelligence ] //", "Program Office 01 / System Family", "OBS // Status. [ Active ]", "", "Modern environments produce an", "extraordinary volume of information", "across multiple sensor types,", "platforms and locations. The", "challenge is not simply collecting", "additional data. It is identifying what", "matters, connecting separate", "observations, and transforming", "those signals into a coherent", "understanding of the field.", "", "[ System Objective // Reduce", "Uncertainty ]", "", "Detection, classification, tracking,", "correlation, and system-level", "awareness are treated as parts of a", "continuous process rather than", "isolated events. Each observation", "contributes to a larger operational", "picture that changes as the", "environment changes."], 11.2, "bodycopy")}
      ${paragraphs(670, 334, ["SURVEILLANCE + DETECTION", "", "SYS-ID // OBS-001 NET", "", "DISTRIBUTED MODE / PERSISTENT ENV", "", "CONTESTED STATUS"], 12, "micro")}
    </g>
    <g transform="translate(0 -4)" stroke="#111" fill="none">
      <circle cx="650" cy="625" r="126" stroke-width="1"/><circle cx="650" cy="625" r="116" stroke-width=".5" stroke-dasharray="2 5"/>
      <path d="M650 489V761M514 625H786" stroke-width=".5" opacity=".45"/>
      <g class="observation-sweep"><path d="M650 625L650 499A126 126 0 0 1 713 514Z" fill="#ff2b0a" opacity=".12" stroke="none"/><path d="M650 625V499" stroke="#ff2b0a"/></g>
      <rect x="614" y="589" width="72" height="72" fill="#111" stroke="none"/><g class="observation-nodes">${radarDots}</g>
    </g>
    <g transform="translate(18 842)" fill="#050505">
      <path fill-rule="evenodd" d="M28 0H200L228 28V162L200 190H28L0 162V28ZM70 54V128H158V54Z"/>
      <path d="M0 80H54V98H0ZM174 80H228V98H174Z" fill="#ecece7"/>
      <path fill-rule="evenodd" d="M260 0H412L444 32V74L424 94L444 114V158L412 190H260ZM316 48V79H391L403 67V60L391 48ZM316 111V142H391L403 130V123L391 111Z"/>
      <path d="M260 80H300V98H260Z" fill="#ecece7"/>
      <path d="M528 0H748V54H582V72H748V190H508V136H674V118H508V0Z"/>
      <path d="M508 0H542L526 18H508ZM714 190H748L732 172H714Z" fill="#ecece7"/>
    </g>
  `);
}
