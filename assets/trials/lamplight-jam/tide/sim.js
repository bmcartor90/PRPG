/* TIDE: the world is the toy. The whole simulation.
   Units: tiles and seconds, y down. step() advances exactly 1/60 s.
   No DOM, no clock, no Math.random, no hidden state. State is flat numbers and fixed arrays.
   One rule runs through every object: PUSH IT DOWN AND IT THROWS YOU UP. */
const DT = 1 / 60;
const M_AIR = 0, M_GROUND = 1, M_STRING = 2, M_HANG = 3, M_VINE = 4, M_POLE = 5, M_GUTTER = 6, M_CHUTE = 7, M_WATER = 8, M_SLIDE = 9, M_LEDGE = 10, M_CLIMB = 11;
// events of the last step (bits) and running counts (same order)
const EV_JUMP = 1, EV_LAND = 2, EV_SPRING = 4, EV_GRAB = 8, EV_FLING = 16, EV_SPLASH = 32, EV_LEAP = 64, EV_CHIME = 128, EV_TOCK = 256, EV_BELL = 512, EV_POP = 1024, EV_CLIMB = 2048;
const NEV = 12, NS = 24, NV = 14, NP = 12;      // string nodes, vine nodes, pole segments

const TUNING = {
  // running and jumping
  runSpeed: 9.6, runAccel: 62, runBrake: 74, overspeedLoss: 7, airAccel: 38, airOverspeedLoss: 2.5, airDrag: 1.2,
  gravityUp: 48, gravityDown: 60, jumpSpeed: 17.6, jumpCut: 62, maxFall: 20, diveGravity: 100, maxDive: 31,
  // forgiveness
  coyote: 0.10, buffer: 0.14, wallCoyote: 0.14, cornerFix: 0.34, stepUp: 0.55, vineReach: 0.72, lineReach: 0.5, ledgeUp: 0.55, ledgeDown: 0.45,
  // walls
  slideSpeed: 3.4, slideDown: 10, leapX: 10.2, leapY: 17.4, leapLock: 0.17, hopX: 5.2, hopY: 16.2, hopLock: 0.07, climbTime: 0.24,
  // body
  halfW: 0.28, height: 1.5, hand: 1.78, com: 0.98,
  // springs: ropes and bridges
  stringSub: 6, nodeMass: 0.03, plankMass: 0.14, stringDamp: 1.6, stringDiffuse: 0.9, riderDamp: 1.3, downPush: 46, springJump: 15.5, stickSpeed: 3.6, maxLaunch: 31, kick: 5,
  // vines
  vineGravity: 44, vineDamp: 0.16, vinePump: 1.7, vineCatch: 1.1, vineFling: 1.14, vineHop: 5.5, vineSlip: 4.5, vineMax: 1.25, chainGravity: 34, chainDamp: 0.992, gust: 9,
  // bamboo bows
  poleK: 185, poleC: 2.2, poleOwn: 1.5, polePull: 78, poleFling: 0.86, poleCap: 17.5, poleHop: 8.5, poleMax: 1.75, poleReach: 0.95,
  // overhead line
  crossSpeed: 5.6, crossAccel: 34, crossGlide: 7,
  // gutters and chutes
  gutterI: 5.5, gutterTail: 62, gutterWater: 84, gutterFill: 0.16, gutterPour: 1.5, gutterDamp: 1.1, slope: 44, wetPush: 22, chuteFlow: 17.5, chuteDrag: 1.5, rideMax: 19,
  // the river
  floatDepth: 1.02, buoyancy: 30, waterDrag: 0.75, swim: 5.2, swimAccel: 22, current: 1.6, waterJump: 11.5
};

/* ---------- the level: plain data ---------- */
function makeLevel() {
  const L = {
    w: 174, river: 14, bed: 19.4, start: [1, 7],
    // x, y, w, h
    solids: [
      [-6, 7, 17, 16], [18.6, 4.2, 4.6, 19], [41, -8, 4.6, 31], [35.4, -34, 1.6, 29.2],
      [105.6, 1.6, 3.4, 22], [121, -1, 3.6, 24], [134, -1, 3.2, 24], [159.4, 0, 24, 24], [173, -34, 8, 60], [-8, -34, 3, 44], [-10, 19.4, 196, 4]
    ],
    // kind 0 rope to stand on, 1 plank bridge, 2 overhead line. sag: resting dip. give: how far her standing weight sinks it at mid span
    strings: [
      { kind: 0, x0: 11, y0: 9, x1: 18.6, y1: 9, sag: 0.35, give: 0.62 },
      { kind: 2, x0: 92, y0: 3.4, x1: 105.6, y1: 2.6, sag: 0.35, give: 0.75 },
      { kind: 0, x0: 109, y0: 5.4, x1: 121, y1: 5.4, sag: 0.45, give: 0.8 },
      { kind: 1, x0: 124.6, y0: -1, x1: 134, y1: -1, sag: 0.5, give: 0.5 }
    ],
    vines: [{ x: 27.6, y: -5.4, len: 7.4, bell: 0 }, { x: 34, y: -5.2, len: 7.4, bell: 0 }, { x: 146.6, y: -6.4, len: 7.6, bell: 0 }, { x: 153.4, y: -6.2, len: 7.6, bell: 0 }, { x: 165, y: -6.4, len: 5.3, bell: 1 }],
    poles: [{ x: 44.6, y: -8, len: 4.7, lean: 0.06 }, { x: 136.2, y: -1, len: 4.7, lean: 0.06 }],
    gutters: [{ x: 64, y: -0.6, a: 3.4, b: 3.4, rest: -0.2, tip: 0.5, spout: 62.2 }],
    chutes: [],
    chimes: [{ x: 14.9, y: -0.4, len: 1 }, { x: 39, y: -12.8, len: 1 }, { x: 49.6, y: -16, len: 1.1 }, { x: 118.4, y: -4.4, len: 1 }, { x: 141.6, y: -8.6, len: 1 }]
  };
  // one long water slide: falls, flattens, kicks up at the lip
  const n = 40, p = [], x0 = 67.2, x1 = 84.2;
  for (let i = 0; i <= n; i++) { const u = i / n, x = x0 + (x1 - x0) * u; p.push([x, 1.4 + 7.4 * (1 - Math.cos(Math.PI * Math.min(1, u * 1.16))) / 2 - 1.5 * Math.max(0, (u - 0.8) / 0.2) * Math.max(0, (u - 0.8) / 0.2)]); }
  L.chutes.push({ pts: p });
  return L;
}
const LEVEL = makeLevel();

/* ---------- state ---------- */
function zeros(n) { const a = []; for (let i = 0; i < n; i++) a.push(0); return a; }
function createState(L) {
  const s = {
    tick: 0, x: L.start[0], y: L.start[1], vx: 0, vy: 0, face: 1, mode: M_GROUND, t: 0, obj: -1,
    coyote: 0, buffer: 0, wallT: 0, wallDir: 0, lock: 0, cool: 0, last: -1, lastT: 0, lastKind: -1, cut: false, held: false, down: false, armed: false,
    hx: 0, hy: 0, hvx: 0, hvy: 0, R: 0, th: 0, om: 0, bodyA: 0, bodyW: 0, dist: 0, slope: 0, load: 0,
    cx0: 0, cy0: 0, top: 0,
    chain: 0, bestChain: 0, rung: 0, done: false, doneTick: 0, falls: 0, topSpeed: 0,
    ev: 0, evMag: 0, evX: 0, evY: 0, count: zeros(NEV),
    sd: zeros(NS * L.strings.length), sv: zeros(NS * L.strings.length),
    nx: zeros(NV * L.vines.length), ny: zeros(NV * L.vines.length), px: zeros(NV * L.vines.length), py: zeros(NV * L.vines.length),
    pth: zeros(L.poles.length), pom: zeros(L.poles.length),
    ga: zeros(L.gutters.length), gw: zeros(L.gutters.length), gf: zeros(L.gutters.length), gp: zeros(L.gutters.length),
    ca: zeros(L.chimes.length + 1), cw: zeros(L.chimes.length + 1), cr: zeros(L.chimes.length)
  };
  for (let v = 0; v < L.vines.length; v++) for (let i = 0; i < NV; i++) {
    const k = v * NV + i, V = L.vines[v];
    s.nx[k] = s.px[k] = V.x; s.ny[k] = s.py[k] = V.y + V.len * i / (NV - 1);
  }
  for (let g = 0; g < L.gutters.length; g++) { s.ga[g] = L.gutters[g].rest; s.gf[g] = 0.35; }
  return s;
}
function copyState(a, b) { for (const k in a) { if (typeof a[k] === 'object') for (let i = 0; i < a[k].length; i++) b[k][i] = a[k][i]; else b[k] = a[k]; } return b; }

/* ---------- geometry anyone may read ---------- */
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const sign = v => v < 0 ? -1 : v > 0 ? 1 : 0;
function approach(v, to, by) { return v < to ? Math.min(to, v + by) : Math.max(to, v - by); }
function boxHit(L, x, y, hw, h) {                 // index of a solid that overlaps the box, or -1
  for (let i = 0; i < L.solids.length; i++) { const b = L.solids[i]; if (x + hw > b[0] + 1e-6 && x - hw < b[0] + b[2] - 1e-6 && y > b[1] + 1e-6 && y - h < b[1] + b[3] - 1e-6) return i; }
  return -1;
}
function stringRest(S, x) { const u = clamp((x - S.x0) / (S.x1 - S.x0), 0, 1); return S.y0 + (S.y1 - S.y0) * u + S.sag * 4 * u * (1 - u); }
function stringNode(S, x) { return clamp((x - S.x0) / (S.x1 - S.x0) * (NS - 1), 0, NS - 1.001); }
function stringLerp(arr, k, S, x) { const q = stringNode(S, x), i = Math.floor(q), f = q - i; return arr[k * NS + i] * (1 - f) + arr[k * NS + i + 1] * f; }
function stringY(s, L, k, x) { return stringRest(L.strings[k], x) + stringLerp(s.sd, k, L.strings[k], x); }
// the bow bends more toward its tip; its length never changes
function poleAngle(P, th, u) { return P.lean + th * Math.pow(u, 1.25) * 1.35; }
function poleX(P, th, u) { let x = P.x; const n = NP * u; for (let i = 0; i < n; i++) { const w = Math.min(1, n - i); x += Math.sin(poleAngle(P, th, (i + 0.5 * w) / NP)) * P.len / NP * w; } return x; }
function poleY(P, th, u) { let y = P.y; const n = NP * u; for (let i = 0; i < n; i++) { const w = Math.min(1, n - i); y -= Math.cos(poleAngle(P, th, (i + 0.5 * w) / NP)) * P.len / NP * w; } return y; }
const GRIP = 0.94;
function gutterY(s, L, g, x) { return L.gutters[g].y + (x - L.gutters[g].x) * Math.tan(s.ga[g]); }
function gutterIn(s, L, g, x) { const G = L.gutters[g], c = Math.cos(s.ga[g]); return x >= G.x - G.a * c && x <= G.x + G.b * c; }
function chuteSeg(C, x) { const p = C.pts, n = p.length - 1; return clamp(Math.floor((x - p[0][0]) / (p[n][0] - p[0][0]) * n), 0, n - 1); }
function chuteY(C, x) { const i = chuteSeg(C, x), a = C.pts[i], b = C.pts[i + 1]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); }
function chuteSlope(C, x) { const i = chuteSeg(C, x), a = C.pts[i], b = C.pts[i + 1]; return (b[1] - a[1]) / (b[0] - a[0]); }

/* ---------- small helpers that write state ---------- */
function emit(s, bit, mag, x, y) { s.ev |= bit; s.evMag = Math.max(s.evMag, mag); s.evX = x; s.evY = y; for (let i = 0; i < NEV; i++) if (bit === 1 << i) s.count[i]++; }
function setMode(s, m, obj) { s.mode = m; s.t = 0; s.obj = obj; s.armed = false; if (m >= M_STRING && m <= M_WATER) { s.chain++; if (s.chain > s.bestChain) s.bestChain = s.chain; } else if (m === M_GROUND) s.chain = 0; }
function toAir(s) { s.mode = M_AIR; s.t = 0; s.obj = -1; s.armed = false; s.load = 0; }
function fromHand(s, T) { s.x = s.hx + Math.sin(s.bodyA) * T.com; s.y = s.hy + Math.cos(s.bodyA) * T.com + T.height * 0.5; }
function bodySwing(s, T, ax, ay, damp) {          // she hangs from her hands like a pendulum on whatever the hands do
  const g = Math.max(12, T.vineGravity - ay);
  s.bodyW += ((-g * Math.sin(s.bodyA) - ax * Math.cos(s.bodyA)) / 1.25 - s.bodyW * damp) * DT;
  s.bodyA += s.bodyW * DT; if (s.bodyA > 1.15) { s.bodyA = 1.15; s.bodyW = 0; } if (s.bodyA < -1.15) { s.bodyA = -1.15; s.bodyW = 0; }
}

/* ---------- the world moves ---------- */
function stepStrings(s, T, L) {
  const h = DT / T.stringSub;
  for (let k = 0; k < L.strings.length; k++) {
    const S = L.strings[k], on = (s.mode === M_STRING || s.mode === M_HANG) && s.obj === k, len = S.x1 - S.x0, dx = len / (NS - 1), m = S.kind === 1 ? T.plankMass : T.nodeMass;
    const ten = T.gravityUp * len / (4 * S.give), kk = ten / dx, o = k * NS;      // tension that gives exactly `give` under her weight at mid span
    const q = on ? stringNode(S, s.x) : 0, qi = Math.floor(q), qf = q - qi, F = on ? T.gravityUp + (s.down ? T.downPush : 0) : 0;
    for (let r = 0; r < T.stringSub; r++) {
      for (let i = 1; i < NS - 1; i++) {
        const w = on ? (i === qi ? 1 - qf : i === qi + 1 ? qf : 0) : 0, mm = m + w;
        const f = kk * (s.sd[o + i - 1] - 2 * s.sd[o + i] + s.sd[o + i + 1]) + F * w - s.sv[o + i] * (m * T.stringDamp + w * T.riderDamp) + T.stringDiffuse * m * 60 * (s.sv[o + i - 1] - 2 * s.sv[o + i] + s.sv[o + i + 1]) * 0.25;
        s.sv[o + i] += f / mm * h;
      }
      for (let i = 1; i < NS - 1; i++) s.sd[o + i] += s.sv[o + i] * h;
    }
  }
}
function stepVines(s, T, L) {
  for (let v = 0; v < L.vines.length; v++) {
    const V = L.vines[v], o = v * NV, seg = V.len / (NV - 1), on = s.mode === M_VINE && s.obj === v, hold = on ? s.R / seg : -1, hi = Math.floor(hold), hf = hold - hi;
    for (let i = 1; i < NV; i++) {
      const k = o + i; let ax = Math.sin(s.tick * 0.013 + V.x + i * 0.3) * 0.5, ay = T.chainGravity;
      const dx = s.nx[k] - s.x, dy = s.ny[k] - (s.y - 0.8), d2 = dx * dx + dy * dy;
      if (!on && d2 < 1.7) ax += s.vx * T.gust * (1 - d2 / 1.7);                  // she brushes past, it swings
      const x = s.nx[k], y = s.ny[k]; s.nx[k] += (x - s.px[k]) * T.chainDamp + ax * DT * DT; s.ny[k] += (y - s.py[k]) * T.chainDamp + ay * DT * DT; s.px[k] = x; s.py[k] = y;
    }
    for (let r = 0; r < 14; r++) {
      s.nx[o] = V.x; s.ny[o] = V.y;
      if (on && hi + 1 < NV) { const a = o + hi, b = a + 1, ex = s.hx - (s.nx[a] * (1 - hf) + s.nx[b] * hf), ey = s.hy - (s.ny[a] * (1 - hf) + s.ny[b] * hf), w = (1 - hf) * (1 - hf) + hf * hf;
        s.nx[a] += ex * (1 - hf) / w; s.ny[a] += ey * (1 - hf) / w; s.nx[b] += ex * hf / w; s.ny[b] += ey * hf / w; }
      for (let i = 0; i < NV - 1; i++) {
        const a = o + i, b = a + 1, dx = s.nx[b] - s.nx[a], dy = s.ny[b] - s.ny[a], d = Math.sqrt(dx * dx + dy * dy) + 1e-9, e = (d - seg) / d, wa = i === 0 ? 0 : 0.5, wb = 1 - wa;
        s.nx[a] += dx * e * wa; s.ny[a] += dy * e * wa; s.nx[b] -= dx * e * wb; s.ny[b] -= dy * e * wb;
      }
    }
  }
}
function stepPoles(s, T, L, dir) {
  for (let p = 0; p < L.poles.length; p++) {
    const P = L.poles[p], th = s.pth[p], on = s.mode === M_POLE && s.obj === p, e = 0.01;
    const jx = (poleX(P, th + e, GRIP) - poleX(P, th - e, GRIP)) / (2 * e), jy = (poleY(P, th + e, GRIP) - poleY(P, th - e, GRIP)) / (2 * e);
    const inertia = T.poleOwn + (on ? jx * jx + jy * jy : 0), f = on ? jx * dir * T.polePull + jy * (T.gravityUp * 0.6 + (s.down ? T.downPush : 0)) : 0;
    const soft = Math.abs(th) > T.poleMax * 0.8 ? -(th - sign(th) * T.poleMax * 0.8) * T.poleK * 4 : 0;
    s.pom[p] += (f - T.poleK * th + soft - T.poleC * s.pom[p] * (on ? 2 : 1)) / inertia * DT; s.pth[p] += s.pom[p] * DT;
    if (s.pth[p] > T.poleMax) { s.pth[p] = T.poleMax; s.pom[p] = 0; } if (s.pth[p] < -T.poleMax) { s.pth[p] = -T.poleMax; s.pom[p] = 0; }
    if (!on) { const dx = poleX(P, s.pth[p], 0.6) - s.x, dy = poleY(P, s.pth[p], 0.6) - (s.y - 0.8), d2 = dx * dx + dy * dy; if (d2 < 1.4) s.pom[p] += s.vx * 0.9 * DT; }
  }
}
function stepGutters(s, T, L) {
  for (let g = 0; g < L.gutters.length; g++) {
    const G = L.gutters[g], on = s.mode === M_GUTTER && s.obj === g; let tq = -T.gutterTail + s.gf[g] * T.gutterWater;
    if (on) tq += (s.x - G.x) * (T.gravityUp + (s.down ? T.downPush : 0)) * 1.1;
    s.gw[g] += (tq / (T.gutterI + (on ? (s.x - G.x) * (s.x - G.x) * 0.6 : 0)) - s.gw[g] * T.gutterDamp) * DT; s.ga[g] += s.gw[g] * DT;
    if (s.ga[g] > G.tip) { s.ga[g] = G.tip; if (s.gw[g] > 0.6) emit(s, EV_TOCK, s.gw[g], G.x + G.b, G.y); s.gw[g] *= -0.22; }
    if (s.ga[g] < G.rest) { s.ga[g] = G.rest; if (s.gw[g] < -0.6) emit(s, EV_TOCK, -s.gw[g], G.x - G.a, G.y); s.gw[g] *= -0.25; }
    s.gp[g] = s.ga[g] > 0.08 ? Math.min(s.gf[g], T.gutterPour * Math.sin(s.ga[g]) * 1.7 * DT) / DT : 0; s.gf[g] = clamp(s.gf[g] - s.gp[g] * DT + T.gutterFill * DT, 0, 1);
  }
}
function stepChimes(s, T, L) {
  for (let c = 0; c <= L.chimes.length; c++) {
    s.cw[c] += (-(c === L.chimes.length ? 14 : 30) * Math.sin(s.ca[c]) - s.cw[c] * 0.7) * DT; s.ca[c] += s.cw[c] * DT;
    if (c === L.chimes.length) continue;
    const C = L.chimes[c], dx = C.x + Math.sin(s.ca[c]) * C.len - s.x, dy = C.y + Math.cos(s.ca[c]) * C.len - (s.y - 0.95), near = dx * dx + dy * dy < 1.45;
    if (near && s.cr[c] === 0) { s.cr[c] = 1; s.rung++; s.cw[c] += clamp(s.vx * 0.9 + 2 * s.face, -9, 9); emit(s, EV_CHIME, 1, C.x, C.y + C.len); }
  }
}

/* ---------- catching hold of things in the air ---------- */
function tryGrab(s, T, L, bellOnly) {
  const hx = s.x + s.face * 0.22, hy = s.y - T.hand;
  for (let v = 0; v < L.vines.length; v++) {
    if ((s.lastKind === M_VINE && s.last === v && s.lastT > 0) || (bellOnly && !L.vines[v].bell)) continue;
    const V = L.vines[v], o = v * NV; let best = -1, bd = T.vineReach * T.vineReach;
    for (let i = 4; i < NV; i++) { const dx = s.nx[o + i] - hx, dy = s.ny[o + i] - hy, d = dx * dx + dy * dy; if (d < bd) { bd = d; best = i; } }
    if (best < 0) continue;
    const ax = s.nx[o + best] - V.x, ay = s.ny[o + best] - V.y;
    s.R = clamp(V.len * best / (NV - 1), V.len * 0.35, V.len * 0.93); s.th = clamp(Math.atan2(ax, Math.max(0.1, ay)), -T.vineMax, T.vineMax);
    s.om = (s.vx * Math.cos(s.th) - s.vy * Math.sin(s.th)) / (s.R + T.com) * T.vineCatch; s.bodyA = s.th; s.bodyW = 0;
    s.hx = V.x + Math.sin(s.th) * s.R; s.hy = V.y + Math.cos(s.th) * s.R; setMode(s, M_VINE, v); fromHand(s, T); emit(s, EV_GRAB, 1, s.hx, s.hy);
    if (V.bell && !s.done) { s.done = true; s.doneTick = s.tick; s.cw[L.chimes.length] += 3.2; emit(s, EV_BELL, 1, V.x, V.y); }
    return true;
  }
  if (bellOnly) return false;
  for (let p = 0; p < L.poles.length; p++) {
    if (s.lastKind === M_POLE && s.last === p && s.lastT > 0) continue;
    const P = L.poles[p], th = s.pth[p]; let ok = false;
    for (let u = 0.6; u <= 1.001; u += 0.1) { const dx = poleX(P, th, u) - hx, dy = poleY(P, th, u) - hy; if (dx * dx + dy * dy < T.poleReach * T.poleReach) ok = true; }
    if (!ok) continue;
    const e = 0.01, jx = (poleX(P, th + e, GRIP) - poleX(P, th - e, GRIP)) / (2 * e), jy = (poleY(P, th + e, GRIP) - poleY(P, th - e, GRIP)) / (2 * e);
    s.pom[p] = (s.vx * jx + s.vy * jy * 0.5) / (jx * jx + jy * jy + T.poleOwn); s.bodyA = clamp(-s.vx * 0.02, -0.4, 0.4); s.bodyW = s.vx * 0.12;
    s.hx = poleX(P, th, GRIP); s.hy = poleY(P, th, GRIP); s.hvx = s.vx * 0.5; s.hvy = 0; setMode(s, M_POLE, p); fromHand(s, T); emit(s, EV_GRAB, 1, s.hx, s.hy); return true;
  }
  for (let k = 0; k < L.strings.length; k++) {
    const S = L.strings[k]; if (S.kind !== 2 || (s.lastKind === M_HANG && s.last === k && s.lastT > 0) || s.x < S.x0 + 0.3 || s.x > S.x1 - 0.3 || s.vy < -9) continue;
    const y = stringY(s, L, k, s.x), d = hy - y; if (d < -T.lineReach || d > T.lineReach + Math.max(0, s.vy * DT)) continue;
    setMode(s, M_HANG, k); pushString(s, T, L, k, s.vy * 0.85); s.bodyA = clamp(-s.vx * 0.03, -0.5, 0.5); s.bodyW = clamp(s.vx * 0.35, -4, 4); s.hx = s.x; s.hy = y; s.hvx = s.vx; s.hvy = s.vy; emit(s, EV_GRAB, 1, s.x, y); return true;
  }
  return false;
}
function pushString(s, T, L, k, v) { const S = L.strings[k], q = stringNode(S, s.x), i = Math.floor(q), f = q - i, o = k * NS; if (i > 0) s.sv[o + i] += (v - s.sv[o + i]) * (0.35 + 0.65 * (1 - f)); if (i + 1 < NS - 1) s.sv[o + i + 1] += (v - s.sv[o + i + 1]) * (0.35 + 0.65 * f); }

function wallJump(s, T, away, dir) {             // pushing into the wall: a short hop that climbs it. Otherwise: the long leap
  const hop = dir === -away; s.face = away; s.vx = away * (hop ? T.hopX : T.leapX); s.vy = -(hop ? T.hopY : T.leapY); s.lock = hop ? T.hopLock : T.leapLock;
  s.wallT = 0; s.buffer = 0; s.cut = false; s.coyote = 0;
  toAir(s); s.cool = 0.1; emit(s, EV_LEAP, 1, s.x - away * 0.3, s.y - 0.8); }

/* ---------- one step ---------- */
function step(s, I, T, L) {
  s.tick++; s.ev = 0; s.evMag = 0;
  const dir = (I.right ? 1 : 0) - (I.left ? 1 : 0), press = I.jump && !s.held; s.held = I.jump; s.down = I.down;
  s.t += DT; s.buffer = press ? T.buffer : s.buffer - DT; s.coyote -= DT; s.wallT -= DT; s.lock -= DT; s.cool -= DT; s.lastT -= DT;
  stepStrings(s, T, L); stepPoles(s, T, L, dir); stepGutters(s, T, L);

  if (s.mode === M_GROUND) stepGround(s, T, L, dir);
  else if (s.mode === M_STRING) stepOnString(s, T, L, dir, press);
  else if (s.mode === M_HANG) stepHang(s, T, L, dir, press);
  else if (s.mode === M_VINE) stepVine(s, T, L, dir);
  else if (s.mode === M_POLE) stepPole(s, T, L, dir);
  else if (s.mode === M_GUTTER || s.mode === M_CHUTE) stepRide(s, T, L, dir);
  else if (s.mode === M_WATER) stepWater(s, T, L, dir, press);
  else if (s.mode === M_SLIDE) stepSlide(s, T, L, dir);
  else if (s.mode === M_LEDGE) stepLedge(s, T, L, dir);
  else if (s.mode === M_CLIMB) stepClimb(s, T);
  if (s.mode === M_AIR) stepAir(s, T, L, dir, I.jump);
  stepVines(s, T, L); stepChimes(s, T, L);         // vines last, so the vine is in her fist this step and not one step late
  const sp = Math.sqrt(s.vx * s.vx + s.vy * s.vy); if (sp > s.topSpeed && s.mode === M_AIR) s.topSpeed = sp;
  return s;
}
function runControl(s, T, dir) {                 // extra speed won from the world fades slowly instead of being cut
  if (dir) s.face = dir;
  if (dir && dir * s.vx > T.runSpeed) s.vx = approach(s.vx, dir * T.runSpeed, T.overspeedLoss * DT);
  else s.vx = approach(s.vx, dir * T.runSpeed, (dir && dir * s.vx >= 0 ? T.runAccel : T.runBrake) * DT);
}
function moveX(s, T, L) {                        // returns the wall direction it met, or 0
  const nx = s.x + s.vx * DT, w = boxHit(L, nx, s.y, T.halfW, T.height);
  if (w < 0) { s.dist += Math.abs(nx - s.x); s.x = nx; return 0; }
  const b = L.solids[w], q = s.x < b[0] + b[2] / 2 ? 1 : -1;
  if (s.y - b[1] < T.stepUp && s.y > b[1] && s.vy >= -2 && boxHit(L, nx, b[1], T.halfW, T.height) < 0) { s.y = b[1]; s.x = nx; if (s.vy > 0) s.vy = 0; return 0; }    // toes caught the edge: up she goes
  s.x = q > 0 ? b[0] - T.halfW : b[0] + b[2] + T.halfW; return q;
}
function stepGround(s, T, L, dir) {
  runControl(s, T, dir); s.slope = 0; if (moveX(s, T, L)) s.vx = 0;
  if (tryGrab(s, T, L, true)) return;                                    // the bell rope can be caught on the run
  if (s.buffer > 0) { s.vy = -T.jumpSpeed; s.buffer = 0; s.cut = true; toAir(s); emit(s, EV_JUMP, 1, s.x, s.y); return; }
  if (boxHit(L, s.x, s.y + 0.02, T.halfW, 0.02) < 0) { if (!landOn(s, T, L, s.y - 0.06, true)) { s.vy = 0; toAir(s); s.coyote = T.coyote; s.cut = false; } }
}
function springJump(s, T, L, k, base) {          // the string gives back what she put in
  const back = Math.max(0, -s.vy), v = Math.min(T.maxLaunch, back * 1.04 + (back > 4 ? T.springJump : base)); s.vy = -v; s.buffer = 0; s.cut = back < 4; pushString(s, T, L, k, T.kick);
  s.last = k; s.lastKind = s.mode; s.lastT = 0.3; toAir(s); emit(s, back > 4 ? EV_SPRING : EV_JUMP, v / 20, s.x, s.y);
}
function stepOnString(s, T, L, dir, press) {
  const k = s.obj, S = L.strings[k], old = s.vy; runControl(s, T, dir);
  if (moveX(s, T, L)) s.vx = 0; const y = stringY(s, L, k, s.x), v = stringLerp(s.sv, k, S, s.x), rest = stringRest(S, s.x); s.slope = (stringY(s, L, k, s.x + 0.15) - stringY(s, L, k, s.x - 0.15)) / 0.3;
  if (press || s.buffer > 0) s.armed = true;
  s.load = clamp((y - rest) / 2, 0, 1); s.y = y; s.vy = v; unwall(s, T, L); if (s.mode === M_GROUND) return;
  // armed on the way down: the jump waits for the push. Armed on the way up or at rest: it goes now.
  if (s.armed && (v < -4 ? y - rest < S.give * 1.15 : v <= 1.5 && s.load < 0.55)) { springJump(s, T, L, k, T.jumpSpeed); return; }
  if (v > old + T.gravityUp * DT * 1.05 && old < -T.stickSpeed) { s.vy = old; s.last = k; s.lastKind = M_STRING; s.lastT = 0.1; s.cut = false; toAir(s); return; }   // the rope falls away under her: she is thrown
  if (s.x < S.x0 || s.x > S.x1) { s.vy = Math.min(0, v); if (!landOn(s, T, L, s.y - 0.5, true)) { toAir(s); s.coyote = T.coyote; } return; }
  if (s.y > L.river + 0.7) { s.vy = Math.max(v, 1); toAir(s); }
}
function unwall(s, T, L) {                       // the thing she stands on carried her against stone: step onto its top, or slide out beside it
  const w = boxHit(L, s.x, s.y, T.halfW, T.height); if (w < 0) return; const b = L.solids[w];
  if (s.y - b[1] <= T.stepUp && boxHit(L, s.x, b[1], T.halfW, T.height) < 0) { s.y = b[1]; s.vy = 0; setMode(s, M_GROUND, -1); return; }
  s.x = s.x < b[0] + b[2] / 2 ? b[0] - T.halfW : b[0] + b[2] + T.halfW; s.vx = 0;
}
function stepHang(s, T, L, dir, press) {
  const k = s.obj, S = L.strings[k], ov = s.vx, want = dir * T.crossSpeed; if (dir) s.face = dir;
  if (dir && dir * s.vx > T.crossSpeed) s.vx = approach(s.vx, want, T.crossGlide * DT); else s.vx = approach(s.vx, want, T.crossAccel * DT);
  const nx = clamp(s.x + s.vx * DT, S.x0 + 0.35, S.x1 - 0.35); if (nx !== s.x + s.vx * DT) s.vx = 0; s.dist += Math.abs(nx - s.x); s.x = nx;
  const y = stringY(s, L, k, s.x), v = stringLerp(s.sv, k, S, s.x), ay = (v - s.hvy) / DT; bodySwing(s, T, (s.vx - ov) / DT * 0.6, clamp(ay, -40, 30), 2.4);
  s.hx = s.x; s.hy = y; s.hvy = v; s.hvx = s.vx; s.vy = v; s.y = y + Math.cos(s.bodyA) * T.com + T.height / 2; s.load = clamp((y - stringRest(S, s.x)) / 2, 0, 1); s.slope = (stringY(s, L, k, s.x + 0.3) - stringY(s, L, k, s.x - 0.3)) / 0.6;
  if (press || (s.buffer > 0 && s.t > 0.06)) s.armed = true;
  if (s.armed && s.t > 0.08 && (v < -4 ? y - stringRest(S, s.x) < S.give * 1.15 : v <= 1.5 && s.load < 0.55)) { s.vx += dir * 2.4; springJump(s, T, L, k, 13.5); return; }
}
function stepVine(s, T, L, dir) {
  const V = L.vines[s.obj], len = s.R + T.com, oth = s.th, oom = s.om, ox = s.x, oy = s.y, oa = s.bodyA, ohx = s.hx, ohy = s.hy, free = boxHit(L, ox, oy, T.halfW, T.height) < 0;
  if (dir) { s.om += dir * T.vinePump * (s.om * dir >= 0 ? 1 : 0.8) * DT * (Math.abs(s.th) < 0.3 ? 1 + 4 * Math.exp(-Math.abs(s.om) * 3) : Math.min(1, Math.abs(s.om) * 1.5)); s.face = dir; }
  s.om += (-T.vineGravity / len * Math.sin(s.th) - s.om * T.vineDamp) * DT; s.th += s.om * DT;
  if (Math.abs(s.th) > T.vineMax) { s.th = sign(s.th) * T.vineMax; s.om *= -0.2; }
  if (s.down) s.R = Math.min(V.len * 0.93, s.R + T.vineSlip * DT);
  const lag = clamp(s.om * 0.13, -0.32, 0.32); s.bodyA += (s.th + lag - s.bodyA) * 0.3;
  s.hx = V.x + Math.sin(s.th) * s.R; s.hy = V.y + Math.cos(s.th) * s.R; fromHand(s, T);
  if (boxHit(L, s.x, s.y, T.halfW, T.height) >= 0) {                    // swung into stone: back to the last free pose. No free pose: let go
    if (!free) { fling(s, M_VINE, 0.6); s.vx = 0; s.vy = 1; return; }
    s.th = oth; s.om = -oom * 0.35; s.bodyA = oa; s.hx = ohx; s.hy = ohy; s.x = ox; s.y = oy;
  }
  const v = s.om * len; s.vx = v * Math.cos(s.th); s.vy = -v * Math.sin(s.th);
  if (V.bell) { s.vx = 0; s.vy = 0; if (s.done) return; }
  if (s.buffer > 0 && s.t > 0.1) { s.vx = s.vx * T.vineFling + dir * 1.2; s.vy = Math.min(0, s.vy * 0.75) - T.vineHop; fling(s, M_VINE, 0.6); if (Math.abs(s.vx) > 1) s.face = sign(s.vx); }
}
function fling(s, kind, t) { s.last = s.obj; s.lastKind = kind; s.lastT = t; s.buffer = 0; s.cut = false; const o = s.obj; toAir(s); s.cool = 0.06; emit(s, EV_FLING, Math.sqrt(s.vx * s.vx + s.vy * s.vy) / 20, s.hx, s.hy); return o; }
function stepPole(s, T, L, dir) {
  const P = L.poles[s.obj], th = s.pth[s.obj], x = poleX(P, th, GRIP), y = poleY(P, th, GRIP), vx = (x - s.hx) / DT, vy = (y - s.hy) / DT;
  bodySwing(s, T, clamp((vx - s.hvx) / DT, -90, 90) * 0.55, clamp((vy - s.hvy) / DT, -60, 30), 3); s.hx = x; s.hy = y; s.hvx = vx; s.hvy = vy; s.vx = vx; s.vy = vy; s.load = clamp(Math.abs(th) / 1.3, 0, 1); fromHand(s, T);
  if (boxHit(L, s.x, s.y, T.halfW, T.height) >= 0) { s.pom[s.obj] = -s.pom[s.obj] * 0.3; s.pth[s.obj] += sign(P.lean - th) * 0.03; s.bodyA *= 0.5; s.bodyW = 0; fromHand(s, T); }
  if (dir) s.face = Math.abs(vx) > 3 ? sign(vx) : -dir;                 // pulling back, she faces where the bow will throw her
  if (s.buffer > 0) s.armed = true;
  if (s.armed && s.t > 0.1) {                                          // armed while it is still loading: wait for the bow to come through
    const w = dir || sign(vx) || 1, through = th * w > -0.32;           // w: the way she wants to go. Go once the tip is past straight and moving that way
    if ((through && vx * w > 5) || (Math.abs(th) < 0.35 && Math.abs(vx) < 3) || s.t > 1.6) { s.vx = clamp(vx * T.poleFling + dir * 1.5, -T.poleCap, T.poleCap); s.vy = Math.max(-19, Math.min(0, vy) - T.poleHop - Math.abs(s.vx) * 0.2); if (Math.abs(vx) > 1) s.face = sign(vx); fling(s, M_POLE, 0.6); }
  }
}
function stepRide(s, T, L, dir) {
  const tilt = s.mode === M_GUTTER, k = s.obj, C = tilt ? null : L.chutes[k], sl = tilt ? Math.tan(s.ga[k]) : chuteSlope(C, s.x), c = 1 / Math.sqrt(1 + sl * sl); let v = s.vx / c;
  if (tilt) { v += T.slope * sl * c * DT * (sl > 0.12 ? 1 : 0.4) + s.gp[k] * T.wetPush * DT; if (dir && dir * v < T.runSpeed) v += dir * T.runAccel * 0.7 * DT; else if (!dir && Math.abs(sl) < 0.25) v = approach(v, 0, 22 * DT); }
  else { v += T.slope * sl * c * DT + (T.chuteFlow - v) * T.chuteDrag * DT + dir * 7 * DT; }
  v = clamp(v, -T.rideMax, T.rideMax); if (dir) s.face = dir; else if (Math.abs(v) > 2) s.face = sign(v); if (!tilt && v > 3) s.face = 1;
  s.vx = v * c; s.slope = sl; const oy = s.y; if (moveX(s, T, L)) s.vx = 0;
  const inside = tilt ? gutterIn(s, L, k, s.x) : s.x >= C.pts[0][0] && s.x <= C.pts[C.pts.length - 1][0];
  if (inside) { s.y = tilt ? gutterY(s, L, k, s.x) : chuteY(C, s.x); s.vy = tilt ? (s.y - oy) / DT : v * sl * c; }
  if (s.buffer > 0) { s.vy = Math.min(s.vy * 0.5, s.vy) - T.jumpSpeed; if (s.vy > -T.jumpSpeed * 0.8) s.vy = -T.jumpSpeed * 0.8; s.buffer = 0; s.cut = true; toAir(s); emit(s, EV_JUMP, 1, s.x, s.y); return; }
  unwall(s, T, L); if (s.mode === M_GROUND) return;
  if (!inside) { if (tilt) s.vy = v * sl * c; if (!landOn(s, T, L, s.y - 0.7, true)) { toAir(s); s.coyote = T.coyote; s.cut = false; } }
}
function stepWater(s, T, L, dir, press) {
  const depth = s.y - L.river; if (dir) s.face = dir;
  s.vx = approach(s.vx, T.current + dir * T.swim, T.swimAccel * DT); s.vy += (clamp(-T.buoyancy * (depth - T.floatDepth), -110, 26) + (s.down ? 34 : 0) - s.vy * T.waterDrag * (s.vy < 0 && depth < 1.6 && !s.armed ? 3 : 1)) * DT;
  const w = moveX(s, T, L); if (w) s.vx = 0; s.y += s.vy * DT; const b = boxHit(L, s.x, s.y, T.halfW, T.height);
  if (b >= 0) { const B = L.solids[b]; if (s.vy > 0) { s.y = B[1]; s.vy = 0; } else { s.y = B[1] + B[3] + T.height; s.vy = 0; } }
  if (press || s.buffer > 0) s.armed = true; s.load = clamp((depth - T.floatDepth) / 3, 0, 1); const now = s.y - L.river;
  if (s.armed && now < T.floatDepth + 0.35 && s.vy < 2.5) { const back = Math.max(0, -s.vy); s.vy = -Math.min(T.maxLaunch, back + T.waterJump); s.buffer = 0; if (w) { s.wallT = 0.3; s.wallDir = w; } s.cut = false; toAir(s); emit(s, EV_POP, back / 12, s.x, L.river); return; }
  if (now < 0.35 && s.vy < 0) { toAir(s); s.cut = false; }
}
function stepSlide(s, T, L, dir) {
  const q = s.face; s.vy = approach(s.vy, s.down ? T.slideDown : T.slideSpeed, (s.vy > T.slideSpeed ? 60 : 34) * DT); s.y += s.vy * DT; s.vx = 0;
  if (s.buffer > 0) { wallJump(s, T, -q, dir); return; }
  if (s.y > L.river + 0.35) { setMode(s, M_WATER, 0); return; }
  const f = boxHit(L, s.x, s.y, T.halfW, T.height); if (f >= 0) { s.y = L.solids[f][1]; s.vy = 0; setMode(s, M_GROUND, -1); return; }
  if (boxHit(L, s.x + q * 0.06, s.y - 0.5, T.halfW, 0.5) < 0) { toAir(s); return; }
  if (dir !== q) { if (dir === -q || s.t > 0.1) { s.wallT = T.wallCoyote; s.wallDir = q; toAir(s); s.cool = 0.1; } }
}
function stepLedge(s, T, L, dir) {
  s.vx = s.vy = 0; s.bodyW += (-30 * s.bodyA - s.bodyW * 5) * DT; s.bodyA += s.bodyW * DT; if (s.bodyA * s.face > 0.06) { s.bodyA = 0.06 * s.face; s.bodyW *= -0.3; }
  if (s.buffer > 0 && dir === -s.face) { wallJump(s, T, -s.face, dir); return; }
  if (s.down) { toAir(s); s.cool = 0.3; return; }
  if (s.buffer > 0 || (dir === s.face && s.t > 0.09)) { s.buffer = 0; s.cx0 = s.x; s.cy0 = s.y; setMode(s, M_CLIMB, -1); emit(s, EV_CLIMB, 1, s.x, s.top); }
}
function stepClimb(s, T) {
  const u = clamp(s.t / T.climbTime, 0, 1), a = clamp(u / 0.68, 0, 1), b = clamp((u - 0.68) / 0.32, 0, 1); s.y = s.cy0 + (s.top - s.cy0) * (1 - (1 - a) * (1 - a)); if (a >= 1) s.y = s.top; s.x = s.cx0 + s.face * 0.62 * b;
  if (u >= 1) { s.vx = s.face * 5.5; setMode(s, M_GROUND, -1); }
}
function landOn(s, T, L, py, gentle) {            // did her feet cross a rope, gutter or chute between py and s.y?
  if (s.vy < -0.5) return false;
  for (let k = 0; k < L.strings.length; k++) {
    const S = L.strings[k]; if (S.kind === 2 || s.x < S.x0 || s.x > S.x1 || (s.lastKind === M_STRING && s.last === k && s.lastT > 0)) continue; const y = stringY(s, L, k, s.x);
    if (py <= y + 0.12 && s.y >= y - 0.02) { const v = s.vy; s.y = y; setMode(s, M_STRING, k); pushString(s, T, L, k, v * 0.9); s.vy = v * 0.9; if (s.buffer > 0) s.armed = true; if (!gentle) emit(s, EV_LAND, v / 20, s.x, y); return true; }
  }
  for (let g = 0; g < L.gutters.length; g++) if (gutterIn(s, L, g, s.x)) {
    const y = gutterY(s, L, g, s.x); if (py <= y + 0.6 && s.y >= y - 0.02) { const v = s.vy; s.y = y; s.gw[g] += (s.x - L.gutters[g].x) * v * 0.028; setMode(s, M_GUTTER, g); s.vy = 0; if (!gentle) emit(s, EV_LAND, v / 20, s.x, y); return true; }
  }
  for (let c = 0; c < L.chutes.length; c++) { const p = L.chutes[c].pts; if (s.x < p[0][0] || s.x > p[p.length - 1][0]) continue;
    const y = chuteY(L.chutes[c], s.x); if (py <= y + 0.25 && s.y >= y - 0.02) { const v = s.vy, sl = chuteSlope(L.chutes[c], s.x), c1 = 1 / Math.sqrt(1 + sl * sl); s.vx = clamp((s.vx + v * sl) * c1 * c1, -T.rideMax, T.rideMax); s.y = y; setMode(s, M_CHUTE, c); emit(s, EV_LAND, v / 20, s.x, y); return true; } }
  return false;
}
function stepAir(s, T, L, dir, jumpHeld) {
  if (s.lock <= 0) {
    if (dir) { s.face = dir; if (dir * s.vx > T.runSpeed) s.vx = approach(s.vx, dir * T.runSpeed, T.airOverspeedLoss * DT); else s.vx = approach(s.vx, dir * T.runSpeed, (dir * s.vx < 0 ? 1.4 : 1) * T.airAccel * DT); }
    else s.vx *= 1 - T.airDrag * DT;
  }
  const dive = s.down && s.t > 0.05, slow = s.cut && s.vy < 0 && !jumpHeld;
  s.vy = Math.min(dive ? T.maxDive : Math.max(T.maxFall, s.vy - 30 * DT), s.vy + (dive ? T.diveGravity : (s.vy < 0 ? T.gravityUp : T.gravityDown) + (slow ? T.jumpCut : 0)) * DT);
  if (s.buffer > 0) {
    if (s.wallT > 0) { wallJump(s, T, -s.wallDir, dir); }
    else if (s.coyote > 0) { s.vy = -T.jumpSpeed; s.buffer = 0; s.coyote = 0; s.cut = true; emit(s, EV_JUMP, 1, s.x, s.y); }
    else { const r = boxHit(L, s.x + 0.24, s.y - 0.3, T.halfW, 0.8) >= 0 ? 1 : boxHit(L, s.x - 0.24, s.y - 0.3, T.halfW, 0.8) >= 0 ? -1 : 0; if (r) wallJump(s, T, -r, dir); }
  }
  if (s.cool <= 0 && tryGrab(s, T, L)) return;
  const pvx = s.vx, q = moveX(s, T, L);
  if (q) {
    const w = boxHit(L, s.x + q * 0.05, s.y, T.halfW, T.height), top = w >= 0 ? L.solids[w][1] : -99, reach = s.y - T.hand - top;
    s.vx = 0;
    if (w >= 0 && s.cool <= 0 && s.vy > -9 && reach > -T.ledgeUp - (T.hand - T.ledgeUp - T.stepUp) && reach < T.ledgeDown && dir !== -q && boxHit(L, s.x + q * 0.6, top, T.halfW, T.height) < 0 && boxHit(L, s.x, top, T.halfW, T.height) < 0) {
      s.face = q; s.top = top; s.y = Math.max(s.y, top + 0.9); s.hx = s.x + q * T.halfW; s.hy = top; s.bodyA = -q * clamp(Math.abs(pvx) * 0.04, 0, 0.45); s.bodyW = 0;
      if (boxHit(L, s.x, s.y, T.halfW, T.height) >= 0) s.y = top + T.hand; setMode(s, M_LEDGE, w); emit(s, EV_GRAB, 1, s.hx, top); return;
    }
    if (w >= 0 && s.vy > 0 && s.cool <= 0 && dir === q) { s.face = q; setMode(s, M_SLIDE, w); s.vy = Math.min(s.vy, 8); return; }
    s.wallT = T.wallCoyote; s.wallDir = q;
  }
  const py = s.y; s.y += s.vy * DT;
  if (landOn(s, T, L, py, false)) { unwall(s, T, L); return; }
  const f = boxHit(L, s.x, s.y, T.halfW, T.height);
  if (f >= 0) {
    const b = L.solids[f];
    if (s.vy > 0) { s.y = b[1]; const v = s.vy; s.vy = 0; s.evMag = 0; setMode(s, M_GROUND, -1); emit(s, EV_LAND, v / 20, s.x, s.y); return; }
    let fixed = false;                           // clipped a corner with her head: slide round it
    for (let k = 1; k <= 4 && !fixed; k++) for (let d = -1; d <= 1; d += 2) if (!fixed && boxHit(L, s.x + d * k * T.cornerFix / 4, s.y, T.halfW, T.height) < 0) { s.x += d * k * T.cornerFix / 4; fixed = true; }
    if (!fixed) { s.y = b[1] + b[3] + T.height; s.vy = 0; }
  }
  if (s.y > L.river + 0.3 && s.vy > 0) { const v = s.vy; setMode(s, M_WATER, 0); s.falls++; s.chain = 0; s.vx *= 0.6; emit(s, EV_SPLASH, v / 20, s.x, L.river); }
}
const MODES = { M_AIR, M_GROUND, M_STRING, M_HANG, M_VINE, M_POLE, M_GUTTER, M_CHUTE, M_WATER, M_SLIDE, M_LEDGE, M_CLIMB };
const EVENTS = { EV_JUMP, EV_LAND, EV_SPRING, EV_GRAB, EV_FLING, EV_SPLASH, EV_LEAP, EV_CHIME, EV_TOCK, EV_BELL, EV_POP, EV_CLIMB };
const SIM = { DT, TUNING, LEVEL, MODES, EVENTS, NS, NV, NP, GRIP, createState, copyState, step, boxHit, stringY, stringRest, poleX, poleY, gutterY, chuteY, chuteSlope, clamp };
if (typeof module !== 'undefined') module.exports = SIM;
