# Vesper: bring the morning

**The look.** A flooded forest in the last hour of night, painted like a gouache print: flat inked trees on stilt roots, a coral band on the horizon, and paper seed-lanterns that turn everything near them from sea-green to rust and gold.

**The run.** Speed fills her lantern, a full lantern makes her faster and opens the way ahead, and each great lamp she reaches raises the sun.

## What is new
- **Light is the fuel, the map and the reward.** Running, leaping and swinging charge it. Leaves are shut buds until light touches them, so a bright runner has the path open early and a dim one has to trust it. With no light at all she drops to the slow route.
- **The path that unrolls.** Lighting a lamp sends a wave of light out at 12.5 tiles/s. It opens a row of leaves across the gulf one by one, and they close again. You run with the light.
- **Flare (one button, eight ways).** Spends 22% of the lantern on a burst of speed, opens every leaf in 7 tiles and scatters the moths. On a rope she keeps hold and zips along it. One per hold or footing.
- **Hands.** One hand on a lantern ring, two on a vine, hand over hand on the rope, one hand then two on a ledge. All catch by themselves; Down lets go.
- **No health bar, no lamp counter.** The lantern on her belt is the meter. The sky is the progress bar.
- **No death.** A fall lands in shallow water or on low ground. The first pool has a bank to walk out of; the later ones have a bounce pod at the far end.

## How the game should run
Stay at a constant 60 steps a second with automatic grabs, not a grab button: the skill is in when you let go. Areas are asleep or awake, which is the design document's "wild and returned", made visible. The three stats already fit: Agility is run speed, Body is how long and how fast she holds, Mind is how far her light reaches. Monsters could use the same number: bright is fast and seen, dark is slow and unseen. That last part is an idea; nothing here proves it.

## What it costs to port
- `sim.js` is about 210 dense lines: one state object of numbers, booleans and fixed arrays, one input, one tuning table, one level. It should go to C# nearly line for line. `bot.js` is only the attract mode.
- Picture: sky, 4 looping sprites, the ground sprite twice (asleep, lit), 2 front sprites. "Lit" is a second texture shown through a 2D light. Additive glows, two line renderers (scarf, trail), three small particle systems.
- `art.js` paints all scenery at load from seeds. For the real game, export those canvases as PNGs or have them repainted by hand.
- The heroine is the kit's figure with a new costume, a short coat that ends above the knee, and one new move (`src/`).

## What I would cut
The rope's little lanterns, the frogs, the far-off strider. Keep the unrolling path, the rising sun and the lantern on her belt.
