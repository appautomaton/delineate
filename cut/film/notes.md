# The new film

One thing from first frame to last: a cloth in the dark. It is drawn in line, and the lines are its own threads.
Stage one: the direction, the code that draws it, and six stills. The film that is live is still the old one (`../notes.md`).

## Direction

- **One thread is red.** It is the first thing we see, the first weft, one line in the sheet, the line of her profile, and the
  last thing left. It is the only colour, so the eye can follow it from shot to shot. The film is that thread's.
- **One lamp**, always high and to one side, falling in a pool. What it does not reach is black.
- **Two values.** A place is thread or it is dark; there is no grey. Weight makes the light, as in an engraving printed white.
- **Tension hides, rest shows.** Pressed against taut cloth she is a hand. Under still cloth she is a face.
- **No words.** Everything a word could say here, the cloth says later and better.
- The kick strikes the cloth, once a beat. The figure of eleven touches it between the blows. Nothing else moves it.

## Shot list

144 BPM, 24 frames a second, a beat is 10 frames, a bar 40. The score is "Deep". A still is the frame named.

| Bars | Frames | Picture | Sound and movement |
|---|---|---|---|
| 1, 2 | 0 to 79 | **The thread.** Black, and one red thread, near at the lower left, far at the right. *Still: 43.* | Each kick plucks it. We see every place it passes through at once. Bar 2 comes in until its fibres can be counted. |
| 3, 4 | 80 to 159 | **The loom.** White threads stand up beside it and run away from us like columns. *Still: 125.* | Bar 3: 4, then 16, then 64 threads, on the kicks. Bar 4: they part at each kick, half up and half down, and the red one goes through. |
| 5, 6 | 160 to 239 | **The sheet**, from down in it. *Still: 164.* | A blow at the left runs to the right edge in one beat. The figure walks across it in small touches, never the same in two bars. In bar 6 the lamp sinks and the folds go deeper. |
| 7, 8 | 240 to 319 | **The hand.** The sheet is upright and taut. *Still: 297.* | 260: something swells and is gone. 290: an open hand, held while two blows run round it. 310: the last kick takes the hand away and throws the cloth up. |
| 9 | 320 to 359 | **She.** The veil comes down over a sleeping face. *Still: 346.* | 320: only the red thread is lit, and it is a profile. Then the lamp comes up. The veil's last tremor is the beating of the two drones, slowing. At 345 both stop. 345 to 359: one breath. |
| 10, 11 | 360 to 439 | **The weather.** *Still: 397.* | 360: the ground drops from G sharp to E. The veil falls in on nobody, we fall through the place where she lay, and the cloth is overhead, as large as a sky. The blows roll along it. Its edge comes loose and falls as rain. |
| 12 | 440 to 479 | **The thread, drawn out.** | The red one comes out of the cloud toward us, and row by row the cloud goes with it. By 470 there is one line, where bar 1 finds it. |

## How it is made

- `score.ts`: every kick, every note of the figure, and the curve on which the drones come to rest.
- `cloth.ts`: the cloth, a net solved by position (XPBD, many small steps). It hardly stretches, shears easily and holds a fold.
- `head.ts`, `hand.ts`: who is under it, modelled as heights: a profile and an outline first, then each feature at its measured place.
- `drape.ts`: the veil. It starts on the form with length to spare, thrown into folds, and settles coarse, then fine. Wet where it
  lies on her, dry on the pillow. Last, the lids and lips are rubbed down, as a carver does.
- `beat.ts`: the sheet, slack between two ends. A wave crosses it in one beat because of how far it sags.
- `press.ts`, `weather.ts`, `yarn.ts`: the hand in the taut sheet, the threads that fall, and thread with a body.
- `burin.ts`: the line. The light is worked out on the cloth, not on the screen, so a line swells along its thread and does not
  crawl. In the dark every other line runs out to a point, then every other of the rest. Where lines would crowd they are let go
  the same way, so they never close into grey, at any size of picture.
- `shots.ts`: each picture's cloth, camera and lamp. `stills.ts` draws them: `node cut/film/stills.ts <folder> [names]`.

## What the work taught

- **Do not drop a veil on a head.** It pulls taut and shows a skull. The marbles show linen somebody arranged.
- **A taut sheet over a face is a beak.** It touches only what stands highest. A hand has five highest places, so it reads.
- **Dashes in the dark are confetti.** Lines that die one after another, each to a point, are shade.
- **Judge the form in clay, then in line.** `clay: true` shows the light without the lines.
- **A bend of 1.9 from light to line gives the modelling back.** Ink covers in proportion to light; the eye does not see so.
