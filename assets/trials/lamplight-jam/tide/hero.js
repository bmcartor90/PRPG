/* The hero, drawn as joints every frame. She only reads the state; the braid and pose blending are drawing. */
const HERO = (() => {
  const TH = 0.41, SH = 0.41, UA = 0.325, FA = 0.325, TO = 0.46, AN = 0.075, INK = '#16202b';
  const C = { red: '#a92f2b', redL: '#e4512f', redH: '#ff8a4f', ind: '#24304f', indL: '#3c5180', wrap: '#b9a88c', wrapL: '#efe2c2', skin: '#9a5638', skinL: '#cf8552', skinH: '#f0b27a', boot: '#33261f', bootL: '#6a4a33', sash: '#b67a1e', sashL: '#f3bf4a', hair: '#151724', hairL: '#39406a' };
  const F = { red: '#7c2430', redL: '#a83632', ind: '#1a233c', indL: '#28365a', wrap: '#87806f', wrapL: '#b5aa90', skin: '#6f3f2f', skinL: '#97593c', boot: '#221a18', bootL: '#433026' };
  const cl = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t, sin = Math.sin, cos = Math.cos, PI = Math.PI;
  const P0 = () => ({ hx: 0, hy: -0.86, lean: 0, head: 0, nx: -0.1, ny: -AN, np: 0, fx: 0.12, fy: -AN, fp: 0, ax: -0.12, ay: -0.78, bx: 0.17, by: -0.8, rot: 0, nb: 1, fb: 1, flare: 0 });
  const V = { p: P0(), from: P0(), w: 1, kind: '', ph: 0, ox: 0, oy: 0, lx: 0, ly: 0, spin: 0, spinV: 0, last: -1, hitT: 0, stomp: 0, braid: [], init: false, eye: 0, hang: 0, gx: 0, gy: 0 };
  function ik(ax, ay, tx, ty, l1, l2, bend) {
    let dx = tx - ax, dy = ty - ay, d = Math.hypot(dx, dy) || 1e-6; const m = (l1 + l2) * 0.998; if (d > m) { tx = ax + dx / d * m; ty = ay + dy / d * m; d = m; }
    d = Math.max(d, 0.06); const b = Math.atan2(ty - ay, tx - ax), c = Math.acos(cl((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)); return [ax + l1 * cos(b + bend * c), ay + l1 * sin(b + bend * c), tx, ty];
  }
  function gait(q, A, st, lift) {                   // planted foot moves back exactly as fast as she moves on
    q -= Math.floor(q); if (q < st) { const t = q / st; return [A * (1 - 2 * t), -AN - Math.max(0, t - 0.75) * 0.16, t < 0.2 ? 0.25 * (1 - t / 0.2) : -0.9 * Math.max(0, (t - 0.65) / 0.35)]; }
    const t = (q - st) / (1 - st), e = t * t * (3 - 2 * t); return [-A + 2 * A * e, -AN - 0.05 * (1 - t) - lift * Math.pow(sin(PI * Math.min(1, t * 1.1)), 0.85) * (1 - 0.35 * t), -1.05 + 1.3 * t];
  }
  function pose(s, L, surf, time) {
    const M = SIM.MODES, p = P0(), f = s.face, sp = Math.abs(s.vx); let k = 'air'; const w = (x, y) => [(x - s.x) * f, y - s.y];
    if (s.mode === M.M_GROUND || s.mode === M.M_STRING || (s.mode === M.M_GUTTER && !(s.slope > 0.14 && sp > 4))) {
      const ld = s.mode === M.M_STRING ? s.load : 0;
      if (sp > 0.8) {
        k = 'run'; const r = cl(sp / 9.6, 0, 1.4), cyc = mix(1.15, 2.95, Math.min(1, r)), st = mix(0.6, 0.31, Math.min(1, r)), A = cyc * st / 2; V.cyc = cyc;
        const a = gait(V.ph, A, st, mix(0.12, 0.46, r)), b = gait(V.ph + 0.5, A, st, mix(0.12, 0.46, r)), c = cos(2 * PI * V.ph), run = Math.min(1, r);
        p.hy = -0.84 + 0.05 * run + 0.045 * run * cos(4 * PI * V.ph - 0.5) + ld * 0.24; p.lean = 0.06 + 0.32 * run + ld * 0.2; [p.nx, p.ny, p.np] = a; [p.fx, p.fy, p.fp] = b;
        p.ax = 0.10 * run - (0.16 + 0.22 * run) * c; p.ay = -0.80 - 0.12 * run - 0.16 * run * Math.max(0, -c); p.bx = 0.16 * run + 0.06 + (0.16 + 0.22 * run) * c; p.by = -0.82 - 0.12 * run - 0.16 * run * Math.max(0, c); p.flare = run;
      } else {
        k = 'stand'; const b = sin(time * 2.4) * 0.008; p.hy = -0.86 + b + ld * 0.36; p.lean = 0.03 + ld * 0.55; p.ay += b + ld * 0.12; p.by += b + ld * 0.05; p.hx = -ld * 0.06; p.nx = -0.13 - ld * 0.08; p.fx = 0.14 + ld * 0.08; p.head = ld * -0.3;
        if (s.mode === M.M_STRING) { p.ax = -0.36 - ld * 0.06; p.ay = -1.06 - s.vy * 0.016; p.bx = 0.42; p.by = -1.1 - s.vy * 0.016; }
      }
      p.ny += surf(s.x + p.nx * f) - s.y; p.fy += surf(s.x + p.fx * f) - s.y; const a = Math.atan(s.slope) * f; p.np -= a; p.fp -= a;
      if (V.hitT > 0) { const q = V.hitT / 0.16; p.hy += 0.3 * q; p.lean += 0.35 * q; p.ax -= 0.1 * q; }
    } else if (s.mode === M.M_CHUTE || s.mode === M.M_GUTTER) {
      k = 'surf'; const a = Math.atan(s.slope) * f, j = sin(time * 31) * 0.008, R = (x, y) => [x * cos(a) - y * sin(a), x * sin(a) + y * cos(a)];
      [p.hx, p.hy] = R(-0.16, -0.52 + j); p.lean = -a + 0.12; [p.nx, p.ny] = R(-0.36, -AN); [p.fx, p.fy] = R(0.30, -AN); p.np = -a - 0.05; p.fp = -a + 0.05; [p.ax, p.ay] = R(-0.66, -0.42 + j * 3); [p.bx, p.by] = R(0.42, -0.98 - j * 3); p.flare = 1.3; p.head = 0.1;
    } else if (s.mode === M.M_HANG || s.mode === M.M_VINE || s.mode === M.M_POLE) {
      const A = s.bodyA * f, up = s.mode === M.M_HANG; k = up ? 'cross' : 'swing'; const [gx, gy] = w(s.hx, s.hy), D = up ? 1.05 : 1.03, vel = (s.mode === M.M_VINE ? s.om * f * 0.16 : s.bodyW * f * 0.10), g = A + cl(-vel, -0.7, 0.7);
      p.hx = gx + sin(A) * D - 0.02; p.hy = gy + cos(A) * D; p.lean = -A * 0.92; const tuck = s.mode === M.M_POLE ? s.load * 0.35 : cl(A, 0, 1) * 0.25, tr = cl(-A, 0, 1);
      const leg = (o, l) => [p.hx + sin(g + o) * l, p.hy + cos(g + o) * l]; [p.nx, p.ny] = leg(-0.22 - tr * 0.15, 0.72 - tuck * 0.35); [p.fx, p.fy] = leg(0.18 + tuck * 0.7, 0.66 - tuck * 0.5); p.np = -0.75 + A; p.fp = -0.6 + A; p.head = 0.18;
      if (up) {                                     // hand over hand: a hand stays put on the line until its turn
        const st = 0.72, q = V.cr / st, hold = c => { const d = ((q - c) % 2 + 3) % 2 - 1; if (Math.abs(d) < 0.55) return [-d * st, 0]; const t = ((d + 2) % 2 - 0.55) / 0.9, e = t * t * (3 - 2 * t); return [(-0.55 + 1.1 * e) * st, sin(PI * t) * 0.2]; };
        const moving = Math.abs(s.vx) > 0.5, a = moving ? hold(0) : [-0.12, 0], b = moving ? hold(1) : [0.16, 0];
        const Y = x => surf(s.hx + x * f) - s.hy; p.ax = gx + a[0] * 0.62; p.ay = gy + a[1] + Y(a[0] * 0.62); p.bx = gx + b[0] * 0.62; p.by = gy + b[1] + Y(b[0] * 0.62); p.nb = -1; p.fb = -1; p.hy += 0.02 * sin(q * PI * 2);
      } else {
        const T = V.tan; p.bx = gx; p.by = gy; p.fb = -1; p.nb = -1;                 // first one hand, then the other closes just below it
        if (s.t < 0.13) { p.ax = p.hx - 0.42; p.ay = p.hy - 0.35; } else { p.ax = gx - T[0] * f * 0.13; p.ay = gy - T[1] * 0.13; }
      }
    } else if (s.mode === M.M_SLIDE) {
      k = 'slide'; p.hx = -0.12; p.hy = -0.74; p.lean = -0.12; p.nx = 0.2; p.ny = -0.52; p.np = 1.25; p.fx = 0.2; p.fy = -0.16; p.fp = 1.3; p.bx = 0.26; p.by = -1.42; p.ax = 0.26; p.ay = -1.02 + 0.01 * sin(time * 40); p.head = -0.35; p.flare = -1; p.nb = -1; p.fb = -1;
    } else if (s.mode === M.M_LEDGE) {
      k = 'ledge'; const [gx, gy] = w(s.hx, s.top), A = s.bodyA * f; p.hx = gx - 0.2 + sin(A) * 0.9; p.hy = gy + 1.05; p.lean = 0.1 - A; p.bx = gx + 0.09; p.by = gy - 0.02; p.ax = gx + 0.03; p.ay = gy - 0.01; p.fb = -1; p.nb = -1; p.nx = p.hx + sin(A) * 0.6 - 0.02; p.ny = p.hy + 0.74; p.fx = p.hx + sin(A) * 0.6 + 0.12; p.fy = p.hy + 0.6; p.np = -0.7; p.fp = -0.2; p.head = -0.25;
    } else if (s.mode === M.M_CLIMB) {
      k = 'climb'; const u = cl(s.t / SIM.TUNING.climbTime, 0, 1), [gx, gy] = w(s.hx, s.top); p.bx = gx + 0.16; p.by = gy - 0.02; p.ax = gx + 0.08; p.ay = gy - 0.02; p.fb = 1; p.lean = 0.55 + 0.5 * sin(PI * u); p.hy = mix(-0.8, -0.62, sin(PI * u)); p.hx = -0.05; p.fx = mix(0.0, 0.2, u); p.fy = mix(-0.35, -AN, u); p.nx = -0.2; p.ny = mix(-0.02, -AN - 0.1 * (1 - u), u); p.np = -0.9 * (1 - u);
    } else if (s.mode === M.M_WATER) {
      k = 'swim'; const c = sin(time * 7), d = cl((s.y - L.river - 1) / 1.5, 0, 1); p.hy = -0.82; p.lean = 0.25 + cl(Math.abs(s.vx) * 0.06, 0, 0.5) - d * 0.2; p.nx = -0.25 + 0.14 * c; p.ny = -0.12; p.np = -0.9; p.fx = 0.02 - 0.14 * c; p.fy = -0.08; p.fp = -0.8; p.ax = 0.42 + 0.12 * c; p.ay = mix(-1.0 - 0.06 * c, -1.7, d); p.bx = 0.5 - 0.14 * c; p.by = mix(-0.98 + 0.06 * c, -1.75, d); p.flare = 0.6;
    } else {
      const v = s.vy; k = v < -2.5 ? 'rise' : 'fall'; const u = cl(v / 14, 0, 1);
      if (s.down && v > 0) { k = 'stomp'; p.hy = -0.66; p.lean = 0.12; p.nx = -0.06; p.ny = -0.03; p.fx = 0.12; p.fy = -0.10; p.ax = -0.30; p.ay = -1.45; p.bx = 0.34; p.by = -1.5; p.np = 0.05; p.fp = 0.05; p.flare = 1.6; p.head = 0.25; }
      else if (k === 'rise') { p.hy = -0.92; p.lean = 0.14 + cl(sp * 0.012, 0, 0.2); p.nx = -0.24; p.ny = -0.10; p.np = -1.05; p.fx = 0.26; p.fy = -0.46; p.fp = -0.35; p.ax = -0.28; p.ay = -0.9; p.bx = 0.30; p.by = -1.62; p.flare = 0.3; p.fb = -1; p.head = -0.12; }
      else { p.hy = -0.9 + 0.03 * u; p.lean = 0.12; p.nx = -0.2 - 0.05 * u; p.ny = -0.2; p.np = -0.7; p.fx = 0.2; p.fy = -0.1 - 0.12 * (1 - u); p.fp = -0.1; p.ax = -0.42; p.ay = -1.2 - 0.25 * u; p.bx = 0.44; p.by = -1.22 - 0.22 * u; p.flare = 1 + u; p.head = 0.12; p.nb = -1; }
      if (Math.abs(V.spin) > 0.01) { const q = cl(Math.min(V.spin, 2 * PI - V.spin) / 1.4, 0, 1); p.hy = mix(p.hy, -0.72, q); p.lean = mix(p.lean, 0.85, q); p.nx = mix(p.nx, 0.12, q); p.ny = mix(p.ny, -0.42, q); p.fx = mix(p.fx, 0.24, q); p.fy = mix(p.fy, -0.5, q); p.np = mix(p.np, -0.5, q); p.ax = mix(p.ax, 0.26, q); p.ay = mix(p.ay, -0.66, q); p.bx = mix(p.bx, 0.32, q); p.by = mix(p.by, -0.74, q); p.rot = V.spin; p.flare = 0; p.head = mix(p.head, 0.4, q); }
    }
    return [k, p];
  }
  /* once per simulation step, after it: visual memory only */
  function tick(s, L, surf, tan, time) {
    const M = SIM.MODES, E = SIM.EVENTS; if (!V.init || Math.hypot(s.x - V.lx, s.y - V.ly) > 3) { V.init = true; V.ox = V.oy = 0; V.braid = []; V.w = 1; V.kind = ''; V.lx = s.x; V.ly = s.y; }
    const ex = s.x - V.lx, ey = s.y - V.ly, jump = Math.hypot(ex, ey); if (s.mode !== V.last && jump > 0.32) { V.ox -= ex * 0.8; V.oy -= ey * 0.8; } V.ox *= 0.74; V.oy *= 0.74;
    V.ph += Math.abs(ex) / (V.cyc || 2); if (s.mode === M.M_HANG) V.cr = (V.cr || 0) + Math.abs(ex) * 1.0; else V.cr = 0;
    if (s.ev & E.EV_LAND && s.mode === M.M_GROUND) V.hitT = 0.16 * cl(s.evMag * 1.1, 0, 1); V.hitT = Math.max(0, V.hitT - 1 / 60);
    if (s.ev & (E.EV_SPRING | E.EV_FLING | E.EV_POP) && s.mode === M.M_AIR && Math.hypot(s.vx, s.vy) > 11) { V.spin = 0.02; V.spinV = 11.5; } if (s.mode !== M.M_AIR) V.spin = 0; if (V.spin > 0) { V.spin += V.spinV / 60; if (V.spin > 2 * PI) V.spin = 0; }
    V.tan = tan; const [k, p] = pose(s, L, surf, time);
    if (k !== V.kind) { Object.assign(V.from, V.p); V.from.rot = 0; if (V.face !== s.face) for (const q of ['hx', 'nx', 'fx', 'ax', 'bx']) V.from[q] *= -0.4; V.w = 0; V.kind = k; } V.face = s.face; V.w = Math.min(1, V.w + 1 / 7);
    const w = V.w * V.w * (3 - 2 * V.w), hands = s.mode === M.M_HANG || s.mode === M.M_LEDGE || s.mode === M.M_CLIMB; for (const q in p) V.p[q] = q === 'rot' || q === 'nb' || q === 'fb' || ((q === 'bx' || q === 'by') && (hands || k === 'swing')) || ((q === 'ax' || q === 'ay') && hands) ? p[q] : mix(V.from[q], p[q], w);
    V.last = s.mode; V.lx = s.x; V.ly = s.y; const h = joints(s), b = V.braid, n = 8, seg = 0.105;
    if (!b.length) for (let i = 0; i < n; i++) b.push([h.bx, h.by + i * seg, h.bx, h.by + i * seg]);
    b[0][0] = h.bx; b[0][1] = h.by; for (let i = 1; i < n; i++) { const q = b[i], x = q[0], y = q[1]; q[0] += (x - q[2]) * 0.93; q[1] += (y - q[3]) * 0.93 + 0.0085; q[2] = x; q[3] = y; }
    for (let r = 0; r < 8; r++) for (let i = 1; i < n; i++) { const a = b[i - 1], c = b[i], dx = c[0] - a[0], dy = c[1] - a[1], d = Math.hypot(dx, dy) || 1e-6, e = (d - seg) / d; if (i > 1) { a[0] += dx * e * 0.5; a[1] += dy * e * 0.5; c[0] -= dx * e * 0.5; c[1] -= dy * e * 0.5; } else { c[0] -= dx * e; c[1] -= dy * e; }
      const back = h.sx - s.face * (0.13 + 0.02 * i); if (!V.spin && i > 1 && (c[0] - back) * s.face > 0 && c[1] > h.sy - 0.1) c[0] += (back - c[0]) * 0.5; }   // it lies on her back, never through it
    V.eye = (Math.floor(time * 60) % 210) < 7 ? 1 : 0;
  }
  function joints(s) {                             // world positions the braid needs
    const p = V.p, f = s.face, x0 = s.x + V.ox, y0 = s.y + V.oy, R = (x, y) => { if (!p.rot) return [x0 + x * f, y0 + y]; const c = cos(p.rot), q = sin(p.rot), u = x, v = y + 0.85; return [x0 + (u * c - v * q) * f, y0 + u * q + v * c - 0.85]; };
    const sx = p.hx + sin(p.lean) * TO, sy = p.hy - cos(p.lean) * TO, ha = p.lean * 0.45 + p.head, b = R(sx + 0.03 + sin(ha) * 0.2 - cos(ha) * 0.17, sy - cos(ha) * 0.2 - sin(ha) * 0.17), q = R(sx, sy); return { bx: b[0], by: b[1], sx: q[0], sy: q[1] };
  }
  function draw(g, s) {
    const p = V.p, f = s.face; if (V.w === undefined) return; const x0 = s.x + V.ox, y0 = s.y + V.oy;
    const tap = (x1, y1, x2, y2, r1, r2) => { const a = Math.atan2(y2 - y1, x2 - x1); g.beginPath(); g.arc(x1, y1, r1, a + PI / 2, a - PI / 2); g.arc(x2, y2, r2, a - PI / 2, a + PI / 2); g.closePath(); };
    const seg = (x1, y1, x2, y2, r1, r2, c, cL) => { g.fillStyle = c; tap(x1, y1, x2, y2, r1, r2); g.fill(); g.fillStyle = cL; const lx = lightX * 0.24, ly = lightY * 0.24; tap(x1 + lx * r1, y1 + ly * r1, x2 + lx * r2, y2 + ly * r2, r1 * 0.68, r2 * 0.68); g.fill(); };
    const ol = (x1, y1, x2, y2, r1, r2) => { g.fillStyle = INK; tap(x1, y1, x2, y2, r1 + 0.02, r2 + 0.02); g.fill(); };
    // light comes from up and ahead-left of the world, so it must survive mirroring and spinning
    let lightX = -0.6 * f, lightY = -0.8; if (p.rot) { const c = cos(-p.rot), q = sin(-p.rot), a = lightX, b = lightY; lightX = a * c - b * q; lightY = a * q + b * c; }
    const b = V.braid; if (b.length) {              // braid first: always behind her
      g.lineCap = g.lineJoin = 'round'; for (const [c, wd] of [[INK, 0.145], [C.hair, 0.105]]) { for (let i = 1; i < b.length; i++) { g.strokeStyle = c; g.lineWidth = wd * (1 - 0.055 * i); g.beginPath(); g.moveTo(b[i - 1][0], b[i - 1][1]); g.lineTo(b[i][0], b[i][1]); g.stroke(); } }
      for (let i = 1; i < b.length - 1; i++) { const a = b[i], c = b[i + 1], dx = c[0] - a[0], dy = c[1] - a[1]; g.strokeStyle = C.hairL; g.lineWidth = 0.018; g.beginPath(); g.moveTo(a[0] - dy * 0.35, a[1] + dx * 0.35); g.quadraticCurveTo(a[0] + dx * 0.6, a[1] + dy * 0.6, a[0] + dy * 0.35, a[1] - dx * 0.35); g.stroke(); }
      const e = b[b.length - 1], d = b[b.length - 2]; g.strokeStyle = INK; g.lineWidth = 0.13; g.beginPath(); g.moveTo(mix(d[0], e[0], 0.2), mix(d[1], e[1], 0.2)); g.lineTo(mix(d[0], e[0], 0.7), mix(d[1], e[1], 0.7)); g.stroke(); g.strokeStyle = C.sashL; g.lineWidth = 0.09; g.stroke(); }
    g.save(); g.translate(x0, y0); g.scale(f, 1); if (p.rot) { g.translate(0, -0.85); g.rotate(p.rot); g.translate(0, 0.85); }
    const c = cos(p.lean), q = sin(p.lean), U = (x, y) => [p.hx + x * c - y * q, p.hy + x * q + y * c], nS = U(-0.055, -TO + 0.045), fS = U(0.085, -TO + 0.05);
    const leg = (hx, hy, tx, ty, pt, K) => { const [kx, ky, ax, ay] = ik(hx, hy, tx, ty, TH, SH, -1), mx = mix(kx, ax, 0.30), my = mix(ky, ay, 0.30), bx = mix(kx, ax, 0.62), by = mix(ky, ay, 0.62);
      ol(hx, hy, kx, ky, 0.125, 0.1); ol(kx, ky, mx, my, 0.1, 0.088); ol(mx, my, ax, ay, 0.072, 0.055);
      seg(mx, my, ax, ay, 0.068, 0.055, K.wrap, K.wrapL); g.strokeStyle = K.wrap; g.lineWidth = 0.016; for (let i = 0; i < 4; i++) { const t = 0.42 + i * 0.13, x = mix(kx, ax, t), y = mix(ky, ay, t), dx = (ax - kx) / SH, dy = (ay - ky) / SH; g.beginPath(); g.moveTo(x - dy * 0.06, y + dx * 0.06); g.lineTo(x + dy * 0.06 + dx * 0.03, y - dx * 0.06 + dy * 0.03); g.stroke(); }
      seg(kx, ky, mx, my, 0.096, 0.09, K.ind, K.indL); seg(hx, hy, kx, ky, 0.12, 0.096, K.ind, K.indL);
      g.save(); g.translate(ax, ay); g.rotate(-pt); g.beginPath(); g.moveTo(-0.075, -0.06); g.quadraticCurveTo(-0.1, 0.04, -0.075, AN); g.lineTo(0.17, AN); g.quadraticCurveTo(0.2, 0.03, 0.13, 0.005); g.quadraticCurveTo(0.07, -0.02, 0.06, -0.07); g.closePath(); g.fillStyle = K.boot; g.strokeStyle = INK; g.lineWidth = 0.04; g.stroke(); g.fill(); g.fillStyle = K.bootL; g.beginPath(); g.moveTo(-0.05, -0.05); g.quadraticCurveTo(-0.06, 0.02, -0.04, 0.035); g.lineTo(0.13, 0.04); g.quadraticCurveTo(0.12, 0.01, 0.05, 0); g.lineTo(0.03, -0.06); g.fill(); g.restore(); };
    const arm = (S, tx, ty, bend, K, grip) => { const [ex, ey, wx, wy] = ik(S[0], S[1], tx, ty, UA, FA, bend), mx = mix(S[0], ex, 1), a = Math.atan2(wy - ey, wx - ex);
      ol(ex, ey, wx, wy, 0.062, 0.05); ol(wx, wy, wx + cos(a) * 0.03, wy + sin(a) * 0.03, 0.062, 0.058); seg(ex, ey, wx, wy, 0.06, 0.048, K.skin, K.skinL); const hx = mix(ex, wx, 0.55), hy = mix(ey, wy, 0.55); seg(hx, hy, mix(ex, wx, 0.86), mix(ey, wy, 0.86), 0.056, 0.052, K.wrap, K.wrapL);
      seg(wx, wy, wx + cos(a) * 0.03, wy + sin(a) * 0.03, 0.06, 0.056, K.skin, K.skinL); if (grip) { g.strokeStyle = K.skin; g.lineWidth = 0.014; for (let i = -1; i <= 1; i++) { const nx = -sin(a), ny = cos(a), o = i * 0.028; g.beginPath(); g.moveTo(wx + cos(a) * (0.035) + nx * o, wy + sin(a) * 0.035 + ny * o); g.lineTo(wx + cos(a) * 0.08 + nx * o, wy + sin(a) * 0.08 + ny * o); g.stroke(); } }
      ol(S[0], S[1], ex, ey, 0.092, 0.088); seg(S[0], S[1], ex, ey, 0.09, 0.084, K.red, K.redL); g.strokeStyle = K === C ? C.redH : F.redL; g.lineWidth = 0.022; const dx = (ex - S[0]) / UA, dy = (ey - S[1]) / UA; g.beginPath(); g.moveTo(ex + dx * 0.045 - dy * 0.07, ey + dy * 0.045 + dx * 0.07); g.lineTo(ex + dx * 0.045 + dy * 0.07, ey + dy * 0.045 - dx * 0.07); g.stroke(); };
    const grip = s.mode === 3 || s.mode === 4 || s.mode === 5 || s.mode === 10;
    arm(fS, p.bx, p.by, p.fb, F, grip); leg(p.hx + 0.045, p.hy, p.fx, p.fy, p.fp, F); leg(p.hx - 0.035, p.hy, p.nx, p.ny, p.np, C);
    // jacket: chest, waist, and a short hem that ends above the thighs, so no cloth can meet a leg
    const fl = cl(p.flare, -1, 2), P = [U(-0.10, -TO - 0.02), U(-0.175, -0.33), U(-0.135, -0.13), U(-0.20 - 0.075 * Math.max(0, fl), 0.075 - 0.09 * Math.max(0, fl) - (fl < 0 ? 0.12 : 0)), U(-0.02, 0.11 - 0.02 * fl), U(0.18 + 0.02 * fl, 0.06 - 0.02 * fl), U(0.135, -0.13), U(0.185, -0.31), U(0.12, -TO - 0.01)];
    const body = () => { g.beginPath(); g.moveTo(...P[0]); g.quadraticCurveTo(...P[1], ...P[2]); g.lineTo(...P[3]); g.quadraticCurveTo(...P[4], ...P[5]); g.lineTo(...P[6]); g.quadraticCurveTo(...P[7], ...P[8]); g.closePath(); };
    body(); g.strokeStyle = INK; g.lineWidth = 0.045; g.lineJoin = 'round'; g.stroke(); g.fillStyle = C.red; g.fill(); g.save(); g.clip(); g.fillStyle = C.redL; g.beginPath(); g.moveTo(...U(-0.2, -0.6)); g.lineTo(...U(0.06, -0.55)); g.quadraticCurveTo(...U(-0.02, -0.3), ...U(0.02, 0.0)); g.lineTo(...U(-0.02, 0.2)); g.lineTo(...U(-0.36, 0.1)); g.closePath(); g.fill();
    g.strokeStyle = C.redH; g.lineWidth = 0.03; g.beginPath(); g.moveTo(...U(-0.15, -0.42)); g.quadraticCurveTo(...U(-0.16, -0.3), ...U(-0.12, -0.17)); g.stroke(); g.strokeStyle = C.wrapL; g.lineWidth = 0.035; g.beginPath(); g.moveTo(...U(0.02, -0.52)); g.quadraticCurveTo(...U(0.12, -0.36), ...U(0.12, -0.12)); g.stroke();
    g.lineWidth = 0.105; g.strokeStyle = C.sash; g.beginPath(); g.moveTo(...U(-0.2, -0.105)); g.quadraticCurveTo(...U(0, -0.07), ...U(0.2, -0.105)); g.stroke(); g.lineWidth = 0.05; g.strokeStyle = C.sashL; g.beginPath(); g.moveTo(...U(-0.2, -0.125)); g.quadraticCurveTo(...U(0, -0.09), ...U(0.2, -0.125)); g.stroke(); g.restore();
    // head
    const nk = U(0.03, -TO), ha = p.lean * 0.45 + p.head; ol(nk[0], nk[1] + 0.02, nk[0] + sin(ha) * 0.08, nk[1] - 0.07, 0.06, 0.055); seg(nk[0], nk[1] + 0.02, nk[0] + sin(ha) * 0.08, nk[1] - 0.07, 0.06, 0.055, C.skin, C.skin);
    g.save(); g.translate(nk[0], nk[1]); g.rotate(ha); g.lineWidth = 0.045; g.strokeStyle = INK;
    const face = () => { g.beginPath(); g.moveTo(-0.05, -0.36); g.quadraticCurveTo(0.12, -0.42, 0.165, -0.29); g.quadraticCurveTo(0.165, -0.25, 0.172, -0.235); g.lineTo(0.2, -0.195); g.quadraticCurveTo(0.2, -0.172, 0.17, -0.17); g.quadraticCurveTo(0.178, -0.11, 0.135, -0.07); g.quadraticCurveTo(0.08, -0.045, 0.02, -0.07); g.lineTo(-0.08, -0.13); g.closePath(); };
    const hair = () => { g.beginPath(); g.moveTo(0.15, -0.3); g.quadraticCurveTo(0.17, -0.45, 0.0, -0.455); g.quadraticCurveTo(-0.2, -0.45, -0.215, -0.27); g.quadraticCurveTo(-0.21, -0.12, -0.08, -0.09); g.quadraticCurveTo(-0.03, -0.1, -0.02, -0.17); g.quadraticCurveTo(0.0, -0.28, 0.06, -0.31); g.quadraticCurveTo(0.12, -0.3, 0.15, -0.3); g.closePath(); };
    face(); g.stroke(); hair(); g.stroke(); face(); g.fillStyle = C.skinL; g.fill(); g.save(); g.clip(); g.fillStyle = C.skin; g.beginPath(); g.ellipse(0.02, -0.06, 0.13, 0.06, -0.25, 0, 7); g.fill(); g.fillStyle = C.skinH; g.beginPath(); g.ellipse(0.13, -0.27, 0.05, 0.07, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(226,90,60,.45)'; g.beginPath(); g.ellipse(0.095, -0.155, 0.032, 0.022, 0, 0, 7); g.fill(); g.restore();
    if (V.eye) { g.strokeStyle = INK; g.lineWidth = 0.016; g.beginPath(); g.moveTo(0.09, -0.21); g.lineTo(0.15, -0.21); g.stroke(); } else { g.fillStyle = '#fff6e4'; g.beginPath(); g.ellipse(0.118, -0.218, 0.03, 0.033, 0, 0, 7); g.fill(); g.fillStyle = INK; g.beginPath(); g.ellipse(0.13, -0.216, 0.018, 0.028, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(0.135, -0.228, 0.007, 0, 7); g.fill(); g.strokeStyle = INK; g.lineWidth = 0.015; g.beginPath(); g.moveTo(0.085, -0.243); g.quadraticCurveTo(0.12, -0.26, 0.152, -0.24); g.stroke(); }
    g.strokeStyle = '#5d2d24'; g.lineWidth = 0.013; g.beginPath(); g.moveTo(0.12, -0.115); g.quadraticCurveTo(0.145, -0.105, 0.165, -0.12); g.stroke();
    hair(); g.fillStyle = C.hair; g.fill(); g.strokeStyle = C.hairL; g.lineWidth = 0.022; g.beginPath(); g.moveTo(-0.14, -0.35); g.quadraticCurveTo(-0.05, -0.42, 0.05, -0.405); g.stroke(); g.lineWidth = 0.014; g.beginPath(); g.moveTo(-0.17, -0.22); g.quadraticCurveTo(-0.13, -0.15, -0.09, -0.13); g.stroke();
    g.strokeStyle = C.wrap; g.lineWidth = 0.055; g.beginPath(); g.moveTo(0.158, -0.31); g.quadraticCurveTo(0.0, -0.375, -0.2, -0.27); g.stroke(); g.strokeStyle = C.wrapL; g.lineWidth = 0.035; g.stroke();
    g.fillStyle = C.skinL; g.strokeStyle = C.skin; g.lineWidth = 0.014; g.beginPath(); g.ellipse(-0.012, -0.19, 0.026, 0.04, 0.2, 0, 7); g.fill(); g.stroke(); g.restore();
    arm(nS, p.ax, p.ay, p.nb, C, grip); g.restore();
  }
  function reset() { V.init = false; }
  return { tick, draw, reset, V };
})();
