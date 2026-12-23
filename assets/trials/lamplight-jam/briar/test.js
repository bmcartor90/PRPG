// node test.js : drives sim.js with scripted buttons and prints PASS or FAIL for each claim.
const fs = require('fs'), S = require('./sim.js'), L = require('./level.js'), B = require('./bot.js'), T = S.TUNING, E = S.EV, ST = S.ST;
let bad = 0; const say = (ok, t) => { if (!ok) bad++; console.log((ok ? 'PASS  ' : 'FAIL  ') + t); };
const freeze = JSON.stringify([T, L]);
let h0; const hash = (h, s) => { for (const k in s) { const v = s[k]; if (typeof v === 'object') for (const q of v) h = mix(h, q); else h = mix(h, +v); } return h; };
const F = new Float64Array(1), U = new Uint32Array(F.buffer), mix = (h, v) => { F[0] = v; h = Math.imul(h ^ U[0], 16777619); return Math.imul(h ^ U[1], 16777619); };
let checked = 0, inWall = 0, where = '';
function wall(s) {               // full standing (or low) box on her feet; the smaller hanging body on a swing. A pull-up passes the corner by design.
  if (s.st === ST.PULL || s.st === ST.DEAD || s.st === ST.WIN) return; checked++; const hang = s.st === ST.SWING || s.st === ST.CROSS, w = hang ? .19 : T.halfW - .01, top = hang ? 1.29 : (s.low ? T.lowH : T.standH) - .01, bot = hang ? .11 : .02;
  const i = S.solidAt(s, L, s.x - w, s.y - top, s.x + w, s.y - bot); if (i >= 0) { inWall++; if (!where) where = `solid ${i} at ${s.x.toFixed(2)},${s.y.toFixed(2)} state ${s.st} tick ${s.tick}`; }
}
function botRun(kind, sec) { const s = S.makeState(L, T), I = S.makeInput(), m = B.makeBot(kind), seen = {}; let h = 7, n = 0; for (; n < sec * 60; n++) { B.botInput(m, s, L, S, I); S.step(s, I, T, L); h = hash(h, s); wall(s); for (const k in E) if (s.ev & E[k]) seen[k] = (seen[k] || 0) + 1; if (s.st === ST.WIN) break; } return { s, h, seen, n }; }
const a = botRun(0, 90), a2 = botRun(0, 90), c = botRun(1, 90);
say(a.s.st === ST.WIN, `the fluent player finishes: ${a.s.time.toFixed(2)} s, ${a.s.hits} strikes and bounces, longest chain ${a.s.best}, ${a.s.deaths} deaths`);
say(c.s.st === ST.WIN, `the careful player, who fights nothing before the heart, finishes too: ${c.s.time.toFixed(2)} s, ${c.s.deaths} deaths`);
say(a.h === a2.h && a.n === a2.n, `the same buttons give the same run: ${a.n} steps, every number compared, hash ${(a.h >>> 0).toString(16)}`);

// a seeded monkey, for walls and for state shape
let deaths = 0, far = 0; const keys0 = Object.keys(S.makeState(L, T)).join();
let shape = true; for (let r = 1; r <= 40; r++) { const s = S.makeState(L, T), I = S.makeInput(); let q = r * 7919; const R = () => (q = (q * 16807) % 2147483647) / 2147483647; const cp = L.checks[r % L.checks.length]; s.x = cp[0]; s.y = cp[1]; s.cp = r % L.checks.length;
  for (let n = 0; n < 3600; n++) { if (n % 7 === 0) { I.r = R() < .62; I.l = !I.r && R() < .6; I.dn = R() < .18; I.u = R() < .5; I.sw = R() < .3; I.sh = R() < .22; I.qs = R() < .06; I.qh = R() < .06; I.sp = R() < .03; } S.step(s, I, T, L); wall(s); if (!Number.isFinite(s.x + s.y + s.vx + s.vy + s.th)) shape = false; if (s.x > far) far = s.x; if (s.st === ST.WIN) break; } deaths += s.deaths; if (Object.keys(s).join() !== keys0) shape = false; }
say(inWall === 0, `she is never inside a wall: ${checked} steps checked over both runs and 40 runs of random buttons (${(checked / 3600).toFixed(0)} minutes)` + (inWall ? ` (${inWall} bad, first: ${where})` : ''));
const flat = s => Object.values(s).every(v => typeof v === 'number' || typeof v === 'boolean' || Array.isArray(v) && v.every(q => typeof q === 'number'));
say(shape && flat(a.s) && flat(c.s), `the state is only numbers, booleans and fixed arrays, and no field appears or turns into NaN (${keys0.split(',').length} fields)`);
const src = fs.readFileSync(__dirname + '/sim.js', 'utf8').replace(/\/\/.*$/gm, ''); say(!/Math\.random|Date\b|document|window|performance|canvas|class /.test(src), 'sim.js touches no clock, no random source and no page');
say(JSON.stringify([T, L]) === freeze, 'a run changes neither the tuning nor the level');

// each signature move, from a set-up position with buttons held
function scene(set, plan, foe) { const s = S.makeState(L, T), I = S.makeInput(); Object.assign(s, set); if (foe) foe(s); const log = []; let ev = 0; for (const [k, n] of plan) for (let i = 0; i < n; i++) { for (const q in I) I[q] = k.includes(q); S.step(s, I, T, L); ev |= s.ev; log.push({ x: s.x, y: s.y, vx: s.vx, vy: s.vy, st: s.st, ev: s.ev, airJ: s.airJ, hx: s.hx, hp: s.hp, sword: s.sword, shield: s.shield }); } return { s, log, ev, at: e => log.find(q => q.ev & e) }; }
let r, q;
r = scene({ x: 9.2, y: 12, vx: 9.4 }, [[['r'], 1], [['r', 'sw'], 12]]); q = r.at(E.HIT); say(q && q.vx > 12 && q.sword === 1, `strike: the draw is the cut, it lands and carries her on at ${q && q.vx.toFixed(1)} tiles/s (running is ${T.run})`);
r = scene({ x: 13.8, y: 10.9, vx: 9, airJ: 0 }, [[['r', 'sw'], 12]]); q = r.at(E.HIT); say(q && q.airJ === 1 && q.vy < 0, 'a hit in the air gives the air jump back and lifts her');
r = scene({ x: 10.6, y: 8, airJ: 0 }, [[['dn'], 1], [['dn', 'sw'], 20]]); q = r.at(E.POGO); say(q && q.vy < -15 && q.airJ === 1, `downward stab pogos off a pod at ${q && q.vy.toFixed(1)} tiles/s`);
r = scene({ x: 20, y: 9.4 + 1, st: ST.AIR }, [[['dn', 'sw'], 30]], s => { s.ms[2] = 3; }); q = r.at(E.POGO); say(q && r.s.hp === 3, 'a stab bounces off the thorns too, unhurt');
r = scene({ x: 27, y: 12, vx: 9.4 }, [[['r'], 9], [['r', 'u'], 45]], s => { s.ms[3] = 3; s.mx[3] = 30.5; s.my[3] = 11.5; s.mlen[3] = 9.3; }); say(r.ev & E.GRABFOE, 'a vine that has lunged and stuck can be grabbed and swung on');
r = scene({ x: 27, y: 12, vx: 9.4, sword: 1, shield: 1 }, [[['r'], 9], [['r', 'u'], 45]], s => { s.ms[3] = 3; s.mx[3] = 30.5; s.my[3] = 11.5; s.mlen[3] = 9.3; }); say(!(r.ev & E.GRABFOE), 'the same jump with both hands full does not grab it');
r = scene({ x: 27.6, y: 12, vx: 9.4 }, [[['r', 'sw'], 14]], s => { s.ms[3] = 3; s.mx[3] = 29.5; s.my[3] = 11.8; s.mlen[3] = 9.9; }); say(r.ev & E.CUT && r.s.ms[3] === S.VS.CUT, 'and the same vine can be cut');
const bars = { x: 107, y: 6.3, vx: 5, vy: 0 }; r = scene(bars, [[['r'], 60]]); const two = r.s.hx - 107; q = scene({ ...bars, sword: 1 }, [[['r'], 60]]); const one = q.s.hx - 107; say(r.ev & E.BARS && q.ev & E.BARS && two > 5 && Math.abs(one) < .6, `two free hands cross the bars (${two.toFixed(1)} tiles in a second); one free hand hangs and swings (${Math.abs(one).toFixed(1)})`);
r = scene({ x: 107, y: 6.3, vx: 5, sword: 1 }, [[['r'], 4], [['r', 'sw'], 10]], s => { s.ms[8] = 3; s.mx[8] = 108.4; s.my[8] = 5.5; s.mlen[8] = 7; }); say(r.ev & E.CUT && r.s.st === ST.CROSS, 'she can cut a vine with one hand while hanging from the other');
const hog = (x, st, d) => s => { s.mx[5] = x; s.ms[5] = st; s.md[5] = d; s.mt[5] = 0; };
r = scene({ x: 84, y: 16.6 }, [[['r'], 2], [['r', 'sh'], 12]], hog(86.4, 2, -1)); say(r.ev & E.PARRY && r.s.ms[5] === 4 && r.s.hp === 3, 'a shield bash turns a charging hog on its back');
r = scene({ x: 84, y: 16.6 }, [[['sh'], 40]], hog(90.5, 2, -1)); say(r.ev & E.BLOCK && r.s.hp === 3, 'a held shield takes the charge and only slides her back');
r = scene({ x: 84, y: 16.6 }, [[[], 40]], hog(88.5, 2, -1)); say(r.ev & E.HURT && r.s.hp === 2, 'with no shield the same charge costs one petal');
r = scene({ x: 84, y: 13 }, [[[], 30]], hog(84, 4, -1)); q = r.at(E.BELLY); say(q && q.vy < -18, `its gold belly throws her up at ${q && q.vy.toFixed(1)}`);
r = scene({ x: 84, y: 12 }, [[['dn', 'sh'], 40]], hog(84, 0, 1)); q = r.at(E.SHIELDBOUNCE); say(q && q.vy < -20, `landing on it shield-first throws her higher, ${q && q.vy.toFixed(1)}`);
r = scene({ x: 46, y: 10.6, vx: 9.4, cp: 1 }, [[['r', 'dn', 'sh'], 2], [['r', 'dn'], 108]], s => { s.ms[4] = 5; }); const vm = Math.max(...r.log.map(o => o.vx)); say(r.ev & E.RIDE && r.ev & E.RAMP && vm > 14 && !r.log.slice(0, r.log.findIndex(o => o.ev & E.RAMP)).some(o => o.ev & E.HURT), `riding the shield down the slope reaches ${vm.toFixed(1)} tiles/s, crosses the thorns unhurt and flies off the ramp`);
r = scene({ x: 46, y: 10.6, vx: 9.4, cp: 1 }, [[['r'], 60]], s => { s.ms[4] = 5; }); say(r.ev & E.HURT, 'running the same slope through the thorns hurts');
r = scene({ x: 97.3, y: 13, vx: 6, vy: 2, cp: 2 }, [[['r'], 12], [[ 'r', 'u'], 3], [['l'], 6]]); say(r.log.some(o => o.st === ST.WALL) && r.ev & E.LEAP, 'she slides on a wall and leaps off it');
r = scene({ x: 97.3, y: 10.2, vx: 5, vy: 1, cp: 2 }, [[['r'], 40]]); say(r.ev & E.LEDGE && r.s.y < 8.61, 'she catches a ledge and pulls up');
r = scene({ x: 2, y: 12, vx: 9.4 }, [[['r', 'qs'], 1], [['r'], 8], [['r', 'qh'], 1], [['r'], 8], [['r', 'sp'], 1], [['r'], 4]]); say(r.s.sword === 1 && r.s.shield === 1 && r.s.swap && r.s.vx > 9, 'either hand draws, and the hands swap, without slowing her run');
r = scene({ x: 28.97, y: 12, vx: 9.4, st: 0 }, [[['r'], 6], [['r', 'u'], 1]]); say(r.ev & E.JUMP, 'coyote time: a jump two or three steps after the edge still counts');
r = scene({ x: 5, y: 11.2, vy: 8, airJ: 0 }, [[['u'], 1], [[], 8]]); say(r.ev & E.JUMP, 'a jump pressed just before landing is remembered');
r = scene({ x: 84, y: 16.6, hp: 1, cp: 2 }, [[[], 160]], hog(86, 2, -1)); let d0 = r.log.findIndex(o => o.ev & E.DEAD), d1 = r.log.findIndex((o, i) => i > d0 && o.st === ST.GROUND); say(d0 >= 0 && d1 > d0 && (d1 - d0) / 60 < 1, `death gives the controls back after ${((d1 - d0) / 60).toFixed(2)} s, ${(84 - r.log[d1].x).toFixed(1)} tiles back`);
const need = ['SLASH', 'HIT', 'CUT', 'GRABFOE', 'RIDE', 'RAMP', 'LEAP', 'BARS', 'PARRY', 'BELLY', 'HEART', 'GATE', 'DRAW', 'STOW']; const miss = need.filter(k => !a.seen[k]); say(!miss.length, 'in one unbroken run the fluent player uses: ' + need.map(k => k.toLowerCase() + ' ' + (a.seen[k] || 0)).join(', '));
console.log(`note  random buttons reached x=${far.toFixed(0)} of ${L.goal} and died ${deaths} times in 40 runs`); console.log(bad ? bad + ' FAILED' : 'ALL PASS'); process.exit(bad ? 1 : 0);
