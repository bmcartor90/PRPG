'use strict';
// Sorrel, the ember runner. A jointed figure drawn from the state every frame: no sprite sheets, so any angle and any grip works.
// Local space: tiles, feet at (0,0), she faces +x. Boots and gloves are the colour of the things they are made to touch.
const HEATC=['#6b2a2c','#a02c22','#cc3018','#ea4410','#f85c0a','#ff7a00'], HEATT=['#8a3a34','#c8442a','#f0601c','#ff8a14','#ffb31a','#ffe14a'];
const LEG=.40, ARM=.29, TORSO=.50, SHO=.41;
function Hero(){
  const lim=(v,a,b)=>v<a?a:v>b?b:v, mix=(a,b,t)=>a+(b-a)*t, ez=t=>t*t*(3-2*t);
  // pose: 0 hipX 1 hipY 2 lean | 3,4 near foot 5,6 far foot | 7,8 near hand 9,10 far hand | 11 look 12,13 foot pitch near, far
  let from=null, last=null, key=-1, bt=0, bd=.09, ph=0, pd=0, spin=0, spinT=0, spinD=.42, squash=0, handN=0, kneeN=1, kneeF=1, sc=null, scf=1, info={err:0}, seenN=-1;
  const run=(v,sl,leanK)=>{ const st=lim(1.2+v*.27,1.3,5.4), duty=Math.min(.55,1.08/st), A=st*duty/2;
    const foot=q=>{ q=((q%1)+1)%1; if(q<duty){ const t=q/duty; return [A*(1-2*t)+.04,-.06,t<.3?-.25*(1-t/.3):t>.6?(t-.6)*1.6:0]; } const t=(q-duty)/(1-duty), k=lim(v/9,.35,1), e=ez(t); return [-A+2*A*e+.04+.16*Math.sin(Math.PI*t)*k,-.06-(.50*k*Math.sin(Math.PI*Math.min(1,t*1.08))**.8*(1-.25*t)),mix(1.15,-.35,t)*k]; };
    const a=foot(ph), b=foot(ph+.5), c=Math.cos(2*Math.PI*(ph-.05)), k=lim(v/10,.3,1), up=.05*Math.cos(4*Math.PI*ph-.6)*k, L=lim(v*.034,.05,.62)*leanK;
    const shx=Math.sin(L)*SHO, hy=-.82+up+.05*k, sy=hy-Math.cos(L)*SHO, arm=w=>[shx+.03+w*.40*k+.06*k,sy+.30-.10*k-Math.max(0,w)*.20*k-(w<0?w*.02:0)];
    const hn=arm(-c), hf=arm(c); return [0,hy,L,a[0],a[1]+a[0]*sl,b[0],b[1]+b[0]*sl,hn[0],hn[1],hf[0],hf[1],-L*.55,a[2]+Math.atan(sl),b[2]+Math.atan(sl)]; };
  // hang below a pin: everything placed from the hand so the grip never slips
  const hang=(px,py,ax,tuck,n,f,reach)=>{ const s=Math.sin(ax), c=Math.cos(ax), shx=px+s*reach, shy=py+c*reach, hx=shx+s*SHO, hy=shy+c*SHO, lg=(o,a,l)=>[hx+Math.sin(ax+a)*l+o,hy+Math.cos(ax+a)*l];
    const A=lg(0,tuck*.9-.10,.74-.20*Math.abs(tuck)), B=lg(.02,tuck*1.4+.16,.70-.26*Math.abs(tuck)); return [hx,hy,-ax,A[0],A[1],B[0],B[1],n[0],n[1],f[0],f[1],ax*.5-.12,.5-ax,.35-ax]; };
  function target(s,T,t){
    const f=s.face, v=Math.abs(s.vx), pin=(x,y)=>[(x-s.x)*f,y-s.y]; let p,k; info.pn=null; info.pf=null;
    switch(s.st){
    case 0: if(s.done&&v<.6){ const b=Math.sin(t*3)*.015; return [0,-.85+b,-.05,-.13,-.06,.14,-.06,-.24,-.94+b,.30,-1.80+b,-.35,0,0]; }
      if(v<.6){ const b=Math.sin(t*2.6)*.012; return [0,-.85+b,.04,-.13,-.06,.13,-.06,-.20,-.71+b,.20,-.75+b,.0,0,0]; }
      p=run(v,s.slope*f,1); p[1]+=squash*.16; return p;
    case 2: return [-.10,-.29,-.72,.62,-.07+.62*s.slope*f,.24,-.09+.2*s.slope*f,-.62,-.10-.6*s.slope*f,.10,-.66,.75,-.5+s.slope*f,-.1+s.slope*f];
    case 3: { p=[.0,-.80,1.12,-.66,-.62,-.58,-.44,.02,-.62,.84,-1.16,-.75,1.5,1.4]; return p; }
    case 4: { const up=lim(-s.vy/7,0,1), c=Math.cos(2*Math.PI*s.dist/1.5), w=.30, q=Math.sin(2*Math.PI*s.dist/1.5);
      const U=[-.10,-.80,.10,w,-.52-.30*c,w,-.52+.30*c,mix(-.1,w,.5+.5*q),-1.35-.3*q,mix(w,-.1,.5+.5*q),-1.35+.3*q,-.35,-1.45,-1.45], D=[-.16,-.74,-.20,w,-.12,w-.01,-.62,-.44,-1.42,w+.01,-1.50,.45,-1.2,-1.35]; info.wall=1; return D.map((d,i)=>mix(d,U[i],up)); }
    case 5: { const g=pin(s.hx,s.hy), th=s.th*f, r=[-Math.sin(th),-Math.cos(th)], om=s.om*f, n=[g[0]+r[0]*.02,g[1]+r[1]*.02], fr=[g[0]+r[0]*.24,g[1]+r[1]*.24]; info.pn=n; info.pf=fr; return hang(n[0]-.02*Math.cos(th),n[1],th-lim(om*.05,-.2,.2),lim(.25+th*.55-om*.06,-.5,.9),n,fr,.46); }
    case 6: { const th=s.th, d=Math.sign(s.om)||1, R=s.R, gx=s.hx+Math.sin(th)*(R-.98), gy=s.hy+Math.cos(th)*(R-.98), n=pin(gx,gy), g2=pin(gx-Math.sin(th)*.17,gy-Math.cos(th)*.17); info.pn=n; info.pf=g2; const flip=f; return hang(n[0],n[1],th*flip-(d*flip)*.32,.12,n,g2,.50); }
    case 7: { const g=pin(s.hx,s.hy), fast=v>11||Math.abs(s.slope)>.14, dir=Math.sign(s.vx*f)||1; if(fast){ const y=o=>o*s.slope*f, n=[g[0]-.10,g[1]+y(-.10)], q=[g[0]+.12,g[1]+y(.12)]; info.pn=n; info.pf=q; return hang(g[0],g[1],-lim(v*.034,.1,.7)*dir,.32,n,q,.47); }
      const S=1.24, c=s.dist/S, H=o=>{ let q=((c+o)%1+1)%1; if(q<.6){ const x=(.3-q)*S; return [g[0]+x*dir,g[1]+x*dir*s.slope*f,0]; } const u=(q-.6)/.4, x=mix(-.3,.3+.1*0,ez(u))*S-(.0); return [g[0]+(mix(-.3,.3,ez(u))*S)*dir,g[1]+.30*Math.sin(Math.PI*u),1]; }; const a=H(0),b=H(.5), sw=Math.sin(2*Math.PI*c*2)*.10; if(!a[2]) info.pn=a; if(!b[2]) info.pf=b; return hang(g[0],g[1]+.0,-.12*dir*lim(v/8,0,1)+sw,.10+sw,a,b,.40); }
    case 8: { const u=lim(s.stT/T.vaultTime,0,1), g=pin(s.hx,s.hy); g[0]+=.10; g[1]-=.03; const a=ez(u), hold=u<.55; if(hold) info.pn=g; const rel=hold?0:(u-.55)/.45; return [g[0]+mix(-.46,.12,a),g[1]+mix(.25,-.38,Math.sin(a*1.57)),mix(.35,.95,a),g[0]+mix(-.42,.02,a),g[1]+mix(.85,-.18,a),g[0]+mix(-.10,.62,a),g[1]+mix(.62,-.22,a),g[0]+rel*.05,g[1]-rel*.35,g[0]+mix(.1,.62,a),g[1]+mix(-.2,-.72,a),-.4,.5,.1]; }
    case 9: { const g=pin(s.hx,s.hy), sw=-.22*Math.exp(-s.stT*2.2)*Math.cos(s.stT*8), two=s.stT>.35; g[1]-=.02; g[0]+=.05; const o=[g[0]+.13,g[1]]; info.pn=g; const lo=[g[0]-.42,g[1]+.95]; const q=two?lim((s.stT-.35)*8,0,1):0, hf=[mix(lo[0],o[0],q),mix(lo[1],o[1],q)]; if(q===1) info.pf=o; return hang(g[0]-.30,g[1]+.05,sw,-.05,g,hf,.44); }
    }
    // in the air: from reaching up to stretched out to feet searching for the floor
    k=lim((s.vy+2)/13,-1,1); const h=lim(v/17,0,1);
    const R=[.02,-.84,.16+h*.34,-.26-h*.22,-.20-h*.12,.24,-.52,-.30-h*.12,-.98-.1*h,.34+h*.16,-1.62,-.25,1.0,.1], M=[0,-.82,.22+h*.42,-.40-h*.14,-.42-h*.06,.30+h*.10,-.42-h*.04,-.44,-1.16,.48,-1.22,-.3,1.1,-.2], F=[0,-.80,-.04+h*.2,-.22-h*.10,-.16,.22+h*.12,-.22,-.50,-1.48,.46,-1.42,.12,.4,-.15];
    p=k<0?M.map((m,i)=>mix(m,R[i],-k)):M.map((m,i)=>mix(m,F[i],k)); const fl=Math.sin(t*16)*.03*Math.max(0,k); p[8]+=fl; p[10]-=fl; return p; }
  function advance(s,T,L,t,dt){                  // once per drawn frame
    if(s.n!==seenN){ const d=Math.max(0,s.dist-pd); pd=s.dist; if(s.st===0) ph=(ph+d/lim(1.2+Math.abs(s.vx)*.27,1.3,5.4))%1; seenN=s.n; }
    if(s.ev&EV_LAND) squash=1; squash*=Math.exp(-dt*13);
    if(s.ev&(EV_FLING|EV_BOUNCE)||(s.ev&EV_JUMP&&s.ev&EV_LAUNCH)){ spinT=spinD=s.ev&EV_BOUNCE?.40:.44; } if(s.st!==AIR) spinT=0; spinT=Math.max(0,spinT-dt);
    const u=spinT>0?1-spinT/spinD:0; spin=spinT>0?ez(u)*Math.PI*2:0; info.tuck=spinT>0?Math.sin(Math.PI*u):0;
    const p=target(s,T,t); if(info.tuck>0){ const k=Math.min(1,info.tuck*1.5), C=[0,-.86,.75,.16,-.72,.22,-.64,.20,-.80,.26,-.86,.5,.3,.3]; for(let i=0;i<14;i++) p[i]=mix(p[i],C[i],k); }
    if(s.st===DASH&&s.ddy){ info.dash=Math.atan2(s.ddy,Math.abs(s.ddx)||.001); } else info.dash=0;
    const kk=s.st*2+(s.face>0?1:0); if(kk!==key){ from=last; key=kk; bt=0; bd=s.st===5||s.st===6||s.st===7||s.st===9?.05:s.st===0||s.st===2?.06:.10; }
    bt+=dt; if(from&&bt<bd){ const e=ez(bt/bd); const held=info.pn||info.pf; for(let i=0;i<14;i++) if(!held||(i>2&&i<7)||i>10) p[i]=mix(from[i],p[i],e); if(info.pn){ p[7]=info.pn[0]; p[8]=info.pn[1]; } if(info.pf){ p[9]=info.pf[0]; p[10]=info.pf[1]; } }
    last=p; scarf(s,p,t,dt); return p; }
  const rot=(x,y,a)=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)];
  function world(s,p,x,y){ const a=spin+info.dash; if(a){ const q=rot(x-p[0],y-p[1],a); x=q[0]+p[0]; y=q[1]+p[1]; } return [s.x+s.face*x,s.y+y]; }
  // the scarf is a rope of points in the world: pinned at her nape, pushed out of her body, always drawn behind her
  function scarf(s,p,t,dt){
    const n=13, len=.95+s.heat*.36, seg=len/(n-1), nk=[p[0]+Math.sin(p[2])*(TORSO-.02)-.07,p[1]-Math.cos(p[2])*(TORSO-.02)], w=world(s,p,nk[0],nk[1]);
    if(!sc||Math.abs(sc[0][0]-w[0])>4||Math.abs(sc[0][1]-w[1])>4){ sc=[]; for(let i=0;i<n;i++) sc.push([w[0]-s.face*seg*i*.7,w[1]+seg*i*.5,w[0]-s.face*seg*i*.7,w[1]+seg*i*.5]); }
    const v=Math.hypot(s.vx,s.vy), st=dt*60; for(let i=1;i<n;i++){ const q=sc[i], dx=(q[0]-q[2])*.90, dy=(q[1]-q[3])*.90; q[2]=q[0]; q[3]=q[1]; const fl=Math.sin(t*(11+v*.5)-i*.85)*(.010+v*.0021)*(.25+i/n); q[0]+=dx-s.face*.004*st+fl*(s.vy/(v+1))*st; q[1]+=dy+(.0085-.0010*Math.min(v,8))*st+fl*(Math.abs(s.vx)/(v+1)+.15)*st; }
    sc[0][0]=w[0]; sc[0][1]=w[1];
    const a=world(s,p,p[0],p[1]), kn=[world(s,p,(p[0]+p[3])/2,(p[1]+p[4])/2),world(s,p,(p[0]+p[5])/2,(p[1]+p[6])/2)], caps=[[w,a,.17],[a,kn[0],.15],[a,kn[1],.15]];
    for(let it=0;it<7;it++){ for(let i=1;i<n;i++){ const q=sc[i-1], r=sc[i]; let dx=r[0]-q[0], dy=r[1]-q[1], d=Math.hypot(dx,dy)||1e-4, k=(d-seg)/d; if(i===1){ r[0]-=dx*k; r[1]-=dy*k; } else { q[0]+=dx*k*.5; q[1]+=dy*k*.5; r[0]-=dx*k*.5; r[1]-=dy*k*.5; } }
      for(let i=3;i<n;i++){ const r=sc[i]; for(const [c,e,R] of caps){ const ex=e[0]-c[0], ey=e[1]-c[1], u=lim(((r[0]-c[0])*ex+(r[1]-c[1])*ey)/(ex*ex+ey*ey+1e-6),0,1), qx=r[0]-c[0]-ex*u, qy=r[1]-c[1]-ey*u, d=Math.hypot(qx,qy); if(d<R){ const side=-s.face; r[0]+=side*(R-d)*.7; if(d>1e-3) r[1]+=qy/d*(R-d)*.3; } } if(s.st<3){ const gy=s.y-.05; if(r[1]>gy) r[1]=gy; } } } }
  function drawScarf(g,s,ghost,t){ if(!sc) return; const n=sc.length, h=s.heat, base=HEATC[h], tip=HEATT[h], side=(k,w)=>{ const a=sc[Math.max(0,k-1)], b=sc[Math.min(n-1,k+1)], dx=b[0]-a[0], dy=b[1]-a[1], d=Math.hypot(dx,dy)||1; return [sc[k][0]-dy/d*w,sc[k][1]+dx/d*w]; };
    const wd=k=>(.09+.10*Math.sin(Math.min(1,k/5)*1.57))*(k===n-1?.25:1)*(h>2?1+.12*Math.sin(t*22+k*2):1), curve=(A,B)=>{ const Q=[]; for(let k=0;k<n;k++) Q.push(side(k,A(k))); g.beginPath(); g.moveTo(Q[0][0],Q[0][1]); for(let k=1;k<n-1;k++) g.quadraticCurveTo(Q[k][0],Q[k][1],(Q[k][0]+Q[k+1][0])/2,(Q[k][1]+Q[k+1][1])/2); g.lineTo(Q[n-1][0],Q[n-1][1]); Q.length=0; for(let k=n-1;k>=0;k--) Q.push(side(k,B(k))); g.lineTo(Q[0][0],Q[0][1]); for(let k=1;k<n-1;k++) g.quadraticCurveTo(Q[k][0],Q[k][1],(Q[k][0]+Q[k+1][0])/2,(Q[k][1]+Q[k+1][1])/2); g.lineTo(Q[n-1][0],Q[n-1][1]); g.closePath(); }, path=e=>curve(k=>wd(k)+e,k=>-wd(k)-e);
    g.lineJoin='round'; if(!ghost){ if(h>=3){ g.save(); g.globalAlpha=.22+.07*(h-3); path(.13); g.fillStyle=tip; g.fill(); g.restore(); } path(.035); g.fillStyle=PAL.ink; g.fill(); }
    path(0); g.fillStyle=base; g.fill(); curve(wd,k=>wd(k)*.1); g.fillStyle=tip; g.fill();
    if(h>=4&&!ghost){ const q=sc[n-1]; for(let i=0;i<3;i++){ const a=t*17+i*2.1; g.fillStyle=i?'#ffae1a':'#fff3b8'; g.beginPath(); g.arc(q[0]-s.vx*.012*i+Math.sin(a)*.09,q[1]-.06*i+Math.cos(a*1.3)*.08,.10-.02*i,0,7); g.fill(); } } }
  const ik=(ax,ay,tx,ty,l,b)=>{ let dx=tx-ax, dy=ty-ay, d=Math.hypot(dx,dy)||1e-5; const m=l*2-.004; if(d>m){ tx=ax+dx/d*m; ty=ay+dy/d*m; dx=tx-ax; dy=ty-ay; d=m; } const h=Math.sqrt(Math.max(0,l*l-d*d/4)); return [ax+dx/2+b*dy/d*h,ay+dy/2-b*dx/d*h,tx,ty]; };
  function draw(g,s,p,t,ghost){
    drawScarf(g,s,ghost,t); const f=s.face; g.save(); g.translate(s.x,s.y); g.scale(f,1); if(spin||info.dash){ g.translate(p[0],p[1]); g.rotate(spin+info.dash); g.translate(-p[0],-p[1]); }
    const O=.036, ln=p[2], S=Math.sin(ln), C=Math.cos(ln), hx=p[0], hy=p[1], sh=[hx+S*SHO,hy-C*SHO], nk=[hx+S*TORSO,hy-C*TORSO], up=(x,y)=>[hx+x*C+y*-S*-1*-1,hy+x*S+y*C];
    const loc=(x,y)=>[hx+x*C-y*S,hy+x*S+y*C];                // x across, y along the spine (negative = up)
    const cap2=(a,b,ra,rb,col,e)=>{ const dx=b[0]-a[0], dy=b[1]-a[1], d=Math.hypot(dx,dy)||1e-5, n=Math.atan2(dy,dx); g.fillStyle=col; g.beginPath(); g.arc(a[0],a[1],ra+e,n+1.571,n-1.571); g.arc(b[0],b[1],rb+e,n-1.571,n+1.571); g.closePath(); g.fill(); };
    const limb=(a,k,b,r,col,sh2)=>{ if(!ghost){ cap2(a,k,r[0],r[1],PAL.ink,O); cap2(k,b,r[1],r[2],PAL.ink,O); } cap2(a,k,r[0],r[1],col,0); cap2(k,b,r[1],r[2],col,0); if(!ghost){ const o=r[1]*.38; cap2([a[0]-o,a[1]],[k[0]-o,k[1]+.01],r[0]*.55,r[1]*.55,sh2,0); cap2([k[0]-o,k[1]],[b[0]-o*.6,b[1]],r[1]*.55,r[2]*.6,sh2,0); } };
    const boot=(x,y,a,far)=>{ g.save(); g.translate(x,y); g.rotate(a); const q=e=>{ g.beginPath(); g.moveTo(-.09-e,-.17-e); g.lineTo(.07+e,-.17-e); g.lineTo(.09+e,-.06); g.quadraticCurveTo(.24+e,-.05-e,.24+e,.03); g.lineTo(.23+e,.06+e); g.lineTo(-.10-e,.06+e); g.quadraticCurveTo(-.13-e,-.05,-.09-e,-.17-e); g.fill(); }; if(!ghost){ g.fillStyle=PAL.ink; q(O); } g.fillStyle=far?PAL.goD:PAL.go; q(0); if(!ghost){ g.fillStyle='#8c3a2e'; g.fillRect(-.10,.025,.33,.035); g.fillStyle=far?'#b06a10':'#ffe58a'; g.fillRect(-.09,-.17,.16,.045); } g.restore(); };
    const leg=(fx,fy,pt,far)=>{ const o=far?.05:-.03, a=loc(o,0), q=ik(a[0],a[1],fx,fy-.09,LEG-.02,1), m=[mix(q[0],q[2],.35),mix(q[1],q[3],.35)]; limb(a,[q[0],q[1]],[q[2],q[3]],[.115,.088,.062],far?'#17505a':'#237280',far?'#103c46':'#185662'); if(!ghost) cap2(m,[q[2],q[3]],.078,.066,far?'#cfa884':PAL.bone,0); if(!ghost){ g.strokeStyle='#b98660'; g.lineWidth=.02; for(const k of[.5,.68,.86]){ const x=mix(q[0],q[2],k), y=mix(q[1],q[3],k), n=Math.atan2(q[3]-q[1],q[2]-q[0])+1.3; g.beginPath(); g.moveTo(x-Math.cos(n)*.066,y-Math.sin(n)*.066); g.lineTo(x+Math.cos(n)*.066,y+Math.sin(n)*.066); g.stroke(); } } boot(q[2],q[3]+.03,pt,far); return q; };
    const armD=(tx,ty,far)=>{ const a=loc(far?.10:-.04,-SHO), hi=ty<a[1]-.1, b=hi?1:-1, q=ik(a[0],a[1],tx,ty,ARM,hi?(tx>a[0]-.05?1:-1):-1); const e=Math.hypot(q[2]-tx,q[3]-ty); if(far?info.pf:info.pn) if(e>info.err){ info.err=e; info.at=[s.st,s.stT,s.x,far]; } limb(a,[q[0],q[1]],[q[2],q[3]],[.078,.064,.052],far?'#b5673f':'#d98550',far?'#8f4c30':'#b5633c'); const m=[mix(q[0],q[2],.52),mix(q[1],q[3],.52)]; if(!ghost) cap2(m,[q[2],q[3]],.075,.078,PAL.ink,.02); cap2(m,[q[2],q[3]],.066,.062,far?PAL.goD:PAL.go,0); if(!ghost){ g.fillStyle=PAL.ink; g.beginPath(); g.arc(q[2],q[3],.088+O*.7,0,7); g.fill(); } g.fillStyle=far?PAL.goD:PAL.go; g.beginPath(); g.arc(q[2],q[3],.088,0,7); g.fill(); if(!ghost){ g.fillStyle=far?'#ffc21f':'#ffe58a'; g.beginPath(); g.arc(q[2]+.02,q[3]-.028,.036,0,7); g.fill(); } };
    const hiN=p[8]<sh[1]-.12;
    armD(p[9],p[10],true); leg(p[5],p[6],p[13],true); leg(p[3],p[4],p[12],false);
    // body: short tunic, belt, scarf collar
    const poly=(P,col,e)=>{ g.fillStyle=col; g.beginPath(); const q=P.map(a=>loc(a[0],a[1])); g.moveTo((q[0][0]+q[q.length-1][0])/2,(q[0][1]+q[q.length-1][1])/2); for(let i=0;i<q.length;i++){ const r=q[(i+1)%q.length]; g.quadraticCurveTo(q[i][0],q[i][1],(q[i][0]+r[0])/2,(q[i][1]+r[1])/2); } g.closePath(); g.fill(); if(e){ g.strokeStyle=PAL.ink; g.lineWidth=e*2; g.stroke(); g.fill(); } };
    const sway=lim((s.vx*f)*.006,-.05,.12), B=[[-.13,-.50],[.12,-.50],[.19,-.36],[.16,-.16],[.21,.10],[.02-sway*.3,.15],[-.19-sway,.12],[-.17,-.14],[-.18,-.36]]; poly(B,PAL.bone,ghost?0:O); 
    if(!ghost){ poly([[-.13,-.49],[-.02,-.48],[-.05,-.30],[-.04,-.10],[-.05,.13],[-.18-sway,.11],[-.16,-.14],[-.17,-.36]],'#dcae86',0); poly([[-.175,-.10],[0,-.07],[.175,-.10],[.17,-.01],[0,.02],[-.18,-.01]],'#b8432f',0); poly([[.06,-.09],[.15,-.10],[.15,.0],[.06,.01]],PAL.go,0); g.strokeStyle='#c98f66'; g.lineWidth=.022; let a=loc(.12,-.45), b=loc(-.10,-.12); g.beginPath(); g.moveTo(a[0],a[1]); g.lineTo(b[0],b[1]); g.stroke(); }
    head(g,s,nk,ln+p[11],t,ghost,O); const col=HEATC[s.heat]; poly([[-.17,-.57],[0,-.55],[.17,-.56],[.19,-.46],[.02,-.40],[-.17,-.45]],col,ghost?0:O); if(!ghost) poly([[-.15,-.50],[.02,-.47],[.17,-.50],[.16,-.45],[.02,-.41],[-.15,-.45]],s.heat?HEATC[s.heat-1]:'#5c1f22',0);
    armD(p[7],p[8],false); g.restore(); }
  function head(g,s,nk,a,t,ghost,O){ g.save(); g.translate(nk[0],nk[1]); g.rotate(a); g.translate(.03,-.21); const v=lim(Math.hypot(s.vx,s.vy)/16,0,1), w=Math.sin(t*14)*.02*v;
    const hair=e=>{ g.beginPath(); g.moveTo(.19+e,-.12); g.quadraticCurveTo(.15,-.27-e,-.02,-.265-e); g.quadraticCurveTo(-.16,-.27-e,-.24,-.16); g.lineTo(-.46-.16*v-e,-.15-.03*v+w); g.lineTo(-.29,-.05); g.lineTo(-.43-.12*v-e,.05+w); g.lineTo(-.24,.07); g.lineTo(-.27-.05*v-e,.20+e-w); g.lineTo(-.06,.15+e); g.lineTo(.02,-.02); g.closePath(); };
    if(!ghost){ g.fillStyle=PAL.ink; g.beginPath(); g.arc(.02,-.02,.225+O*.6,0,7); g.fill(); }
    g.fillStyle='#d98550'; g.beginPath(); g.moveTo(.20,-.12); g.quadraticCurveTo(.235,-.04,.222,.01); g.lineTo(.255,.055); g.lineTo(.222,.075); g.quadraticCurveTo(.215,.165,.11,.185); g.quadraticCurveTo(-.10,.19,-.17,.05); g.lineTo(-.12,-.18); g.closePath(); g.fill();
    if(!ghost){ g.fillStyle='#b5633c'; g.beginPath(); g.moveTo(.11,.185); g.quadraticCurveTo(-.10,.19,-.17,.05); g.lineTo(-.05,.02); g.quadraticCurveTo(0,.13,.11,.185); g.fill(); g.fillStyle='#fffaf0'; g.beginPath(); g.ellipse(.135,.005,.05,.062,0,0,7); g.fill(); g.fillStyle='#0b2028'; g.beginPath(); g.ellipse(.152,.008,.030,.050,0,0,7); g.fill(); g.fillStyle='#fff'; g.beginPath(); g.arc(.162,-.012,.012,0,7); g.fill(); g.strokeStyle='#0b2028'; g.lineWidth=.026; g.lineCap='round'; g.beginPath(); g.moveTo(.085,-.082); g.lineTo(.205,-.062); g.stroke(); g.strokeStyle='#7c3226'; g.lineWidth=.02; g.beginPath(); g.moveTo(.155,.118); g.quadraticCurveTo(.185,.122,.205,.105); g.stroke(); }
    g.fillStyle=ghost?PAL.go:'#142c36'; hair(0); g.fill(); if(!ghost){ g.strokeStyle=PAL.ink; g.lineWidth=.03; g.lineJoin='round'; g.stroke(); g.fillStyle='#2c5a66'; g.beginPath(); g.moveTo(.12,-.20); g.quadraticCurveTo(-.04,-.25,-.20,-.14); g.lineTo(-.36-.12*v,-.13+w); g.quadraticCurveTo(-.10,-.17,.12,-.20); g.fill(); g.fillStyle=PAL.crust; g.beginPath(); g.moveTo(.195,-.13); g.quadraticCurveTo(-.02,-.12,-.235,-.02); g.lineTo(-.245,-.075); g.quadraticCurveTo(-.03,-.18,.185,-.18); g.fill(); g.fillStyle=PAL.go; g.beginPath(); g.arc(-.02,-.125,.035,0,7); g.fill(); }
    g.restore(); }
  return {advance,draw,info,reset(){sc=null;from=last=null;key=-1;spinT=0;},hips:s=>last?world(s,last,last[0],last[1]-.2):[s.x,s.y-.9],pose:()=>last,phase:()=>ph};
}
