# The jam, 2026-12-22

Brad asked for four agents to pitch how the game should look and run, then collaborate: "brainstorming and moving outside of my previous bounds is allowed." **None of this is approved for PRPG.** Brad, same day: "My fear is that you're making your own game, rather than graphics for my game, but this might be right anyway. If you guys create something awesome, I'll just get involved in your project."

- `final/`: **Lamplight**, the merged game. `final/PORTING.md` sorts it into art only, moves that fit PRPG, and new rules that would change PRPG. `final/EXPORT.md` covers the picture in Unity. `final/csharp/` is the whole simulation in plain C#; it replays the browser game with every number identical.
- `ember/`, `tide/`, `briar/`, `vesper/`: the four first-round pitches.
- `critiques/`, `BRIEF.md`, `ROUND2.md` to `ROUND4.md`: how they got there.

Play: serve this folder and open `final/index.html`. Check: `node final/test.js`; in `final/`, `node export_trace.js`, then `dotnet run -c Release --project csharp`.

## Brad's playtest, 2026-12-22
First run 227.9 s, second 86.1 s. "The first river was the most difficult. I had the least light, so the plants barely opened up in front of me. I didn't realize I could just brute climb up any wall." "The biggest thing was using arrow keys instead of WASD. makes X and C much more accessible." He expects it to play better on a controller.
Changed for it: a dark lamp now wakes leaves 3.4 tiles away (was 0), the river costs 1 light (was 3), the first two leaves are wider and sit where an ordinary jump lands, a hint teaches the wall climb, controller support, D and F beside X and C, and Copy my run (play it back with `node final/replay_run.js`).
