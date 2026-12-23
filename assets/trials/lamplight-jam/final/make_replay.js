// node make_replay.js : plays the fluent bot through the real sim and writes replay.js, the attract run. Run it again after any change to the sim, the level or the bot.
'use strict';
require('./sim.js'); require('./bots.js'); const fs=require('fs'), L=G.LEVEL, T=G.TUNING, s=G.makeState(L), I=G.input(), runs=[]; let last=-1;
while(s.n<60*150&&s.doneN<30){ (G.bots.attract||G.bots.fluent)(s,I,L); const c=(I.x+1)|(I.y+1)<<2|(I.jump?16:0)|(I.sword?32:0)|(I.shield?64:0)|(I.swap?128:0); if(c===last)runs[runs.length-1]++; else{ runs.push(c,1); last=c; } G.step(s,I,T,L); }
fs.writeFileSync(__dirname+'/replay.js',"'use strict';\n// The attract run: [buttons, steps, ...]. Written by make_replay.js.\nvar G=globalThis.G=globalThis.G||{};\nG.REPLAY={done:"+s.done+",steps:"+s.n+",x:"+s.x.toFixed(4)+",runs:["+runs.join(',')+"]};\n");
console.log(s.done?'finished in '+((s.n-s.doneN)/60).toFixed(1)+' s':'DID NOT FINISH, x '+s.x.toFixed(1),runs.length/2,'runs');
