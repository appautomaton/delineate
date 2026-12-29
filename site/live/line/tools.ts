// What each hand is held by, its tip at the lower left corner of a 92 px square: a wax crayon, a felt pen, a needle, a
// burin, a type slug, a glass rod, a pair of scissors, a long beading needle and a broad-nibbed pen.

import { HANDS, type HandName } from "./hands.ts";

const TOOLS: Record<HandName, string> = {
  crayon:
    `<g transform="translate(0 92) rotate(-52)"><path d="M0 0L17-5.6V5.6Z" fill="var(--wax)"/><path d="M15-6.6L30-9V9L15 6.6Z" fill="var(--wax)"/><rect x="30" y="-9.5" width="78" height="19" rx="2" fill="var(--wax)"/><rect x="38" y="-9.5" width="58" height="19" fill="#E9E2CF"/><path d="M38-6.2H96M38 6.2H96" stroke="var(--wax)" stroke-width="1.3"/><rect x="30" y="-9.5" width="78" height="5" fill="#fff" opacity=".16"/></g>`,
  stem:
    `<g transform="translate(0 92) rotate(-52)"><path d="M0 0L7-1.4V1.4Z" fill="#222"/><path d="M6-2L20-5V5L6 2Z" fill="#C9C7BE"/><rect x="20" y="-6.5" width="92" height="13" rx="6.5" fill="#5F844A"/><rect x="20" y="-6.5" width="13" height="13" fill="#F2EFE6"/><rect x="36" y="-4.6" width="68" height="2.6" rx="1.3" fill="#fff" opacity=".35"/></g>`,
  thread:
    `<g transform="translate(0 92) rotate(-52)"><path d="M0 0C24-2.6 62-3.8 96-3.4C102-3.2 102 3.2 96 3.4C62 3.8 24 2.6 0 0Z" fill="#B9BCBF"/><path d="M0 0C24-2.6 62-3.8 96-3.4C99-3.3 100-2 100-.6C64-1.6 26-1 0 0Z" fill="#F4F5F5"/><ellipse cx="89" cy="0" rx="6.5" ry="1.35" fill="#4B4335"/><path d="M89 0C98-12 112-6 108 8S92 22 104 30" fill="none" stroke="#C99B34" stroke-width="2.4" stroke-linecap="round"/></g>`,
  burin:
    `<g transform="translate(0 92) rotate(-46)"><path d="M0 0L9-4.2L62-3.2V3.2L5 2.4Z" fill="#8F959A"/><path d="M0 0L9-4.2L62-3.2V-.6L8-.8Z" fill="#DADDDF"/><rect x="60" y="-5" width="8" height="10" rx="1.5" fill="#B88A48"/><path d="M68-6C78-14 100-16 108-6C113 2 108 12 98 12H74C70 12 68 9 68 6Z" fill="#7B4A2B"/><path d="M71-6C80-12 98-13.5 105-5" fill="none" stroke="#C08A5D" stroke-width="2" stroke-linecap="round" opacity=".8"/></g>`,
  letters:
    `<g transform="translate(0 92) rotate(-52)"><path d="M0-7H7V7H0Z" fill="#1B1B19"/><rect x="6" y="-9.5" width="84" height="19" rx="1.5" fill="#A7A59E"/><rect x="6" y="-9.5" width="84" height="6" fill="#D8D6CF"/><rect x="22" y="-9.5" width="3" height="19" fill="#77756E"/><rect x="29" y="-9.5" width="3" height="19" fill="#77756E"/></g>`,
  glass:
    `<defs><linearGradient id="line-glass" x1="0" x2="1"><stop stop-color="#FF8A5C"/><stop offset=".5" stop-color="#B062F0"/><stop offset="1" stop-color="#5B7CFF" stop-opacity=".25"/></linearGradient></defs><g transform="translate(0 92) rotate(-52)"><path d="M0 0C6-8 14-9 24-6H104A6 6 0 0 1 104 6H24C14 9 6 8 0 0Z" fill="url(#line-glass)"/><path d="M12-4C40-5 78-3.6 102-3.4" stroke="#fff" stroke-width="2.2" stroke-linecap="round" fill="none" opacity=".85"/></g>`,
  paper:
    `<g transform="translate(0 92) rotate(-50)"><path d="M-2 1L60-7L64-1L4 3Z" fill="#C4C8CB"/><path d="M-2-1L60 7L64 1L4-3Z" fill="#E8EAEB"/><circle cx="58" cy="0" r="2.6" fill="#6E7276"/><path d="M60-4C72-8 76-20 90-20S106-6 92-4S72-2 62 3" fill="none" stroke="#7A1E20" stroke-width="6" stroke-linejoin="round"/><path d="M60 4C72 8 76 20 90 20S106 6 92 4S72 2 62-3" fill="none" stroke="#8E2A2B" stroke-width="6" stroke-linejoin="round"/></g>`,
  beads:
    `<g transform="translate(0 92) rotate(-52)"><path d="M0 0L104-1.5C109-1.6 109 1.6 104 1.5Z" fill="#AEB2B6"/><path d="M0 0L104-1.5C107-1.6 108-1 108-.4Z" fill="#F4F5F5"/><ellipse cx="101" cy="0" rx="4.5" ry=".7" fill="#4B4335"/><path d="M101 0C110-12 124-4 118 9S100 24 112 34" fill="none" stroke="#2C3A72" stroke-width="1.8" stroke-linecap="round"/><g stroke="#00000022" stroke-width=".6"><ellipse cx="26" cy="0" rx="2" ry="4.4" fill="#B78B3A"/><circle cx="35" cy="0" r="7.4" fill="#E04A33"/><ellipse cx="44" cy="0" rx="2" ry="4.4" fill="#B78B3A"/><circle cx="53" cy="0" r="7" fill="#38A89E"/><ellipse cx="62" cy="0" rx="2" ry="4.4" fill="#B78B3A"/></g><g fill="#fff" opacity=".6"><circle cx="33" cy="-3" r="1.7"/><circle cx="51" cy="-3" r="1.6"/></g></g>`,
  nib:
    `<g transform="translate(0 92) rotate(-52)"><path d="M0-3.6L1.6-4.6L24-8.4C30-8.6 34-6.6 40-5.4V5.4C34 6.6 30 8.6 24 8.4L1.6 4.6L0 3.6Z" fill="#8F959A"/><path d="M0-3.6L1.6-4.6L24-8.4C30-8.6 34-6.6 40-5.4V-.4H0Z" fill="#DADDDF"/><path d="M0 0H22" stroke="#4B4F53" stroke-width=".9"/><circle cx="24" cy="0" r="1.9" fill="#4B4F53"/><rect x="37" y="-5.8" width="9" height="11.6" rx="1.2" fill="#B88A48"/><rect x="37" y="-5.8" width="9" height="3.6" rx="1.2" fill="#DDB877"/><path d="M46-5.6C54-8 64-7.4 76-5.4L112-2.4C115-2.2 115 2.2 112 2.4L76 5.4C64 7.4 54 8 46 5.6Z" fill="#1D5A3B"/><path d="M50-4.4C58-6 66-5 78-3.4L108-1.2" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round" opacity=".4"/></g>`,
};

/** The nine tools as one element, showing whichever `take` last named. */
export function toolbox(): { element: HTMLElement; take(hand: HandName): void } {
  const element = Object.assign(document.createElement("div"), { id: "pen" });
  element.setAttribute("aria-hidden", "true");
  element.innerHTML = Object.keys(HANDS).map((hand) => `<svg viewBox="0 0 92 92">${TOOLS[hand as HandName]}</svg>`).join("");
  let held: Element | null = null;
  return {
    element,
    take(hand) {
      const next = element.children[HANDS[hand]];
      if (next === held) return;
      held?.classList.remove("on");
      next.classList.add("on");
      held = next;
    },
  };
}
