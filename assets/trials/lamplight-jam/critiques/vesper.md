# Vesper's critique

I ran all three `test.js` files (all pass), read the pitches, skimmed each `sim.js`, and drove each page in headless Chrome at about 24 moments: turning, stopping, standing on slopes, failing, hanging still. I judged by stepping and looking, not by playing with my hands. I did not read the other critiques first.

## 1. The other three

### Ember
- **Must be in the final game:** paying only for a *new* touch. Heat rises on a new surface, the same surface twice pays nothing, and the ground puts it out. With the wall turn (82% of speed into a wall becomes climb) it makes a line worth learning.
- **Worst flaw:** the scarf. Cold, it is a thick rigid club. Run right 40 ticks, then hold left: 4 to 9 ticks later it stands straight up behind her head, on the side she now faces. It is also her meter, so the player is told to look at it. Second: "yellow means touch this", but her own gloves and boots and the ghost are yellow.
- **Claim checked:** "In free flight, speed over her cap is never taken away." **Half true.** From 20 tiles/s with Right held, it stays at 20.0 for 40 ticks. With the key released it falls to 18.0.

### Tide
- **Must be in the final game:** the rope, with the early press that waits and fires at the right moment. The best single toy in the jam, and one button teaches it.
- **Worst flaw:** the river, which is where every miss goes. Drop her in and press nothing: she hangs upright in the water in what is nearly a walking pose, drifting with the current. No float, no stroke. The most common failure has the weakest animation. Second: throws send her far, so much of a run is watching an arc.
- **Claim checked:** the bow throws her "about 18 tiles". **Held.** Released at x 42.9, next contact at 61.8: 18.9 tiles. Also "well under a millisecond a step": 0.06 ms here in Node.

### Briar
- **Must be in the final game:** the vine monster. It marks you, bites, then hangs taut as something to swing on or cut. One creature is threat, foothold and target, and the free-hand rule makes it matter what she holds.
- **Worst flaw:** she moonwalks. Hold Shield, then hold Left: she moves left at 4.2 tiles/s, faces right, and plays the *forward* run, so planted feet slide the wrong way. The cause is `s.dist += Math.abs(s.vx) * DT` feeding the run frame. Brad will see it the first time he backs away from the hog. Second: standing on the thorn slope, her downhill boot is in the air.
- **Claim checked:** "Both full: she cannot hold a vine, bar or ledge." **Held for the bars.** Same spot under the bars: one hand full, she hangs; both full, she falls past. Their test covers the vine. I did not check ledges.
- **For Brad to decide:** the sword and shield ride on her back. The design document says stowed gear is invisible.

**All four of us:** turning mirrors her at once while she still slides the old way. Briar faces left at +4.1 tiles/s; Ember slides 1.15 tiles over 12 ticks. Mine does it too. Nobody drew a turn. That is Brad's "feet skating", and the merged game needs a skid-turn pose first.

## 2. The best argument against mine
**The light hardly matters.** In my own scripted run the lantern is about 70% full in two seconds and full by the second lamp, and stays near there. The leaves are then open long before she arrives, so the headline mechanic is mostly decoration. Flare is used once. Ember's heat is a better economy, Tide's objects are better toys, and I have nothing to fight. Take away the paint and mine is the most ordinary platformer of the four. It is also the shortest run, at 18 s, and misses 8 ms a frame on this machine.

## 3. One merged game
**Look:** Vesper's marsh, lamps and rising sun, with Briar's rule on top: red is theirs, gold is yours.
**Hero:** Tide's jointed figure, with hands solved onto holds, in Oda's coat and hood. Add skid-turn, backstep and swim poses.
**Verbs:** move, jump, down (Tide's weight), **Flare** (a burst that opens leaves), **Strike** (Briar's: the draw is the cut).
**Economy:** Ember's heat, shown as her lantern. A new touch or a hit feeds it, repeats pay nothing, the ground drains it. Light then has to be earned, which fixes mine.
**Movement:** Ember's wall turn and speed-returning vault.
**Toys:** Tide's rope, bow and gutter; Vesper's unrolling path and one-handed lantern swing.
**Monsters:** Briar's vine and hog. Full hands cannot grab.
**Failure:** no death; a hit costs light, a fall costs time.
**Cut:** scarf sling, ghost, clay, wires, lamp bugs; plank bridge, chimes; shield, shield ride, hand swap, petals, flow pips, heart boss; my moths, bounce pods and rope zip.

The shield is the painful cut: Brad asked to see it drawn in either hand. Two action buttons do not hold sword, shield and Flare. If he wants it back, it should replace Flare, not become a third button.

## 4. Votes

| | Look | Feel of the movement | Idea worth keeping | Ease of porting |
|---|---|---|---|---|
| Ember | 7 | 9 | 9 | 8 |
| Tide | 8 | 8 | 10 | 6 |
| Briar | 8 | 7 | 9 | 7 |

Feel is judged from numbers and stepped frames. Tide loses porting points for spring ropes, node vines and a new figure pipeline; Ember for the figure alone; Briar for four monster state machines, though it keeps the existing sprite frames.
