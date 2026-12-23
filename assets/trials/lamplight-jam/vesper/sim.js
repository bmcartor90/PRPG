// VESPER sim. Tiles and seconds, y down. step() advances exactly 1/60 s.
// Reads: state, input, tuning, level. Writes: state only. No DOM, clock, randomness or allocation inside step().
'use strict';
const ST = { GROUND:0, AIR:1, WALL:2, LEDGE:3, PULL:4, SWING:5, CROSS:6, FLARE:7, SKID:8 };
const MOVE = { NONE:0, LEAP:1, FLIP:2, LAND:3 };          // short overlays the drawing plays while moveT runs
const MAX = { LEAF:16, LAMP:8, MOTE:64, POD:8, GLOOM:4, SWING:8 };

const TUNING = {
  dt:1/60,
  // running
  run:9.4, runGlow:2.8, accel:40, turn:78, stop:46, overDecay:3.5, wade:5.4, slopePull:9, slopeCap:7,
  skidMin:4.5, skidDrag:4.5, skidPull:26,
  // air
  jumpV:18.8, gUp:50, gDown:60, gCut:118, fallMax:20, airAccel:38, airDrag:1.0,
  coyote:.10, buffer:.13, headNudge:.32, stepUp:.36,
  // walls
  slideV:3.1, slideFast:9.5, slideEase:7, leapX:10.4, leapY:17.6, leapLock:.15, wallCoyote:.13, wallNear:.16, wallStick:.10,
  // hands
  reach:1.788, ledgeWin:.34, pullT:.34, pullOut:6.2, grabR:.9, swingG:50, swingArm:.8, pump:1.6, swingDrag:.12, swingMax:1.12,
  flingK:1.14, flingUp:8.2, flingPush:1.3, cross:6.4, crossA:30, crossJump:12.5, zipV:17, zipDecay:11,
  // light
  glow0:.30, glowRun:.035, glowRunAt:7.5, glowRest:.05, glowRestTo:.12, glowMote:.035, glowLeap:.05, glowFling:.07, glowLamp:.20,
  wakeMin:.08, wakeR0:1.7, wakeR1:4.6, leafOpen:9, leafClose:2.6, leafHold:2.3,
  flareV:20, flareT:.17, flareOut:13, flareCost:.22, flareR:7, flareWave:34,
  lampR:2.0, waveV:12.5, waveMax:26, waveAgain:4,
  gloomSlow:.42, gloomDrain:.30, gloomGone:9, podV:33, moteR:1.05,
  // body
  halfW:.23, tall:1.5, low:.8, ball:1.1
};

// ---------------------------------------------------------------- level: plain data
const LEVEL = {
  start:[2.2,10], x0:-4, x1:174, water:13,
  // ground height at knots, eased between them
  ground:[[-12,3],[-3,9.6],[1,10],[7,10],[13,8.8],[17.5,9.8],[23.5,9.8],[25.6,10.1],[28,13.9],[39.5,13.9],[42.5,11],[45,10.4],[55,10.4],[58,13.9],[69,13.9],[72.5,11.4],[84,11.4],[87,13.9],[97.5,13.9],[101,11.4],[111,11.4],[113.5,13.9],[117.5,13.9],[120.5,11.2],[124.3,11.2],[126.6,-1.1],[131,-1.1],[148,9.4],[150.5,9.2],[155,8.4],[158,9.4],[180,9.4]],
  // x, y, w, h, look (0 fallen log, 1 standing trunk, 2 hanging trunk)
  solids:[[18.4,7.05,3.4,1.75,0],[44.8,-14,2.6,19.8,2],[50.6,1,3.6,14,1],[77,1,7,14,1],[105,1,6.2,14,1],[124.2,-1.2,3,14,1],[157.2,-14,2.6,17.6,2],[164.4,-3.6,12,18,1]],
  // x (centre), y, half width, kind (1 opens only for a wave of light or a flare)
  leaves:[[30.2,9.6,1.4,0],[33.8,9,1.4,0],[37.4,8.4,1.4,0],[41,8.8,1.4,0],[87.6,.7,1.1,1],[91.2,.1,1.1,1],[94.8,-.6,1.1,1],[98.4,-.3,1.1,1],[101.9,.3,1.1,1]],
  lamps:[[9.6,9.45],[52.5,1],[81.2,1],[129.2,-1.1],[169.4,-3.6]],
  // pivot x, y, length, kind (0 lantern: one hand; 1 vine: two hands)
  swings:[[59.7,-7.7,4.7,0],[68.3,-9.4,6.6,1],[153.4,.1,4.7,0]],
  // rope to cross hand over hand: x0, y0, x1, y1, sag
  ropes:[[109.4,-1.5,123.6,-1.7,.45]],
  pods:[[74.9,11.4],[103,11.4],[122.3,11.2],[161.9,9.4]],
  gloom:[[114.6,-5,4.6,8]],
  motes:[[5,9],[14,7.6],[15.4,7.9],[20,6],[24.5,8.6],[30.2,6.6],[33.8,5.8],[37.4,5.6],[41,6.4],[48.6,7.6],[48.6,5.4],[48.6,3.2],[48.6,1],[56.3,-2],[62,-1.6],[68.6,-1.8],[74.8,-1.4],[61,12.4],[65,12.4],[69,12.2],[74.9,7],[74.9,4],[89.4,-1.8],[93,-2.4],[96.6,-2.8],[100.2,-2.2],[92,12.4],[96,12.4],[103,7],[103,4],[107,0],[109,-.6],[116,12.4],[122.3,7],[122.3,4],[134,-1.4],[137,.6],[140,3.4],[143,6],[146,7.8],[150,7.6],[153,6.8],[161.9,6.4],[161.9,3.6],[161.9,.8],[161.9,-2]]
};
function groundY(L,x){ const k=L.ground; let i=0; while(i<k.length-2&&x>k[i+1][0])i++; let u=(x-k[i][0])/(k[i+1][0]-k[i][0]); u=u<0?0:u>1?1:u; return k[i][1]+(k[i+1][1]-k[i][1])*u*u*(3-2*u); }
function groundM(L,x){ const k=L.ground; let i=0; while(i<k.length-2&&x>k[i+1][0])i++; const w=k[i+1][0]-k[i][0]; let u=(x-k[i][0])/w; u=u<0?0:u>1?1:u; return (k[i+1][1]-k[i][1])*6*u*(1-u)/w; }
function ropeY(r,x){ let u=(x-r[0])/(r[2]-r[0]); u=u<0?0:u>1?1:u; return r[1]+(r[3]-r[1])*u+r[4]*4*u*(1-u); }

function zeros(n,v){ const a=new Array(n); for(let i=0;i<n;i++)a[i]=v; return a; }
function newState(L,T){
  return { tick:0, x:L.start[0], y:L.start[1], vx:0, vy:0, d:1, st:ST.GROUND, t:0,
    slope:0, onLeaf:-1, wade:false, low:false, dist:0,            // dist: tiles run, drives the run cycle
    coy:0, buf:0, lock:0, cool:0, wcoy:0, wd:0, wcool:0, cut:false, jumpWas:false, flareWas:false, canFlare:true,
    mv:0, mt:0, gx:0, gy:0, ly:0, th:0, om:0, R:0, sw:-1, rope:-1, swLast:-1, swLastT:0, fx:0, fy:0, fdx:0, fdy:0, flareT:9, inGloom:false,
    glow:T.glow0, lit:0, got:0, done:false, doneT:0, endTick:0, top:0,
    nJump:0, nLeap:0, nFlare:0, nLedge:0, nSwing1:0, nSwing2:0, nCross:0, nPod:0, nSkid:0, nLand:0, nLeaf:0, nRoll:0, nGloom:0, nZip:0, landV:0,
    leafO:zeros(MAX.LEAF,0), leafT:zeros(MAX.LEAF,0), lampT:zeros(MAX.LAMP,-1), mote:zeros(MAX.MOTE,0), podT:zeros(MAX.POD,9), gloomT:zeros(MAX.GLOOM,0), swTh:zeros(MAX.SWING,0), swOm:zeros(MAX.SWING,0) };
}
function newInput(){ return { left:false, right:false, up:false, down:false, jump:false, flare:false }; }

function hitSolid(L,x,y,hw,h){ for(let i=0;i<L.solids.length;i++){ const s=L.solids[i]; if(x+hw>s[0]&&x-hw<s[0]+s[2]&&y>s[1]+.001&&y-h<s[1]+s[3]) return i; } return -1; }
function toward(v,to,by){ return v<to?Math.min(to,v+by):Math.max(to,v-by); }
function setSt(s,st){ s.st=st; s.t=0; }
function lightR(s,T){ return s.glow<T.wakeMin?0:T.wakeR0+T.wakeR1*s.glow; }
function addGlow(s,v){ s.glow=Math.max(0,Math.min(1,s.glow+v)); }
function hands(s){ s.canFlare=true; }                          // any hold or footing gives the flare back
function bodyH(s,T){ return s.st===ST.SKID||s.low?T.low:s.mv===MOVE.FLIP?T.ball:T.tall; }

function leap(s,T,away){ s.d=away; s.vx=away*T.leapX; s.vy=-T.leapY; s.lock=T.leapLock; s.buf=0; s.coy=0; s.wcoy=0; s.cut=false; s.mv=MOVE.LEAP; s.mt=0; s.nLeap++; hands(s); addGlow(s,T.glowLeap); s.wcool=.06; setSt(s,ST.AIR); }
function fling(s,T,dir){                                        // let go of a lantern or vine and keep what the swing earned
  const L=s.R+T.swingArm, w=s.om*L, sn=Math.sin(s.th), c=Math.cos(s.th);
  s.vx=w*c*T.flingK+dir*T.flingPush; s.vy=-Math.abs(w*sn)*.55-T.flingUp; s.swLast=s.sw; s.swLastT=.7; s.swOm[s.sw]=-s.om*.4; s.swTh[s.sw]=s.th; s.sw=-1; s.cool=.14; s.buf=0; s.cut=false;
  if(w*sn>1)addGlow(s,T.glowFling); if(Math.abs(s.vx)>.5)s.d=s.vx>0?1:-1; s.mv=MOVE.FLIP; s.mt=0; s.nRoll++; setSt(s,ST.AIR); }

function light(s,T,L){                                          // everything light does to the world
  const dt=T.dt, r=lightR(s,T), hx=s.x, hy=s.y-.9; s.flareT+=dt;
  const fr=s.flareT<.45?Math.min(T.flareR,s.flareT*T.flareWave):0;
  for(let i=0;i<L.lamps.length;i++){ const p=L.lamps[i], near=Math.abs(p[0]-s.x)<T.lampR&&s.y-p[1]<1.2&&p[1]-s.y<3.4;
    if(s.lampT[i]>=0)s.lampT[i]+=dt;
    if(s.lampT[i]<0&&near){ s.lampT[i]=0; s.lit++; addGlow(s,T.glowLamp); if(i===L.lamps.length-1){ s.done=true; s.endTick=s.tick; } }
    else if(near&&s.lampT[i]>T.waveAgain)s.lampT[i]=0; }        // a lit lamp beats again while she stands by it
  for(let i=0;i<L.leaves.length;i++){ const p=L.leaves[i]; let on=false; const dx=p[0]-hx, dy=p[1]-hy;
    if(p[3]===0&&r>0&&dx*dx+dy*dy<(r+.6)*(r+.6))on=true;
    if(s.onLeaf===i&&r>0)on=true;
    if(fr>0&&(p[0]-s.fx)*(p[0]-s.fx)+(p[1]-s.fy)*(p[1]-s.fy)<fr*fr)on=true;
    let hold=T.leafHold;
    for(let j=0;j<L.lamps.length;j++)if(s.lampT[j]>=0){ const q=L.lamps[j], w=s.lampT[j]*T.waveV, ex=p[0]-q[0], ey=p[1]-q[1], e=Math.sqrt(ex*ex+ey*ey); if(w<T.waveMax&&e<w&&e>w-1.5){ on=true; hold=T.leafHold+.6; } }
    if(on)s.leafT[i]=Math.max(s.leafT[i],hold); else s.leafT[i]=Math.max(0,s.leafT[i]-dt);
    s.leafO[i]=s.leafT[i]>0?Math.min(1,s.leafO[i]+T.leafOpen*dt):Math.max(0,s.leafO[i]-T.leafClose*dt); }
  s.inGloom=false;
  for(let i=0;i<L.gloom.length;i++){ const z=L.gloom[i], cx=z[0]+z[2]/2, cy=z[1]+z[3]/2; if(s.gloomT[i]>0)s.gloomT[i]=Math.max(0,s.gloomT[i]-dt);
    if(fr>0&&Math.abs(s.fx-cx)<fr+z[2]/2&&Math.abs(s.fy-cy)<fr+z[3]/2){ if(s.gloomT[i]<=0)s.nGloom++; s.gloomT[i]=T.gloomGone; }
    if(s.gloomT[i]<=0&&s.x>z[0]&&s.x<z[0]+z[2]&&s.y>z[1]&&s.y-1.5<z[1]+z[3]){ s.inGloom=true; addGlow(s,-T.gloomDrain*dt); } }
  for(let i=0;i<L.motes.length;i++)if(s.mote[i]===0){ const p=L.motes[i], dx=p[0]-s.x, dy=p[1]-hy; if(dx*dx+dy*dy<T.moteR*T.moteR){ s.mote[i]=1; s.got++; addGlow(s,T.glowMote); } }
  for(let i=0;i<L.pods.length;i++)s.podT[i]+=dt;
  const sp=Math.sqrt(s.vx*s.vx+s.vy*s.vy); if(sp>T.glowRunAt)addGlow(s,T.glowRun*dt); else if(sp<1&&s.st===ST.GROUND&&s.glow>T.glowRestTo)addGlow(s,-T.glowRest*dt);
  if(sp>s.top)s.top=sp;
}
function tryHands(s,T,L){                                       // reach for whatever is near her raised hands
  if(s.cool>0)return false; const hx=s.x+s.d*.12, hy=s.y-T.reach+.12;
  for(let i=0;i<L.swings.length;i++){ if(i===s.swLast&&s.swLastT>0)continue; const v=L.swings[i], th=s.swTh[i], sn=Math.sin(th), c=Math.cos(th); let R=v[2];
    if(v[3]===1){ R=(hx-v[0])*sn+(hy-v[1])*c; if(R<1.2)continue; if(R>v[2]-.2)R=v[2]-.2; }
    const ex=v[0]+sn*R-hx, ey=v[1]+c*R-hy; if(ex*ex+ey*ey>T.grabR*T.grabR)continue;
    s.sw=i; s.R=R; s.th=th; s.om=(s.vx*c-s.vy*sn*.5)/(R+T.swingArm)*1.1; s.om=Math.max(-3.1,Math.min(3.1,s.om)); s.mv=0; hands(s); if(v[3])s.nSwing2++; else s.nSwing1++; s.vx=0; s.vy=0; setSt(s,ST.SWING); swingPos(s,T,L); return true; }
  for(let i=0;i<L.ropes.length;i++){ const r=L.ropes[i]; if(hx<r[0]+.4||hx>r[2]-.4)continue; const y=ropeY(r,hx), was=hy-s.vy*T.dt;
    if(Math.abs(hy-y)<.26||(was<y)!==(hy<y)){ s.rope=i; s.gx=hx; s.gy=y; s.mv=0; hands(s); s.nCross++; s.vy=0; setSt(s,ST.CROSS); s.x=hx; s.y=y+T.reach; return true; } }
  return false; }
function tryLedge(s,T,L,w,q){ const b=L.solids[w], edge=q>0?b[0]:b[0]+b[2], over=s.y-T.reach-b[1];   // over: how far her raised hands are below the top
  if(s.cool>0||over<-T.ledgeWin-1||over>T.ledgeWin+Math.abs(s.vy)*T.dt||s.y<=b[1]+.5||groundY(L,s.x)<b[1]+T.reach+.05||hitSolid(L,edge+q*.2,b[1]-.02,.1,1.4)>=0||hitSolid(L,edge-q*(T.halfW+.001),b[1]+T.reach,T.halfW,T.tall)>=0)return false;
  s.d=q; s.gx=edge-q*(T.halfW+.001); s.gy=b[1]; s.ly=b[1]; s.th=-Math.min(.5,Math.abs(s.vx)*.05); s.om=1; s.vx=0; s.vy=0; s.mv=0; s.x=s.gx; s.y=b[1]+T.reach; s.nLedge++; hands(s); setSt(s,ST.LEDGE); return true; }
function swingPos(s,T,L){ const v=L.swings[s.sw], sn=Math.sin(s.th), c=Math.cos(s.th); s.gx=v[0]+sn*s.R; s.gy=v[1]+c*s.R; s.x=s.gx+sn*T.swingArm; s.y=s.gy+c*T.swingArm+.95; s.swTh[s.sw]=s.th; s.swOm[s.sw]=s.om; }

function bounce(s,T,i,p){ s.y=p[1]-.75; s.vy=-T.podV; s.vx*=.5; s.podT[i]=0; s.nPod++; s.cut=false; s.mv=MOVE.FLIP; s.mt=0; s.canFlare=true; s.buf=0; s.low=false; s.slope=0; setSt(s,ST.AIR); }

function step(s,I,T,L){
  const dt=T.dt, dir=(I.right?1:0)-(I.left?1:0), press=I.jump&&!s.jumpWas, fpress=I.flare&&!s.flareWas;
  s.jumpWas=I.jump; s.flareWas=I.flare; s.tick++; s.t+=dt; s.mt+=dt; if(s.done)s.doneT+=dt;
  s.buf=press?T.buffer:Math.max(0,s.buf-dt); s.coy=Math.max(0,s.coy-dt); s.lock=Math.max(0,s.lock-dt); s.cool=Math.max(0,s.cool-dt); s.wcoy=Math.max(0,s.wcoy-dt); s.wcool=Math.max(0,s.wcool-dt); s.swLastT=Math.max(0,s.swLastT-dt);
  if(s.mv===MOVE.LEAP&&s.mt>.42||s.mv===MOVE.FLIP&&s.mt>.46||s.mv===MOVE.LAND&&s.mt>.2)s.mv=0;
  for(let i=0;i<L.swings.length;i++)if(i!==s.sw){ const v=L.swings[i]; s.swOm[i]+=(-T.swingG/(v[2]+1)*Math.sin(s.swTh[i])-s.swOm[i]*1.1)*dt; s.swTh[i]+=s.swOm[i]*dt; }
  // ---- the flare: a thrown burst of light that carries her with it
  if(fpress&&s.canFlare&&s.glow>=T.flareCost&&s.st!==ST.PULL&&s.st!==ST.FLARE){
    let ax=dir, ay=(I.down?1:0)-(I.up?1:0); if(!ax&&!ay)ax=s.st===ST.WALL||s.st===ST.LEDGE?-s.d:s.d; if((s.st===ST.WALL||s.st===ST.LEDGE)&&ax===s.d)ax=ay?0:-s.d;
    if(s.st===ST.GROUND&&ay>0)ay=0; if(!ax&&!ay)ax=s.d; const n=ax&&ay?.7071:1;
    const zip=s.st===ST.CROSS&&ay===0;                          // on a rope the flare throws her along it and she keeps hold
    if(s.st===ST.SWING){ s.swLast=s.sw; s.swLastT=.7; s.sw=-1; } if(s.st===ST.CROSS&&!zip){ s.rope=-1; s.cool=.35; }
    s.fdx=ax*n; s.fdy=ay*n; s.fx=s.x; s.fy=s.y-.9; s.flareT=0; s.glow-=T.flareCost; s.canFlare=false; s.nFlare++; s.mv=0; if(ax)s.d=ax; s.low=false; s.onLeaf=-1; if(zip){ s.vx=ax*T.zipV; s.nZip++; } else setSt(s,ST.FLARE); }
  if(s.st===ST.FLARE){
    s.vx=s.fdx*T.flareV; s.vy=s.fdy*T.flareV; 
    if(s.t>=T.flareT){ s.vx=s.fdx*T.flareOut; s.vy=s.fdy*(s.fdy<0?T.flareOut*.86:T.flareOut); s.cut=false; setSt(s,ST.AIR); }
    else if(s.t>.05&&s.cool<=0&&tryHands(s,T,L)){ light(s,T,L); return; }
  }
  // ---- held by the hands
  if(s.st===ST.PULL){ const u=Math.min(1,s.t/T.pullT), h=T.reach*(1-Math.min(1,u/.7)); s.y=s.ly+h; s.x=s.gx+(u>.7?s.d*(T.halfW+.12)*2*(u-.7)/.3:0); 
    if(u>=1){ s.y=s.ly; s.vx=dir===s.d?s.d*T.pullOut:0; s.vy=0; hands(s); setSt(s,ST.GROUND); s.onLeaf=-1; } light(s,T,L); return; }
  if(s.st===ST.LEDGE){
    s.om+=(-30*Math.sin(s.th+.09)-s.om*2.6)*dt; s.th+=s.om*dt; if(s.th>.09){ s.th=.09; s.om*=-.3; } if(s.th<-1.2){ s.th=-1.2; s.om=0; }
    if(s.buf>0&&dir===-s.d)leap(s,T,-s.d); else if(s.buf>0||I.up&&s.t>.08||dir===s.d&&s.t>.1){ s.buf=0; setSt(s,ST.PULL); }
    else if(I.down){ s.cool=.3; s.vy=1; setSt(s,ST.AIR); } 
    if(s.st!==ST.AIR){ light(s,T,L); return; } }
  if(s.st===ST.SWING){ const v=L.swings[s.sw], len=s.R+T.swingArm;
    s.om+=(-T.swingG/len*Math.sin(s.th)-s.om*T.swingDrag)*dt; if(dir)s.om+=dir*(s.om*dir>=0?T.pump:T.pump*.5)*dt; s.th+=s.om*dt; if(s.th>T.swingMax){ s.th=T.swingMax; s.om=Math.min(0,s.om); } if(s.th<-T.swingMax){ s.th=-T.swingMax; s.om=Math.max(0,s.om); }
    if(v[3]===1){ if(I.down)s.R=Math.min(v[2]-.2,s.R+4*dt); if(I.up)s.R=Math.max(1.3,s.R-3*dt); }
    swingPos(s,T,L); if(hitSolid(L,s.x,s.y,T.halfW+.03,1.3)>=0){ s.th-=s.om*dt; s.om*=-.35; swingPos(s,T,L); }          // swung into a trunk: knocked back
    if(s.buf>0&&s.t>.08)fling(s,T,dir); else if(I.down&&v[3]===0&&s.t>.15){ s.swLast=s.sw; s.swLastT=.7; s.sw=-1; s.cool=.3; s.vx=s.om*len*Math.cos(s.th)*.8; s.vy=0; setSt(s,ST.AIR); }
    light(s,T,L); return; }
  if(s.st===ST.CROSS){ const r=L.ropes[s.rope], k=s.inGloom?T.gloomSlow:1, want=dir*T.cross*k; if(dir)s.d=dir; s.vx=toward(s.vx,want,(Math.abs(s.vx)>Math.abs(want)&&s.vx*want>0&&!s.inGloom?T.zipDecay:T.crossA)*dt);
    s.gx+=s.vx*dt; if(s.gx<r[0]+.4){ s.gx=r[0]+.4; s.vx=0; } if(s.gx>r[2]-.4){ s.gx=r[2]-.4; s.vx=0; } s.dist+=Math.abs(s.vx)*dt; s.gy=ropeY(r,s.gx); s.x=s.gx; s.y=s.gy+T.reach;
    if(s.buf>0&&s.t>.06){ s.buf=0; s.cool=.32; s.vx=s.vx*1.2+dir*2.6; s.vy=-T.crossJump; s.cut=false; s.rope=-1; s.mv=MOVE.FLIP; s.mt=0; s.nRoll++; setSt(s,ST.AIR); }
    else if(I.down&&s.t>.12){ s.cool=.18; s.vy=1; s.rope=-1; setSt(s,ST.AIR); }
    light(s,T,L); return; }
  // ---- feet
  const slow=s.inGloom?T.gloomSlow:1;
  if(s.st===ST.GROUND||s.st===ST.SKID){
    const m=s.slope, sp=Math.abs(s.vx), roof=hitSolid(L,s.x,s.y-.02,T.halfW,T.tall)>=0; hands(s);
    if(s.st===ST.GROUND&&I.down&&sp>T.skidMin&&!s.wade){ setSt(s,ST.SKID); s.nSkid++; s.mv=0; s.vx+=(s.vx>0?1:-1)*1.2; }
    if(s.st===ST.SKID){ s.vx+=m*T.skidPull*dt; s.vx=toward(s.vx,0,T.skidDrag*dt); if(Math.abs(s.vx)>17)s.vx=toward(s.vx,0,14*dt); if((!I.down||Math.abs(s.vx)<2.5)&&!roof){ setSt(s,ST.GROUND); } else if(roof&&Math.abs(s.vx)<3)s.vx=s.d*3; }
    if(s.st===ST.GROUND){ s.low=I.down&&sp<=T.skidMin||roof; let cap=(s.wade?T.wade:s.low?1.6:T.run+T.runGlow*s.glow)*slow; cap+=Math.max(-2.5,Math.min(T.slopeCap,dir*m*T.slopeCap))*(s.low?0:1);
      if(dir){ s.d=dir; const tv=dir*cap; if(s.vx*dir>cap)s.vx=toward(s.vx,tv,(s.wade||s.inGloom?40:T.overDecay)*dt); else s.vx=toward(s.vx,tv,(s.vx*dir<0?T.turn:T.accel)*dt); } else s.vx=toward(s.vx,0,T.stop*dt);
      s.dist+=Math.abs(s.vx)*Math.sqrt(1+m*m)*dt; }
    if(s.buf>0&&!roof){ s.vy=-T.jumpV+Math.max(-4,Math.min(0,s.vx*m*.45)); s.buf=0; s.coy=0; s.cut=true; s.low=false; s.mv=0; s.nJump++; s.onLeaf=-1; setSt(s,ST.AIR); }
  }
  if(s.st===ST.WALL){ const w=s.d; s.vy+=((I.down?T.slideFast:T.slideV)-s.vy)*Math.min(1,T.slideEase*dt); hands(s); s.vx=0;
    const wi=hitSolid(L,s.x+w*.1,s.y-.5,T.halfW,.7);
    if(s.buf>0)leap(s,T,-w); else if(wi>=0&&dir===w&&tryLedge(s,T,L,wi,w)){ light(s,T,L); return; } else if(hitSolid(L,s.x+w*.1,s.y-.5,T.halfW,.7)<0)setSt(s,ST.AIR); else if(dir!==w&&s.t>T.wallStick){ s.wcoy=T.wallCoyote; s.wd=w; s.wcool=.12; setSt(s,ST.AIR); } }
  else if(s.st===ST.AIR){
    if(s.lock<=0&&dir){ const cap=(T.run+T.runGlow*s.glow)*slow; if(s.vx*dir>cap)s.vx=toward(s.vx,dir*cap,2*dt); else s.vx=toward(s.vx,dir*cap,(s.vx*dir<0?T.airAccel*1.5:T.airAccel)*dt); if(s.mv!==MOVE.LEAP)s.d=dir; } else if(!dir&&s.lock<=0)s.vx*=1-T.airDrag*dt;
    s.vy+=(s.vy<0?(s.cut&&!I.jump?T.gCut:T.gUp):T.gDown)*dt; if(s.vy>T.fallMax)s.vy=T.fallMax;
    if(s.buf>0){ let w=0; if(s.wcoy>0)w=s.wd; else if(s.t>.05){ if(hitSolid(L,s.x+s.d*T.wallNear,s.y-.4,T.halfW,.8)>=0)w=s.d; else if(hitSolid(L,s.x-s.d*T.wallNear,s.y-.4,T.halfW,.8)>=0)w=-s.d; }
      if(w)leap(s,T,-w); else if(s.coy>0){ s.vy=-T.jumpV; s.buf=0; s.coy=0; s.cut=true; s.nJump++; } }
    if(tryHands(s,T,L)){ light(s,T,L); return; } }
  // ---- sideways
  const h=bodyH(s,T); let nx=s.x+s.vx*dt; if(nx<L.x0){ nx=L.x0; s.vx=0; } if(nx>L.x1){ nx=L.x1; s.vx=0; }
  let ny0=s.y; const foot=s.st===ST.GROUND||s.st===ST.SKID, onG=foot&&s.onLeaf<0&&Math.abs(groundY(L,s.x)-s.y)<.02; if(onG){ const g=groundY(L,nx); if(g<ny0)ny0=g; }
  let w=hitSolid(L,nx,ny0-.02,T.halfW,h-.02);
  if(w>=0){ const b=L.solids[w];
    if(ny0-b[1]<T.stepUp&&s.vy>=0&&hitSolid(L,nx,b[1],T.halfW,h)<0){ s.y=b[1]; s.x=nx; ny0=b[1]; }
    else{ const q=nx<b[0]+b[2]/2?1:-1, edge=q>0?b[0]:b[0]+b[2]; s.x=edge-q*(T.halfW+.001);
      if((s.st===ST.AIR||s.st===ST.FLARE)&&dir!==-q&&s.vy>-10&&tryLedge(s,T,L,w,q)){ light(s,T,L); return; }
      if(s.st===ST.AIR&&s.vy>0&&s.wcool<=0&&dir===q&&s.y-1.1>b[1]&&s.y-.5<b[1]+b[3]){ s.d=q; s.vx=0; s.vy=Math.min(s.vy,6); s.mv=0; setSt(s,ST.WALL); hands(s); }
      else if(s.st===ST.FLARE){ s.vx=0; if(s.fdy===0){ s.d=q; s.vy=0; setSt(s,ST.WALL); } }
      else s.vx=0; } }
  else s.x=nx;
  if(foot)for(let i=0;i<L.pods.length;i++){ const p=L.pods[i]; if(Math.abs(s.x-p[0])<.5&&Math.abs(s.y-p[1])<.4){ bounce(s,T,i,p); light(s,T,L); return; } }
  // ---- up and down
  if(foot&&(s.st===ST.GROUND||s.st===ST.SKID)){
    const g=groundY(L,s.x), y=ny0; let on=false; const stick=.12+Math.abs(s.vx)*dt*1.25;
    if(s.onLeaf>=0){ const p=L.leaves[s.onLeaf]; if(s.leafO[s.onLeaf]>.4&&Math.abs(s.x-p[0])<p[2]+.2){ on=true; s.y=p[1]; s.slope=0; } else s.onLeaf=-1; }
    if(!on){ let best=99; if(g>=y-1&&g-y<stick)best=g; for(let i=0;i<L.solids.length;i++){ const b=L.solids[i]; if(s.x+T.halfW>b[0]&&s.x-T.halfW<b[0]+b[2]&&Math.abs(b[1]-y)<.05&&b[1]<best)best=b[1]; }
      if(best<99){ s.slope=best===g?groundM(L,s.x):0; s.y=best; on=true; } }
    s.vy=0; if(!on){ s.coy=T.coyote; s.cut=false; s.vy=Math.max(0,Math.min(8,s.vx*s.slope*.6)); s.low=false; setSt(s,ST.AIR); }
    s.wade=on&&s.y>L.water+.25;
  } else if(s.st===ST.AIR||s.st===ST.WALL||s.st===ST.FLARE){
    let y=s.y+s.vy*dt, land=99, leaf=-1; const g=groundY(L,s.x); if(y>=g)land=g;
    if(s.vy>=0){ for(let i=0;i<L.solids.length;i++){ const b=L.solids[i]; if(s.x+T.halfW>b[0]&&s.x-T.halfW<b[0]+b[2]&&s.y<=b[1]+.03&&y>=b[1]&&b[1]<land)land=b[1]; }
      for(let i=0;i<L.leaves.length;i++){ const p=L.leaves[i]; if(s.leafO[i]>.35&&Math.abs(s.x-p[0])<p[2]+.22&&s.y<=p[1]+.12&&y>=p[1]&&p[1]<land&&!(I.down&&I.jump)){ land=p[1]; leaf=i; } }
      for(let i=0;i<L.pods.length;i++){ const p=L.pods[i]; if(Math.abs(s.x-p[0])<.95&&s.y<=p[1]-.3&&y>=p[1]-.75){ bounce(s,T,i,p); light(s,T,L); return; } } }
    else{ const c=hitSolid(L,s.x,y-.02,T.halfW,h-.02);
      if(c>=0){ const b=L.solids[c], l=s.x+T.halfW-b[0], r=b[0]+b[2]-(s.x-T.halfW);                 // clipped a corner with her head: slip round it
        if(l<T.headNudge&&s.vx<=.5)s.x=b[0]-T.halfW-.001; else if(r<T.headNudge&&s.vx>=-.5)s.x=b[0]+b[2]+T.halfW+.001; else{ s.vy=0; y=s.y; if(s.st===ST.FLARE)setSt(s,ST.AIR); } } }
    if(s.st===ST.FLARE&&s.fdy===0&&(land<99||y>=g)){ s.y=Math.min(land,g); }                 // a level flare skims the ground until it is spent
    else if(land<99&&s.vy>=0||y>=g){ s.y=land; s.landV=s.vy; if(s.st===ST.FLARE)s.vx=s.fdx*T.flareOut; if(s.vy>9&&Math.abs(s.vx)<3){ s.mv=MOVE.LAND; s.mt=0; } else s.mv=0; s.onLeaf=leaf; if(leaf>=0)s.nLeaf++; s.nLand++; s.vy=0; s.slope=land===g?groundM(L,s.x):0; s.wade=s.y>L.water+.25; hands(s); setSt(s,ST.GROUND); }
    else s.y=y;
  }
  light(s,T,L);
}
const SIM={ST,MOVE,MAX,TUNING,LEVEL,newState,newInput,step,groundY,groundM,ropeY,lightR,hitSolid,bodyH};
if(typeof module!=='undefined')module.exports=SIM;
