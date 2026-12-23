/* The attract-mode player: reads the state, returns an input. A pure function, so a run of it is a recording. */
const NOKEYS = { left: false, right: false, jump: false, down: false };
function bot(s, L, I) {
  I.left = I.right = I.jump = I.down = false; const x = s.x, y = s.y, m = s.mode, up = !s.held; if (s.done) return I;
  if (m === 1) { I.right = true; if ((x > 22.7 && x < 23.3) || (x > 42.2 && x < 43.6 && y < -7) || (x > 123 && x < 124.5) || (x > 134.4 && x < 135.6) || (x > 162.6 && y < 1)) I.jump = up; return I; }
  if (m === 2 && s.obj === 3) { I.right = true; return I; }
  if (m === 2) { I.right = s.obj === 0 ? x < 14.3 : x < 117.6; I.down = s.vy > -1 && s.t < 0.4; if (s.t > 0.05 && (x > 14 || s.obj)) I.jump = up; return I; }
  if (m === 3) { I.right = true; if (x > 102) { I.down = s.vy > -1; I.jump = up && s.load > 0.4; } return I; }
  if (m === 4) { I.right = s.om > 0 || s.th < 0.1; I.left = !I.right; if (s.th > 0.62 && s.om > 0.3) I.jump = up; return I; }
  if (m === 5) { const back = s.t < 0.62; I.left = back; I.right = !back; if (s.t > 0.5) I.jump = up; return I; }
  if (m === 6) { I.right = true; return I; }
  if (m === 7) { I.right = true; if (x > 83.7) I.jump = up; return I; }
  if (m === 8) { I.right = true; I.down = s.vy > 0; if (s.t > 0.2) I.jump = up; return I; }
  if (m === 9) {                                   // hop up a bare wall; leap across when there is a wall to leap to
    const across = x > 36.9 && x < 40.9 && ((s.face > 0 && y < -1.6 && y > -7) || (s.face < 0 && y > -9)), go = s.t > 0.08, toward = s.face > 0;
    if (across && go) { I.left = toward; I.right = !toward; } else { I.right = toward; I.left = !toward; } if (go) I.jump = up; return I;
  }
  if (m === 10) { I[s.face > 0 ? 'right' : 'left'] = true; return I; }
  // in the air
  if (s.lock > 0 && s.vx * s.vx < 64) { I.right = s.vx < 0; I.left = s.vx > 0; return I; }
  if (x > 36.9 && x < 40.5 && y < -1.2 && y > -8.5 && s.face < 0 && (s.vx < -8 || x < 38)) { I.left = true; return I; }
  if ((x > 13 && x < 16.4 && s.cr[0] === 0 && s.vy < -5 && y < 10) || (x > 116.8 && x < 119 && s.cr[3] === 0 && s.vy < -5 && y < 7)) return I;   // straight up for the chime
  I.right = true; I.jump = s.vy < 0 && s.held;
  if (x > 11 && x < 15 && s.vy > 2 && y < 9) I.down = true;
  if (x > 112 && x < 119 && s.vy > 2) I.down = true;
  return I;
}
if (typeof module !== 'undefined') module.exports = { bot, NOKEYS };
