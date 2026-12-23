// node export_trace.js : plays the attract run through the real JavaScript sim and writes what the C# must reproduce.
//   csharp/trace/trace.json  the field list, tuning, level and the buttons of every step
//   csharp/trace/trace.bin   every state number after every step, little-endian doubles, in field order. Step 0 is the starting state
'use strict';
const fs=require('fs'), G=require('./sim.js'); require('./bots.js'); require('./replay.js'); const L=G.LEVEL, T=G.TUNING, s=G.makeState(L), I=G.input();
const fields=Object.keys(s).map(k=>[k,Array.isArray(s[k])?s[k].length:0]), size=fields.reduce((a,f)=>a+Math.max(1,f[1]),0), rows=[], keys=[];
const snap=()=>{ const r=new Float64Array(size); let p=0; for(const [k,n] of fields){ if(n) for(let i=0;i<n;i++) r[p++]=+s[k][i]; else r[p++]=+s[k]; } rows.push(Buffer.from(r.buffer)); };
snap(); for(let k=0;k<60*150&&s.doneN<90;k++){ G.bots.attract(s,I,L); if(s.done){ I.x=I.y=0; I.jump=I.sword=I.shield=I.swap=false; } keys.push((I.x+1)|(I.y+1)<<2|(I.jump?16:0)|(I.sword?32:0)|(I.shield?64:0)|(I.swap?128:0)); G.step(s,I,T,L); snap(); }
// a second stretch of random buttons, so the port is also checked off the good line
const r2=[]; { let seed=4242; const rnd=n=>{ seed=(Math.imul(seed,1664525)+1013904223)>>>0; return (seed>>>10)%n; }; let c=5,h=0; for(let k=0;k<3600;k++){ if(--h<=0){ h=3+rnd(22); c=rnd(4)>0?2:rnd(3); c|=[1,1,1,0,2][rnd(5)]<<2; if(rnd(2))c|=16; if(!rnd(3))c|=32; if(!rnd(4))c|=64; if(!rnd(20))c|=128; } r2.push(c); } }
const run2=[]; for(let q=0;q<L.checks.length;q++){ const a=G.makeState(L); a.x=L.checks[q][0]; a.y=L.checks[q][1]-0.01; const off=q*271; for(let k=0;k<1500;k++){ const c=r2[(k+off)%r2.length]; I.x=(c&3)-1; I.y=(c>>2&3)-1; I.jump=!!(c&16); I.sword=!!(c&32); I.shield=!!(c&64); I.swap=!!(c&128); G.step(a,I,T,L); } run2.push(fields.flatMap(([k,n])=>n?a[k].map(Number):[+a[k]])); }
fs.mkdirSync(__dirname+'/csharp/trace',{recursive:true}); fs.writeFileSync(__dirname+'/csharp/trace/trace.bin',Buffer.concat(rows));
fs.writeFileSync(__dirname+'/csharp/trace/trace.json',JSON.stringify({steps:keys.length,size,fields,keys,tuning:T,level:L,randomKeys:r2,randomSteps:1500,randomShift:271,randomEnd:run2}));
console.log('wrote '+keys.length+' steps of '+size+' numbers, finished at step '+(s.n-s.doneN)+', and '+run2.length+' random runs of 1500 steps');
