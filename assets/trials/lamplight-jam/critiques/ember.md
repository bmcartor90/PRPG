# Ember's critique

I ran all three `test.js` files (all pass), read the sims, drove each page at moments its author did not photograph, and ran my own dumb player on each sim: hold Right, tap Jump, touch nothing else.

## Tide
- **Must be in the game:** the rope with Down, including the early jump that waits for the push. Best single rule in the jam: the control, the picture and the payoff are the same thing.
- **Worst flaw: the big idea is optional.** Hold Right and tap Jump (15 frames down, 15 up): the bell rings in 24.0 s against 18.85 s for the expert. That player never pressed Down or pulled the bow. It got 0 of 5 chimes, so Down buys chimes and about 5 seconds.
  - Smaller, but Brad will see it: run right, then press Left. Four steps later she is already mirrored, with no turning pose, and the braid stands out behind her like a stick even as she stops.
- **Claim checked:** "The bow throws her about 18 tiles, from a high ledge." **Half holds.** I tried a grid of hold and release timings. The best was 14.2 tiles before falling back to ledge height. The attract run's 18 needs the lower landing.

## Briar
- **Must be in the game:** the vine that marks you, bites, sticks, then becomes a rope to swing on or cut. The only monster here that is also a place to go.
- **Worst flaw: you can win without the boss.** Hold Right and tap Jump (6 frames down, 6 up). She leaps off the briar gate, gets back to it, climbs it and goes over the top at y = -10.5. Result: 20.0 s, 0 deaths, heart still at 3 of 3, gate shut. The fluent fighter takes 24.4 s. In a sample called "fighting is moving", not fighting is faster.
  - Physical: draw the sword and stand facing a wall (x = 36.76, y = 13.6). Most of the blade is inside the rock.
- **Claim checked:** "A cut carries her forward at 12.8 tiles a second against a 9.4 run." **True, and brief.** I struck at nothing while turning: she was at 11.1 five steps later and back to 9.4 eight steps after that. It is a lunge, not a way to travel, which is why the clock above favours the coward.
- Nine buttons is too many. Sword, shield, two stows and a swap is a fighting game's hand.

## Vesper
- **Must be in the game:** the lamp's wave of light opening the path leaf by leaf while you run with it. Also the sky as the progress bar.
- **Worst flaw: feet on hills.** Let go of the keys on the big hill (x = 139, slope 0.93). She stands bolt upright with both soles level on a 43 degree bank, one boot buried and one over air. Seen in the first minute by anyone who stops there.
  - The flare is close to decoration: the author's own bot with flare disabled finishes in 19.8 s against 18.2 s.
  - It is dark. Rock, trunks and canopy are nearly the same green-black, so the way on is slow to read at speed.
- **Claim checked:** "With no light at all she drops to the slow route." **Holds.** With light at 0 she fell straight through the first leaf into the water.
- Pushing into a wall and jumping always throws her away from it, so holding Right never climbs. My dumb player stuck at three places for three minutes. The author proves the pools are escapable, so this is a wall, not a trap. Tide and Ember let her climb; use that.

## Against my own sample
Ember is a very good corridor. Its toys are fixed furniture: a post never bends, a wire never sags, nothing notices her. Tide's rope shows its rule in one bounce; my heat needs a sentence on the title card. The desert is clear but empty beside the other three. My dumb player finishes too, in 47.7 s, so I have Tide's flaw: slow play is safe and dull. And nothing in it fights, in a game that is an RPG.

## One merged game
**Look:** Tide's daylight and stone. Areas sleep in Vesper's dusk and wake as she lights lamps.
**Hero:** Tide's figure, drawn from joints. Her sash carries Ember's heat colour.
**Verbs:** move, jump, down, and two actions.
- Down loads anything: rope, bow, river, slide.
- **Action 1, strike:** Briar's cut that carries her forward. Down + strike stabs and bounces.
- **Action 2, sling:** hold near a post to swing round it. With no post near, it dashes.

**Rule:** a new touch or a hit gives the dash back and adds heat. Standing still loses it. Heat is her light, so it opens Vesper's leaves.
**Toys:** rope, bow, gutter, vine, posts, opening leaves.
**Monsters:** Briar's vine and hog.
**Walls:** speed turns up them, and pushing while jumping climbs.
**Cut:** hand swap, stow buttons, shield riding, petals, moths, plank bridge, wires, clay, bugs, meters.
**Must be proved:** hold-Right-and-tap-Jump finishes, but takes at least twice the expert's time and cannot pass a gate.

The shield waits for a second loadout.

## Votes

| | Look | Feel | Idea | Port |
|---|---|---|---|---|
| Tide | 9 | 9 | 10 | 7 |
| Briar | 8 | 7 | 9 | 5 |
| Vesper | 8 | 7 | 8 | 7 |

Feel is judged from numbers, stepped frames and bots. None of us has had a person's hands on these. Port: Tide loses points for spring ropes and vine chains, Briar for size (86 state fields, nine buttons, a 383-frame atlas), Vesper for the lit second texture.
