import { sheet } from "../svg.ts";

export function night(id: string): string {
  return sheet(id, "ZR-00 — night systems", "night-art", `
    <rect width="800" height="1000" fill="#f1f1ed"/>
    <g stroke="#777" stroke-width=".8" stroke-dasharray="5 4"><path d="M140 0V1000M720 0V1000M0 315H800M0 420H800M0 735H800"/></g>
    <g fill="#111" class="mono" font-weight="600">
      <text x="230" y="36" font-size="28" letter-spacing="1">[ ZR-00 / NIGHT SYSTEMS ]</text>
      <text x="-20" y="91" font-size="15">[B-02 ] / B-2A FLT SYS // 1989 AIRFRAME : SPIRIT USAF / STRATCOM SIG : REDUCED</text>
      <text x="140" y="173" font-size="34" letter-spacing="1">UNITED STATES OF AMERICA</text>
    </g>
    <g fill="#111" font-size="33" font-weight="700">
      <text x="86" y="735" transform="rotate(-90 86 735)">NORTHROP GRUMMAN</text>
      <text x="780" y="337" transform="rotate(90 780 337)">NORTHROP GRUMMAN</text>
    </g>
    <rect x="140" y="450" width="580" height="176" fill="#050505"/>
    <g fill="#f3f3ee" class="mono" font-size="25">
      <text x="157" y="491">VIS</text><text x="660" y="491">S1</text><text x="157" y="605">B2</text><text x="638" y="605">USA</text>
    </g>
    <g class="night-wing" transform="translate(-40 0)">
      <path d="M350 559L438 520Q458 511 470 500Q482 511 502 520L590 559L568 570L538 557L524 567L507 556L490 567L470 554L450 567L433 556L416 567L402 557L372 570Z" fill="#f3f3ee"/>
      <path d="M372 556L446 524 470 510 494 524 568 556M416 555L450 540 470 546 490 540 524 555" fill="none" stroke="#20211f" stroke-width=".8" opacity=".22"/>
    </g>
    <path class="night-scan" d="M140 462H720" stroke="#fff" stroke-width="1" opacity=".12"/>
    <g fill="#111"><text x="140" y="930" font-size="34" font-weight="650" class="mono">UNITED STATES OF AMERICA</text></g>
    <text x="-40" y="991" fill="#111" font-size="14" class="mono">RIT USAF / STRATCOM SIG : REDUCED CFG : FLYING WING SYS / REV.04   172 FT / WING</text>
    <g fill="#111"><circle cx="25" cy="1025" r="6"/><circle cx="305" cy="1025" r="6"/><circle cx="725" cy="1025" r="6"/></g>
  `);
}
