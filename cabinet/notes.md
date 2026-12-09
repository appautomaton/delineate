# Cabinet

A living Variant-inspired showcase wall of dissimilar interactive specimens inside a split-pane editorial shell.
Every tile runs real zero-dependency code directly in the wall grid and opens full-bleed into an inspection
lightbox (`?specimen=<slug>`). Built around an extensible registry so new styles from ongoing scouting can be
dropped into `cabinet/specimens/` without changing the shell.

- `types.ts`: `SpecimenSpec`, `SpecimenInstance`, `SpecimenContext`, `SoundBus`, `Medium`, and `SpanPreset`
  contracts shared by every specimen and the landing card.
- `scheduler.ts`: `CabinetScheduler` enforcing strict `0 / 24 / 60 fps` frame pacing across visible tiles,
  guarding re-entrant `wake()` calls, clamping `dt` to `50 ms`, and cancelling `requestAnimationFrame`
  completely when every visible specimen settles, scrolls off-screen, or is covered by the lightbox.
- `sound.ts`: `CabinetSound` opt-in procedural Web Audio synthesizer generating mechanical ticks, split-flap
  clacks, paper rustles, and continuous analog FM static crossfaded into five synthesized station chords.
- `specimens/blueprint.ts`: *01 Blueprint Fold* — exact 2D geometric reflection fold across translucent tracing
  vellum revealing a synchronized cobalt cyanotype underneath.
- `specimens/tuner.ts`: *02 Analog Tuner* — Braun-minimal FM frequency ruler with inertial momentum, magnetic
  station detents, breathing speaker grille, and live analog static crossfade when Sound is active.
- `specimens/washi-folio.ts`: *03 Washi Folio* — bilingual archival specimen sheet pairing `EB Garamond`,
  `Noto Serif SC`, vertical CJK plates framed by an SVG calligraphic brace, and a live botanical spore-stem
  acoustic bed.
- `specimens/holo-peel.ts`: *04 Holo Peel* — die-cut vinyl and holographic foil stickers with velocity-coupled
  rainbow sheen and peel-and-re-stick drag physics.
- `specimens/daylight-blinds.ts`: *05 Daylight Blinds* — Venetian sunbeams, illuminated dust motes, and warm
  plaster dusk driven by dragging a tactile louvered window switch.
- `specimens/dither-console.ts`: *06 1-Bit Dither* — strict binary monochrome optical instrument running live
  Floyd-Steinberg, Atkinson, and Bayer 4x4 dithering over a pointer-lit 3D sphere and wave horizon.
- `specimens/split-flap.ts`: *07 Solari Split-Flap* — mechanical 3x14 departure board with foreshortened hinged
  flaps, live clock, presets, and custom text entry inside the full-bleed lightbox.
- `specimens/contour-stave.ts`: *08 Contour & Stave* — live marching-squares elevation contours with rotated
  knockout numerals toggling into harmonic musical staves with pluckable sine bundles.
- `specimens/index.ts`: the ordered extensible `SPECIMENS` registry.
- `main.ts`, `style.css`, `index.html`: split-pane shell with medium filters, Shuffle layout (100-stop CSS
  `linear()` spring), opt-in Drift, Surprise me, Sound toggle, Day/Night `delineate-theme` sync, world-space
  synchronized SVG-masked dashed shimmer on open slots, and keyboard-navigable Lightbox (`Esc`, `ArrowLeft`,
  `ArrowRight`).
- `card.ts` & `card.css`: compact 2x2 asymmetric live preview card mounted on delineate's landing page
  (`.cabinet-show`), running at `24 fps` in view and sleeping at `0 fps` off-screen.
- `npm run cabinet`: serves Cabinet at http://localhost:5430/, rebuilding on save.

## Rules

1. **Zero external media, zero unloaded fonts, zero WebGL context starvation.** Every specimen renders via
   self-contained Canvas2D, inline SVG, and CSS with verified loaded fonts so opening a tile full-bleed never
   blanks or collapses.
2. **Play in place, expand deliberately.** Pointer interactions inside `.cb-stage` belong solely to the
   specimen; full-bleed inspection is triggered by the card's `Expand` action, header double-click, or
   `Surprise me`.
3. **Sleep off-screen and under the lightbox.** Per-card `IntersectionObserver` sets visibility to `false` off-
   screen, and opening the Lightbox pauses the entire background wall scheduler and stops background radio audio.
4. **World-space shimmer offsets stay outside RAF.** `--card-x` and `--card-y` are measured only after wall
   render and debounced resize/scroll settle, never inside animation frames.
5. **Sound is strictly opt-in.** No `AudioContext` is constructed until the reader enables Sound.
