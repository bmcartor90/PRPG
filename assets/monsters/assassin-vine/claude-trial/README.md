# Assassin vine from pieces: trial, 2026-12-22

Drawn in code by Claude (Opus 5.6), not by an image generator. **A trial. Brad has not approved it,** and his ruling of 2026-12-01 that ChatGPT makes the sprites still stands.

`python3 vine.py` (numpy, scipy, Pillow) redraws every piece. 160 pixels a tile. No ceiling rock and no effects painted in.

- `vine_root.png` 280 x 170: hangs from the ceiling at its top edge, drawn over the body.
- `vine_body.png` 48 x 128: repeats end to end; bend it along a curve.
- `vine_thorn.png`: three thorns, 24 x 36 each, pointing up, base at y 34.
- `vine_head.png`: seven jaw stages, shut to wide open, 214 x 200 each, facing right, neck at (34, 100).
