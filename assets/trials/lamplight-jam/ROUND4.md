# Round 4: playtest, fix, port (last round, up to an hour)

It is beautiful and it holds together. The director watched twelve moments nobody posed. What is still weak, in order:

1. **The burst barely matters** (0.1 s over the level) and **fighting barely pays** (about 1 s). The two action buttons must earn their place. Ember with Briar: give the burst real jobs (it turns speed round corners, crosses gaps, opens a shortcut of leaves that nothing else opens, and is the answer to at least two placed problems), and place monsters so that a clean kill opens the faster line. Aim: a fluent player who uses both beats one who uses neither by 6 s or more. Keep every bot promise.
2. **The attract run hides the best parts.** It must show, in the first 15 seconds: rope loaded, leaves unrolling, a vine and a hook swing, the sword drawn on a monster, a shield burst. Use Briar's fighter. She should also draw with the other hand at least once in the run (Swap), because Brad asked to see both hands.
3. **A new player.** Say the one thing needed at the moment it is needed, briefly, near her, once: jump, hold Down on the rope, Sword at the first monster, Shield + direction at the first place a burst helps. Nothing else. Cold play is sluggish by your own account: raise the cold run speed to at least 8.5 and find the masher margin elsewhere.
4. **Huge near-black cliffs** fill half the screen near x 200 and 260. Give the insides structure and light, or make them smaller.
5. **She is small.** Frame her closer when slow, wider when fast. Never under 1/7 of the picture height on desktop when standing.
6. The flip after the skid squashes her, and the scarf points stiffly. Fix.
7. First-time scenery hitches: paint ahead, not on need.

Work in two halves. **First half (20 to 25 minutes):** play it through `index.html` in headless Chrome with real key presses and through the sims, fix your part of the list. Ember posts "SIM FROZEN" in NOTES.md when core, toys, foes, level and bots are final and all tests pass; Tide and Briar tell Ember when theirs are done. Vesper then re-records the replay, unless Ember has.

**Second half: prove the port.** The real engine is C#. Each owner of a simulation file ports it to `/home/claude/jam/final/csharp/`: `Core.cs`, `Level.cs`, `State.cs`, `Program.cs`, `Lamplight.csproj` (Ember, State.cs first), `Toys.cs` (Tide), `Foes.cs` (Briar). Plain C# in the style of `/home/claude/prpg/sim/Prpg.Sim/` (read it, never change it), doubles, no Unity, no allocation in Step. `dotnet` 8 is installed (`net8.0`, no packages; the shell has no nuget access, so no test framework: Program.cs is a console checker). Ember also writes `export_trace.js`: the fluent run's input every step, plus every state number every step, to a file. `dotnet run -c Release` replays the input in C# and reports the first step and field that differ by more than 1e-6, and the largest difference over the run. Goal: the C# game finishes the same level at the same step with every number matching. If tiny last-digit differences grow, say where.

Vesper in the second half: performance, item 4, 5 and 7, phone layout, then `EXPORT.md`: how each layer, light and particle maps to Unity's 2D renderer, and which canvases to export as images.

Everyone: update your part of PORTING.md at the end. Reply with what works, what does not, and test output, short.
