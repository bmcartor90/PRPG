'use strict';
// Players made of rules. They read the state and fill the input, nothing else.
var G = globalThis.G = globalThis.G || {};
{
const zero=I=>{ I.x=I.y=0; I.jump=I.sword=I.shield=I.swap=false; };
// holds Right, taps Jump. a steps down, b steps a beat
function masher(s,I,a,b){ zero(I); I.x=1; I.jump=s.n%(b||20)<(a||10); }
// the same, and taps Sword on another beat
function clumsy(s,I,a,b,c){ masher(s,I,a,b); I.sword=s.n%(c||26)<4; }
// Plays the level well. It finds lips, slopes, ropes and walls by reading the level, so moving things does not break it.
const inn=(v,a,b)=>v>a&&v<b;
function lipAhead(L,x){ const f=L.floor; for(let i=1;i<f.length;i++) if(f[i][0]===f[i-1][0]&&f[i][1]>f[i-1][1]+2&&f[i][0]>x-0.1) return f[i][0]-x; return 99; }
function slopeAhead(L,x){ const f=L.floor; for(let i=1;i<f.length;i++) if(f[i][0]>f[i-1][0]&&(f[i][1]-f[i-1][1])/(f[i][0]-f[i-1][0])>0.3){ let e=f[i][0]; for(let j=i+1;j<f.length&&f[j][0]>f[j-1][0]&&f[j][0]<f[i][0]+13;j++) e=f[j][0]; if(x>f[i-1][0]-1&&x<e) return f[i][1]-f[i-1][1]; } return 0; }
function shaft(s,L){ for(let d=1;d<7;d+=0.5) if(G.boxHit(s,L,s.x-s.wd*d,s.y-1.2,0.3,1)>=0) return true; return false; }
// o: {burst:0|1, fight:0|1}. With both 0 she never touches Sword or Shield until the heart, except to ride. fluent uses both.
const BOTH={burst:1,fight:1}, PLAIN={burst:0,fight:0}, ONLYB={burst:1,fight:0}, ONLYF={burst:0,fight:1};
function knotAhead(s,L,x,y){ let d=99; for(let i=0;i<L.boxes.length;i++){ const b=L.boxes[i]; if(b[4]>1&&s.knot[b[4]-2]===0&&b[0]-x>-0.3&&b[0]-x<d&&y>b[1]&&y-1.5<b[3]) d=b[0]-x; } return d; }
function fluent(s,I,L){ play(s,I,L,BOTH); fighter(s,I,L); }
function play(s,I,L,o){
  const ST=G.ST, T=G.TUNING, x=s.x, y=s.y, tap=s.n%6<3, lip=lipAhead(L,x), sl=slopeAhead(L,x); zero(I); I.x=1;
  let foe=-1, fd=99; for(let i=0;i<L.foes.length;i++) if(s.fhp[i]>0){ const d=s.fx[i]-x; if(d>-1&&d<fd&&Math.abs(s.fy[i]-y)<5){ fd=d; foe=i; } }
  const kind=foe>=0?L.foes[foe][0]:0; let k;
  switch(s.st){
  case ST.GROUND: case ST.SLIDE: case ST.RIDE:
    if(sl>0){ I.y=1; I.shield=sl>8&&(s.st===ST.RIDE||tap); }
    if(lip<1) I.jump=true;
    for(k=0;k<L.ropes.length;k++) if(inn(L.ropes[k][0]-x,-0.5,3.8)&&L.ropes[k][1]>y-1) I.jump=s.vx<12.5&&L.ropes[k][0]-x>2.6;      // onto a rope: a hop when slow, just run off when fast
    for(k=0;k<L.hooks.length;k++) if(inn(L.hooks[k][0]-x,3,5.2)&&inn(y-L.hooks[k][1],2,6)) I.jump=true;
    if(s.leafOn>=0){ const p=L.leaves[s.leafOn]; if(x>p[0]+.3)I.jump=true; }
    for(k=0;k<L.bows.length;k++) if(inn(L.bows[k][0]-x,.3,2.6)) I.jump=true;
    { const kd=knotAhead(s,L,x,y); let nk=0; for(k=0;k<6;k++)if(s.knot[k]>0)nk++;       // knots: cut one, burst through the next
      if(kd<9){ if(I.y&&s.st===ST.RIDE)break; if((o.fight&&(nk%2===0||!o.burst||!T.ruleBurst))){ if(kd<1.9&&kd>0)I.sword=tap; } else if(o.burst&&T.ruleBurst&&kd<2.2){ I.shield=tap; I.y=0; } } }
    if(kind===2&&inn(fd,2.4,6)&&!I.y) I.jump=true;
    if(kind===3&&fd<4) I.sword=tap;
    break;
  case ST.AIR:
    I.jump=s.vy<0;
    if(o.burst&&T.ruleBurst&&s.burst&&s.vx>6&&inn(s.vy,-4,5)) for(k=0;k<L.leaves.length;k++) if(L.leaves[k][3]===-2&&inn(L.leaves[k][0]-x,4,13)&&s.leaf[k]<.1) I.shield=tap;       // only the flash opens this one
    if(s.lock>0||s.vx<-4&&s.wd>0) I.x=s.face;
    for(k=0;k<L.ropes.length;k++) if(inn(x,L.ropes[k][0]+1,L.ropes[k][2]-1)&&s.vy>0&&y<L.ropes[k][1]) I.y=1;
    if(kind===3){ I.sword=fd<3&&tap; I.jump=false; }
    break;
  case ST.WALL: { const sh=shaft(s,L); I.jump=(sh?s.vy>-8:s.stT>.1)&&!s.pj; I.x=s.wd; if(I.jump&&sh) I.x=-s.wd; break; }
  case ST.ROPE: k=L.ropes[s.obj]; I.x=x>k[0]+(k[2]-k[0])*.35?0:1; I.y=s.stT<.4&&s.vy>-2?1:0; I.jump=s.stT>.05&&tap; break;
  case ST.VINE: case ST.HOOK: case ST.FOEVINE: I.jump=s.vx>0&&(s.th>.6||s.th>.35&&s.om<.5&&s.stT>.2||s.stT>1.1); break;
  case ST.LINE: I.jump=x>L.lines[s.obj][2]-1.2&&tap; break;
  case ST.BOW: I.x=s.stT<.7?-1:1; I.jump=s.stT>.78&&tap; break;
  case ST.WATER: I.jump=tap; break;
  }
}
// Briar's fighter: what to do about each monster
function fighter(s,I,L){
  const ST=G.ST, T=G.TUNING; if(s.st>ST.BURST&&s.st!==ST.FOEVINE)return; const tap=s.n%5<3; let foe=-1, fd=99;
  for(let i=0;i<L.foes.length;i++) if(s.fhp[i]>0){ const d=s.fx[i]-s.x; if(d>-1&&d<fd&&Math.abs(s.fy[i]-s.y)<4){ fd=d; foe=i; } } if(foe<0)return; const k=L.foes[foe][0], f=s.fk[foe], t=s.ft[foe];
  if(k===2){ if(s.st===ST.GROUND){ if(f>=3||s.fd[foe]>0){ I.jump=false; I.sword=fd<2.6&&tap; } else if(fd<3.5&&fd>0){ I.jump=false; I.y=0; I.shield=s.burst>0&&tap; } else if(fd<7)I.jump=false; } else if(s.st===ST.AIR&&fd<2.4&&f>=3&&s.vy>-6){ I.y=0; I.sword=tap; } }
  let over=false; for(let i=0;i<L.ropes.length;i++) if(inn(L.foes[foe][1],L.ropes[i][0],L.ropes[i][2])) over=true;
  for(let i=0;i<L.leaves.length;i++) if(Math.abs(L.leaves[i][0]-L.foes[foe][1])<3) over=true;                               // a vine over a rope or a leaf path is worth more as a swing
  if(k===1&&!over){ if((f===2||f===1&&t>.42)&&fd<4&&fd>0)I.sword=tap; if(f===3&&fd<2.4&&fd>-.5&&s.st!==ST.FOEVINE)I.sword=tap; }
  if(k===3){ I.jump=false; const lash=f===1&&t>T.heartTell-.13||f===2; if(s.st===ST.GROUND||s.st===ST.SLIDE){ I.x=fd>2?1:0; I.y=0; if(lash){ I.x=0; I.shield=true; I.sword=false; } else I.sword=fd<2.6&&!(f===1&&t>.3)&&tap; if(fd<1.2)I.x=-1; } else if(s.st===ST.AIR){ I.x=fd>1.6?1:0; I.sword=tap&&fd<2.6; } }
}
function plain(s,I,L){ play(s,I,L,PLAIN); }
function burster(s,I,L){ play(s,I,L,ONLYB); }
function swordsman(s,I,L){ play(s,I,L,ONLYF); fighter(s,I,L); if(s.st!==ST_RIDE()&&!I.y&&I.x)I.shield=false; }
const ST_RIDE=()=>G.ST.RIDE;
// the one to show: as fluent, but she changes hands once on the way, between two fights
function attract(s,I,L){ fluent(s,I,L); if(s.x>300&&s.swordHand===0&&s.st===G.ST.GROUND)I.swap=true; }
G.bots=Object.assign(G.bots||{},{zero,masher,clumsy,fluent,plain,burster,swordsman,attract});
}
