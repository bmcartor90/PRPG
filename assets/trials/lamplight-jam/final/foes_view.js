'use strict';
// LAMPLIGHT foes, drawn (Briar). Reads the state, never writes it. World tiles; the camera is already applied.
// Red is theirs, gold is yours. foes.png is painted by /home/claude/jam/briar/final_art/build.py.
var G = globalThis.G = globalThis.G || {};
{
const A={"hog_walk":[[0,0,242,144,108.6,137.4],[244,0,242,144,108.6,137.4],[488,0,242,144,108.6,137.4],[732,0,242,144,108.6,137.4],[976,0,242,144,108.6,137.4],[1220,0,242,144,108.6,137.4]],"hog_tell":[[1464,0,242,141,108.6,134.4],[1708,0,242,139,108.6,132.6]],"hog_run":[[0,146,247,140,108.6,133.8],[249,146,247,140,108.6,133.8],[498,146,247,140,108.6,133.8],[747,146,247,140,108.6,133.8],[996,146,247,140,108.6,133.8],[1245,146,247,140,108.6,133.8]],"hog_skid":[[1494,146,244,145,108.6,138.6]],"hog_flip":[[1740,146,197,139,87.6,106.8],[0,293,197,139,87.6,106.8],[199,293,197,139,87.6,106.8],[398,293,197,139,87.6,106.8]],"heart":[[597,293,164,164,81.6,81.6],[763,293,223,223,111.0,111.0],[988,293,238,238,118.2,118.2],[1228,293,253,253,126.0,126.0],[1483,293,268,268,133.2,133.2],[1753,293,256,256,127.2,127.2]],"lash":[[0,563,52,219,25.8,213.6]],"head_r":[[54,563,214,200,34.0,100.0],[270,563,214,200,34.0,100.0],[486,563,214,200,34.0,100.0],[702,563,214,200,34.0,100.0],[918,563,214,200,34.0,100.0]],"vroot":[[1134,563,280,170,140.0,20.0]],"vthorn":[[1416,563,72,36,36.0,18.0]],"head_g":[[1490,563,214,200,34.0,100.0],[1706,563,214,200,34.0,100.0]],"vbody":[[1922,563,48,128,24.0,0.0],[1972,563,48,128,24.0,0.0]]}, PX=321/1.7*.6;            // atlas pixels in one tile
const RED='#e8431f', REDD='#7c1f14', GOLD='#ffc53c', GOLDL='#ffe9a8', INK='#0b1214', PALE='#eee7d2', LEAF='#3d7467';
const NF=16, D=Math.PI/180, lerp=(a,b,t)=>a+(b-a)*t, lim=(v,a,b)=>v<a?a:v>b?b:v;
let img=null, ready=false, ropes=[], halo=null, haloR=null, W=null, seed=9;
const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
// whole numbers must not be eased between steps, so they are kept from the last real step
const q={n:-1,seen:false,fk:new Float32Array(NF),ft:new Float32Array(NF),hp:new Float32Array(NF),fd:new Float32Array(NF),atk:0,st:0,face:1,obj:-1,cut:0,cutF:1,flash:new Float32Array(NF),at:0};
let bits=[], rings=[], gate=0;
let wait=null;
function load(again){ if(again)wait=null; if(!wait)wait=new Promise(done=>{ img=new Image(); img.onerror=()=>done(); img.onload=()=>{ for(let k=0;k<2;k++){ const f=A.vbody[k], c=document.createElement('canvas'); c.width=40; c.height=192; const g=c.getContext('2d'); for(const y of[0,128])g.drawImage(img,f[0]+f[4]-20,f[1]+1,40,128,0,y,40,128); ropes[k]=c; } halo=glow('255,197,60'); haloR=glow('232,67,31'); ready=true; done(); }; img.src='foes.png'; }); return wait; }
function glow(c){ const o=document.createElement('canvas'); o.width=o.height=128; const g=o.getContext('2d'), r=g.createRadialGradient(64,64,0,64,64,64); r.addColorStop(0,`rgba(${c},.55)`); r.addColorStop(.4,`rgba(${c},.2)`); r.addColorStop(1,`rgba(${c},0)`); g.fillStyle=r; g.fillRect(0,0,128,128); return o; }
const F=(n,i)=>{ const a=A[n]; return a[lim(i|0,0,a.length-1)]; };
function spr(f,sc){ const k=(sc||1)/PX; W.drawImage(img,f[0],f[1],f[2],f[3],-f[4]*k,-f[5]*k,f[2]*k,f[3]*k); }
function lit(x,y,r,a,red){ W.save(); W.globalCompositeOperation='lighter'; W.globalAlpha=a; W.drawImage(red?haloR:halo,x-r,y-r,2*r,2*r); W.restore(); }
function at(x,y,a,sx,sy){ W.save(); W.translate(x,y); if(a)W.rotate(a); if(sx!==undefined)W.scale(sx,sy===undefined?1:sy); }
function strip(p,gold,w,taper){                 // the twisted vine laid along points
  let u=0, all=0; if(taper)for(let i=1;i<p.length;i++)all+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);
  for(let i=1;i<p.length;i++){ const a=p[i-1], b=p[i], dx=b[0]-a[0], dy=b[1]-a[1], m=Math.hypot(dx,dy), n=Math.max(1,Math.round(m/.16)), l=m/n, an=Math.atan2(dy,dx)-Math.PI/2;
    for(let k=0;k<n;k++){ const t=(k+.5)/n, ww=taper?w*Math.min(1,.12+(all-u)/taper):w; W.save(); W.translate(a[0]+dx*t,a[1]+dy*t); W.rotate(an); W.drawImage(ropes[gold?1:0],0,(u*PX)%128,40,Math.min(60,l*PX+2),-ww/2,-l/2-.012,ww,l+.024); W.restore(); u+=l; } } }
function curve(ax,ay,bx,by,bow,wig,n){ const p=[], dx=bx-ax, dy=by-ay, m=Math.hypot(dx,dy)+1e-6; for(let i=0;i<=n;i++){ const u=i/n, o=Math.sin(u*Math.PI)*bow+Math.sin(u*Math.PI*2)*wig; p.push([ax+dx*u-dy/m*o,ay+dy*u+dx/m*o]); } return p; }
function thornsOn(p,step){ const z=A.vthorn[0], k=1/PX; for(let i=2;i<p.length-2;i+=step){ const c=p[i], n=p[i+1]; at(c[0],c[1],Math.atan2(n[1]-c[1],n[0]-c[0])-Math.PI/2,i%2?1:-1); W.rotate(1.57); W.drawImage(img,z[0],z[1],24,36,-12*k,-44*k,24*k,36*k); W.restore(); } }

function vine(s,L,T,i,t){
  const V=G.VK, f=L.foes[i], rx=f[1], ry=f[2], up=f[4], k=q.fk[i], tt=q.ft[i], mx=s.fx[i], my=s.fy[i], gold=k===V.STUCK||k===V.HELD; let bow=.5*Math.sin(t*1.3+i), wig=.28*Math.sin(t*1.9+i), jaw=0, p;
  if(k===V.CUT){
    strip(curve(rx,ry,rx+.25*Math.sin(t+i),ry+up*lerp(2.4,1.2,Math.min(1,tt*2.5)),.2,.1,6),false,.3,.8);
    if(tt<1.6){ at(mx,my,tt*7*Math.sign(s.fvx[i]||1)); strip([[-1.6,.1],[-.7,0]],false,.3); W.translate(-.65,0); spr(F('head_g',1)); W.restore(); }
  } else {
    if(k===V.TELL){ const u=lim(tt/T.foeVineTell,0,1); bow=-.9*u*q.fd[i]; wig=.5*u; jaw=u<.35?1:u<.7?2:3; } else if(k===V.LUNGE){ bow=wig=0; jaw=4; } else if(k===V.STUCK){ bow=0; wig=.06*Math.sin(t*42)*Math.max(0,1-tt*4)+(tt>T.foeVineStuck-.3?.06*Math.sin(t*60):0); }
    if(k===V.HELD){ p=[[rx,ry],[s.hx,s.hy]]; const e=s.th-lim(s.om*.12,-.4,.4); for(let j=1;j<=4;j++){ const a=lerp(s.th,e,j/4); p.push([s.hx+Math.sin(a)*.27*j,s.hy+Math.cos(a)*.27*j]); } } else p=curve(rx,ry,mx,my,bow,wig,14);
    let b=p[p.length-1], a=p[p.length-2], an=Math.atan2(b[1]-a[1],b[0]-a[0]); if(k===V.TELL||k===V.LUNGE)an=Math.atan2(s.fay[i]-my,s.fax[i]-mx); else if(k===V.IDLE||k===V.BACK)an=up*Math.PI/2+Math.sin(t*1.1+i)*.35;
    if(k!==V.HELD){ b=[b[0]-Math.cos(an)*.7,b[1]-Math.sin(an)*.7]; p[p.length-1]=b; }
    if(k===V.TELL){                               // where it will bite
      const u=lim(tt/T.foeVineTell,0,1), dx=s.fax[i]-rx, dy=s.fay[i]-ry, m=Math.hypot(dx,dy)+1e-6, e=Math.min(T.foeVineReach,m+1), ex=rx+dx/m*e, ey=ry+dy/m*e; W.save(); W.lineCap='round'; for(const[c,w]of[[INK,.07],[RED,0]]){ W.strokeStyle=c; W.lineWidth=.07+.05*u+w; W.setLineDash([.28,.24]); W.lineDashOffset=-t*3; W.beginPath(); W.moveTo(mx,my); W.lineTo(ex,ey); W.stroke(); W.setLineDash([]); W.lineWidth=.09+w; W.beginPath(); W.arc(ex,ey,lerp(1.15,.42,u),0,7); W.stroke(); } W.restore(); lit(mx,my,1.2,.6*u,true); }
    if(gold){ const c=p[Math.floor(p.length*.6)]; lit(c[0],c[1],2.2,.5); lit(b[0],b[1],1.5,.7); }
    strip(p,gold,gold?.34:.3); if(!gold)thornsOn(p,3);
    at(b[0],b[1],an,1,Math.cos(an)<0?-1:1); spr(F(gold?'head_g':'head_r',gold?(k===V.HELD?0:1):jaw)); W.restore();
  }
  at(rx,ry,0,1,up<0?-1:1); spr(F('vroot',0)); W.restore();
}
function hog(s,L,T,i,t){
  const H=G.HK, f=L.foes[i], gy=f[2], k=q.fk[i], tt=q.ft[i], x=s.fx[i], d=q.fd[i]||1;
  if(k===H.DEAD){ if(tt<2){ at(x,s.fy[i]-.5,tt*8*Math.sign(s.fvx[i]||1),d); W.translate(0,.5); spr(F('hog_skid',0)); W.restore(); } return; }
  const cyc=v=>Math.floor(((x*d/v)%1+1)%1*6); let n='hog_walk', j=cyc(1.1), ox=0, oy=0;
  if(k===H.TELL){ n='hog_tell'; j=tt<.2?0:1; ox=-d*.28*Math.min(1,tt/.3)+(tt>.2?.03*Math.sin(t*70):0); W.save(); W.lineCap='round'; W.lineJoin='round'; for(const[c,w]of[[INK,.19],[RED,.1]]){ W.strokeStyle=c; W.lineWidth=w; for(let m=0;m<3;m++){ const X=x+d*(1.75+m*.55+tt); W.beginPath(); W.moveTo(X,gy-.95); W.lineTo(X+d*.3,gy-.6); W.lineTo(X,gy-.25); W.stroke(); } } W.restore(); lit(x+d*.8,gy-.6,1.1,.6,true); }
  else if(k===H.CHARGE){ n='hog_run'; j=cyc(1.9); lit(x+d*.7,gy-.6,1.4,.6,true); } else if(k===H.SKID){ n='hog_skid'; j=0; lit(x-d*.95,gy-.45,.9,.9); } else if(k===H.FLIP){ n='hog_flip'; j=Math.floor(t*12)%4; oy=-Math.max(0,Math.sin(Math.min(1,tt/.3)*Math.PI))*.7; lit(x,gy-.6+oy,1.6,.8); }
  at(x+ox,gy+oy+.03,0,d); spr(F(n,j)); W.restore();
}
function heart(s,L,T,i,t){
  const B=G.BK, k=q.fk[i], tt=q.ft[i], x=s.fx[i], y=s.fy[i], dead=q.hp[i]<=0, open=1-q.hp[i]/T.heartHp, gy=G.floorAt(L,x), v=W.view, top=(v?v[1]:y-14)-1.5;
  if(gate<1){ W.save(); W.beginPath(); W.rect(x-.6,top-1,3.4,gy-top+1); W.clip(); W.translate(0,-gate*gate*(gy-top+3)); for(let j=0;j<3;j++){ const p=[]; for(let Y=Math.floor(top)-1;Y<gy+.8;Y+=.8)p.push([x+.75+j*.38+.2*Math.sin(Y*.9+j*2.1),Y]); strip(p,false,.42-.05*j); }
    W.strokeStyle=INK; W.lineWidth=.05; W.fillStyle=RED; for(let Y=Math.floor(top);Y<gy;Y+=.7){ const l=(Math.round(Y*10)%3+3)%3, X=x+.62+.2*Math.sin(Y*.9); W.beginPath(); W.moveTo(X+.12,Y-.15); W.lineTo(X-.36-.1*l,Y-.1); W.lineTo(X+.12,Y+.14); W.closePath(); W.fill(); W.stroke(); } W.restore(); }
  if(gate<1)for(let j=0;j<6;j++){ const a=(j<3?200+j*28:-20-(j-3)*28)*D, far=1; strip(curve(x,lerp(y,gy+.3,Math.min(1,gate*1.6)),x+Math.cos(a)*2.1*far,gy+.15,(j<3?-1:1)*(.5+.2*(j%3))*(1-gate),.1,7),false,.24*(1-gate*.7),1.2); }    // roots that hold it to the ground
  if(k===B.LASH||k===B.TELL){ const l=k===B.LASH, u=lim(tt/(l?T.heartLash:T.heartTell),0,1), r=l?T.heartR+(T.heartLashR-T.heartR)*Math.min(1,u*2):T.heartR+.25*Math.abs(Math.sin(t*30))*u;
    if(!l){ W.save(); W.setLineDash([.3,.26]); W.lineDashOffset=-t*3; for(const[c,w]of[[INK,.17],[RED,.09]]){ W.strokeStyle=c; W.lineWidth=w; W.beginPath(); W.arc(x,y,lerp(T.heartR,T.heartLashR,Math.min(1,u*1.3)),0,7); W.stroke(); } W.restore(); }
    lit(x,y,l?r+1.2:2,.8,true); const back=l&&u>.6?1-(u-.6)/.4*.8:1; for(let j=0;j<14;j++){ const a=j*360/14*D+.12*Math.sin(j*3), sc=r*back/1.98; at(x,y,a,Math.min(1,sc*1.2),sc); spr(F('lash',0)); W.restore(); } }
  const hit=q.flash[i], sh=(k===B.TELL?.05*Math.sin(t*66):0), sc=dead?Math.max(0,1.2-tt*.9):1.16+.03*Math.sin(t*(4+6*open))+.16*hit;
  if(!dead||tt<1.2){ if(!dead)lit(x,y,1.2+2.2*open+(k===B.REEL?1:0),.35+.6*open); W.save(); if(dead)W.globalAlpha=Math.max(0,1-tt/1.2); at(x+sh,y+(dead?tt*tt*2:0),dead?tt*1.2:.1*Math.sin(t*1.3)+(k===B.REEL?.25*Math.sin(t*9):0)); spr(F('heart',dead?5:k===B.REEL?4:Math.min(4,Math.ceil(open*4-.01))),sc); W.restore(); W.restore(); }
}

function spray(x,y,n,c,v,up){ for(let i=0;i<n;i++){ const a=rnd()*6.283, m=v*(.3+rnd()); bits.push({x,y,vx:Math.cos(a)*m,vy:Math.sin(a)*m-up,r:.05+rnd()*.12,a:rnd()*6,w:(rnd()-.5)*18,l:0,m:.3+rnd()*.4,c}); } if(bits.length>160)bits.splice(0,bits.length-160); }
function tick(s,L,T){                              // once after every G.step: remembers whole numbers, turns events into paper scraps
  const E=G.EV, e=s.ev, x=s.ex, y=s.ey, dt=G.DT; q.seen=true; q.n=s.n; q.st=s.st; q.face=s.face; q.obj=s.obj; q.atk=s.atk; q.at=s.atkT;
  for(let i=0;i<L.foes.length;i++){ if(s.fhp[i]<q.hp[i]&&q.hp[i]>0)q.flash[i]=1; q.flash[i]=Math.max(0,q.flash[i]-dt*5); if(L.foes[i][0]===3)gate=s.fhp[i]<=0?Math.min(1,gate+dt*1.1):0; q.fk[i]=s.fk[i]; q.ft[i]=s.ft[i]; q.hp[i]=s.fhp[i]; q.fd[i]=s.fd[i]; }
  if(s.stop<=0||e){ if(e&E.HIT){ spray(x,y,12,GOLD,9,2); spray(x,y,5,GOLDL,12,1); rings.push({x,y,l:0,m:.18,r:1.1,c:GOLDL}); } if(e&E.HEARTHIT){ spray(x,y,12,RED,10,3); rings.push({x,y,l:0,m:.26,r:2.2,c:GOLD}); }
    if(e&E.BOUNCE){ spray(x,y,9,GOLDL,7,1); rings.push({x,y,l:0,m:.2,r:.9,c:GOLD}); } if(e&(E.CLANG|E.BLOCK)){ spray(x,y,9,PALE,8,1); rings.push({x,y,l:0,m:.14,r:.7,c:PALE}); } if(e&E.BASH){ spray(x,y,12,GOLDL,10,2); rings.push({x,y,l:0,m:.22,r:1.5,c:GOLDL}); }
    if(e&E.HURT){ spray(x,y,16,RED,9,2); rings.push({x,y,l:0,m:.22,r:1.3,c:RED}); } if(e&E.HOGCHARGE)spray(x,y,8,LEAF,5,3); }
  for(let i=bits.length-1;i>=0;i--){ const b=bits[i]; b.l+=dt; if(b.l>b.m){ bits.splice(i,1); continue; } b.vy+=16*dt; b.vx*=1-2*dt; b.x+=b.vx*dt; b.y+=b.vy*dt; b.a+=b.w*dt; }
  for(let i=rings.length-1;i>=0;i--){ rings[i].l+=dt; if(rings[i].l>rings[i].m)rings.splice(i,1); }
}
function reset(){ bits=[]; rings=[]; gate=0; q.n=-1; q.seen=false; q.flash.fill(0); q.hp.fill(0); q.fk.fill(0); }
function sync(s,L,T){ if(!q.seen||s.n<q.n-2){ reset(); tick(s,L,T); } else if(s.n>q.n+1.5)tick(s,L,T); }
function back(ctx,s,L,T,time){
  if(!img)load(); if(!ready)return; W=ctx; sync(s,L,T); const v=ctx.view;
  for(let i=0;i<L.foes.length;i++){ const f=L.foes[i]; if(v&&(Math.max(f[1],s.fx[i])<v[0]-5||Math.min(f[1],s.fx[i])>v[2]+5||Math.max(f[2],s.fy[i])<v[1]-5||Math.min(f[2],s.fy[i])>v[3]+6))continue; if(f[0]===1)vine(s,L,T,i,time); else if(f[0]===2)hog(s,L,T,i,time); else heart(s,L,T,i,time); }
}
function arc(s,T){                                  // the cut, printed as one crescent. It starts behind her shoulder and ends below her knee.
  const u=q.at; if(!(q.atk===1||q.atk===2)||u<.03||u>.25)return; const k=(u-.03)/.22, r=T.cutReach, head=lerp(-2.0,1.05,Math.min(1,k*2)), tail=lerp(-2.3,.95,k*k), th=.6*(1-k*.75), low=s.low?.45:.95;
  lit(s.x+q.face*1.1,s.y-low,1.7,.5*(1-k)); at(s.x,s.y-low,0,q.face);
  for(const[c,o,z]of[[INK,.05,1.22],[GOLD,0,1],[GOLDL,-.03,.5]]){ W.fillStyle=c; W.beginPath(); for(let i=0;i<=18;i++){ const a=lerp(tail,head,i/18); W.lineTo(Math.cos(a)*(r+o),Math.sin(a)*(r+o)*.88); } for(let i=18;i>=0;i--){ const m=i/18, a=lerp(tail,head,m), w=th*z*Math.sin(Math.PI*Math.pow(m,1.7)); W.lineTo(Math.cos(a)*(r+o-w),Math.sin(a)*(r+o-w)*.88); } W.fill(); } W.restore();
}
function front(ctx,s,L,T,time){
  if(!ready)return; W=ctx; arc(s,T);
  if(q.atk===3)for(const o of[-.17,0,.17]){ W.fillStyle=o?GOLD:GOLDL; W.beginPath(); W.moveTo(s.x+o-.05,s.y-1.85); W.lineTo(s.x+o,s.y-(o?3.4:4)); W.lineTo(s.x+o+.05,s.y-1.85); W.fill(); }
  for(const r of rings){ const u=r.l/r.m; W.save(); W.globalAlpha=1-u; W.strokeStyle=r.c; W.lineWidth=.16*(1-u)+.02; W.beginPath(); W.arc(r.x,r.y,r.r*(.35+.65*Math.sqrt(u)),0,7); W.stroke(); W.restore(); }
  for(const b of bits){ const z=b.r*(1-b.l/b.m), c=Math.cos(b.a), n=Math.sin(b.a); W.fillStyle=b.c; W.beginPath(); W.moveTo(b.x+c*z*1.6,b.y+n*z*1.6); W.lineTo(b.x-n*z*.7,b.y+c*z*.7); W.lineTo(b.x-c*z*1.6,b.y-n*z*1.6); W.lineTo(b.x+n*z*.7,b.y-c*z*.7); W.fill(); }
}
G.foesView={load,reset,tick,back,front,drawBack:back,drawFront:front,get ready(){ return ready; }};
}
