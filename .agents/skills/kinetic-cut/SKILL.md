---
name: kinetic-cut
description: >
  Make or change Cut (cut/): a film of twenty seconds drawn live in WebGL2, one cloth in the dark in engraved line, struck
  by the kick of its own score. Use for a new shot, a change of timing, light, camera or cloth, for working out or packing
  the simulated cloth, for shimmer, moire, sync or frame cost, or for making another short film the same way: one subject,
  one light, form simulated or modelled in code, drawn in line, cut to music, with no effects and no generated or stock
  pictures. Use it even if the user never says "skill".
---

# Kinetic cut

A film that is a drawing. Its subject is modelled and simulated until it is true, lit by one lamp, and then drawn in one
kind of line that carries both the form and the light. Read `cut/notes.md` first: it has the direction, the timing sheet,
where everything is, and what the work taught.

## The bar

- **Every frame could be printed and hung.** Take any frame, still, at full size, with nothing added. If it does not hold,
  the shot is not ready, and no movement will save it.
- **No effects.** No bloom, grain, blur, glow, vignette, lens or shake. They hide a weak drawing and soften a strong one. The
  only means are form, light, camera, line and time.
- **One subject, one light, one colour with a reason.** What the red thread does in Cut, something must do in every film of
  this kind: lead the eye through all of it.
- **One human moment**, and everything else makes room for it. It comes when the music goes. Do not hurry it, and do not
  explain it with words.
- **The music is the timing sheet.** Every cut is on a kick. What the picture does, the sound has a cause for: a blow, a
  figure, two drones that slow down. Take the times from the score's own source, never by ear.
- **As few cuts as there can be.** Look first for the movement that turns one shot into the next. Where there is a cut, the
  eye must land where it left.
- **Drawn, not filtered.** The lines belong to the thing (threads, here) and lie on it, so they move with it. A line pattern
  laid over a rendered picture is a filter, and looks it.

## Making a shot

1. **Say it in a line**: what is seen, what changes, on which frame, and what in the score causes it. Put it in the timing
   sheet in `cut/notes.md`.
2. **Get the form right in clay.** Model it as a sculptor would (the mass from its profile and outline, then each feature at
   its measured place), or simulate it (`cut/make/cloth.ts`). Look at it with `--clay` before drawing one line. A face or a
   hand that fails in clay will fail in line.
3. **Light it for the drawing.** The lamp should give large darks and few lights, with the most important thing brightest. Use
   the pool's distance to put out what is behind.
4. **Draw it** (`Weave` in `cut/film/burin.ts`): the count of lines so that they stand 5 to 8 pixels apart at full size, then
   `bend` until the darks are truly dark.
5. **Redraw it.** Three times is usual. Say each time what is weakest, and mend that, not the rest.
6. **Then move it.** Lay ten to twenty frames side by side with `cut/make/stills.ts` and read them as a strip: is there one
   idea to a beat, does the eye know where to look, does it arrive on the kick?

## Working out cloth

- A shot that needs simulation gets a class with `next()`, one frame at a time, that takes its blows from `score.ts`. Add it
  to `make.ts` with how it is to be kept, run `npm run cut:make -- <name>`, and look at the packed cloth, not the raw.
- Give cloth its folds before anything strikes it, and let its threads rub (`rub`) only from then on.
- To land exactly on a pose, start from the pose and run away from it; then play it backwards.
- Keep the widest net that still holds the folds, and a `step` of about half a pixel where the camera is nearest. All the
  film loads should stay under 4 MB.
- What can be written as a formula should not be simulated: the loom, the drop in bar 10 and the breath are a few lines each.

## Done means

- `npm run check` and `npm run cut:build` pass, and the console is silent.
- **Seen**: every fourth frame of the whole film on one sheet; each shot's key frame at 2560 wide; the frames on both sides of
  every cut, and 479 beside 0.
- **Shimmer**: consecutive frames at one pixel to one, 1x and 2x, at 1280, 1440 and 2560 wide and at the size on delineate's
  page. Against the same frame drawn four times as large and averaged down, patches differ by no more than about 4%, and the
  error changes far less between two frames than the picture does.
- **Time**: ten loops with sound, no frame skipped, and the frame on the screen within one refresh of what is heard.
- **Cost**: a frame's time at three sizes; nothing drawn when paused, out of sight or hidden; the first picture within a
  second. If a shot is slow, find out whether it costs triangles or pixels first: only pixels go down with the picture.
- `cut/notes.md`, the README line and this skill say what is true now.
