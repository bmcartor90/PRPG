// Drawing only. Everything here reads the state; nothing here is needed to know what happens.
(() => {
'use strict';
const T = TUNING, L = LEVEL, cv = document.getElementById('c'), g = cv.getContext('2d'), D = Math.PI / 180, A = ART;
const C = { sky0: '#2f8583', sky1: '#a9d2b0', sun: '#f1f2c8', f1: '#86bda4', f2: '#569a92', f3: '#34797b', ink: '#08222b', gouge: '#1f6164', gouge2: '#144650', lip: '#a5d391', red: '#e8431f', redD: '#7d140b', gold: '#ffc53c', goldL: '#fff0a8', goldD: '#8a4d06', pale: '#f3f1d2', shade: '#071c24' };
const img = {}; for (const k of ['hero', 'foes']) { img[k] = new Image(); img[k].src = k + '.png'; }
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, h01 = n => { const q = Math.sin(n * 127.1 + 11.7) * 43758.5453; return q - Math.floor(q); };
let W = 0, H = 0, P = 50, dpr = 1, camX = 0, camY = 6, shake = 0, vt = 0;
const lerp = (a, b, t) => a + (b - a) * t;

// ---- backdrop: three printed layers of giant bramble
let layers = [];
function bramble(c, x, y, r, a0, a1, w, col, cut, seed) {
  sd = seed; c.lineCap = 'round'; c.strokeStyle = col; c.fillStyle = col; const n = 26; let px, py;
  for (let i = 0; i <= n; i++) { const u = i / n, a = lerp(a0, a1, u), q = r * (1 + .06 * Math.sin(u * 9 + seed)), X = x + Math.cos(a) * q, Y = y + Math.sin(a) * q * .9, ww = w * (.35 + .65 * Math.sin(Math.PI * Math.min(1, u * .9 + .1))); if (i) { c.lineWidth = ww; c.beginPath(); c.moveTo(px, py); c.lineTo(X, Y); c.stroke(); } px = X; py = Y;
    if (i % 3 == 1) { const s = i % 2 ? 1 : -1, b = a + (s > 0 ? 0 : Math.PI), L2 = w * (.9 + rnd() * .7), ox = X + Math.cos(b) * ww * .4, oy = Y + Math.sin(b) * ww * .4, tx = -Math.sin(a) * w * .35, ty = Math.cos(a) * w * .35; c.beginPath(); c.moveTo(ox - tx, oy - ty); c.lineTo(ox + Math.cos(b) * L2 + tx, oy + Math.sin(b) * L2 + ty); c.lineTo(ox + tx, oy + ty); c.fill(); } }
  c.strokeStyle = cut; for (let i = 2; i < n - 1; i++) { const u = i / n, a = lerp(a0, a1, u), q = r * (1 + .06 * Math.sin(u * 9 + seed)), ww = w * (.35 + .65 * Math.sin(Math.PI * Math.min(1, u * .9 + .1))); for (let k = 0; k < 2; k++) { const o = (rnd() * .5 - .1) * ww, a2 = a + .5 * (a1 - a0) / n * (1 + rnd()); c.lineWidth = Math.max(1, w * .035); c.beginPath(); c.moveTo(x + Math.cos(a) * (q - o), y + Math.sin(a) * (q - o) * .9); c.lineTo(x + Math.cos(a2) * (q - o), y + Math.sin(a2) * (q - o) * .9); c.stroke(); } }
}
function backdrop() {
  layers = []; const hh = Math.round(H * 1.25), spec = [[.10, C.f1, '#a9d2b0', 5, .10, 31], [.24, C.f2, '#7db9a3', 5, .13, 77], [.45, C.f3, '#4b9491', 4, .17, 141]];
  for (const [par, col, cut, n, w, seed] of spec) {
    const c = document.createElement('canvas'), ww = Math.round(Math.max(W, H * 1.5) * 1.15); c.width = ww; c.height = hh; const q = c.getContext('2d'); sd = seed; const list = [];
    for (let i = 0; i < n; i++) list.push([(i + rnd() * .6) * ww / n, hh * (.72 + rnd() * .3), hh * (.32 + rnd() * .3), -Math.PI * (1.02 + rnd() * .15), Math.PI * (.05 + rnd() * .3) * (rnd() < .5 ? 0 : 1) - .1, hh * w * (.35 + rnd() * .5), Math.floor(rnd() * 1e6) + 1]);
    for (const o of list) for (const dx of [-ww, 0, ww]) bramble(q, o[0] + dx, o[1], o[2], o[3], o[4], o[5], col, cut, o[6]);
    q.fillStyle = col; q.beginPath(); q.moveTo(0, hh); for (let i = 0; i <= 60; i++) q.lineTo(i * ww / 60, hh * (.86 - .05 * Math.sin(i / 60 * 2 * Math.PI * 3 + seed) - .025 * Math.sin(i / 60 * 2 * Math.PI * 11))); q.lineTo(ww, hh); q.fill();
    layers.push({ c, par, ww });
  }
}
// ---- ground: ink shapes with gouged edges, worked out once in tiles
const inside = (x, y) => { for (let i = 1; i < L.solids.length; i++) { const b = L.solids[i]; if (x > b[0] && x < b[2] && y > b[1] && y < b[3]) return true; } for (const r of L.ramps) if (x > r[0] && x < r[2] && y > rampY(r, x, x) && y < Math.max(r[1], r[3]) + .1) return true; return false; };
const land = { fill: new Path2D(), g1: new Path2D(), g2: new Path2D(), lip: new Path2D(), thorn: new Path2D(), thornD: new Path2D() };
function carve() {
  const wob = (x, y) => (h01(Math.round(x * 4) + Math.round(y * 4) * 57) - .5) * .12;
  for (let i = 1; i < L.solids.length; i++) { const b = L.solids[i], p = land.fill; p.moveTo(b[0], b[1]); p.lineTo(b[2], b[1]);
    for (let y = b[1] + .5; y < b[3] - .3; y += .5) p.lineTo(b[2] - Math.abs(wob(b[2], y)) * (inside(b[2] + .05, y) ? 0 : 1), y); p.lineTo(b[2], b[3]);
    if (b[3] < L.floor) for (let x = b[2] - .4; x > b[0] + .3; x -= .45) p.lineTo(x, b[3] + .12 + Math.abs(wob(x, b[3])) * 3.2);
    p.lineTo(b[0], b[3]); for (let y = b[3] - .5; y > b[1] + .3; y -= .5) p.lineTo(b[0] + Math.abs(wob(b[0], y)) * (inside(b[0] - .05, y) ? 0 : 1), y); p.closePath(); }
  for (const r of L.ramps) { const m = Math.max(r[1], r[3]) + .1; land.fill.moveTo(r[0], r[1]); land.fill.lineTo(r[2], r[3]); land.fill.lineTo(r[2], m); land.fill.lineTo(r[0], m); land.fill.closePath(); }
  const cut = (p, x, y, a, l, w) => { const c = Math.cos(a), s = Math.sin(a); p.moveTo(x - s * w, y + c * w); p.lineTo(x + c * l, y + s * l); p.lineTo(x + s * w, y - c * w); p.closePath(); };
  const top = (x, y, k) => { const n = h01(x * 31 + y); cut(n > .45 ? land.g1 : land.g2, x, y + .14 + n * .1, 1.2 + n * .7 + k, .25 + n * .75, .028); if (n > .3) cut(land.g2, x + .1, y + .5 + n * .5, 1.3 + n * .5 + k, .3 + n * .7, .03);
    land.lip.moveTo(x - .13, y + .1); land.lip.lineTo(x - .02 + (n - .5) * .24, y - .05 - n * .13); land.lip.lineTo(x + .13, y + .1); };
  for (let i = 1; i < L.solids.length; i++) { const b = L.solids[i];
    for (let x = b[0] + .08; x < b[2]; x += .16) if (!inside(x, b[1] - .06)) top(x, b[1], 0);
    for (const s of [0, 1]) for (let y = b[1] + .3; y < Math.min(b[3], L.floor + 1); y += .19) { const x = b[s ? 2 : 0], o = s ? 1 : -1; if (!inside(x + o * .06, y)) { const n = h01(y * 17 + x); cut(n > .5 ? land.g1 : land.g2, x - o * (.08 + n * .06), y, (s ? Math.PI : 0) + o * (-.35 - n * .4), .2 + n * .7, .026); } }
    if (b[3] < L.floor) for (let x = b[0] + .2; x < b[2]; x += .22) { const n = h01(x * 13); cut(land.g2, x, b[3] - .02, -1.3 - n * .5, .2 + n * .5, .026); } }
  for (const r of L.ramps) { const k = (r[3] - r[1]) / (r[2] - r[0]); for (let x = r[0] + .08; x < r[2]; x += .16) top(x, rampY(r, x, x), k * .5); }
  for (let i = 1; i < L.solids.length; i++) { const b = L.solids[i]; for (let n = 0; n < (b[2] - b[0]) * (Math.min(b[3], 22) - b[1]) * .35; n++) { const x = b[0] + .6 + h01(n + i * 99) * (b[2] - b[0] - 1.2), y = b[1] + 1.6 + h01(n * 3 + i) * (b[3] - b[1] - 1.6); if (y < b[3] - .5) for (let q = 0; q < 3; q++) cut(land.g2, x + q * .1, y + q * .13, .5 + h01(n) * .6, .5 - q * .1, .022); } }
  for (const t of L.thorns) for (let x = t[0], n = 0; x < t[2]; x += .2, n++) { const y = lerp(t[1], t[3], (x - t[0]) / (t[2] - t[0])) + .08, q = h01(n * 7 + t[0]), hh = .42 + q * .38, o = (q - .5) * .3, w = .11; for (const [p, e] of [[land.thornD, .045], [land.thorn, 0]]) { p.moveTo(x - w - e, y + .05); p.lineTo(x + o, y - hh - e * 2.4); p.lineTo(x + w + e, y + .05); p.closePath(); } }
}
carve();
const HINTS = [[4.2, 12, 'J: strike. It carries you.'], [17.3, 13.5, 'Down + J: stab, bounce'], [24, 12, 'Empty hands grab'], [38.6, 10.6, 'Gold is yours: cut it'], [44.2, 11.9, 'Down + K: ride'], [76, 16.6, 'K as it charges: flip it'], [97.95, 8.6, 'Two hands cross. One swings.'], [132.2, 8.6, 'Strike when it is gold']];

// ---- sprites
const F = (name, i) => { const a = A.foe[name]; return a[clamp(i, 0, a.length - 1)]; };
const spr = (f, sc) => { const k = (sc || 1) / A.T; g.drawImage(img.foes, f[0], f[1], f[2], f[3], -f[4] * k, -f[5] * k, f[2] * k, f[3] * k); };
const ropes = []; function twine() { for (const i of [0, 1]) { const f = F('vbody', i), c = document.createElement('canvas'); c.width = 40; c.height = 192; const q = c.getContext('2d'); for (const y of [0, 128]) q.drawImage(img.foes, f[0] + f[4] - 20, f[1] + 1, 40, 128, 0, y, 40, 128); ropes[i] = c; } }
function strip(pts, gold, w, taper) {       // the twisted vine texture laid along a line; taper: thin out over the last stretch
  const step = .16; let u = 0, all = 0; if (taper) for (let i = 1; i < pts.length; i++) all += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], dx = b[0] - a[0], dy = b[1] - a[1], q = Math.hypot(dx, dy), n = Math.max(1, Math.round(q / step)), l = q / n, an = Math.atan2(dy, dx) - Math.PI / 2;
    for (let k = 0; k < n; k++) { const t = (k + .5) / n, ww = taper ? w * Math.min(1, .12 + (all - u) / taper) : w; g.save(); g.translate(a[0] + dx * t, a[1] + dy * t); g.rotate(an); g.drawImage(ropes[gold ? 1 : 0], 0, (u * A.T) % 128, 40, Math.min(60, l * A.T + 2), -ww / 2, -l / 2 - .012, ww, l + .024); g.restore(); u += l; } }
}
const curve = (a, b, bow, wig, n) => { const p = [], dx = b[0] - a[0], dy = b[1] - a[1], q = Math.hypot(dx, dy) + 1e-6; for (let i = 0; i <= n; i++) { const u = i / n, o = Math.sin(u * Math.PI) * bow + Math.sin(u * Math.PI * 2) * wig; p.push([a[0] + dx * u - dy / q * o, a[1] + dy * u + dx / q * o]); } return p; };
const at = (x, y, f, r) => { g.save(); g.translate(x, y); if (r) g.rotate(r); f(); g.restore(); };

function vineFoe(s, i) {
  const f = L.foes[i], rx = f[1], ry = f[2], dir = f[4], st = s.ms[i], t = s.mt[i], mx = s.mx[i], my = s.my[i]; let gold = st === VS.STUCK || st === VS.HELD, pts, jaw = 0, bow = .5 * Math.sin(vt * 1.3 + i), wig = .28 * Math.sin(vt * 1.9 + i);
  if (st === VS.CUT) {
    const k = Math.min(1, t * 2.5), stub = curve([rx, ry], [rx + .25 * Math.sin(vt + i), ry + dir * lerp(2.2, 1.2, k)], .2 * k, .1, 6); g.globalAlpha = 1; strip(stub, false, .3, .8);
    if (my < L.floor + 2) at(mx, my, () => { strip([[-1.6, .1], [-.7, 0]], false, .3); at(-.65, 0, () => spr(F('head_g', 1), 1)); }, t * 7 * Math.sign(s.mvx[i] || 1));
  } else {
    if (st === VS.TELL) { const u = t / T.vineTell; bow = .9 * u * -s.md[i]; wig = .5 * u; jaw = u < .4 ? 1 : u < .75 ? 2 : 3; } else if (st === VS.LUNGE) { bow = wig = 0; jaw = 4; } else if (st === VS.STUCK) { bow = 0; wig = .05 * Math.sin(vt * 40) * Math.max(0, 1 - t * 4) + (t > T.vineStuck - .3 ? .06 * Math.sin(vt * 60) : 0); }
    if (st === VS.HELD) { pts = [[rx, ry], [s.gx, s.gy]]; const e = s.th - clamp(s.om * .12, -.4, .4); for (let q = 1; q <= 4; q++) pts.push([s.gx + Math.sin(lerp(s.th, e, q / 4)) * .28 * q, s.gy + Math.cos(lerp(s.th, e, q / 4)) * .28 * q]); }
    else pts = curve([rx, ry], [mx, my], bow, wig, 14);
    let b = pts[pts.length - 1], a = pts[pts.length - 2], an = Math.atan2(b[1] - a[1], b[0] - a[0]);
    if (st === VS.TELL || st === VS.LUNGE) an = Math.atan2(s.may[i] - my, s.max[i] - mx); else if (st === VS.IDLE || st === VS.BACK) an = dir * Math.PI / 2 + Math.sin(vt * 1.1 + i) * .35;
    if (st !== VS.HELD) { pts.pop(); pts.push([b[0] - Math.cos(an) * .7, b[1] - Math.sin(an) * .7]); b = pts[pts.length - 1]; }
    if (st === VS.TELL) {                 // the tell: where it will bite, before it does
      const u = t / T.vineTell, dx = s.max[i] - rx, dy = s.may[i] - ry, q = Math.hypot(dx, dy) + 1e-6, e = Math.min(T.vineReach, q + 1), ex = rx + dx / q * e, ey = ry + dy / q * e; g.save(); g.strokeStyle = C.red; g.lineWidth = .07 + .05 * u; g.setLineDash([.28, .2]); g.lineDashOffset = -vt * 3; g.beginPath(); g.moveTo(mx, my); g.lineTo(ex, ey); g.stroke(); g.setLineDash([]); g.lineWidth = .1; g.beginPath(); g.arc(ex, ey, lerp(1.1, .42, u), 0, 7); g.stroke(); g.restore(); }
    strip(pts, gold, gold ? .34 : .3);
    if (!gold) for (let q = 2; q < pts.length - 2; q += 3) { const c = pts[q], n = pts[q + 1]; at(c[0], c[1], () => { const z = F('vthorn', 0), k = 1 / A.T, sg = q % 2 ? 1 : -1; g.scale(sg, 1); g.rotate(1.57); g.drawImage(img.foes, z[0], z[1], 24, 36, -12 * k, -44 * k, 24 * k, 36 * k); }, Math.atan2(n[1] - c[1], n[0] - c[0]) - 1.57); }
    at(b[0], b[1], () => { if (Math.cos(an) < 0) g.scale(1, -1); spr(F(gold ? 'head_g' : 'head_r', gold ? (st === VS.HELD ? 0 : 1) : jaw), 1); }, an);
  }
  at(rx, ry, () => { if (dir < 0) g.scale(1, -1); spr(F('vroot', 0), 1); });
}
function foes(s) {
  for (let i = 0; i < L.foes.length; i++) { const k = s.mk[i], x = s.mx[i], y = s.my[i], t = s.mt[i]; if (x < camX - 9 || x > camX + W / P + 9) continue;
    if (k === MK.POD) { if (s.ms[i] === 3) { const u = (t - T.podBack + .5) / .5; if (u > 0) at(x, y + .1 * Math.sin(vt * 2 + i), () => spr(F('pod', 0), Math.min(1, u) * .8)); continue; } const p = podPhase(s, i, T); at(x, y + .1 * Math.sin(vt * 2 + i), () => spr(F('pod', p === 2 ? 2 : p), p === 1 ? 1 + .06 * Math.sin(vt * 60) : 1), .12 * Math.sin(vt * 1.7 + i)); }
    else if (k === MK.VINE) vineFoe(s, i);
    else if (k === MK.HOG) { const st = s.ms[i], d = s.md[i]; if (st === HS.DEAD) { if (y < L.floor + 3) at(x, y - .5, () => { g.scale(d, 1); g.translate(0, .5); spr(F('hog_skid', 0)); }, t * 8 * Math.sign(s.mvx[i] || 1)); continue; }
      const n = st === HS.WALK ? ['hog_walk', Math.floor(((x * d / 1.1) % 1 + 1) % 1 * 6)] : st === HS.TELL ? ['hog_tell', t < .2 ? 0 : 1] : st === HS.CHARGE ? ['hog_run', Math.floor(((x * d / 1.9) % 1 + 1) % 1 * 6)] : st === HS.SKID ? ['hog_skid', 0] : ['hog_flip', Math.floor(vt * 12) % 4];
      let ox = 0, oy = 0; if (st === HS.TELL) { ox = -d * .25 * Math.min(1, t / .3) + (t > .2 ? .03 * Math.sin(vt * 70) : 0); g.strokeStyle = C.red; g.lineWidth = .09; g.globalAlpha = .9; for (let q = 0; q < 3; q++) { const X = x + d * (1.7 + q * .55 + t); g.beginPath(); g.moveTo(X, f3(i) - .95); g.lineTo(X + d * .3, f3(i) - .6); g.lineTo(X, f3(i) - .25); g.stroke(); } g.globalAlpha = 1; } if (st === HS.FLIP) oy = -Math.max(0, Math.sin(Math.min(1, t / .3) * Math.PI)) * .8;
      at(x + ox, f3(i) + oy + .03, () => { g.scale(d, 1); spr(F(n[0], n[1])); }); }
    else if (k === MK.HEART) { const p = heartPhase(s, i, T); g.save(); stems(x, y, s.ms[i] === 2); const sc = p === 3 ? Math.max(.75, 1 - t * .3) : p === 0 ? 1 + .03 * Math.sin(vt * 5) + (t > T.heartShut - .25 ? .06 * Math.sin(vt * 60) : 0) : p === 2 ? 1 + .05 * Math.sin(vt * 60) : 1.02 + .05 * Math.sin(vt * 9); if (p === 1 || p === 2) { g.globalAlpha = .35; g.fillStyle = C.goldL; g.beginPath(); g.arc(x, y, 1.45 + .12 * Math.sin(vt * 9), 0, 7); g.fill(); g.globalAlpha = 1; }
      at(x, y, () => spr(F('heart', p === 3 ? 3 : p === 0 ? 0 : p === 2 || t < .1 ? 1 : 2), sc * .98), p === 1 ? .12 * Math.sin(vt * 2) : 0); if (p !== 3) for (let q = 0; q < T.heartHp; q++) { g.fillStyle = q < s.mh[i] ? C.gold : C.shade; g.beginPath(); g.arc(x - .4 + q * .4, y - 1.65, .12, 0, 7); g.fill(); g.lineWidth = .04; g.strokeStyle = C.shade; g.stroke(); } g.restore(); }
  }
}
const f3 = i => L.foes[i][2];
let gateT = 0;
function stems(x, y, dead) { const b = L.solids[0], up = gateT * 9; for (const [ox, oy, bw] of [[3.3, -1.2, .4], [3.3, 1, -.4], [3.2, 2.8, -.6], [3, -4.5, .5]]) strip(curve([x + .4, y], [b[0] + .5 + (ox - 3) * .3, y + oy - up * (dead ? 1 : 0)], bw, .15, 8), false, .26); }
function gate() { const b = L.solids[0]; if (gateT >= 1) return; g.save(); g.beginPath(); g.rect(b[0] - 1.5, b[1], 4.5, b[3] - b[1]); g.clip(); g.translate(0, -gateT * gateT * 17); for (let q = 0; q < 4; q++) strip(curve([b[0] + .1 + q * .34, b[1] - 1], [b[0] + .25 + q * .28, b[3]], .16 * (q % 2 ? 1 : -1), .3 * (q % 2 ? 1 : -1), 26), false, .5); g.fillStyle = C.red; g.strokeStyle = C.shade; g.lineWidth = .05; for (let y = -3, n = 0; y < b[3] - .3; y += .62, n++) { const l = n % 2, x = l ? b[2] - .05 : b[0] + .05, o = l ? 1 : -1; g.beginPath(); g.moveTo(x, y - .15); g.lineTo(x + o * .5, y - .05); g.lineTo(x, y + .15); g.closePath(); g.fill(); g.stroke(); } g.restore(); }
function rails() {
  for (const b of L.bars) { const y = b[2];
    for (let q = 0; q <= 3; q++) { const x = lerp(b[0] + .4, b[1] - .4, q / 3); strip(curve([x + .3 * Math.sin(q * 5), y - 11], [x, y - .12], .3, .2, 12), false, .2); }
    g.fillStyle = C.shade; g.fillRect(b[0] - .25, y - .27, b[1] - b[0] + .5, .24); g.fillStyle = '#c9861c'; g.fillRect(b[0] - .2, y - .23, b[1] - b[0] + .4, .15); g.fillStyle = C.goldL; g.fillRect(b[0] - .2, y - .23, b[1] - b[0] + .4, .035);
    for (let x = b[0]; x <= b[1] + .01; x += T.bar) { g.fillStyle = C.shade; g.beginPath(); g.arc(x, y, .105, 0, 7); g.fill(); g.fillStyle = C.gold; g.beginPath(); g.arc(x, y, .07, 0, 7); g.fill(); } }
}
function freeVines(s) { L.vines.forEach((v, i) => { const th = s.vth[i], p = [[v[0], v[1]]], hold = s.hold === i; if (hold) { p.push([s.gx, s.gy]); const r = v[2] - s.R, e = th - clamp(s.om * .2, -.5, .5); for (let q = 1; q <= 5; q++) p.push([p[p.length - 1][0] + Math.sin(lerp(th, e, q / 5)) * r / 5, p[p.length - 1][1] + Math.cos(lerp(th, e, q / 5)) * r / 5]); } else for (let q = 1; q <= 12; q++) { const a = th + .05 * Math.sin(vt * 1.2 + q * .4); p.push([p[q - 1][0] + Math.sin(a) * v[2] / 12, p[q - 1][1] + Math.cos(a) * v[2] / 12]); } strip(p, true, .26, 1.1); }); }

// ---- her
const pose = { k: 'idle', i: 0, x: 0, y: 0, rot: 0, px: 0, py: 0, sa: 62, item: true, sq: 1 }; let lastD = 1;
const HK = 338 / 189;
function choose(s) {
  const p = pose, d = s.d, sw = s.swap ? 'n' : 'f', sh = s.swap ? 'f' : 'n', sp = Math.abs(s.vx), ph = q => Math.floor(((s.dist / q) % 1) * 10), fr = free(s); p.rot = 0; p.sa = 62; p.x = s.x; p.y = s.y; p.px = s.x; p.py = s.y; p.i = 0;
  const grip = s.sword ? sh : s.shield === 1 ? sw : 'n', slope = Math.abs(s.slope) * T.halfW; const G = s.st === ST.GROUND;
  if (G || s.st === ST.RIDE && s.coy > 0) p.y += slope;
  if (s.st === ST.SWING || s.st === ST.CROSS) {
    p.px = s.gx; p.py = s.gy; p.x = s.gx; p.y = s.gy + HK; const deg = s.th / D * d;
    if (s.atk === ATK.HANGCUT) { p.k = 'hangcut_' + sh; const u = s.at; p.i = u < .05 ? 0 : u < .1 ? 1 : u < .17 ? 2 : 3; p.sa = [215, 160, 88, 40][p.i]; p.rot = -s.th; return; }
    if (s.st === ST.CROSS && fr > 1) { const l = L.bars[s.line], B = T.bar, u = ((d * (s.hx - (d > 0 ? l[0] : l[1]))) / (2 * B) % 1 + 1) % 1, f = Math.round(u * 24); p.k = 'crossing'; p.i = f % 24; p.x = s.hx + d * (f / 24 - u) * 2 * B; p.px = p.x; return; }
    p.k = s.st === ST.SWING && fr > 1 ? 'vineswing' : 'grab_' + (grip === 'n' ? 'near' : 'far'); p.i = clamp(Math.round(deg / 10) + 7, 0, 14); p.rot = -(deg - (p.i - 7) * 10) * D * d; p.sa = 12 + deg * .2; return;
  }
  if (s.st === ST.LEDGE) { p.k = 'hang'; p.i = s.t > .1 ? 0 : 1; p.x = s.lx + d * .06; p.y = s.ly + T.reach; return; }
  if (s.st === ST.PULL) { p.k = 'pullup'; p.i = Math.min(10, Math.floor(s.t / (fr > 1 ? T.pull2 : T.pull1) * 11)); p.x = s.lx + d * .06; p.y = s.ly + T.reach; p.sa = 80; return; }
  if (s.st === ST.HURT || s.st === ST.DEAD) { p.k = 'hurt'; p.sa = 20; if (s.st === ST.DEAD) { p.rot = -d * s.t * 5; p.py = s.y - .9; } return; }
  if (s.st === ST.WALL) { p.k = 'wallslide'; p.i = Math.floor(vt * 12) % 4; p.sa = 20; return; }
  if (s.atk === ATK.STAB) { p.k = 'stab_' + sw; p.i = Math.floor(vt * 20) % 2; p.sa = 3; return; }
  if (s.st === ST.RIDE) { const a = s.coy <= 0; p.k = a ? 'rideair' : 'ride'; p.i = a ? 0 : 1 + Math.round(Math.sin(vt * 5)); p.y -= .15; p.sa = 100; p.rot = a ? clamp(s.vy * .02, -.3, .3) * d : Math.atan(s.slope); return; }
  const move = G && sp > 3, air = !G;
  if (s.atk === ATK.SLASH) {
    const fresh = s.delay > 0, u = s.at - s.delay, w = T.slashWind; let j = u < 0 ? (s.at < s.delay * .5 ? 0 : 1) : u < w ? (fresh ? 2 : u < w / 2 ? 0 : 1) : u < w + .035 ? 2 : u < w + .08 ? 3 : u < T.slashEnd + .03 ? 4 : 5; p.sa = (fresh ? [-62, -80, 150, 98, 48, 18] : [212, 222, 150, 98, 48, 18])[j];
    if (move) { if (fresh && j < 2) { p.k = 'sp_sw_' + sw + '0'; p.sa = -62; } else { p.k = 'rc_' + sw + [0, 0, 1, 2, 3, 3][j]; } p.i = ph(2.9); }
    else if (air) { p.k = (fresh ? 'acut_' : 'aslash_') + sw; p.i = j; } else { p.k = 'slash_' + sw; p.i = j; }
    return;
  }
  const ov = s.drawS > 0 ? ['sw', sw, s.drawS > .12 ? 0 : 1] : s.drawH > 0 ? ['sh', sh, s.drawH > .12 ? 0 : 1] : s.stowS > 0 ? ['sw', sw, s.stowS > T.stowTime / 2 ? 1 : 0] : s.stowH > 0 ? ['sh', sh, s.stowH > T.stowTime / 2 ? 1 : 0] : null;
  if (ov && !s.low && s.flip <= 0) { p.k = (move ? 'sp_' : air ? 'ai_' : 'st_') + ov[0] + '_' + ov[1] + ov[2]; p.i = move ? ph(2.9) : 0; if (ov[0] === 'sw') p.sa = ov[2] ? 95 : -62; return; }
  if (s.atk === ATK.BASH || guarding(s)) { if (s.low) { } else if (move) { p.k = 'sp_sh_' + sh + '1'; p.i = ph(sp > 6 ? 2.9 : 1.9); return; } else if (air) { p.k = 'ai_sh_' + sh + '1'; return; } else { p.k = s.atk ? 'bash_' + sh : 'guard_' + sh; p.i = s.atk ? (s.at < .04 ? 0 : s.at < .16 ? 1 : 2) : 0; return; } }
  if (G || s.st === ST.WIN) {
    if (s.low) { if (sp > 3) { p.k = 'slide'; p.sa = 60; } else if (sp > .3 || solidAt(s, L, s.x - .24, s.y - 1.3, s.x + .24, s.y - .2) >= 0) { p.k = 'crawl'; p.i = Math.floor((s.dist / .58 % 1) * 6); p.sa = 85; } else { p.k = 'crouch'; p.i = 1; } return; }
    if (sp > 6) { p.k = 'sprint'; p.i = ph(2.9); p.sa = 70; } else if (sp > .5) { p.k = 'run'; p.i = Math.floor((s.dist / 1.82 % 1) * 8); p.sa = 60; } else { p.k = 'idle'; p.i = Math.floor(vt * 4) % 6; p.sa = 58; }
    return;
  }
  if (s.flip > 0) { p.k = 'flip'; p.i = clamp(Math.floor((1 - s.flip / .43) * 8), 0, 7); p.sa = 100 - p.i * 45; return; }
  if (s.lock > -.14) { p.k = 'wallleap'; p.i = clamp(Math.floor((T.leapLock - s.lock) / .29 * 4), 0, 3); p.sa = 40; return; }
  if (s.vy < -3) { p.k = 'rise'; p.i = s.vy < -9 ? 0 : 1; p.sa = 70; } else if (s.vy < 5) { p.k = 'jump'; p.i = s.vy < 1.5 ? 2 : 3; p.sa = 82; } else { p.k = 'fall'; p.i = Math.floor(vt * 14) % 4; p.sa = 95; }
}
function her(s, ghost) {
  const p = pose, k = 1 / A.T, f = A.hero[p.k][clamp(p.i, 0, A.hero[p.k].length - 1)], swNear = s.swap, hN = [f[6] * k, f[7] * k], hF = [f[8] * k, f[9] * k];
  if (s.inv > 0 && s.st !== ST.HURT && s.inv < T.mercy - .05 && s.hp < T.hp && Math.floor(vt * 14) % 2 && s.atk === 0) g.globalAlpha = .45;
  g.save(); if (p.rot) { g.translate(p.px, p.py); g.rotate(p.rot); g.translate(-p.px, -p.py); } g.translate(p.x, p.y); g.scale(s.d, 1);
  const body = () => g.drawImage(img.hero, f[0], f[1], f[2], f[3], -f[4] * k, -f[5] * k, f[2] * k, f[3] * k), ln = f[12] * D, R = (x, y) => [f[10] * k + (x * Math.cos(ln) - y * Math.sin(ln)) / 189, f[11] * k + (x * Math.sin(ln) + y * Math.cos(ln)) / 189];
  const blade = (h, a) => at(h[0], h[1], () => spr(F('sword', 0), 1.05), -a * D), disc = (h, sx) => at(h[0], h[1], () => { g.scale(sx || 1, 1); spr(F('shield', 0), 1); });
  // the sword is at her hip and the shield on her back until a hand has reached them
  const reachS = /sw_.0$/.test(p.k) || p.k.startsWith('acut') && p.i < 2, reachH = /sh_.0$/.test(p.k), inS = s.sword && !reachS || /sw_.1$/.test(p.k), inH = s.shield === 1 && !reachH || /sh_.1$/.test(p.k);
  if (!inS) { const h = R(10, -8); at(h[0], h[1], () => spr(F('sword', 0), .95), (p.k === 'slide' ? 88 : clamp(62 + f[12], 40, 92)) * D); } if (!inH && s.shield !== 2) { const b = R(-24, -46); at(b[0], b[1], () => { g.scale(.8, 1); spr(F('shield', 0), .92); }, ln); }
  if (s.shield === 2 && s.st === ST.RIDE) at(0, .035, () => { g.scale(1.45, .24); g.rotate(1.57); spr(F('shield', 0), 1); });
  if (inS && !swNear) blade(hF, p.sa); if (inH && swNear) { const front = p.k.startsWith('guard') || p.k.startsWith('bash') || /sh_f1/.test(p.k); if (!front) disc(hF); }
  body();
  if (inH && swNear && (p.k.startsWith('guard') || p.k.startsWith('bash') || /sh_f1/.test(p.k))) disc(hF);
  if (inS && swNear) { blade(hN, p.sa); g.save(); g.beginPath(); g.arc(hN[0], hN[1], .05, 0, 7); g.clip(); body(); g.restore(); }
  if (inH && !swNear) disc([hN[0] + .02, hN[1]]);
  g.restore(); g.globalAlpha = 1;
  // the cut itself, printed as one gold sweep
  const u = s.at - s.delay; if ((s.atk === ATK.SLASH || s.atk === ATK.HANGCUT) && u > .035 && u < .25) {
    const q = (u - .035) / .215, r = T.slashReach + (s.swap ? 0 : T.frontReach), head = lerp(-2.0, 1.05, Math.min(1, q * 2)), tail = lerp(-2.3, .95, q * q), th = .62 * (1 - q * .75);
    at(s.x, s.y - .95, () => { g.scale(s.d, 1); for (const [c, o, z] of [[C.shade, .05, 1.22], [C.gold, 0, 1], [C.goldL, -.03, .5]]) { g.fillStyle = c; g.beginPath(); for (let i = 0; i <= 18; i++) { const n = lerp(tail, head, i / 18); g.lineTo(Math.cos(n) * (r + o), Math.sin(n) * (r + o) * .88); } for (let i = 18; i >= 0; i--) { const k = i / 18, n = lerp(tail, head, k), w = th * z * Math.sin(Math.PI * Math.pow(k, 1.7)); g.lineTo(Math.cos(n) * (r + o - w), Math.sin(n) * (r + o - w) * .88); } g.fill(); } }); }
  if (s.atk === ATK.STAB) { g.fillStyle = C.gold; for (const o of [-.16, .16]) { g.beginPath(); g.moveTo(s.x + o - .05, s.y - 1.85); g.lineTo(s.x + o, s.y - 3.6); g.lineTo(s.x + o + .05, s.y - 1.85); g.fill(); } }
}
// ---- paper scraps, trail, camera
let bits = [], trail = [];
function spray(x, y, n, col, v, up) { for (let i = 0; i < n; i++) { const a = rnd() * 6.28, q = v * (.3 + rnd()); bits.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q - (up || 0), r: .06 + rnd() * .12, a: rnd() * 6, w: (rnd() - .5) * 18, l: 0, m: .35 + rnd() * .4, c: col }); } if (bits.length > 220) bits.splice(0, bits.length - 220); }
function after(s) {                        // once per simulation step: turn its event bits into paper
  const e = s.ev, x = s.ex, y = s.ey; if (e & (EV.HIT | EV.CUT)) { spray(x, y, 14, C.gold, 9, 2); shake = .12; } if (e & (EV.PARRY | EV.SHIELDBOUNCE | EV.BELLY | EV.POGO | EV.SOFT)) { spray(x, y, 10, C.goldL, 7, 1); shake = .12; } if (e & (EV.CLANG | EV.BLOCK)) { spray(x, y, 9, C.pale, 7, 1); shake = .1; } if (e & (EV.HURT | EV.DEAD)) { spray(x, y, 18, C.red, 8, 2); shake = .28; } if (e & EV.HEART) { spray(x, y, 26, C.gold, 12, 3); shake = .3; } if (e & EV.GATE) for (let i = 0; i < 8; i++) spray(142, i, 8, i % 2 ? C.gold : C.lip, 9, 0);
  if (e & (EV.JUMP | EV.LAND | EV.LEAP | EV.AIRJUMP | EV.RAMP | EV.RIDE)) spray(x, y, 6, C.lip, 3, 1); if (s.st === ST.RIDE && s.coy > 0 && s.tick % 2 === 0) spray(s.x - s.d * .4, s.y, 1, s.tick % 4 ? C.lip : C.gold, 3, 2); if (s.st === ST.WALL && s.tick % 4 === 0) spray(s.x + s.d * .24, s.y - .8, 1, C.lip, 2, 1);
  if (s.st === ST.GROUND && Math.abs(s.vx) > 8 && s.tick % 9 === 0) spray(s.x - s.d * .2, s.y, 1, C.lip, 2, 1.5);
  trail.push([s.x, s.y - .85, s.flow + (s.atk ? 2 : 0) + (Math.abs(s.vx) > 11 ? 2 : 0)]); if (trail.length > 20) trail.shift();
}
function snap(s) { camX = s.x - W / P * .38; camY = s.y - H / P * .62; bits = []; trail = []; gateT = s.gate ? 1 : 0; }
function camera(s, dt) {
  const vw = W / P, vh = H / P, nar = vw < 14, tx = s.x - vw * (nar ? .36 : .42) + s.d * vw * (nar ? .04 : .06) + clamp(s.vx * .16, -2, 2), ty = s.y - vh * .62 + clamp(s.vy * .05, -.6, 1.2), kx = 1 - Math.pow(.0015, dt), ky = 1 - Math.pow(.004, dt);
  if (Math.abs(tx - camX) > 22) snap(s); camX += (clamp(tx, -4, 156 - vw) - camX) * kx; camY += (Math.min(ty, 21.5 - vh) - camY) * ky;
}
function draw(s, dt, mode) {
  vt += dt; camera(s, dt || 1e-6); if (s.gate && gateT < 1) gateT = Math.min(1, gateT + dt * 1.1); if (!s.gate) gateT = 0; shake = Math.max(0, shake - dt * .9);
  g.setTransform(1, 0, 0, 1, 0, 0); const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, C.sky0); sky.addColorStop(.75, C.sky1); g.fillStyle = sky; g.fillRect(0, 0, W, H);
  const sr = H * .24, sx = W * .66 - camX * P * .012, sy = H * .4 - camY * P * .02; g.fillStyle = C.sun; g.beginPath(); g.arc(sx, sy, sr, 0, 7); g.fill(); g.strokeStyle = C.sun; g.lineWidth = Math.max(1, H * .004); for (let q = 1; q < 5; q++) { g.globalAlpha = .5 - q * .1; g.beginPath(); g.arc(sx, sy, sr * (1 + q * .13), 0, 7); g.stroke(); } g.globalAlpha = 1;
  for (const l of layers) { const o = ((camX * P * l.par) % l.ww + l.ww) % l.ww, y = -H * .12 - (camY - 4) * P * l.par * .35, yy = clamp(y, -H * .25, H * .1); g.drawImage(l.c, Math.round(-o), yy); g.drawImage(l.c, Math.round(l.ww - o), yy); }
  const qx = calm ? 0 : shake * Math.sin(vt * 90) * .6, qy = calm ? 0 : shake * Math.cos(vt * 77) * .6; g.setTransform(P, 0, 0, P, (-camX + qx) * P, (-camY + qy) * P);
  freeVines(s); rails(); gate(); foes(s);
  g.fillStyle = C.redD; g.fill(land.thornD); g.fillStyle = C.red; g.fill(land.thorn);
  g.fillStyle = C.ink; g.fill(land.fill); g.fillStyle = C.gouge2; g.fill(land.g2); g.fillStyle = C.gouge; g.fill(land.g1); g.fillStyle = C.lip; g.fill(land.lip);
  g.font = '700 .42px Rockwell,"Roboto Slab","Bookman Old Style",Georgia,serif'; g.textBaseline = 'middle';
  g.save(); g.scale(.05, .05); g.font = '700 8.6px Rockwell,"Roboto Slab","Bookman Old Style",Georgia,serif'; for (const h0 of HINTS) { const h = W / dpr < 760 ? [h0[0], h0[1], h0[2].replace('Down + J', 'Down + Sword').replace('Down + K', 'Down + Shield').replace(/^J:/, 'Sword:').replace(/^K /, 'Shield ')] : h0; const x = (h[0] + .2) * 20, y = (h[1] + .85) * 20; if (h[0] > camX - 9 && h[0] < camX + W / P + 1) { const w = g.measureText(h[2]).width; g.fillStyle = C.ink; g.fillRect(x - 5, y - 7, w + 10, 14); g.fillStyle = C.goldL; g.fillText(h[2], x, y); } } g.restore();
  L.checks.forEach((c, i) => { if (!i) return; const on = s.cp >= i; at(c[0], c[1], () => { g.fillStyle = C.shade; g.fillRect(-.06, -1.5, .12, 1.55); const w = on ? 1 : .35; g.fillStyle = on ? C.gold : C.f3; g.strokeStyle = C.shade; g.lineWidth = .05; g.beginPath(); g.moveTo(.05, -1.5); g.quadraticCurveTo(.45 * w, -1.62 + .08 * Math.sin(vt * 5 + i), .9 * w, -1.28); g.quadraticCurveTo(.4 * w, -1.25, .05, -1.02); g.closePath(); g.fill(); g.stroke(); }); });
  at(L.goal, 8.6, () => { g.fillStyle = C.shade; g.fillRect(-.09, -3.6, .18, 3.65); g.fillStyle = C.gold; g.strokeStyle = C.shade; g.lineWidth = .07; g.beginPath(); g.moveTo(.08, -3.6); g.quadraticCurveTo(1, -3.9 + .12 * Math.sin(vt * 4), 2.1, -3.2 + .1 * Math.sin(vt * 4 + 1)); g.lineTo(1.6, -2.85); g.lineTo(2.1, -2.4 + .1 * Math.sin(vt * 4 + 1)); g.quadraticCurveTo(1, -2.7 + .12 * Math.sin(vt * 4), .08, -2.5); g.closePath(); g.fill(); g.stroke(); });
  if (trail.length > 2) { g.lineCap = 'round'; for (let i = 1; i < trail.length; i++) { const a = trail[i - 1], b = trail[i], u = i / trail.length, w = u * u * .055 * b[2]; if (w < .01 || Math.abs(a[0] - b[0]) > 2) continue; g.strokeStyle = C.gold; g.globalAlpha = .75 * u; g.lineWidth = w; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); } g.globalAlpha = 1; }
  choose(s); her(s);
  for (const b of bits) { b.l += dt; b.vy += 16 * dt; b.vx *= 1 - 2 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.w * dt; const q = b.r * (1 - b.l / b.m); if (q <= 0) continue; const c = Math.cos(b.a), n = Math.sin(b.a); g.fillStyle = b.c; g.beginPath(); g.moveTo(b.x + c * q * 1.6, b.y + n * q * 1.6); g.lineTo(b.x - n * q * .7, b.y + c * q * .7); g.lineTo(b.x - c * q * 1.6, b.y - n * q * 1.6); g.lineTo(b.x + n * q * .7, b.y - c * q * .7); g.fill(); } bits = bits.filter(b => b.l < b.m);
  hud(s, mode);
}
const FONT = 'Rockwell,"Roboto Slab","Bookman Old Style",Georgia,serif';
function hud(s, mode) {
  const u = dpr * (W / dpr < 600 ? .85 : 1); g.setTransform(u, 0, 0, u, 0, 0); const w = W / u, hh = H / u; g.textBaseline = 'middle';
  for (let i = 0; i < T.hp; i++) { const x = 28 + i * 30, y = 28; g.save(); g.translate(x, y); for (let q = 0; q < 5; q++) { g.rotate(6.283 / 5); g.fillStyle = C.shade; g.beginPath(); g.ellipse(0, -7, 6.5, 8.5, 0, 0, 7); g.fill(); } if (i < s.hp) { for (let q = 0; q < 5; q++) { g.rotate(6.283 / 5); g.fillStyle = C.pale; g.beginPath(); g.ellipse(0, -7, 4.6, 6.6, 0, 0, 7); g.fill(); } g.fillStyle = C.gold; g.beginPath(); g.arc(0, 0, 4, 0, 7); g.fill(); } g.restore(); }
  for (let i = 0; i < T.flowMax; i++) { const x = 20 + i * 15, y = 56, on = i < s.flow; g.fillStyle = C.shade; g.beginPath(); g.moveTo(x, y - 9); g.lineTo(x + 7.5, y); g.lineTo(x, y + 9); g.lineTo(x - 7.5, y); g.fill(); if (on) { g.fillStyle = C.gold; g.beginPath(); g.moveTo(x, y - 6); g.lineTo(x + 5, y); g.lineTo(x, y + 6); g.lineTo(x - 5, y); g.fill(); } }
  g.textAlign = 'right'; g.font = '700 22px ' + FONT; const say = (t, x, y) => { g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = C.shade; g.strokeText(t, x, y); g.fillStyle = C.pale; g.fillText(t, x, y); }; say(s.time.toFixed(1) + ' s', w - 16, 28); if (s.chain > 1) { g.textAlign = 'left'; say('x' + s.chain, 144, 56); }
  if (mode === 'attract') { const small = w < 560; g.textAlign = 'left'; const y = hh * .1 + 62; g.font = '700 ' + (small ? 40 : 64) + 'px ' + FONT; say('Briar', 20, y); g.font = '700 ' + (small ? 17 : 21) + 'px ' + FONT; say('Fighting is moving.', 22, y + (small ? 32 : 46)); if (vt % 1.4 < 1) say(small ? 'Tap to play' : 'Press any key to play', 22, y + (small ? 56 : 74)); }
  if (s.st === ST.WIN && s.t > .5) { const small = w < 560, bw = small ? w - 32 : 430, x = (w - bw) / 2, y = hh * .2; g.fillStyle = C.shade; g.fillRect(x, y, bw, 158); g.textAlign = 'left'; g.fillStyle = C.gold; g.font = '700 32px ' + FONT; g.fillText('Through the hedge', x + 22, y + 36); g.fillStyle = C.pale; g.font = '700 19px ' + FONT; g.fillText(s.time.toFixed(2) + ' seconds', x + 22, y + 74); g.fillText('Longest chain ' + s.best + ', deaths ' + s.deaths, x + 22, y + 100); if (mode !== 'attract') g.fillText(small ? 'Tap Jump to run it again' : 'Press R to run it again', x + 22, y + 130); }
}
function size() { const r = cv.getBoundingClientRect(); dpr = Math.min(2, devicePixelRatio || 1); W = cv.width = Math.max(1, Math.round(r.width * dpr)); H = cv.height = Math.max(1, Math.round(r.height * dpr)); P = Math.max(H / 11, W / 19); if (W / P < 9.5) P = W / 9.5; backdrop(); snap(s); }

// ---- running it
let s = makeState(L, T), I = makeInput(), bot = makeBot(0), laps = 0, attract = true, acc = 0, last = 0; const K = {}, held = makeInput();
function restart(a) { s = makeState(L, T); bot = makeBot(0); attract = a; snap(s); chips(true); }
function once() { if (attract) { botInput(bot, s, L, API, I); if (s.st === ST.WIN && s.t > 3.5) { laps++; restart(true); bot.swap = laps % 2; } } else { for (const k in held) I[k] = !!(held[k] || K[k]); } step(s, I, T, L); after(s); if (!attract) { K.qs = K.qh = K.sp = false; if (s.st === ST.WIN && s.t > 1.2 && I.u) { restart(false); } } }
const KEY = { arrowleft: 'l', a: 'l', arrowright: 'r', d: 'r', arrowup: 'u', w: 'u', ' ': 'u', arrowdown: 'dn', s: 'dn', j: 'sw', x: 'sw', k: 'sh', c: 'sh' }, TAP = { u: 'qs', i: 'qh', o: 'sp' };
function take() { if (attract) { restart(false); cv.focus({ preventScroll: true }); return true; } return false; }
addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey || e.key === 'Tab') return; const k = e.key.toLowerCase(); if (e.target.tagName === 'BUTTON' && (k === ' ' || k === 'enter')) return; if (KEY[k] || TAP[k] || k === 'r') e.preventDefault(); if (e.repeat) return; if (k === 'r') { restart(false); return; } take(); if (KEY[k]) held[KEY[k]] = true; if (TAP[k]) K[TAP[k]] = true; });
addEventListener('keyup', e => { const k = KEY[e.key.toLowerCase()]; if (k) held[k] = false; }); addEventListener('blur', () => { for (const k in held) held[k] = false; });
cv.addEventListener('pointerdown', take);
for (const b of document.querySelectorAll('[data-k]')) { const k = b.dataset.k, off = () => { held[k] = false; b.classList.remove('on'); }; b.addEventListener('pointerdown', e => { e.preventDefault(); take(); held[k] = true; b.classList.add('on'); try { b.setPointerCapture(e.pointerId); } catch (_) { } }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, off); b.addEventListener('contextmenu', e => e.preventDefault()); }
const hb = document.getElementById('hb'), hf = document.getElementById('hf'); hb.onclick = () => { take(); K[s.swap ? 'qs' : 'qh'] = true; }; hf.onclick = () => { take(); K[s.swap ? 'qh' : 'qs'] = true; }; document.getElementById('bswap').onclick = () => { take(); K.sp = true; };
let chipKey = -1; function chips(force) { const k = s.sword + s.shield * 2 + (s.swap ? 8 : 0); if (k === chipKey && !force) return; chipKey = k; for (const [b, sword, nm] of [[hb, s.swap, 'Back hand'], [hf, !s.swap, 'Front hand']]) { const v = sword ? s.sword : s.shield, q = b.querySelector('canvas').getContext('2d'), f = F(sword ? 'sword' : 'shield', 0); b.classList.toggle('full', v === 1); b.querySelector('b').textContent = v === 1 ? (sword ? 'Sword' : 'Shield') : v === 2 ? 'Riding' : 'Empty'; b.querySelector('small').textContent = nm; q.clearRect(0, 0, 68, 80); if (!img.foes.complete) continue; q.globalAlpha = v ? 1 : .3; const z = Math.min(64 / f[2], 76 / f[3]); q.drawImage(img.foes, f[0], f[1], f[2], f[3], 34 - f[2] * z / 2, 40 - f[3] * z / 2, f[2] * z, f[3] * z); } }
function frame(ms) { const now = ms / 1000, dt = Math.min(.1, now - last || 0); last = now; acc += dt; let n = 0; while (acc >= DT && n++ < 6) { once(); acc -= DT; } if (n > 6) acc = 0; draw(s, dt, attract ? 'attract' : 'play'); chips(); requestAnimationFrame(frame); }
Promise.all(Object.values(img).map(i => i.decode())).then(() => { twine(); size(); new ResizeObserver(size).observe(cv); chips(true); window.BR = { once, draw, restart, held, K, get s() { return s; }, get pose() { return pose; }, get scr() { return [(s.x - camX) * P, (s.y - 1 - camY) * P, P]; }, run(n) { for (let i = 0; i < n; i++) { once(); if (i % 2) draw(s, 1 / 30, attract ? 'attract' : 'play'); } chips(); } }; if (!window.HOLD) requestAnimationFrame(frame); });
})();
