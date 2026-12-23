'use strict';
// EMBER: the whole game. step(state, input, tuning, level) advances exactly 1/60 s.
// Units are tiles and seconds, y points DOWN. (x, y) is the point between her feet.
// State is flat numbers and fixed arrays. No DOM, no clock, no randomness, no strings.

const GROUND=0, AIR=1, SLIDE=2, DASH=3, WALL=4, VINE=5, SLING=6, WIRE=7, VAULT=8, HANG=9;
// one-step event bits, for the drawing code only
const EV_JUMP=1, EV_LAND=2, EV_DASH=4, EV_LEAP=8, EV_CATCH=16, EV_FLING=32, EV_BREAK=64, EV_BOUNCE=128,
      EV_SKIP=256, EV_HEAT=512, EV_COOL=1024, EV_VAULT=2048, EV_DONE=4096, EV_LAUNCH=8192;
const DT=1/60, MAXB=16;

const TUNING={
  // running
  run:9.5, heatRun:1.1, accel:62, brake:70, coast:34, overDrag:9, sandRun:5.5, sandDrag:40,
  slopeAccel:15, crestLaunch:5,
  // heat: earned by touching a NEW thing in the air, lost by staying on the ground
  heatMax:5, heatGrace:0.35, heatDrain:0.40,
  // jumping
  jumpV:18.6, gravUp:46, gravDown:58, cut:2.6, hangV:3, hangG:0.55, fallMax:21, airAccel:38, airCoast:3,
  coyote:0.10, buffer:0.13, dashBuffer:0.12, skipTime:0.12, skipGain:0.7,
  // dash: turns the speed she has into a new direction
  dashV:18, dashMax:26, dashTime:0.13, dashKeep:0.86, dashUp:0.62,
  // walls
  wallTurn:0.82, wallRunMax:15, wallGravUp:32, wallSlide:3.6, wallFast:10, wallGrip:8, wallStick:0.16, wallCoyote:0.14,
  leapVx:11, leapVy:16.2, leapLock:0.13, hopVx:4.2, hopVy:15.5, hopLock:0.06, leapKeep:0.96,
  vaultTime:0.17, vaultMin:9.5, ledgeReach:1.95, cornerPop:0.5,
  // vines
  vineG:30, vineReach:0.55, vinePump:1.5, vineFling:1.12, vineUp:6.5, vineClimb:4, vineMax:1.25,
  // slings: her scarf round a post
  slingReach:5.4, slingR:3.2, slingReel:7, slingMin:13, slingMax:21, slingGain:9, slingG:10, slingHold:0.10, slingKeep:1.04, slingUnder:0.5,
  // wires
  wireCatch:0.42, wireG:18, wireRun:9.5, wireAccel:30, wireDrag:4, wireJump:14.5, wirePop:7,
  // slides
  slideMin:4, slideDrag:3.2, slideG:30, slideJump:15.5, slideKick:1.10, crawl:3.6,
  // lamp bugs, clay
  bugR:1.1, bugV:16.5, bugHeld:18.5, bugRest:1.2, clayV:12.5,
  // body
  half:0.32, tall:1.6, low:0.85, hand:1.85, maxV:22
};

function makeInput(){ return {x:0, y:0, jump:false, dash:false}; }   // x: -1 0 1, y: -1 up, 1 down

function makeState(level){
  const z=n=>{const a=[];for(let i=0;i<n;i++)a.push(0);return a;};
  return {n:0, x:level.start[0], y:level.start[1], vx:0, vy:0, face:1, st:GROUND, stT:0, ev:0,
    heat:0, heatT:0, last:-1, touches:0, combo:0, bestCombo:0,
    dash:1, dashT:0, ddx:0, ddy:0, dashV:0,
    coy:0, jbuf:0, dbuf:0, pj:false, pd:false, cut:false, lock:0, gT:0,
    store:0, wd:0, wallY:0, wallC:0, wallB:-1, idx:-1, cool:0, coolId:-1,
    R:0, th:0, om:0, hx:0, hy:0, x0:0, y0:0, slope:0, dist:0,
    done:false, doneN:0, top:0,
    bug:z(MAXB), clay:z(MAXB), vth:z(MAXB), vom:z(MAXB)};
}
function copyState(a,b){ for(const k in a){ if(Array.isArray(a[k])) for(let i=0;i<MAXB;i++) b[k][i]=a[k][i]; else b[k]=a[k]; } }

const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const sgn=v=>v>0?1:v<0?-1:0;
const toward=(v,t,d)=>v<t?Math.min(t,v+d):Math.max(t,v-d);
const cap=(s,T)=>T.run+s.heat*T.heatRun;

// ---- the map
function floorAt(L,x){                       // the canyon floor: a polyline. At a cliff the right-hand point wins.
  const f=L.floor, n=f.length;
  if(x<=f[0][0]) return f[0][1];
  for(let i=1;i<n;i++) if(x<f[i][0]) { const a=f[i-1], b=f[i]; return a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]); }
  return f[n-1][1];
}
function slopeAt(L,x){
  const f=L.floor, n=f.length;
  if(x<=f[0][0]) return 0;
  for(let i=1;i<n;i++) if(x<f[i][0]) return (f[i][1]-f[i-1][1])/(f[i][0]-f[i-1][0]);
  return 0;
}
function sandAt(L,x,y){ for(let i=0;i<L.sand.length;i++) if(x>L.sand[i][0]&&x<L.sand[i][1]&&y>floorAt(L,x)-0.1) return true; return false; }
// first solid box touching a body, or -1. Clay follows the boxes: index = boxes.length + clay index
function hitBox(s,L,x,y,hw,h){
  const x0=x-hw, x1=x+hw, y0=y-h;
  for(let i=0;i<L.boxes.length;i++){ const b=L.boxes[i]; if(x1>b[0]&&x0<b[0]+b[2]&&y>b[1]+1e-6&&y0<b[1]+b[3]) return i; }
  for(let i=0;i<L.clay.length;i++){ if(s.clay[i]) continue; const b=L.clay[i]; if(x1>b[0]&&x0<b[0]+b[2]&&y>b[1]+1e-6&&y0<b[1]+b[3]) return L.boxes.length+i; }
  return -1;
}
const boxOf=(L,i)=>i<L.boxes.length?L.boxes[i]:L.clay[i-L.boxes.length];
function supportAt(s,L,x,y,T){               // the highest surface at or just below her feet
  let g=floorAt(L,x); const hw=T.half-0.06;
  for(let i=0;i<L.boxes.length;i++){ const b=L.boxes[i]; if(x+hw>b[0]&&x-hw<b[0]+b[2]&&b[1]>=y-0.02&&b[1]<g) g=b[1]; }
  for(let i=0;i<L.clay.length;i++){ if(s.clay[i]) continue; const b=L.clay[i]; if(x+hw>b[0]&&x-hw<b[0]+b[2]&&b[1]>=y-0.02&&b[1]<g) g=b[1]; }
  return g;
}
const lineY=(l,x)=>{ const u=clamp((x-l[0])/(l[2]-l[0]),0,1); return l[1]+(l[3]-l[1])*u+l[4]*4*u*(1-u); };
const lineSlope=(l,x)=>{ const u=clamp((x-l[0])/(l[2]-l[0]),0,1); return (l[3]-l[1]+l[4]*4*(1-2*u))/(l[2]-l[0]); };
const bugY=(s,L,i)=>L.bugs[i][1]+0.22*Math.sin(s.n*DT*2.4+i*1.7);

// ---- heat
function touch(s,T,id){                      // something new in the air: hotter, and the dash comes back
  s.touches++;
  if(id!==s.last){ s.last=id; s.dash=1; s.combo++; if(s.combo>s.bestCombo) s.bestCombo=s.combo; if(s.heat<T.heatMax){ s.heat++; s.ev|=EV_HEAT; } }
  s.heatT=0;
}
const ID_WALL=100, ID_VINE=200, ID_PEG=300, ID_WIRE=400, ID_BUG=500, ID_CLAY=600;

function go(s,st){ s.st=st; s.stT=0; }
function toAir(s){ go(s,AIR); s.gT=0; s.slope=0; }
function land(s,T,y){
  s.y=y; s.ev|=EV_LAND; s.gT=0; s.dash=1; s.vy=0; s.heatT=0; go(s,GROUND);
}
function leap(s,T,away,toward_){
  const v=toward_?T.hopVx:Math.max(T.leapVx,s.store*T.leapKeep);
  s.vx=away*v; s.vy=toward_?-T.hopVy:-T.leapVy; s.lock=toward_?T.hopLock:T.leapLock;
  s.face=toward_?-away:away; s.jbuf=0; s.cut=false; s.wallC=0; s.coy=0; s.ev|=EV_LEAP; toAir(s);
}
function startDash(s,I,T){
  let dx=I.x, dy=I.y; if(!dx&&!dy) dx=s.st===WALL||s.st===HANG?-s.wd:s.face;
  if(s.st===WALL&&dx===s.wd) dx=dy?0:-s.wd;
  if(s.st===GROUND&&dy>0) dy=0, dx=dx||s.face;
  const k=dx&&dy?Math.SQRT1_2:1, sp=Math.sqrt(s.vx*s.vx+s.vy*s.vy);
  s.dashV=Math.min(T.dashMax,Math.max(T.dashV,sp,s.st===WALL?s.store:0)); s.ddx=dx*k; s.ddy=dy*k; if(dx) s.face=dx;
  s.dash=0; s.dbuf=0; s.dashT=T.dashTime; s.cut=false; s.ev|=EV_DASH; s.wallC=0; go(s,DASH); s.slope=0;
}
function endDash(s,T){
  const v=Math.max(s.dashV*T.dashKeep,0); s.vx=s.ddx*v; s.vy=s.ddy<0?s.ddy*v*T.dashUp:s.ddy*v; toAir(s);
}
function findPeg(s,I,T,L){                   // the post her scarf would catch now, or -1
  let best=-1, bd=T.slingReach, d, px, py;
  for(let i=0;i<L.pegs.length;i++){
    if(s.cool>0&&s.coolId===ID_PEG+i) continue;
    px=L.pegs[i][0]-s.x; py=L.pegs[i][1]-(s.y-0.85); d=Math.sqrt(px*px+py*py);
    if(py>1.2||px*s.face<-3.6) continue;
    if(d<bd){ bd=d; best=i; }
  }
  return best;
}
function tryPeg(s,I,T,L){
  const i=findPeg(s,I,T,L); if(i<0) return false;
  const p=L.pegs[i], cx=s.x-p[0], cy=s.y-0.85-p[1], d=Math.max(1,Math.sqrt(cx*cx+cy*cy));
  s.th=Math.atan2(cx,cy); s.R=d; const c=Math.cos(s.th), n=Math.sin(s.th);
  let t=s.vx*c-s.vy*n; const sp=Math.max(T.slingMin,Math.sqrt(s.vx*s.vx+s.vy*s.vy)*0.98);
  if(cy>0) t+=s.face*sp*T.slingUnder;         // from below she prefers to swing under the post, not over it
  if(Math.abs(t)<0.5) t=s.face*(c>=0?1:-1);
  s.om=sgn(t)*sp/d; s.idx=i; s.hx=p[0]; s.hy=p[1]; s.dbuf=0; s.jbuf=0; s.ev|=EV_CATCH; touch(s,T,ID_PEG+i); go(s,SLING); return true;
}
function release(s,vx,vy,T){ s.vx=clamp(vx,-T.maxV,T.maxV); s.vy=clamp(vy,-T.maxV,T.fallMax); if(Math.abs(s.vx)>1) s.face=sgn(s.vx); s.cut=false; s.ev|=EV_FLING; s.jbuf=0; toAir(s); }

function smash(s,T,L,i){
  const c=i-L.boxes.length; if(c<0) return false;
  if(s.st!==DASH&&Math.abs(s.vx)<T.clayV) return false;
  s.clay[c]=s.n+1; s.ev|=EV_BREAK; touch(s,T,ID_CLAY+c); return true;
}
// sideways move with walls. Returns 0 free, or the side that was hit
function moveX(s,I,T,L,h){
  let nx=s.x+s.vx*DT, i=hitBox(s,L,nx,s.y-0.02,T.half,h-0.04), k=0;
  while(i>=0&&k<4&&smash(s,T,L,i)){ i=hitBox(s,L,nx,s.y-0.02,T.half,h-0.04); k++; }
  if(i<0){ s.x=clamp(nx,L.bounds[0]+0.5,L.bounds[2]-0.5); return 0; }
  const b=boxOf(L,i), q=s.x<b[0]+b[2]/2?1:-1; s.x=q>0?b[0]-T.half-1e-4:b[0]+b[2]+T.half+1e-4; s.wallB=i; return q;
}
function reachWall(s,I,T,L,q){               // in the air and against a wall: pop over it, vault it, or run up it
  const b=boxOf(L,s.wallB), sp=Math.max(Math.abs(s.vx),s.st===DASH?s.dashV*Math.abs(s.ddx):0), edge=q>0?b[0]:b[0]+b[2];
  const above=b[1]-(s.y-T.ledgeReach), clear=hitBox(s,L,edge+q*0.36,b[1]-0.02,T.half,T.tall)<0&&hitBox(s,L,edge-q*(T.half+0.01),b[1]-0.02,T.half,T.tall)<0&&floorAt(L,edge+q*0.36)>b[1]-0.4;
  if(clear&&s.y-b[1]<T.cornerPop&&s.vy>-6){ s.x=edge-q*(T.half-0.08); s.y=b[1]-1e-3; s.vx=q*sp; if(s.vy>0) s.vy=0; if(s.st===DASH) toAir(s); return; }
  s.wd=q; s.face=q;
  if(clear&&above>=0&&s.vy>-9&&!(s.cool>0&&s.coolId===ID_WALL)){
    s.store=Math.max(sp,s.st===WALL?s.store:0); s.hx=edge; s.hy=b[1]; s.x0=s.x; s.y0=s.y; s.dash=1;
    if(I.x===q||sp>7){ touch(s,T,ID_WALL+s.wallB); s.ev|=EV_VAULT; go(s,VAULT); } else { go(s,HANG); s.ev|=EV_CATCH; s.y=b[1]+T.hand; s.th=0; }
    s.vx=0; s.vy=0; return;
  }
  if(s.y-0.9<b[1]||s.y-1.1>b[1]+b[3]){ s.vx=0; if(s.st===DASH) toAir(s); return; }         // too little wall to hold
  if(I.x===q||sp>7||s.st===DASH){
    const fresh=s.last!==ID_WALL+s.wallB; s.store=sp>7?sp:Math.max(s.store*0.0,T.run*0.9);
    if(sp>7&&fresh) s.vy=-Math.min(T.wallRunMax,sp*T.wallTurn+Math.max(0,-s.vy)*0.35);          // speed turns the corner
    touch(s,T,ID_WALL+s.wallB); s.vx=0; s.ev|=EV_CATCH; go(s,WALL); return;
  }
  s.vx=0; if(s.st===DASH) toAir(s);
}
function moveY(s,I,T,L,h){                   // up and down, with ceilings and landings. Returns true on landing
  const ny=s.y+s.vy*DT;
  if(s.vy<0){
    const i=hitBox(s,L,s.x,ny,T.half-0.04,h);
    if(i>=0){ const b=boxOf(L,i);            // corner correction: slip round a clipped edge
      for(let k=1;k<=5;k++) for(let q=-1;q<=1;q+=2) if(hitBox(s,L,s.x+q*k*0.09,ny,T.half-0.04,h)<0&&hitBox(s,L,s.x+q*k*0.09,s.y-0.02,T.half,h-0.04)<0){ s.x+=q*k*0.09; s.y=ny; return false; }
      s.y=Math.max(s.y,Math.min(s.y,b[1]+b[3]+h+1e-4)); s.vy=0; return false; }
    s.y=ny; const g=floorAt(L,s.x); if(s.y>g){ s.y=g; return true; } return false;
  }
  const g=supportAt(s,L,s.x,s.y,T); if(ny>=g){ s.y=g; return true; }
  s.y=ny; return false;
}
function catches(s,I,T,L){                   // vines, wires and lamp bugs in reach of her hands or feet
  let i,d;
  for(i=0;i<L.bugs.length;i++){
    if(s.bug[i]>0) continue;
    d=(s.x-L.bugs[i][0]); const e=s.y-0.55-bugY(s,L,i);
    if(d*d+e*e<T.bugR*T.bugR*(s.st===DASH?1.7:1.25)&&(s.vy>-2||s.st===DASH)){
      const v=Math.max(Math.abs(s.vx),s.st===DASH?Math.abs(s.ddx)*s.dashV*T.dashKeep:0); s.vx=(sgn(s.vx)||s.face)*v; s.vy=-(I.jump?T.bugHeld:T.bugV);
      s.bug[i]=T.bugRest; s.cut=false; s.ev|=EV_BOUNCE; touch(s,T,ID_BUG+i); toAir(s); return true; }
  }
  if(I.y>0) return false;
  const hy=s.y-T.hand;
  for(i=0;i<L.vines.length;i++){
    const v=L.vines[i]; if(s.cool>0&&s.coolId===ID_VINE+i) continue;
    const dy=hy-v[1]; if(dy<1||dy>v[2]*Math.cos(s.vth[i])+0.3) continue;
    if(Math.abs(v[0]+Math.tan(s.vth[i])*dy-s.x-s.face*0.1)<T.vineReach){
      const sp=s.st===DASH?s.dashV:Math.sqrt(s.vx*s.vx+s.vy*s.vy*0.5);
      s.R=clamp(dy/Math.cos(s.vth[i]),1.2,v[2]-0.35); s.th=s.vth[i]; s.om=clamp((sgn(s.vx)||s.face)*sp/(s.R+1),-3.4,3.4);
      s.idx=i; s.hx=v[0]+Math.sin(s.th)*s.R; s.hy=v[1]+Math.cos(s.th)*s.R; s.jbuf=Math.min(s.jbuf,0.05); s.dbuf=0; s.vx=0; s.vy=0; s.ev|=EV_CATCH; touch(s,T,ID_VINE+i); go(s,VINE); return true; }
  }
  for(i=0;i<L.wires.length;i++){
    const l=L.wires[i]; if(s.cool>0&&s.coolId===ID_WIRE+i) continue;
    if(s.x<l[0]||s.x>l[2]) continue; const y=lineY(l,s.x);
    if(Math.abs(hy-y)<T.wireCatch+Math.abs(s.vy)*DT&&s.vy>-9){
      if(s.st===DASH) s.vx=s.ddx*s.dashV*T.dashKeep; s.vx+=sgn(s.vx||s.face)*Math.max(0,s.vy)*0.25;
      s.idx=i; s.y=y+T.hand; s.hx=s.x; s.hy=y; s.vy=0; s.ev|=EV_CATCH; s.x0=s.x; touch(s,T,ID_WIRE+i); go(s,WIRE); return true; }
  }
  return false;
}

function step(s,I,T,L){
  let i; s.ev=0; s.n++; s.stT+=DT;
  const jp=I.jump&&!s.pj, dp=I.dash&&!s.pd; s.pj=I.jump; s.pd=I.dash;
  s.jbuf=jp?T.buffer:Math.max(0,s.jbuf-DT); s.dbuf=dp?T.dashBuffer:Math.max(0,s.dbuf-DT);
  s.lock=Math.max(0,s.lock-DT); s.cool=Math.max(0,s.cool-DT); s.coy=Math.max(0,s.coy-DT); s.wallC=Math.max(0,s.wallC-DT);
  for(i=0;i<L.bugs.length;i++) if(s.bug[i]>0) s.bug[i]=Math.max(0,s.bug[i]-DT);
  for(i=0;i<L.vines.length;i++) if(!(s.st===VINE&&s.idx===i)){ s.vom[i]+=(-T.vineG/L.vines[i][2]*Math.sin(s.vth[i])-s.vom[i]*0.9)*DT; s.vth[i]+=s.vom[i]*DT; }
  if(s.done){ s.doneN++; }
  switch(s.st){
    case GROUND: case SLIDE: ground(s,I,T,L); break;
    case AIR: air(s,I,T,L); break;
    case DASH: dash(s,I,T,L); break;
    case WALL: wall(s,I,T,L); break;
    case VINE: vine(s,I,T,L); break;
    case SLING: sling(s,I,T,L); break;
    case WIRE: wire(s,I,T,L); break;
    case VAULT: vault(s,I,T,L); break;
    case HANG: hang(s,I,T,L); break;
  }
  const sp=Math.sqrt(s.vx*s.vx+s.vy*s.vy); if(s.st!==VAULT&&sp>s.top) s.top=sp;
  if(!s.done&&s.x>L.goal[0]&&s.y<L.goal[1]+0.5){ s.done=true; s.doneN=0; s.ev|=EV_DONE; }
}

function ground(s,I,T,L){
  const sand=sandAt(L,s.x,s.y), dir=s.done?0:I.x; s.gT+=DT; s.dash=1;
  let sp=Math.abs(s.vx); const roof=hitBox(s,L,s.x,s.y-0.02,T.half,T.tall)>=0, onFloor=s.y>floorAt(L,s.x)-0.03;
  s.slope=onFloor?slopeAt(L,s.x):0;
  // slide
  if(s.st===GROUND&&((I.y>0&&sp>T.slideMin)||roof)){ go(s,SLIDE); if(s.gT<T.skipTime+0.05) s.ev|=EV_SKIP; }
  if(s.st===SLIDE&&!roof&&(I.y<=0||sp<1.5)) go(s,GROUND);
  if(s.st===SLIDE){
    s.vx+=s.slope*T.slideG*DT*(Math.abs(s.slope)>0.05?1:0); s.vx=toward(s.vx,0,(sand?T.sandDrag*0.5:T.slideDrag)*DT);
    if(roof&&Math.abs(s.vx)<T.crawl){ const d=dir||s.face; s.vx=d*T.crawl; }
    if(sp>1) s.face=sgn(s.vx);
  } else {
    let lim=sand?T.sandRun:cap(s,T)+Math.max(0,s.slope*dir)*8;
    if(dir){
      if(dir*s.vx<0) s.vx=toward(s.vx,0,T.brake*DT);
      else if(sp<lim) s.vx=toward(s.vx,dir*lim,T.accel*DT*(sp>T.run?0.45:1));
      else s.vx=toward(s.vx,dir*lim,(sand?T.sandDrag:T.overDrag)*DT);
      s.face=dir;
    } else s.vx=toward(s.vx,0,(s.done?22:T.coast)*DT);
    if(s.slope*s.vx>0&&dir) s.vx+=s.slope*T.slopeAccel*DT;
  }
  // heat drains on the ground. A fast slide holds it.
  if(!(s.st===SLIDE&&Math.abs(s.vx)>T.run)&&s.gT>(sand?0.1:T.heatGrace)&&!s.done){
    s.heatT+=DT*(sand?2:1); if(s.heatT>T.heatDrain){ s.heatT=0; if(s.heat>0){ s.heat--; s.ev|=EV_COOL; } s.last=-1; if(!s.heat) s.combo=0; }
  }
  s.vx=clamp(s.vx,-T.maxV,T.maxV);
  if(s.jbuf>0&&!roof&&!s.done){
    const skip=s.gT<T.skipTime&&Math.abs(s.vx)>T.run*0.8;
    if(s.st===SLIDE){ s.vx*=T.slideKick; s.vy=-T.slideJump; s.ev|=EV_LAUNCH; } else s.vy=-T.jumpV;
    if(skip){ s.vx+=sgn(s.vx)*T.skipGain; s.ev|=EV_SKIP; }
    if(s.slope*s.vx<0) s.vy+=s.slope*Math.abs(s.vx)*0.45;                 // off a rising ramp she keeps the climb
    s.jbuf=0; s.coy=0; s.cut=true; s.ev|=EV_JUMP; toAir(s); s.y-=0.02; return;
  }
  if(s.dbuf>0&&!s.done&&!roof){ if(!tryPeg(s,I,T,L)) startDash(s,I,T); return; }
  const was=s.slope, x0=s.x, q=moveX(s,I,T,L,s.st===SLIDE||roof?T.low:T.tall);
  s.dist+=Math.abs(s.x-x0);
  if(q){
    if(Math.abs(s.vx)>7&&s.st===GROUND){ s.y-=0.05; go(s,AIR); reachWall(s,I,T,L,q); return; }       // run straight up it
    if(s.st===SLIDE&&!roof) go(s,GROUND); s.vx=0;
  }
  const g=supportAt(s,L,s.x,s.y-0.6,T), now=g>floorAt(L,s.x)-0.03?slopeAt(L,s.x):0;
  const crest=was<-0.15&&(now-was*sgn(s.vx)*sgn(s.vx))*Math.abs(s.vx)>T.crestLaunch&&s.vx>0&&I.y<=0&&g>s.y+was*Math.abs(s.vx)*DT-0.001;
  const rise=was*s.vx;                       // the vertical speed the slope was giving her
  if(g-s.y>0.12+Math.abs(s.vx)*DT*0.9||crest){ s.vy=Math.min(rise,2); s.coy=T.coyote; s.cut=false; if(rise<-3) s.ev|=EV_LAUNCH; toAir(s); s.y+=s.vy*DT; const g2=supportAt(s,L,s.x,s.y-0.6,T); if(s.y>g2) s.y=g2; return; }
  if(hitBox(s,L,s.x,g-0.02,T.half-0.05,T.low-0.05)<0) s.y=g; else { s.vx=0; s.x=x0; }
}

function air(s,I,T,L){
  const dir=s.done?0:I.x, c=cap(s,T), sp=Math.abs(s.vx);
  if(s.lock<=0){
    if(dir){ if(dir*s.vx<c) s.vx=Math.min(c,dir*s.vx+T.airAccel*DT)*dir; if(dir*s.vx>-4) s.face=dir; }     // over her cap she keeps it: air costs nothing
    else s.vx=toward(s.vx,0,T.airCoast*DT);
  }
  let g=s.vy<0?T.gravUp:T.gravDown;
  if(s.vy<0&&s.cut&&!I.jump) g*=T.cut; else if(Math.abs(s.vy)<T.hangV&&I.jump) g*=T.hangG;
  s.vy=Math.min(T.fallMax,s.vy+g*DT);
  if(s.jbuf>0){
    if(s.coy>0){ s.vy=-T.jumpV; s.jbuf=0; s.coy=0; s.cut=true; s.ev|=EV_JUMP; }
    else if(s.wallC>0){ leap(s,T,-s.wd,dir===s.wd); return; }
    else for(let q=1;q>=-1;q-=2){ const k=hitBox(s,L,s.x+q*0.34,s.y-0.4,T.half,0.9); if(k>=0){ s.store=Math.max(sp,0); s.wd=q; touch(s,T,ID_WALL+k); leap(s,T,-q,dir===q); return; } }
  }
  if(I.dash&&tryPeg(s,I,T,L)) return;          // holding dash catches any post that comes into reach
  if(s.dbuf>0&&s.dash>0){ startDash(s,I,T); return; }
  if(catches(s,I,T,L)) return;
  const q=moveX(s,I,T,L,T.tall);
  if(q){ reachWall(s,I,T,L,q); if(s.st!==AIR) return; }
  if(moveY(s,I,T,L,T.tall)) land(s,T,s.y);
}

function dash(s,I,T,L){
  s.dashT-=DT; s.vx=s.ddx*s.dashV; s.vy=s.ddy*s.dashV;
  if(s.jbuf>0&&s.wallC<=0&&supportAt(s,L,s.x,s.y,T)-s.y<0.5){ s.vx=s.ddx*s.dashV; s.vy=-T.slideJump; s.jbuf=0; s.cut=true; s.ev|=EV_JUMP|EV_LAUNCH; toAir(s); return; }
  if(s.dbuf>0&&tryPeg(s,I,T,L)) return;
  if(catches(s,I,T,L)) return;
  const q=moveX(s,I,T,L,T.tall*0.9);
  if(q){ s.vx=q*s.dashV*Math.abs(s.ddx); reachWall(s,I,T,L,q); if(s.st!==DASH) return; }
  if(s.ddy===0){ const g=supportAt(s,L,s.x,s.y-0.5,T); if(g<s.y) s.y=g; }                    // hug rising ground
  else if(moveY(s,I,T,L,T.tall)&&s.ddy>0){ const v=s.dashV*(s.ddx?0.95:0); s.vx=sgn(s.ddx)*v; land(s,T,s.y); if(v&&I.y>0) go(s,SLIDE); return; }
  if(s.dashT<=0) endDash(s,T);
}

function wall(s,I,T,L){
  const q=s.wd, up=s.vy<0;
  if(up) s.vy+=T.wallGravUp*DT; else s.vy=toward(s.vy,I.y>0?T.wallFast:T.wallSlide,T.wallGrip*DT*(s.vy>T.wallSlide?6:3));
  if(s.jbuf>0){ leap(s,T,-q,I.x===q&&s.stT>0.0); return; }
  if(s.dbuf>0){ if(tryPeg(s,I,T,L)) return; startDash(s,I,T); return; }
  if(I.x===-q||(!I.x&&s.stT>T.wallStick&&!up)){ s.wallC=T.wallCoyote; s.vx=-q*(I.x?3:0.5); toAir(s); return; }
  const y0=s.y; if(moveY(s,I,T,L,T.tall)){ land(s,T,s.y); return; }
  const k=hitBox(s,L,s.x+q*0.06,s.y-0.1,T.half,T.tall-0.2);
  if(k<0){ s.vx=q*(up?Math.max(6,s.store):2); toAir(s); return; }
  s.wallB=k; const b=boxOf(L,k); s.dist+=Math.abs(s.y-y0);
  if(b[1]>s.y-T.ledgeReach+0.1){ const vy=s.vy; s.vx=q*(I.x===q||up?Math.max(8,s.store):0); s.vy=Math.max(vy,-8); reachWall(s,I,T,L,q); if(s.st===WALL) s.vx=0; }
}

function vault(s,I,T,L){                     // one hand on the lip, body over it, and the speed she arrived with
  const u=clamp(s.stT/T.vaultTime,0,1), q=s.wd, a=clamp(u*2.1,0,1), b=clamp(u*1.95-0.95,0,1);
  s.y=s.y0+(s.hy-0.02-s.y0)*a; s.x=s.x0+(s.hx+q*0.36-s.x0)*b;
  if(u>=1){ s.y=Math.min(s.hy,floorAt(L,s.x)); s.vx=q*Math.max(T.vaultMin,s.store); s.face=q; land(s,T,s.y); s.gT=0; }
}
function hang(s,I,T,L){
  s.vx=0; s.vy=0; s.x=s.x0; s.store=0;
  if(s.jbuf>0&&I.x===-s.wd){ leap(s,T,-s.wd,false); return; }
  if((s.jbuf>0||I.x===s.wd||I.y<0)&&s.stT>0.08){ s.jbuf=0; s.y0=s.y; touch(s,T,ID_WALL+s.wallB); s.ev|=EV_VAULT; go(s,VAULT); return; }
  if(I.y>0||(I.x===-s.wd&&s.stT>0.15)){ s.cool=0.3; s.coolId=ID_WALL; toAir(s); }
}

function blockedAt(s,L,T,x,y){ return hitBox(s,L,x,y,T.half,T.tall)>=0||y>floorAt(L,x); }

function vine(s,I,T,L){
  const v=L.vines[s.idx], len=s.R+1;
  s.om+=(-T.vineG/len*Math.sin(s.th)-s.om*0.12)*DT; if(I.x) s.om+=I.x*(s.om*I.x>=0?T.vinePump:0.8)*DT;
  if(I.y) s.R=clamp(s.R+I.y*T.vineClimb*DT,1.2,v[2]-0.35);
  let th=s.th+s.om*DT; if(Math.abs(th)>T.vineMax){ th=clamp(th,-T.vineMax,T.vineMax); s.om=0; }
  const sn=Math.sin(th), cs=Math.cos(th), nx=v[0]+sn*(s.R+1), ny=v[1]+cs*(s.R+1)+0.85;
  const block=blockedAt(s,L,T,nx,ny); if(block&&s.stT>0.02) s.om*=-0.3; else { if(!block){ s.th=th; s.x=nx; s.y=ny; } }
  s.hx=v[0]+Math.sin(s.th)*s.R; s.hy=v[1]+Math.cos(s.th)*s.R; s.vth[s.idx]=s.th; s.vom[s.idx]=s.om;
  if(Math.abs(s.om)>0.4) s.face=sgn(s.om);
  const w=s.om*len; s.vx=w*Math.cos(s.th); s.vy=-w*Math.sin(s.th);
  const out=s.jbuf>0&&s.stT>0.08, dsh=s.dbuf>0&&s.stT>0.05;
  if(out||dsh||(block&&s.stT<=0.02)){
    s.cool=0.6; s.coolId=ID_VINE+s.idx; s.vom[s.idx]*=-0.4;
    const vx=s.vx*T.vineFling+I.x*1.2, vy=Math.min(s.vy*T.vineFling,0)-T.vineUp;
    if(dsh){ if(!tryPeg(s,I,T,L)) startDash(s,I,T); } else release(s,vx,out?vy:0,T);
  }
}

function sling(s,I,T,L){                     // the scarf is round the post: she turns about it and gains speed until she lets go
  const p=L.pegs[s.idx]; s.R=s.R>T.slingR?Math.max(T.slingR,s.R-T.slingReel*DT):Math.min(T.slingR,s.R+T.slingReel*DT);
  let v=Math.abs(s.om*s.R), d=sgn(s.om)||1;
  if(s.stT<=DT*1.5) s.store=v; 
  s.store=clamp(s.store+(T.slingGain-T.slingG*Math.sin(s.th)*d)*DT,T.slingMin,Math.max(T.slingMax,Math.min(s.store,T.maxV))); v=s.store; s.om=d*v/s.R;
  const th=s.th+s.om*DT, nx=p[0]+Math.sin(th)*s.R, ny=p[1]+Math.cos(th)*s.R+0.85, block=blockedAt(s,L,T,nx,ny);
  if(!block){ s.th=th; if(s.th>Math.PI) s.th-=2*Math.PI; if(s.th<-Math.PI) s.th+=2*Math.PI; s.x=nx; s.y=ny; }
  s.hx=p[0]; s.hy=p[1]; const c=Math.cos(s.th), n=Math.sin(s.th); s.vx=d*v*c; s.vy=-d*v*n; if(Math.abs(s.vx)>2) s.face=sgn(s.vx);
  if((!I.dash&&s.stT>T.slingHold)||s.jbuf>0||block){
    s.cool=0.55; s.coolId=ID_PEG+s.idx;
    if(block) release(s,-s.vx*0.2,-4,T); else release(s,s.vx*T.slingKeep,s.vy*T.slingKeep,T);
  }
}

function wire(s,I,T,L){
  const l=L.wires[s.idx], m=lineSlope(l,s.x), sp=Math.abs(s.vx);
  s.vx+=m*T.wireG*DT; if(I.x){ if(I.x*s.vx<T.wireRun) s.vx=Math.min(T.wireRun,I.x*s.vx+T.wireAccel*DT)*I.x; }
  else if(Math.abs(m)<0.12) s.vx=toward(s.vx,0,14*DT);
  if(sp>cap(s,T)) s.vx=toward(s.vx,0,T.wireDrag*DT);
  s.vx=clamp(s.vx,-T.maxV,T.maxV); if(sp>0.5) s.face=sgn(s.vx);
  const nx=s.x+s.vx*DT, y=lineY(l,nx)+T.hand, end=nx<=l[0]||nx>=l[2], block=blockedAt(s,L,T,nx,y);
  s.dist+=Math.abs(s.vx)*DT; s.slope=m; if(!block){ s.x=nx; s.y=y; } else s.vx=0;
  s.hx=s.x; s.hy=s.y-T.hand;
  if(s.jbuf>0&&s.stT>0.06){ s.cool=0.35; s.coolId=ID_WIRE+s.idx; release(s,s.vx*1.05,-T.wireJump,T); }
  else if(s.dbuf>0&&s.stT>0.06){ s.cool=0.35; s.coolId=ID_WIRE+s.idx; if(!tryPeg(s,I,T,L)) startDash(s,I,T); }
  else if(end){ s.cool=0.35; s.coolId=ID_WIRE+s.idx; release(s,s.vx,-T.wirePop,T); }
  else if(I.y>0&&s.stT>0.15){ s.cool=0.4; s.coolId=ID_WIRE+s.idx; s.vy=1; toAir(s); }
}

if(typeof module!=='undefined') module.exports={step,makeState,makeInput,copyState,TUNING,DT,floorAt,slopeAt,hitBox,supportAt,findPeg,lineY,lineSlope,bugY,cap,
  GROUND,AIR,SLIDE,DASH,WALL,VINE,SLING,WIRE,VAULT,HANG,EV_JUMP,EV_LAND,EV_DASH,EV_LEAP,EV_CATCH,EV_FLING,EV_BREAK,EV_BOUNCE,EV_SKIP,EV_HEAT,EV_COOL,EV_VAULT,EV_DONE,EV_LAUNCH};
