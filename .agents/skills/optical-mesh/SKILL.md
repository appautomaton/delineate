---
name: optical-mesh
description: >
  Make or change Mesh Gradient (mesh/): a pure 4-tile 8+4 asymmetric WebGL2 GLSL 300 es optical mesh Bento
  Grid with OKLab color science, delineate's own sans throughout, autonomous
  vertical backlit-vessel scrolling, nonlinear spring scroll & morph motion, and Day/Night optical physics —
  01 Frosted Halo (a thick standing ring of glass, frosted in front and polished round its edges, in four
  outlines and three kinds of glass), 02 Thin-Film Crystal (one piece of real glass, cut or cast, standing on a seamless studio floor with its shadow and caustic; four solids,
  three kinds of glass, Day and Night), 03 Atmospheric Plumes (one uncut stream of coloured smoke, thin sheets
  carried by a small solved air, which a hand parts), and 04 Backlit Vessels (a full-height dark room with six solid
  blocks of cast glass, a lamp behind each and a cut in its back, gliding one by one through an open shutter). Use
  for adding or tuning an optical plate, adjusting OKLab palettes, bento grid responsiveness, motion blur,
  nonlinear scroll-spring motion, frosted glass, smoke and moving air, glass solids and vessels, refraction, thin-film
  dispersion, shadows and caustics, cut and cast relief, variable-font optical mechanics, Day/Night transfer physics, or landing-card performance, even
  if the user never says "skill".
---

# Optical mesh

A pure 4-tile `8 + 4` asymmetric Bento Grid of physical light over colour fields — proving why next-generation
mesh gradients belong to optics, advection, and glass rather than static CSS radial blurs or noisy banners.
Read `mesh/notes.md` first for the module map and shared layout contracts.

## The bar (anti-slop laws)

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
  - Set tile titles (`13.5 px`, `font-weight: 540`) and all 6 Lantern vessel names (`560` at rest to `300` far off, on `contain: layout
    style` spans, in whole steps, always sharp and in the thick glass under the lamp) by `font-weight`.
  - Set `01`–`04` indices in tabular figures.
- **`01 Veil` and `02 Prism` stand on one floor; `04 Lantern` hangs before a wall.**
  - Veil and Prism share one studio (`shaders/studio.ts`): one lamp, one floor, `uGround` (`#FCFCFB` Day / `#070913`
    Night), and the tile meets the page's colour without a seam. NEVER paint a backdrop or a coloured box.
  - Each is one solid object that weighs something. It needs all three: the floor, a soft shadow that is tight at the
    foot and wide far off, and the coloured light it throws into that shadow. Take one away and it is a rendering, not
    glass.
  - They must stay two pictures. Prism is flat facets, sharp all through. Veil is one round lens: soft, large and quiet
    in its frosted face, and sharp only where the edge turns. That contrast, sharp round soft, is its picture. One must
    see into it: pale and lit through round the hole, deep at the rim. Even colour all over reads as soap or silicone.
  - Colour comes from inside: from how far light goes through the body, from what the back walls show, and from the
    seams, where each facet shows the inside at another angle. Faces are large and quiet; a seam is one thin line.
  - Frost has no grain. It shows what is behind there as one wide soft look, and it thins out towards the edge without a
    border.
  - A body is one curve. A flat face with a separately rounded edge shows its seam as a pale box or a bevel, and at once
    looks like a button on a screen.
  - Colour runs because the way through the glass grows. Give a glass two colours, thin and thick, and let the light work
    out the field between them; never paint a gradient on it. No frames, no enamel, no raw primary colours.
  - The lamps are large and soft. A highlight is the picture of a lamp in the glass, with its shape and its soft edge,
    never a round white dot.
- **`03 Plume` hangs in the same ground, uncut.** No frame, no second sheet of paper, no words on it. Each thread comes out
  of the bare ground and goes back into it at a place of its own; never fade the picture along a straight line.
- **Nonlinear spring scroll, staggered morphing & autonomous vertical Lantern glide.**
  - Feed passive scroll deltas via power-law impulse (`|dy|^1.3`) into an underdamped `scrollSurge` `Spring`
    (`ω = 14, ζ = 0.34`) driving Veil defrost tilt + strong-flick morph, Prism turning on its foot, a breath through
    the Plume that swells and folds it but never tears it, and a slight tilt of Lantern's camera.
  - Veil and Prism change by turns, each every `9 s`, half a turn apart. Prism's next solid is cut out of the one that
    stands there; Veil's outlines are waves on one circle, so any mixture of them is a soft form too. Every form and
    every glass has a spring of its own, so a new choice half way takes over from wherever things are.
  - `Lantern` rests for `2.6 s` in `Drift` and glides on by one, slowly and with no push (`GLIDE`), as heavy things do.
    A hand (hover, drag, click, wheel) gets the quick spring at once, and `3.8 s` of rest after it has left, without
    trapping mobile `pan-y` scroll. Blur is only what an open shutter catches (`frame.shutter`), summed as light.
- **Four optical plates:**
  1. **01 — Veil (`halo.ts` + `shaders/veil.ts`, shapes `0..3`)**: a thick standing ring, `squircle`, `circle`,
     `reuleaux` or `pentagon`. `halo.ts` holds the outlines, the size, the lamp, the camera and the three kinds of glass
     (`GLASSES`: Celadon, clear sea glass; Periwinkle, opaline; Sienna, honey that turns to ember with depth). The outer
     and the inner outline are the same form in two sizes, or the inner corners turn sharp. The lamp hangs behind it on
     the left by Day, and almost straight behind it by Night, so that its light always comes through the glass.
  2. **02 — Prism (`crystal.ts` + `shaders/prism.ts`, shapes `0..3`)**: `crystal.ts` holds the solids as cuts
     (`SOLIDS`), the three kinds of glass (`GLASSES`: Dichroic, clear with a wedge of film on each facet; Opal,
     sandblasted with a drop of coral inside; Helios, cast in two colours), and the lamp and camera. The shader meets
     them in closed form: light through the solid into a small map of the floor, then the floor, then the glass, four
     walls deep. Rounded edges come from `skin()`, which runs one cut's face into the next over a small width.
  3. **03 — Plume (`plume.ts` + `air.ts` + `shaders/plume.ts`)**: a small box of air is solved in three dimensions,
     and carries three thin sheets of smoke, let go row by row from slits outside the picture. A sheet keeps its
     smoke, so it is a veil where it is pulled wide and a line of silk where it is seen along its face. By Day it is
     pigment before white paper; by Night it is light. `plume.ts` holds every number: slits, waves, dyes, camera.
  4. **04 — Lantern (`vessels.ts` + `shaders/lantern.ts`)**: six solid blocks, each with a lamp behind it and one cut in
     its back: `Tangent` (a straight cut and a round one that touch, like a sun under its horizon), `Aperture` (a round
     well, whose wall goes dark as in an eclipse), `Cipher` (noughts and ones in rows), `Foci` (ripples round two
     points), `Warp` (reeds that lie down and run in waves), `Reeded` (upright reeds). Each is one function that gives
     the depth of the cut; the lamp and the lens of the face do the rest. `vessels.ts` holds each one's two colours,
     lamp and depth, and where its name stands.
- **Strict GPU & scroll efficiency, adaptive 24 / 60 fps pacing, silent off-screen.**
  - On `mesh/`, each of the 4 tiles compiles only its own shader via `new MeshRenderer(canvas, { plates })`,
    uses per-tile optimal backing DPR (`1.65` for all four), paces calm
    ambient drift at **24 fps** (`41 ms`) while ramping cleanly to **60 fps** (`15.5 ms`) during interaction,
    morphs, or glides (in Drift, Veil, Prism and Plume move at 60 fps for as long as they are in view), and sleeps completely
    off-screen via `IntersectionObserver` + `document.hidden` (`0`
    off-screen draws).
  - On `delineate`'s landing card (`card.ts`), all 4 live plates share ONE `MeshRenderer` WebGL2 context via
    `gl.scissor` + `gl.viewport` with `ResizeObserver`-cached rects (zero `getBoundingClientRect` in RAF),
    pacing ambient drift at **24 fps** (including during host-page scroll) and ramping to **60 fps** on hover
    or spring motion (`0` off-screen draws).

## The task

- **Tuning an optical plate**: edit `mesh/shaders/<plate>.ts` and verify with `?plate=<plate>&still` across
  `?light=day`, `?light=night`, `?palette=0|1|2`, and `?shape=0..5`.
- **Changing a crystal, the ring, a vessel or its glass**: edit `mesh/crystal.ts`, `mesh/halo.ts` or `mesh/vessels.ts`. Look at one object large first (1200 px, one glass, one
  light) until a photographer would believe it, then at all its forms in all three glasses, Day and Night, at three or
  more turns and with the pointer at each end, half way from one form to the next, and at the tile's real size. Turn the
  contrast up threefold to find creases, and look for single points that stand out from all round them. Count its cost again, as the lowest
  of several runs, each picture forced into its own render pass (`readPixels` into a buffer): on Apple's GPUs opaque
  pictures drawn over one another are thrown away unseen, and the reading is nothing.
- **Changing the plume**: edit `mesh/plume.ts`. Its look depends on when you look: judge a strip of ten moments over
  twenty seconds, never one picture, then three minutes at a glance, then a hand passing through and a breath followed for
  ten seconds (what a push does to the stream shows late). Its dyes are `DYES`, not `PALETTES`: every dye of a palette must
  let the same primary through, or the overlaps go grey.
- **Adding or refining a curated palette**: edit `mesh/palette.ts` (for the vessels `COLORS` in `mesh/vessels.ts`) using OKLab-verified Day/Night 5-stop
  tuples; inspect every tile in both lights for zero clipped noise or muddy mid-tones.
- **Adjusting bento grid layout, vertical Lantern auto-scroll, or variable typography**: edit `mesh/physics.ts`,
  `mesh/show.ts`, `mesh/main.ts`, `mesh/stage.css`, and `mesh/style.css`.
- **Updating the landing-page card**: edit `mesh/card.ts` and `mesh/card.css`, keeping all 4 live plates in
  one shared WebGL2 canvas, zero-race `:root` `--paper`/`--ink` ground math, and `data-theme` sync.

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
  - `01 Frosted Halo` stands: one sees into it, pale round the hole and deep at the rim; its three palettes are three kinds
    of glass and not one toy in three paints; its frost shows no grain, no crease and no border, and its edge is sharp.
  - `02 Thin-Film Crystal` stands: shadow and caustic lie on the floor, no point of it flickers or stands alone, no
    corner pops when one solid is cut from another, and `?still` draws nothing after the first picture.
  - `03 Atmospheric Plumes` keeps long folds and clean colour at any moment in all three palettes, Day and Night: no
    grey, no loose crumbs, no steps along a thread, and no line where its tile ends. A pointer dents the stream, which
    wraps round it and closes behind; `?still` draws nothing after the first picture.
  - `04 Backlit Vessels` spans full height on the right in `#070A10`; each vessel is one block with no frame and no box of
    light in it, its colour runs from the lamp to a deep edge, its outline is one fine line, the names are readable, its
    light is on its neighbours and on the wall behind, it glides on by itself after `2.6 s`, and stops for the hand.
  - Off-screen tiles burn `0` `gl.drawArrays` calls; `.mesh-show` on `site/dist/index.html` and
    `site/dist/mesh/card.jpg` render cleanly.
