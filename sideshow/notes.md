# Sideshow

A 4:5 reel of speculative industrial identities. Native scrolling carries whole SVG pages upward: patches,
robotics, observation, night flight, thermal detection, orbital defence, machine intelligence, interception
and continuous security. The opening patches return after the last page so the loop never runs backward.

- `pages/`: one module per composition, each a complete 800 × 1000 SVG. `pages.ts` orders them and repeats
  the opening page at the end. `svg.ts` holds the sheet, escaping and repeated-mark helpers.
- `show.ts`: native scroll and snap, automatic advance, the seamless reset, keyboard and button navigation,
  page state and reduced motion. `?still` opens without autoplay; `?page=thermal` opens one page still.
- `stage.css`: the reel and shared SVG type and instrument animation. `style.css`: the page around it.
- `npm run sideshow`: the reel at http://localhost:5440/. `build.ts` compiles the modules beside the page;
  there are no image assets and no runtime packages.

## Rules

1. **A page is a complete composition.** Keep its own grid, scale and palette. Do not turn the reel into
   repeated sections of one landing page.
2. **Keep the 4:5 sheet intact.** The reel fits inside the window; it never crops a page to fill a phone.
3. **Draw the imagery.** Every visible mark is SVG geometry, type, pattern or filter. Do not use the video's
   extracted frames, remote images or raster textures in the work.
4. **Prefix internal ids.** A page function receives an instance id. Filters, patterns and masks use it, so
   the repeated opening page cannot collide with the first.
5. **Dense fields are deterministic.** Thermal dots and repeated marks are generated from fixed formulae;
   a rebuild must not reshuffle the art. Keep only visible dots in the DOM.
6. **Motion is the vertical pan.** Autoplay moves one page at a time. The duplicated patches settle before
   the instant reset to the opening page; never animate a return through all nine pages.
7. **A gesture takes control.** Wheel, touch and pointer input stop autoplay. Only the Play control resumes
   it. Keep native touch scrolling rather than interpreting gestures in JavaScript.
8. **Reduced motion opens still.** It also stops every instrument and scroll-linked patch drift. Active-page
   animation is paused on every other page.
9. **Type remains live.** Display copy and technical records stay selectable SVG text, using the self-hosted
   Cabinet Grotesk variable font and a local monospace stack. Important copy must read at the reel's size.
10. **Judge the whole reel.** `npm run check` and screenshots of every page at desktop and phone widths are
    part of a visual change. Test scroll, keys, controls, the loop and reduced motion in the browser.
