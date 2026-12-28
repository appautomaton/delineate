# Cut

A film of twenty seconds that is drawn while it plays: one cloth in the dark, in line, as an engraver would draw it. The
lines are the cloth's own threads, and how wide they are makes the light. Each kick of the score strikes the cloth.

`npm run cut` serves it at http://localhost:5390/. `?frame=346` stands on a frame, and `?bare` leaves the picture alone.
On delineate's page it plays in `[data-cut-stage]`, where its still waits (`embed.ts`); the page's line is measured from
that hook, so keep it.

## Direction

- **One thread is red.** It is the first thing we see, the first weft in the loom, one line in the sheet, the line of her
  profile, and the last thing left. It is the only colour, so the eye can follow it. The film is that thread's.
- **One lamp**, high and to one side, falling in a pool. What it does not reach is black.
- **Two values.** A place is thread or it is dark. There is no grey, and no bloom, grain, blur or vignette: an effect would
  only soften the line. If a picture is weak, its form or its light is at fault.
- **Tension hides, rest shows.** Pressed against taut cloth she is a hand. Under still cloth she is a face. Then she is gone.
- **No words.** The cloth says it later and better.
- **One movement.** There are three cuts, each on a kick, at 160, 240 and 310. Everything else turns into what follows it,
  the end into the beginning too.

## Timing sheet

144 BPM and 24 frames a second, so a beat is 10 frames and a bar 40: twelve bars, 480 frames, 20.000 seconds. Frames are
counted from 0, bars from 1.

| Bars | Frames | Picture | What happens |
|---|---|---|---|
| 1, 2 | 0 to 79 | The thread | A hair of red in the dark. Each kick plucks it, and it is drawn in every place it passes through at once. We come nearer, and it is a rope of two plies whose fibres can be counted. It never leaves its place on the screen. |
| 3 | 80 to 119 | The threads | White ones shoot across it from the right: 4 on the first kick, 16 on the second, 64 on the third. We swing over the red one and round. On the way the cloth weaves itself up to it. |
| 4 | 120 to 159 | The loom | The threads part at each kick, half up and half down, changing places each time, with the red one between them. We move in. |
| 5, 6 | 160 to 239 | The sheet | *Cut.* A blow on the left runs to the right edge in one beat, and the score's figure touches the cloth between the blows. In bar 6 the lamp sinks and we go down among the waves. |
| 7 | 240 to 279 | The dark cloth | *Cut.* Stretched and raked by the lamp, it is nearly black. Each blow is a blade of light running behind it. At 260 five points touch it, and are gone. |
| 8 | 280 to 309 | The hand | At 290 it comes out of the dark and goes on pressing. The blow at 300 goes round it. |
| 8, 9 | 310 to 344 | The fall | *Cut.* The last kick has taken the hand and thrown the cloth up. It comes down blank, and at about 326 there is a face in it. From 322 it trembles with the beating of the score's two drones, slower and slower. |
| 9 | 345 to 359 | She | The drones stop, and everything is still. Then one breath: the cloth over her lips goes in, and her breast begins to rise. |
| 10 | 360 to 365 | The floor | The kick is back, and what she lay on goes. She goes down whole, the cloth after her, and we after both. |
| 10, 11 | 366 to 439 | The sky | We come out under a cloth as large as the weather and go on falling. The blows roll away to the horizon. The red thread hangs from it, so small that the sky is measured by it. |
| 12 | 440 to 479 | The unravelling | The red thread is pulled toward us, and row by row the sky goes with it, to one last line of light and then to none. At 479 the thread lies where frame 0 finds it. |

The score is "Deep". The kick lands on every beat but bar 9's. A figure of eleven sixteenths against its sixteen lies
differently in every bar. In bar 9 the two drones beat slower until nothing moves (frame 344.8). In bar 10 the ground drops
from G sharp to E and the hall opens. `film/score.ts` holds all of it that the picture needs.

## Where things are

`film/` plays the film, and is all that a reader loads:

- `film.ts`: from a frame to its picture: cloth, camera, lamp. The film is here.
- `burin.ts`: from a picture to the drawing, in WebGL2. Its head says how, step by step.
- `show.ts`: 24 pictures a second, sound, sight, size. `sound.ts` is the score, and the clock. `stock.ts` and `unpack.ts`
  fetch the reels and unpack them in a worker. `reel.ts` reads them, and says which a frame needs.
- `score.ts` is the timing, `space.ts` the geometry.

`make/` works out the cloth, on our side only:

- `cloth.ts`: a net that hardly stretches, shears easily and holds a fold (XPBD, many small steps).
- `beat.ts` strikes the sheet. `press.ts` puts a hand behind it (`hand.ts`). `drape.ts` lays the veil on a head
  (`head.ts`) and lets it fall. `weather.ts` hangs the sky.
- `make.ts` runs them and packs them into `reels/` with `pack.ts`: `npm run cut:make [-- sheet,hand,veil,fall,sky]`. It takes
  about four minutes and gives the same bytes every time.
- `stills.ts` lays frames side by side for judging: `node cut/make/stills.ts out.webp 310-338/4 --width 640`.

`bar.ts` and `bar.css` are the controls, on both pages. `score/` is the music and its source.

## How it is drawn

- **The light is worked out on the cloth, not on the screen**, one value to a node. So a line swells along its own thread,
  and does not crawl when the cloth moves.
- **In the dark lines die by turns.** Every other one runs out to a point first, then every other of the rest, so that those
  left still hold the form. In the light the gaps close the same way, but every fourth stays open, as fine as it can be:
  nothing burns to bare paper.
- **Lines are never closer than 3.4 pixels, and 4.6 in a picture of 920 rows or more.** Closer, they beat against the pixel
  grid and rings show in the greys. So where they would be, every other one is let go and the rest take up its light. The
  count of lines follows the size of the picture, and a small picture is a drawing with fewer lines.
- **The veil falls backwards.** It is laid and settled first, then the air takes it up, and that is played in reverse. So it
  lands exactly as it was laid.
- **The sky is a strip of cloth 1.2 metres wide.** It is laid out by distance: level overhead, then each step longer than the
  last, and as much broader, but no higher.
- **The red thread's last place is worked out on the plate** from frame 0's own camera, so the loop closes by construction.

## What it costs

- About 4 MB: 3.3 of cloth, 0.65 of score, 0.03 of code. Bars 1 to 4 need no cloth, so the film begins at once and the reels
  come in while it plays. If one is late, the film and its music wait for it together.
- A picture takes 2 to 11 ms on an M5 Max at 2560 by 1440, of the 41.7 there are. Before the first one the hardest frame is
  drawn unseen and timed, and the size is chosen by that. If three pictures running cost too much, the size falls: at the
  next cut, or at once if a frame would be late.
- Paused, out of sight or in a hidden tab, nothing runs. With less motion asked for, the film rests on her face until it is
  started. Without WebGL2 there is her still.

## What the work taught

- **Judge the form in clay** (`--clay`), then in line. No line mends a weak form.
- **Do not drop a veil on a head.** It pulls taut and shows a skull. The marbles show linen that somebody arranged.
- **A taut sheet over a face is a beak.** A hand has five highest places, so it reads. It needs cloth that gives, pressed on
  by the air, and only a few centimetres of height: in a tent the slope takes the light and the hand is lost.
- **A hand is told from a glove by its inequalities**: no two fingers alike, no two gaps the same.
- **Folds that run away from us meet in one point**, and a sky becomes a curtain. They have to cross the frame.
- **Dashes in the dark are confetti.** Lines that die one after another, each to a point, are shade.
- **A simulation trembles.** Threads that rub on each other settle it, and the reels are smaller. But let the cloth find its
  folds first: rubbed from the start, it has none.
- **Measure shimmer against the truth.** Draw a frame at four times the size, average it down, and compare: brightness patch
  by patch for moire, and the change in the error between two frames for flicker.

## Credits

The score "Deep" is ours, made with Surge XT and Setloom; every sound in it is synthesised. The simulation follows Macklin
and others, "Small Steps in Physics Simulation" (2019). The line owes most to Claude Mellan's *Sudarium of Saint Veronica*
(1649), and the veil to Sanmartino, Corradini and Strazza. No photograph, scan, stock or generated picture is used.
