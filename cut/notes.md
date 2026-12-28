# Cut

A film of twenty seconds that is drawn while it plays, in WebGL2, and cut to its own score. It says: everyone can make a
product now, and most of them blur into noise; what is remembered starts with a living form, and a living form moves when
you do.

`npm run cut` serves it at http://localhost:5390/. `?frame=141` stands on a frame, and `?bare` leaves the picture alone.
On delineate's page it plays in `[data-cut-stage]`, where its still waits (`embed.ts`); the page's line is measured from
that hook, so keep it.

## Direction

- **Light is the leading part.** Each product is a small pane that gives light. One becomes millions, a sea of light. It
  blurs, its colours cancel into grey, and it goes out. In the dark one true light opens, passes through a form, and comes
  out as every colour there is. It fills the sky. Then it looks at you.
- **Colour tells the same story**: many and bright; all of them at once; grey; black; white; then the whole spectrum,
  alive. Frames 214 to 239 are the only grey in the film, and it means something.
- **Pictures tell it, and six lines help**: In 2026, which turns into In 2027. Everyone can build a SaaS. BUT. noise.
  Living, Form. moves when you do. If a picture can say it, take the word out.
- **Loud, then quiet.** A full picture is followed by one with a single thing in it.
- **Nothing is laid on top.** No grain, vignette, chromatic fringe or blur added afterwards. Light that spills, depth,
  refraction and speed are welcome where the scene itself makes them.
- **Dark, and colour in it.** One lamp, and what it does not reach is black. The eye is filmed like a silver portrait: a
  soft lamp high on the left models the lid, and the other half of the face is gone. The only colours are the windows in
  its shine; when we go into the pupil they fill the picture. Later its iris carries the sky, and the face stays silver.
  The slit in "Living" lights a dark room, not a wall.
- **As fine as a photograph, and never one.** The skin (`eye-skin.ts`) is a relief in millimetres: the lid on the ball, the
  fold, the bag, creases that follow the lid's edge, pores. It is carved and lit once at the start, with its own shadows,
  and then only drawn out and gathered as the eye looks about. What gives it away is evenness: a rim lit all along, a
  symmetrical outline, one net of cells everywhere, light on both sides.
- **The mark is not ours to redraw.** delineate's d is two sheared pieces round a window of 16 by 9 (`mark-shape.ts`). What
  it is made of may change, its shape may not.
- **It is all one movement.** The windows drain into the eye, the noise is those windows, the six marks are grains of that
  noise, the horizon is the marks lying down, the sky was the light in the eye, and the end is the beginning.

## Timing sheet

144 BPM and 24 frames a second, so a beat is 10 frames and a bar 40: twelve bars, 480 frames, 20.000 seconds. Every beat has
a kick except in bar 9 (320 to 359). Bar 10, at 360, drops lower and opens into a hall. `film/score.ts` holds all of the
score that the picture needs.

| Frames | Words | Picture | File |
|---|---|---|---|
| 0–19 | In 2026 | A white page, black type with a body; the last digit is a wheel, and it clicks on the kick. | `year-page.ts` |
| 20–39 | In 2027 | The 7 lands and it is night. The figures are immense and lit from within; we go through the 0. | `year-night.ts` |
| 40–99 | Everyone can build a SaaS | One prompt box that never moves, while on every kick the world round it is another product. | `everyone.ts` |
| 100–159 | | Enter. One shining window; a wall; a street on black water; a city; a galaxy of windows. | `flood*.ts` |
| 160–179 | BUT | One word, the whole frame, two flat colours. | `flood-but.ts` |
| 180–209 | | An eye in the dark, whole, and then very close. The windows stream into the pupil, and we after them. | `eye*.ts` |
| 210–239 | noise | They are too small to be anything, and their colours cancel. On the kick all that is not the word drops away: raked sand, in one low light. On the next it runs out. | `noise.ts`, `noise-word.ts` |
| 240–299 | | Six grains did not go out. One on each kick grows into a mark you would know again. | `noise-marks.ts` |
| 300–319 | | They lie down as one still line. | `light.ts` |
| 320–339 | Living | Everything stops. The line stands up and is a slit of light, and there is a room because of it. | `light-room.ts` |
| 340–359 | Form | A bud of cut glass turns in the light and breaks it into its colours. | `light-glass.ts` |
| 360–399 | | It bursts. The spectrum fills everything: a sky, with a flock in it. | `light-burst.ts`, `light-sky.ts`, `light-flock.ts` |
| 400–439 | moves when you do. | The sky was the light in the eye. It turns to the viewer's pointer; with none it finds you by itself. | `eye*.ts` |
| 440–479 | | The iris is cut to the bracket of delineate's d, the slit of light grows a foot and is its stem, and the wheel begins again. | `mark.ts` |

## Where things are

`film/` is all that a reader loads:

- `stage.ts` films a scene: linear light in half floats, the shutter open over several moments (true motion blur, and
  smooth edges for nothing), a little spill of what is above white, and a curve that rolls colours off without bleaching them.
- `film.ts` says which scene plays when and gets them ready. `show.ts` plays: 24 pictures a second, sound, sight, size, the
  pointer. `sound.ts` is the score, and the clock. `score.ts` is the timing. `words.ts` sets a word as a distance field.
- A scene is `(gl) => Promise<Scene>`, driven by the frame alone, so any frame can be drawn at any time. Only the eye's gaze
  also lives in the viewer's own time.
- `windows/` holds the twelve products. Each is a real page in `src/`, and `bake.ts` turns them into `small.webp` (all of
  them), `large/*.avif` and `made.ts` (their colours). `node cut/film/windows/bake.ts <name>` bakes one again.

`look.ts` lays frames side by side and says what each cost: `node cut/look.ts whole out.webp 0-479/12`, or a scene's own name
in place of `whole`. `bar.ts` and `bar.css` are the controls, on both pages. `score/` is the music and its source.

## What it costs

- About 2.7 MB: 1.6 of windows, 0.65 of score, the rest code and type. All of it is made ready before the first frame, so
  nothing is made while the film runs.
- A picture may take 14 ms at 2560 by 1440 on an M5 Max, all its moments counted, of the 41.7 there are. Before the first one
  the hardest frames are drawn unseen and timed, and the film starts at the size that allows. From then on only missed
  pictures count: two in a second and it is drawn smaller at once; none for a while, and at the next cut it is larger again.
  The card's own timer is no guide, since it counts what other programs did meanwhile.
- When the film stands, its picture is drawn once more at the best there is.
- Paused, out of sight or in a hidden tab, nothing runs; only the eye, when paused on, still looks for as long as the pointer
  moves. With less motion asked for, the film rests on the street until it is started. Without WebGL2 there is its still.

## What the work taught

- **Work the light out; do not paint it.** What looked cheap before was flat rectangles, a photograph, and filters over both.
  Area lights with their true fall-off, reflections of the actual scene, and glass that absorbs and disperses by wavelength
  look costly because they are true.
- **Keep strong colours above 1 in linear light** and let the stage roll them off. A colour that is dimmed to be safe goes grey.
- **Out of focus is points on a lens**, a different one for each moment, focused on one distance.
- **A grey made of colours is better than grey.** The noise is the windows' own twelve colours, in shares that sum to none.
- **A solid first, grains only when it falls.** Points never close up into a surface: they leave holes and a furry edge. The
  word is a ray-traced solid, and becomes grains exactly where it gives way.
- **An interface that is looked at must be designed, not indicated.** Each window is a page with real content, set by hand.
- **The page is part of the picture.** While the film is a white page (`paper` in `film.ts`), what lies round it and on it is
  paper and ink too; on the kick at 20 all of the window is night.
- **A release meets half-kept files.** Browsers keep files for ten minutes, and one old module beside new ones stops the
  film without a word. So `build.ts` stamps every import with the build's own number, and a page whose film does not come
  fetches its files anew, once.
- **Thin bright lines need more moments, not more brightness**; `taken().most` caps what one moment may give.

## Credits

The score "Deep" is ours, made with Surge XT and Setloom; every sound in it is synthesised. The type is General Sans
(Fontshare). The products are invented, and no photograph, scan, stock or generated picture is used.
