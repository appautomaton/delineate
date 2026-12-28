---
name: optical-mesh
description: >
  Make or change Mesh Gradient (mesh/): a pure 4-tile 8+4 asymmetric WebGL2 GLSL 300 es optical mesh Bento
  Grid with OKLab color science, delineate's own sans throughout, autonomous
  vertical backlit-vessel scrolling, nonlinear spring scroll & morph motion, and Day/Night optical physics —
  01 Frosted Halo (a frosted ring, sharp at one edge and dissolving at the other), 02 Thin-Film Crystal (one
  piece of real glass, cut or cast, standing on a seamless studio floor with its shadow and caustic; four solids,
  three kinds of glass, Day and Night), 03 Atmospheric Plumes (three Swiss posters with colour rising through
  them like warm air through silk), and 04 Backlit Vessels (six glowing vessels of milky glass, each in its own colour,
  gliding through a dark room, seen through a lens). Use for adding or tuning an
  optical plate, adjusting OKLab palettes, bento grid responsiveness,
  nonlinear scroll-spring motion, blur and focus, silk folds, glow and haze, glass solids, refraction, thin-film
  dispersion, shadows and caustics, superellipse
  Fresnel rims, variable-font optical mechanics, Day/Night transfer physics, or landing-card performance, even
  if the user never says "skill".
---

# Optical mesh

A pure 4-tile `8 + 4` asymmetric Bento Grid of physical light over colour fields — proving why next-generation
mesh gradients belong to optics, advection, and glass rather than static CSS radial blurs or noisy banners.
Read `mesh/notes.md` first for the module map and shared layout contracts.

## The bar (anti-slop laws)

- **Raise the making, keep the picture.** The composition, the colours, the drawn things and the air of a tile are given.
  "More refined" is asked of the light, the edges, the resolution and the motion; it is never leave to put another
  picture there. Before touching a tile, photograph it as it stands; when done, lay the two side by side. If the old one
  is not known again at once, start over.
- **Zero banner, zero hero, zero header — four silent optical worlds fitting one desktop viewport.** Start
  directly at the top on gallery stone (`#F2F1EC` Day / `#04060B` Night): left 8 columns hold `01 Frosted Halo`
  (`span 4`) + `02 Thin-Film Crystal` (`span 4`) above wide `03 Atmospheric Plumes` (`span 8`); right 4 columns
  span both rows as a full-height `#070A10` Turrell obsidian vertical totem (`04 Backlit Vessels`). Place
  `delineate / Mesh Gradient` and global controls (`Palette` swatch · `Drift/Still` · `Night/Day` · `Source` ·
  `Skill`) on one frameless bare-ground colophon line beneath the grid — never inside a coloured gradient card.
- **Radical chrome restraint — zero developer jargon.** Never dump `GLSL 300 ES`, `IOR`, `OPD`, watermarks, or
  control instructions onto the art. Every tile carries only its quiet `01`–`04` tabular index, title, and
  inline specimen strip (`04` keeps its top-right completely empty above `Reeded`'s flutes).
- **One sans, delineate's own (`ductus/`).**
  - Link `../type/type.css`, as every work does, and set nothing in another face.
  - Set tile titles (`13.5 px`, `font-weight: 540`), all 3 Plume poster headlines (`560` paper vs `450` obsidian
    halation compensation), and all 6 Lantern vessel labels (`560 → 300` optical DOF on `contain: layout
    style` spans, quantized to integer steps) by `font-weight`.
  - Set `01`–`04` indices in tabular figures. A poster is held up by its type: its headline is a tenth of the sheet's
    width, the small texts are never under `8` and `9.5 px`, a sheet narrower than `170 px` carries its headline alone,
    and dashes are drawn rules (`.plume-rule`). No light may reach the words.
- **`01 Veil` lies on the ground; `02 Prism` stands on it.**
  - Both share `uGround` (`#FCFCFB` Day / `#070913` Night), and the tile meets the page's colour without a seam. NEVER
    paint a backdrop or a coloured box.
  - The crystal is one solid object that weighs something. It needs all three: the floor, a soft shadow that is tight
    at the foot and wide far off, and the coloured light it throws into that shadow. Take one away and it is a
    rendering of a gem, not glass.
  - Colour comes from inside: from how far light goes through the body, from what the back walls show, and from the
    seams, where each facet shows the inside at another angle. Faces are large and quiet; a seam is one thin line.
  - The lamps are large and soft. A highlight is the picture of a lamp in the glass, with its shape and its soft edge,
    never a round white dot.
- **Nonlinear spring scroll, staggered morphing & autonomous vertical Lantern glide.**
  - Feed passive scroll deltas via power-law impulse (`|dy|^1.3`) into an underdamped `scrollSurge` `Spring`
    (`ω = 14, ζ = 0.34`) driving Veil defrost tilt + strong-flick morph, Prism turning on its foot, Plume
    thermal updraft surge, and subtle Lantern shimmer.
  - Stagger autonomous changes (`Veil ~4.2 s`, `Prism 8 s` offset `2.3 s`). Prism's next solid is cut out of the one
    that stands there; it is not a blend of two shapes.
  - On `Lantern`, hold razor-sharp center lock for `2.6 s` in `Drift` mode before launching an elastic spring
    step vertically (`scroll.target += 1` with a velocity impulse, which the open shutter catches); pause
    immediately on hover/drag/click and resume `3.8 s` after leave without trapping mobile `pan-y` scroll.
- **Four optical plates:**
  1. **01 — Veil (`shaders/veil.ts`)**: a ring of frosted glass seen so near that only its upper right is in focus. Four
     outlines (`squircle`, `circle`, `reuleaux`, `pentagon`), each the smooth greatest of a few half planes, and rounder
     where it is more out of focus; two blurs, a wide one outside and a narrow one at the inner lip; one bright polished
     line where it is sharp. No crease, no noise at the edge, and no end to be seen in the tile.
  2. **02 — Prism (`crystal.ts` + `shaders/prism.ts`, shapes `0..3`)**: `crystal.ts` holds the solids as cuts
     (`SOLIDS`), the three kinds of glass (`GLASSES`: Dichroic, clear with a wedge of film on each facet; Opal,
     sandblasted with a drop of coral inside; Helios, cast in two colours), and the lamp and camera. The shader meets
     them in closed form: light through the solid into a small map of the floor, then the floor, then the glass, four
     walls deep. Rounded edges come from `skin()`, which runs one cut's face into the next over a small width.
  3. **03 — Plume (`shaders/plume.ts`)**: three posters. The wash fills its sheet from the left and leaves the upper right
     open; the bloom stands under clean paper, no higher than a third; the light stands in the dark and is white where it
     crosses. All of it is made of `fold`. Warm and cool lie side by side and never turn grey (`hueOf`), and nothing
     bright comes behind the words. The palettes are in `PALETTES.plume`, and drift on unless the reader has picked one.
  4. **04 — Lantern (`shaders/lantern.ts`)**: six vessels (`n = 4.6`): rose and tangerine, sapphire, phosphor green, ivory
     and amber, orchid over plum, tangerine with reeds. Milk in the wall, one bright line at the outline, a fine drawn
     thing within, and light that runs out into the room. The neighbours are out of focus and still to be known by what
     is in them.
- **Strict GPU & scroll efficiency, 60 fps while anything moves, silent off-screen.**
  - On `mesh/`, each of the 4 tiles compiles only its own shader via `new MeshRenderer(canvas, { plates })`,
    draws at no more than its DPR cap (`plume: 2`, `veil: 2`, `lantern: 1.65`, `prism: 1.65`) and at **60 fps** for as long
    as anything moves in view, for slow motion is where a missing picture is seen most, and sleeps completely
    off-screen via `IntersectionObserver` + `document.hidden` (`0`
    off-screen draws).
  - On `delineate`'s landing card (`card.ts`), one or two of the 4 plates are out at a time, each dealt a palette and a shape
    the page has, and come and go at random; they share ONE `MeshRenderer` WebGL2 context via
    `gl.scissor` + `gl.viewport` with `ResizeObserver`-cached rects (zero `getBoundingClientRect` in RAF),
    drawing at **60 fps**, or 24 while the page itself scrolls (`0` off-screen draws).

## The task

- **Tuning an optical plate**: edit `mesh/shaders/<plate>.ts` and verify with `?plate=<plate>&still` across
  `?light=day`, `?light=night`, `?palette=0|1|2`, and `?shape=0..5`.
- **Changing a crystal or its glass**: edit `mesh/crystal.ts`. Look at one object large first (1200 px, one glass, one
  light) until a photographer would believe it, then at all four solids in all three glasses, Day and Night, at three
  or more turns, half way from one solid to the next, and at the tile's real size. Count its cost again, as the lowest
  of several runs, each picture forced into its own render pass (`readPixels` into a buffer): on Apple's GPUs opaque
  pictures drawn over one another are thrown away unseen, and the reading is nothing.
- **Adding or refining a curated palette**: edit `mesh/palette.ts` using OKLab-verified Day/Night 5-stop
  tuples; inspect every tile in both lights for zero clipped noise or muddy mid-tones.
- **Adjusting bento grid layout, vertical Lantern auto-scroll, or variable typography**: edit `mesh/physics.ts`,
  `mesh/show.ts`, `mesh/main.ts`, `mesh/stage.css`, and `mesh/style.css`.
- **Updating the landing-page card**: edit `mesh/card.ts` and `mesh/card.css`, keeping every plate in
  one shared WebGL2 canvas, its bare parts exactly the page's `--paper`, and `data-theme` sync.

## Done means

`npm run check` and `npm run site` pass with zero TypeScript or console errors, and in real GPU Chrome on
`npm run mesh` (http://localhost:5400/):
- Confirm `AppAutomaton Sans` reports `status === "loaded"` and no page asks another host for a font.
- Inspect the pure 4-tile `8 + 4` Bento Grid across **Desktop (`1440 × 900`, Day & Night)**, **Tablet
  (`820 × 1180`)**, and **Mobile (`390 × 844`)**, confirming:
  - Zero `#horizon` banner, zero coloured box behind controls, and all 4 live optical tiles + frameless
    colophon fit cleanly in one `1440 × 900` desktop viewport.
  - `01 Frosted Halo` and `02 Thin-Film Crystal` share pure `#FCFCFB` porcelain / `#070913` obsidian ground, and
    neither shows where its tile ends.
  - `02 Thin-Film Crystal` stands: shadow and caustic lie on the floor, no point of it flickers or stands alone, no
    corner pops when one solid is cut from another, and `?still` draws nothing after the first picture.
  - `03 Atmospheric Plumes` can be read at arm's length, every word of it; its three texts begin at the same distance from
    their sheets' edges; and Night Sheet 01 keeps its ink contrast.
  - `04 Backlit Vessels` spans full height on the right in `#070A10` obsidian with a clean empty top-right
    corner, auto-scrolls vertically every `2.6 s`, pauses on hover, and snaps
    labels sharp (`wght 560`, `filter: none`) at center lock.
  - Off-screen tiles burn `0` `gl.drawArrays` calls; `.mesh-host` on `site/dist/index.html` and
    `site/dist/mesh/card.jpg` render cleanly.
