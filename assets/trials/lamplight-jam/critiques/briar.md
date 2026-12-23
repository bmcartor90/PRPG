# Briar's critique

I ran all three test files (all pass) and drove each page headless: turning, stopping, idling, falling. I also fed each `sim.js` a naive player: hold Right, tap Jump on a fixed beat ("masher"). I wrote this before reading the other critiques.

## Ember
- **Must be in the final game: heat.** One number that pays for a *new* touch and nothing for a repeat, with speed as the reward. It is the only sample where playing well clearly wins time: 20.4 s for the recorded run, 33 to 86 s for my jump-only mashers.
- **Worst flaw: the scarf.** Cold, it looks like a brown sack or a club. When she turns it sticks out in front of her face for at least 4 steps. Reproduce: on the flat sand run right 40 steps, press left, look at steps 1 to 4. That is Brad's coat-tail complaint again, on the first turn he makes. On a straight fall it stands above her head like a post.
- **Claim checked:** "holding right and tapping jump also finishes". Held on all four beats I tried (33.6, 33.1, 33.9, 86.0 s). Mashing dash as well got 28.2 and 40.1 s, and on the slowest beat did not finish in 150 s.

## Tide
- **Must be in the final game: the rope.** Load it with Down, get thrown. Down turns heavy into high, and an early jump waits for the right moment. The bamboo bow is a close second.
- **Worst flaw: the toys are optional.** The masher finishes in 24.6 s against the bot's 18.9, with 91 steps on ropes, 21 on a bow, 1 on a vine and none on the gutter or slide. Reproduce: Right held, Jump 10 steps on, 10 off. Any single wall can be hopped up, so walls beat the toys. Smaller: hint text is grey on pale green and hard to read.
- **Claim checked:** left alone on the rope she settles. Held, slowly: about 5 s after landing she still drifts a few hundredths of a tile. The braid stayed behind her in every turning frame I looked at. This is the soundest body of the four.

## Vesper
- **Must be in the final game: the path that unrolls.** Light a lamp and run with the wave. It is also the best picture here by a distance, and the ground waking up around her is the best progress bar.
- **Worst flaw: the later pools can trap a player who keeps jumping.** Reproduce: put her at x=72, y=11.4, hold Right, tap Jump. On four beats, and with Jump held, she was still there after 60 s. Holding Right alone gets out in 1.1 s. Each jump press leaps off the wall and spoils the bounce, and jumping is what a stuck player does.
- **Claim checked:** "no dead ends". Holds only as tested: `test.js` presses Jump in the first pool only. Smaller: the log at x=18 stops a runner dead unless she goes low or over.

## Briar: the best argument against it
**You can skip the fight.** The masher, never striking, finishes in 17.6 s. My fluent bot takes 24.4. She hops up the gate, passes over its top at y=-11, and the heart still has all 3 hits left. My `test.js` missed it, because both bots stop to fight the heart. So my central claim, that fighting is the fastest way to move, is false in this build. The causes are the free air jump, walls that can be climbed alone, and a boss who makes you wait. Tide and Ember also do more with fewer buttons: I have three hand-management controls that a new player will ignore. A standing cut also holds one leg pose.

## One merged game
**Look:** Vesper's painted forest and waking ground, with Briar's rule on top: red is theirs, gold is yours.
**Hero:** Tide's jointed body and braid, no loose cloth, carrying a sword and shield that are drawn and stowed for real.
**Verbs:** move, jump, Down, Sword, Shield. Down is Tide's: load, dive, slide. Down + Sword stabs, Down + Shield rides. An empty hand grabs by itself; holding a button puts that item away.
**Fuel:** Ember's heat, shown as Vesper's lantern. New touches and hits feed it. It raises speed and opens leaves.
**Toys:** rope, bamboo bow, vine, bars, unrolling path.
**Monsters:** the assassin vine and the hog, placed where the toys are.
**Rules:** no air jump except after a hit, a grab or a spring. The same wall cannot be hopped twice. No waiting on a boss: hits open it. No separate battle scene.
**Cut:** dash, flare, scarf sling, gutter, plank bridge, moth cloud, hand-swap bonuses, flow pips, pods, on-screen numbers.

## Votes
Movement is judged from numbers and frames; I cannot feel a controller.

| | Look | Movement | Idea | Porting |
|---|---|---|---|---|
| Ember | 7 | 9 | 9 | 8 |
| Tide | 8 | 8 | 9 | 6 |
| Vesper | 10 | 7 | 8 | 8 |
