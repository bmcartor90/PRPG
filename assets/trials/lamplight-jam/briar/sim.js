// BRIAR: the whole simulation. Tiles and seconds, y down, 60 fixed steps a second.
// State is flat numbers, booleans and fixed arrays. The drawing reads it and never writes it.
'use strict';
const DT = 1 / 60;
const TUNING = {
  halfW: 0.24, standH: 1.65, lowH: 0.85, step: 0.15,
  run: 9.4, flowRun: 0.25, accel: 38, turn: 80, stop: 52, overDrag: 5, airAccel: 40, airDrag: 1.6, crouch: 1.6, guardWalk: 4.2,
  jump: 19, airJump: 16.5, gravUp: 50, gravDown: 62, jumpCut: 70, fallMax: 19, coyote: 0.10, buffer: 0.13, headNudge: 0.32, footPop: 0.42,
  slideVy: 3.0, slideVyFull: 5.5, leapVx: 9.6, leapVy: 17.2, leapLock: 0.15, wallCoyote: 0.14,
  reach: 1.746, grabR: 0.62, grabCool: 0.28, pull2: 0.34, pull1: 0.56, ledgeUp: 0.30, ledgeDown: 0.42,
  swingG: 50, swingDrag: 0.18, pump: 1.6, hangLen: 0.8, swingMax: 1.1, flingX: 1.25, flingY: 7.8,
  bar: 108 / 189, cross: 6.4, crossAcc: 34,
  drawDelay: 0.07, stowTime: 0.16, slashWind: 0.05, slashEnd: 0.17, slashTime: 0.29, slashReach: 1.55, frontReach: 0.3,
  dash: 12.6, dashAgain: 0.42, hitVx: 12.8, hitLift: 7.5, stabVy: 17, pogo: 17.6, shieldBounce: 21, beltBounce: 19.5, softBounce: 12,
  bashTime: 0.24, bashVx: 12.6, parry: 0.17, parryFront: 0.23, shove: 8,
  rideUp: 0.35, rideFric: 1.1, rideSlope: 34, rideMax: 17, rideMin: 2.5, rideKick: 12, ramp: 1.5,
  hurtVx: 5.5, hurtVy: 10, hurtTime: 0.28, mercy: 1.15, deadTime: 0.6, hp: 3, flowMax: 8, flowHold: 3.2, healEvery: 4, hitStop: 3, bigStop: 6,
  podIn: 1.5, podWarn: 0.35, podOut: 0.85, podR: 0.48, podBack: 2.6,
  vineSee: 9, vineTell: 0.5, vineLock: 0.14, vineLead: 0.42, vineSpeed: 38, vineReach: 7.2, vineStuck: 1.15, vineBack: 0.8, vineLimp: 1.5, vineHead: 0.42,
  hogWalk: 1.6, hogSee: 7.5, hogTell: 0.5, hogRun: 9.8, hogTime: 1.0, hogSkid: 0.55, hogFlip: 2.4, hogW: 0.85, hogH: 1.05,
  heartOpen: 1.9, heartWarn: 0.4, heartShut: 1.2, heartR: 0.95, heartHp: 3,
};
// what she is doing
const ST = { GROUND: 0, AIR: 1, WALL: 2, SWING: 3, CROSS: 4, LEDGE: 5, PULL: 6, RIDE: 7, HURT: 8, DEAD: 9, WIN: 10 };
const ATK = { NONE: 0, SLASH: 1, STAB: 2, BASH: 3, HANGCUT: 4 };
const MK = { POD: 1, VINE: 2, HOG: 3, HEART: 4 };
const VS = { IDLE: 0, TELL: 1, LUNGE: 2, STUCK: 3, BACK: 4, CUT: 5, HELD: 6 };
const HS = { WALK: 0, TELL: 1, CHARGE: 2, SKID: 3, FLIP: 4, DEAD: 5 };
// one-step events, as bits, for dust, sound and tests
const EV = { JUMP: 1, AIRJUMP: 2, LAND: 4, LEAP: 8, GRABVINE: 16, GRABFOE: 32, BARS: 64, LEDGE: 128, SLASH: 256, HIT: 512, CUT: 1024, POGO: 2048, PARRY: 4096, BLOCK: 8192, SHIELDBOUNCE: 16384, RIDE: 32768, RAMP: 65536, BELLY: 131072, HURT: 262144, DEAD: 524288, DRAW: 1048576, STOW: 2097152, HEART: 4194304, GATE: 8388608, SWAP: 16777216, CLANG: 33554432, FLING: 67108864, SAVE: 134217728, SOFT: 268435456, WIN: 536870912 };
const MAXM = 24, MAXV = 8;

function makeInput() { return { l: false, r: false, u: false, dn: false, sw: false, sh: false, qs: false, qh: false, sp: false }; }
function makeState(L, T) {
  const z = n => { const a = new Array(n); for (let i = 0; i < n; i++) a[i] = 0; return a; };
  const s = {
    tick: 0, time: 0, seed: 12345, st: ST.AIR, t: 0, x: L.spawn[0], y: L.spawn[1], vx: 0, vy: 0, d: 1, low: false,
    sword: 0, shield: 0, swap: false, stowS: 0, stowH: 0, drawS: 0, drawH: 0,   // sword 0 away 1 in hand; shield 0 away 1 in hand 2 underfoot
    airJ: 1, coy: 0, jb: 0, ab: 0, hb: 0, cut: false, lock: 0, gcool: 0, wallC: 0, wallD: 0, wallHit: 0,
    pu: false, psw: false, psh: false, pqs: false, pqh: false, psp: false, pdn: false,
    atk: 0, at: 0, delay: 0, mask: 0, dashC: 0, flip: 0,
    px: 0, py: 0, R: 0, th: 0, om: 0, gx: 0, gy: 0, hold: -1, foe: -1, line: 0, hx: 0, lx: 0, ly: 0,
    hp: T.hp, inv: 0, stop: 0, flow: 0, flowT: 0, chain: 0, heal: 0, best: 0, hits: 0, deaths: 0, cp: 0, gate: 0, dist: 0, slope: 0,
    ev: 0, ex: 0, ey: 0, vth: z(MAXV), vom: z(MAXV),
    mk: z(MAXM), mx: z(MAXM), my: z(MAXM), ms: z(MAXM), mt: z(MAXM), md: z(MAXM), mh: z(MAXM), max: z(MAXM), may: z(MAXM), mvx: z(MAXM), mvy: z(MAXM), mlen: z(MAXM),
  };
  resetFoes(s, L, T); return s;
}
function resetFoes(s, L, T) {
  for (let i = 0; i < L.foes.length; i++) {
    const f = L.foes[i]; s.mk[i] = f[0]; s.mx[i] = f[1]; s.my[i] = f[2]; s.ms[i] = 0; s.mt[i] = 0; s.md[i] = -1; s.mvx[i] = 0; s.mvy[i] = 0; s.max[i] = 0; s.may[i] = 0; s.mlen[i] = 0;
    s.mh[i] = f[0] === MK.HEART ? T.heartHp : 1;
    if (f[0] === MK.VINE) { s.my[i] = f[2] + f[3] * f[4]; s.mlen[i] = f[3]; }
    if (f[0] === MK.POD) s.mt[i] = f[3];
  }
}
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const sgn = v => v < 0 ? -1 : v > 0 ? 1 : 0;
function solidAt(s, L, x0, y0, x1, y1) {          // index of a solid overlapping the box, or -1
  for (let i = 0; i < L.solids.length; i++) {
    const b = L.solids[i]; if (i === L.gate && s.gate) continue;
    if (x1 > b[0] + 1e-6 && x0 < b[2] - 1e-6 && y1 > b[1] + 1e-6 && y0 < b[3] - 1e-6) return i;
  } return -1;
}
function rampY(r, x0, x1) {                        // highest point of a ramp under a span
  const a = clamp(x0, r[0], r[2]), b = clamp(x1, r[0], r[2]), k = (r[3] - r[1]) / (r[2] - r[0]);
  return Math.min(r[1] + (a - r[0]) * k, r[1] + (b - r[0]) * k);
}
function support(s, L, T, x, y0, y1, tol) {        // highest ground between y0 and y1 under her feet; sets s.slope
  const a = x - T.halfW, b = x + T.halfW; let best = 1e9, k = 0;
  for (let i = 0; i < L.solids.length; i++) { const q = L.solids[i]; if (i === L.gate && s.gate) continue; if (b > q[0] + 1e-6 && a < q[2] - 1e-6 && q[1] >= y0 - tol && q[1] <= y1 && q[1] < best) { best = q[1]; k = 0; } }
  for (let i = 0; i < L.ramps.length; i++) { const r = L.ramps[i]; if (b > r[0] && a < r[2]) { const h = rampY(r, a, b); if (h >= y0 - 0.36 && h <= y1 && h < best - 1e-4) { best = h; k = x > r[0] && x < r[2] ? (r[3] - r[1]) / (r[2] - r[0]) : 0; } } }
  if (best < 1e8) s.slope = k; return best;
}
function emit(s, e, x, y) { s.ev |= e; s.ex = x; s.ey = y; }
function free(s) { return (s.sword ? 0 : 1) + (s.shield === 1 ? 0 : 1); }
function setSt(s, st) { s.st = st; s.t = 0; if (st !== ST.SWING) { if (s.foe >= 0) { s.ms[s.foe] = VS.BACK; s.mt[s.foe] = -0.5; } s.foe = -1; s.hold = -1; } }
function gain(s, T) { if (s.flow < T.flowMax) s.flow++; s.flowT = T.flowHold; s.chain++; if (s.chain > s.best) s.best = s.chain; s.hits++; s.heal++; if (s.heal >= T.healEvery) { s.heal = 0; if (s.hp < T.hp) s.hp++; } }
function dropShield(s) { if (s.shield === 2) s.shield = 0; }
function endAtk(s) { s.atk = 0; s.at = 0; s.delay = 0; }
function hurt(s, T, from) {
  if (s.inv > 0 || s.st === ST.DEAD || s.st === ST.WIN || s.st === ST.PULL) return false;
  s.hp--; s.inv = T.mercy; s.flow = 0; s.chain = 0; s.heal = 0; endAtk(s); dropShield(s); setSt(s, s.hp > 0 ? ST.HURT : ST.DEAD);
  s.vx = from * T.hurtVx; s.vy = -T.hurtVy; s.gcool = 0.2; s.stop = T.bigStop; s.airJ = 1; if (s.hp <= 0) s.deaths++; emit(s, s.hp > 0 ? EV.HURT : EV.DEAD, s.x, s.y - 0.9); return true;
}
function bounce(s, T, v, e) { if (s.st !== ST.RIDE) setSt(s, ST.AIR); else s.t = 0; s.vy = -v; s.airJ = 1; s.cut = false; s.coy = 0; s.stop = T.hitStop; emit(s, e, s.x, s.y); gain(s, T); }
function lift(s, L, T, y) { if (solidAt(s, L, s.x - T.halfW, y - boxH(s, T), s.x + T.halfW, y - 0.02) < 0) s.y = y; }
function boxH(s, T) { return s.low ? T.lowH : T.standH; }

// ---- foes -------------------------------------------------------------
function killPod(s, i) { s.ms[i] = 3; s.mt[i] = 0; }
function podPhase(s, i, T) { const c = T.podIn + T.podWarn + T.podOut, u = s.mt[i] % c; return u < T.podIn ? 0 : u < T.podIn + T.podWarn ? 1 : 2; }
function heartPhase(s, i, T) { return s.ms[i] === 1 ? (s.mt[i] < T.heartOpen - T.heartWarn ? 1 : 2) : s.ms[i] === 2 ? 3 : 0; }  // 0 shut 1 open 2 closing 3 dead
function segDist(px, py, ax, ay, bx, by) { const dx = bx - ax, dy = by - ay, q = dx * dx + dy * dy; const u = q > 1e-9 ? clamp(((px - ax) * dx + (py - ay) * dy) / q, 0, 1) : 0; const ex = px - ax - dx * u, ey = py - ay - dy * u; return Math.sqrt(ex * ex + ey * ey); }
function segBox(ax, ay, bx, by, x0, y0, x1, y1) { for (let i = 0; i <= 12; i++) { const u = i / 12, x = ax + (bx - ax) * u, y = ay + (by - ay) * u; if (x > x0 && x < x1 && y > y0 && y < y1) return true; } return false; }
function guarding(s) { return s.shield === 1 && (s.atk === ATK.BASH || s.hb < -0.5); }
function stepFoes(s, L, T) {
  const bx = s.x, h = boxH(s, T), cy = s.y - h * 0.5, hx = T.halfW, alive = s.st !== ST.DEAD && s.st !== ST.WIN;
  for (let i = 0; i < L.foes.length; i++) {
    const f = L.foes[i], k = s.mk[i]; s.mt[i] += DT;
    if (k === MK.POD) {
      if (s.ms[i] === 3) { if (s.mt[i] > T.podBack && Math.abs(s.x - s.mx[i]) + Math.abs(cy - s.my[i]) > 1.6) { s.ms[i] = 0; s.mt[i] = 0; } continue; }
      const dx = Math.max(Math.abs(bx - s.mx[i]) - hx, 0), dy = Math.max(Math.abs(cy - s.my[i]) - h * 0.5, 0);
      if (!alive || dx * dx + dy * dy > T.podR * T.podR) continue;
      const under = s.vy > 1 && s.y < s.my[i] + 0.25;
      if (s.st === ST.RIDE && under) { killPod(s, i); bounce(s, T, T.shieldBounce, EV.SHIELDBOUNCE); }
      else if (s.atk === ATK.STAB) { }
      else if (guarding(s) && s.d === sgn(s.mx[i] - s.x)) { killPod(s, i); emit(s, EV.HIT, s.mx[i], s.my[i]); gain(s, T); s.airJ = 1; }
      else if (podPhase(s, i, T) === 2) hurt(s, T, sgn(s.x - s.mx[i]) || -s.d);
      else if (under) { killPod(s, i); bounce(s, T, T.softBounce, EV.SOFT); }
    } else if (k === MK.VINE) {
      const st = s.ms[i], rx = f[1], ry = f[2], dir = f[4], hy = ry + f[3] * dir;
      if (st === VS.IDLE) {
        const dx = s.x - rx, dy = cy - ry; s.mx[i] += (rx - s.mx[i]) * 0.12; s.my[i] += (hy - s.my[i]) * 0.12;
        if (alive && s.mt[i] > 0.5 && Math.abs(dx) < T.vineSee && dy * dir > 0.6 && dy * dir < 10 && s.st !== ST.HURT) { s.ms[i] = VS.TELL; s.mt[i] = 0; }
      } else if (st === VS.TELL) {
        if (s.mt[i] < T.vineTell - T.vineLock) { s.max[i] = s.x + s.vx * T.vineLead; s.may[i] = cy; }
        const dx = s.max[i] - rx, dy = s.may[i] - ry, q = Math.sqrt(dx * dx + dy * dy) + 1e-6; s.md[i] = dx < 0 ? -1 : 1;
        s.mx[i] += (rx - dx / q * 0.9 - s.mx[i]) * 0.14; s.my[i] += (hy - dir * 1.0 - s.my[i]) * 0.14;
        if (s.mt[i] >= T.vineTell) { s.ms[i] = VS.LUNGE; s.mt[i] = 0; const far = Math.min(T.vineReach, q + 1.0); s.max[i] = rx + dx / q * far; s.may[i] = ry + dy / q * far; }
      } else if (st === VS.LUNGE) {
        const dx = s.max[i] - s.mx[i], dy = s.may[i] - s.my[i], q = Math.sqrt(dx * dx + dy * dy), m = T.vineSpeed * DT;
        let stop = q <= m; const nx = stop ? s.max[i] : s.mx[i] + dx / q * m, ny = stop ? s.may[i] : s.my[i] + dy / q * m;
        const inside = solidAt(s, L, nx - 0.05, ny - 0.05, nx + 0.05, ny + 0.05) >= 0; s.mx[i] = nx; s.my[i] = ny;
        if (inside && s.mt[i] > 0.05 || s.mt[i] > 0.4) stop = true;
        if (alive && Math.abs(nx - bx) < hx + T.vineHead && Math.abs(ny - cy) < h * 0.5 + T.vineHead * 0.6) {
          if (guarding(s) && s.d === (sgn(rx - s.x) || s.d) || s.st === ST.RIDE && s.shield === 2 && ny > s.y - 0.4) { stop = true; emit(s, s.atk === ATK.BASH ? EV.PARRY : EV.BLOCK, nx, ny); if (s.atk === ATK.BASH) gain(s, T); s.stop = T.hitStop; s.airJ = 1; }
          else if (hurt(s, T, sgn(s.x - rx) || -s.d)) stop = true;
        }
        if (stop) { s.ms[i] = VS.STUCK; s.mt[i] = 0; const ax = s.mx[i] - rx, ay = s.my[i] - ry; s.mlen[i] = Math.sqrt(ax * ax + ay * ay); }
      } else if (st === VS.STUCK) { if (s.mt[i] > T.vineStuck) { s.ms[i] = VS.BACK; s.mt[i] = 0; } }
      else if (st === VS.BACK) { s.mx[i] += (rx - s.mx[i]) * 0.09; s.my[i] += (hy - s.my[i]) * 0.09; if (s.mt[i] > T.vineBack) { s.ms[i] = VS.IDLE; s.mt[i] = 0; } }
      else if (st === VS.CUT) { s.mvy[i] += 40 * DT; s.mx[i] += s.mvx[i] * DT; s.my[i] += s.mvy[i] * DT; if (s.my[i] > L.floor + 3) { s.my[i] = L.floor + 3; s.mvy[i] = 0; s.mvx[i] = 0; } }
    } else if (k === MK.HOG) {
      const st = s.ms[i], x = s.mx[i], dx = s.x - x, near = Math.abs(dx) < T.hogSee && s.y > f[2] - 5 && s.y < f[2] + 0.6;
      if (st === HS.DEAD) { s.mvy[i] += 50 * DT; s.mx[i] += s.mvx[i] * DT; s.my[i] = Math.min(s.my[i] + s.mvy[i] * DT, L.floor + 4); continue; }
      if (st === HS.WALK) { s.mx[i] += s.md[i] * T.hogWalk * DT; if (s.mx[i] < f[3] + 0.9) s.md[i] = 1; if (s.mx[i] > f[4] - 0.9) s.md[i] = -1; if (near && alive && s.mt[i] > 0.3) { s.ms[i] = HS.TELL; s.mt[i] = 0; s.md[i] = dx < 0 ? -1 : 1; } }
      else if (st === HS.TELL) { if (s.mt[i] < 0.3) s.md[i] = dx < 0 ? -1 : 1; if (s.mt[i] >= T.hogTell) { s.ms[i] = HS.CHARGE; s.mt[i] = 0; } }
      else if (st === HS.CHARGE) { s.mx[i] += s.md[i] * T.hogRun * DT; const edge = s.mx[i] < f[3] + 0.8 || s.mx[i] > f[4] - 0.8; s.mx[i] = clamp(s.mx[i], f[3] + 0.8, f[4] - 0.8); if (edge || s.mt[i] > T.hogTime) { s.ms[i] = HS.SKID; s.mt[i] = 0; } }
      else if (st === HS.SKID) { s.mx[i] = clamp(s.mx[i] + s.md[i] * T.hogRun * 0.35 * Math.max(0, 1 - s.mt[i] / 0.3) * DT, f[3] + 0.8, f[4] - 0.8); if (s.mt[i] > T.hogSkid) { s.ms[i] = HS.WALK; s.mt[i] = 0; } }
      else if (st === HS.FLIP) { s.mx[i] = clamp(s.mx[i] + s.mvx[i] * DT, f[3] + 0.8, f[4] - 0.8); s.mvx[i] *= 0.94; if (s.mt[i] > T.hogFlip) { s.ms[i] = HS.WALK; s.mt[i] = 0; } }
      if (!alive) continue;
      const top = f[2] - T.hogH; if (Math.abs(s.x - s.mx[i]) > T.hogW + hx - 0.12 || s.y < top || s.y - h > f[2]) continue;
      const fall = s.vy > 1 && s.y < top + 0.55;
      if (s.st === ST.RIDE && s.vy > 1) { flipHog(s, i, T, s.d); lift(s, L, T, top); bounce(s, T, T.shieldBounce, EV.SHIELDBOUNCE); }
      else if (s.ms[i] === HS.FLIP) { if (fall && s.atk !== ATK.STAB) { lift(s, L, T, top); bounce(s, T, T.beltBounce, EV.BELLY); } }
      else if (s.atk === ATK.STAB && fall) { }
      else if (guarding(s) && s.d === (sgn(s.mx[i] - s.x) || s.d)) {
        if (s.atk === ATK.BASH && s.at < (s.swap ? T.parry : T.parryFront) + 0.05) { flipHog(s, i, T, s.d); s.vx = -s.d * 2; s.stop = T.bigStop; s.airJ = 1; emit(s, EV.PARRY, (s.x + s.mx[i]) / 2, s.y - 0.8); gain(s, T); }
        else { s.vx = -s.d * T.shove; s.ms[i] = HS.SKID; s.mt[i] = 0; emit(s, EV.BLOCK, (s.x + s.mx[i]) / 2, s.y - 0.8); s.stop = T.hitStop; }
      } else if (s.st === ST.RIDE) { flipHog(s, i, T, s.d); emit(s, EV.HIT, s.mx[i], f[2] - 0.5); gain(s, T); }
      else hurt(s, T, sgn(s.x - s.mx[i]) || -s.d);
    } else if (k === MK.HEART) {
      if (s.ms[i] === 2) continue;
      if (s.ms[i] === 1 && s.mt[i] > T.heartOpen) { s.ms[i] = 0; s.mt[i] = 0; }
      else if (s.ms[i] === 0 && s.mt[i] > T.heartShut) { s.ms[i] = 1; s.mt[i] = 0; }
      const dx = Math.max(Math.abs(bx - f[1]) - hx, 0), dy = Math.max(Math.abs(cy - f[2]) - h * 0.5, 0);
      if (alive && s.ms[i] === 0 && s.atk !== ATK.STAB && dx * dx + dy * dy < T.heartR * T.heartR * 0.7) hurt(s, T, sgn(s.x - f[1]) || -1);
    }
  }
}
function flipHog(s, i, T, d) { s.ms[i] = HS.FLIP; s.mt[i] = 0; s.mvx[i] = d * 7; }
function cutVine(s, i, T) { s.ms[i] = VS.CUT; s.mt[i] = 0; s.mvx[i] = s.d * 5; s.mvy[i] = -9; if (s.foe === i) { s.foe = -1; } }
// her blade against everything. Returns 1 when something solid was struck.
function blade(s, L, T, x0, y0, x1, y1, stab) {
  let r = 0;
  for (let i = 0; i < L.foes.length; i++) {
    if (s.mask & (1 << i)) continue; const k = s.mk[i], f = L.foes[i]; let hit = 0, ex = s.mx[i], ey = s.my[i];
    if (k === MK.POD) { if (s.ms[i] !== 3 && ex + T.podR > x0 && ex - T.podR < x1 && ey + T.podR > y0 && ey - T.podR < y1) { killPod(s, i); hit = 1; } }
    else if (k === MK.VINE) { if (s.ms[i] !== VS.CUT && i !== s.foe && segBox(f[1], f[2], ex, ey, x0, y0, x1, y1)) { cutVine(s, i, T); hit = 1; s.ev |= EV.CUT; } }
    else if (k === MK.HOG) {
      if (s.ms[i] !== HS.DEAD && ex + T.hogW > x0 && ex - T.hogW < x1 && f[2] > y0 && f[2] - T.hogH < y1) {
        ey = f[2] - 0.6; const behind = s.md[i] === s.d;
        if (s.ms[i] === HS.FLIP || !stab && behind || !stab && s.ms[i] === HS.SKID) { s.ms[i] = HS.DEAD; s.mt[i] = 0; s.mvx[i] = s.d * 6; s.mvy[i] = -11; hit = 1; }
        else if (stab) { flipHog(s, i, T, 0); hit = 1; }
        else { s.mask |= 1 << i; s.vx = -s.d * 6; s.stop = T.hitStop; s.inv = Math.max(s.inv, 0.25); emit(s, EV.CLANG, (s.x + ex) / 2, ey); continue; }      // horn armour turns a cut from the front
      }
    } else if (k === MK.HEART) {
      if (s.ms[i] !== 2 && ex + T.heartR > x0 && ex - T.heartR < x1 && ey + T.heartR > y0 && ey - T.heartR < y1) {
        if (s.ms[i] === 1) { s.mh[i]--; s.ms[i] = s.mh[i] > 0 ? 0 : 2; s.mt[i] = 0; s.stop = T.bigStop; s.ev |= EV.HEART; if (s.mh[i] <= 0) { s.gate = 1; s.ev |= EV.GATE; } hit = 2; }
        else { s.mask |= 1 << i; emit(s, EV.CLANG, ex, ey); if (stab) r = 1; else s.vx = -s.d * 5; s.inv = Math.max(s.inv, 0.3); continue; }
      }
    }
    if (!hit) continue; s.mask |= 1 << i; r = 1; if (s.stop < T.hitStop) s.stop = T.hitStop; emit(s, EV.HIT, ex, ey); gain(s, T); s.airJ = 1;
    if (!stab && s.atk === ATK.SLASH) { if (hit === 2) { s.vx = -s.d * 4; s.vy = -11; s.inv = Math.max(s.inv, 0.5); } else { if (s.vx * s.d < T.hitVx) s.vx = s.d * T.hitVx; if (s.st === ST.AIR) { s.vy = Math.min(s.vy, -T.hitLift); s.cut = false; } } }
    if (hit === 2) s.inv = Math.max(s.inv, 0.5);
  } return r;
}
function startSlash(s, T) {
  const fresh = !s.sword; if (fresh) { s.sword = 1; s.ev |= EV.DRAW; } s.drawS = 0; s.atk = ATK.SLASH; s.at = 0; s.delay = fresh ? T.drawDelay : 0; s.mask = 0; s.ab = 0; s.stowS = 0;
  if (s.dashC <= 0) { if (s.vx * s.d < T.dash) s.vx = s.d * T.dash; s.dashC = T.dashAgain; if (s.st === ST.AIR) s.vy = Math.min(s.vy, 2) * 0.6; } emit(s, EV.SLASH, s.x, s.y - 0.9);
}
function stepAtk(s, L, T, I) {
  if (s.atk === ATK.NONE) return; s.at += DT;
  const reach = T.slashReach + (s.swap ? 0 : T.frontReach);
  if (s.atk === ATK.SLASH || s.atk === ATK.HANGCUT) {
    const u = s.at - s.delay; if (u >= T.slashWind && u < T.slashEnd) blade(s, L, T, Math.min(s.x - s.d * 0.2, s.x + s.d * reach), s.y - 1.9, Math.max(s.x - s.d * 0.2, s.x + s.d * reach), s.y + 0.15, false);
    if (u >= T.slashTime) endAtk(s);
  } else if (s.atk === ATK.STAB) {
    if (s.st !== ST.AIR) { endAtk(s); return; } s.vy = Math.max(s.vy, T.stabVy);
    if (blade(s, L, T, s.x - 0.42, s.y - 0.5, s.x + 0.42, s.y + 0.55, true)) { endAtk(s); s.vy = -T.pogo; s.airJ = 1; s.cut = false; s.t = 0; s.stop = Math.max(s.stop, T.hitStop); s.ev |= EV.POGO; s.inv = Math.max(s.inv, 0.2); }
    else if (thornAt(L, s.x, s.y + 0.35)) { endAtk(s); s.vy = -T.pogo; s.airJ = 1; s.t = 0; emit(s, EV.POGO, s.x, s.y); gain(s, T); }
  } else if (s.atk === ATK.BASH) {
    for (let i = 0; i < L.foes.length; i++) if (s.mk[i] === MK.VINE && s.ms[i] === VS.TELL && Math.abs(s.mx[i] - s.x) < 1.3 && Math.abs(s.my[i] - s.y + 0.9) < 1.3) { s.ms[i] = VS.STUCK; s.mt[i] = 0; }
    if (s.at >= T.bashTime) endAtk(s);
  }
}
function thornAt(L, x, y) { for (let i = 0; i < L.thorns.length; i++) { const t = L.thorns[i]; if (x > t[0] && x < t[2]) { const g = t[1] + (t[3] - t[1]) * (x - t[0]) / (t[2] - t[0]); if (y > g - 0.2 && y < g + 1.2) return true; } } return false; }

// ---- her --------------------------------------------------------------
function swingPose(s, T) { s.gx = s.px + Math.sin(s.th) * s.R; s.gy = s.py + Math.cos(s.th) * s.R; s.x = s.gx + Math.sin(s.th) * 0.85; s.y = s.gy + Math.cos(s.th) * 0.85 + 0.85; }
function tryGrab(s, L, T, I) {
  if (s.gcool > 0 || I.dn || free(s) < 1 || s.atk === ATK.STAB || s.atk === ATK.BASH) return false;
  const hx = s.x + s.d * 0.1, hy = s.y - T.reach;
  for (let i = 0; i < L.vines.length; i++) {
    const v = L.vines[i], ex = v[0] + Math.sin(s.vth[i]) * v[2], ey = v[1] + Math.cos(s.vth[i]) * v[2];
    if (segDist(hx, hy, v[0], v[1], ex, ey) < T.grabR && hy > v[1] + 0.7) { startSwing(s, T, v[0], v[1], clamp(hy - v[1], 1, v[2] - 0.1), i, -1); emit(s, EV.GRABVINE, s.gx, s.gy); return true; }
  }
  for (let i = 0; i < L.foes.length; i++) {
    if (s.mk[i] !== MK.VINE || s.ms[i] !== VS.STUCK || L.foes[i][4] < 0) continue; const f = L.foes[i];
    if (segDist(hx, hy, f[1], f[2], s.mx[i], s.my[i]) < T.grabR && hy > f[2] + 1) { const dx = hx - f[1], dy = hy - f[2]; startSwing(s, T, f[1], f[2], clamp(Math.sqrt(dx * dx + dy * dy), 1.2, s.mlen[i]), -1, i); s.ms[i] = VS.HELD; s.mt[i] = 0; emit(s, EV.GRABFOE, s.gx, s.gy); gain(s, T); return true; }
  }
  for (let i = 0; i < L.bars.length; i++) {
    const b = L.bars[i]; if (hx < b[0] || hx > b[1] || Math.abs(hy - b[2]) > 0.24 + Math.abs(s.vy) * DT || s.vy < -14) continue;
    dropShield(s); endAtk(s); setSt(s, ST.CROSS); s.line = i; const one = free(s) < 2; s.hx = one ? b[0] + Math.round((hx - b[0]) / T.bar) * T.bar : clamp(hx, b[0] + T.bar / 2, b[1] - T.bar / 2);
    s.th = 0; s.om = one ? clamp(s.vx * 0.75, -7, 7) : 0; s.vx = one ? 0 : clamp(s.vx, -9, 9); s.vy = 0; s.airJ = 1; crossPose(s, L, T); emit(s, EV.BARS, s.hx, b[2]); return true;
  }
  return false;
}
function startSwing(s, T, px, py, R, vine, foe) {
  dropShield(s); endAtk(s); setSt(s, ST.SWING); s.px = px; s.py = py; s.R = R; s.hold = vine; s.foe = foe; s.th = clamp(Math.atan2(s.x + s.d * 0.1 - px, s.y - T.reach - py), -T.swingMax, T.swingMax);
  s.om = clamp((s.vx * Math.cos(s.th) - s.vy * Math.sin(s.th)) / (R + T.hangLen) * 1.12, -3.4, 3.4); s.vx = 0; s.vy = 0; s.airJ = 1; swingPose(s, T);
}
function crossPose(s, L, T) { const b = L.bars[s.line]; s.gx = s.hx; s.gy = b[2]; s.x = s.hx + Math.sin(s.th) * 0.85; s.y = b[2] + Math.cos(s.th) * 0.85 + 0.85; }
function bodyHit(s, L) { return solidAt(s, L, s.x - 0.2, s.y - 1.3, s.x + 0.2, s.y - 0.1) >= 0; }
function toAir(s) { setSt(s, ST.AIR); s.low = false; }
function moveX(s, L, T, tol) {
  s.wallHit = 0; const h = boxH(s, T), nx = s.x + s.vx * DT, i = solidAt(s, L, nx - T.halfW, s.y - h, nx + T.halfW, s.y - tol); if (i < 0) { s.x = nx; return -1; }
  const b = L.solids[i], q = s.x < (b[0] + b[2]) / 2 ? 1 : -1;
  if (s.st === ST.AIR && s.y - b[1] < T.footPop && s.vy > -4 && solidAt(s, L, nx - T.halfW, b[1] - h, nx + T.halfW, b[1] - 0.02) < 0) { s.y = b[1]; s.x = nx; return -1; }       // feet clip a corner: let her have it
  s.x = q > 0 ? b[0] - T.halfW : b[2] + T.halfW; s.wallHit = q; s.vx = 0; return i;
}
function wallNear(s, L, T, q) { return solidAt(s, L, s.x + q * 0.2 - T.halfW, s.y - 1.1, s.x + q * 0.2 + T.halfW, s.y - 0.5) >= 0; }
function jumpNow(s, T, v, e) { s.vy = -v; s.jb = 0; s.coy = 0; s.cut = true; s.low = false; emit(s, e, s.x, s.y); }
function leap(s, T, away) { endAtk(s); toAir(s); s.d = away; s.vx = away * T.leapVx; s.vy = -T.leapVy; s.lock = T.leapLock; s.airJ = 1; s.jb = 0; s.cut = false; s.wallC = 0; s.flip = 0; emit(s, EV.LEAP, s.x - away * T.halfW, s.y - 0.6); }
function respawn(s, L, T) { const c = L.checks[s.cp]; resetFoes(s, L, T); s.x = c[0]; s.y = c[1]; s.vx = 0; s.vy = 0; s.hp = T.hp; s.inv = 0.8; s.d = 1; s.sword = 0; s.shield = 0; s.low = false; s.airJ = 1; endAtk(s); setSt(s, ST.GROUND); }

function step(s, I, T, L) {
  s.ev = 0; s.tick = (s.tick + 1) | 0;
  const pj = I.u && !s.pu, pa = I.sw && !s.psw, ph = I.sh && !s.psh, ps = I.qs && !s.pqs, pq = I.qh && !s.pqh, px = I.sp && !s.psp;
  s.pu = I.u; s.psw = I.sw; s.psh = I.sh; s.pqs = I.qs; s.pqh = I.qh; s.psp = I.sp; s.pdn = I.dn;
  if (pj) s.jb = T.buffer; if (pa) s.ab = T.buffer;
  if (s.stop > 0) { s.stop--; if (ph) s.hb = T.buffer; return; }
  const alive = s.st !== ST.DEAD && s.st !== ST.WIN; if (alive) s.time += DT;
  s.t += DT; s.jb -= pj ? 0 : DT; s.ab -= pa ? 0 : DT; s.coy -= DT; s.lock -= DT; s.gcool -= DT; s.wallC -= DT; s.dashC -= DT; s.inv -= DT; s.stowS -= DT; s.stowH -= DT; s.drawS -= DT; s.drawH -= DT; s.flip -= DT;
  if (s.flow > 0) { s.flowT -= DT; if (s.flowT <= 0) { s.flow--; s.flowT = 0.6; if (s.flow === 0) s.chain = 0; } }
  for (let i = 0; i < L.vines.length; i++) { if (s.hold === i) { s.vth[i] = s.th; s.vom[i] = s.om; } else { s.vom[i] += (-T.swingG / L.vines[i][2] * Math.sin(s.vth[i]) - s.vom[i] * 0.9) * DT; s.vth[i] += s.vom[i] * DT; } }
  // hands: stow, swap, shield
  if (alive && s.st !== ST.HURT) {
    if (ps && s.atk === 0) { if (s.sword) { s.sword = 0; s.stowS = T.stowTime; s.ev |= EV.STOW; } else { s.sword = 1; s.drawS = 0.22; s.ev |= EV.DRAW; } }
    if (pq && s.shield !== 2 && s.atk === 0) { if (s.shield) { s.shield = 0; s.stowH = T.stowTime; s.ev |= EV.STOW; } else { s.shield = 1; s.drawH = 0.22; s.ev |= EV.DRAW; } }
    if (px && s.atk === 0) { s.swap = !s.swap; s.ev |= EV.SWAP; }
    // a hand that lets go of what it hangs from: filling the last free hand drops her
    if ((s.st === ST.SWING || s.st === ST.CROSS || s.st === ST.LEDGE) && free(s) < 1) { toAir(s); s.gcool = T.grabCool; }
  }
  if (ph) s.hb = T.buffer; else if (!I.sh) s.hb = Math.max(s.hb - DT, -0.4); else if (s.hb > -0.5) { s.hb -= DT; if (s.hb < 0) s.hb = -1; }     // -1 means held
  const dir = (I.r ? 1 : 0) - (I.l ? 1 : 0), st0 = s.st, fl = T.flowRun * s.flow;

  if (s.st === ST.DEAD) { if (s.t > T.deadTime) respawn(s, L, T); else { s.vy += T.gravDown * DT; } stepFoes(s, L, T); return; }
  if (s.st === ST.WIN) { s.vx += clamp(0 - s.vx, -20 * DT, 20 * DT); s.x += s.vx * DT; s.dist += Math.abs(s.vx) * DT; stepFoes(s, L, T); return; }
  if (s.st === ST.PULL) { if (s.t >= (free(s) > 1 ? T.pull2 : T.pull1)) { s.x = s.lx + s.d * 0.36; s.y = s.ly; s.vx = dir === s.d ? s.d * T.run * 0.6 : 0; s.vy = 0; s.low = false; setSt(s, ST.GROUND); if (solidAt(s, L, s.x - T.halfW, s.y - T.standH, s.x + T.halfW, s.y - 0.05) >= 0) s.low = true; } stepFoes(s, L, T); return; }

  // attack starts
  const hang = s.st === ST.SWING || s.st === ST.CROSS;
  if (s.ab > 0 && s.st !== ST.HURT && s.st !== ST.LEDGE && (s.atk === 0 || s.atk === ATK.SLASH && s.at > s.delay + T.slashEnd)) {
    if (hang) { if (s.sword || free(s) > 1) { if (!s.sword) { s.sword = 1; s.drawS = 0.22; s.ev |= EV.DRAW; if (s.st === ST.CROSS) { s.hx = L.bars[s.line][0] + Math.round((s.hx - L.bars[s.line][0]) / T.bar) * T.bar; s.om = s.vx * 0.5; s.vx = 0; } } s.atk = ATK.HANGCUT; s.at = 0; s.delay = 0; s.mask = 0; s.ab = 0; if (dir) s.d = dir; emit(s, EV.SLASH, s.x, s.y - 0.9); } }
    else if (I.dn && s.st === ST.AIR) { if (!s.sword) { s.sword = 1; s.ev |= EV.DRAW; } s.drawS = 0; s.atk = ATK.STAB; s.at = 0; s.mask = 0; s.ab = 0; s.vx *= 0.75; }
    else if (s.st === ST.GROUND || s.st === ST.AIR || s.st === ST.WALL) { if (s.st === ST.WALL) { s.d = -s.d; toAir(s); s.gcool = 0.1; } else if (dir) s.d = dir; s.low = false; if (solidAt(s, L, s.x - T.halfW, s.y - T.standH, s.x + T.halfW, s.y - 0.2) >= 0) { s.low = true; s.ab = 0; } else startSlash(s, T); }
  }
  if (s.hb > 0 && s.atk === 0 && (s.st === ST.GROUND || s.st === ST.AIR)) {
    s.hb = 0; if (s.shield === 0) { s.drawH = 0.22; s.ev |= EV.DRAW; }
    if (I.dn) { s.shield = 2; s.low = false; const g = s.st === ST.GROUND; setSt(s, ST.RIDE); if (g && Math.abs(s.vx) < T.rideKick) s.vx = s.d * T.rideKick; s.coy = g ? 0.05 : 0; emit(s, EV.RIDE, s.x, s.y); }
    else { s.shield = 1; if (dir) s.d = dir; s.atk = ATK.BASH; s.at = 0; s.mask = 0; if (s.dashC <= 0) { if (s.vx * s.d < T.bashVx) s.vx = s.d * T.bashVx; s.dashC = T.dashAgain; } }
  }

  if (s.st === ST.SWING) {
    const len = s.R + T.hangLen, oth = s.th; s.om += (-T.swingG / len * Math.sin(s.th) - s.om * T.swingDrag) * DT; if (dir) { s.om += dir * (s.om * dir >= 0 ? T.pump : 0.9) * DT; if (s.atk === 0) s.d = dir; }
    s.th = clamp(s.th + s.om * DT, -T.swingMax, T.swingMax); if (Math.abs(s.th) >= T.swingMax) s.om *= 0.5; const ox = s.x, oy = s.y; swingPose(s, T); if (bodyHit(s, L)) { s.th = oth; s.om *= -0.35; swingPose(s, T); if (bodyHit(s, L)) { s.x = ox; s.y = oy; } }
    if (s.foe >= 0) { const f = s.foe; s.mx[f] = s.px + Math.sin(s.th) * (s.R + 1.1); s.my[f] = s.py + Math.cos(s.th) * (s.R + 1.1); }
    if (s.jb > 0 && s.t > 0.08) { const w = s.om * len * T.flingX, sn = Math.sin(s.th), cs = Math.cos(s.th), f = s.foe, h = s.hold; if (h >= 0) s.vom[h] *= -0.4; toAir(s); if (f >= 0) { s.ms[f] = VS.BACK; s.mt[f] = -0.6; } s.vx = w * cs + dir * 2; s.vy = -Math.abs(w * sn) * 0.5 - T.flingY; s.jb = 0; s.cut = false; s.gcool = 0.22; s.airJ = 1; s.flip = 0.45; if (Math.abs(s.vx) > 0.4) s.d = sgn(s.vx); emit(s, EV.FLING, s.x, s.y - 0.9); }
    else if (I.dn && s.t > 0.15 || solidAt(s, L, s.x - T.halfW, s.y - T.standH, s.x + T.halfW, s.y - 0.1) >= 0 && s.t > 3) { toAir(s); s.gcool = 0.35; s.vx = s.om * len * Math.cos(s.th); s.vy = 1; }
  } else if (s.st === ST.CROSS) {
    const b = L.bars[s.line], one = free(s) < 2, ox = s.hx, oth = s.th;
    if (one) { s.om += (-30 * Math.sin(s.th) - s.om * 0.5 + (dir ? dir * (s.om * dir >= 0 ? 8 : 3) : 0)) * DT; s.th += s.om * DT; if (Math.abs(s.th) > 1.2) { s.th = clamp(s.th, -1.2, 1.2); s.om = 0; } if (dir && s.atk === 0) s.d = dir; }
    else {
      s.th *= 0.8; const want = dir * T.cross; if (dir) s.d = dir; s.vx += clamp(want - s.vx, -T.crossAcc * DT, T.crossAcc * DT);
      if (!dir && Math.abs(s.vx) < 1.2) { s.vx = 0; const q = b[0] + (Math.round((s.hx - b[0]) / T.bar - 0.5) + 0.5) * T.bar; s.hx += (q - s.hx) * 0.2; }
      s.hx = clamp(s.hx + s.vx * DT, b[0] + T.bar / 2, b[1] - T.bar / 2);
    }
    crossPose(s, L, T); if (bodyHit(s, L)) { s.hx = ox; s.th = oth; s.om *= -0.3; s.vx = 0; crossPose(s, L, T); }
    if (s.jb > 0 && s.t > 0.08) { const v = s.om * 0.87, a = s.th; toAir(s); if (one) { s.vx = v * Math.cos(a) * 1.15 + dir * 4; s.vy = -Math.max(0, Math.abs(v) * Math.abs(Math.sin(a))) * 0.5 - 10; } else { s.vx = s.vx * 1.15 + dir * 2.5; s.vy = -12; } s.jb = 0; s.cut = false; s.gcool = 0.26; s.airJ = 1; s.flip = 0.42; emit(s, EV.FLING, s.x, s.y - 0.9); }
    else if (I.dn && s.t > 0.12) { toAir(s); s.gcool = 0.35; s.vy = 1; s.vx *= 0.7; }
  } else if (s.st === ST.LEDGE) {
    if (s.jb > 0 && dir === -s.d) leap(s, T, -s.d);
    else if (s.jb > 0 || dir === s.d && s.t > 0.05) { setSt(s, ST.PULL); s.jb = 0; }
    else if (I.dn || dir === -s.d) { toAir(s); s.gcool = 0.3; s.vy = 1; }
  } else if (s.st === ST.WALL) {
    const v = free(s) ? T.slideVy : T.slideVyFull; s.vy += ((I.dn ? 9 : v) - s.vy) * 0.12; s.airJ = 1; const o = s.y, n = s.y + s.vy * DT, g = support(s, L, T, s.x, o, n, 0.01);
    if (g < 1e8) { s.y = g; s.vy = 0; setSt(s, ST.GROUND); s.d = -s.d; emit(s, EV.LAND, s.x, s.y); }
    else { s.y = n; const w = solidAt(s, L, s.x + s.d * 0.06 - T.halfW, s.y - 1.2, s.x + s.d * 0.06 + T.halfW, s.y - 0.4) >= 0; if (s.jb > 0) leap(s, T, -s.d); else if (!w) toAir(s); else if (dir !== s.d) { s.wallC = T.wallCoyote; s.wallD = s.d; toAir(s); s.gcool = 0.1; } }
  } else if (s.st === ST.GROUND || s.st === ST.RIDE) {
    const ride = s.st === ST.RIDE; let up = false;
    if (ride && s.coy <= 0) {                        // in the air on the shield
      if (dir) s.vx += clamp(dir * Math.max(T.run, Math.abs(s.vx)) - s.vx, -20 * DT, 20 * DT); if (Math.abs(s.vx) > 0.5) s.d = sgn(s.vx); s.vy = Math.min(T.fallMax, s.vy + (s.vy < 0 ? T.gravUp : T.gravDown) * DT);
      if (s.jb > 0 && s.airJ) { s.airJ = 0; dropShield(s); toAir(s); jumpNow(s, T, T.airJump, EV.AIRJUMP); s.flip = 0.42; }
      else { moveX(s, L, T, 0.02); moveY(s, L, T, EV.LAND); if (s.st === ST.RIDE && s.coy <= 0 && s.vy > -8 && tryGrab(s, L, T, I)) { } else if (s.wallHit) { dropShield(s); toAir(s); } }
    } else {
      const roof = solidAt(s, L, s.x - T.halfW, s.y - T.standH, s.x + T.halfW, s.y - 0.2) >= 0;
      if (ride) {
        s.vx += s.slope * T.rideSlope * (s.slope * s.vx < 0 ? T.rideUp : 1) * DT; s.vx -= sgn(s.vx) * T.rideFric * DT; if (dir && dir !== sgn(s.vx)) s.vx += dir * 14 * DT; s.vx = clamp(s.vx, -T.rideMax, T.rideMax); if (Math.abs(s.vx) > 0.5) s.d = sgn(s.vx);
        if (Math.abs(s.vx) < T.rideMin || s.t > 0.25 && !I.dn && dir === 0 && Math.abs(s.vx) < 6) { dropShield(s); s.stowH = T.stowTime; setSt(s, ST.GROUND); }
      } else {
        const g = guarding(s) && s.atk === 0; s.low = (I.dn || roof) && s.atk !== ATK.SLASH || roof;
        const v = s.low ? T.crouch : g ? T.guardWalk : T.run + fl, tv = s.atk ? s.d * T.run : dir * v;
        if (s.low && Math.abs(s.vx) > 3) s.vx -= sgn(s.vx) * 9 * DT;                                               // skid low
        else { let a = dir && dir * s.vx < 0 ? T.turn : dir ? T.accel : T.stop; if (Math.abs(s.vx) > v && dir * s.vx > 0) a = T.overDrag; if (s.atk) a = 18; s.vx += clamp(tv - s.vx, -a * DT, a * DT); }
        if (dir && s.atk === 0 && !(g && dir !== s.d)) s.d = dir;
      }
      s.airJ = 1; s.dist += Math.abs(s.vx) * DT;
      if (s.jb > 0 && !roof) { const k = s.st === ST.RIDE; if (!k) toAir(s); jumpNow(s, T, T.jump, EV.JUMP); s.coy = 0; if (k) s.t = 0; up = true; }
      if (!up) {
        const os = s.slope; moveX(s, L, T, T.step); const g = support(s, L, T, s.x, s.y, s.y + 0.3, T.step);
        if (g < 1e8 && !(ride && os < -0.1 && s.slope > os + 0.1 && Math.abs(s.vx) > 8)) { s.y = g; s.vy = 0; if (ride && s.st === ST.RIDE) s.coy = 0.05; }
        else if (g < 1e8) { s.vy = os * Math.abs(s.vx) * T.ramp; s.y = Math.min(s.y, g); s.coy = 0; s.t = 0; emit(s, EV.RAMP, s.x, s.y); }                      // a ramp throws a ridden shield
        else { s.vy = 0; if (ride && s.st === ST.RIDE) { s.coy = 0; s.t = 0; if (os < -0.1) { s.vy = os * Math.abs(s.vx) * T.ramp; emit(s, EV.RAMP, s.x, s.y); } } else { toAir(s); s.coy = T.coyote; } }
        if (s.wallHit && ride && s.st === ST.RIDE) { dropShield(s); setSt(s, ST.GROUND); }
      }
    }
  }
  if (s.st === ST.AIR || s.st === ST.HURT) {
    const hit = s.st === ST.HURT;
    if (!hit && s.lock <= 0) { if (s.atk === ATK.STAB) s.vx += clamp(dir * 5 - s.vx, -20 * DT, 20 * DT); else if (dir) { const top = T.run + fl; let a = dir * s.vx < 0 ? 60 : T.airAccel; if (dir * s.vx > top) a = T.overDrag; s.vx += clamp(dir * top - s.vx, -a * DT, a * DT); if (s.atk === 0) s.d = dir; } else s.vx *= 1 - T.airDrag * DT; }
    if (s.cut && s.vy < 0 && !I.u) s.vy += T.jumpCut * DT;
    if (s.atk !== ATK.STAB) s.vy = Math.min(T.fallMax, s.vy + (s.vy < 0 ? T.gravUp : T.gravDown) * DT);
    if (hit && s.t > T.hurtTime) setSt(s, ST.AIR);
    if (!hit && s.jb > 0) {
      if (s.coy > 0) { jumpNow(s, T, T.jump, EV.JUMP); s.t = 0.02; } else if (s.wallC > 0) leap(s, T, -s.wallD); else if (wallNear(s, L, T, 1)) leap(s, T, -1); else if (wallNear(s, L, T, -1)) leap(s, T, 1);
      else if (s.airJ > 0) { s.airJ = 0; endAtk(s); jumpNow(s, T, T.airJump, EV.AIRJUMP); s.flip = 0.42; if (dir && s.vx * dir < T.run * 0.8) s.vx = dir * T.run * 0.8; }
    }
    if (!hit && !tryGrab(s, L, T, I)) {
      const ox = s.x, w = moveX(s, L, T, 0.02);
      if (w >= 0 && s.lock <= 0.05) {
        const b = L.solids[w], reach = s.y - T.reach - b[1], q = s.wallHit;
        if (dir === q && free(s) > 0 && s.gcool <= 0 && reach > -T.ledgeUp && reach < T.ledgeDown && s.vy > -7 && s.atk !== ATK.STAB && w !== L.gate && solidAt(s, L, s.x + q * 0.6 - T.halfW, b[1] - T.lowH, s.x + q * 0.6 + T.halfW, b[1] - 0.02) < 0) { endAtk(s); setSt(s, ST.LEDGE); s.d = q; s.lx = q > 0 ? b[0] : b[2]; s.ly = b[1]; s.y = b[1] + T.reach; s.vx = 0; s.vy = 0; s.airJ = 1; emit(s, EV.LEDGE, s.lx, s.ly); }
        else if (dir === q && s.vy > 0 && s.atk !== ATK.STAB && s.y - 1.2 > b[1] && s.y - 0.4 < b[3] && s.gcool <= 0) { endAtk(s); setSt(s, ST.WALL); s.d = q; s.vy = Math.min(s.vy, 6); }
      }
      if (s.st === ST.AIR) moveY(s, L, T, EV.LAND);
    } else if (hit) { moveX(s, L, T, 0.02); moveY(s, L, T, EV.LAND); }
  }
  stepAtk(s, L, T, I); stepFoes(s, L, T);
  // thorns: a ridden shield and a stab do not mind them
  if ((s.st === ST.GROUND || s.st === ST.AIR && s.atk !== ATK.STAB) && s.vy >= 0 && thornAt(L, s.x, s.y) && s.inv <= 0) { if (hurt(s, T, s.d)) { s.vx = s.d * 5; s.vy = -13; } }
  for (let i = 0; i < L.checks.length; i++) if (i > s.cp && s.x > L.checks[i][0] && s.st === ST.GROUND) { s.cp = i; if (s.hp < T.hp) s.hp++; emit(s, EV.SAVE, L.checks[i][0], L.checks[i][1]); }
  if (s.y > L.floor + 6) { s.hp = 1; s.inv = 0; hurt(s, T, 0); }
  if (s.x > L.goal && s.st === ST.GROUND) { endAtk(s); setSt(s, ST.WIN); s.ev |= EV.WIN; }
}
function moveY(s, L, T, land) {
  const n = s.y + s.vy * DT, h = boxH(s, T);
  if (s.vy >= 0) {
    const g = support(s, L, T, s.x, s.y, n, 0.01);
    if (g < 1e8) { const v = s.vy; s.y = g; s.vy = 0; if (s.st === ST.RIDE) { s.coy = 0.05; s.t = 0.3; s.vx += s.slope * 6; } else { if (s.atk === ATK.STAB) s.vx *= 0.3; const a = s.atk, t = s.at; setSt(s, ST.GROUND); if (a === ATK.STAB) endAtk(s); else { s.atk = a; s.at = t; } } if (v > 6) emit(s, land, s.x, s.y); return; }
    s.y = n; return;
  }
  let i = solidAt(s, L, s.x - T.halfW, n - h, s.x + T.halfW, n - 0.02);
  if (i >= 0) { const b = L.solids[i];                    // head clips a corner: slide round it
    if (s.x + T.halfW - b[0] < T.headNudge && s.x + T.halfW > b[0] && solidAt(s, L, b[0] - 2 * T.halfW, n - h, b[0], n - 0.02) < 0) { s.x = b[0] - T.halfW; i = -1; }
    else if (b[2] - s.x + T.halfW < T.headNudge && solidAt(s, L, b[2], n - h, b[2] + 2 * T.halfW, n - 0.02) < 0) { s.x = b[2] + T.halfW; i = -1; }
  }
  if (i >= 0) { s.vy = 0; const y = L.solids[i][3] + h; if (y >= s.y - 0.4 && y <= s.y + 0.01) s.y = y; } else s.y = n;
}
const API = { DT, TUNING, ST, ATK, MK, VS, HS, EV, makeInput, makeState, step, solidAt, podPhase, heartPhase, free, guarding, rampY, clamp };
if (typeof module !== 'undefined') module.exports = API;
