---
name: kinetic-cut
description: >
  Make or change Cut (cut/): a film of twenty seconds drawn live in WebGL2 and cut to its own techno score, in which light
  tells a story: product windows, noise, one light, glass, sky and an eye that follows the viewer. Use for a new shot, a
  change of timing, light, colour, camera, words or product windows, for glass, water, sand, eye or flock shaders, for
  shimmer, sync or frame cost, or for making another short film the same way. Use it even if the user never says "skill".
---

# Kinetic cut

A film whose pictures are worked out while it plays: real light on real forms, filmed with an open shutter, on the kick.
Read `cut/notes.md` first: it has the story, the timing sheet, where everything is, and what the work taught.

## The bar

- **Every frame could be printed and hung.** Stop anywhere, at full size. If it does not hold, no movement will save it.
  Shrink it to 200 pixels: it still says its one thing.
- **The story is there with the sound off and the words gone.** A word stands only where a picture cannot say it.
- **Rich where it is loud, one thing where it is quiet.** Many clean, saturated colours, or black with one light in it.
  Nothing is dimmed or greyed to hide weak work; if a picture is weak, its form or its light is at fault.
- **Film a face as a photographer would.** One soft lamp from one side, half of it black, silver rather than skin colour,
  and one bright thing in it. An eye lit from everywhere, in every colour, looks like a game's, however fine its iris.
  Hold it beside a good photograph, at one size, before you believe it.
- **Dark, and colour in it.** Light one thing and let the rest go black. A face, a wall or a room that is lit all over looks
  like a model of itself.
- **delineate's mark keeps its shape** (`cut/film/mark-shape.ts`); only what it is made of may change.
- **Nothing is laid on top.** No grain, vignette, fringe, scan lines or added blur. Glow, blur, depth and dispersion come
  from the scene's own light, speed, lens and glass.
- **What is looked at stands being looked at.** Interfaces are designed as real products with real content, never boxes
  standing for one. Materials are believed: paper has fibres, glass gets darker with depth, sand has grains.
- **The music is the timing sheet.** Cuts and blows are on kicks, and stillness is where the kick is gone. Take the times
  from `cut/film/score.ts`, never by ear.
- **Turn one shot into the next.** Where there is a cut, the eye lands where it left.

## Making a shot

1. **Say it in a line**: what is seen, what changes, on which frame, what in the score causes it. Put it in the timing sheet.
2. **Light it before you detail it.** Decide the lamp, what it cannot reach, and which colour the picture is about.
3. **Write a scene**: `(gl) => Promise<Scene>`, driven by `ask.t` alone, drawing linear light with no upper limit. Take the
   camera helpers from `flood-space.ts`, a word from `words.ts`, a product from `windows/`.
4. **Look at it stopped**: `node cut/look.ts <scene> out.webp 226 --width 2560 --across 1`. Say what is weakest, mend that,
   and look again. Three times is usual.
5. **Then look at it move**: ten to twenty frames as a strip. One idea to a beat; it arrives on the kick.
6. **Then the joins**: the last frame before and the first after, side by side, with `whole` as the scene.

Trace what has a closed form (planes, spheres, a word's extruded distance field) instead of marching it. Give what is fast
or thin more `moments`. Make surfaces from solids and only what flies from points.

## Showing it to the owner

The look may be remade; the content is theirs. Before replacing any scene, line or idea, show a still or a preview and say
what would go. Never take content out because the new look has no place for it.

## Done means

- `npm run check` and `npm run cut:build` pass, and the console is silent.
- **Seen**: every fourth frame of the whole film; each shot's key frame at 2560 wide; both sides of every join, and 479
  beside 0; the film played through with its sound.
- **Time**: a full loop with sound, 480 of 480 frames shown, and the picture within one frame of what is heard.
- **Cost**: under 14 ms a picture at 2560 wide with nothing else on the graphics card; nothing drawn when paused, out of
  sight or hidden.
- `cut/notes.md`, the README line and this skill say what is true now.
