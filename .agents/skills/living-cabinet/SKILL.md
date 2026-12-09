---
name: living-cabinet
description: >
  Make or change Cabinet (cabinet/): a Variant-inspired living showcase wall of dissimilar interactive
  specimens in a split-pane editorial shell with world-space synchronized SVG-masked dashed shimmer frames,
  medium filters, layout shuffling, optional slow drift, a full-bleed inspection lightbox, opt-in procedural
  Web Audio, Day/Night delineate-theme sync, and an extensible Specimen registry so new visual styles and
  materials can be added cleanly over time. Use for adding a new specimen tile, tuning the asymmetric grid
  or world-space shimmer chrome, adjusting full-bleed lightbox behavior, tuning 0/24/60 fps idle-sleep
  scheduling, or refining any specimen (Blueprint Fold, Analog Tuner, Washi Folio, Holo Peel, Daylight
  Blinds, Avian 1-Bit Dither, Solari Split-Flap, Contour & Stave), even if the user never says "skill".
---

# Living Cabinet

A living architectural gallery wall of dissimilar visual worlds and tactile micro-artifacts, built in code
with zero runtime dependencies. Read `cabinet/notes.md` first for the module layout and the invariants
every specimen and shell container must preserve.

## The bar

- **Every specimen is its own world.** Unlike a uniform component kit, adjacent tiles in Cabinet must
  contrast in material, palette, typography, and interaction verb: drafting vellum folding open to
  cobalt cyanotype beside Braun matte aluminum radio hardware, warm archival washi with vertical CJK
  typography beside 1-bit Floyd-Steinberg error-diffusion optics, sunlit Venetian plaster beside a matte
  charcoal Solari split-flap departure board.
- **Real interaction inside every tile, zero dead recordings.** No fake MP4 loops, no external stock image
  URLs that ORB-block, and no unloaded paid foundry font names that silently fall back to Times New Roman.
  Every specimen executes live inside its bento tile AND scales gracefully when expanded into the
  full-bleed lightbox (`?specimen=<slug>`).
- **Split-pane editorial shell with physical gallery chrome.**
  - Fixed left rail (`308px` desktop, collapsing to a compact header strip below `960px`) holding the
    Cabinet identity, medium filter pills (`All`, `Paper`, `Hardware`, `Optics`, `Typography`, `Atmosphere`),
    gallery verbs (`Shuffle`, `Drift`, `Surprise me`, `Sound`, `Day / Night`), and active specimen telemetry.
  - Asymmetric 12-column dense bento grid (`CabinetGrid`) whose frames and trailing open-slot tiles wear a
    **world-space synchronized SVG-masked dashed shimmer** (one viewport-locked diagonal sheen offset per
    card by `--card-x` and `--card-y` so the whole wall catches light as a single perforated plate) and a
    precomputed CSS `linear()` spring curve on layout shuffle.
  - Clicking inside a specimen's interactive surface manipulates the specimen directly without hijacking
    navigation. Expanding to the full-bleed stage uses the tile's `Expand` button (or double-clicking the
    card header bar, or pressing `Surprise me`), giving users clean separation between play and inspection.
- **Strict frame pacing and zero context exhaustion.**
  - One shared scheduler runs active visible tiles at `60 fps` during interaction, `24 fps` during calm
    ambient motion, and `0 fps` when settled, hidden off-screen (`IntersectionObserver`), covered by the
    lightbox, or under `prefers-reduced-motion`.
  - Never mount dozens of nested iframes or unbounded WebGL contexts. Pure Canvas2D, inline SVG, and
    layered CSS 3D keep memory tiny and eliminate blank-canvas context starvation when expanding tiles.
  - Every card declares `contain: layout style paint` and never reads layout geometry inside `step()`.
- **Both lights earn their frame.** Night uses carbon obsidian (`#070706`) with warm bone ink (`#F0EDE5`);
  Day uses delineate's warm paper (`#F8F7F2`) with charcoal ink (`#1B1B19`). Each specimen either adapts
  its physical palette cleanly to Day and Night or keeps an intentional physical object ground (such as
  archival washi or a dark charcoal departure board) framed crisply inside the shell's hairline bezel.
- **Opt-in procedural Web Audio.** No `AudioContext` is created until the reader enables Sound. Once on,
  specimens share one `SoundBus` (`cabinet/sound.ts`) providing mechanical ticks, paper snaps, split-flap
  clacks, and continuous analog radio static crossfaded against synthesized ambient stations.

## Adding a new specimen (extensible Registry workflow)

1. Create `cabinet/specimens/<slug>.ts` exporting a `SpecimenSpec`:
   - Metadata: `slug`, `index`, `title`, `subtitle`, `medium`, `span` (`wide` | `tall` | `square` | `feature`),
     `hint`, `minHeight`, and optional `fps` (`24` or `60`).
   - `mount(host, ctx)` returning `{ step?, resize?, setLight?, destroy }`.
2. Respect the `SpecimenContext` contract:
   - Return `false` from `step(dt, elapsed)` as soon as motion settles so the scheduler drops to `0 fps`.
   - Call `ctx.wake()` on pointer, keyboard, or state events to resume stepping.
   - Read `ctx.focused` to unlock richer detail or extra controls (such as custom text entry or wider
     readouts) inside the full-bleed lightbox while staying uncluttered at wall-tile scale.
   - Guard all audio calls with `ctx.soundEnabled()` and cleanly stop any sustained audio nodes inside
     `destroy()` or when `setLight`/pause occurs.
   - Clean up every listener, timer, and ResizeObserver inside `destroy()`.
3. Register the new specimen in `cabinet/specimens/index.ts`, ordered so adjacent tiles contrast strongly
   in color value, medium, and geometry.
4. Add the new source file to `cabinet/tsconfig.json`, run `npm run check` and `npm run cabinet:build`, and
   inspect both the wall tile and full-bleed `?specimen=<slug>` view in Chrome by Day and by Night at
   `1440x900` and `390x844`.
