---
name: sideshow
description: >
  Make or change Sideshow (sideshow/): a 4:5 vertical reel of speculative industrial identity pages drawn
  entirely in SVG—engineering schematics, surveillance documents, thermal dot fields, orbital identities,
  technical editorial spreads and embroidered patches. Use for a new page or identity, a drawing, palette,
  type treatment, transition, autoplay or scrolling behaviour, or a stage that must work better on touch,
  keyboard or reduced motion, even if the user never says "skill".
---

# Sideshow

A reel of pages, not a landing page. `sideshow/notes.md` maps the modules and holds the rules a change must
keep; read it first.

## The bar

- **The page is the unit.** Every sheet is a complete 4:5 composition with its own grid, scale and palette.
  Do not force the pages into a shared card, hero or section template.
- **Type is drawing.** Use Cabinet Grotesk's weight axis deliberately. Let display lines touch, crop or
  span the grid; microcopy and machine records stay precise in the local monospace stack.
- **Every mark has a job.** Rules expose the layout grid, arrows measure a drawing, dots form an image or
  screen, and labels identify a system. Never add technical decoration merely to fill space.
- **All imagery is SVG.** Geometry, type, halftones and filters; no raster frame from the reference and no
  image dependency. A drawing must read at the reel's size, not only when its source is opened.
- **Black and white sheets alternate.** Spot colour belongs to the identity on the page. The reel's force
  comes from these changes of scale, light and colour, not from transition effects.
- **The motion is a vertical pan.** Native scrolling and scroll snap carry the pages. Autoplay advances one
  page at a time and the repeated opening sheet closes the loop without a backward race.
- **The reader can take over.** Wheel, touch and keyboard navigation work; explicit playback controls pause
  or resume the reel. Reduced motion opens still and removes ambient instrument movement.

## The task

- **A page**: add a module under `sideshow/pages/`, export a titled SVG string, and place it in `PAGES` in
  `sideshow/pages.ts`. Keep a 800 × 1000 viewBox and make its important geometry safe under cropping.
- **A drawing**: work in the page's own module or beside it. Prefer reusable geometry for repeated marks;
  generate dense fields deterministically so a rebuild does not change the image.
- **The reel**: `show.ts` owns scrolling, playback, the seamless loop, active-page state and controls. Keep
  navigation on the platform; do not replace touch scrolling with pointer-event gestures.
- **The look**: `stage.css` holds only the stage and shared page primitives. A page's own SVG holds its art
  direction. Check both wide and narrow viewports before judging a change.

## Done means

`npm run check` passes, and on `npm run sideshow` every page reads as a deliberate composition at desktop
and phone sizes. Scroll, swipe, arrows, page keys, play/pause and the loop work; reduced motion stays still;
no page depends on an image or runtime package. Judge screenshots of the whole reel, not only its first
page. Then tell the user what to look at.
