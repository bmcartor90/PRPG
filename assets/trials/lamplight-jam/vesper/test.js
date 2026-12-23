// node test.js : proves the claims in PITCH.md against sim.js. Exit code 1 if anything fails.
'use strict';
const S=require('./sim.js'),{bot}=require('./bot.js'); const {ST,TUNING:T,LEVEL:L}=S; let bad=0;
const claim=(ok,what,note)=>{ if(!ok)bad++; console.log((ok?'PASS  ':'FAIL  ')+what+(note?'  ['+note+']':'')); };
const inWall=s=>{ if(s.st===ST.SWING||s.st===ST.CROSS)return hitBody(s,1.0); return hitBody(s,S.bodyH(s,T)); };
const hitBody=(s,h)=>S.hitSolid(L,s.x,s.y-.05,T.halfW-.03,h-.1)>=0;
const snap=s=>JSON.stringify(s);
const sleep=s=>Object.values(s).every(v=>typeof v==='number'?isFinite(v):typeof v==='boolean'||Array.isArray(v)&&v.every(isFinite));
// 1. the whole level, played by the scripted player
function play(max){ const s=S.newState(L,T),I=S.newInput(); let wall=0,under=0,seen={},h=0,moves=0; const keys=Object.keys(s).length, log=[];
  while(s.tick<max&&!s.done){ bot(s,I,L,S); log.push({...I}); S.step(s,I,T,L); if(inWall(s))wall++; if(s.y>S.groundY(L,s.x)+.06)under++; seen[s.st]=1; for(const v of[s.x,s.y,s.vx,s.vy,s.glow])h=(Math.imul(h,31)+Math.round(v*1e6))|0; }
  return {s,wall,under,seen,h,log,grew:Object.keys(s).length-keys}; }
const a=play(60*60),b=play(60*60),s=a.s;
claim(s.done&&s.lit===L.lamps.length,'the level can be finished, all lamps lit',`${(s.endTick/60).toFixed(1)} s, ${s.got}/${L.motes.length} motes`);
claim(a.h===b.h&&snap(a.s)===snap(b.s),'two identical runs give identical state on every tick','hash '+a.h);
{ const r=S.newState(L,T); for(const i of a.log)S.step(r,i,T,L); claim(snap(r)===snap(a.s),'replaying only the recorded inputs reproduces the run'); }
{ const r=S.newState(L,T),I=S.newInput(); let c=null; for(let i=0;i<500;i++){ if(i===250)c=JSON.parse(snap(r)); bot(r,I,L,S); S.step(r,I,T,L); } for(let i=250;i<500;i++){ bot(c,I,L,S); S.step(c,I,T,L); } claim(snap(c)===snap(r),'state saved as plain data mid-run and restored continues identically'); }
claim(a.wall===0&&a.under===0,'she is never inside a wall or the ground on that run');
claim(a.grew===0&&sleep(s),'state holds only numbers, booleans and fixed arrays; no field is added while running');
// 2. every signature move really happened on that run
for(const[k,n]of[['nLeaf','lands on leaves opened by light'],['nSkid','ground slide'],['nLeap','leap off a wall'],['nSwing1','one-handed lantern swing'],['nSwing2','two-handed vine swing'],['nCross','rope crossing, hand over hand'],['nFlare','flare'],['nZip','flare along the rope without letting go'],['nGloom','flare scatters the moths'],['nPod','bounce pod'],['nRoll','flip out of a hold']])claim(s[k]>0,'move happens: '+n,s[k]+'x');
// 3. the rules, one at a time
const put=(x,y,o)=>Object.assign(S.newState(L,T),{x,y,mote:new Array(S.MAX.MOTE).fill(1)},o||{}); const run=(s,n,I)=>{ const i=Object.assign(S.newInput(),I); for(let k=0;k<n;k++)S.step(s,i,T,L); return s; };
{ const d=run(put(27.6,8,{st:ST.AIR,vx:8,glow:0,lampT:new Array(8).fill(-1)}),24,{right:true}), e=run(put(27.6,8,{st:ST.AIR,vx:8,glow:.6}),24,{right:true}); const l=put(27.6,8,{st:ST.AIR,vx:8,glow:.6}); let on=0; for(let k=0;k<40;k++){ run(l,1,{right:true}); if(l.onLeaf===0)on=1; } const m=put(27.6,8,{st:ST.AIR,vx:8,glow:0}); let on2=0; for(let k=0;k<40;k++){ run(m,1,{right:true}); if(m.onLeaf===0)on2=1; } claim(on===1&&on2===0,'a leaf holds her when she carries light and does not when her light is out'); }
{ const q=put(81.2,1,{glow:.3}),t=[]; for(let k=0;k<200;k++){ run(q,1,{}); for(let i=4;i<9;i++)if(t[i]===undefined&&q.leafO[i]>.35)t[i]=k; } claim([5,6,7,8].every(i=>t[i]>t[i-1]),'lighting the lamp unrolls the path leaf by leaf, near to far','ticks '+t.slice(4).join(' ')); 
  const u=put(83,1,{glow:.3,lampT:new Array(8).fill(-1)}); u.lampT[2]=3; let any=0; for(let k=0;k<50;k++){ run(u,1,{}); if(u.leafO[4]>.1)any=1; } claim(!any,'that path is shut without a wave or a flare'); }
{ const q=put(103,11,{vy:2,st:ST.AIR}); let led=0; for(let k=0;k<150;k++){ run(q,1,{right:true}); if(q.y<=1.01&&q.st===ST.GROUND)led=1; } claim(led===1,'a missed jump is a detour: the pod under the far side puts her back on top'); }
{ const q=put(103.5,2.2,{st:ST.AIR,vx:6,vy:1}); let led=0; for(let k=0;k<30&&!led;k++){ run(q,1,{right:true}); if(q.st===ST.LEDGE)led=Math.abs(q.gy-1)<1e-9&&Math.abs(q.gx-(105-T.halfW))<.01?1:-1; } claim(led===1,'ledge grab puts her hands exactly on the corner'); }
{ const g=x=>{ const q=put(x,0,{glow:0}); q.y=S.groundY(L,x); return q; }; const q=g(131.5),r=g(131.5); run(q,70,{right:true}); run(r,22,{right:true}); run(r,48,{right:true,down:true}); claim(Math.abs(r.vx)>Math.abs(q.vx)&&r.vx>13,'sliding down the hill beats running down it',`${r.vx.toFixed(1)} against ${q.vx.toFixed(1)} tiles/s`); }
{ const f=n=>{ const q=put(24,9.8,{x:75,y:1}); q.x=83.9; q.y=1; q.vx=9; let left=0,j=0; for(let k=0;k<30;k++){ const was=q.st; run(q,1,{right:true,jump:left>0&&left>=n}); if(q.st===ST.AIR)left++; if(q.nJump)j=1; } return j; }; claim(f(4)===1&&f(12)===0,'coyote time: a jump 4 ticks after the edge works, 12 ticks after does not'); }
{ const q=put(5,9.0,{st:ST.AIR,vy:8}); run(q,1,{}); run(q,3,{jump:true}); run(q,8,{jump:true}); claim(q.nJump===1,'jump buffer: a press just before landing still jumps'); }
{ const f=fl=>{ const q=put(1.5,10,{glow:.6}); run(q,20,{right:true}); const x=q.x; run(q,12,{right:true,flare:fl}); return q.x-x; }; claim(f(true)>f(false)*1.6,'a flare from a run is a burst of speed, not just a flash',`${f(true).toFixed(1)} against ${f(false).toFixed(1)} tiles in 0.2 s`); }
// 4. an hour of button mashing cannot break it
{ let wall=0,under=0,nan=0,stuck=0,first='',n=0; for(let r=0;r<60;r++){ let z=(r+1)*2654435761>>>0; const rnd=()=>{ z^=z<<13; z>>>=0; z^=z>>>17; z^=z<<5; z>>>=0; return z/4294967296; }; const q=S.newState(L,T),I=S.newInput(); if(r%2){ q.x=r*2.8; q.y=-9; q.st=ST.AIR; if(S.hitSolid(L,q.x,q.y,.3,1.5)>=0)q.x+=3; } for(let k=0;k<3600;k++){ if(rnd()<.10){ I.right=rnd()<.62; I.left=!I.right&&rnd()<.7; I.down=rnd()<.15; I.up=rnd()<.2; } if(rnd()<.12)I.jump=!I.jump; if(rnd()<.05)I.flare=!I.flare; S.step(q,I,T,L); n++; if(inWall(q)){ wall++; if(!first)first=`run ${r} tick ${k} st ${q.st} x ${q.x.toFixed(2)} y ${q.y.toFixed(2)}`; } if(q.y>S.groundY(L,q.x)+.06&&!inWall(q))under++; if(!isFinite(q.x+q.y+q.vx+q.vy+q.glow))nan++; } }
  claim(wall===0&&under===0&&nan===0,`random buttons, ${n/3600} minutes: never in a wall, never under the ground, never NaN`,wall+under+nan?`${wall} ${under} ${nan} ${first}`:''); }
// 5. from anywhere, holding right (plus jump at the first pool) is enough to get out of the water
{ let out=0,tot=0; for(const x of[29,34,38,60,66,89,95,113,117]){ tot++; const q=put(x,0); q.y=S.groundY(L,x); q.glow=0; const I=S.newInput(); for(let k=0;k<1200;k++){ I.right=true; I.jump=x<45&&(k%40)<20; S.step(q,I,T,L); if(q.y<2||x<45&&q.x>43){ out++; break; } } } claim(out===tot,'no dead ends: from every pool, with no light at all, she gets back up',out+'/'+tot); }
console.log(bad?`${bad} FAILED`:'all passed'); process.exitCode=bad?1:0;
