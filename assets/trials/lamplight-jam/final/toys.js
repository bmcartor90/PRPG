'use strict';
// LAMPLIGHT toys: ropes, the overhead line, vines, bamboo bows, lantern hooks, the river. One rule: push it down and it throws you up.
// Ropes and lines: RN nodes on springs (ropeD: how far each hangs below rest, ropeV its speed). Vines: VN points (x, y and the last x, y).
// Bows: one bend angle at the tip. Hooks: one swing angle; the lantern hangs hookLen under its pivot and L.hooks gives where its ring rests.
var G = globalThis.G = globalThis.G || {};
{
const {DT,ST,EV,ID,MAX,clamp,sgn,toward}=G, RN=MAX.RN, VN=MAX.VN, NP=12, GRIP=0.94;
Object.assign(G.TUNING,{
  // ropes and the line
  ropeSub:6, ropeNode:0.03, ropeDamp:1.6, ropeDiffuse:0.9, ropeRider:1.3, ropeGive:0.72, ropeWeight:48, ropePush:46, ropeSpring:15.5, ropeHop:17.6, ropeMax:31, ropeStick:3.6, ropeKick:5,
  lineGive:0.7, lineHop:13.5, lineReach:0.5, lineRun:5.8, lineAccel:34, lineGlide:6,
  // vines
  swG:44, swDamp:0.16, swPump:1.7, swCatch:1.1, swFling:1.14, swHop:6.2, swReach:0.72, swSlip:4.5, swClimb:3, swMax:1.25, chainG:34, chainDamp:0.992, gust:9,
  // lantern hooks
  hookLen:1.5, hookG:46, hookDamp:0.22, hookFling:1.16, hookHop:8.4, hookReach:0.95, hookMax:1.3,
  // bamboo bows
  bowK:185, bowC:2.2, bowOwn:1.5, bowPull:78, bowFling:0.86, bowCap:17.5, bowHop:8.5, bowMax:1.75, bowReach:1.0,
  // the river
  floatDepth:1.02, buoyancy:30, waterDrag:0.75, swim:3.4, swimAccel:22, waterJump:11.5, waterMax:20, waterWait:0.85
});
G.FIELDS.push(['armed',0,false],['hvx',0,0],['hvy',0,0],['blockT',0,0],['aim',0,0],['cameIn',0,0]);

// ---- shapes anyone may read
function lineRest(r,x){ const u=clamp((x-r[0])/(r[2]-r[0]),0,1); return r[1]+(r[3]-r[1])*u+r[4]*4*u*(1-u); }
function nodeAt(r,x){ return clamp((x-r[0])/(r[2]-r[0])*(RN-1),0,RN-1.001); }
function nodeLerp(A,k,r,x){ const q=nodeAt(r,x), i=Math.floor(q), f=q-i; return A[k*RN+i]*(1-f)+A[k*RN+i+1]*f; }
G.ropeY=function(s,L,k,x){ return lineRest(L.ropes[k],x)+nodeLerp(s.ropeD,k,L.ropes[k],x); };
G.lineY=function(s,L,k,x){ return lineRest(L.lines[k],x)+nodeLerp(s.lineD,k,L.lines[k],x); };
function bowAng(b,th,u){ return b[3]+th*u*Math.sqrt(Math.sqrt(u))*1.35; }
G.bowX=function(b,th,u){ let x=b[0]; const n=NP*u; for(let i=0;i<n;i++){ const w=Math.min(1,n-i); x+=Math.sin(bowAng(b,th,(i+0.5*w)/NP))*b[2]/NP*w; } return x; };
G.bowY=function(b,th,u){ let y=b[1]; const n=NP*u; for(let i=0;i<n;i++){ const w=Math.min(1,n-i); y-=Math.cos(bowAng(b,th,(i+0.5*w)/NP))*b[2]/NP*w; } return y; };
G.hookX=function(s,L,T,i){ return L.hooks[i][0]+Math.sin(s.hookTh[i])*T.hookLen; };
G.hookY=function(s,L,T,i){ return L.hooks[i][1]-T.hookLen+Math.cos(s.hookTh[i])*T.hookLen; };

// ---- hands
// Pulled back against the way she came, then jump: a sling. The throw is aimed the way she came, whatever she still holds.
const bowPush=(s,I)=>s.aim?s.aim:I.x;
function openHand(s){ if(s.twoHands){ s.hands[s.swordHand]=0; s.twoHands=false; } }              // for a cut while hanging: the other hand keeps the hold
G.toysOpen=openHand;
function hold(s,n){ if(n===2)G.grip(s,2); else { if(s.twoHands)openHand(s); G.grip(s,1); } }
const wants=s=>G.handOf(s,1)>=0?1:2;                                                             // with the sword out she holds on by one hand
const free=(s,id)=>!(s.cool>0&&s.coolId===id);
function leave(s,id,t){ s.cool=t; s.coolId=id; s.load=0; s.armed=false; }
function comPlace(s,T){ s.x=s.hx+Math.sin(s.bodyA)*T.com; s.y=s.hy+Math.cos(s.bodyA)*T.com+0.75; }
function second(s,dx,dy){ s.hx2=s.hx+dx; s.hy2=s.hy+dy; }
function bodySwing(s,T,ax,ay,damp){ const g=Math.max(12,T.swG-ay); s.bodyW+=((-g*Math.sin(s.bodyA)-ax*Math.cos(s.bodyA))/1.25-s.bodyW*damp)*DT; s.bodyA+=s.bodyW*DT; if(s.bodyA>1.15){ s.bodyA=1.15; s.bodyW=0; } if(s.bodyA<-1.15){ s.bodyA=-1.15; s.bodyW=0; } }

G.toysInit=function(s,L){
  for(let v=0;v<L.vines.length;v++) for(let i=0;i<VN;i++){ const k=v*VN+i, V=L.vines[v]; s.vineX[k]=s.vinePX[k]=V[0]; s.vineY[k]=s.vinePY[k]=V[1]+V[2]*i/(VN-1); }
};

// ---- the world moves, whoever is on it
function stepSpan(s,T,r,k,D,V,give,on,q,F){
  const h=DT/T.ropeSub, len=r[2]-r[0], kk=T.ropeWeight*len/(4*give)/(len/(RN-1)), o=k*RN, m=T.ropeNode, qi=Math.floor(q), qf=q-qi;
  for(let c=0;c<T.ropeSub;c++){
    for(let i=1;i<RN-1;i++){ const w=on?(i===qi?1-qf:i===qi+1?qf:0):0;
      V[o+i]+=(kk*(D[o+i-1]-2*D[o+i]+D[o+i+1])+F*w-V[o+i]*(m*T.ropeDamp+w*T.ropeRider)+T.ropeDiffuse*m*15*(V[o+i-1]-2*V[o+i]+V[o+i+1]))/(m+w)*h; }
    for(let i=1;i<RN-1;i++) D[o+i]+=V[o+i]*h;
  }
}
function pushSpan(V,k,r,x,v){ const q=nodeAt(r,x), i=Math.floor(q), f=q-i, o=k*RN; if(i>0)V[o+i]+=(v-V[o+i])*(0.35+0.65*(1-f)); if(i+1<RN-1)V[o+i+1]+=(v-V[o+i+1])*(0.35+0.65*f); }
function stepVine(s,T,L,v,on){
  const V=L.vines[v], o=v*VN, seg=V[2]/(VN-1), h=on?s.R/seg:-1, hi=Math.floor(h), hf=h-hi, X=s.vineX, Y=s.vineY, PX=s.vinePX, PY=s.vinePY;
  for(let i=1;i<VN;i++){ const k=o+i; let ax=Math.sin(s.n*0.013+V[0]+i*0.3)*0.5; const dx=X[k]-s.x, dy=Y[k]-(s.y-0.8), d2=dx*dx+dy*dy; if(!on&&d2<1.7)ax+=s.vx*T.gust*(1-d2/1.7);
    const x=X[k], y=Y[k]; X[k]+=(x-PX[k])*T.chainDamp+ax*DT*DT; Y[k]+=(y-PY[k])*T.chainDamp+T.chainG*DT*DT; PX[k]=x; PY[k]=y; }
  for(let c=0;c<14;c++){ X[o]=V[0]; Y[o]=V[1];
    if(on&&hi+1<VN){ const a=o+hi, b=a+1, ex=s.hx-(X[a]*(1-hf)+X[b]*hf), ey=s.hy-(Y[a]*(1-hf)+Y[b]*hf), w=(1-hf)*(1-hf)+hf*hf; X[a]+=ex*(1-hf)/w; Y[a]+=ey*(1-hf)/w; X[b]+=ex*hf/w; Y[b]+=ey*hf/w; }
    for(let i=0;i<VN-1;i++){ const a=o+i, b=a+1, dx=X[b]-X[a], dy=Y[b]-Y[a], d=Math.sqrt(dx*dx+dy*dy)+1e-9, e=(d-seg)/d, wa=i===0?0:0.5, wb=1-wa; X[a]+=dx*e*wa; Y[a]+=dy*e*wa; X[b]-=dx*e*wb; Y[b]-=dy*e*wb; } }
  if(!on)s.vineTh[v]=Math.atan2(X[o+VN-1]-V[0],Y[o+VN-1]-V[1]);
}
function bowJX(b,th){ return (G.bowX(b,th+0.01,GRIP)-G.bowX(b,th-0.01,GRIP))/0.02; }
function bowJY(b,th){ return (G.bowY(b,th+0.01,GRIP)-G.bowY(b,th-0.01,GRIP))/0.02; }
G.toysStep=function(s,I,T,L){
  for(let k=0;k<L.ropes.length;k++){ const on=s.st===ST.ROPE&&s.obj===k; stepSpan(s,T,L.ropes[k],k,s.ropeD,s.ropeV,T.ropeGive,on,on?nodeAt(L.ropes[k],s.x):0,T.ropeWeight+(I.y>0?T.ropePush:0)); }
  for(let k=0;k<L.lines.length;k++){ const on=s.st===ST.LINE&&s.obj===k; stepSpan(s,T,L.lines[k],k,s.lineD,s.lineV,T.lineGive,on,on?nodeAt(L.lines[k],s.x):0,T.ropeWeight+(I.y>0?T.ropePush:0)); }
  for(let v=0;v<L.vines.length;v++) if(!(s.st===ST.VINE&&s.obj===v)) stepVine(s,T,L,v,false);
  for(let i=0;i<L.hooks.length;i++) if(!(s.st===ST.HOOK&&s.obj===i)){ s.hookOm[i]+=(-24*Math.sin(s.hookTh[i])-s.hookOm[i]*0.8)*DT; const dx=G.hookX(s,L,T,i)-s.x, dy=G.hookY(s,L,T,i)+0.3-(s.y-0.8); if(dx*dx+dy*dy<1.2)s.hookOm[i]+=s.vx*1.6*DT; s.hookTh[i]+=s.hookOm[i]*DT; }
  for(let p=0;p<L.bows.length;p++){ const b=L.bows[p], th=s.bowTh[p], on=s.st===ST.BOW&&s.obj===p; let J=0, f=0; if(on){ const jx=bowJX(b,th), jy=bowJY(b,th); J=jx*jx+jy*jy; f=jx*bowPush(s,I)*T.bowPull+jy*(T.ropeWeight*0.6+(I.y>0?T.ropePush:0)); }
    const lim=T.bowMax*0.8, soft=Math.abs(th)>lim?-(th-sgn(th)*lim)*T.bowK*4:0; s.bowOm[p]+=(f-T.bowK*th+soft-T.bowC*s.bowOm[p]*(on?2:1))/(T.bowOwn+J)*DT; s.bowTh[p]+=s.bowOm[p]*DT;
    if(Math.abs(s.bowTh[p])>T.bowMax){ s.bowTh[p]=sgn(s.bowTh[p])*T.bowMax; s.bowOm[p]=0; }
    if(!on){ const dx=G.bowX(b,s.bowTh[p],0.6)-s.x, dy=G.bowY(b,s.bowTh[p],0.6)-(s.y-0.8); if(dx*dx+dy*dy<1.4)s.bowOm[p]+=s.vx*0.9*DT; } }
};

// ---- catching hold. Runs in the air and during a burst, before she moves
function speedIn(s,T){ if(s.st===ST.BURST){ s.vx=s.bdx*s.burstV*T.burstKeep; s.vy=s.bdy*s.burstV*T.burstKeep; } }
function take(s,T,mode,k,id,n,x,y){ G.go(s,mode); s.obj=k; hold(s,n); s.armed=false; s.load=0; s.blockT=0; s.atk=0; s.dist=0; G.touch(s,T,id); G.emit(s,EV.CATCH,x,y,1); }
G.toysCatch=function(s,I,T,L){
  const ny=s.y+s.vy*DT, hx=s.x+s.face*0.2, hy=s.y-T.hand;
  if(s.vy>=0) for(let k=0;k<L.ropes.length;k++){ const r=L.ropes[k]; if(s.x<r[0]||s.x>r[2]||!free(s,ID.ROPE+k))continue; const y=G.ropeY(s,L,k,s.x);
    if(s.y<=y+0.12&&ny>=y-0.02){ speedIn(s,T); const v=s.vy; s.y=y; G.go(s,ST.ROPE); s.obj=k; s.armed=s.jbuf>0; s.load=0; pushSpan(s.ropeV,k,r,s.x,v*0.9); s.vy=v*0.9; G.touch(s,T,ID.ROPE+k); G.emit(s,EV.LAND,s.x,y,v/20); return true; } }
  if(I.y>0&&s.st===ST.AIR) return false;                                                          // Down held: she is falling on purpose
  for(let i=0;i<L.hooks.length;i++){ if(!free(s,ID.HOOK+i))continue; const X=G.hookX(s,L,T,i), Y=G.hookY(s,L,T,i), dx=X-hx, dy=Y-hy; if(dx*dx+dy*dy>T.hookReach*T.hookReach)continue;
    const th=clamp(s.hookTh[i],-T.hookMax,T.hookMax), R=T.hookLen+T.com, px=X+Math.sin(th)*T.com, py=Y+Math.cos(th)*T.com+0.75; if(G.blocked(s,L,px,py))continue;
    speedIn(s,T); s.th=th; s.R=T.hookLen; s.om=clamp((s.vx*Math.cos(th)-s.vy*Math.sin(th)*0.6)/R*1.1,-6.5,6.5); s.hx=X; s.hy=Y; s.bodyA=th; s.bodyW=0; s.x=px; s.y=py; second(s,0,0); take(s,T,ST.HOOK,i,ID.HOOK+i,1,X,Y); return true; }
  for(let v=0;v<L.vines.length;v++){ if(!free(s,ID.VINE+v))continue; const V=L.vines[v], o=v*VN; let best=-1, bd=T.swReach*T.swReach; for(let i=4;i<VN;i++){ const dx=s.vineX[o+i]-hx, dy=s.vineY[o+i]-hy, d=dx*dx+dy*dy; if(d<bd){ bd=d; best=i; } } if(best<0)continue;
    const th=clamp(Math.atan2(s.vineX[o+best]-V[0],Math.max(0.1,s.vineY[o+best]-V[1])),-T.swMax,T.swMax), sn=Math.sin(th), c=Math.cos(th); let R=clamp(V[2]*best/(VN-1),V[2]*0.35,V[2]*0.93);
    for(let q=0;q<4&&G.blocked(s,L,V[0]+sn*(R+T.com),V[1]+c*(R+T.com)+0.75);q++) R-=0.35;             // no room to hang there: a little higher, or not at all
    if(R<1||G.blocked(s,L,V[0]+sn*(R+T.com),V[1]+c*(R+T.com)+0.75))continue;
    speedIn(s,T); s.R=R; s.th=th; s.om=clamp((s.vx*c-s.vy*sn)/(R+T.com)*T.swCatch,-4.2,4.2); s.bodyA=th; s.bodyW=0; s.hx=V[0]+sn*R; s.hy=V[1]+c*R; second(s,sn*0.13,c*0.13); comPlace(s,T); take(s,T,ST.VINE,v,ID.VINE+v,wants(s),s.hx,s.hy); return true; }
  for(let p=0;p<L.bows.length;p++){ if(!free(s,ID.BOW+p))continue; const b=L.bows[p], th=s.bowTh[p]; let ok=false; for(let u=0.6;u<1.01;u+=0.1){ const dx=G.bowX(b,th,u)-hx, dy=G.bowY(b,th,u)-hy; if(dx*dx+dy*dy<T.bowReach*T.bowReach)ok=true; } if(!ok)continue;
    const X=G.bowX(b,th,GRIP), Y=G.bowY(b,th,GRIP); if(G.blocked(s,L,X,Y+T.com+0.75))continue;
    speedIn(s,T); const jx=bowJX(b,th), jy=bowJY(b,th); s.cameIn=sgn(s.vx)||s.face; s.aim=0; s.bowOm[p]=(s.vx*jx+s.vy*jy*0.5)/(jx*jx+jy*jy+T.bowOwn); s.hx=X; s.hy=Y; s.hvx=s.vx*0.5; s.hvy=0; s.bodyA=clamp(-s.vx*0.02,-0.4,0.4); s.bodyW=s.vx*0.12; second(s,0,0.15); comPlace(s,T); take(s,T,ST.BOW,p,ID.BOW+p,wants(s),X,Y); return true; }
  for(let k=0;k<L.lines.length;k++){ const r=L.lines[k]; if(!free(s,ID.LINE+k)||s.x<r[0]+0.35||s.x>r[2]-0.35||s.vy<-9)continue; const y=G.lineY(s,L,k,s.x), d=hy-y; if(d<-T.lineReach||d>T.lineReach+Math.max(0,s.vy*DT)||G.blocked(s,L,s.x,y+T.com+0.75))continue;
    speedIn(s,T); s.hx=s.x; s.hy=y; s.hvx=s.vx; s.hvy=s.vy; pushSpan(s.lineV,k,r,s.x,s.vy*0.85); s.bodyA=clamp(-s.vx*0.03,-0.5,0.5); s.bodyW=clamp(s.vx*0.35,-4,4); second(s,s.face*0.2,0); comPlace(s,T); take(s,T,ST.LINE,k,ID.LINE+k,wants(s),s.x,y); return true; }
  return false;
};

// ---- on a rope
function walkX(s,T,L){                            // sideways on a rope, stopped by boxes, stepping onto low edges
  const nx=s.x+s.vx*DT, i=G.boxHit(s,L,nx,s.y-0.02,T.half,T.tall-0.04); if(i<0){ s.dist+=(nx-s.x)*s.face; s.x=nx; return; }
  const b=L.boxes[i]; if(s.y-b[1]<0.55&&s.y>b[1]&&G.boxHit(s,L,nx,b[1]-0.01,T.half,T.tall)<0){ s.y=b[1]; s.x=nx; G.go(s,ST.GROUND); return; }
  s.x=s.x<(b[0]+b[2])/2?b[0]-T.half-1e-4:b[2]+T.half+1e-4; s.vx=0;
}
function rope(s,I,T,L){
  const k=s.obj, r=L.ropes[k], old=s.vy, dir=I.x, c=G.cap(s,T); if(dir)s.face=dir;
  if(dir&&dir*s.vx>c)s.vx=toward(s.vx,dir*c,T.overDrag*DT); else s.vx=toward(s.vx,dir*c,(dir&&dir*s.vx>=0?T.accel:T.brake)*DT);
  walkX(s,T,L); if(s.st!==ST.ROPE)return;
  if(s.x<r[0]||s.x>r[2]){ s.vy=0; leave(s,ID.ROPE+k,0.05); G.toAir(s); s.coy=T.coyote; return; }
  const y=G.ropeY(s,L,k,s.x), v=nodeLerp(s.ropeV,k,r,s.x), rest=lineRest(r,s.x); s.slope=(G.ropeY(s,L,k,s.x+0.15)-G.ropeY(s,L,k,s.x-0.15))/0.3; s.load=clamp((y-rest)/2,0,1);
  const w=G.boxHit(s,L,s.x,y,T.half,T.tall); if(w>=0){ const b=L.boxes[w]; if(y-b[1]<0.55&&G.boxHit(s,L,s.x,b[1]-0.01,T.half,T.tall)<0){ s.y=b[1]; s.vy=0; G.go(s,ST.GROUND); return; } s.x=s.x<(b[0]+b[2])/2?b[0]-T.half-1e-4:b[2]+T.half+1e-4; s.vx=0; }
  s.y=y; s.vy=v; if(s.jbuf>0)s.armed=true;
  // pressed while it sinks: the jump waits for the push. Pressed on the way up, or standing: it goes now.
  if(s.armed&&(v<-4?y-rest<T.ropeGive*1.15:v<=1.5&&s.load<0.55)){ throwUp(s,I,T,s.ropeV,k,r,ID.ROPE+k,T.ropeHop); return; }
  if(v>old+T.ropeWeight*DT*1.05&&old<-T.ropeStick){ s.vy=old; const x=s.vx; leave(s,ID.ROPE+k,0.1); G.toAir(s); s.vx=x; s.cut=false; G.emit(s,EV.FLING,s.x,s.y,-old/20); }
}
function throwUp(s,I,T,V,k,r,id,hop){ const back=Math.max(0,-s.vy), v=Math.min(T.ropeMax,back*1.04+(back>4?T.ropeSpring:hop)); pushSpan(V,k,r,s.x,T.ropeKick); leave(s,id,0.3); s.jbuf=0; s.vy=-v; s.burst=1; G.toAir(s); s.cut=back<4; G.emit(s,back>4?EV.FLING|EV.BOUNCE:EV.JUMP,s.x,s.y,v/20); }

// ---- the overhead line
function overhead(s,I,T,L){
  const k=s.obj, r=L.lines[k], ov=s.vx, dir=I.x; if(dir){ s.face=dir; if(!s.twoHands&&s.atk===0&&s.stT>0.05)hold(s,2); }                    // going hand over hand needs both hands
  const run=s.twoHands?dir*T.lineRun:0; if(dir&&dir*s.vx>T.lineRun)s.vx=toward(s.vx,run,T.lineGlide*DT); else s.vx=toward(s.vx,run,T.lineAccel*DT);
  const nx=clamp(s.x+s.vx*DT,r[0]+0.35,r[2]-0.35); if(nx!==s.x+s.vx*DT)s.vx=0; const y=G.lineY(s,L,k,nx);
  if(G.blocked(s,L,nx,y+T.com+0.75)){ s.vx=0; } else { s.dist+=(nx-s.x)*s.face; s.x=nx; }
  const yy=G.lineY(s,L,k,s.x), v=nodeLerp(s.lineV,k,r,s.x), ax=(s.vx-ov)/DT, x=s.x; bodySwing(s,T,ax*0.6,clamp((v-s.hvy)/DT,-40,30),2.4);
  s.hx=x; s.hy=yy; s.hvy=v; s.hvx=s.vx; s.vy=v; s.x=x; s.y=yy+Math.cos(s.bodyA)*T.com+0.75; second(s,s.face*0.2,0); s.load=clamp((yy-lineRest(r,x))/2,0,1); s.slope=(G.lineY(s,L,k,x+0.3)-G.lineY(s,L,k,x-0.3))/0.6;
  if(s.jbuf>0)s.armed=true;
  if(s.armed&&s.stT>0.08&&(v<-4?yy-lineRest(r,x)<T.lineGive*1.15:v<=1.5&&s.load<0.55)){ s.vx+=dir*2.4; if(Math.abs(s.vx)>1)s.face=sgn(s.vx); throwUp(s,I,T,s.lineV,k,r,ID.LINE+k,T.lineHop); return; }
}

// ---- swinging: vines and lantern hooks. The last free pose is always kept, so nothing can wedge her
function swing(s,I,T,L,px,py,g,damp,max,lagK){
  const len=s.R+T.com, oth=s.th, oa=s.bodyA, ohx=s.hx, ohy=s.hy, ox=s.x, oy=s.y;
  if(I.x){ s.om+=I.x*T.swPump*(s.om*I.x>=0?1:0.8)*DT*(Math.abs(s.th)<0.3?1+4*Math.exp(-Math.abs(s.om)*3):Math.min(1,Math.abs(s.om)*1.5)); if(s.atk===0)s.face=I.x; }
  s.om+=(-g/len*Math.sin(s.th)-s.om*damp)*DT; s.th+=s.om*DT; if(Math.abs(s.th)>max){ s.th=sgn(s.th)*max; s.om*=-0.2; }
  s.bodyA+=(s.th+clamp(s.om*lagK,-0.32,0.32)-s.bodyA)*0.3; s.hx=px+Math.sin(s.th)*s.R; s.hy=py+Math.cos(s.th)*s.R; comPlace(s,T);
  if(G.blocked(s,L,s.x,s.y)){ s.th=oth; s.om*=-0.35; s.bodyA=oa; s.hx=ohx; s.hy=ohy; s.x=ox; s.y=oy; s.blockT+=DT; } else s.blockT=Math.max(0,s.blockT-DT*0.5);
  const v=s.om*len; s.vx=v*Math.cos(s.th); s.vy=-v*Math.sin(s.th); s.load=clamp(Math.abs(s.th),0,1);
}
// pressed too early, while she swings back: it waits for the forward swing she is steering to
function letGo(s,I,T,id,k,hop,min){
  if(s.jbuf>0&&s.stT>0.08)s.armed=true; if(s.blockT>0.35){ leave(s,id,0.7); G.toAir(s); s.vx=0; s.vy=1; return true; }
  if(!s.armed||(I.x&&I.x*s.om<0&&s.stT<1.2&&Math.abs(s.om)>0.3&&s.blockT===0))return false;
  const vx=s.vx*k+I.x*1.2, vy=Math.min(0,s.vy*0.75)-hop; leave(s,id,min); s.burst=1; G.fling(s,vx,vy,T); s.em=Math.max(s.em,Math.sqrt(vx*vx+vy*vy)/20); s.ex=s.hx; s.ey=s.hy; return true;
}
function vine(s,I,T,L){
  const v=s.obj, V=L.vines[v]; if(I.y){ const R=clamp(s.R+(I.y>0?T.swSlip:-T.swClimb)*DT,1.2,V[2]*0.93), sn=Math.sin(s.th), c=Math.cos(s.th); if(!G.blocked(s,L,V[0]+sn*R+Math.sin(s.bodyA)*T.com,V[1]+c*R+Math.cos(s.bodyA)*T.com+0.75))s.R=R; }
  swing(s,I,T,L,V[0],V[1],T.swG,T.swDamp,T.swMax,0.13); second(s,Math.sin(s.th)*0.13,Math.cos(s.th)*0.13); s.vineTh[v]=s.th; s.vineOm[v]=s.om; stepVine(s,T,L,v,true); letGo(s,I,T,ID.VINE+v,T.swFling,T.swHop,0.6);
}
function hook(s,I,T,L){
  const i=s.obj, H=L.hooks[i]; swing(s,I,T,L,H[0],H[1]-T.hookLen,T.hookG,T.hookDamp,T.hookMax,0.07); second(s,0,0); s.hookTh[i]=s.th; s.hookOm[i]=s.om;
  if(letGo(s,I,T,ID.HOOK+i,T.hookFling,T.hookHop,0.6)){ s.hookOm[i]*=-0.4; return; } if(I.y>0&&s.stT>0.2){ leave(s,ID.HOOK+i,0.5); G.toAir(s); }
}

// ---- the bamboo bow
function bow(s,I,T,L){
  const p=s.obj, b=L.bows[p], th=s.bowTh[p], X=G.bowX(b,th,GRIP), Y=G.bowY(b,th,GRIP), vx=(X-s.hx)/DT, vy=(Y-s.hy)/DT, ox=s.x, oy=s.y; bodySwing(s,T,clamp((vx-s.hvx)/DT,-90,90)*0.55,clamp((vy-s.hvy)/DT,-60,30),3);
  s.hx=X; s.hy=Y; s.hvx=vx; s.hvy=vy; s.vx=vx; s.vy=vy; s.load=clamp(Math.abs(th)/1.3,0,1); comPlace(s,T); const ux=X-G.bowX(b,th,0.85), uy=Y-G.bowY(b,th,0.85), d=Math.sqrt(ux*ux+uy*uy)+1e-9; second(s,-ux/d*0.13,-uy/d*0.13);
  if(G.blocked(s,L,s.x,s.y)){ s.bowOm[p]*=-0.3; s.bodyA*=0.5; s.bodyW=0; s.bowTh[p]+=sgn(b[3]-th)*0.03; if(G.blocked(s,L,ox,oy)){ leave(s,ID.BOW+p,0.6); G.toAir(s); s.vx=0; s.vy=0; return; } s.x=ox; s.y=oy; }
  if(I.x&&s.atk===0)s.face=Math.abs(vx)>3?sgn(vx):-I.x;                                             // pulling back she faces where it will throw her
  if(s.jbuf>0){ if(!s.armed&&I.x===-s.cameIn&&th*s.cameIn<-0.3)s.aim=s.cameIn; s.armed=true; }
  if(s.armed&&s.stT>0.1){ const w=s.aim||I.x||sgn(vx)||1; if((th*w>-0.32&&vx*w>5)||(Math.abs(th)<0.35&&Math.abs(vx)<3)||s.stT>1.6){ const fx=clamp(vx*T.bowFling+w*1.5,-T.bowCap,T.bowCap), fy=Math.max(-19,Math.min(0,vy)-T.bowHop-Math.abs(fx)*0.2); leave(s,ID.BOW+p,0.6); s.burst=1; G.fling(s,fx,fy,T); s.em=1.2; s.ex=X; s.ey=Y; } }
}

// ---- the river: another spring
function river(s,I,T,L){
  const W=L.water[s.obj], depth=s.y-W[2], dir=I.x; if(dir)s.face=dir;
  s.vx=toward(s.vx,dir*T.swim,T.swimAccel*DT); s.vy+=(clamp(-T.buoyancy*(depth-T.floatDepth),-110,26)+(I.y>0?34:0)-s.vy*T.waterDrag*(s.vy<0&&depth<1.6&&!s.armed?3:1))*DT;
  let wall=0; const nx=s.x+s.vx*DT; if(G.boxHit(s,L,nx,s.y-0.02,T.half,T.tall-0.04)<0&&nx>L.bounds[0]+0.5&&nx<L.bounds[2]-0.5){ s.dist+=(nx-s.x)*s.face; s.x=nx; } else { wall=sgn(s.vx); s.vx=0; }
  const oy=s.y; s.y=Math.min(s.y+s.vy*DT,G.floorAt(L,s.x)); if(G.boxHit(s,L,s.x,s.y,T.half,T.tall)>=0){ s.y=oy; s.vy=0; } else if(s.y>oy+s.vy*DT+1e-9||s.y===G.floorAt(L,s.x))s.vy=Math.min(0,s.vy);
  if(s.jbuf>0)s.armed=true; const now=s.y-W[2]; s.load=clamp((now-T.floatDepth)/3,0,1);
  if(s.x<W[0]||s.x>W[1]){ G.toAir(s); return; }
  if(s.armed&&s.stT>T.waterWait&&now<T.floatDepth+0.35&&s.vy<2.5){ const v=Math.min(T.waterMax,Math.max(0,-s.vy)+T.waterJump); s.jbuf=0; s.armed=false; s.vy=-v; G.toAir(s); s.cut=false; if(wall){ s.wallC=0.3; s.wd=wall; } G.emit(s,EV.BOUNCE|EV.SPLASH,s.x,W[2],v/20); return; }
  if(now<0.35&&s.vy<0){ G.toAir(s); s.cut=false; }
}
G.toysMode=function(s,I,T,L){ switch(s.st){ case ST.ROPE: rope(s,I,T,L); break; case ST.LINE: overhead(s,I,T,L); break; case ST.VINE: vine(s,I,T,L); break; case ST.HOOK: hook(s,I,T,L); break; case ST.BOW: bow(s,I,T,L); break; case ST.WATER: river(s,I,T,L); break; default: G.toAir(s); } };
}
