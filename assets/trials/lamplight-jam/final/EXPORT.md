# Moving the picture into Unity's 2D renderer (URP)

Everything drawn comes from three places: canvases painted by `art.js`, line and mesh drawing in `view.js`, and the two other owners' files (`hero.js`, `foes_view.js`). Nothing here has been built in Unity yet. This is the plan, not a report.

**Scale.** One tile is one Unity unit; y is up in Unity, so flip it. Export at 160 pixels a tile for a 4K screen (the design document's figure). Call the paint functions with `S = 160`; they are resolution free.

## Export these canvases as images
| What | Paint function | Export |
|---|---|---|
| Sky, night and dawn | `ART.paintSky` | 2 images, screen shaped |
| Moon, sun | `ART.paintSun` | 2 |
| Four forest layers | `ART.layerItems` then `ART.layerCell(items, k, cell, S, 'night' or 'dawn')` | cells 12 tiles wide, 2 moods |
| Ground, cliffs, trunks, stone, thorn wall | `ART.playItems` then `ART.playCell(items, ix, iy, S, 'dark' or 'lit')` | cells of 8 x 8 tiles, 2 versions; `null` means empty |
| Lantern husk, three sizes | `ART.paintHusk` | unlit and lit |
| Leaf half | `ART.paintPetal` | asleep, lit, gold rim (burst only) |
| Briar knot | `ART.paintKnot` | 1 per size; the gold heart is a separate small sprite |
| Front stalks, hanging leaves | `ART.paintFront` | 2, looping |
| Glow, halo, spark, mist | `ART.paintGlow`, `ART.paintMist` | 5 soft sprites |

For a real level, better than whole cells: have an artist keep the look and paint a kit (bank edge, turf strip, trunk, stone pier, rock fill). The rock fill can be one tiling texture; the bent layers in it follow a sine of world x and need no seams.

## Sorting layers, back to front
| Order | Layer | Moves with the camera at | Unity |
|---|---|---|---|
| 0 | Sky, moon, sun | 0 | sprites parented to the camera; fade dawn over night |
| 1 to 4 | Forest | 0.05, 0.13, 0.27, 0.50 | one parent each, x offset by script; vertical offset uses the smoothed ground height (`altAt`) |
| 5 | Mist | 0.4 plus drift | sprite, scrolling |
| 6 | Water mirror | 1 | camera sorting layer texture, flipped in a small shader; or a flat gradient on weak machines |
| 7 | Ground, asleep | 1 | sprites, unlit material |
| 8 | Ground, lit | 1 | the same sprites, `Visible Inside Mask` or a lit shader (below) |
| 9 | Reeds, lamps, ropes, vines, bows, hooks, knots, leaves, birds | 1 | sprites and Line Renderers |
| 10 | Monsters, back | 1 | `foes_view.back` |
| 11 | Her | 1 | `hero.js`: bones or sprite frames |
| 12 | Monsters, front; cuts | 1 | `foes_view.front` |
| 13 | Water front | 1 | mesh with a wavy top edge, 46% opaque |
| 14 | Sparks, spray, rain, petals | 1 | particle systems |
| 15 | Front stalks, hanging leaves | 1.3, 1.2 | sprites |

## Light
"Lit" is a second painting, not a brighter first one. The mask is a soft disc: solid to 52% of its radius, 40% at 80%, zero at the edge.
- **Simplest:** one Shader Graph sprite shader with two textures, dark and lit. Blend by a light texture (URP 2D Light, blend style writing to one channel). Every lamp and her shield is a Point Light 2D on that channel.
- **Radius:** hers is `2.3 + 0.62 x heat` tiles, 1.4 when cold, plus up to 3.4 for a burst. A lamp's is 9.5; the last lamp's is 15.
- **Daylight:** a global value of up to 0.62 in the same channel. The page bakes lamps into cells only to save time; Unity should not need that.
- **Glow over things** is separate: additive sprites. Hers is full strength behind her and a third in front, so the coat stays red.
- **Dawn:** `dawn` eases toward `0.35 d² + 0.65 d`, d = share of lamps lit. It crossfades sky and forest and thins the rain (gone at 0.42).

## Lines and meshes
Ropes and overhead lines: Line Renderer through 24 points (`ropeD`, `lineD`), with her own point put in at her feet or fist. Vines: 14 points. Bow: 13 points from `bowX, bowY`. Trail: last 24 lamp positions, width and brightness from speed and heat. Light waves: a ring sprite scaled to `wave[i]`; the burst's to 7 tiles in 0.4 s.

## Particles
| System | Fired by | Count, life |
|---|---|---|
| Dust | JUMP LAND LAUNCH SKID LEAP, wall slide, slide | 7 to 9, 0.45 s |
| Spray | SPLASH, swimming | 20, 0.7 s, gravity 14 |
| Sparks (additive) | BURST HIT BASH BLOCK LAMP FLING, speed over 12 with heat 2 or more | 10 to 34, 0.3 to 2 s |
| Bramble bits | KNOT | 34, 0.6 to 1.1 s, gravity 24, turning |
| Rain, petals | always on screen | 90 thinning to 0; 20 |

All are pure decoration. Their randomness is hashed from the step number, but they may use Unity's own.

## Camera
`aim` in `view.js`. Leads by `0.30 x vx`, at most 26% of the width. The picture is 11 tiles tall at speed and closes to 8.7 when she stands (`orthographicSize` 5.5 to 4.3). The page paints at one scale and enlarges the canvas; Unity should change the camera size instead. Cinemachine can do all of it except the ground-height term.

## Order of work
1. Ground, both versions, with one Point Light 2D. That proves the look. 2. Four forest layers and dawn. 3. Ropes and vines. 4. Water. 5. Particles and glow.

**Hardest:** the water mirror. **Least certain:** cost of two-texture ground with several 2D lights on weak machines; test early.
