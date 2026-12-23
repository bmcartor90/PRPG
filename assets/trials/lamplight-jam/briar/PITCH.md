# Briar: fighting is moving

**The look:** a linocut hedge at dawn, in ink and sea-green, with one rule: red is theirs, gold is yours.
Anything that can hurt you is red. Anything you can grab, cut or bounce on is gold, and a monster turns from one to the other as it opens. The change is also light against dark and round against spiked, so it does not rest on hue alone.

**The run:** one unbroken line through a hedge, where every monster is also a foothold, and what is in your two hands decides which footholds you have.

## What is new
- **The battle scene should go.** It stops the thing the game is best at. Here a cut carries her forward at 12.8 tiles a second against a 9.4 run, and any hit in the air gives her air jump back.
- **Each monster offers several answers.** The vine marks its target, bites, then hangs there taut and gold: swing on it (free hand), cut it (sword) or let it hit the shield. The hog can be jumped, stabbed from above, blocked, bashed on its back, killed there, or used as a trampoline.
- **Hands are the build.** Both empty: cross bars hand over hand. One empty: hang, swing, and cut with the other. Both full: strongest in a fight, but she cannot hold a vine, bar or ledge.
- **The shield is a vehicle.** Down + Shield rides it over thorns, down slopes and off ramps, and landing on a monster with it gives the highest bounce in the game.
- **Drawing never stops her.** The first cut is the draw. She can draw or stow with either hand mid-stride. The front hand gives the sword more reach, or the shield a longer parry.
- **Mistakes are cheap.** Three petals, four hits in a row win one back, and death returns control in under a second at the last flag.

## What becomes of the RPG
Body, Agility and Mind stay, but act here: Body for shield weight and petals, Agility for flow and air refreshes, Mind for how early the red line shows. The party of three becomes a swap in mid-move, each with a different pair of hands. This part is argued, not built. The cost is real: the ready bar and the work in `combat.md` go, and turn-based players lose their scene. If one must survive, keep it for bosses who talk.

## Cost to port
`sim.js` is about 400 dense lines: one state struct, one input struct of nine buttons, one tuning table, box and ramp collision, four monsters. It has no closures, allocation in `step`, clock or random source. Math.sin, cos, atan2 and sqrt need the same C# care the current sim needs, since results can differ in the last bits between runtimes. The art is a 383-frame atlas made by script. The drawing is the larger job: cut arcs, vines and backdrop are canvas code to be redone as meshes.
It does conflict with the current design: grabbing is automatic, there is no stamina, and there is an air jump from the start.

## What I would cut
The hand swap's small bonuses first, then the flow pips, then the pods' spike cycle. Never the vine.
