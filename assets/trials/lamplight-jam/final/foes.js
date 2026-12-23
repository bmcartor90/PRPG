'use strict';
// LAMPLIGHT foes (Briar): the assassin vine, the bramble hog, the bramble heart; sword, stab, guard, bash, and being hit.
// Red is theirs, gold is yours: a monster that has spent its attack is open (gold) and can be swung on, cut or bounced on.
// Runs after core.js. Same rules: flat state, no closures, no allocation in a step.
var G = globalThis.G = globalThis.G || {};
{
const DT=G.DT, ST=G.ST, EV=G.EV, clamp=G.clamp, sgn=G.sgn, NF=G.MAX.FOE;
// monster states, in s.fk[i]. s.ft[i] is seconds in the state.
const VK={IDLE:0,TELL:1,LUNGE:2,STUCK:3,BACK:4,CUT:5,HELD:6}, HK={WALK:0,TELL:1,CHARGE:2,SKID:3,FLIP:4,DEAD:5}, BK={SHELL:0,TELL:1,LASH:2,REEL:3,DEAD:4};
G.VK=VK; G.HK=HK; G.BK=BK;
G.FIELDS.push(['fd',NF],['fax',NF],['fay',NF],['flen',NF],        // facing; where it aims (after the bite: the end point); length of a stuck vine
  ['inv',0,0],['atkMask',0,0],['atkHits',0,0],['lungeC',0,0],['parried',0,0],['kills',0,0]);   // mercy after a hit; foes this swing already struck; swings that landed in a row; wait before the next lunge
Object.assign(G.TUNING,{
  // Agility: the sword as movement
  cutWind:0.04, cutEnd:0.17, cutTime:0.28, cutReach:1.75, lungeV:12.6, lungeAdd:1.6, lungeWait:0.40, hitV:13.2, hitAdd:2.4, killAdd:6.5, hitLift:7.5, stabV:20, stabBounce:17.6, bellyBounce:19.5,
  // Body: what she can take and give
  knockX:7, knockY:9.5, knockLock:0.22, hurtShow:0.35, mercy:1.0, hurtHeat:2, downTime:0.5, shove:8, foeSwingG:46, foePump:1.6, foeFlingX:1.18, foeFlingY:8,
  // Mind: how early a tell shows, how wide a parry is
  foeVineTell:0.50, hogTell:0.50, heartTell:0.55, parryTime:0.20,
  // the monsters
  foeVineSee:10, foeVineLead:0.42, foeVineLock:0.14, foeVineV:38, foeVineReach:8.4, foeVineStuck:1.25, foeVineStun:2.0, foeVineBack:0.7, foeVineHead:0.42, foeVineGrab:0.72,
  hogWalk:1.6, hogSee:8.5, hogRun:9.8, hogTime:1.0, hogSkid:0.55, hogFlip:2.4, hogW:0.85, hogH:1.05,
  heartHp:10, heartR:1.05, heartLash:0.34, heartLashR:3.0, heartReel:1.4, heartBear:3, heartWall:0.35, heartWallV:8 });          // heartBear: hits it takes before it lashes out; heartWall: its briars close the way this far past its middle

G.foesInit=function(s,L){ for(let i=0;i<L.foes.length;i++)resetFoe(s,L,i,true); };
function resetFoe(s,L,i,full){
  const f=L.foes[i], k=f[0]; s.fk[i]=0; s.ft[i]=0; s.fvx[i]=0; s.fvy[i]=0; s.fd[i]=-1; s.fax[i]=0; s.fay[i]=0; s.flen[i]=0; s.fx[i]=f[1]; s.fy[i]=f[2];
  if(k===1){ s.fy[i]=f[2]+f[3]*f[4]; s.flen[i]=f[3]; } if(full||k!==3)s.fhp[i]=k===3?G.TUNING.heartHp:1;
}
function mode(s,i,k){ s.fk[i]=k; s.ft[i]=0; }

// ---- being hit
function hurt(s,T,L,from){                      // from: the side she is thrown to. False when she could not be hit.
  if(s.inv>0||s.st===ST.BURST||s.st===ST.DOWNED||s.st===ST.WIN||s.st===ST.VAULT||s.done)return false;
  const down=s.heat<=0&&T.ruleHeat!==0; s.inv=T.mercy; s.hurtT=T.hurtShow; s.atk=0; s.atkHits=0; s.turnT=0; s.low=false; s.cut=false; s.coy=0; s.wallC=0; s.hits++; s.stop=5;
  letGo(s); G.gain(s,T,-T.hurtHeat); s.combo=0;
  if(down){ G.go(s,ST.DOWNED); s.leafOn=-1; s.falls++; } else { G.toAir(s); s.lock=T.knockLock; }
  s.vx=from*T.knockX; s.vy=-T.knockY; s.y-=0.03; s.cool=0.25; s.coolId=-1; G.emit(s,EV.HURT,s.x,s.y-0.9,1); return true;
}
function letGo(s){ if(s.st===ST.FOEVINE&&s.obj>=0&&s.fk[s.obj]===VK.HELD){ s.fk[s.obj]=VK.BACK; s.ft[s.obj]=-0.4; } }
function guards(s,side){ return s.atk===4&&s.face===side; }      // side: where the blow comes from
function reward(s,T,i){ G.touch(s,T,G.ID.FOE+i); s.burst=1; s.heatT=0; }

// ---- her blade
G.foesAct=function(s,I,T,L){
  if(I.shield&&s.atk>0&&s.atk<3&&s.atkT>=T.cutEnd)s.atk=0;        // the shield may cut a swing's recovery short
  if(s.sbuf<=0||s.done)return;
  if(s.atk===4)s.atk=0;                                           // a guard opens into a cut
  if(s.atk===3||s.atk&&s.atkT<T.cutEnd+0.02)return;
  if(s.st===ST.BURST||s.st===ST.WALL||s.st===ST.HANG||s.st===ST.WATER)return;                        // the press waits in the buffer
  if(G.handOf(s,1)<0){                                            // the draw is the first cut
    if(s.hands[0]===3&&s.hands[1]===3){ if(s.st!==ST.FOEVINE&&G.toysOpen)G.toysOpen(s); else { s.hands[s.swordHand]=0; s.twoHands=false; } } else if(s.hands[0]!==0&&s.hands[1]!==0)G.stow(s,2);
    if(G.draw(s,1)<0)return;
  }
  const feet=s.st===ST.GROUND||s.st===ST.SLIDE||s.st===ST.RIDE; s.sbuf=0; s.atkT=0; s.atkMask=0; s.atkN=s.atk&&s.atk<3?s.atkN+1:0;
  if(s.st===ST.AIR&&I.y>0){ s.atk=3; s.vx*=0.75; s.cut=false; G.emit(s,EV.CUT,s.x,s.y-0.4,1); return; }
  s.atk=feet?1:2;
  if(s.st===ST.GROUND||s.st===ST.AIR){
    if(I.x&&I.x*s.vx>-T.turnMin){ s.face=I.x; s.turnT=0; }
    if(s.lungeC<=0){ s.lungeC=T.lungeWait; s.vx=s.face*Math.min(T.maxV,Math.max(T.lungeV,s.vx*s.face+T.lungeAdd)); if(s.st===ST.AIR&&s.vy>0)s.vy*=0.4; }
  }
  G.emit(s,EV.CUT,s.x+s.face*0.8,s.y-0.9,1);
};
function segBox(ax,ay,bx,by,x0,y0,x1,y1){ for(let k=0;k<=14;k++){ const u=k/14, x=ax+(bx-ax)*u, y=ay+(by-ay)*u; if(x>x0&&x<x1&&y>y0&&y<y1)return true; } return false; }
function strike(s,T,L,x0,y0,x1,y1,stab){        // everything the blade is in. True when it bit something.
  let hit=false;
  for(let i=0;i<L.foes.length;i++){
    if(s.atkMask&(1<<i)||s.fhp[i]<=0)continue; const f=L.foes[i], k=f[0], ex=s.fx[i], ey=s.fy[i]; let ok=false, cx=ex, cy=ey;
    if(k===1){ if(i!==s.obj&&segBox(f[1],f[2],ex,ey,x0,y0,x1,y1)){ ok=true; cutVine(s,i); cy=clamp(s.y-1,Math.min(f[2],ey),Math.max(f[2],ey)); cx=f[1]+(ex-f[1])*(Math.abs(ey-f[2])>0.1?(cy-f[2])/(ey-f[2]):1); } }
    else if(k===2){
      if(ex+T.hogW>x0&&ex-T.hogW<x1&&f[2]>y0&&f[2]-T.hogH<y1){
        cy=f[2]-0.6;
        if(s.fk[i]===HK.FLIP||s.fk[i]===HK.SKID||!stab&&s.fd[i]===s.face){ kill(s,i,s.face*6); ok=true; }
        else if(stab){ flip(s,i,0); ok=true; }
        else { s.atkMask|=1<<i; s.vx=-s.face*6; s.stop=3; s.inv=Math.max(s.inv,0.3); G.emit(s,EV.CLANG,(s.x+ex)/2,cy,0.6); continue; }               // its brow turns a cut from the front
      }
    } else if(k===3){ if(ex+T.heartR>x0&&ex-T.heartR<x1&&ey+T.heartR>y0&&ey-T.heartR<y1){ wound(s,T,i,1); ok=true; cx=(s.x+ex*2)/3; } }
    if(!ok)continue;
    s.atkMask|=1<<i; hit=true; s.atkHits++; s.stop=Math.max(s.stop,2); reward(s,T,i); G.emit(s,EV.HIT,cx,cy,1);
    if(!stab){
      if(k===3){ if(s.st===ST.AIR){ s.vx=-s.face*3; s.vy=-10; } else if(s.st===ST.GROUND)s.vx=0; s.inv=Math.max(s.inv,0.12); }
      else if(s.st===ST.GROUND||s.st===ST.AIR){ s.vx=s.face*Math.min(T.maxV,Math.max(T.hitV,Math.abs(s.vx),G.cap(s,T)+(s.fhp[i]<=0?T.killAdd:T.hitAdd))); if(s.st===ST.AIR){ s.vy=Math.min(s.vy,-T.hitLift); s.cut=false; } s.lungeC=0; }
    }
  } return hit;
}
function cutVine(s,i){ s.fhp[i]=0; mode(s,i,VK.CUT); s.fvx[i]=s.face*5; s.fvy[i]=-9; s.kills++; }
function flip(s,i,d){ if(s.fk[i]!==HK.FLIP){ s.ev|=EV.TURNGOLD; } mode(s,i,HK.FLIP); s.fvx[i]=d*7; }
function kill(s,i,vx){ s.fhp[i]=0; mode(s,i,HK.DEAD); s.fvx[i]=vx; s.fvy[i]=-11; s.kills++; }
function wound(s,T,i,n){                        // the heart: every hit opens it further. It never shuts and never makes her wait.
  const m=s.fk[i]===BK.REEL?n*2:n; s.fhp[i]=Math.max(0,s.fhp[i]-m); s.fvx[i]++; s.stop=5; G.emit(s,EV.HEARTHIT,s.fx[i],s.fy[i],1-s.fhp[i]/T.heartHp);
  if(s.fhp[i]<=0){ mode(s,i,BK.DEAD); s.stop=9; s.kills++; } else if(s.fk[i]===BK.SHELL&&s.fvx[i]>=T.heartBear){ mode(s,i,BK.TELL); s.fvx[i]=0; }
}
function bounce(s,T,v,bit,x,y){ letGo(s); G.toAir(s); s.vy=-v; s.cut=false; s.burst=1; s.atk=0; s.atkT=0; s.inv=Math.max(s.inv,0.22); s.stop=Math.max(s.stop,3); G.emit(s,EV.BOUNCE|bit,x,y,1); }
function swing(s,T,L){
  if(s.lungeC>0)s.lungeC-=DT; if(s.atk===0||s.atk===4)return; s.atkT+=DT;
  if(s.atk===3){
    if(s.st!==ST.AIR){ s.atk=0; if(s.st===ST.GROUND)s.vx*=0.4; return; } s.vy=Math.max(s.vy,T.stabV);
    if(strike(s,T,L,s.x-0.45,s.y-0.6,s.x+0.45,s.y+0.6,true)){ const st=s.stop; bounce(s,T,T.stabBounce,0,s.x,s.y+0.3); s.stop=Math.max(st,3); } return;
  }
  if(s.st===ST.WALL||s.st===ST.VAULT||s.st===ST.HANG||s.st===ST.BURST||s.st===ST.WATER||s.st===ST.DOWNED){ s.atk=0; return; }
  if(s.atkT>=T.cutWind&&s.atkT<T.cutEnd){ const a=s.x-s.face*0.25, b=s.x+s.face*T.cutReach; strike(s,T,L,Math.min(a,b),s.y-1.95,Math.max(a,b),s.y+0.15,false); }
  if(s.atkT>=T.cutTime){ s.atk=0; s.atkN=0; }
}

// ---- the lamp-shield's burst runs into things
G.foesBash=function(s,T,L){ bash(s,T,L,0,sgn(s.bdx)||s.face); };
function bash(s,T,L,far,d){                     // far: extra reach ahead of her, for a bash from the feet when bursts are switched off
  for(let i=0;i<L.foes.length;i++){
    if(s.fhp[i]<=0)continue; const f=L.foes[i], k=f[0], cy=s.y-0.8, dx=s.fx[i]-s.x; if(far&&dx*d<0)continue;
    if(k===1){ if((s.fk[i]===VK.TELL||s.fk[i]===VK.LUNGE)&&Math.abs(dx)<1.3+far&&Math.abs(s.fy[i]-cy)<1.4){ stick(s,i,L,T.foeVineStun-T.foeVineStuck); reward(s,T,i); s.stop=3; G.emit(s,EV.BASH,s.fx[i],s.fy[i],1); } }
    else if(k===2){ if(s.fk[i]!==HK.FLIP&&Math.abs(dx)<T.hogW+T.half+far&&s.y>f[2]-T.hogH&&s.y-T.tall<f[2]){ flip(s,i,d); reward(s,T,i); s.stop=5; s.inv=Math.max(s.inv,0.25); G.emit(s,EV.BASH,s.x+dx*0.5,cy,1); } }
    else if(k===3&&Math.abs(dx)<T.heartR+T.half+far&&Math.abs(s.fy[i]-cy)<T.heartR+0.7){ wound(s,T,i,1); s.burst=1; reward(s,T,i); s.inv=Math.max(s.inv,0.3); s.vx=-(sgn(dx)||s.face)*7; s.vy=-9; G.toAir(s); G.emit(s,EV.BASH|EV.HIT,s.fx[i]-sgn(dx)*0.7,cy,1); return; }
  }
}
function stick(s,i,L,more){ const f=L.foes[i], ax=s.fx[i]-f[1], ay=s.fy[i]-f[2]; mode(s,i,VK.STUCK); s.ft[i]=-(more||0); s.flen[i]=Math.sqrt(ax*ax+ay*ay); s.ev|=EV.TURNGOLD; }

// ---- the monsters
G.foesStep=function(s,I,T,L){
  if(s.inv>0)s.inv-=DT; swing(s,T,L);
  if(T.ruleBurst===0&&s.atk===4&&s.parryT<DT*1.5)bash(s,T,L,0.8,s.face);                                                  // no bursts: the shield still bashes as it comes up
  for(let i=0;i<L.foes.length;i++){ s.ft[i]+=DT; const k=L.foes[i][0]; if(k===1)vine(s,T,L,i); else if(k===2)hog(s,T,L,i); else if(k===3)heart(s,T,L,i); }
  if(s.st===ST.AIR&&s.atk!==3&&I.y<=0)catchVine(s,T,L);
};
function vine(s,T,L,i){
  const f=L.foes[i], rx=f[1], ry=f[2], up=f[4], hy=ry+f[3]*up, k=s.fk[i], t=s.ft[i], cy=s.y-0.8;
  if(k===VK.IDLE){
    const dx=s.x-rx, dy=(cy-ry)*up; s.fx[i]+=(rx-s.fx[i])*0.12; s.fy[i]+=(hy-s.fy[i])*0.12;
    if(t>0.4&&Math.abs(dx)<T.foeVineSee&&dy>0.6&&dy<9.5&&s.inv<=0&&!s.done&&s.st!==ST.DOWNED){ mode(s,i,VK.TELL); s.fax[i]=s.x; s.fay[i]=cy; }
  } else if(k===VK.TELL){
    if(t<T.foeVineTell-T.foeVineLock){ s.fax[i]=s.x+s.vx*T.foeVineLead; s.fay[i]=cy; }
    const dx=s.fax[i]-rx, dy=s.fay[i]-ry, q=Math.sqrt(dx*dx+dy*dy)+1e-6; s.fd[i]=dx<0?-1:1;
    s.fx[i]+=(rx-dx/q*0.9-s.fx[i])*0.14; s.fy[i]+=(hy-up-s.fy[i])*0.14;
    if(t>=T.foeVineTell){ const far=Math.min(T.foeVineReach,q+1); s.fax[i]=rx+dx/q*far; s.fay[i]=ry+dy/q*far; mode(s,i,VK.LUNGE); G.emit(s,EV.BITE,s.fx[i],s.fy[i],1); }
  } else if(k===VK.LUNGE){
    const dx=s.fax[i]-s.fx[i], dy=s.fay[i]-s.fy[i], q=Math.sqrt(dx*dx+dy*dy), m=T.foeVineV*DT; let end=q<=m;
    const nx=end?s.fax[i]:s.fx[i]+dx/q*m, ny=end?s.fay[i]:s.fy[i]+dy/q*m; s.fx[i]=nx; s.fy[i]=ny;
    if(t>0.05&&(G.boxHit(s,L,nx,ny,0.05,0.1)>=0||ny>G.floorAt(L,nx))||t>0.4)end=true;
    if(Math.abs(nx-s.x)<T.half+T.foeVineHead&&Math.abs(ny-cy)<0.95){
      const side=sgn(rx-s.x)||s.face;
      if(guards(s,side)||s.st===ST.RIDE){ parry(s,T,i,nx,ny); stick(s,i,L,s.parried?T.foeVineStun-T.foeVineStuck:0); return; }
      if(hurt(s,T,L,sgn(s.x-rx)||-s.face))end=true;
    }
    if(end)stick(s,i,L,0);
  } else if(k===VK.STUCK){ if(t>T.foeVineStuck)mode(s,i,VK.BACK); }
  else if(k===VK.BACK){ s.fx[i]+=(rx-s.fx[i])*0.10; s.fy[i]+=(hy-s.fy[i])*0.10; if(t>T.foeVineBack)mode(s,i,VK.IDLE); }
  else if(k===VK.HELD){ if(s.st!==ST.FOEVINE||s.obj!==i){ mode(s,i,VK.BACK); s.ft[i]=-0.5; } }
  else if(s.fy[i]<L.bounds[3]){ s.fvy[i]+=40*DT; s.fx[i]+=s.fvx[i]*DT; s.fy[i]+=s.fvy[i]*DT; }                         // cut: the head falls away
}
function parry(s,T,i,x,y){ s.parried=s.atk===4&&s.parryT<T.parryTime?1:0; s.stop=s.parried?6:3; if(s.parried)reward(s,T,i); G.emit(s,EV.BLOCK|(s.parried?EV.BASH:0),x,y,s.parried?1:0.5); }
function hog(s,T,L,i){
  const f=L.foes[i], gy=f[2], lo=f[3]+T.hogW, hi=f[4]-T.hogW, k=s.fk[i], t=s.ft[i], dx=s.x-s.fx[i];
  if(k===HK.DEAD){ if(s.fy[i]<L.bounds[3]){ s.fvy[i]+=50*DT; s.fx[i]+=s.fvx[i]*DT; s.fy[i]+=s.fvy[i]*DT; } return; }
  if(k===HK.WALK){ s.fx[i]+=s.fd[i]*T.hogWalk*DT; if(s.fx[i]<lo)s.fd[i]=1; if(s.fx[i]>hi)s.fd[i]=-1; if(t>0.3&&Math.abs(dx)<T.hogSee&&s.y>gy-5&&s.y<gy+0.8&&!s.done&&s.st!==ST.DOWNED){ mode(s,i,HK.TELL); s.fd[i]=dx<0?-1:1; } }
  else if(k===HK.TELL){ if(t<T.hogTell*0.6)s.fd[i]=dx<0?-1:1; if(t>=T.hogTell){ mode(s,i,HK.CHARGE); G.emit(s,EV.HOGCHARGE,s.fx[i],gy,1); } }
  else if(k===HK.CHARGE){ s.fx[i]=clamp(s.fx[i]+s.fd[i]*T.hogRun*DT,lo,hi); if(t>T.hogTime||s.fx[i]<=lo&&s.fd[i]<0||s.fx[i]>=hi&&s.fd[i]>0){ mode(s,i,HK.SKID); s.ev|=EV.TURNGOLD; } }
  else if(k===HK.SKID){ s.fx[i]=clamp(s.fx[i]+s.fd[i]*T.hogRun*0.35*Math.max(0,1-t/0.3)*DT,lo,hi); if(t>T.hogSkid)mode(s,i,HK.WALK); }
  else { s.fx[i]=clamp(s.fx[i]+s.fvx[i]*DT,lo,hi); s.fvx[i]*=0.94; if(t>T.hogFlip)mode(s,i,HK.WALK); }
  s.fy[i]=gy; const top=gy-T.hogH;
  if(Math.abs(s.x-s.fx[i])>T.hogW+T.half-0.14||s.y<top||s.y-T.tall>gy||s.st===ST.DOWNED||s.st===ST.BURST||s.done)return;
  const fall=s.st===ST.AIR&&s.vy>1&&s.y<top+0.6;
  if(s.atk===3)return;                                            // the stab settles it next step
  if(s.fk[i]===HK.FLIP){ if(fall){ reward(s,T,i); bounce(s,T,T.bellyBounce,0,s.fx[i],top); } }
  else if(s.st===ST.RIDE&&Math.abs(s.vx)>4){ flip(s,i,sgn(s.vx)); reward(s,T,i); s.stop=4; G.emit(s,EV.BASH,(s.x+s.fx[i])/2,s.y-0.5,1); }
  else if(guards(s,sgn(s.fx[i]-s.x)||s.face)){
    parry(s,T,i,(s.x+s.fx[i])/2,s.y-0.8); if(s.parried)flip(s,i,s.face); else { s.vx=-s.face*T.shove; if(s.fk[i]===HK.CHARGE)mode(s,i,HK.SKID); }
  } else hurt(s,T,L,sgn(s.x-s.fx[i])||-s.face);
}
function heart(s,T,L,i){                        // wrapped round the last lamp. fvx counts hits since it last lashed out.
  const k=s.fk[i], t=s.ft[i], x=s.fx[i], y=s.fy[i], dx=s.x-x, dy=s.y-0.8-y, q=Math.sqrt(dx*dx+dy*dy);
  if(k===BK.TELL){ if(t>=T.heartTell){ mode(s,i,BK.LASH); G.emit(s,EV.BITE,x,y,1); } }
  else if(k===BK.LASH){
    const r=T.heartR+(T.heartLashR-T.heartR)*Math.min(1,t/(T.heartLash*0.5));
    if(q<r+0.35&&s.st!==ST.BURST&&s.atk!==3){
      if(guards(s,-sgn(dx)||s.face)){ parry(s,T,i,s.x-sgn(dx)*0.6,s.y-0.8); s.inv=Math.max(s.inv,0.3); if(s.parried){ mode(s,i,BK.REEL); s.ev|=EV.TURNGOLD; return; } s.vx=sgn(dx)*T.shove; mode(s,i,BK.SHELL); return; }
      hurt(s,T,L,sgn(dx)||-s.face);
    }
    if(t>=T.heartLash)mode(s,i,BK.SHELL);
  } else if(k===BK.REEL){ if(t>=T.heartReel)mode(s,i,BK.SHELL); }
  // while it lives its briars close the way from the ground to the sky: nobody climbs round it. They throw her back, and cost no heat.
  if(s.fhp[i]>0&&s.x>x+T.heartWall&&s.x<x+6){ s.x=x+T.heartWall; if(s.st===ST.DOWNED){ s.vx=-3; return; } s.vx=-T.heartWallV; s.vy=Math.min(s.vy,-5); s.cut=false; if(s.atk!==3){ G.toAir(s); s.lock=0.14; } s.y-=0.02; G.emit(s,EV.CLANG,x+T.heartWall+0.3,s.y-0.8,0.4); }
  if(k===BK.SHELL&&s.fhp[i]>0&&q<T.heartR*0.75&&s.atk===0&&s.st!==ST.BURST)hurt(s,T,L,sgn(dx)||-s.face);
}

// ---- swinging on a vine that has bitten and stuck
function catchVine(s,T,L){
  const hx=s.x+s.face*0.12, hy=s.y-T.hand;
  for(let i=0;i<L.foes.length;i++){ const f=L.foes[i]; if(f[0]!==1||f[4]<0||s.fk[i]!==VK.STUCK||s.cool>0&&s.coolId===G.ID.FOE+i)continue;
    const ax=s.fx[i]-f[1], ay=s.fy[i]-f[2], u=clamp(((hx-f[1])*ax+(hy-f[2])*ay)/(ax*ax+ay*ay+1e-6),0,1), ex=hx-f[1]-ax*u, ey=hy-f[2]-ay*u, R=u*s.flen[i];
    if(ex*ex+ey*ey>T.foeVineGrab*T.foeVineGrab||R<1.2)continue;
    const th=clamp(Math.atan2(hx-f[1],hy-f[2]),-1.1,1.1), a=Math.sin(th), c=Math.cos(th); if(G.blocked(s,L,f[1]+a*(R+T.com),f[2]+c*(R+T.com)+T.hand-T.com))continue;       // no room to hang here
    const vx=s.vx, vy=s.vy, two=G.handOf(s,1)<0; G.go(s,ST.FOEVINE); s.obj=i; G.grip(s,two?2:1); s.atk=0; s.R=R; s.th=th;
    s.om=clamp((vx*Math.cos(s.th)-vy*Math.sin(s.th))/(R+T.com)*1.1,-3.6,3.6); s.vx=0; s.vy=0; mode(s,i,VK.HELD); hangFrom(s,T,L,i); reward(s,T,i); G.emit(s,EV.CATCH,s.hx,s.hy,1); return;
  }
}
function hangFrom(s,T,L,i){
  const f=L.foes[i], a=Math.sin(s.th), c=Math.cos(s.th); s.hx=f[1]+a*s.R; s.hy=f[2]+c*s.R; s.hx2=s.hx+a*0.16; s.hy2=s.hy+c*0.16; s.bodyA=s.th; s.bodyW=s.om;
  s.x=s.hx+a*T.com; s.y=s.hy+c*T.com+T.hand-T.com; s.fx[i]=f[1]+a*(s.R+1.1); s.fy[i]=f[2]+c*(s.R+1.1);
}
G.foesMode=function(s,I,T,L){
  if(s.st===ST.DOWNED){
    if(s.stT<T.downTime){ s.vy=Math.min(T.fallMax,s.vy+T.gravDown*DT); s.vx*=0.97; const nx=s.x+s.vx*DT, ny=s.y+s.vy*DT; if(G.boxHit(s,L,nx,s.y-0.05,T.half,T.tall-0.1)<0)s.x=nx; const g=G.support(s,L,s.x,s.y,T); s.y=Math.min(g,ny); return; }
    const c=L.checks[s.cp]; s.x=c[0]; s.y=c[1]; s.vx=0; s.vy=0; s.face=1; s.hands[0]=0; s.hands[1]=0; s.atk=0; s.heat=1; s.heatT=0; s.last=s.last2=s.last3=-1; s.inv=0.8; s.burst=1;
    for(let i=0;i<L.foes.length;i++)if(L.foes[i][0]!==3&&s.fhp[i]>0)resetFoe(s,L,i,false); else if(L.foes[i][0]===3&&s.fhp[i]>0){ mode(s,i,BK.SHELL); s.fvx[i]=0; }
    G.go(s,ST.GROUND); return;
  }
  const i=s.obj, f=L.foes[i], len=s.R+T.com, o=s.th;
  s.om+=(-T.foeSwingG/len*Math.sin(s.th)-s.om*0.18)*DT; if(I.x){ s.om+=I.x*(s.om*I.x>=0?T.foePump:0.9)*DT; if(s.atk===0)s.face=I.x; } s.th=clamp(s.th+s.om*DT,-1.15,1.15); if(Math.abs(s.th)>=1.15)s.om*=0.5;
  hangFrom(s,T,L,i); if(G.blocked(s,L,s.x,s.y)){ s.th=o; s.om*=-0.35; hangFrom(s,T,L,i); }                    // the last pose was free: go back to it and swing the other way
  const w=s.om*len, a=Math.sin(s.th), c=Math.cos(s.th); s.vx=w*c; s.vy=-w*a;
  if(s.jbuf>0&&s.stT>0.06||s.stT>6){ letGo(s); s.cool=0.35; s.coolId=G.ID.FOE+i; G.fling(s,w*c*T.foeFlingX+I.x*2,-Math.abs(w*a)*0.5-T.foeFlingY,T); G.emit(s,EV.FLING,s.x,s.y-0.9,Math.abs(w)/14); }
  else if(I.y>0&&s.stT>0.15){ letGo(s); s.cool=0.35; s.coolId=G.ID.FOE+i; G.toAir(s); }
};
Object.assign(G,{hurt,foeStrike:strike});
}
if(typeof module!=='undefined')module.exports=globalThis.G;
