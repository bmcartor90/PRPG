# The jam, 2026-12-22

Brad asked for four agents to pitch how the game should look and run, then collaborate: "brainstorming and moving outside of my previous bounds is allowed." **None of this is approved for PRPG.** Brad, same day: "My fear is that you're making your own game, rather than graphics for my game, but this might be right anyway. If you guys create something awesome, I'll just get involved in your project."

- `final/`: **Lamplight**, the merged game. `final/PORTING.md` sorts it into art only, moves that fit PRPG, and new rules that would change PRPG. `final/EXPORT.md` covers the picture in Unity. `final/csharp/` is the whole simulation in plain C#; it replays the browser game with every number identical.
- `ember/`, `tide/`, `briar/`, `vesper/`: the four first-round pitches.
- `critiques/`, `BRIEF.md`, `ROUND2.md` to `ROUND4.md`: how they got there.

Play: serve this folder and open `final/index.html`. Check: `node final/test.js`; in `final/`, `node export_trace.js`, then `dotnet run -c Release --project csharp`.
