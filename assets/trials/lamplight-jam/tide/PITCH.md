# TIDE: the world is the toy

**The look.** A bamboo gorge just after rain: wet blue stone, green mist, gold bamboo, one red jacket. The sun comes out as she nears the bell.

**The run.** One rule covers every object: push it down and it throws you up. Run in, throw your weight into it with Down, and jump as it comes back.

## What is new
- **No double jump and no dash.** The rope, the bow and the river are the double jump. A ground jump is 3.1 tiles. Off a rope it is 5.1. Coming in heavy with Down it is 9.0.
- **Down is a verb.** It makes her fall harder in the air, sinks a rope deeper, slides her down a vine, tips a gutter sooner and dives her in the river.
- **The bamboo bow.** She grabs the tip and pulls back. It bends almost flat and throws her about 18 tiles, from a high ledge.
- **The gutter.** It fills from a spout, tips by itself and knocks back. Her weight tips it too, and the water goes with her.
- **You may jump early.** Press while the rope is still sinking and it waits, then fires at the right moment. This is the most important kindness in the build.
- **A miss is another spring.** She falls in, the river throws her out, and any wall can be climbed. There is no restart.
- **A drawn-by-joints hero.** Hands are solved onto the hold and planted feet onto the ground every frame. The jacket stops above the thighs, so no cloth can meet a leg. The weight and swing are in the braid, which hangs behind her.

## What it costs to port
- `sim.js` is about 415 dense lines: a flat state, one tuning object, a data level and `step`. It uses no engine physics.
- Each rope is 24 numbers on springs, solved 6 times a step. Each vine is 14 points and 14 passes. A bow or a gutter is one angle and one speed. A whole step takes well under a millisecond here.
- Risk: `sin`, `cos`, `atan2`, `exp` and `pow` can differ in the last digit between machines. Replays shared between machines would need table versions.
- The figure needs two-bone arms and legs in Unity instead of sprite sheets. That is new work for the animation side, and it drops the 204 frames.
- Rope, bamboo and water are drawn as strips along the simulated points.

## For the RPG
Body could set how hard she loads things. Agility could set how wide the timing window is. Mind could show where a throw will land. None of that is built.

## What I would cut
- First: the plank bridge. It is a stiff rope.
- Second: the overhead line's sling. The crossing is good, but few players will find the throw.
- Keep the rope, the bow, the gutter with its slide, and the river.
