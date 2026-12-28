# Zoom

A picture book with no last page. Six painted worlds, each hidden in the one before, and the last holds the first:

| World | Line | Next one is in | Scale | By day, by night |
|---|---|---|---|---|
| `lake` | Across the lake, one window is lit. | the window | 34 | first light, cold and rose; full moon |
| `room` | In the room, a cup of tea is still warm. | the tea | 32 | low sun across the table; one oil lamp |
| `sea` | In the cup there is a sea. | the whale's eye | 64 | a gold evening; violet, with light in the water |
| `snow` | In the whale's eye it is snowing. | the lantern | 42 | white, nearly without colour; the lantern alone |
| `meadow` | In the lantern it is summer. | a maple seed | 48 | noon; a new moon and fireflies |
| `tree` | In the seed a tree stands in the rain. | the last drop on the leaf | 46 | grey rain, the last leaves; the moon behind the rain, an owl awake |

Once round is 32.6 octaves, about six and a half billion times, and takes three minutes when left to itself. `npm run zoom`
serves it at http://localhost:5420/.

## How it is built

- **`paint/`**: the hand. `brush.ts` turns a world into a list of strokes, each a curve with a width, a depth, a brush,
  and its colour by day and by night. `kit.ts` paints land, trees, leaves, cloud and mist; `solid.ts` paints things in the
  round, with the light on them worked out once; `noise.ts` is chance with a memory, so a world is always the same picture.
- **`worlds/`**: one file for each world: what it says about itself (`World`) and the function that paints it.
  `cottage.ts` is the lake's house. `worker.ts` paints them off the page's thread.
- **`camera.ts`**: the fall. Within a world every stroke has a depth, so near things pass and far ones wait; between
  worlds the scale runs on without a break. What is passed has faded before it is behind the eye, so nothing goes out.
- **`stage.ts`**, **`shaders.ts`**: the one WebGL2 context. Three worlds are in sight at once: the one the eye is in, the
  next, and the one inside that. Each is drawn to its own target, farthest in first, and laid in the opening of the one
  before. A stroke gets its bristles in the shader, so it is as crisp near as far. The last pass brings it to paper.
- **`fall.ts`**: time and the hands. It asks for a frame only while something moves, has worlds painted before they are
  needed, and gives back the ones behind.
- **`pace.ts`**: how finely to draw. When a frame costs the GPU too much the painting is drawn at down to 0.45 of its size
  each way before any frame is late, and at full size again when there is room.
- **`main.ts`** is the page, **`card.ts`** the card on delineate's page, **`still.ts`** the lake on a plain canvas for a
  browser without WebGL2.

## Rules a change must keep

- **No seam.** A world is let go only when its opening has passed the edges of the window. Whatever it lays after
  `opening()` must lie outside `clear`, or nearer than depth 0.978, or be marked `skin`, which fades on the way in.
- **Depth belongs to things.** One wall, one trunk, one lantern has one depth. What runs away from the eye is laid in
  cells. Pieces of one line at several depths come apart as the eye nears.
- **Nothing is drawn at rest.** Paused, off the screen, covered or in a hidden tab it asks for no frame. The card also holds
  still while the page is being scrolled, and runs at 30 frames a second.
- **It moves by time, not by frames**: 60 a second, or every refresh when the root has `data-pace="full"`.
- **The reader sets the speed**: half to four times, by the slider, and it is kept. Only the fall is quicker; snow, water and
  fire keep their own time.
- **Less motion** means a still that goes from world to world by key, wheel and hand.
- **Effects say what they are for.** The mist is on the lake, the steam on the tea. Bloom is only on what gives light. The
  grain is the paper. Take them off with `zoom.fall.stage.plain = true` in the console and draw again: the picture must
  still stand.
- **The words are few.** One line to a world, set under the picture, never on it.

## What it costs

Measured on an M5 Max in Chrome. A frame takes 1.1 to 5.2 ms of GPU and CPU together. The first picture is there 0.4 s
after the page is asked for, and the room, the slowest to paint, 1.7 s later. Targets take 33 MB at 1440x900 and 61 MB at
2400x1000; strokes take 8 to 11 MB a world, with four or five worlds held.

## Checking

    node zoom/look.ts                 seams, idle frames, frame times, weak GPUs, lost contexts, errors
    node zoom/look.ts quick           the same at one size
    node zoom/look.ts pictures <dir>  every world by day and by night, at rest and on the way, at three sizes

On the page, `?at=2.5` begins halfway through the third world, `?still` begins at rest, `?theme=night` begins at night.
`window.zoom` has the fall, and `zoom.place(2.5)` gives the place in octaves.

## What the work taught

- Effects had been covering for the drawing. Judged without them, the first version had nothing to show. Now each world is
  looked at bare first.
- Most faults hide while a world is at rest and show on the way in. Look at 0.3, 0.5, 0.7 and 0.9 of each.
- A night is not a darker day. It has another light, in another place, and other things to find.
