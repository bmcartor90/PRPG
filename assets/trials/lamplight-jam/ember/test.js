'use strict';
const S=require('./sim.js'),{LEVEL:L}=require('./level.js'),{REPLAY}=require('./replay.js'),T=S.TUNING;
let bad=0; const ok=(c,m)=>{ if(!c) bad++; console.log((c?'PASS  ':'FAIL  ')+m); };
const freeze=o=>{ Object.values(o).forEach(v=>{ if(v&&typeof v==='object') freeze(v); }); return Object.freeze(o); }; freeze(L); freeze(T);   // step may not write to these
const FR=[]; for(let i=0;i<REPLAY.length;i+=2) for(let k=0;k<REPLAY[i+1];k++){ const c=REPLAY[i]; FR.push(Object.freeze({x:c%3-1,y:Math.floor(c/3)%3-1,jump:!!(Math.floor(c/9)%2),dash:c>=18})); }
const NONE=Object.freeze(S.makeInput());
const hash=(h,s)=>{ const b=new DataView(new ArrayBuffer(8)); for(const k in s) for(const v of Array.isArray(s[k])?s[k]:[s[k]]){ b.setFloat64(0,+v); h=Math.imul(h^b.getUint32(0),16777619); h=Math.imul(h^b.getUint32(4),16777619); } return h>>>0; };
// how far inside solid rock her body is: 0 when free
const inWall=s=>{ const tall=s.st===S.SLIDE?T.low:s.st===S.VAULT?0.3:T.tall; if(S.hitBox(s,L,s.x,s.y-0.03,T.half-0.03,tall-0.08)>=0&&!(s.st===S.GROUND&&S.hitBox(s,L,s.x,s.y-0.03,T.half-0.03,T.low-0.05)<0)) return true; return s.y>S.floorAt(L,s.x)+0.02; };
const finite=s=>{ for(const k in s) if(!Array.isArray(s[k])&&typeof s[k]==='number'&&!Number.isFinite(s[k])) return false; return true; };
let seed=7; const rnd=n=>{ seed=(Math.imul(seed,1103515245)+12345)>>>0; return (seed>>>8)%n; };

// 1. the recorded run
{ const run=()=>{ const s=S.makeState(L); let h=1,wall=0,lost=0,slow=0,run=0; for(const I of FR){ S.step(s,I,T,L); h=hash(h,s); if(inWall(s)) wall++; if(s.ev&S.EV_COOL) lost++; if(s.n>90&&s.st!==S.VAULT&&Math.hypot(s.vx,s.vy)<6) run++; else run=0; if(run>slow) slow=run; } return {s,h,wall,lost,slow}; };
  const a=run(),b=run();
  ok(a.s.done,`the level is finished from recorded input: ${(a.s.n/60).toFixed(2)} s, ${a.s.bestCombo} touches in one chain, top speed ${a.s.top.toFixed(1)} tiles/s`);
  ok(a.h===b.h,`two runs are bit-identical at every step (hash ${a.h.toString(16)})`);
  ok(a.wall===0,'the recorded run is never inside rock');
  ok(a.lost===0,'the recorded run never loses heat');
  ok(a.slow<=12,`it is one line: after the first 1.5 s she is never under 6 tiles/s for more than ${(a.slow/60).toFixed(2)} s at a time (turning on a wall; vaults not counted)`);
  const s=S.makeState(L),c=S.makeState(L); for(let i=0;i<600;i++) S.step(s,FR[i],T,L); S.copyState(s,c); for(let i=600;i<FR.length;i++) S.step(c,FR[i],T,L); let h2=hash(1,c),h1=hash(1,a.s);
  ok(h1===h2,'saved at 10 s, restored and played on, it ends in the same state'); 
  let flat=true; for(const k in a.s) for(const v of Array.isArray(a.s[k])?a.s[k]:[a.s[k]]) if(typeof v!=='number'&&typeof v!=='boolean') flat=false; const n=Object.keys(S.makeState(L)).length;
  ok(flat&&Object.keys(a.s).length===n,`state is ${n} flat fields: numbers, booleans, fixed arrays; none added while running`); }
// 2. a clumsy player: holds right, taps jump when stuck. No dash, no slide, no post
const clumsy=(s,I,k)=>{ I.x=1; I.y=0; I.dash=false; I.jump=(k%20)<12&&(s.st===S.WALL||s.st===S.GROUND&&Math.abs(s.vx)<4||s.st===S.VINE&&s.th>.5||s.st===S.HANG); };
{ const s=S.makeState(L),I=S.makeInput(); let k=0,w=0; for(;k<60*180&&!s.done;k++){ clumsy(s,I,k); S.step(s,I,T,L); if(inWall(s)) w++; }
  ok(s.done&&!w,`holding right and tapping jump also finishes: ${(s.n/60).toFixed(1)} s, never inside rock`);
  let stuck=0,n=0; for(let x=2;x<L.goal[0]-2;x+=1.5){ const q=S.makeState(L); q.x=x; q.y=S.floorAt(L,x)-.01; if(S.hitBox(q,L,x,q.y,T.half,T.low)>=0) continue; n++; for(k=0;k<60*90&&!q.done;k++){ clumsy(q,I,k); S.step(q,I,T,L); } if(!q.done) stuck++; }
  ok(stuck===0,`no traps: dropped at ${n} places along the canyon floor, the clumsy player gets home from all of them`); }
// 3. noise
{ let w=0,nan=0,steps=0,first=''; for(let r=0;r<60;r++){ const s=S.makeState(L); if(r%3){ s.x=5+rnd(280); s.y=-34; } const I=S.makeInput(); let hold=0; for(let k=0;k<60*60;k++){ if(--hold<=0){ hold=2+rnd(26); I.x=[-1,0,1,1][rnd(4)]; I.y=[-1,0,0,1][rnd(4)]; I.jump=rnd(2)===1; I.dash=rnd(3)===0; } S.step(s,I,T,L); steps++; if(inWall(s)){ w++; if(!first) first=`run ${r} step ${k} st ${s.st} at ${s.x.toFixed(2)},${s.y.toFixed(2)}`; } if(!finite(s)) nan++; } }
  ok(w===0,`${steps} steps of random input: ${w} inside rock ${first}`); ok(nan===0,'and no broken numbers'); }
// 4. every signature move, measured
{ const m={}, rec=(k,v)=>{ if(!(k in m)) m[k]=v; }, s=S.makeState(L),p=S.makeState(L); let e=0,vineIn=0,wallAt=0;
  for(const I of FR){ S.copyState(s,p); S.step(s,I,T,L); const v0=Math.hypot(p.vx,p.vy),v=Math.hypot(s.vx,s.vy);
    if(s.st===S.VINE&&p.st!==S.VINE) vineIn=v0; if(p.st===S.VINE&&s.st===S.AIR) rec('vine',[vineIn,v]);
    if(s.st===S.SLING&&p.st!==S.SLING) e=v0; if(p.st===S.SLING&&s.st===S.AIR&&!('sling' in m)) rec('sling',[e,v]);
    if(s.st===S.WALL&&p.st===S.AIR&&s.vy<-8) rec('turn',[v0,-s.vy]);
    if(s.ev&S.EV_LEAP&&p.st===S.WALL&&s.vx*p.wd<0){ rec('leap',s.vx); }
    if(s.ev&S.EV_DASH&&p.st===S.AIR) rec('dash',[v0,s.dashV]); if(s.ev&S.EV_BREAK) rec('clay',s.n); if(s.ev&S.EV_BOUNCE) rec('bug',-s.vy);
    if(s.st===S.SLIDE&&S.hitBox(s,L,s.x,s.y-.02,T.half,T.tall)>=0) rec('under',Math.abs(s.vx)); if(p.st===S.VAULT&&s.st===S.GROUND) rec('vault',[p.store,Math.abs(s.vx)]);
    if(s.st===S.WIRE&&p.st===S.WIRE) m.wire=Math.max(m.wire||0,v); }
  const f=a=>a?a.map(v=>v.toFixed(1)).join(' to '):'never';
  ok(m.turn&&m.turn[1]>8,`wall turn: speed into the wall becomes climb, ${f(m.turn)} tiles/s`); ok(Math.abs(m.leap)>=T.leapVx,`wall leap: away at ${(m.leap||0).toFixed(1)}`);
  ok(m.vine&&m.vine[1]>m.vine[0]*.9,`vine fling: in to out ${f(m.vine)}`); ok(m.sling&&m.sling[1]>=m.sling[0]*.98,`post sling: in to out ${f(m.sling)}`);
  ok(m.dash&&m.dash[1]>=m.dash[0],`air dash keeps the speed it is given: ${f(m.dash)}`); ok(m.clay>0,'clay bursts'); ok(m.bug>12,`lamp bug throws her up at ${(m.bug||0).toFixed(1)}`);
  ok(m.under>10,`slides under the low gate at ${(m.under||0).toFixed(1)}`); ok(m.vault&&m.vault[1]>=m.vault[0]*.99,`vault gives back the speed she hit the ledge with: ${f(m.vault)}`);
  ok(m.wire>12,`wire: ${(m.wire||0).toFixed(1)}`); }
{ const s=S.makeState(L),I=S.makeInput(); let v=0,o=null; for(let k=0;k<200&&!o;k++){ I.x=1; I.y=s.x>8?1:0; I.jump=s.x>28; v=s.vx; S.step(s,I,T,L); if(s.ev&S.EV_JUMP&&s.ev&S.EV_LAUNCH) o=[v,s.vx,-s.vy]; } ok(o&&o[1]>o[0]&&o[2]>T.slideJump,`slide launch off a ramp: forward ${o?o[0].toFixed(1)+' to '+o[1].toFixed(1)+', up at '+o[2].toFixed(1):'never'}`); }
{ const s=S.makeState(L),I=S.makeInput(); s.x=145; s.y=4; let hops=0; for(let k=0;k<200&&s.x<147.3;k++){ I.x=1; I.jump=s.st===S.WALL?k%4<2:k%20<10; S.step(s,I,T,L); if(s.ev&S.EV_LEAP) hops++; } ok(s.x>=147.3&&s.y<=-3.9&&hops>1,'one wall alone can be climbed: push into it and keep jumping'); }
{ const s=S.makeState(L),I=S.makeInput(); s.st=S.AIR; s.x=L.boxes[6][0]-.4; s.y=L.boxes[6][1]+1.2; s.vx=3; s.lock=.1; for(let k=0;k<30;k++) S.step(s,NONE,T,L); ok(s.st===S.HANG,'with no key held she catches a ledge and hangs'); I.jump=true; for(let k=0;k<14;k++) S.step(s,I,T,L); ok(s.st!==S.HANG&&s.y<=L.boxes[6][1]+.01,'and jump takes her up over it'); }
{ const s=S.makeState(L),I=S.makeInput(); s.x=140; s.y=4; I.x=-1; for(let k=0;k<60;k++) S.step(s,I,T,L); s.heat=3; let c=0; for(let k=0;k<120;k++){ S.step(s,I,T,L); c+=s.ev&S.EV_COOL?1:0; } ok(c===3,'standing on the ground costs all her heat within two seconds'); }
{ let good=0; for(let late=1;late<=8;late++){ const s=S.makeState(L); s.x=27; s.y=S.floorAt(L,27); s.vx=10; const I=S.makeInput(); I.x=1; let left=0; for(let k=0;k<60;k++){ if(s.st===S.AIR) left++; I.jump=left>=late&&left<late+3; const w=s.vy; S.step(s,I,T,L); if(s.ev&S.EV_JUMP&&s.vy<-15){ good++; break; } if(left>12) break; } } ok(good>=5,`coyote time: a jump up to ${good} steps late off an edge still works`); }
// 5. a sloppy expert: the pilot's plan, but every input arrives late by a random 2 to 8 steps that keeps changing
{ const {pilot}=require('./pilot.js'), out=[]; for(let r=0;r<30;r++){ const s=S.makeState(L),I=S.makeInput(),J=S.makeInput(),q=[]; let d=2+rnd(7), far=0, since=0; for(let k=0;k<60*180&&!s.done;k++){ if(s.x>far+.5){ far=s.x; since=k; } if(k-since>90) clumsy(s,I,k); else pilot(s,I,L); q.push([I.x,I.y,I.jump,I.dash]); if(k%30===0) d=2+rnd(7); const o=q[Math.max(0,q.length-1-d)]; J.x=o[0]; J.y=o[1]; J.jump=o[2]; J.dash=o[3]; S.step(s,J,T,L); } out.push(s.done?s.n/60:999); }
  out.sort((a,b)=>a-b); ok(out[29]<180,`with 33 to 133 ms of wandering delay the same plan (falling back to the clumsy player when stuck) finishes 30 of 30: best ${out[0].toFixed(1)} s, middle ${out[15].toFixed(1)} s, worst ${out[29].toFixed(1)} s`); }
console.log(bad?`\n${bad} FAILED`:'\nALL PASS'); process.exit(bad?1:0);
