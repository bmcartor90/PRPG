// Random fights beside every monster in the real level, with the rule switches in all four settings. Writes what Foes.cs must reproduce.
const fs=require('fs'),G=require('/home/claude/jam/final/sim.js'),L=G.LEVEL,T=G.TUNING,ST=G.ST,EV=G.EV; const RUNS=320,STEPS=600,EVERY=5;
let z=20261222; const R=()=>{ z^=z<<13; z^=z>>>17; z^=z<<5; return (z>>>0)/4294967296; };
const f0=G.makeState(L), fields=Object.keys(f0).map(k=>[k,Array.isArray(f0[k])?f0[k].length:0]), size=fields.reduce((a,f)=>a+Math.max(1,f[1]),0), out=[], runs=[], seen={}; const mark=k=>{ seen[k]=(seen[k]||0)+1; };
for(let r=0;r<RUNS;r++){
  const s=G.makeState(L),I=G.input(),i=r%L.foes.length,f=L.foes[i],kind=f[0]; const rule=(r>>2)%4; T.ruleHeat=rule&1?0:1; T.ruleBurst=rule&2?0:1;
  s.x=f[1]+(R()*10-7); s.y=(kind===1?Math.min(G.floorAt(L,s.x),f[2]+9):G.floorAt(L,s.x))-0.02-R()*3; s.st=ST.AIR; s.vx=R()*16-6; s.heat=Math.floor(R()*4); s.cp=Math.floor(R()*L.checks.length); if(R()<.4)s.hands[0]=1; if(R()<.3)s.swordHand=1;
  if(kind===1&&R()<.5){ s.fk[i]=3; s.fx[i]=s.x+R()*2-1; s.fy[i]=s.y+R(); s.flen[i]=Math.hypot(s.fx[i]-f[1],s.fy[i]-f[2]); }
  if(kind===2){ s.fk[i]=[0,1,2,4][r%4]; s.fx[i]=Math.max(f[3]+1,Math.min(f[4]-1,s.x+R()*6-1)); s.fd[i]=R()<.6?-1:1; }
  const start={rule,x:s.x,y:s.y,vx:s.vx,heat:s.heat,cp:s.cp,h0:s.hands[0],sh:s.swordHand,i,fk:s.fk[i],fx:s.fx[i],fy:s.fy[i],fl:s.flen[i],fd:s.fd[i]}, keys=[]; let c=5,h=0,pst=s.st;
  for(let n=0;n<STEPS;n++){ if(--h<=0){ h=2+Math.floor(R()*16); const toF=Math.sign(s.fx[i]-s.x)||1; const x=R()<.5?toF:R()<.4?-toF:0, y=R()<.2?1:R()<.08?-1:0; c=(x+1)|(y+1)<<2|(R()<.3?16:0)|(R()<.42?32:0)|(R()<.35?64:0)|(R()<.04?128:0); }
    if(s.fk[i]===2&&kind===2&&Math.abs(s.fx[i]-s.x)<2.4&&s.st===ST.GROUND&&r%3===0||kind===3&&s.fk[i]===1&&s.ft[i]>.42&&r%2===0||kind===1&&s.fk[i]===2&&r%3===0)c=5|64;
    keys.push(c); I.x=(c&3)-1; I.y=(c>>2&3)-1; I.jump=!!(c&16); I.sword=!!(c&32); I.shield=!!(c&64); I.swap=!!(c&128); G.step(s,I,T,L);
    for(let q=0;q<L.foes.length;q++)mark('state '+['','vine','hog','heart'][L.foes[q][0]]+' '+s.fk[q]); for(const e of['CUT','HIT','HURT','BOUNCE','BITE','HOGCHARGE','HEARTHIT','BLOCK','BASH','CLANG','TURNGOLD'])if(s.ev&EV[e])mark('event '+e); if(s.ev&EV.BLOCK&&s.parried)mark('parry'); if(s.st===ST.FOEVINE)mark(s.twoHands?'hang two hands':'hang one hand'); if(s.st===ST.FOEVINE&&s.atk===2)mark('cut while hanging'); if(pst===ST.FOEVINE&&s.ev&EV.FLING)mark('fling off a vine'); if(pst===ST.DOWNED&&s.st===ST.GROUND)mark('put back at a flag'); if(s.st===ST.RIDE&&s.ev&EV.BASH)mark('hog hit by a ride'); if(s.atk===3)mark('stab'); if(rule&2&&s.ev&EV.BASH)mark('bash with bursts off'); pst=s.st;
    if(n%EVERY===EVERY-1){ const v=new Float64Array(size); let p=0; for(const [k,m] of fields){ if(m)for(let q=0;q<m;q++)v[p++]=+s[k][q]; else v[p++]=+s[k]; } out.push(Buffer.from(v.buffer)); } }
  runs.push({start,keys}); }
fs.writeFileSync(__dirname+'/t.bin',Buffer.concat(out)); fs.writeFileSync(__dirname+'/t.json',JSON.stringify({fields,size,steps:STEPS,every:EVERY,runs}));
console.log(RUNS+' runs, '+RUNS*STEPS+' steps. What they reached:'); console.log(Object.keys(seen).sort().map(k=>k+' '+seen[k]).join(', '));
