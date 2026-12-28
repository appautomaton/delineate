---
name: sideshow
description: >
  Make or change Sideshow (sideshow/): a vertical reel of 4:5 posters for invented companies, each drawn live in
  WebGL2 with its name made of the thing the company looks after (moth scales, printed silk, an engine's headboard, stamped
  eggs, agate, iron filings, sand) and one movement under the reader's hand, beside a bill that sets every name in
  its own face. Use for a new poster or company, a poster's image, palette, lettering, copy or movement, the reel's
  scrolling and playing, the bill, the maker's thread or the stills, even if the user never says "skill".
---

# Sideshow

`sideshow/notes.md` holds the posters, the modules and the rules a change must keep. Read it first.

## The bar

A poster is judged twice: across a room, where one image has to stop the reader, and close up, where there must be more
to find. Both are owed. A strong shape with nothing inside it fails, and so does fine texture with no shape.

- **Find the company before the picture.** It looks after something nobody owns, and offers it as a plain service. Say
  what it does in a line a clerk there would say. If the line needs a wink, the company is wrong.
- **Make the name of the thing.** Decide what the material does to letters: sand heaps, agate rings them, filings bristle
  round them. That decision is the poster. Then choose the face that the material suits: heavy and simple where it is
  carved or ringed, any face at all where it is printed.
- **Let the movement be the job.** Ask what a hand would do to the real thing. One answer, no menu of effects.
- **Print it first.** Before any light, look at the poster in flat inks. Its image, drawing, lettering, colour and
  composition have to carry it alone. Effects laid over a weak drawing are the failure this work exists to avoid.
- **Work out the matter, then light it.** Heights, distances, fields, scales one by one: made once, from how the thing is
  really made. Light, and only light or motion, each frame.
- **Take a ground, a face and a light no other poster has,** and place it where the pages before and after differ most.

## Making a poster

1. Write its company, line, image, palette of about six colours, face, and movement in a few sentences. Throw away the
   first image that comes, since it is everyone's.
2. Add `sideshow/works/<name>.ts` exporting a `Making` and an `Act`, and list both in `works/index.ts`. Put anything that
   takes over a few milliseconds in `works/<name>.make.ts` and list it in `maker.ts`.
3. Draw in units of 800 by 1000, y down. `letters.ts` gives a word as a mask, `distance` in `works/kit.make.ts` how far
   each point is from it. Put a label's shape in the same mask, so that the material makes room for the words.
4. `step(dt, hand)` moves it and says whether it is still moving. Start and end at rest, and set what has arrived exactly
   to where it was going: that is what lets the page sleep.
5. Add the `<article>` to `index.html` with its words as text (`class="drawn"` on a name the drawing spells), its rules
   and its room to `style.css`, and its line to the bill, with `--k`, the name's measured length in ems.
6. A new face must be free to serve from here. Cut it down, and enter it in `fonts/README.md` and `fonts/OFL.txt`.

## What goes wrong

- Letters lost in their own texture. Hold the edge with the strongest contrast on the poster, everywhere along it.
- A grid showing through: value noise under low light, too few points under a wave, half floats under fine bands.
- Edges cut by a threshold. Widen every edge by the size of a pixel, and let marks shrink to nothing instead of ending.
- A second picture nobody drew: shadows, gaps and overlaps that add up to a face or an animal. Squint at the darks alone,
  in every state the hand can bring.
- Something that nearly stops. Give a spring a distance below which it has arrived, or the page draws for ever.
- A drawing that starts from nothing on arrival. The reader sees it blank; begin from rest and disturb it.

## Done means

`npm run check` passes. Every poster has been looked at stripped to flat ink, then as it is in Chrome at 1440x900,
390x844 and 2400x1200, at rest, moving, and with the hand left in the middle, and close up at two pixels to a px; then the
reel as a sequence. Wheel, touch, keys, the bill and playing work; less motion is calm; without WebGL2 the stills stand.
Frames are counted: 60 a second under the hand, none at rest, no task over 50 ms. Tell the user what to look at, and what
is still weak.
