import { repeat, sheet } from "../svg.ts";

export function patches(id: string): string {
  return sheet(id, "Operational Robot — field patches", "patches-art", `
    <defs>
      <filter id="${id}-shadow" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="9" stdDeviation="7" flood-color="#000" flood-opacity=".38"/></filter>
      <pattern id="${id}-weave" width="4" height="4" patternUnits="userSpaceOnUse"><path d="M0 0H4M0 2H4" stroke="#fff" stroke-opacity=".055" stroke-width=".6"/><path d="M0 0V4M2 0V4" stroke="#000" stroke-opacity=".12" stroke-width=".55"/></pattern>
      <pattern id="${id}-orange-thread" width="5" height="4" patternUnits="userSpaceOnUse"><rect width="5" height="4" fill="#f04416"/><path d="M0 .7H5" stroke="#ff7b39" stroke-opacity=".45" stroke-width=".7"/></pattern>
      <pattern id="${id}-white-thread" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="4" fill="#e9e9df"/><path d="M0 .6H4" stroke="#fff" stroke-opacity=".7" stroke-width=".6"/></pattern>
      <pattern id="${id}-cyan-thread" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="4" fill="#43ddd6"/><path d="M0 .7H4" stroke="#a4fff4" stroke-opacity=".35" stroke-width=".7"/></pattern>
    </defs>
    <rect width="800" height="1000" fill="#e9e9e5"/>
    <g class="patch patch-a" transform="translate(-55 112) rotate(-12 280 150)" filter="url(#${id}-shadow)">
      <rect width="570" height="306" rx="27" fill="#111211" stroke="#242522" stroke-width="11"/>
      <rect x="12" y="12" width="546" height="282" rx="19" fill="none" stroke="#5a5a50" stroke-width="2" stroke-dasharray="2 3"/>
      <rect width="570" height="306" rx="27" fill="url(#${id}-weave)"/>
      <g transform="translate(45 43)" fill="url(#${id}-orange-thread)">
        <path d="M0 34L25 5h63l13 18v103l-18 19H24L0 118zM120 5h78l13 18v103l-18 19h-73zM231 5h77l18 19v103l-19 18h-76z"/>
        ${repeat(12, (i) => `<rect x="345" y="${i * 11}" width="${112 - Math.abs(5.5 - i) * 4}" height="6"/>`)}
      </g>
      <text x="48" y="241" fill="#f0f0e7" font-size="48" font-weight="650" letter-spacing="-2.5">Operational</text><text x="48" y="287" fill="#f0f0e7" font-size="48" font-weight="650" letter-spacing="-2">Robot —</text>
      <g transform="translate(438 184)" fill="url(#${id}-white-thread)"><rect x="0" y="28" width="31" height="52"/><circle cx="59" cy="28" r="27"/><rect x="87" y="0" width="28" height="55"/><path d="M17 67h76v32H17z"/></g>
      <circle cx="358" cy="265" r="17" fill="none" stroke="#f04416" stroke-width="3"/><text x="358" y="276" fill="#f04416" font-size="30" text-anchor="middle">R</text>
    </g>
    <g class="patch patch-b" transform="translate(26 426) rotate(5 285 210)" filter="url(#${id}-shadow)">
      <rect width="568" height="424" rx="25" fill="#111210" stroke="#292923" stroke-width="11"/>
      <rect x="13" y="13" width="542" height="398" rx="18" fill="none" stroke="#666354" stroke-width="2" stroke-dasharray="2 3"/>
      <rect width="568" height="424" rx="25" fill="url(#${id}-weave)"/>
      <text x="188" y="60" fill="#f3dc41" font-size="27" font-weight="700" class="mono">NO.R-05590</text><circle cx="422" cy="48" r="21" fill="none" stroke="#f3dc41" stroke-width="3"/><text x="422" y="60" fill="#f3dc41" font-size="35" text-anchor="middle">R</text>
      <g transform="translate(105 85)" fill="none" stroke="url(#${id}-orange-thread)" stroke-width="6">
        <ellipse cx="180" cy="86" rx="177" ry="83"/><ellipse cx="180" cy="86" rx="128" ry="83"/><ellipse cx="180" cy="86" rx="75" ry="83"/>
        <path d="M3 86H357M180 3V169M51 42c71 32 187 32 258 0M51 130c71-32 187-32 258 0"/>
        ${repeat(9, (i) => `<path d="M139 ${49 + i * 10}h${82 - Math.abs(4 - i) * 7}"/>`)}
        <circle cx="180" cy="88" r="23" fill="url(#${id}-orange-thread)"/>
      </g>
      <g fill="#ed3924" font-weight="750" text-anchor="middle"><text x="284" y="303" font-size="28">RECORD FINANCIAL COMPANY</text><text x="284" y="339" font-size="28">OF NEW YORK CITY</text></g>
      <text x="32" y="390" fill="#ed258d" font-size="21" font-weight="700">NYC</text><rect x="112" y="354" width="379" height="48" rx="24" fill="#ed0075"/><text x="301" y="385" fill="#151512" font-size="23" font-weight="750" text-anchor="middle">DIGITAL RIGHTS SYSTEM</text><text x="514" y="390" fill="#ed3924" font-size="20" font-weight="700">USA</text>
      <text x="284" y="422" fill="#8c2696" font-size="20" font-weight="650" text-anchor="middle">ALL RIGHTS PRESERVED</text>
    </g>
    <g class="patch patch-c" transform="translate(595 198) rotate(10 90 270)" filter="url(#${id}-shadow)">
      <rect width="190" height="544" rx="23" fill="#f0df17" stroke="#151613" stroke-width="12"/>
      <rect x="13" y="13" width="164" height="518" rx="14" fill="none" stroke="#494415" stroke-width="2" stroke-dasharray="2 3"/>
      <rect width="190" height="544" rx="23" fill="url(#${id}-weave)"/>
      <g transform="translate(135 35) rotate(90)" fill="#111" font-weight="800" font-size="31" style="font-variation-settings:'wdth' 80"><text x="0" y="0">CODES HEALTH</text><text x="0" y="49">RECORD SAN FRANCISCO</text><text x="0" y="98">INTELLIGENCE — [A]</text></g>
      <circle cx="92" cy="467" r="35" fill="none" stroke="#111" stroke-width="5"/><text x="92" y="484" fill="#111" font-size="56" font-weight="700" text-anchor="middle">R</text>
    </g>
    <g class="patch patch-d" transform="translate(500 746) rotate(-34 175 145)" filter="url(#${id}-shadow)">
      <rect width="382" height="303" rx="25" fill="#0d1210" stroke="#202923" stroke-width="11"/>
      <rect x="13" y="13" width="356" height="277" rx="17" fill="none" stroke="#41615a" stroke-width="2" stroke-dasharray="2 3"/>
      <rect width="382" height="303" rx="25" fill="url(#${id}-weave)"/>
      <path d="M45 111l47-82 47 82z" fill="url(#${id}-cyan-thread)"/><g fill="url(#${id}-cyan-thread)" font-weight="650"><text x="160" y="115" font-size="43">SALT FLAT LABS INC</text><text x="162" y="156" font-size="20" class="mono">NON-HUMAN SYSTEMS</text><text x="162" y="187" font-size="20" class="mono">UNKNOWN — OBSERVED</text></g>
      <g transform="translate(48 214)" fill="url(#${id}-cyan-thread)">${repeat(4, (i) => `<rect x="${i * 14}" width="8" height="48"/>`)}</g>
    </g>
    <g class="patch patch-e" transform="translate(-61 890) rotate(15 250 110)" filter="url(#${id}-shadow)">
      <rect width="510" height="220" rx="19" fill="#f3f0e6" stroke="#c71928" stroke-width="12"/>
      <rect x="14" y="14" width="482" height="192" rx="11" fill="none" stroke="#c71928" stroke-width="2" stroke-dasharray="3 4"/>
      <g fill="#c71928" font-weight="800" font-size="37"><text x="55" y="76">INTERNAL RESEARCH</text><text x="55" y="119">UNIT — DEPLOYED</text><text x="55" y="162">FIELD DIVISION</text></g><circle cx="428" cy="156" r="42" fill="none" stroke="#c71928" stroke-width="8"/>
    </g>
  `);
}
