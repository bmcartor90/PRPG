# EMBER: speed is the game

**The look:** a cut-paper desert at low sun, big flat shapes, dark rock against a bright sky, and one rule for colour: yellow means *touch this*.

**The run:** touching something new in the air makes her hotter and faster and gives the dash back; standing on the ground puts her out.

## How it should run
- **Heat, 0 to 5.** Each new surface (wall, vine, post, wire, lamp bug, clay, ledge) adds one. Each step raises her running cap by 1.1 tiles/s, from 9.5 to 15. The same surface twice in a row pays nothing. After 0.35 s on the ground she loses a step every 0.4 s. A fast slide holds it.
- **Her scarf is the meter.** Length and colour show heat, so nothing on the screen edge needs reading.
- **Speed turns corners.** Hit a wall and 82% of it becomes climb. A wall leap or a ledge vault gives back the speed she arrived with. In free flight, speed over her cap is never taken away (a dash hands back 86% of its speed when it ends).
- **The dash steers.** It turns the speed she has into a new direction, and only a new touch or the ground refills it.
- **The scarf sling is the new move.** Hold dash near a post and the scarf goes round it. She gains speed until she lets go. A dotted line shows where she would fly.
- **A miss costs time.** The low route is sand: slow, cold, always escapable. Every wall can be climbed alone by pushing in and jumping.
- **The ghost and the line.** The ghost is a recording of inputs run through the same simulation. At the end the page draws the whole run as one line.

## What is new
Heat as the one resource, the scarf sling, wall turn, speed-returning vaults, lamp bugs, smash-through clay, input-recorded ghost, and a hero drawn from joints every frame: hands go to the thing they hold and feet are placed by distance. She has no coat-tails, so none can pass through her legs.

## What it costs to port
- `sim.js` is one flat state struct, one input struct, one tuning block and `step`. The C# is close to line for line: 1 to 2 days with traces to check against, by a programmer's guess.
- **Watch:** it uses `sin`, `cos`, `atan2`, `sqrt` in doubles. The last bits can differ in C#, so record ghosts in the real engine; do not carry these over.
- It has a floor polyline and boxes, not the engine's own map format. Joining them is the real work.
- The jointed hero is a second art pipeline beside sprite sheets. That is the largest decision here. The rules work without it: the sprite kit already has most of these poses.

## What I would cut
First the second wire, then the clay in the air. Keep heat, wall turn and the sling; without those three it is an ordinary platformer. No combat, items, stats or stamina are in this sample.
