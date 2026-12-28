# Sideshow

A vertical reel of seven 4:5 posters, each for a company that looks after something nobody owns. The thread is that a
company's name is made of the thing it looks after, and that a hand passed over the poster sets the company to work.

| Poster | The company | What it is drawn as | What a hand does |
|---|---|---|---|
| Moth Post | night mail | a moth on an air letter, a hundred thousand scales, its eyes two postmarks | carries the lit window it flies to |
| Borrowed Wind | a lending library | printed silk, its name in light for dark | blows, and the silk carries the wave |
| Totality | the night train in the moon's shadow | the engine head on, its smokebox door exactly over the sun, its name on the headboard | draws the sun out from behind it, and day breaks |
| Not Yet | insurance for what has still to happen | a tray of eggs from ten layers, each stamped with what it covers; one has hatched | rolls them |
| The Old Bank | deposits only | agate laid down band by band round its name | passes time: the bands move out |
| The Office of North | keeps up with north | iron filings round an N | moves north, and the filings turn to it in a wave |
| Slow Freight | carriage by dune | sand from straight above, the name heaped in it, and a file of tied parcels crossing a dune's back | is the sun: morning at the left, evening at the right |

On a wide screen the bill stands beside the reel: every name in its own face, all to one measure, as a playbill sets
them. It is the index. On a narrow one it closes the reel. The room takes its two colours from the poster in view.

## How it is built

- `index.html`: every word, as text. `style.css`: the page, the bill, and what is set on each poster in its own units
  (`--u`, 800 across). `fonts.css` and `fonts/`: the faces, under the Open Font License.
- `reel.ts`: the page in view, the hand, the keys, and the reel playing by itself.
- `stage.ts`: one WebGL2 context for all seven. Each poster has a 2D canvas that keeps its last picture; the one in view
  is drawn on the context and copied over, and only while it moves.
- `works/<name>.ts`: a poster's shaders, its movement (`step`) and its picture (`draw`), and its `Act`, the movement it
  makes by itself. `works/<name>.make.ts`: what takes long to work out, run once on the maker's thread (`maker.ts`).
- `works/engine.ts`: Totality's engine, drawn once in flat inks on a 2D canvas. `works/parcels.ts`: Slow Freight's parcels,
  drawn the same way, each with its relief beside it for the sun to light.
- `work.ts`: what a work is, and the spring. `gl.ts`: the little of WebGL2 they share. `letters.ts`: words as masks.
- `build.ts` compiles it. `stills.ts` takes a still of each poster from the built page and lays it under its canvas; the
  site's build runs it, `npm run sideshow:build` does not, since it needs Chrome.
- `npm run sideshow`: the reel at http://localhost:5440/. `#north`, or another name, opens on that poster.

## Rules

1. **It must stand as print.** Take away light, grain, glow, gloss, shadow and motion, and what is left, in flat inks, must
   still stop someone and belong to that company and no other. Only then add what a press, a paper or the material itself
   would give, and only where it can be said what for.
2. **The name is made of the thing.** Heaped in the sand, printed on the silk, left bare by the filings. If a name could
   be lifted off its poster and nothing changed, the poster is not finished.
3. **One hand, one job.** A poster answers in one way, and that way is what the company does.
4. **A page arrives whole.** Its movement begins and ends at rest, so nothing is ever blank or half drawn, and a still of
   it is always true. `Act` plays through the same code as the reader's hand.
5. **Rest is exact.** `step` returns false once nothing moves, having set every spring to where it was going. Then no
   frame is asked for and no timer runs. Measure it by counting `requestAnimationFrame`.
6. **Motion goes by elapsed time.** Springs are solved, not stepped; the silk and the filings step at their own fixed rate
   and are given the time that passed. `pace.ts` keeps to 60 a second, or every refresh under `data-pace="full"`.
7. **Scrolling is the browser's.** Nothing is drawn because the page scrolled. A finger is a hand only once it has gone
   further across than up or down.
8. **No two alike.** Each poster has a ground, a face and a kind of light no other has. Look at the whole reel when
   changing one: dark, yellow, dark, lilac, full colour, pink, orange.
9. **Invented companies, true words.** No real names, and no numbers, codes or small print put in to look technical. The
   smallest text is 11.5 px on a phone.

## What the work taught

- **Effects hid three weak drawings.** Stripped to flat ink, the first Totality was a glow over a sunset with a toy train,
  Not Yet was twenty-five alike and blurred ovals, and Slow Freight's dunes were mud. Each was drawn again from its
  subject: the engine's round door for the moon, ten kinds of shell with their own marks, dunes laid down crest by crest.
  To run the test, replace those lines of a shader before it is compiled, by wrapping `shaderSource` in a page of your own.
- **A layout is part of the drawing.** The Old Bank's line sits on a pebble and the Office of North's in a bar because
  both are in the mask with the name: the bands and the filings go round the words as they go round the letters.
- **Half floats are too coarse for a distance.** The agate's field is read by hand from full floats; at 16 bits its fine
  bands broke into steps.
- **A low sun finds every fault in a surface.** Value noise is flat at each lattice line, and raking light on sand shows
  the grid; letters measured from a mask at the sheet's own detail came out ridged. The sand is bent by sines, and its
  letters are measured at twice the detail. A crest walked in long straight steps left streaks down its side.
- **Look with the hand left where it falls.** Most rest in the middle of a page. There the sun first stood overhead, and
  put out every shadow and the company's name with them. Now it goes over as a winter sun does, and stays low.
- **A shadow draws a thing of its own.** The parcels first rode a dune's crest, and their shadows hung from its dark side
  like legs: the page was an animal, and could not be seen as anything else. A shadow is now judged as a shape, at every
  hour. The crests run from edge to edge, and the parcels lie out on the lit sand, where what they throw is short.
- **Let the line carry the tone.** Sand shaded smoothly looked airbrushed beside its own ripples. Each ink now has an edge,
  and one gives way to the next along the ripples, line by line, as an engraver would do it.
- **An outermost point closes every band.** The Old Bank's bands grow from the letters, so the corners and sides are where
  they end, and a shallow peak there left a white blot. The stone climbs faster towards them, and the bands run off.
- **A mark on a marked thing needs ground of its own.** The stamps were lost among the eggs' blots until a line of bare
  shell was kept round each word, and each kind of shell was given an ink that shows on it.
- **Light for dark.** Letters of one colour were lost on the striped silk. Pale where the stripe is dark and dark where it
  is pale, their edge holds everywhere.
- **A picture that falls off its spline shows it.** The silk's wave is worked out at 48 by 60 points; read by anything
  short of a full cubic, the points show as quilting as soon as it moves.

## Checking the work

- Chrome at 1440x900, 390x844 and 2400x1200, every poster at rest and moving; then keys, wheel, touch, the bill, the reel
  playing, less motion asked for, no WebGL2, and a lost context.
- In December 2026, on an M5 Max at 1440x900x2: 60 fps on every poster under a moving hand, no frame over 25 ms, no task
  over 50 ms from loading on, and no frame asked for at rest.

## Not yet done

- Only Chrome has been looked at, and only on a fast machine. A slow one draws a moving poster at down to half size
  (`fine` in `stage.ts`), which has been seen but not timed.
