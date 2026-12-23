# The jam brief

Brad is the designer of a 2D side-scrolling platforming RPG ("PRPG", platformer first). Four agents each pitch how the game should LOOK and how it should RUN, as a playable sample. Then you critique each other, then you rebuild. The best parts get merged into one exhibition.

## What Brad said (his words)
- "Our engine went for Mario, but we ended up Mario Bros not New Super Mario. Ori and the Blind forest is a better example of the fast paced and dynamic platforming that I want to be doing."
- "one-handed grabs. Two-handed grabs. wall slides, leaps off of walls. You know, cool stuff?"
- "we'll use gutters, or ropes, or vines, or some things for her to swing from. Let's try monkey bars, or an overhead rope for her to carry herself across"
- "her coattails end up in front of her. That's not possible, they can't phase through her legs"
- "I'm especially interested in watching him draw sword and shield with it in the front hand or back hand."
- For this jam: "Each one should create new visuals. Decide how best this game should run. ... brainstorming and moving outside of my previous bounds is allowed. You and the other four should collaborate to put the most fun, and most portable to the real engine, exhibition."

He is blunt, notices physical nonsense at once (cloth through legs, hands not on the thing they hold, feet skating), and prefers things that work to things that are described. The current characters (Nina, Lucca, Ramorand) are stand-ins; the finished game gets new heroes. You may use Nina, restyle her, or invent someone new.

What the game is, if you want it: /home/claude/prpg/docs/design.md. Three stats: Body, Agility, Mind. Two hands, each holding one thing. Monsters you can sneak past, leap over or fight. A crystal cave is the only area drawn so far. All of it may be challenged.

## Deliverable: `/home/claude/jam/<your name>/`
1. `index.html` plus its files. Opens with an attract mode that plays itself until a key is pressed. Keyboard (arrows/WASD, Space) and on-screen touch buttons. Fits a wide desktop pane and a 380 px phone with no sideways scroll. Vanilla JS and canvas 2D (or WebGL you write yourself). No outside files, no frameworks, no sound that starts by itself.
2. `sim.js`: the whole game simulation. THE PORTABILITY RULE. The real engine is plain C# with no Unity references, deterministic, 60 fixed steps a second (`/home/claude/prpg/sim/Prpg.Sim/`: a state object, an input struct, tuning values, a map, and `Step(state, tuning, input, map)`). So:
   - `step(state, input, tuning, level)` advances exactly 1/60 s. Same inputs give the same result every time.
   - No DOM, no canvas, no Date, no Math.random (use a seeded integer generator kept in the state), no closures or classes with hidden state, no strings built at run time, no dynamically added fields. State is flat numbers, booleans, small enums and fixed arrays: things a C# struct can hold.
   - Units are TILES and seconds, y down. All tuning numbers sit in one `TUNING` object. The level is plain data.
   - The drawing code only reads the state. It may never change it. Dust, cloth, camera shake and light are drawing, not simulation.
   - Loads both in a page and in node (`if(typeof module!=='undefined')module.exports={...}`).
3. `test.js`: run with node. Drives sim.js with scripted input and proves: the level can be finished, the run is identical twice, she never ends up inside a wall, and every signature move really happens. Print PASS or FAIL per claim.
4. `PITCH.md`, one page: the look in a sentence, the run in a sentence, what is new, what it costs to port, what you would cut.

## The bar
- Fun in the first ten seconds. Speed is kept by playing well. A miss costs time, not a restart.
- Forgiving underneath: coyote time, jump buffering, generous grabs, corner correction. Say what values you chose.
- Hands lock onto what they hold. Feet do not skate: pick run frames from distance travelled, not time. Cloth never passes through legs.
- Original art only. Do not copy Ori, any other game, or any known character.
- One short, dense level (30 to 60 seconds) beats a big empty one.
- Real art, not placeholder boxes. Look at your own screenshots and fix what is ugly. Be your own harshest critic.

## The kit: `/home/claude/jam/kit/` (copy what you want, change copies only)
- `reference_page.html`: the current playable page: run, wall slide and leap, vines, monkey bars, rope, ledges, flip, sword and shield. Its movement code mixes drawing and rules, so treat it as a source of ideas and numbers.
- `nina.py`, `moves.py`, `pack.py`: a jointed figure that draws every frame of every move in Python (204 frames, about 1 minute). Poses are positions of hips, feet and fists. You can add moves, change the costume, palette, proportions or shading, or draw a different hero with it. `frames.json`: [x, y, w, h, anchorX, anchorY, backFistX, backFistY, frontFistX, frontFistY] per frame in `nina_atlas.png`; she faces right and stands 321 px = 1.7 tiles.
- `vine.py`: a small lit-tube and crystal renderer, and an assassin vine (root, bendable body, thorns, 7 jaw stages).
- `example_headless_test.py`: how to run a page in headless Chrome from Python and take screenshots without waiting for real time (step the sim yourself, then draw). `/usr/bin/google-chrome` with playwright works. Use your own port.
- Lab art (cave backdrop, rock, ledge edges): `/home/claude/prpg/feel-lab/*.png, *.jpg`. New visuals are the point, so do not just reuse them.

## House rules
- Write only inside your own folder (and `/home/claude/jam/critiques/` when told to). Never touch `/home/claude/prpg` or `/home/claude/logic`. No git. Do not publish anything.
- The machine has 2 CPU cores shared by four of you. Keep renders small, run at most one heavy process at a time, give every command a timeout, close your browsers. numpy, scipy, Pillow, opencv, cairocffi are installed.
- Save working versions early. A playable page at one third of your time, then improve it.
- Budget: up to an hour a round. Stop when it is good, not when the time is up.
