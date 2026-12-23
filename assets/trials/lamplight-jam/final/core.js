'use strict';
// LAMPLIGHT core: state, tuning, input, map collision, her own movement, heat, burst, lamps and leaves, step().
// Tiles and seconds, y DOWN. (x, y) is between her feet. Flat state, no closures, no allocation inside step.
var G = globalThis.G = globalThis.G || {};
{
const DT=1/60;
const ST={GROUND:0,AIR:1,SLIDE:2,BURST:3,WALL:4,VAULT:5,HANG:6,RIDE:7,ROPE:8,VINE:9,LINE:10,BOW:11,HOOK:12,FOEVINE:13,WATER:14,DOWNED:15,WIN:16};
const EV={JUMP:1,LAND:2,BURST:4,LEAP:8,CATCH:16,FLING:32,CUT:64,HIT:128,HURT:256,BOUNCE:512,HEAT:1024,COOL:2048,LAMP:4096,LEAF:8192,DRAW:16384,STOW:32768,SPLASH:65536,SKID:131072,VAULT:262144,BITE:524288,HOGCHARGE:1048576,HEARTHIT:2097152,WIN:4194304,LAUNCH:8388608,BLOCK:16777216,BASH:33554432,CLANG:67108864,TURNGOLD:134217728,KNOT:268435456};
const ITEM={NONE:0,SWORD:1,SHIELD:2,GRIP:3};
const ID={WALL:0,ROPE:100,VINE:200,LINE:300,BOW:400,HOOK:500,FOE:600,LAMP:700,LEAF:800,KNOT:900};
const MAX={LAMP:8,LEAF:24,ROPE:4,VINE:8,LINE:3,BOW:4,HOOK:12,FOE:16,KNOT:8,RN:24,VN:14};

const T={
  // SWITCHES: every rule his game does not have. 1 on, 0 off. The level can be finished with all of them off (test.js proves it).
  ruleHeat:1,        // off: heat stays at heatFixed, so her speed and the lamp never change, and leaves open by nearness alone
  ruleBurst:1,       // off: the shield only blocks, bashes and rides
  ruleWallTurn:1,    // off: running into a wall just stops her, and a leap or a vault does not hand her speed back
  ruleNoStamina:1,   // his stamina bar is not built here. Nothing reads this yet

  // AGILITY (his design: Jump, Speed, Acceleration, Air control)
  run:8.5, heatRun:1.1, accel:60, brake:58, coast:36, overDrag:9,
  jumpV:18.4, slideJump:15.2, leapVx:10.8, leapVy:16.2,
  airAccel:38, airCoast:3, airSoft:0.6,
  burstV:18, burstMax:23, burstTime:0.13, burstKeep:0.95, burstAdd:1.5, knotAdd:5, burstUp:0.62, burstWait:0.42,

  // BODY (his design: climbing and pull-ups, two hands or one; here also the push behind the shield)
  climbV:12.5, hopLess:0.10, hopMin:0.55, hopWait:-3, wallNear:0.5, leapLate:0.12, catchV:0.4,
  wallCling:0.15, clingTime:1.0, wallSlide:3.6, wallGrip:8, vaultTime:0.17, vaultMin:9, ledgeReach:1.88,
  guardWalk:3.6, rideDrag:0.6, rideG:46, rideKick:13, rideMin:2.2, rideMax:22,

  // MIND (how far the lamp wakes things. How early a monster shows its tell is in foes.js)
  heatMax:5, heatFixed:3, dunk:1, heatGrace:1.5, heatDrain:0.6, wake0:3.4, wake1:3.4, wakeHeat:1.1, flashR:8, flashTime:0.4,

  // ON NO STAT: the body, gravity, forgiveness, hands, the light in the world
  half:0.28, tall:1.5, low:0.85, hand:1.78, com:0.98, maxV:23, fallMax:21,
  gravUp:47, gravDown:59, cut:2.6, hangV:3, hangG:0.55, slopeAccel:10, slopeCap:4, crestLaunch:5, turnMin:4.5, turnFlip:1.2,
  coyote:0.10, buffer:0.13, burstBuf:0.12, tapTime:0.15, skipTime:0.12, skipGain:0.6, cornerPop:0.5, wallCoyote:0.20, wallStick:0.16,
  wallTurn:0.82, wallRunMax:14, wallGravUp:33, wallFast:10, leapLock:0.13, leapKeep:0.94,
  slideMin:4, slideDrag:3.4, slideG:29, slideKick:1.08, crawl:3.4, drawTime:0.16, stowTime:0.20, shieldRest:1.1,
  lampR:2.1, lampTime:0.35, waveV:15, waveStart:2, waveMax:46, waveAgain:3.4, waveBand:1.6, leafOpen:9, leafClose:2.4, leafHold:0.9, leafWaveHold:2.4, leafStand:0.4
};

const clamp=(v,a,b)=>v<a?a:v>b?b:v, sgn=v=>v>0?1:v<0?-1:0, toward=(v,t,d)=>v<t?Math.min(t,v+d):Math.max(t,v-d);
const cap=(s,T)=>T.run+s.heat*T.heatRun;
function zeros(n){ const a=[]; for(let i=0;i<n;i++)a.push(0); return a; }

// Extra fields for the other files: at load time, G.FIELDS.push(['name', size]) for an array, or ['name', 0, startValue] for one number or boolean.
G.FIELDS=G.FIELDS||[];

function makeState(L){
  const s={
    n:0, x:L.start[0], y:L.start[1], vx:0, vy:0, face:1, st:ST.GROUND, stT:0, dist:0, slope:0, turnT:0, low:false,
    // buttons: previous state, pressed this step, buffers
    pj:false, ps:false, pb:false, pw:false, jp:false, sp:false, bp:false, jbuf:0, sbuf:0, bbuf:0, bHold:0, cut:false,
    coy:0, lock:0, gT:0, cool:0, coolId:-1, store:0, wd:0, wallC:0, wallB:-1, wallId:-1, wallN:0, x0:0, y0:0, leafOn:-1,
    // hands
    hands:zeros(2), swordHand:0, drawT:1, drawHand:0, drawItem:0, stowT:1, stowHand:0, stowItem:0, shieldT:0,
    hx:0, hy:0, hx2:0, hy2:0, twoHands:false, bodyA:0, bodyW:0, obj:-1, R:0, th:0, om:0, load:0,
    // fighting
    atk:0, atkT:0, atkN:0, hurtT:0, parryT:0, stop:0,
    // burst
    burst:1, bdx:0, bdy:0, burstV:0, burstT:0, burstC:0, flashT:9, flashX:0, flashY:0,
    // heat
    heat:1, heatT:0, combo:0, bestCombo:0, touches:0, last:-1, last2:-1, last3:-1,
    ev:0, ex:0, ey:0, em:0, done:false, doneN:0, cp:0, top:0, falls:0, hits:0,
    knot:zeros(MAX.KNOT), lamp:zeros(MAX.LAMP), wave:zeros(MAX.LAMP), waveT:zeros(MAX.LAMP), leaf:zeros(MAX.LEAF), leafT:zeros(MAX.LEAF),
    ropeD:zeros(MAX.ROPE*MAX.RN), ropeV:zeros(MAX.ROPE*MAX.RN), lineD:zeros(MAX.LINE*MAX.RN), lineV:zeros(MAX.LINE*MAX.RN),
    vineX:zeros(MAX.VINE*MAX.VN), vineY:zeros(MAX.VINE*MAX.VN), vinePX:zeros(MAX.VINE*MAX.VN), vinePY:zeros(MAX.VINE*MAX.VN), vineTh:zeros(MAX.VINE), vineOm:zeros(MAX.VINE),
    bowTh:zeros(MAX.BOW), bowOm:zeros(MAX.BOW), hookTh:zeros(MAX.HOOK), hookOm:zeros(MAX.HOOK),
    fk:zeros(MAX.FOE), ft:zeros(MAX.FOE), fx:zeros(MAX.FOE), fy:zeros(MAX.FOE), fvx:zeros(MAX.FOE), fvy:zeros(MAX.FOE), fhp:zeros(MAX.FOE)
  };
  for(let i=0;i<MAX.LAMP;i++) s.wave[i]=-1;
  for(let i=0;i<G.FIELDS.length;i++){ const f=G.FIELDS[i]; s[f[0]]=f[1]>0?zeros(f[1]):(f[2]===undefined?0:f[2]); }
  G.toysInit(s,L); G.foesInit(s,L); return s;
}
function copyState(a,b){ for(const k in a){ if(typeof a[k]==='object') for(let i=0;i<a[k].length;i++) b[k][i]=a[k][i]; else b[k]=a[k]; } return b; }
function input(){ return {x:0,y:0,jump:false,sword:false,shield:false,swap:false}; }

// ---- the map
function floorAt(L,x){ const f=L.floor,n=f.length; if(x<=f[0][0])return f[0][1]; for(let i=1;i<n;i++) if(x<f[i][0]){ const a=f[i-1],b=f[i]; return a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]); } return f[n-1][1]; }
function slopeAt(L,x){ const f=L.floor,n=f.length; if(x<=f[0][0])return 0; for(let i=1;i<n;i++) if(x<f[i][0]) return (f[i][1]-f[i-1][1])/(f[i][0]-f[i-1][0]); return 0; }
function boxHit(s,L,x,y,hw,h){ const x0=x-hw,x1=x+hw,y0=y-h; for(let i=0;i<L.boxes.length;i++){ const b=L.boxes[i]; if(x1>b[0]&&x0<b[2]&&y>b[1]+1e-6&&y0<b[3]&&!(b[4]>1&&s.knot[b[4]-2]>0)) return i; } return -1; }
function blocked(s,L,x,y){ return boxHit(s,L,x,y,T.half,T.tall)>=0||y>floorAt(L,x); }
// the highest surface at or just below y. Sets s.leafOn when it is a leaf.
function support(s,L,x,y,T){
  let g=floorAt(L,x), k=-1; const hw=T.half-0.05;
  for(let i=0;i<L.boxes.length;i++){ const b=L.boxes[i]; if(x+hw>b[0]&&x-hw<b[2]&&b[1]>=y-0.02&&b[1]<g&&!(b[4]>1&&s.knot[b[4]-2]>0)) g=b[1]; }
  for(let i=0;i<L.leaves.length;i++){ const p=L.leaves[i]; if(s.leaf[i]>T.leafStand&&Math.abs(x-p[0])<p[2]+0.18&&p[1]>=y-0.02&&p[1]<g){ g=p[1]; k=i; } }
  s.leafOn=k; return g;
}
function waterAt(L,x,y){ for(let i=0;i<L.water.length;i++){ const w=L.water[i]; if(x>w[0]&&x<w[1]&&y>w[2]+0.35) return i; } return -1; }

// ---- small things the other files use too
function emit(s,bit,x,y,m){ s.ev|=bit; s.ex=x; s.ey=y; s.em=Math.max(s.em,m===undefined?1:m); }
const held=st=>st===ST.HANG||st===ST.VAULT||(st>=ST.VINE&&st<=ST.FOEVINE);
function go(s,st){ s.st=st; s.stT=0; if(st!==ST.GROUND&&st!==ST.SLIDE&&st!==ST.RIDE){ s.gT=0; s.turnT=0; s.slope=0; } if(!held(st)){ if(s.hands[0]===3)s.hands[0]=0; if(s.hands[1]===3)s.hands[1]=0; s.twoHands=false; s.obj=st===ST.ROPE?s.obj:-1; } }
function toAir(s){ go(s,ST.AIR); s.low=false; s.leafOn=-1; }
function touch(s,T,id){                        // a new touch pays one heat. One of the last three pays nothing. Not twice running: the burst comes back.
  s.touches++; const isNew=id!==s.last&&id!==s.last2&&id!==s.last3;
  if(id!==s.last){ s.burst=1; if(isNew){ s.last3=s.last2; s.last2=s.last; } else if(id===s.last2) s.last2=s.last; else { s.last3=s.last2; s.last2=s.last; } s.last=id; }
  if(id!==s.wallId){ s.wallN=0; s.wallId=id<100?id:-1; }
  if(isNew){ s.combo++; if(s.combo>s.bestCombo)s.bestCombo=s.combo; gain(s,T,1); }
  return isNew;
}
function gain(s,T,n){ if(!T.ruleHeat){ s.heat=T.heatFixed; return; } const h=s.heat; s.heat=clamp(s.heat+n,0,T.heatMax); s.heatT=0; if(s.heat>h)s.ev|=EV.HEAT; else if(s.heat<h)s.ev|=EV.COOL; }
function wakeRadius(s,T){ return s.heat<=0?T.wake0:T.wake1+T.wakeHeat*s.heat; }
// hands: hands[0] her right, hands[1] her left. The sword goes to swordHand, the shield to the other.
function handOf(s,item){ return s.hands[0]===item?0:s.hands[1]===item?1:-1; }
function draw(s,item){ let h=handOf(s,item); if(h>=0){ if(item===2)s.shieldT=0; return h; } const want=item===1?s.swordHand:1-s.swordHand; h=s.hands[want]===0?want:s.hands[1-want]===0?1-want:-1; if(h<0)return -1; s.hands[h]=item; s.drawT=0; s.drawHand=h; s.drawItem=item; if(item===2)s.shieldT=0; s.ev|=EV.DRAW; return h; }
function stow(s,item){ const h=handOf(s,item); if(h<0)return -1; s.hands[h]=0; s.stowT=0; s.stowHand=h; s.stowItem=item; s.ev|=EV.STOW; return h; }
function freeHand(s){ if(s.hands[0]===0&&s.hands[1]===0)return 1-s.swordHand; if(s.hands[0]===0)return 0; if(s.hands[1]===0)return 1; let h=stow(s,2); if(h<0)h=stow(s,1); return h; }
// close n hands (1 or 2) on something, putting things away as needed. Returns the leading hand.
function grip(s,n){ if(n===2){ stow(s,2); stow(s,1); s.hands[0]=s.hands[1]=3; s.twoHands=true; return 0; } if(s.hands[0]===3||s.hands[1]===3){ return s.hands[0]===3?0:1; } const h=freeHand(s); s.hands[h]=3; s.twoHands=false; return h; }
// let go and fly: used by every toy
function fling(s,vx,vy,T){ s.vx=clamp(vx,-T.maxV,T.maxV); s.vy=clamp(vy,-32,T.fallMax); if(Math.abs(s.vx)>1)s.face=sgn(s.vx); s.cut=false; s.jbuf=0; s.ev|=EV.FLING; toAir(s); }

function leap(s,T,away){                        // off the wall and away
  s.wallN++; s.vx=away*Math.max(T.leapVx,s.store*T.leapKeep); s.vy=-T.leapVy; s.lock=T.leapLock; s.face=away; s.jbuf=0; s.cut=false; s.wallC=0; s.coy=0; toAir(s); emit(s,EV.LEAP,s.x-away*T.half,s.y-0.6,1);
}
function climb(s,T,q){                          // Jump while pushing into the wall: up it, and she never lets go. Each one gives a little less.
  const k=Math.max(T.hopMin,1-T.hopLess*s.wallN); s.wallN++; s.wd=q; s.face=q; s.vx=0; s.vy=-T.climbV*k; s.lock=T.leapLate; s.jbuf=0; s.cut=false; s.wallC=0; s.coy=0; go(s,ST.WALL); emit(s,EV.LEAP,s.x+q*T.half,s.y-0.6,1);
}
function startBurst(s,I,T){
  if(!T.ruleBurst){ s.bbuf=0; return; }
  let dx=I.x, dy=I.y; if(!dx&&!dy) dx=s.st===ST.WALL||s.st===ST.HANG?-s.wd:s.face;
  if((s.st===ST.WALL||s.st===ST.HANG)&&dx===s.wd) dx=dy?0:-s.wd;
  if((s.st===ST.GROUND||s.st===ST.SLIDE||s.st===ST.RIDE)&&dy>0){ dy=0; dx=dx||s.face; }
  const k=dx&&dy?Math.SQRT1_2:1, sp=Math.sqrt(s.vx*s.vx+s.vy*s.vy);
  s.burstV=clamp(Math.max(sp,s.st===ST.WALL?s.store:0)+T.burstAdd,T.burstV,T.burstMax); s.bdx=dx*k; s.bdy=dy*k; if(dx)s.face=dx;
  if(draw(s,2)<0){ stow(s,1); draw(s,2); }
  s.burst=0; s.bbuf=0; s.bHold=0; s.burstT=T.burstTime; s.burstC=T.burstWait; s.cut=false; s.wallC=0; s.atk=0; s.flashT=0; s.flashX=s.x; s.flashY=s.y-0.9;
  go(s,ST.BURST); s.low=false; emit(s,EV.BURST,s.x,s.y-0.9,s.burstV/20);
}
function endBurst(s,T){ const v=s.burstV*T.burstKeep; s.vx=s.bdx*v; s.vy=s.bdy<0?s.bdy*v*T.burstUp:s.bdy*v; toAir(s); }

// a knot of briar across the road: a cut, a burst or a ride goes through it, and she comes out faster
function smash(s,T,L,i){
  const b=L.boxes[i], k=b[4]-2, q=s.st===ST.BURST?sgn(s.bdx)||s.face:sgn(s.vx)||s.face, v=Math.max(Math.abs(s.vx),cap(s,T)+T.knotAdd);
  s.knot[k]=s.n; touch(s,T,ID.KNOT+k); s.stop=3; if(s.st===ST.BURST){ if(s.bdx)s.burstV=Math.min(T.burstMax,Math.max(s.burstV,v)); } else s.vx=q*Math.min(T.maxV,v);
  emit(s,EV.KNOT|EV.HIT,(b[0]+b[2])/2,clamp(s.y-0.9,b[1],b[3]),1);
}
function cutKnots(s,T,L){                      // the blade reaches a knot. Same reach and moment as Briar's cut
  const bash=!T.ruleBurst&&s.atk===4&&s.parryT<0.05;      // with bursts switched off the shield still bashes as it comes up
  if(!bash&&((s.atk!==1&&s.atk!==2)||!(s.atkT>=T.cutWind&&s.atkT<T.cutEnd)))return; const a=s.x-s.face*0.25, c=s.x+s.face*(bash?1.1:T.cutReach), x0=Math.min(a,c), x1=Math.max(a,c);
  for(let i=0;i<L.boxes.length;i++){ const b=L.boxes[i]; if(b[4]>1&&s.knot[b[4]-2]===0&&x1>b[0]&&x0<b[2]&&s.y+0.1>b[1]&&s.y-1.9<b[3])smash(s,T,L,i); }
}
function moveX(s,T,L,h){                       // 0 free, or the side that was hit
  const nx=s.x+s.vx*DT; let i=boxHit(s,L,nx,s.y-0.02,T.half,h-0.04);
  if(i>=0&&L.boxes[i][4]>1&&(s.st===ST.BURST||s.st===ST.RIDE&&Math.abs(s.vx)>6)){ smash(s,T,L,i); i=boxHit(s,L,nx,s.y-0.02,T.half,h-0.04); }
  if(i<0){ s.x=clamp(nx,L.bounds[0]+0.5,L.bounds[2]-0.5); return 0; }
  const b=L.boxes[i], q=s.x<(b[0]+b[2])/2?1:-1; s.x=q>0?b[0]-T.half-1e-4:b[2]+T.half+1e-4; s.wallB=i; return q;
}
function moveY(s,T,L,h){                       // true when she lands
  const ny=s.y+s.vy*DT;
  if(s.vy<0){ const i=boxHit(s,L,s.x,ny,T.half-0.04,h);
    if(i>=0){ for(let k=1;k<=5;k++) for(let q=-1;q<=1;q+=2){ const x=s.x+q*k*0.09; if(boxHit(s,L,x,ny,T.half-0.04,h)<0&&boxHit(s,L,x,s.y-0.02,T.half,h-0.04)<0){ s.x=x; s.y=ny; return false; } } s.vy=0; return false; }
    s.y=ny; const g=floorAt(L,s.x); if(s.y>g){ s.y=g; return true; } return false; }
  const g=support(s,L,s.x,s.y,T); if(ny>=g){ s.y=g; return true; } s.leafOn=-1; s.y=ny; return false;
}
function land(s,T,y){ const v=s.vy; s.y=y; s.burst=1; s.vy=0; const k=s.leafOn; go(s,ST.GROUND); s.gT=0; s.leafOn=k; if(k>=0)touch(s,T,ID.LEAF+k); emit(s,EV.LAND,s.x,y,v/20); }
function reachWall(s,I,T,L,q){                 // in the air against a wall: pop over it, vault it, or run up it
  const b=L.boxes[s.wallB], fast=s.st===ST.BURST, sp=Math.max(Math.abs(s.vx),fast?s.burstV*Math.abs(s.bdx):0), edge=q>0?b[0]:b[2], top=b[1], id=ID.WALL+s.wallB;
  const above=top-(s.y-T.ledgeReach), clear=boxHit(s,L,edge+q*0.34,top-0.02,T.half,T.tall)<0&&boxHit(s,L,edge-q*(T.half+0.01),top-0.02,T.half,T.tall)<0&&floorAt(L,edge+q*0.34)>top-0.4;
  if(clear&&s.y-top<T.cornerPop&&s.vy>-6){ s.x=edge-q*(T.half-0.08); s.y=top-1e-3; s.vx=q*sp; if(s.vy>0)s.vy=0; if(fast)toAir(s); return; }
  if(b[4]===1){ s.vx=0; if(fast)toAir(s); return; }                 // thorns: nothing to hold
  s.wd=q; s.face=q;
  if(clear&&above>=0&&s.vy>-9&&!(s.cool>0&&s.coolId===ID.WALL)){
    s.store=T.ruleWallTurn?Math.max(sp,s.st===ST.WALL?s.store:0):0; s.hx=edge; s.hy=top; s.hx2=edge; s.hy2=top; s.x0=s.x; s.y0=s.y;
    if(I.x===q||sp>7){ touch(s,T,id); go(s,ST.VAULT); grip(s,1); emit(s,EV.VAULT,edge,top,sp/20); } else { go(s,ST.HANG); grip(s,1); s.y=top+T.hand; s.th=0; emit(s,EV.CATCH,edge,top,1); }
    s.vx=0; s.vy=0; return;
  }
  if(s.y-0.9<top||s.y-1.1>b[3]){ s.vx=0; if(fast)toAir(s); return; }
  if(I.x===q||sp>7||fast){
    const fresh=s.wallId!==id; s.store=sp>7&&T.ruleWallTurn?sp:T.run*0.9;
    if(sp>7&&fresh&&T.ruleWallTurn) s.vy=-Math.min(T.wallRunMax,sp*T.wallTurn+Math.max(0,-s.vy)*0.35);       // speed turns the corner
    if(!fresh&&I.x===q&&s.vy>T.catchV)s.vy=T.catchV;                                          // her hands catch: a tapped climb always gains
    touch(s,T,id); s.wallId=id; s.vx=0; s.lock=0; go(s,ST.WALL); emit(s,EV.CATCH,edge,s.y-1,sp/20); return;
  }
  s.vx=0; if(fast)toAir(s);
}

// ---- her modes
// after the last lamp is lit she steps back to look at it
function bow(s,L){ let k=0; while(k<L.lamps.length-1&&!L.lamps[k][2])k++; const to=L.lamps[k][0]-2.6-s.x; if(s.doneN<20||Math.abs(to)<0.35){ if(s.doneN>40&&Math.abs(s.vx)<1)s.face=1; return 0; } return sgn(to); }
function ground(s,I,T,L){
  const roof=boxHit(s,L,s.x,s.y-0.02,T.half,T.tall)>=0, dir=s.done?bow(s,L):I.x; let sp=Math.abs(s.vx); s.gT+=DT; s.burst=s.burstC>0?s.burst:1;
  const onFloor=s.leafOn<0&&s.y>floorAt(L,s.x)-0.03; s.slope=onFloor?slopeAt(L,s.x):0;
  if(s.st===ST.GROUND&&s.atk!==4&&((I.y>0&&sp>T.slideMin)||roof)){ s.turnT=0; go(s,ST.SLIDE); }
  if(s.st===ST.SLIDE&&!roof&&(I.y<=0||sp<1.5)) go(s,ST.GROUND);
  if(s.st===ST.RIDE&&!roof&&(sp<T.rideMin||(I.y<=0&&!I.shield)||(dir&&dir*s.vx<-1))) go(s,ST.GROUND);
  s.low=s.st!==ST.GROUND;
  if(s.st!==ST.GROUND){
    const r=s.st===ST.RIDE; s.vx+=s.slope*(r?T.rideG:T.slideG)*DT; s.vx=toward(s.vx,0,(r?T.rideDrag:T.slideDrag*(sp>17?3:1))*DT);
    if(roof&&Math.abs(s.vx)<T.crawl)s.vx=(dir||s.face)*T.crawl; if(Math.abs(s.vx)>1)s.face=sgn(s.vx); if(r)s.vx=clamp(s.vx,-T.rideMax,T.rideMax);
  } else if(s.atk===4){ s.vx=toward(s.vx,dir*T.guardWalk,T.brake*DT); }                        // guarding: she backs away without turning
  else {
    if(dir&&dir*s.vx<-T.turnMin&&s.turnT<=0){ s.turnT=0.001; emit(s,EV.SKID,s.x,s.y,sp/20); }
    if(s.turnT>0){ s.turnT+=DT; if(dir*s.vx>-T.turnFlip||!dir){ s.turnT=0; if(dir)s.face=dir; } } else if(dir&&dir*s.vx>-T.turnMin)s.face=dir;   // she turns only when the slide is spent
    const lim=s.done?3.4:cap(s,T)+Math.max(0,s.slope*dir)*T.slopeCap;
    if(dir){ if(dir*s.vx<0)s.vx=toward(s.vx,0,T.brake*DT); else if(sp<lim)s.vx=toward(s.vx,dir*lim,T.accel*DT*(sp>T.run?0.45:1)); else s.vx=toward(s.vx,dir*lim,T.overDrag*DT); }
    else s.vx=toward(s.vx,0,(s.done?22:T.coast)*DT);
    if(s.slope*s.vx>0&&dir)s.vx+=s.slope*T.slopeAccel*DT;
  }
  s.vx=clamp(s.vx,-T.maxV,T.maxV);
  if(s.jbuf>0&&!roof&&!s.done){
    const skip=s.gT<T.skipTime&&Math.abs(s.vx)>T.run*0.8, was=s.st;
    if(was!==ST.GROUND){ s.vx*=T.slideKick; s.vy=-T.slideJump; s.ev|=EV.LAUNCH; } else s.vy=-T.jumpV;
    if(skip)s.vx+=sgn(s.vx)*T.skipGain; if(s.slope*s.vx<0)s.vy+=s.slope*Math.abs(s.vx)*0.45;
    s.jbuf=0; s.coy=0; s.cut=true; toAir(s); s.y-=0.02; emit(s,EV.JUMP,s.x,s.y,1); return;
  }
  const was=s.slope, x0=s.x, q=moveX(s,T,L,s.low||roof?T.low:T.tall); s.dist+=(s.x-x0)*s.face;
  if(q){ if(Math.abs(s.vx)>7&&s.st===ST.GROUND&&s.atk!==4){ s.y-=0.05; go(s,ST.AIR); reachWall(s,I,T,L,q); return; } if(s.st!==ST.GROUND&&!roof)go(s,ST.GROUND); s.vx=0; }
  const g=support(s,L,s.x,s.y-0.6,T), now=s.leafOn<0&&g>floorAt(L,s.x)-0.03?slopeAt(L,s.x):0, rise=was*s.vx;
  const crest=rise<-1.4&&now*s.vx-rise>T.crestLaunch&&I.y<=0;
  if(g-s.y>0.12+Math.abs(s.vx)*DT*0.9||crest){ s.vy=Math.min(rise,2); s.coy=T.coyote; s.cut=false; if(rise<-3)s.ev|=EV.LAUNCH; toAir(s); s.y=Math.min(s.y+s.vy*DT,support(s,L,s.x,s.y-0.6,T)); s.leafOn=-1; return; }
  if(boxHit(s,L,s.x,g-0.02,T.half-0.05,T.low-0.05)<0)s.y=g; else { s.vx=0; s.x=x0; }
}
function air(s,I,T,L){
  const dir=s.done?0:I.x, c=cap(s,T), sp=Math.abs(s.vx);
  if(s.lock<=0){ if(dir){ if(dir*s.vx<c)s.vx=Math.min(c,dir*s.vx+T.airAccel*DT)*dir; if(dir*s.vx>-T.turnMin&&s.atk===0)s.face=dir; } else s.vx=toward(s.vx,0,(sp>c?T.airSoft:T.airCoast)*DT); }
  let g=s.vy<0?T.gravUp:T.gravDown; if(s.vy<0&&s.cut&&!I.jump)g*=T.cut; else if(Math.abs(s.vy)<T.hangV&&I.jump&&s.atk!==3)g*=T.hangG;
  s.vy=Math.min(s.atk===3?Math.max(T.fallMax,s.vy):T.fallMax,s.vy+g*DT);
  if(s.jbuf>0){
    if(s.coy>0){ s.vy=-T.jumpV; s.jbuf=0; s.coy=0; s.cut=true; emit(s,EV.JUMP,s.x,s.y,1); }
    else if(s.wallC>0&&dir!==s.wd){ leap(s,T,-s.wd); return; }
    else for(let q=1;q>=-1;q-=2){ const k=boxHit(s,L,s.x+q*T.wallNear,s.y-0.4,T.half,0.8); if(k<0||L.boxes[k][4]===1||(dir===q&&s.wallId===ID.WALL+k&&s.vy<=T.hopWait))continue;
      const b=L.boxes[k]; s.store=sp; touch(s,T,ID.WALL+k); s.wallId=ID.WALL+k; if(dir===q){ s.wallB=k; s.x=q>0?b[0]-T.half-1e-4:b[2]+T.half+1e-4; climb(s,T,q); } else { s.wd=q; leap(s,T,-q); } return; }
  }
  if(s.atk!==3&&G.toysCatch(s,I,T,L))return;
  const q=moveX(s,T,L,T.tall); if(q){ reachWall(s,I,T,L,q); if(s.st!==ST.AIR)return; }
  if(moveY(s,T,L,T.tall)){ land(s,T,s.y); if(I.y>0&&Math.abs(s.vx)>T.slideMin)go(s,I.shield?ST.RIDE:ST.SLIDE); return; }
}
function burst(s,I,T,L){
  s.burstT-=DT; s.vx=s.bdx*s.burstV; s.vy=s.bdy*s.burstV; G.foesBash(s,T,L); if(s.st!==ST.BURST)return;
  if(s.jbuf>0&&support(s,L,s.x,s.y,T)-s.y<0.5){ s.vy=-T.slideJump; s.jbuf=0; s.cut=true; toAir(s); emit(s,EV.JUMP|EV.LAUNCH,s.x,s.y,1); return; }
  if(s.stT>0.04&&G.toysCatch(s,I,T,L))return;
  const q=moveX(s,T,L,T.tall*0.9); if(q){ s.vx=q*s.burstV*Math.abs(s.bdx); reachWall(s,I,T,L,q); if(s.st!==ST.BURST)return; }
  if(s.bdy===0){ const g=support(s,L,s.x,s.y-0.5,T); if(g<s.y)s.y=g; s.leafOn=-1; }
  else if(moveY(s,T,L,T.tall)&&s.bdy>0){ const v=s.burstV*(s.bdx?0.95:0); land(s,T,s.y); s.vx=sgn(s.bdx)*v; if(v&&I.y>0)go(s,I.shield?ST.RIDE:ST.SLIDE); return; }
  G.foesBash(s,T,L); if(s.st===ST.BURST&&s.burstT<=0)endBurst(s,T);                        // again after the move, so a burst that ends in a monster's face still counts
}
function wall(s,I,T,L){
  const q=s.wd, slow=I.x===q&&s.stT<T.clingTime?T.wallCling:T.wallSlide; const up=s.vy<0; if(up)s.vy+=T.wallGravUp*DT; else s.vy=toward(s.vy,I.y>0?T.wallFast:slow,T.wallGrip*DT*(s.vy>T.wallSlide?6:3));
  if(I.x===-q&&s.lock>0){ leap(s,T,-q); return; }                                                    // Jump, then away: the other order works too
  if(s.jbuf>0&&I.x!==q){ leap(s,T,-q); return; }
  if(s.jbuf>0&&(s.wallN===0||s.vy>T.hopWait))climb(s,T,q);
  if(I.x===-q||(!I.x&&s.stT>T.wallStick&&!up)){ s.wallC=T.wallCoyote; s.vx=-q*(I.x?3:0.5); toAir(s); return; }
  const y0=s.y; if(moveY(s,T,L,T.tall)){ land(s,T,s.y); return; }
  const k=boxHit(s,L,s.x+q*0.06,s.y-0.1,T.half,T.tall-0.2); if(k<0){ s.vx=q*(up?Math.max(6,s.store):2); toAir(s); return; }
  s.wallB=k; s.dist+=y0-s.y; const b=L.boxes[k];
  if(b[1]>s.y-T.ledgeReach+0.1){ const vy=s.vy; s.vx=q*(I.x===q||up?Math.max(8,s.store):0); s.vy=Math.max(vy,-8); reachWall(s,I,T,L,q); if(s.st===ST.WALL)s.vx=0; }
}
function vault(s,I,T,L){
  const u=clamp(s.stT/T.vaultTime,0,1), q=s.wd, a=clamp(u*2.1,0,1), b=clamp(u*1.95-0.95,0,1); s.y=s.y0+(s.hy-0.02-s.y0)*a; s.x=s.x0+(s.hx+q*0.34-s.x0)*b;
  if(u>=1){ s.y=Math.min(s.hy,floorAt(L,s.x)); s.face=q; s.leafOn=-1; land(s,T,s.y); s.vx=q*Math.max(T.vaultMin,s.store); }
}
function hang(s,I,T,L){
  s.vx=0; s.vy=0; s.x=s.x0; s.store=0; if(s.stT>0.35&&!s.twoHands&&handOf(s,1)<0&&handOf(s,2)<0){ s.hands[0]=s.hands[1]=3; s.twoHands=true; } s.hx2=s.hx+s.wd*0.3;
  if(s.jbuf>0&&I.x===-s.wd){ leap(s,T,-s.wd); return; }
  if((s.jbuf>0||I.x===s.wd||I.y<0)&&s.stT>0.08){ s.jbuf=0; s.y0=s.y; touch(s,T,ID.WALL+s.wallB); go(s,ST.VAULT); grip(s,1); emit(s,EV.VAULT,s.hx,s.hy,0.4); return; }
  if(I.y>0||(I.x===-s.wd&&s.stT>0.15)){ s.cool=0.3; s.coolId=ID.WALL; toAir(s); }
}

// ---- lamps, waves of light, leaves
function heartAlive(s,L){ for(let i=0;i<L.foes.length;i++) if(L.foes[i][0]===3&&s.fhp[i]>0) return true; return false; }
function light(s,T,L){
  const r=wakeRadius(s,T), hx=s.x, hy=s.y-0.9; s.flashT+=DT;
  for(let i=0;i<L.lamps.length;i++){ const p=L.lamps[i], near=Math.abs(p[0]-hx)<T.lampR&&p[1]-s.y<3.2&&s.y-p[1]<1.4;
    if(s.lamp[i]>0&&s.lamp[i]<1)s.lamp[i]=Math.min(1,s.lamp[i]+DT/T.lampTime);
    if(s.lamp[i]===0&&near&&!(p[2]&&heartAlive(s,L))){ s.lamp[i]=0.01; s.wave[i]=T.waveStart; s.waveT[i]=0; touch(s,T,ID.LAMP+i); gain(s,T,1); emit(s,EV.LAMP,p[0],p[1],1); if(p[2]&&!s.done){ s.done=true; s.doneN=0; s.ev|=EV.WIN; } }
    else if(s.lamp[i]>0&&near&&s.waveT[i]>T.waveAgain){ s.wave[i]=T.waveStart; s.waveT[i]=0; }                                                         // a lit lamp beats again while she stands by it
    if(s.wave[i]>=0){ s.waveT[i]+=DT; s.wave[i]+=T.waveV*DT; if(s.wave[i]>T.waveMax)s.wave[i]=-1; } else s.waveT[i]+=DT; }
  for(let i=0;i<L.leaves.length;i++){ const p=L.leaves[i], dx=p[0]-hx, dy=p[1]-hy; let hold=0;
    if((p[3]===-1||!T.ruleHeat)&&r>0&&dx*dx+dy*dy<(r+p[2])*(r+p[2]))hold=T.leafHold;
    if(s.leafOn===i&&r>0)hold=T.leafHold;
    if(s.flashT<T.flashTime){ const fx=p[0]-s.flashX, fy=p[1]-s.flashY; if(fx*fx+fy*fy<T.flashR*T.flashR)hold=T.leafWaveHold; }
    const k=p[3]; if(k>=0&&s.wave[k]>=0){ const q=L.lamps[k], ex=p[0]-q[0], ey=p[1]-q[1], e=Math.sqrt(ex*ex+ey*ey); if(e<s.wave[k]&&e>s.wave[k]-T.waveBand)hold=T.leafWaveHold; }
    s.leafT[i]=hold>0?Math.max(hold,s.leafT[i]):Math.max(0,s.leafT[i]-DT); const o=s.leaf[i];
    s.leaf[i]=s.leafT[i]>0?Math.min(1,o+T.leafOpen*DT):Math.max(0,o-T.leafClose*DT); if(o===0&&s.leaf[i]>0)emit(s,EV.LEAF,p[0],p[1],0.5); }
}

function step(s,I,T,L){
  s.ev=0; s.em=0; s.n++; const jp=I.jump&&!s.pj, sp=I.sword&&!s.ps, bp=I.shield&&!s.pb, wp=I.swap&&!s.pw; s.pj=I.jump; s.ps=I.sword; s.pb=I.shield; s.pw=I.swap; s.jp=jp; s.sp=sp; s.bp=bp;
  if(!T.ruleHeat)s.heat=T.heatFixed;
  if(jp)s.jbuf=T.buffer; if(sp)s.sbuf=T.buffer; if(bp)s.bbuf=T.burstBuf;
  if(s.stop>0){ s.stop--; return; }                                                          // hit stop, set by foes.js. Buttons are still heard.
  if(!jp)s.jbuf=Math.max(0,s.jbuf-DT); if(!sp)s.sbuf=Math.max(0,s.sbuf-DT); if(!bp)s.bbuf=Math.max(0,s.bbuf-DT);
  s.stT+=DT; s.lock=Math.max(0,s.lock-DT); s.cool=Math.max(0,s.cool-DT); s.coy=Math.max(0,s.coy-DT); s.wallC=Math.max(0,s.wallC-DT); s.burstC=Math.max(0,s.burstC-DT); s.hurtT=Math.max(0,s.hurtT-DT);
  s.drawT=Math.min(1,s.drawT+DT/T.drawTime); s.stowT=Math.min(1,s.stowT+DT/T.stowTime); if(s.done)s.doneN++;
  const feet=s.st===ST.GROUND||s.st===ST.SLIDE||s.st===ST.RIDE, free=!s.done&&s.st!==ST.DOWNED&&s.st!==ST.VAULT;
  if(wp&&free&&s.hands[0]!==3&&s.hands[1]!==3){ const h=s.hands[0]; s.hands[0]=s.hands[1]; s.hands[1]=h; s.swordHand=1-s.swordHand; }
  // the Shield button. With a direction, or off the ground: burst. Down on the ground: ride. Alone on the ground: hold to guard, or tap to burst forward.
  s.shieldT+=DT; if(handOf(s,2)>=0&&s.shieldT>T.shieldRest&&s.atk!==4&&!I.shield)stow(s,2);
  if(free){
    if(feet&&s.st!==ST.RIDE&&I.shield&&I.y>0&&s.atk!==4&&(bp||s.shieldT>0.3)&&(Math.abs(s.vx)>T.slideMin||bp)){ stow(s,2); s.shieldT=0; s.bbuf=0; if(Math.abs(s.vx)<T.rideKick)s.vx=(sgn(s.vx)||s.face)*T.rideKick; go(s,ST.RIDE); s.ev|=EV.DRAW; }
    else if(T.ruleBurst&&s.bbuf>0&&s.burst>0&&s.burstC<=0&&s.st!==ST.BURST&&s.st!==ST.RIDE&&(!feet||I.x||I.y<0)){ if(s.atk!==4)startBurst(s,I,T); }
    else if(bp&&feet&&s.st===ST.GROUND)s.bHold=0.001;
    if(!T.ruleBurst&&bp&&s.st===ST.GROUND&&s.atk===0)s.bHold=0.001;
    if(s.bHold>0){ s.bHold+=DT; if(s.st!==ST.GROUND)s.bHold=0; else if(!I.shield){ const tap=s.bHold<T.tapTime; s.bHold=0; if(s.atk===4)s.atk=0; if(tap&&T.ruleBurst&&s.burstC<=0&&s.st===ST.GROUND)startBurst(s,I,T); } else if(s.atk===0){ if(draw(s,2)>=0){ s.atk=4; s.atkT=0; s.parryT=0; } } }
    if(s.atk===4){ s.shieldT=0; s.atkT+=DT; s.parryT+=DT; if(!I.shield||s.st!==ST.GROUND){ s.atk=0; s.bHold=0; } }
    else if(s.st===ST.GROUND&&I.shield&&!I.x&&s.atk===0&&s.bHold===0&&s.burstC<=0&&s.stT>0.05)s.bHold=T.tapTime;       // still held after a burst: guard
  }
  G.toysStep(s,I,T,L); if(free)G.foesAct(s,I,T,L);
  switch(s.st){
    case ST.GROUND: case ST.SLIDE: case ST.RIDE: ground(s,I,T,L); break;
    case ST.AIR: air(s,I,T,L); break; case ST.BURST: burst(s,I,T,L); break; case ST.WALL: wall(s,I,T,L); break;
    case ST.VAULT: vault(s,I,T,L); break; case ST.HANG: hang(s,I,T,L); break;
    case ST.FOEVINE: case ST.DOWNED: G.foesMode(s,I,T,L); break;
    default: G.toysMode(s,I,T,L);
  }
  if(s.st<=ST.RIDE&&s.st!==ST.VAULT&&s.vy>=0&&waterAt(L,s.x,s.y)>=0){ const v=s.vy; if(s.falls!==undefined)s.falls++; go(s,ST.WATER); s.obj=waterAt(L,s.x,s.y); gain(s,T,-T.dunk); emit(s,EV.SPLASH,s.x,s.y,v/20); }
  // heat drains when nothing new has been touched for a while. A fast slide, a ride and anything she hangs from hold it.
  if(T.ruleHeat&&!s.done&&s.st!==ST.DOWNED&&s.st!==ST.BURST&&!held(s.st)&&!((s.st===ST.SLIDE||s.st===ST.RIDE)&&Math.abs(s.vx)>T.run)){ s.heatT+=DT; if(s.heatT>T.heatGrace){ if(s.heat>0)gain(s,T,-1); s.heatT=T.heatGrace-T.heatDrain; if(!s.heat)s.combo=0; if(s.st===ST.GROUND)s.last=s.last2=s.last3=-1; } }
  G.foesStep(s,I,T,L); cutKnots(s,T,L); light(s,T,L);
  if(s.st===ST.GROUND) for(let i=s.cp+1;i<L.checks.length;i++) if(s.x>L.checks[i][0])s.cp=i;
  const v=Math.sqrt(s.vx*s.vx+s.vy*s.vy); if(s.st!==ST.VAULT&&v>s.top)s.top=v;
}
// hooks the other files replace. These stand-ins let the core run alone.
const none=()=>{}, no=()=>false;
G.toysInit=G.toysInit||none; G.foesInit=G.foesInit||none; G.toysStep=G.toysStep||none; G.toysCatch=G.toysCatch||no; G.foesStep=G.foesStep||none; G.foesAct=G.foesAct||none; G.foesBash=G.foesBash||none;
G.toysMode=G.toysMode||function(s,I,T,L){ if(s.st===ST.WATER){ s.vx=(s.face||1)*4; s.vy=-22; toAir(s); } else toAir(s); };      // stand-in river: spits her out
G.foesMode=G.foesMode||function(s,I,T,L){ toAir(s); };
Object.assign(G,{DT,ST,EV,ITEM,ID,MAX,TUNING:Object.assign(T,G.TUNING||{}),makeState,copyState,input,step,floorAt,slopeAt,boxHit,blocked,support,waterAt,emit,go,toAir,touch,gain,wakeRadius,handOf,draw,stow,freeHand,grip,fling,leap,startBurst,heartAlive,cap,clamp,sgn,toward,held});
}
