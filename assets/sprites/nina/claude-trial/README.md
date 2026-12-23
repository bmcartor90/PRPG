# Nina as a jointed figure: trial, 2026-12-22

Drawn in code by Claude (Opus 5.6), not by an image generator. **A trial. Brad asked for it and has not approved it.** The Nina in the feel lab is still the Meshy one.

`python3 pack.py` (numpy, scipy, Pillow) redraws all 165 frames, the atlas and the items in under a minute.

- `nina.py` is the figure: hood, face, robe, limbs, lighting. Change it once and every frame changes.
- `moves.py` is the moves, written as positions of hips, feet and fists.
- `nina_atlas.json` is in the format of `../atlas/nina_atlas.json`, with exact fists on every frame. Hanging frames have no `handX`/`handY` yet: use the front fist.
- She stands 321 pixels, 1.7 tiles. The crawl is 0.84 tiles tall.

Moves: idle 6, walk 8, run 8, jump 6, crouch 2, crawl 6, slide 1, lunge 1, hang 2, pullup 11, rope 6, and 7 each for sword and shield, near hand and far hand.

Added for wall and grab play (Brad, 2026-12-22: "one-handed grabs. Two-handed grabs. wall slides, leaps off of walls"): sprint 10, rise 2, fall 4, land 3, wallslide 4, wallleap 4, flip 8, and grab_near, grab_far, grab_two with 15 each.

- The three grabs are a swing: frame 0 is 70 degrees back, frame 7 straight down, frame 14 is 70 degrees forward. The grip is 338 pixels above the ground point. Pick the frame from the swing angle.
- `wallslide`: the wall is 44 pixels ahead of the ground point. `wallleap`: she has already turned, and the wall is 44 pixels behind.
- The robe is drawn moving with the air, so rising, falling and sliding down a wall need their own frames.

Not drawn: ladder and wall climbing (from behind), staff draw, guard, face down and get up, one-handed hangs, rope slide, draws while walking or running.
