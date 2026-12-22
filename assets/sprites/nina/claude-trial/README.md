# Nina as a jointed figure: trial, 2026-12-22

Drawn in code by Claude (Opus 5.6), not by an image generator. **A trial. Brad asked for it and has not approved it.** The Nina in the feel lab is still the Meshy one.

`python3 pack.py` (numpy, scipy, Pillow) redraws all 85 frames, the atlas and the items in under a minute.

- `nina.py` is the figure: hood, face, robe, limbs, lighting. Change it once and every frame changes.
- `moves.py` is the moves, written as positions of hips, feet and fists.
- `nina_atlas.json` is in the format of `../atlas/nina_atlas.json`, with exact fists on every frame. Hanging frames have no `handX`/`handY` yet: use the front fist.
- She stands 321 pixels, 1.7 tiles. The crawl is 0.84 tiles tall.

Moves: idle 6, walk 8, run 8, jump 6, crouch 2, crawl 6, slide 1, lunge 1, hang 2, pullup 11, rope 6, and 7 each for sword and shield, near hand and far hand.

Not drawn: ladder and wall climbing (from behind), staff draw, guard, face down and get up, one-handed hangs, rope slide, draws while walking or running.
