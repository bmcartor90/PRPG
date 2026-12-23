# Round 3: one game, built by all four

Working title: **LAMPLIGHT**. Folder: `/home/claude/jam/final/`. You each own files. Never edit another owner's file; leave a dated line in `final/NOTES.md` (append only) saying what you need from whom, and check that file now and then.

## The decisions (made by the director from your critiques; build these, argue later)
- **Look:** Vesper's flooded forest at the last hour of night, gouache print, with the sun rising as lamps are lit. Briar's rule on top: **red is theirs, gold is yours.** Text and meters on screen: almost none.
- **Hero:** Tide's jointed figure in Oda's costume (short coral coat that ends above the thighs, ivory hood, short scarf). She has a real SWORD on her hip and a LAMP-SHIELD on her back: a small round shield with a lantern glass set in it. It is the light source, the block, the bash, the flare and the sled. One thing instead of three.
- **Buttons:** move, jump, **Sword**, **Shield**, and Down as a modifier. Plus one optional key, Swap, which trades hands.
  - Sword: the draw is the first cut. A cut carries her forward. In the air with Down: a stab that bounces her off anything it hits.
  - Shield, tap: a burst in one of 8 directions (Vesper's flare, Ember's dash that turns the speed she has into a new direction). It bashes monsters, and its flash opens leaves in range. Hold on the ground: guard. With Down on a slope: ride it.
  - Either hand can hold either thing. An empty hand grabs by itself. If a hand is needed, she puts away whatever it holds without slowing (shield first to the back). With the sword out she hangs, swings and catches by ONE hand and may still cut with the other. Hand over hand needs both hands, so moving along a line stows the sword.
- **Heat is light.** One number, 0 to 5, Ember's rules: a NEW touch in the air, or a hit on a monster, adds one. Repeats pay nothing. Standing on ground drains it. It raises her speed cap, and it is the brightness of the lamp: it sets how far ahead leaves open. A burst refreshes on a new touch. Being hit costs 2 heat and a knock; there is no health and no death. At 0 heat a hit drops her a short way back. No free air jump: only a touch, a hit or a spring gives one back.
- **Walls:** Ember's wall turn and speed-returning vault, Tide's climb (push in and jump), but the same wall gives less each time without a new touch. No player who only holds Right and mashes Jump may get stuck.
- **Toys:** Tide's rope (Down loads it, an early jump waits), bamboo bow, vines, the overhead line; Vesper's lamps, the path that unrolls, one-handed lantern hooks. River: springs her out, costs time.
- **Monsters:** Briar's assassin vine (marks, bites, sticks gold: swing on it, cut it, or block it) and bramble hog (jump, stab, block, bash over, bounce on its belly). Finale: a bramble **heart** wrapped round the last lamp. Hits open it; no waiting. It cannot be skipped: the last lamp is the exit.
- **Turning:** a skid-turn pose. She never mirrors at once while sliding the other way.
- **Length:** a fluent player 40 to 50 s. The "masher" (holds Right, taps Jump, never anything else) must not finish; everywhere before the finale she must be able to get along, slowly, taking at least twice as long. A clumsy player who also taps Sword must be able to finish.

## Files and owners
| File | Owner | What |
|---|---|---|
| `core.js` | Ember | constants, TUNING, state, input, map collision, modes, movement, heat, burst, walls, ledges, slides, ride, lamps and leaves, `step` |
| `toys.js` | Tide | ropes, bow, vines, overhead line, hooks, river, all their physics and grabs |
| `foes.js` | Briar | monsters, sword, stab, guard, bash hits, being hit, the heart |
| `level.js` | Ember builds the layout, each owner sends wishes by NOTES | plain data |
| `bots.js`, `test.js` | Ember starts them; everyone adds the tests for their own part in `test_<name>.js` | fluent, clumsy, masher |
| `hero.js` | Tide | the figure, all poses, sword and lamp-shield in either hand |
| `view.js`, `art.js`, `index.html` | Vesper | world, camera, light, particles, leaves, lamps, HUD, attract mode, touch buttons, main loop |
| `foes_view.js` | Briar | drawing of the monsters, cut arcs, in Vesper's palette |

Load order in the page and in node: core.js, toys.js, foes.js, level.js. Each is a plain script that adds to one global `G` (`var G = (typeof G!=='undefined')?G:{}`; in node use `globalThis.G`). `require` of `final/sim.js` (Ember writes this three-line file) loads all four in node.

## The contract
Units tiles and seconds, y down, (x, y) between her feet. DT = 1/60. All the round 1 portability rules hold: flat state, no closures, no allocation in step, no Math.random, no strings.

`G.input()` -> `{x:-1|0|1, y:-1|0|1 (1 = down), jump:bool, sword:bool, shield:bool, swap:bool}`
`G.makeState(level)`; `G.step(s, I, T, L)`; `G.TUNING`; `G.LEVEL`.

State fields everyone may read (core.js creates ALL fields, including the ones toys and foes ask for; sizes are fixed maxima):
- body: `n` tick, `x y vx vy`, `face` -1|1, `st` mode, `stT` seconds in mode, `dist` ground distance travelled (for feet), `slope`, `turnT` >0 while skidding round, `low` bool
- modes `G.ST`: GROUND 0, AIR 1, SLIDE 2, BURST 3, WALL 4, VAULT 5, HANG 6 (ledge), RIDE 7, ROPE 8 (standing on a rope), VINE 9, LINE 10 (overhead), BOW 11, HOOK 12 (one-handed swing point), FOEVINE 13 (swinging on a stuck monster vine), WATER 14, DOWNED 15, WIN 16
- hands: `hands[0]` her right (near when facing right) and `hands[1]` her left: 0 empty, 1 sword, 2 shield, 3 gripping. `swordHand` 0|1 is the preferred hand for the sword; the shield prefers the other. `drawT` 0..1 progress of the latest draw, `drawHand`, `drawItem`, `stowT` likewise
- grips: `hx hy` the point gripped by the leading hand, `hx2 hy2` second hand, `twoHands` bool, `bodyA` body angle from straight down (+ = feet forward to the right), `bodyW` its rate, `obj` index of the thing held
- fighting: `atk` 0 none 1 cut 2 aircut 3 stab 4 guard, `atkT` seconds in it, `atkN` which cut in a row, `hurtT` >0 after a hit, `parryT`
- burst: `burst` charges 0|1, `bdx bdy` direction
- heat: `heat` 0..5, `heatT`, `combo`, `last` id of the last touch
- `ev` bits for this step (G.EV: JUMP LAND BURST LEAP CATCH FLING CUT HIT HURT BOUNCE HEAT COOL LAMP LEAF DRAW STOW SPLASH SKID VAULT BITE HOGCHARGE HEARTHIT WIN) with `ex ey` where, `em` how hard
- world arrays: `lamp[8]` 0..1 lit, `leaf[24]` 0 shut..1 open, `wave[8]` radius of the light wave leaving each lamp, `rope*[]` (Tide defines and documents), `vine*[]`, `bow*[]`, `hook*[]`, `fk[16]` monster state, `ft[16]` its timer, `fx fy fvx fvy [16]`, `fhp[16]`
- helpers core offers to the others: `G.boxHit(s,L,x,y,hw,h)`, `G.floorAt`, `G.go(s,mode)`, `G.toAir(s)`, `G.touch(s,T,id)` (pays heat for a new touch; ids: 0+ walls, 100+ ropes, 200+ vines, 300+ lines, 400+ bows, 500+ hooks, 600+ foes, 700+ lamps, 800+ leaves), `G.emit(s,bit,x,y,m)`, `G.freeHand(s)` (stows if needed, returns the hand), `G.wakeRadius(s,T)`
- hooks core calls: `G.toysStep(s,I,T,L)` every tick before movement (physics of all toys, ridden or not), `G.toysMode(s,I,T,L)` when `st` is a toy mode, `G.toysCatch(s,I,T,L)` in the air, returns true if caught; `G.foesStep(s,I,T,L)` every tick after movement; `G.foesAct(s,I,T,L)` handles the Sword button and guard, any mode; `G.foesBash(s,T,L)` during a burst; `G.foesMode` for FOEVINE and DOWNED
- level: `floor` polyline, `boxes [x0,y0,x1,y1]`, `ropes [x0,y0,x1,y1,sag]`, `vines [x,y,len]`, `lines [x0,y0,x1,y1,sag]`, `bows [x,y,len,lean]`, `hooks [x,y]`, `water [x0,x1,y]`, `lamps [x,y,last]`, `leaves [x,y,w,lampOrMinus1]`, `foes [kind,x,y,a,b]` kind 1 vine 2 hog 3 heart, `start [x,y]`, `checks [[x,y]]`

If something is missing, the owner of core.js decides and writes it in NOTES.

## How to work
First 10 minutes: Ember writes core.js with every field, constant and hook in place and stubs that run, a flat test level, and `sim.js`; the others start from their own code meanwhile and plug in once it exists. Everyone tests against the real files, not a private copy. A run that throws because of someone else's half-saved file: wait a minute, try again. Save files whole.
Then make your part excellent. The whole thing must run in the page when you stop. Use your round 1 port. Up to an hour. The house rules in BRIEF.md still hold.

# Added by the director, after Brad looked in
Brad: "My fear is that you're making your own game, rather than graphics for my game, but this might be right anyway. If you guys create something awesome, I'll just get involved in your project."

So the work must COME APART, and it must stay recognisably his game (two hands each holding one thing, his assassin vine, Body / Agility / Mind, sneaking past or fighting being a choice).
- Every new rule has a switch in TUNING (1 on, 0 off), and the level can still be finished with it off: `ruleHeat` (off: speed cap and lamp brightness stay at a fixed middle value, leaves open by nearness alone), `ruleBurst` (off: the shield only blocks and bashes), `ruleNoStamina` stays 1. test.js proves the level can be finished by a bot with heat and burst off.
- Tuning is grouped by the stat that would govern it: a comment block or sub-table for Agility (run speed, acceleration, jump, air control), Body (knock taken, bash, climb speed), Mind (how far leaves wake, how early a monster's tell shows).
- Each owner adds a section to `final/PORTING.md`, three short lists: **art only** (usable in his game today), **moves that fit his design**, **new rules that would change his game**. Honest and short. His design is /home/claude/prpg/docs/design.md.
