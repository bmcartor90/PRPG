// Plays the game through the same nine buttons a person has. Reads the state, never writes it.
// kind 0: the fluent player shown in the attract mode. kind 1: the careful one, who fights nothing until the heart.
function makeBot(kind) { return { kind, swap: 0, belly: 0, u: 0, sw: 0, sh: 0, wait: 0 }; }
function botInput(m, s, L, S, I) {
  const ST = S.ST, x = s.x, y = s.y, g = s.st === ST.GROUND, air = s.st === ST.AIR;
  let l = 0, r = 1, u = 0, dn = 0, sw = 0, sh = 0, qs = 0, qh = 0, hold = s.vy < 0;
  const tap = (k, c, gap) => { if (m[k] > 0) m[k]--; if (c && m[k] <= 0) { m[k] = gap; return 1; } return 0; };
  const heart = L.foes.findIndex(f => f[0] === 4), hog = i => s.ms[i];
  if (m.kind === 1) {
    // careful: hops everything, takes the low roads
    if (g) { const wall = S.solidAt(s, L, x + 0.3, y - 1.4, x + 1.3, y - 0.3) >= 0; let foe = false; for (let i = 0; i < L.foes.length; i++) if (s.mk[i] === 3 && s.ms[i] < 4 && Math.abs(s.mx[i] - x) < 2.6 && Math.abs(L.foes[i][2] - y) < 1) foe = true;
      const th = L.thorns.some(t => x > t[0] - 1.1 && x < t[0]); if (wall || th || foe) u = 1; if (x > 15.8 && x < 17) u = 1; }
    if (air && s.vy > 5 && s.airJ && (x > 17 && x < 23 || S.solidAt(s, L, x + 0.3, y - 2.6, x + 1.1, y - 0.1) >= 0 || L.thorns.some(t => x > t[0] && x < t[2] && y < t[3] + 1 && y > t[1] - 2.5))) u = 1;
    if (s.st === ST.WALL && s.t > 0.05) u = 1; if (s.st === ST.LEDGE) r = 1;
    if (s.st === ST.SWING && s.th > 0.5 && s.om > 0) u = 1; if (s.st === ST.CROSS && s.x > L.bars[s.line][1] - 0.7) u = 1;
  } else {
    if (x < 24) {
      if (g && x > 9.4 && x < 10.4 && s.ms[0] !== 3) sw = 1; if (g && x > 12.6 && x < 14.5) u = 1; if (air && x > 14 && x < 15.4 && s.ms[1] !== 3) sw = 1; if (air && x > 18.2 && x < 20 && s.ms[2] !== 3) sw = 1;
      if (g && x > 16.2 && x < 17) u = 1; if (g && x > 23.4 && s.sword) qs = 1;
    } else if (x < 37 && y < 17) {
      if (g && s.sword) qs = 1; if (g && x > 28.2 && x < 29) u = 1; if (s.st === ST.SWING && s.th > 0.42 && s.om > 0.5) u = 1; if (air && s.vy > 4 && x < 36.8 && x > 34 && s.airJ) u = 1;
      if (g && y > 13 && (x > 33.2)) u = 1; if (air && s.vy > 3 && y > 11 && s.airJ && x > 33) u = 1;
    } else if (x < 47) { if (s.ms[4] === 3) { const f = L.foes[4], q = f[1] + (s.mx[4] - f[1]) * (y - 1 - f[2]) / (s.my[4] - f[2]) - x; if (q > 0 && q < 1.9) sw = 1; } if (x > 45.4 && g) { dn = 1; sh = 1; } }
    else if (x < 74) { if (g && x < 62) { dn = 1; sh = 1; } dn = s.st === ST.RIDE || dn; if (s.st === ST.RIDE && x > 69.5 && s.vy > 2 && s.ms[6] === 3 && s.airJ && y > 15) u = 1; if (air && s.vy > 3 && s.airJ) u = 1; if (g && y > 18 && x > 71.5) u = 1; }
    else if (x < 98 && y > 8.6) {
      const k = 5, dx = s.mx[k] - x;
      if (s.st === ST.RIDE) dn = dx > -1 && dx < 9 ? 1 : 0;
      if (s.shield !== 1 && g && s.ms[k] !== 5 && s.ms[k] !== 4 && s.ms[k] === 2 && dx > 0 && dx < 2.4) sh = 1;
      if (s.ms[k] < 4 && dx > 0 && dx < 5 && g) r = s.ms[k] === 2 ? 1 : 0;
      if (s.shield === 1 && g && s.ms[k] === 2 && dx > 0 && dx < 2.0) sh = 1;
      if (s.ms[k] === 4 && g && dx > 0 && dx < 2.6 && dx > 1.2) u = 1;
      if (x > 93 && y > 9) { if (s.st === ST.WALL) u = s.t > 0.04; if (air && s.lock > 0) { l = s.vx < 0; r = !l; } else if (air) { l = s.vx < -1; r = !l; } if (g && x > 96.6) u = 1; if (air && s.lock <= 0 && y < 13.4 && y > 9.6 && (x < 96 || x > 97.4)) u = 1; if (s.st === ST.WALL) { r = s.d > 0; l = !r; } if (g && s.shield === 1) qh = 1; if (g && s.sword && x > 90) qs = 1; }
    } else if (x < 118) {
      if (g && s.sword && x < 102) qs = 1; if (g && s.shield === 1) qh = 1; if (air && x < 98.6) { r = 1; }
      if (g && x > 103 && y < 9) u = 1; if (s.st === ST.CROSS) { const v = 8; if ((s.ms[v] === 3 || s.ms[v] === 2) && Math.abs(x - s.mx[v]) < 1.7) sw = 1; if (S.free(s) < 2) { r = s.om >= 0; l = !r; if (s.th > 0.45 && s.om > 0.5 && s.t > 0.2 || x > 115.8) u = 1; } else if (x > 115.6) u = 1; }
      if (g && y > 9 && x > 115.8) u = 1; if (air && s.vy > 2 && y > 8 && s.airJ && x > 115) u = 1; if (s.st === ST.WALL) u = s.t > 0.03;
    } else if (heart >= 0 && s.ms[heart] !== 2) {
      const hx = L.foes[heart][1], hogI = 10, dx = s.mx[hogI] - x, open = S.heartPhase(s, heart, S.TUNING) === 1;
      const tx = open ? hx - 0.4 : hx - 2.6; r = x < tx - 0.3; l = x > tx + 0.3;
      const danger = s.ms[hogI] < 4 && Math.abs(dx) < 2.6 && Math.abs(y - 8.6) < 0.3;
      const hs = s.ms[hogI], ad = Math.abs(dx); let busy = false;
      if (hs < 4 && y > 8 && g && (!m.belly || hs === 2 && ad < 5)) { busy = true; r = l = 0; if (hs === 2) { if (ad < 2.2) sh = 1; } else if (hs !== 1 && ad > 6) { r = dx > 0; l = !r; } if (dx > 0 !== s.d > 0 && hs === 2) { r = dx > 0; l = !r; } }
      if (hs === 4 && !m.belly && s.mt[hogI] < 1.9) { busy = true; r = dx > 0.15; l = dx < -0.15; if (g && ad < 3.4 && ad > 0.8) u = 1; }
      if (s.ev & S.EV.BELLY) m.belly = 1;
      if (hs === 4 && m.belly && g && ad < 2) { r = dx > 0; l = !r; sw = 1; busy = true; }
      if (busy) { } else if (g && danger) u = 1; if (busy) { } else if (g && open && Math.abs(x - hx) < 4) u = 1;
      if (air && open && !busy && Math.abs(x - hx) < 2.6 && y < 7.6) { if (y < 4 && s.vy > -3 && Math.abs(x - hx) < 0.9) { dn = 1; sw = 1; } else if (y < 6.8 && s.vy > -12) sw = 1; }
      if (air && !open && hs < 4 && s.vy > 0 && y < 7 && Math.abs(dx) < 0.9) { dn = 1; sw = 1; }
      if (air && s.airJ && !busy && s.vy > 0 && open && y > 4.6 && Math.abs(x - hx) < 3) u = 1;
      if (s.st === ST.SWING && s.th > 0.3) u = 1; hold = 1;
    }
  }
  if (m.kind === 1 && x > 118 && s.ms[heart] !== 2) { m.kind = 0; botInput(m, s, L, S, I); m.kind = 1; return I; }
  I.l = !!l; I.r = !!(r && !l); I.dn = !!dn;
  const ju = tap('u', u, 7);                                  // a press must be let go before the next one
  if (ju && s.pu) { I.u = false; m.u = 0; } else I.u = !!ju || m.u > 5 || hold && s.pu;
  I.sw = !!tap('sw', sw, 9); I.sh = !!tap('sh', sh, 9) || m.sh > 3; I.qs = !!qs && !s.pqs; I.qh = !!qh && !s.pqh; I.sp = m.swap === 1; if (m.swap) m.swap = 2; return I;
}
if (typeof module !== 'undefined') module.exports = { makeBot, botInput };
