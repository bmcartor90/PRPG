// Runs the pilot and writes its inputs to replay.js: [code, frames, code, frames...]
const S=require('./sim.js'),{LEVEL:L}=require('./level.js'),{pilot}=require('./pilot.js');
const s=S.makeState(L),I=S.makeInput(),r=[]; let p=-1;
for(let k=0;k<60*60&&s.doneN<1;k++){ pilot(s,I,L); const c=(I.x+1)+(I.y+1)*3+(I.jump?9:0)+(I.dash?18:0); if(c===p) r[r.length-1]++; else { r.push(c,1); p=c; } S.step(s,I,S.TUNING,L); }
require('fs').writeFileSync(__dirname+'/replay.js',"'use strict';\n// Recorded inputs for the attract run and the ghost. code = (x+1) + 3(y+1) + 9 jump + 18 dash, then how many steps.\nconst REPLAY="+JSON.stringify(r)+";\nif(typeof module!=='undefined') module.exports={REPLAY};\n");
console.log('recorded',s.done,(s.n/60).toFixed(2)+'s',r.length/2,'runs, chain',s.bestCombo);
