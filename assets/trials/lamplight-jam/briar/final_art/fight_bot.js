// Briar: the fluent bot, but it fights what it meets. o={v:1 vines,h:1 hogs,b:1 heart,hd:2.2,gx:2}
var G=globalThis.G=globalThis.G||{};{const ST=G.ST,T=G.TUNING;
function fighter(s,I,L,o){ G.bots.fluent(s,I,L); if(s.st>ST.BURST&&s.st!==ST.FOEVINE)return; const tap=s.n%5<3; let foe=-1,fd=99; for(let i=0;i<L.foes.length;i++)if(s.fhp[i]>0){const d=s.fx[i]-s.x;if(d>-1&&d<fd&&Math.abs(s.fy[i]-s.y)<4){fd=d;foe=i}} if(foe<0)return; const k=L.foes[foe][0],f=s.fk[foe],t=s.ft[foe];
 if(k===2&&o.h){ if(s.st===ST.GROUND){ if(f>=3||s.fd[foe]>0){I.jump=false;I.sword=fd<2.6&&tap;} else if(fd<o.hd&&fd>0){I.jump=false;I.y=0;I.shield=s.burst>0&&tap;} else if(fd<7)I.jump=false; } else if(s.st===ST.AIR&&fd<2.4&&(f>=3)&&s.vy>-6){I.y=0;I.sword=tap;} }
 if(k===1&&o.v&&(f===2||f===1&&t>.42)&&fd<4&&fd>0){I.sword=tap;}
 if(k===1&&o.v&&f===3&&fd<2.4&&fd>-.5&&s.st!==ST.FOEVINE)I.sword=tap;
 if(k===3&&o.b){ I.jump=false; const lash=f===1&&t>T.heartTell-.13||f===2; if(s.st===ST.GROUND||s.st===ST.SLIDE){ I.x=fd>o.gx?1:0; I.y=0; if(s.atk===4&&lash||lash){I.x=0;I.shield=true;I.sword=false;} else I.sword=fd<2.6&&!(f===1&&t>.3)&&tap; if(fd<1.2)I.x=-1; } else if(s.st===ST.AIR){I.x=fd>1.6?1:0;I.sword=tap&&fd<2.6;} }
}
G.bots.fighter=fighter;}
