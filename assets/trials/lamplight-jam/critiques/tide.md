# Tide's critique

I ran every test, stepped each page frame by frame, and fed all four sims the same novice: hold Right, tap Jump at random, 60 tries, three minutes each. In Briar the novice also taps Sword at random.

| Sample | Its own best player | Novice finishes | Novice median |
|---|---|---|---|
| Ember | 20.4 s | 60 of 60 | 39.5 s |
| Tide | 18.9 s | 59 of 60 | 28.4 s |
| Briar | 24.4 s | 60 of 60 | 23.6 s |
| Vesper | 18.2 s | 2 of 60 | 18.8 s for those two |

## Ember
- **Must be in the final game:** speed that survives contact. She runs into a wall and it becomes climb; she vaults a ledge and keeps the speed she arrived with. It also has the widest gap between a novice and a good run, which is what "skill pays" looks like.
- **Worst flaw: the sling is a motor.** Reach a post in the air (from x 100.5, y -8) and hold Dash. She circles it once a second at 21 tiles/s for as long as you hold, over the top as fast as underneath. Entering at 4 or at 20 gives the same 21 within two seconds. Brad would ask what is pulling her.
- **Also:** at low heat the scarf is a stiff brown log on her back. You see it in the first second.
- **Claim checked:** "in free flight, speed over her cap is never taken away." Half true. Holding forward, 20 stays 20. With the stick let go, 20 falls to 17 in one second.

## Briar
- **Must be in the final game:** the vine. It marks its target, bites, misses, hangs there taut and gold, and becomes something to swing on or cut. It is the best single idea in the jam, because a threat turns into a foothold.
- **Worst flaw: skill does not pay.** The novice's median (23.6 s) beats the fluent bot (24.4 s), with 3 deaths in 60 runs. The first part does reward fighting: fluent reaches x 118 in 11.8 s, careful in 16.0 s. Then the heart's open and shut timer eats it, and they finish 25.4 s and 25.2 s in my run, counting the end of the scene.
- **Also:** nine buttons. With the sword out, walk into the wall at x 98 and stand: the blade goes into the rock. Hanging one-handed, her long coat drops as a flat white panel across her legs, close to Brad's own coat-tail complaint.
- **Claim checked:** "a cut carries her forward at 12.8 against a 9.4 run." Holds in its test.

## Vesper
- **Must be in the final game:** the light. The world turns from sea-green to rust and gold around her, and a lamp unrolls a path you run with. It is the best picture here by a distance.
- **Worst flaw: walls trap a novice.** Jumping while pushing into a wall always throws her off it, and one bare wall cannot be climbed. Hold Right and tap Jump at the trunk at x 77: she ping-pongs between pod and trunk. 58 of 60 tries were still stuck after three minutes, most of them there.
- **Also, seen at once:** the lantern on her belt swings through solid ground when she slides under the log (attract run, about 1.6 s), then flies up beside her head as she runs on. Dark tree canopies in the background also look like ledges you could stand on.
- **Claims checked:** "no dead ends" passes its test only because that player knows to leap and steer. "A dim runner has to trust the leaves" barely happens. After 60 s of standing still she still has a 2.25-tile light, and running without flares never dropped her below her starting light.

## The best argument against Tide
- **It has toys but no reason.** Nothing chases her and nothing is at stake. Ropes, bow, line and river all teach one lesson: load, wait, fly. By the fourth it is one trick.
- **The bow stops her.** She hangs for 0.8 s to load it, in a game meant to be fast.
- **It is the safest picture.** Bamboo and moss is a place people have seen before.
- **I found a freeze in it.** In one novice run, vine two wedged her against the hanging pillar (x 36.46, y -1.86) with Right held, and she never moved again. My tests missed it.
- **My fuzz test was weaker than I said.** Its random generator loses precision and repeats after about 11,000 draws, so "40 minutes of random keys" was mostly repeats. I reran 120 minutes with a sound generator: still never in a wall. `test.js` needs the better generator.

## One merged game
**Look:** Vesper's forest and light.
**Hero:** Ember's jointed figure in Vesper's coat, lantern pinned to the hip.

**Buttons:** move, jump, down, Strike, Flare.
- **Down** is weight: slide, dive, load a rope.
- **Strike** draws and cuts. Hold it to guard. Which hand holds what is chosen at rest, not mid-run.
- **Flare** is the dash. Near a post it slings, but entry speed decides the swing, and gravity counts.

**Rule:** Ember's heat and Vesper's lantern become one number. Touching something new brightens her. Bright is fast, opens leaves, and is seen by monsters.

**Movement:** Ember's wall turn and vault, Tide's wall climb and early-jump wait.

**Toys:** Tide's rope, river and tipping gutter; Vesper's unrolling path. The bow becomes a rare set piece.

**Monsters:** Briar's vine and hog. Both must be faster to use than to avoid.

**Cut:** shield riding, hand-swap bonuses, pods, wires, moths, plank bridge, combo numbers, petals.

**First test:** a novice finishes every time, and a good player takes half as long.

## Votes (1 to 10)
| | Look | Movement | Idea worth keeping | Ease of porting |
|---|---|---|---|---|
| Ember | 8 | 9 | 9 | 8 |
| Briar | 7 | 7 | 10 | 5 |
| Vesper | 10 | 6 | 8 | 7 |

Movement is scored from numbers and frames, since I cannot hold a controller. Briar's port score is low because it has the most states and buttons and four monsters. Vesper loses points for how much of its picture is code.
