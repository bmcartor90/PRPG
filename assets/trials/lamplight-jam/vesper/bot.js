// The attract-mode player. A pure function of the state: writes one input, remembers nothing.
'use strict';
function bot(s,I,L,SIM_){
  const ST=SIM_.ST, x=s.x, y=s.y; I.left=I.right=I.up=I.down=I.jump=I.flare=false;
  if(s.done)return;
  const free=!s.jumpWas; I.right=true;
  if(s.st===ST.GROUND||s.st===ST.SKID){
    const at=(a,b)=>x>a&&x<b;
    if(at(16.6,21.6)&&y>8.5)I.down=true;                                        // slide under the log
    else if(at(131.5,146))I.down=true;                                          // ride the hill
    let j=at(26.1,27.6)&&y<11.5;
    if(s.onLeaf>=0&&s.onLeaf<9){ const p=L.leaves[s.onLeaf]; j=j||x>p[0]+.3; if(s.onLeaf===3)j=false; }
    j=j||at(48.4,49.4)&&y>5||at(53.4,54.4)&&y<3||at(83.2,84.2)&&y<3||at(109.8,111.3)&&y<3||at(151.2,152.2);
    j=j;
    if(at(40.4,41)&&y>12)j=true;
    if(j&&free&&s.t>.03)I.jump=true;
  } else if(s.st===ST.AIR||s.st===ST.FLARE){
    if(s.vy<0&&s.jumpWas&&!((x>28&&x<45||x>85&&x<104)&&s.vy>-13))I.jump=true;                  // full height, but a short hop under the trunk
    if(x>27&&x<40||x>84.3&&x<102){                                              // steer for the leaf the arc is nearest to
      let best=9, off=0; for(let i=0;i<L.leaves.length;i++){ const p=L.leaves[i], dy=p[1]-y, q=s.vy*s.vy+2*60*dy; if(q<0)continue; const e=p[0]-(x+s.vx*(-s.vy+Math.sqrt(q))/60); if(Math.abs(e)<Math.abs(best)){ best=e; off=e; } }
      I.right=off>.15; I.left=off<-.2; }
    if(x>46&&x<51&&y<9.8||x>159&&x<165){ I.right=s.d>0; I.left=!I.right; }      // in a chimney: keep going the way the leap went
  } else if(s.st===ST.LEDGE){ if(s.t<.35)I.right=false; }
  else if(s.st===ST.WALL){ I.right=s.d>0; I.left=s.d<0; if(s.t>.05&&free&&(x<60||x>158))I.jump=true; }
  else if(s.st===ST.SWING){ I.right=s.om>0||s.t<.1; I.left=!I.right; if(s.th>.42&&s.om>0&&free)I.jump=true; }
  else if(s.st===ST.CROSS){ if(x>113.6&&s.gloomT[0]<=0&&x<119&&y<2)I.flare=!s.flareWas; if(x>122.9){ I.down=true; }; }
}
if(typeof module!=='undefined')module.exports={bot};
