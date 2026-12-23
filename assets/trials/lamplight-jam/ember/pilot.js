'use strict';
// Plays the level well, by rule. Used to record the attract run (record.js). Reads the state, fills the input.
const P=require('./sim.js');
const inn=(v,a,b)=>v>a&&v<b;
function pilot(s,I,L){
  const x=s.x,y=s.y; I.x=1; I.y=0; let j=false,d=false; const rise=s.vx>0?-s.vy/s.vx:-9;
  switch(s.st){
  case P.GROUND: case P.SLIDE:
    if(inn(x,8.5,24)||inn(x,72,93)||inn(x,206,240)||x>287) I.y=1;
    if(inn(x,28.2,29)||inn(x,95.2,96)||inn(x,240.2,241)||inn(x,151,152)) j=true;
    if(inn(x,63.5,67.8)||inn(x,280,283.8)) d=s.stT>.03;
    if(inn(x,190.2,192.5)) j=true;
    break;
  case P.AIR:
    j=s.vy<0&&!inn(x,191,199.6)||inn(x,150,180); if(s.lock>0||(inn(x,54,58.3)||inn(x,270,275))&&s.vx<-4) I.x=s.face;
    if(inn(x,99,101.3)||inn(x,109,114)||inn(x,243,247.6)||inn(x,191.2,199)&&s.stT>.05&&P.findPeg(s,I,P.TUNING,L)>=0) d=true;
    if(inn(x,181,184.4)&&s.vy>-6) d=true;
    if(x>268&&x<276&&y<-4&&s.vx<0) I.x=-1;
    break;
  case P.VINE: j=s.th>.6&&s.om>0||s.stT>.3&&s.th>.4&&s.om<.4&&s.om>0; break;
  case P.WALL: if(s.stT>.12||s.vy>-5){ j=s.n%4<2; I.x=inn(x,52,60)||inn(x,267,277)?-s.wd:s.wd; } break;
  case P.SLING: { const up=inn(x,188,200); d=!(s.stT>.12&&(up?s.vy<0&&rise>(y<-16?1.3:3.2):rise>.55&&rise<1.5&&s.th>.35)); break; }
  case P.WIRE: j=false; break;
  }
  I.jump=j; I.dash=d;
}
if(typeof module!=='undefined') module.exports={pilot};
