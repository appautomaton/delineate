import { paragraphs, repeat, sheet } from "../svg.ts";

export function continuous(id: string): string {
  const star = repeat(65, (index) => {
    const t = index / 64, y = 37 + t * 218;
    const envelope = 1 - Math.abs(2 * t - 1);
    const half = 6 + envelope * 180 + (index % 3) * 7;
    return `<path d="M${260 - half} ${y}H${260 + half}"/>`;
  });
  return sheet(id, "Star-1 — continuous autonomous security", "continuous-art", `
    <defs><pattern id="${id}-screen" width="5" height="5" patternUnits="userSpaceOnUse"><rect width="5" height="5" fill="#d82b13"/><circle cx="2.5" cy="2.5" r="1.35" fill="#47130d"/></pattern></defs>
    <rect width="800" height="1000" fill="#141513"/>
    <rect x="510" width="115" height="1000" fill="#0e0f0d"/>
    <rect x="625" width="175" height="1000" fill="url(#${id}-screen)"/>
    <g class="star-wave" stroke="#eeeeE8" stroke-width="2.2">${star}</g>
    <path d="M145 128H500" stroke="#eeeeE8" stroke-width="2"/>
    <text x="29" y="54" fill="#f0f0ea" font-size="30" font-weight="450" letter-spacing="-1.5">Star-1™</text>
    <text x="29" y="229" fill="#e8e8e2" font-size="18" font-weight="350">Web app security without an endpoint</text>
    <path d="M0 256H510M0 765H510M254 765V1000" stroke="#767772" stroke-width=".7"/>
    <text x="28" y="346" fill="#efefe9" font-size="73" font-weight="350" letter-spacing="-4">Continuous</text>
    <g class="mono" font-size="9.5" fill="#b7bab2">
      <rect class="terminal-scan" x="24" y="390" width="462" height="18" fill="#d8ffe0" opacity=".055"/>
      ${paragraphs(30, 405, ["[ 00:21:08 ] AGENT: STARONE", "[ 00:21:09 ] TARGET: ASSETS.PROD.COMPANY.COM", "[ 00:21:10 ] VULNERABILITY TYPE: PUBLIC S3 OBJECT", "[ 00:21:11 ] EXPLOIT PROBABILITY: 0.78", "[ 00:21:12 ] RECOMMENDATION: REMOVE PUBLIC ACLS AND USE SIGNED URLS", "[ 00:21:13 ] STATUS: MITIGATED"], 15)}
      ${paragraphs(30, 535, ["[ 00:29:44 ] AGENT: STARONE", "[ 00:29:45 ] TARGET: AUTH.INTERNAL.COMPANY.NET", "[ 00:29:46 ] VULNERABILITY TYPE: WEAK TLS CIPHER SUITES", "[ 00:29:47 ] EXPLOIT PROBABILITY: 0.63", "[ 00:29:48 ] RECOMMENDATION: ENFORCE MODERN TLS CONFIGURATION", "[ 00:29:49 ] STATUS: UNDER REVIEW"], 15)}
      ${paragraphs(30, 665, ["[ 00:41:02 ] AGENT: STARONE [S1]", "[ 00:41:03 ] TARGET: DB.SERVICES.COMPANY.LOCAL", "[ 00:41:04 ] VULNERABILITY TYPE: SQL INJECTION PATTERN DETECTED", "[ 00:41:05 ] EXPLOIT PROBABILITY: 0.68", "[ 00:41:06 ] RECOMMENDATION: USE PARAMETERIZED QUERIES", "[ 00:41:07 ] STATUS: CONTAINED"], 15)}
    </g>
    <text x="30" y="742" class="mono" font-size="9" fill="#92958d">CYCLE IN MOTION</text>
    <g fill="#dedfd8" class="mono" font-size="13" letter-spacing="2"><text x="30" y="810">STARONE_AGENT //</text><text x="30" y="834">SELF-LEARNING_MODE:</text><text x="30" y="858">ENABLED</text></g>
    <path d="M30 881H220" stroke="#777"/><text x="30" y="918" fill="#c4c6bd" font-size="14">Continuous validation ensures</text><text x="30" y="938" fill="#c4c6bd" font-size="14">that your systems remain as</text><text x="30" y="958" fill="#c4c6bd" font-size="14">secure six months from now as</text><text x="30" y="978" fill="#c4c6bd" font-size="14">they were six minutes ago.</text>
    <g transform="translate(385 882)" fill="#efefe9"><text x="0" y="0" font-size="116" font-weight="700" letter-spacing="-8" style="font-variation-settings:'wdth' 65">S1</text>${repeat(17, (i) => `<rect x="-85" y="${-78 + i * 9}" width="${110 + (i % 4) * 20}" height="3" fill="#141513"/>`)}</g>
    <g font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="9" fill="#141513">
      ${["CONTINUOUS MONITORING SYSTEM", "ALWAYS WATCHING", "CYBER DEFENSE", "STARONE DIV. / U.S.A.", "NO END POINT IN SIGHT", "AGENTS: ACTIVE", "DEPLOYED EVERYWHERE", "ONGOING —"].map((label, i) => `<g transform="translate(518 ${i * 126 - 10})"><rect width="15" height="103" fill="#eeeeE8"/><text x="11" y="96" transform="rotate(-90 11 96)">${label}</text></g>`).join("")}
    </g>
    <text x="718" y="962" transform="rotate(-90 718 962)" fill="#59e7ee" font-size="135" font-weight="350" letter-spacing="-5">STAR-1</text>
  `);
}
