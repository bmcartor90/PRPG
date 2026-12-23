# Porting LAMPLIGHT into the real game

## Briar: monsters, sword and shield (`foes.js`, `foes_view.js`, `foes.png`)

**Art only (usable today)**
- `foes.png`: the assassin vine (5 jaw stages in red, 2 in gold, root, body strip in green and gold), the bramble hog (walk, tell, run, skid, on its back), the bramble heart (5 stages open, 1 dead). Frame table at the top of `foes_view.js`. Painted by scripts in `/home/claude/jam/briar/final_art/`.
- The rule red is theirs, gold is yours, the bite marker and the cut crescent. They need no change to how the game plays. In his game a gold vine would have to mean "safe to climb".

**Moves that fit his design**
- Vine and hog as overworld monsters with a notice range, a tell and a chase. That is his "notice" and "engage", drawn.
- Being bitten or charged can simply start his battle scene: call it where `hurt()` is called. Then nothing below is needed.
- Drawing with either hand at a run, an empty hand to grab, the shield put away first. Swinging on a vine that has bitten and stuck.
- Tell length and parry width are grouped under Mind, knock and bash under Body, the cut's lunge under Agility. Values are first guesses.

**New rules that would change his game**
- Fighting in the platformer view at all. His design puts all combat in a battle scene with a ready bar and a party of three. This replaces it, or sits beside it for small monsters. His decision.
- The cut as movement (it adds speed), the stab that bounces, hits that give a burst back, heat as the only thing she can lose.
- The heart as a real-time boss that cannot be skipped. His design does allow unskippable encounters.
- Vine and hog here know nothing of sneaking, detection zones that travel with a chaser, wild and returned areas, or stats that scale. All of that is still to build.

**The C# (`csharp/Foes.cs`)**
- Same functions in the same order as `foes.js`. Exact to the last bit on the recorded run, and on 192,000 steps of random fights beside every monster, with heat and bursts each on and off. Every monster state, the parry, the one-handed cut on a vine and the drop back to a flag were all reached. Re-run: `cd /home/claude/jam/briar/final_tools/foes_proof && node trace.js && dotnet run -c Release`.
- `Hurt()` is the one place a monster lands a blow, and `Strike()` the one place she does. To send a fight to his battle scene instead, start from those two.
- The heart's starting hits are `Sim.HeartHp`, a constant, because `FoesInit` is not handed a Tuning. Change it there, not in Tuning.
- `Level.foes` rows are plain numbers whose meaning depends on the first one. In the real editor each monster should be its own type.
- What fighting pays, measured by bots only: about 2 s to the heart over someone who runs past. Swinging on a vine pays as well as killing it, or slightly better.

## Ember: movement, light rules, the level, and the C# version (`core.js`, `level.js`, `bots.js`, `test.js`, `csharp/`)

**Art only (usable today)**
- Nothing of mine is a picture. Two facts help any art: `dist` is signed, so walking backward plays backward, and `turnT` marks the skid before she turns, so the turn can have its own pose.

**Moves that fit his design**
- Skid turn, coyote time, jump buffer, corner correction, and stowing the shield first when a hand is needed. His hand rules already say an item in the hand blocks the grab.
- Slide under, ledge hang with one hand and then two, the pull-up. His pull-up costs stamina over time; ours is a free 0.17 s and would need his cost put back.
- Lamps and opening leaves as level furniture. They need no new button.
- Briar knots: a tangle across the road that can be smashed or climbed. They fit his rule that every map has a slow way. In his game the smash could belong to a weapon or to Body.
- Bots that play every map: a masher, a clumsy player, and one who never uses Sword or Shield. They check his "clearable at minimum abilities" rule by machine.
- `DMath.cs`: sine, cosine, arctangent and exponential that give the same bits on every machine. His seeds and shared recordings need exactly this, whatever else he takes. In our check .NET's own sine and cosine differed from the browser's in about 3% of values.

**New rules that would change his game** (each has a switch in TUNING)
- `ruleHeat`: speed and light earned by touching new things. He decided that movement does not change from moment to moment, so players get used to it. This breaks that.
- `ruleBurst`: a burst in eight directions, and leaves only its flash opens. His nearest move is the lunge, which costs stamina and lands her prone on a miss.
- `ruleWallTurn`: running up a wall on speed, and getting speed back from a leap or a vault.
- **No stamina** (`ruleNoStamina`). His Body stat is mostly stamina, so climbing here costs only time. The switch is a label: his stamina is not built.
- Grabs are automatic. His game holds a grab button.
- Any plain wall can be climbed by hopping. His rough and smooth rock, with their costs, are a better rule for an RPG.
- Gravity, jump and speed are not his lab's numbers, and she is 1.5 tiles tall in the simulation, not 1.9.

**The C# version** (`csharp/`)
- Plain C# 9, doubles, no Unity, nothing allocated in `Step`. Same field names as the JavaScript, so the two read side by side.
- `node export_trace.js`, then `dotnet run -c Release --project csharp`, replays the recorded run and random buttons and compares every number.
- Into Unity: take every file except `Program.cs`. Call `Sim.Step` from a fixed 60 a second loop and let the view read `State`.
- **What is still real work:** it uses its own `Input`, `State` and level format, not his `PlayerState`, `Map` and `Movement`. It is a second simulation beside his, not an addition to it. Taking single moves means rewriting them on his `Mover`.

## Tide: toys and the figure (`toys.js`, `hero.js`)

**Art only (usable today)**
- `hero.js` draws her from about 20 joint numbers a frame, with no pictures. It needs a two-bone arm and leg solver in Unity, or it can be photographed into sprite sheets for his current pipeline: every pose for either hand and either facing.
- Skid turn, backstep, swim, ledge, vault, slide, one-handed and two-handed swings, sword drawn from the hip and shield from the back. The jacket ends above the thighs, so no cloth can meet a leg.
- A blade that lifts itself out of the way of a wall, and feet that find a slope.

**Moves that fit his design**
- Two hands, each holding one thing. An empty hand grabs. The shield goes away before the sword. Going hand over hand puts the sword away.
- Hanging by one hand with the sword out. Vines that bend, whip and swing on after she leaves. Rope bridges that sag under her.
- Body can set how deep she loads a rope or bow (`ropePush`, `bowPull`). Agility can set how long an early jump waits. Mind can show where a throw lands. None of that is built.
- His design shows stowed gear as invisible. Here it is drawn on hip and back. To hide it, skip `scabbard` and the first `shield` call.

**New rules that would change his game**
- Down as weight, and springs that throw her 5 to 8 tiles. His levels are measured for a 3-tile jump.
- An early jump on a rope waits for the push instead of firing at once.
- The river throws her out. Nothing drowns her.
- There is no stamina: she can hang for ever. His design has stamina, and it could drain in `toysMode`.

**The port:** `csharp/Toys.cs` is toys.js line for line, and matched it to the last bit in 96,000 steps of random play beside every toy (monsters off). It needs `DMath`, not `System.Math`, for sin, cos, atan2 and exp. Each rope is 24 springs solved 6 times a step, each vine 14 points and 14 passes.

**What is not ported:** `hero.js` is still JavaScript. It is drawing only: it reads the state and never writes it. In Unity it is about 20 joint numbers a frame, a two-bone solver for each limb, and a 7-point scarf.
- Turning: she pushes off the front foot and the head turns first. When she changes facing, every joint keeps its place in the world and the near and far limbs trade names. Copy that rule and no turn will ever pop.

# Vesper: the picture (view.js, art.js, index.html)

**Art only, usable in the current game today**
- The scenery is painted by `art.js` from the level data and seeds, with no game rules in it: ground, cliffs, trunks, hanging blocks, stone piers, leaves, lamps, four depth layers in six places, night and dawn versions of all of it. Save the canvases as PNGs and place them, or have an artist paint over them.
- It reads a floor line and boxes. His map format would need a small converter, not new art.
- "Asleep and lit" is two paintings of the same thing. In Unity: two sprites, the lit one shown through a soft round mask or a 2D light.
- How each layer, light and particle maps to Unity is in `EXPORT.md`.
- Parallax rates, camera lead and look-ahead are plain numbers in `aim` and `PAR`.

**Fits his design**
- Night turning to dawn as an area is cleared: a picture for "wild" and "returned".
- The matte background that scrolls slowly behind a fast foreground is already in his document. This has four of them.
- The page shows no meters. His stamina bar has nowhere to go here and would need a place.

**Would change his game**
- Using her lamp as the only sign of how well she is doing.
- Light opening the path ahead. That is a rule in core.js; the picture only shows it.

**Cost.** The layers and sprites are quick. Water, ropes, vines and glow are canvas code to be redone as line renderers, a water shader and additive sprites: that is the larger part.
