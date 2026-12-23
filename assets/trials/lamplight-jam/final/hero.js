'use strict';
// Oda, drawn from joints every frame. Reads the state, never writes it. Units are tiles; she is 1.8 tall.
// G.hero.tick(s,L,T) after every G.step. G.hero.draw(ctx,s,L,T,time,scale) in world tiles. lampPoint() -> [x,y,glow,where]
var G = globalThis.G = globalThis.G || {};
G.hero = (() => {
  const TH=0.41, SH=0.41, UA=0.325, FA=0.325, TO=0.46, AN=0.075, INK='#0b1214', PI=Math.PI, sin=Math.sin, cos=Math.cos, HP=PI/2;
  const cl=(v,a,b)=>v<a?a:v>b?b:v, mix=(a,b,t)=>a+(b-a)*t, ease=t=>{ t=cl(t,0,1); return t*t*(3-2*t); };
  const C={ coat:'#a92b26', coatL:'#d1432f', coatH:'#f58a5e', tro:'#1a4240', troL:'#2f6b61', wrap:'#4a2b1f', wrapL:'#86543a', skin:'#8a4a2c', skinL:'#c57f50', skinH:'#efb584', boot:'#331d15', bootL:'#6d4530', cuff:'#2a1812', cuffL:'#5d3a28', belt:'#2b1a14', beltL:'#6a4733', hood:'#a99c80', hoodL:'#eee7d2', hoodH:'#fffdf4', hair:'#1b1219', hairL:'#4a323b', lace:'#f4d987' };
  const F={ coat:'#6d1a20', coatL:'#96302b', coatH:'#b24a36', tro:'#0f2b2c', troL:'#1c4743', wrap:'#2c1a14', wrapL:'#523425', skin:'#5d3020', skinL:'#8a5236', skinH:'#8a5236', boot:'#1f120e', bootL:'#432a1e', cuff:'#1c100c', cuffL:'#3c251b' };
  const KEYS=['hx','hy','lean','head','nx','ny','np','fx','fy','fp','ax','ay','bx','by','flare','sa','sx','sc'];
  const P0=()=>({ hx:0,hy:-0.86,lean:0,head:0,nx:-0.1,ny:-AN,np:0,fx:0.12,fy:-AN,fp:0,ax:-0.10,ay:-0.655,bx:0.17,by:-0.67,flare:0,sa:0.7,sx:1,sc:2.42,rot:0,nb:1,fb:1,lockA:0,lockB:0 });
  const V={ p:P0(), from:P0(), w:1, kind:'', time:0, ph:0, cyc:2, spin:0, ox:0, oy:0, lx:0, ly:0, n:-1, face:1, turn:1, st:0, land:0, hands:[0,0], scarf:[], init:false, blink:0, wallRun:0, side:-1, look:false, swapT:1, sFrom:-1, hFrom:-1, trueS:-1, trueH:-1, sOff:0,
    drawT:1, drawHand:0, drawItem:0, stowT:1, stowHand:0, stowItem:0, atk:0, atkT:0, done:false, glow:0, sword:0, shield:0, ride:0, slope:0, hold:[0,0,0,0], swim:0, dist:0, water:0 };
  const LP=[0,0,0,0], tmp=[0,0,0,0];
  // two-bone limb. tmp: joint x, y, end x, y
  function ik(ax,ay,tx,ty,l1,l2,bend){ let dx=tx-ax, dy=ty-ay, d=Math.hypot(dx,dy)||1e-6; const m=(l1+l2)*0.998; if(d>m){ tx=ax+dx/d*m; ty=ay+dy/d*m; d=m; } const e=Math.max(d,0.06), b=Math.atan2(ty-ay,tx-ax), c=Math.acos(cl((l1*l1+e*e-l2*l2)/(2*l1*e),-1,1)); tmp[0]=ax+l1*cos(b+bend*c); tmp[1]=ay+l1*sin(b+bend*c); tmp[2]=tx; tmp[3]=ty; }
  function gait(q,A,st,lift){ q-=Math.floor(q); if(q<st){ const t=q/st; return [A*(1-2*t),-AN-Math.max(0,t-0.75)*0.16,t<0.2?0.25*(1-t/0.2):-0.9*Math.max(0,(t-0.65)/0.35)]; } const t=(q-st)/(1-st), e=t*t*(3-2*t); return [-A+2*A*e,-AN-0.05*(1-t)-lift*Math.pow(sin(PI*Math.min(1,t*1.1)),0.85)*(1-0.35*t),-1.05+1.3*t]; }
  // the height of whatever is under world x, near her own feet
  function groundAt(s,L,T,x){ let g=s.y, bd=0.8; const f=G.floorAt(L,x); if(Math.abs(f-s.y)<bd){ bd=Math.abs(f-s.y); g=f; } for(let i=0;i<L.boxes.length;i++){ const b=L.boxes[i]; if(x>=b[0]&&x<=b[2]){ const d=Math.abs(b[1]-s.y); if(d<bd){ bd=d; g=b[1]; } } } if(s.leafOn>=0)g=s.y; return g; }
  function surf(s,L,T,x){ const ST=G.ST; if(s.st===ST.ROPE&&G.ropeY&&s.obj>=0){ const r=L.ropes[s.obj]; return G.ropeY(s,L,s.obj,cl(x,r[0],r[2])); } if(s.st===ST.GROUND||s.st===ST.SLIDE||s.st===ST.RIDE)return groundAt(s,L,T,x); return s.y; }

  function legsRun(s,p,sp,crouch){
    const r=cl(sp/9.6,0,1.4), run=Math.min(1,r), cyc=mix(1.0,2.95,run), st=mix(0.62,0.31,run), A=cyc*st/2; V.cyc=cyc; const a=gait(V.ph,A,st,mix(0.10,0.46,r)), b=gait(V.ph+0.5,A,st,mix(0.10,0.46,r)), c=cos(2*PI*V.ph);
    p.hy=-0.84+0.05*run+0.045*run*cos(4*PI*V.ph-0.5)+crouch; p.lean=0.05+0.32*run; p.nx=a[0]; p.ny=a[1]; p.np=a[2]; p.fx=b[0]; p.fy=b[1]; p.fp=b[2];
    p.ax=0.10*run-(0.16+0.24*run)*c; p.ay=-0.78-0.12*run-0.16*run*Math.max(0,-c); p.bx=0.16*run+0.06+(0.16+0.24*run)*c; p.by=-0.80-0.12*run-0.16*run*Math.max(0,c); p.flare=run; return run;
  }
  function feetDown(s,L,T,p){ const f=s.face, ga=surf(s,L,T,s.x+p.nx*f)-s.y, gb=surf(s,L,T,s.x+p.fx*f)-s.y, d=Math.max(ga,gb); p.ny+=ga; p.fy+=gb; p.hy+=Math.max(0,d)*0.62+Math.min(0,Math.min(ga,gb))*0.25; const e=0.12; p.np-=Math.atan2(surf(s,L,T,s.x+(p.nx+e)*f)-surf(s,L,T,s.x+(p.nx-e)*f),2*e); p.fp-=Math.atan2(surf(s,L,T,s.x+(p.fx+e)*f)-surf(s,L,T,s.x+(p.fx-e)*f),2*e); }

  function pose(s,L,T){
    const ST=G.ST, p=P0(), f=s.face, sp=Math.abs(s.vx), t=V.time, st=s.st, N=f>0?0:1; let k='air', body=''; const wx=x=>(x-s.x)*f, wy=y=>y-s.y;
    const g0=s.hands[N]===3, g1=s.hands[1-N]===3, sN=s.hands[N]===1, sF=s.hands[1-N]===1, hN=s.hands[N]===2, hF=s.hands[1-N]===2;
    if(s.hurtT>0.02&&st===ST.AIR){ k='hurt'; p.hy=-0.84; p.lean=-0.55; p.head=-0.35; p.nx=0.10; p.ny=-0.30; p.fx=0.40; p.fy=-0.48; p.np=0.3; p.fp=0.5; p.ax=0.18; p.ay=-1.55; p.bx=0.46; p.by=-1.30; p.flare=1.5; p.sa=-0.9; }
    else if(st===ST.DOWNED){ const up=ease((s.stT-T.downTime*0.55)/(T.downTime*0.45)); if(s.vy!==0&&s.stT<0.12){ k='hurt'; p.lean=-0.7; p.ax=0.1; p.ay=-1.4; p.bx=0.4; p.by=-1.2; } else { k='down'; p.hx=-0.05; p.hy=mix(-0.17,-0.5,up); p.lean=mix(-1.38,0.6,up); p.head=mix(-0.1,-0.1,up); p.nx=mix(0.52,-0.2,up); p.ny=-AN; p.fx=mix(0.70,0.26,up); p.fy=-AN; p.np=mix(0.9,-0.6,up); p.fp=mix(1.1,0,up); p.ax=mix(-0.62,-0.2,up); p.ay=-0.07; p.bx=mix(-0.36,0.3,up); p.by=-0.10; p.sa=0.05; } }
    else if(st===ST.GROUND||st===ST.ROPE){
      const ld=st===ST.ROPE?s.load:0;
      if(s.done&&sp<1.5){ k='win'; p.hy=-0.87; p.nx=-0.12; p.fx=0.14; p.lean=-0.10; p.head=-0.28; }
      else if(s.turnT>0){ k='skid'; const u=cl(sp/9,0,1); p.hy=-0.70; p.hx=-0.16; p.lean=-0.42*u-0.05; p.head=0.12; p.fx=0.46; p.fy=-AN; p.fp=0.32; p.nx=-0.10; p.ny=-AN; p.np=-0.15; p.ax=-0.58; p.ay=-0.70; p.bx=0.46; p.by=-1.00; p.nb=1; p.flare=0.4; p.sa=-0.5; }
      else if(s.atk===4){ const back=sp>0.35; k='guard'; if(back){ legsRun(s,p,Math.min(sp,4),0.08); k='step'; } else { p.nx=-0.26; p.fx=0.24; } p.hy=-0.75+(back?0.02*cos(4*PI*V.ph):0); p.lean=0.20; p.head=-0.12; }
      else if(sp>0.7){ k='run'; legsRun(s,p,sp,ld*0.22); p.lean+=ld*0.2; }
      else { k='stand'; const b=sin(t*2.4)*0.008; p.hy=-0.86+b+ld*0.36; p.lean=0.03+ld*0.55; p.ay+=b+ld*0.12; p.by+=b+ld*0.05; p.hx=-ld*0.06; p.nx=-0.13-ld*0.08; p.fx=0.14+ld*0.08; p.head=-ld*0.3; if(st===ST.ROPE){ p.ax=-0.36-ld*0.06; p.ay=-1.06-s.vy*0.012; p.bx=0.42; p.by=-1.1-s.vy*0.012; } }
      if(V.land>0&&k!=='skid'){ const q=V.land/0.16; p.hy+=0.28*q; p.lean+=0.32*q; }
      feetDown(s,L,T,p);
    }
    else if(st===ST.SLIDE||st===ST.RIDE){
      const a=Math.atan(s.slope)*f, ca=cos(a), sa=sin(a), j=sin(t*37)*0.006, R=(x,y,i,o)=>{ p[i]=x*ca-y*sa; p[o]=x*sa+y*ca; };
      if(st===ST.SLIDE){ k='slide'; R(-0.16,-0.20+j,'hx','hy'); p.lean=a-0.72; p.head=0.42; R(0.62,-AN,'nx','ny'); R(0.42,-0.13,'fx','fy'); p.np=-a+0.55; p.fp=-a-0.35; R(-0.58,-0.10,'ax','ay'); R(0.26,-0.56,'bx','by'); p.flare=-0.6; p.sa=a+PI-0.12; }
      else { k='ride'; const o=-0.13; R(-0.06,-0.60+j+o,'hx','hy'); p.lean=a*0.6+0.30; p.head=-0.12; R(-0.27,-AN+o,'nx','ny'); R(0.27,-AN+o,'fx','fy'); p.np=-a; p.fp=-a; p.ax=-0.52; p.ay=-1.02+j*4; p.bx=0.46; p.by=-1.10-j*4; p.flare=1.2; p.sa=PI+0.35; }
    }
    else if(st===ST.BURST){ k='burst'; const dx=s.bdx*f, dy=s.bdy, a=Math.atan2(dy,dx)+HP; p.lean=cl(a,-0.4,2.7)*0.9; p.hx=-dx*0.22; p.hy=-0.86-dy*0.22; const px=-dy, py=dx; p.nx=p.hx-dx*0.68+px*0.12; p.ny=p.hy-dy*0.68+py*0.12; p.fx=p.hx-dx*0.42-px*0.10; p.fy=p.hy-dy*0.42-py*0.10+0.10; p.np=-a*0.8; p.fp=-a*0.6; p.head=-a*0.42; p.flare=1; p.ax=p.hx-dx*0.10+px*0.30; p.ay=p.hy-dy*0.10+py*0.30-0.1; p.bx=p.ax; p.by=p.ay; p.sa=Math.atan2(-dy,-dx)+0.25; }
    else if(st===ST.WALL){ const up=s.vy<-1.5; p.hx=-0.13; p.head=-0.32; if(up){ k='climbrun'; const c=V.wallRun*2*PI; p.hx=-0.24; p.hy=-0.80; p.lean=0.12; p.nx=0.20; p.ny=-0.42-0.20*sin(c); p.np=1.2; p.fx=0.20; p.fy=-0.42+0.20*sin(c); p.fp=1.2; p.ax=0.24; p.ay=-1.30+0.14*sin(c); p.bx=0.25; p.by=-1.34-0.14*sin(c); p.flare=0.3; } else { k='wall'; p.hy=-0.74; p.lean=-0.12; p.nx=0.20; p.ny=-0.52; p.np=1.25; p.fx=0.20; p.fy=-0.16; p.fp=1.3; p.bx=0.27; p.by=-1.42; p.ax=0.27; p.ay=-1.02+0.01*sin(t*40); p.flare=-1; } p.nb=p.fb=-1; p.sa=-2.2; }
    else if(st===ST.HANG){ k='ledge'; p.hx=wx(s.hx)-0.22; p.hy=wy(s.hy)+1.05; p.lean=0.08; p.nx=p.hx-0.02; p.ny=p.hy+0.74; p.fx=p.hx+0.12; p.fy=p.hy+0.6; p.np=-0.7; p.fp=-0.2; p.head=-0.25; p.ax=p.hx-0.22; p.ay=p.hy-0.05; p.bx=p.hx+0.1; p.by=p.hy-0.02; p.sa=1.35; }
    else if(st===ST.VAULT){ k='vault'; const u=cl(s.stT/T.vaultTime,0,1); p.hx=-0.02; p.hy=mix(-0.82,-0.62,sin(PI*u)); p.lean=0.45+0.5*sin(PI*u); p.fx=mix(0.05,0.30,u); p.fy=mix(-0.42,-AN-0.06,u); p.nx=mix(-0.22,-0.30,u); p.ny=mix(-0.10,-AN-0.18*(1-u),u); p.np=-0.9*(1-u); p.fp=0.1; p.ax=-0.36; p.ay=-1.05; p.bx=0.4; p.by=-1.0; p.sa=PI+0.2; p.flare=0.8; }
    else if(st===ST.VINE||st===ST.BOW||st===ST.HOOK||st===ST.FOEVINE||st===ST.LINE){
      const line=st===ST.LINE; k=line?'line':'swing'; const A=s.bodyA*f, X=wx(s.hx), Y=wy(s.hy), D=line?1.05:1.04, vel=(line||st===ST.BOW?s.bodyW*0.10:s.om*0.15)*f, g=A-cl(vel,-0.7,0.7); p.hx=X+sin(A)*D-0.02; p.hy=Y+cos(A)*D; p.lean=-A*0.92;
      const tk=st===ST.BOW?s.load*0.35:cl(A,0,1)*0.25, tr=cl(-A,0,1); p.nx=p.hx+sin(g-0.22-tr*0.15)*(0.72-tk*0.35); p.ny=p.hy+cos(g-0.22-tr*0.15)*(0.72-tk*0.35); p.fx=p.hx+sin(g+0.18+tk*0.7)*(0.66-tk*0.5); p.fy=p.hy+cos(g+0.18+tk*0.7)*(0.66-tk*0.5); p.np=-0.75+A; p.fp=-0.6+A; p.head=0.16; p.nb=p.fb=-1;
      const c=cos(p.lean), q=sin(p.lean), ox=p.hx-0.20*c+0.05*q, oy=p.hy-0.20*q-0.08*c; p.ax=p.bx=ox; p.ay=p.by=oy; p.sa=1.25+A*0.5;
    }
    else if(st===ST.WATER){ const W=L.water[s.obj]||L.water[0], d=s.y-W[2], under=ease((d-1.35)/0.8), go=ease((sp-0.8)/2)*(1-under); k='swim'; const c=t*(6+3*go), k1=sin(c*1.0);
      p.hx=mix(-0.02,-0.10,go); p.hy=mix(-0.80,-0.88,go); p.lean=mix(0.22,1.22,go)-under*0.15*(s.vy>0?1:-0.5); p.head=mix(-0.15,-0.62,go); p.nx=mix(-0.22+0.20*k1,-0.78,go); p.ny=mix(-0.12-0.05*k1,-0.74+0.10*sin(c*2),go); p.fx=mix(0.14-0.20*k1,-0.72,go); p.fy=mix(-0.16+0.05*k1,-0.70-0.10*sin(c*2),go); p.np=mix(-0.7,-1.5,go); p.fp=mix(-0.6,-1.5,go);
      const st1=c, st2=c+PI; p.ax=mix(-0.42-0.08*sin(c*1.5),0.42+0.36*cos(st1),go); p.ay=mix(-1.02-0.08*cos(c*1.5),-0.96+0.20*sin(st1),go); p.bx=mix(0.46+0.08*sin(c*1.5),0.42+0.36*cos(st2),go); p.by=mix(-1.02-0.08*cos(c*1.5),-0.96+0.20*sin(st2),go); if(under>0.3){ p.ax=mix(p.ax,-0.34,under); p.ay=mix(p.ay,-1.62,under); p.bx=mix(p.bx,0.40,under); p.by=mix(p.by,-1.66,under); } p.flare=0.7; p.sa=PI+0.1; }
    else {
      const v=s.vy; k=v<-2.5?'rise':'fall'; const u=cl(v/14,0,1);
      if(s.atk===3){ k='stab'; p.hy=-0.74; p.lean=0.22; p.nx=-0.26; p.ny=-0.56; p.fx=0.12; p.fy=-0.50; p.np=-0.8; p.fp=-0.4; p.flare=1.5; p.head=0.35; }
      else if(k==='rise'){ p.hy=-0.92; p.lean=0.14+cl(sp*0.012,0,0.2); p.nx=-0.24; p.ny=-0.10; p.np=-1.05; p.fx=0.26; p.fy=-0.46; p.fp=-0.35; p.ax=-0.30; p.ay=-0.88; p.bx=0.30; p.by=-1.60; p.flare=0.3; p.fb=-1; p.head=-0.12; p.sa=2.7; }
      else { p.hy=-0.9+0.03*u; const dr=cl(sp/12,0,1); p.lean=0.12+0.14*dr; p.nx=-0.22-0.06*u; p.ny=-0.2; p.np=-0.7; p.fx=0.2; p.fy=-0.1-0.12*(1-u); p.fp=-0.1; p.ax=-0.52; p.ay=-0.96-0.34*u*(1-0.5*dr); p.bx=0.50-0.06*dr; p.by=-0.98-0.38*u*(1-0.5*dr); p.flare=1+u; p.head=0.12-0.12*dr; p.nb=1; p.fb=1; p.sa=-2.5; }
      if(V.spin>0.01&&s.atk===0){ const q=cl(Math.min(V.spin,2*PI-V.spin)/1.4,0,1), m=(i,v)=>{ p[i]=mix(p[i],v,q); }; m('hy',-0.72); m('lean',0.85); m('nx',0.12); m('ny',-0.42); m('fx',0.24); m('fy',-0.5); m('np',-0.5); m('ax',0.26); m('ay',-0.66); m('bx',0.32); m('by',-0.74); p.rot=V.spin; p.flare*=1-q; m('head',0.4); }
    }
    p.sc=k==='slide'?Math.atan(s.slope)*f+PI-0.10:k==='down'?PI+0.05:k==='swim'?2.42+p.lean*0.45:2.42+p.lean*0.75;
    // ---- what each hand carries changes what that arm does
    const c=cos(p.lean), q=sin(p.lean), Ux=(x,y)=>p.hx+x*c-y*q, Uy=(x,y)=>p.hy+x*q+y*c, shx=Ux(0.02,-TO+0.05), shy=Uy(0.02,-TO+0.05), still=k==='stand'||k==='win', moving=k==='run';
    if(sN||sF){ let x=sN?p.ax:p.bx, y=sN?p.ay:p.by, a=p.sa; const c2=cos(2*PI*V.ph);
      if(k==='stand'){ x=sN?-0.10:0.24; y=sN?-0.72:-0.76; a=0.62; } else if(moving){ if(sN){ x=-0.34-0.05*c2; y=-0.86; a=PI-0.22; } else { x=0.36+0.05*c2; y=-0.92; a=-0.62; } } else if(k==='guard'||k==='step'){ x=sN?-0.36:0.02; y=-0.82; a=0.06; }
      else if(k==='skid'){ x=sN?-0.46:0.34; y=-0.86; a=sN?PI+0.22:-0.55; } else if(k==='wall'||k==='climbrun'){ x=-0.42; y=-0.98; a=2.5; } else if(k==='swing'||k==='line'||k==='ledge'){ x=Ux(sN?-0.24:0.20,-0.02); y=Uy(sN?-0.24:0.20,-0.02); a=sN?2.1+p.lean:0.9+p.lean; } else if(k==='swim'){ x=sN?p.ax:p.bx; y=sN?p.ay:p.by; a=PI-0.1; } else if(k==='win'){ x=sN?-0.24:0.3; y=-0.74; a=0.9; } else if(k==='slide'){ if(sF){ a=-0.5; } }
      if(s.atk===3){ x=0.14; y=-0.70; a=HP; if(sN&&s.hands[1-N]===0){ p.bx=0.14; p.by=-0.82; } else if(sF&&s.hands[N]===0){ p.ax=0.14; p.ay=-0.82; } }
      if(s.atk===1||s.atk===2){ const cw=T.cutWind||0.04, ce=T.cutEnd||0.17, ct=T.cutTime||0.28, u=ease((s.atkT-cw*0.6)/(ce-cw*0.6)), rec=ease((s.atkT-ce-0.02)/(ct-ce)), odd=s.atkN%2===1, a0=odd?2.8:-2.75, a1=odd?-1.15:s.atk===2?1.35:0.80, w=mix(a0,a1,u), h=w*0.82, r=0.40+0.20*sin(PI*cl(u,0,1));
        const X=shx+r*cos(h), Y=shy+r*sin(h); x=mix(X,x,rec*0.6); y=mix(Y,y,rec*0.6); a=mix(w,a,rec*0.5); const tw=(u-0.35)*(1-rec); p.lean+=0.30*tw; p.head-=0.12*tw; body='cut'; if(k==='stand'){ p.fx=0.14+0.34*u*(1-rec*0.7); p.nx=-0.13-0.20*u*(1-rec*0.7); p.hy+=0.10*u*(1-rec); p.np-=0.3*u*(1-rec); } if(s.hands[sN?1-N:N]===0){ const o=sN?'b':'a'; p[o+'x']=mix(p[o+'x'],-0.36,u*(1-rec)); p[o+'y']=mix(p[o+'y'],-0.98,u*(1-rec)); } }
      if(sN){ p.ax=x; p.ay=y; } else { p.bx=x; p.by=y; } p.sa=a; }
    if(hN||hF){ let x,y,w=1; const c2=cos(2*PI*V.ph);
      if(k==='guard'||k==='step'){ const br=Math.max(0,1-s.parryT/0.12); x=0.40+0.10*br; y=-0.98; w=0.42; } else if(k==='burst'){ x=shx+s.bdx*f*0.56; y=shy+s.bdy*0.56; w=0.36+0.5*Math.abs(s.bdy); } else if(k==='win'){ x=0.26; y=-1.98; w=0.95; } else if(moving){ x=(hN?0.10:0.40)+0.06*c2*(hN?-1:1); y=-0.98; w=hN?0.92:0.8; } else if(k==='stand'){ x=hN?0.02:0.32; y=-0.92; w=0.9; } else if(k==='wall'||k==='climbrun'){ x=-0.36; y=-1.02; w=0.8; } else { x=hN?-0.06:0.38; y=p.hy-0.24; w=0.9; }
      if(hN){ p.ax=x; p.ay=y; } else { p.bx=x; p.by=y; } p.sx=w; }
    if(k==='win'&&!hN&&!hF){ p.bx=0.26; p.by=-1.95; p.fb=-1; }                                    // no shield in hand: she still reaches up to the lamp
    // ---- hands that hold on are placed on the hold itself, at draw time
    if(g0||g1){ if(s.st===ST.LINE&&s.twoHands){ const S=0.72, m=Math.abs(s.vx)>0.5, h=o=>{ if(!m)return -99; const d=((s.dist/S-o)%2+3)%2-1; if(Math.abs(d)<0.55)return -d*S; const u=((d+2)%2-0.55)/0.9; p[o?'lift1':'lift0']=sin(PI*u)*0.18; return (-0.55+1.1*u*u*(3-2*u))*S; }; let a=h(0), b=h(1); if(a===-99){ a=-0.12; b=0.16; } p.la=a*0.72; p.lb=b*0.72; p.lockA=p.lockB=3; } else if(s.twoHands){ p.lockB=1; p.lockA=2; } else if(g0)p.lockA=1; else p.lockB=1; }
    if(k==='swing'&&s.twoHands&&s.stT<0.12&&!(s.st===ST.HOOK)){ p.lockA=0; p.ax=p.hx-0.36; p.ay=p.hy-0.42; }           // the second hand arrives a moment later
    return [k,p,body];
  }

  function U(p,x,y){ const c=cos(p.lean), q=sin(p.lean); return [p.hx+x*c-y*q,p.hy+x*q+y*c]; }
  const backAt=p=>U(p,-0.215,-0.27), hipAt=p=>U(p,0.10,-0.08);
  function world(s,p,x,y){ const f=V.face; if(p.rot){ const c=cos(p.rot), q=sin(p.rot), v=y+0.85; return [s.x+V.ox+(x*c-v*q)*f,s.y+V.oy+x*q+v*c-0.85]; } return [s.x+V.ox+x*f,s.y+V.oy+y]; }

  function tick(s,L,T){
    const ST=G.ST, E=G.EV; V.time+=G.DT; if(!V.init||Math.hypot(s.x-V.lx,s.y-V.ly)>3){ V.init=true; V.ox=V.oy=0; V.scarf.length=0; V.w=1; V.kind=''; V.lx=s.x; V.ly=s.y; V.face=s.face; V.spin=0; }
    const ex=s.x-V.lx, ey=s.y-V.ly, jump=Math.hypot(ex,ey); if(s.st!==V.st&&jump>0.45){ V.ox-=ex*0.8; V.oy-=ey*0.8; } V.ox*=0.74; V.oy*=0.74;
    const dd=(s.st===ST.GROUND||s.st===ST.ROPE)?ex*s.face:0; V.ph+=dd/(V.cyc||2); V.ph-=Math.floor(V.ph); V.wallRun=s.st===ST.WALL?V.wallRun+Math.abs(ey)/1.3:0;
    if(s.ev&E.LAND&&s.st===ST.GROUND)V.land=0.16*cl(s.em*1.1,0,1); V.land=Math.max(0,V.land-G.DT);
    if(s.ev&(E.FLING|E.BOUNCE)&&s.st===ST.AIR&&Math.hypot(s.vx,s.vy)>11&&s.atk===0)V.spin=0.02; if(s.st!==ST.AIR||s.atk||s.hurtT>0)V.spin=0; if(V.spin>0){ V.spin+=11.5/60; if(V.spin>2*PI)V.spin=0; }
    const old=V.face; 
    const saBefore=V.p.sa, [k,p,body]=pose(s,L,T); if(k!==V.kind||old!==s.face){ const q=V.p, o=V.from;
      if(old!==s.face&&!q.rot){ // she faces the other way: every joint stays where it was in the world. The leg and arm that were near are now far
        o.hx=-q.hx; o.hy=q.hy; o.lean=-q.lean; o.head=0.1; o.nx=-q.fx; o.ny=q.fy; o.np=-q.fp*0.5; o.fx=-q.nx; o.fy=q.ny; o.fp=-q.np*0.5; o.ax=-q.bx; o.ay=q.by; o.bx=-q.ax; o.by=q.ay; o.flare=q.flare; o.sa=PI-q.sa; o.sx=q.sx; o.sc=q.sc; }
      else for(const i of KEYS)o[i]=q[i];
      V.w=0; V.kind=k; } V.face=s.face;
    V.w=Math.min(1,V.w+(k==='guard'||k==='burst'||k==='stab'||k==='hurt'?1/3:1/7)); const w=ease(V.w); for(const q of KEYS)V.p[q]=mix(V.from[q],p[q],w); { let d=p.sa-V.from.sa; d-=2*PI*Math.round(d/(2*PI)); V.p.sa=V.from.sa+d*w; } if(body==='cut')for(const q of ['ax','ay','bx','by','sa'])V.p[q]=p[q];
    V.p.rot=p.rot; V.p.nb=p.nb; V.p.fb=p.fb; V.p.lockA=p.lockA; V.p.lockB=p.lockB; V.p.la=p.la||0; V.p.lb=p.lb||0; V.p.lift0=p.lift0||0; V.p.lift1=p.lift1||0;
    V.st=s.st; V.obj=s.obj; V.hands[0]=s.hands[0]; V.hands[1]=s.hands[1]; V.atk=s.atk; V.atkT=s.atkT; V.done=s.done; V.heat=s.heat; V.slope=s.slope; V.hurt=s.hurtT;
    const N=s.face>0?0:1, P=V.p; V.swordH=s.hands[0]===1?0:s.hands[1]===1?1:-1; V.shieldH=s.hands[0]===2?0:s.hands[1]===2?1:-1;
    // Swap: the hands meet in front of her and the thing changes hands there
    if(V.trueS>=0&&V.swordH>=0&&V.swordH!==V.trueS||V.trueH>=0&&V.shieldH>=0&&V.shieldH!==V.trueH){ V.swapT=0; V.sFrom=V.trueS; V.hFrom=V.trueH; V.saOld=saBefore; } V.trueS=V.swordH; V.trueH=V.shieldH;
    if(s.atk||s.hands[0]===3||s.hands[1]===3||s.st===ST.BURST)V.swapT=1; V.swapT=Math.min(1,V.swapT+1/13);
    if(V.swapT<1){ const e=ease(1-Math.abs(V.swapT*2-1)), o=U(P,0.27,-0.24); P.ax=mix(P.ax,o[0],e); P.ay=mix(P.ay,o[1],e); P.bx=mix(P.bx,o[0]+0.03,e); P.by=mix(P.by,o[1]-0.05,e); const nr=a=>-1.3+((a+1.3)-2*PI*Math.round((a+1.3)/(2*PI))); P.sa=mix(nr(V.swapT<0.5?V.saOld:P.sa),-1.3,e); if(V.swapT<0.5){ if(V.swordH>=0&&V.sFrom>=0)V.swordH=V.sFrom; if(V.shieldH>=0&&V.hFrom>=0)V.shieldH=V.hFrom; } }
    // drawing: the hand goes to the hilt or the back first, and comes out with the thing in it
    if(s.drawT<1&&s.hands[s.drawHand]===s.drawItem&&(s.atk===0||s.atk===4)&&s.st!==ST.BURST){ const a=s.drawHand===N?'a':'b', o=s.drawItem===1?hipAt(P):backAt(P), t=s.drawT, e=t<0.35?1:1-ease((t-0.35)/0.65); P[a+'x']=mix(P[a+'x'],o[0],e); P[a+'y']=mix(P[a+'y'],o[1],e); if(s.drawItem===1)P.sa=mix(P.sa,-0.55,e*0.8); }
    V.drawT=s.drawT; V.drawItem=s.drawItem; V.stowT=s.stowT; V.stowItem=s.stowItem;
    if(s.stowT<0.6&&s.hands[s.stowHand]===0&&s.atk===0){ const a=s.stowHand===N?'a':'b', o=s.stowItem===1?hipAt(P):backAt(P), e=1-Math.abs(s.stowT/0.6*2-1)*0.6; P[a+'x']=mix(P[a+'x'],o[0],e); P[a+'y']=mix(P[a+'y'],o[1],e); }
    // a blade never goes into the rock: if its tip would, she carries it higher
    if(V.swordH>=0&&s.atk!==1&&s.atk!==2&&s.atk!==3&&s.st!==ST.VAULT){ const a=V.swordH===N?'a':'b', hit=o=>{ for(const r of [0.4,0.62,0.82]){ const q=world(s,P,P[a+'x']+cos(P.sa+o)*r,P[a+'y']+sin(P.sa+o)*r); if(G.boxHit(s,L,q[0],q[1]+0.03,0.03,0.06)>=0||q[1]>G.floorAt(L,q[0])+0.02)return true; } return false; }; let o=0; for(let i=0;i<14&&hit(o);i++){ const d=Math.ceil((i+1)/2)*0.32; o=i%2?d:-d; } V.sOff+=(o-V.sOff)*0.4; if(Math.abs(V.sOff)<0.01)V.sOff=0; } else V.sOff*=0.6;
    // where each thing was last held, for the way back
    const hp=(h)=>h===N?[P.ax,P.ay]:[P.bx,P.by]; if(V.swordH>=0){ const q=hp(V.swordH); V.hold[0]=q[0]; V.hold[1]=q[1]; V.holdA=P.sa; } if(V.shieldH>=0){ const q=hp(V.shieldH); V.hold[2]=q[0]; V.hold[3]=q[1]; }
    // short scarf: hangs, trails, and swings round behind her neck when she turns, never across her chest
    const m=U(P,-0.05,-TO-0.005), root=world(s,P,m[0],m[1]), b=V.scarf, n=7, seg=0.092; V.side+=cl(-s.face-V.side,-0.16,0.16); if(!b.length){ V.side=-s.face; for(let i=0;i<n;i++)b.push([root[0]+V.side*0.02*i,root[1]+i*seg,root[0]+V.side*0.02*i,root[1]+i*seg]); } b[0][0]=root[0]; b[0][1]=root[1];
    const wind=Math.min(1,Math.hypot(ex,ey)/0.2), ph=V.time*(9+9*wind);
    for(let i=1;i<n;i++){ const q=b[i], x=q[0], y=q[1], fl=sin(ph-i*1.15)*(0.0010+0.0042*wind)*i/n; q[0]+=(x-q[2])*0.88+(P.rot?0:V.side*0.0006); q[1]+=(y-q[3])*0.88+0.0125+fl; q[2]=x; q[3]=y; }
    for(let r=0;r<8;r++)for(let i=1;i<n;i++){ const a=b[i-1], c=b[i], dx=c[0]-a[0], dy=c[1]-a[1], d=Math.hypot(dx,dy)||1e-6, e=(d-seg)/d; if(i>1){ a[0]+=dx*e*0.5; a[1]+=dy*e*0.5; c[0]-=dx*e*0.5; c[1]-=dy*e*0.5; } else { c[0]-=dx*e; c[1]-=dy*e; }
      if(!P.rot&&Math.abs(V.side)>0.5){ const lim=root[0]+V.side*(0.05+0.028*i); if((lim-c[0])*V.side>0)c[0]+=(lim-c[0])*0.35; } }
    V.look=k==='skid'&&Math.abs(s.vx)<6.5&&s.turnT>0.05; V.blink=(s.n%230)<7?1:0; V.lx=s.x; V.ly=s.y; V.n=s.n; lampAt(s,P);
  }
  function lampAt(s,p){ let x,y,where; const N=V.face>0?0:1; if(V.st===G.ST.RIDE){ const a=Math.atan(V.slope); x=s.x+V.ox+sin(a)*0.07; y=s.y+V.oy-0.07*cos(a); where=2; LP[0]=x; LP[1]=y; } else { let q; if(V.shieldH>=0&&!(V.drawItem===2&&V.drawT<0.3)){ q=V.shieldH===N?[p.ax,p.ay]:[p.bx,p.by]; where=1; } else { q=backAt(p); where=0; } const w=world(s,p,q[0],q[1]); LP[0]=w[0]; LP[1]=w[1]; } LP[2]=cl((V.heat||0)/5,0,1); LP[3]=where; return LP; }

  // ---- drawing
  let g=null;
  function tap(x1,y1,x2,y2,r1,r2){ const a=Math.atan2(y2-y1,x2-x1); g.beginPath(); g.arc(x1,y1,r1,a+HP,a-HP); g.arc(x2,y2,r2,a-HP,a+HP); g.closePath(); }
  let LX=-0.6, LY=-0.8;
  function seg(x1,y1,x2,y2,r1,r2,c,cL){ g.fillStyle=c; tap(x1,y1,x2,y2,r1,r2); g.fill(); g.fillStyle=cL; const lx=LX*0.24, ly=LY*0.24; tap(x1+lx*r1,y1+ly*r1,x2+lx*r2,y2+ly*r2,r1*0.68,r2*0.68); g.fill(); }
  function ol(x1,y1,x2,y2,r1,r2){ g.fillStyle=INK; tap(x1,y1,x2,y2,r1+0.02,r2+0.02); g.fill(); }
  function sword(x,y,a,dim){ g.save(); g.translate(x,y); g.rotate(a); g.lineJoin='round'; g.beginPath(); g.moveTo(0.075,-0.036); g.lineTo(0.70,-0.028); g.lineTo(0.80,0.004); g.lineTo(0.70,0.032); g.lineTo(0.075,0.036); g.closePath(); g.strokeStyle=INK; g.lineWidth=0.036; g.stroke(); g.fillStyle=dim?'#7f97a6':'#b9ced8'; g.fill(); g.fillStyle=dim?'#b4c8d2':'#f4fbff'; g.beginPath(); g.moveTo(0.075,-0.034); g.lineTo(0.70,-0.026); g.lineTo(0.79,0.002); g.lineTo(0.075,0.002); g.fill(); g.fillStyle=INK; g.fillRect(-0.115,-0.035,0.20,0.07); g.fillStyle='#6a3a24'; g.fillRect(-0.10,-0.02,0.17,0.04); g.fillStyle=INK; g.beginPath(); g.ellipse(0.075,0,0.034,0.10,0,0,7); g.fill(); g.fillStyle='#d8b04a'; g.beginPath(); g.ellipse(0.075,0,0.018,0.083,0,0,7); g.fill(); g.beginPath(); g.arc(-0.115,0,0.034,0,7); g.fillStyle=INK; g.fill(); g.beginPath(); g.arc(-0.115,0,0.02,0,7); g.fillStyle='#d8b04a'; g.fill(); g.restore(); }
  function hilt(x,y,a){ g.save(); g.translate(x,y); g.rotate(a); g.fillStyle=INK; g.fillRect(-0.02,-0.034,0.19,0.068); g.fillStyle='#6a3a24'; g.fillRect(0,-0.02,0.15,0.04); g.fillStyle=INK; g.beginPath(); g.ellipse(-0.01,0,0.034,0.095,0,0,7); g.fill(); g.fillStyle='#d8b04a'; g.beginPath(); g.ellipse(-0.01,0,0.018,0.078,0,0,7); g.fill(); g.beginPath(); g.arc(0.17,0,0.032,0,7); g.fillStyle=INK; g.fill(); g.beginPath(); g.arc(0.17,0,0.02,0,7); g.fillStyle='#d8b04a'; g.fill(); g.restore(); }
  function scabbard(p,full){ const o=hipAt(p), a=p.sc; g.save(); g.translate(o[0],o[1]); g.rotate(a); g.beginPath(); g.moveTo(-0.02,-0.05); g.lineTo(0.66,-0.034); g.lineTo(0.71,0); g.lineTo(0.66,0.034); g.lineTo(-0.02,0.05); g.closePath(); g.strokeStyle=INK; g.lineWidth=0.036; g.stroke(); g.fillStyle='#4b2a20'; g.fill(); g.fillStyle='#7c4a34'; g.fillRect(0,0.006,0.64,0.018); g.fillStyle='#d8b04a'; g.fillRect(-0.02,-0.045,0.06,0.09); g.fillRect(0.62,-0.032,0.06,0.064); g.restore(); if(full)hilt(o[0],o[1],a+PI); }
  // the lamp-shield. w: how far it is turned (1 full face, 0.3 edge on). back: we see the inside
  function shield(x,y,w,a,glow,back){ const R=0.265; g.save(); g.translate(x,y); g.rotate(a); g.scale(w,1); g.fillStyle=INK; g.beginPath(); g.arc(0,0,R+0.024,0,7); g.fill(); g.fillStyle='#8c6424'; g.beginPath(); g.arc(0,0,R,0,7); g.fill(); g.fillStyle='#d8b04a'; g.beginPath(); g.arc(LX*0.018,LY*0.018,R-0.018,0,7); g.fill(); g.fillStyle=back?'#4a2b1f':'#7d2220'; g.beginPath(); g.arc(0,0,R-0.05,0,7); g.fill();
    if(!back){ g.fillStyle='#b23a2c'; g.beginPath(); g.arc(LX*0.03,LY*0.03,R-0.075,0,7); g.fill(); g.strokeStyle='#d8b04a'; g.lineWidth=0.018; for(let i=0;i<6;i++){ const q=i*PI/3; g.beginPath(); g.moveTo(cos(q)*0.12,sin(q)*0.12); g.lineTo(cos(q)*(R-0.05),sin(q)*(R-0.05)); g.stroke(); } }
    const gl=cl(glow,0,1); g.fillStyle=INK; g.beginPath(); g.arc(0,0,0.13,0,7); g.fill(); g.fillStyle='#d8b04a'; g.beginPath(); g.arc(0,0,0.115,0,7); g.fill(); g.fillStyle=gl>0?(gl>0.5?'#ffd36a':'#e79a3c'):'#5c4a3a'; g.beginPath(); g.arc(0,0,0.092,0,7); g.fill(); if(gl>0){ g.fillStyle=gl>0.5?'#fffbe0':'#ffd98a'; g.beginPath(); g.arc(0,0.01,0.03+0.034*gl,0,7); g.fill(); } g.fillStyle='rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(-0.04,-0.045,0.02,0.012,-0.7,0,7); g.fill(); g.restore(); }
  function leg(hx,hy,tx,ty,pt,K){ ik(hx,hy,tx,ty,TH,SH,-1); const kx=tmp[0], ky=tmp[1], ax=tmp[2], ay=tmp[3], mx=mix(kx,ax,0.30), my=mix(ky,ay,0.30); ol(hx,hy,kx,ky,0.118,0.096); ol(kx,ky,mx,my,0.096,0.086); ol(mx,my,ax,ay,0.075,0.060);
    seg(mx,my,ax,ay,0.074,0.060,K.wrap,K.wrapL); g.strokeStyle=K.wrap; g.lineWidth=0.018; const dx=(ax-kx)/SH, dy=(ay-ky)/SH; for(let i=0;i<4;i++){ const t=0.42+i*0.14, x=mix(kx,ax,t), y=mix(ky,ay,t); g.beginPath(); g.moveTo(x-dy*0.064,y+dx*0.064); g.lineTo(x+dy*0.064+dx*0.03,y-dx*0.064+dy*0.03); g.stroke(); }
    seg(kx,ky,mx,my,0.092,0.086,K.tro,K.troL); seg(hx,hy,kx,ky,0.114,0.092,K.tro,K.troL);
    g.save(); g.translate(ax,ay); g.rotate(-pt); g.beginPath(); g.moveTo(-0.075,-0.06); g.quadraticCurveTo(-0.1,0.04,-0.075,AN); g.lineTo(0.17,AN); g.quadraticCurveTo(0.2,0.03,0.13,0.005); g.quadraticCurveTo(0.07,-0.02,0.06,-0.07); g.closePath(); g.fillStyle=K.boot; g.strokeStyle=INK; g.lineWidth=0.04; g.stroke(); g.fill(); g.fillStyle=K.bootL; g.beginPath(); g.moveTo(-0.05,-0.05); g.quadraticCurveTo(-0.06,0.02,-0.04,0.035); g.lineTo(0.13,0.04); g.quadraticCurveTo(0.12,0.01,0.05,0); g.lineTo(0.03,-0.06); g.fill(); g.restore(); }
  function arm(S,tx,ty,bend,K,grip,item){ if(grip===3){ const dx=tx-S[0], dy=ty-S[1], d=Math.hypot(dx,dy)||1; tx-=dx/d*0.045; ty-=dy/d*0.045; } ik(S[0],S[1],tx,ty,UA,FA,bend); const ex=tmp[0], ey=tmp[1], wx=tmp[2], wy=tmp[3], a=Math.atan2(wy-ey,wx-ex), ca=cos(a), sa=sin(a);
    ol(ex,ey,wx,wy,0.062,0.05); ol(wx,wy,wx+ca*0.03,wy+sa*0.03,0.062,0.058); seg(ex,ey,wx,wy,0.06,0.048,K.cuff,K.cuffL); if(item)item(wx+ca*0.02,wy+sa*0.02);
    ol(wx,wy,wx+ca*0.03,wy+sa*0.03,0.052,0.048); seg(wx,wy,wx+ca*0.03,wy+sa*0.03,0.06,0.056,K.skin,K.skinL); if(grip){ g.strokeStyle=K.skin; g.lineWidth=0.014; for(let i=-1;i<=1;i++){ const o=i*0.028; g.beginPath(); g.moveTo(wx+ca*0.035-sa*o,wy+sa*0.035+ca*o); g.lineTo(wx+ca*0.08-sa*o,wy+sa*0.08+ca*o); g.stroke(); } }
    const dx=(ex-S[0])/UA, dy=(ey-S[1])/UA, mx=mix(ex,wx,0.30), my=mix(ey,wy,0.30); ol(S[0],S[1],ex,ey,0.094,0.092); ol(ex,ey,mx,my,0.092,0.086); seg(ex,ey,mx,my,0.09,0.084,K.coat,K.coatL); seg(S[0],S[1],ex,ey,0.092,0.09,K.coat,K.coatL); const fx=(mx-ex)/(FA*0.3), fy=(my-ey)/(FA*0.3); g.strokeStyle=K.coatH; g.lineWidth=0.02; g.beginPath(); g.moveTo(mx+fx*0.05-fy*0.07,my+fy*0.05+fx*0.07); g.lineTo(mx+fx*0.05+fy*0.07,my+fy*0.05-fx*0.07); g.stroke(); void dx; void dy; }

  // a flat strip of cloth along the scarf's points: it widens to a notched end with a red band, and shows its shaded side where it folds back
  const RL=new Float64Array(64), RRt=new Float64Array(64);
  function ribbon(b,sx,sy){ const n=b.length, M=(n-1)*3+1; for(let i=0;i<M;i++){ const q=Math.min(n-2,Math.floor(i/3)), t=i/3-q, a=b[Math.max(0,q-1)], c=b[q], d=b[q+1], e=b[Math.min(n-1,q+2)], cr=o=>0.5*(2*c[o]+(d[o]-a[o])*t+(2*a[o]-5*c[o]+4*d[o]-e[o])*t*t+(3*c[o]-a[o]-3*d[o]+e[o])*t*t*t), dv=o=>(d[o]-a[o])+2*(2*a[o]-5*c[o]+4*d[o]-e[o])*t+3*(3*c[o]-a[o]-3*d[o]+e[o])*t*t;
      const X=cr(0)+sx, Y=cr(1)+sy, tx=dv(0), ty=dv(1), l=Math.hypot(tx,ty)||1, u=i/(M-1), w=(0.040+0.034*u)*(1+0.10*sin(V.time*6-u*5)); RL[i*2]=X-ty/l*w; RL[i*2+1]=Y+tx/l*w; RRt[i*2]=X+ty/l*w; RRt[i*2+1]=Y-tx/l*w; }
    const path=(i0,i1,notch)=>{ g.beginPath(); for(let i=i0;i<=i1;i++)g.lineTo(RL[i*2],RL[i*2+1]); if(notch){ const e=i1*2, p=e-2; g.lineTo((RL[p]+RRt[p])/2,(RL[p+1]+RRt[p+1])/2); void e; } for(let i=i1;i>=i0;i--)g.lineTo(RRt[i*2],RRt[i*2+1]); g.closePath(); };
    path(0,M-1,true); g.strokeStyle=INK; g.lineWidth=0.044; g.stroke(); g.fillStyle=C.hoodL; g.fill(); path(M-6,M-4,false); g.fillStyle=C.coatL; g.fill(); path(M-2,M-1,true); g.fill();
    g.strokeStyle=C.hood; g.lineWidth=0.018; g.beginPath(); for(let i=1;i<M-6;i++)g.lineTo(RL[i*2]*0.7+RRt[i*2]*0.3,RL[i*2+1]*0.7+RRt[i*2+1]*0.3); g.stroke(); }
  function draw(ctx,s,L,T,time,scale){
    if(s.n!==undefined&&V.n<0)tick(s,L,T); g=ctx; const p=V.p, f=V.face, N=f>0?0:1, x0=s.x+V.ox, y0=s.y+V.oy, ST=G.ST; let ax=p.ax, ay=p.ay, bx=p.bx, by=p.by; const lx=x=>(x-x0)*f, ly=y=>y-y0;
    if(p.lockB===1){ bx=lx(s.hx); by=ly(s.hy); } if(p.lockA===1){ ax=lx(s.hx); ay=ly(s.hy); } if(p.lockA===2){ ax=lx(s.hx2); ay=ly(s.hy2); } if(s.st===ST.HANG){ if(p.lockB)by+=0.05; if(p.lockA)ay+=0.05; }
    if(p.lockA===3){ const y=o=>G.lineY&&V.obj>=0&&L.lines[V.obj]?ly(G.lineY(s,L,V.obj,s.hx+o*f)):ly(s.hy); ax=lx(s.hx)+p.la; ay=y(p.la)+p.lift0; bx=lx(s.hx)+p.lb; by=y(p.lb)+p.lift1; }
    LX=-0.6*f; LY=-0.8; if(p.rot){ const c=cos(-p.rot), q=sin(-p.rot), a=LX, b=LY; LX=a*c-b*q; LY=a*q+b*c; }
    g.save(); g.lineCap=g.lineJoin='round'; if(V.hurt>0&&(s.n>>1)%3===0)g.globalAlpha*=0.72;
    const b=V.scarf; if(b.length)ribbon(b,x0-(V.lx+V.ox),y0-(V.ly+V.oy));
    g.translate(x0,y0); g.scale(f,1); if(p.rot){ g.translate(0,-0.85); g.rotate(p.rot); g.translate(0,0.85); }
    const c=cos(p.lean), q=sin(p.lean), nS=U(p,-0.055,-TO+0.045), fS=U(p,0.085,-TO+0.05), glow=cl((V.heat||0)/5,0,1), riding=V.st===ST.RIDE;
    const swIn=V.swordH>=0&&!(V.drawItem===1&&V.drawT<0.3&&V.atk===0), shIn=V.shieldH>=0&&!(V.drawItem===2&&V.drawT<0.3&&V.st!==ST.BURST), swTr=!swIn&&V.stowItem===1&&V.stowT<0.7, shTr=!shIn&&!riding&&V.stowItem===2&&V.stowT<0.7, bk=backAt(p);
    // on her back, unless it is in a hand or underfoot
    if(!shIn&&!riding&&!shTr)shield(bk[0],bk[1],0.42,p.lean,glow,false);
    const hipNear=N===1;                                                                          // the sword hangs on her left hip: far side when she faces right
    if(!hipNear)scabbard(p,!swIn&&!swTr);
    if(riding){ const a=Math.atan(V.slope)*f; g.save(); g.rotate(a); g.translate(0,-0.075); g.fillStyle=INK; g.beginPath(); g.ellipse(0,0,0.45,0.11,0,0,7); g.fill(); g.fillStyle='#8c6424'; g.beginPath(); g.ellipse(0,0,0.425,0.085,0,0,7); g.fill(); g.fillStyle='#b23a2c'; g.beginPath(); g.ellipse(0,-0.022,0.37,0.048,0,0,7); g.fill(); g.fillStyle=glow>0?'#ffe9a8':'#5c4a3a'; g.beginPath(); g.ellipse(0,0.035,0.17,0.045,0,0,7); g.fill(); g.restore(); }
    const grip=h=>V.hands[h]===3, itemFor=(h,far)=>(V.swordH===h&&swIn)?(x,y)=>sword(x,y,p.sa+V.sOff,far):null, farH=1-N, shA=V.st===ST.BURST?Math.atan2(by-fS[1],bx-fS[0])*0:p.lean*0.4;
    if(V.shieldH===farH&&shIn)shield(bx+0.02,by,p.sx,shA,glow,false);
    arm(fS,bx,by,p.fb,F,grip(farH)?3:V.hands[farH]>0,itemFor(farH,true));
    leg(p.hx+0.045,p.hy,p.fx,p.fy,p.fp,F); leg(p.hx-0.035,p.hy,p.nx,p.ny,p.np,C);
    // coat: chest, waist, and a hem that ends above the thighs, so no cloth can meet a leg
    const fl=cl(p.flare,-1,2), m=(x,y)=>[p.hx+x*c-y*q,p.hy+x*q+y*c], K=[m(-0.10,-TO-0.02),m(-0.175,-0.33),m(-0.13,-0.13),m(-0.205-0.075*Math.max(0,fl),0.085-0.09*Math.max(0,fl)-(fl<0?0.10:0)),m(-0.02,0.12-0.02*fl),m(0.185+0.02*fl,0.07-0.02*fl),m(0.13,-0.13),m(0.18,-0.31),m(0.12,-TO-0.01)];
    g.beginPath(); g.moveTo(K[0][0],K[0][1]); g.quadraticCurveTo(K[1][0],K[1][1],K[2][0],K[2][1]); g.lineTo(K[3][0],K[3][1]); g.quadraticCurveTo(K[4][0],K[4][1],K[5][0],K[5][1]); g.lineTo(K[6][0],K[6][1]); g.quadraticCurveTo(K[7][0],K[7][1],K[8][0],K[8][1]); g.closePath(); g.strokeStyle=INK; g.lineWidth=0.045; g.stroke(); g.fillStyle=C.coat; g.fill(); g.save(); g.clip(); g.fillStyle=C.coatL; g.beginPath(); const mv=(x,y,t)=>{ const o=m(x,y); t?g.lineTo(o[0],o[1]):g.moveTo(o[0],o[1]); }; mv(-0.2,-0.6); mv(0.06,-0.55,1); { const o=m(-0.02,-0.3), e=m(0.02,0); g.quadraticCurveTo(o[0],o[1],e[0],e[1]); } mv(-0.02,0.2,1); mv(-0.36,0.1,1); g.closePath(); g.fill();
    g.strokeStyle=C.coatH; g.lineWidth=0.022; for(const x of [-0.17,-0.09,0.03,0.12]){ g.beginPath(); mv(x*0.75,-0.06); mv(x*1.2,0.12,1); g.stroke(); } g.beginPath(); mv(-0.15,-0.42); mv(-0.125,-0.18,1); g.stroke();
    g.strokeStyle=C.lace; g.lineWidth=0.016; for(let i=0;i<3;i++){ g.beginPath(); mv(0.055,-0.42+i*0.075); mv(0.135,-0.37+i*0.075,1); g.stroke(); g.beginPath(); mv(0.135,-0.42+i*0.075); mv(0.055,-0.37+i*0.075,1); g.stroke(); }
    g.lineWidth=0.10; g.strokeStyle=C.belt; g.beginPath(); mv(-0.2,-0.10); mv(0.2,-0.10,1); g.stroke(); g.lineWidth=0.045; g.strokeStyle=C.beltL; g.beginPath(); mv(-0.2,-0.115); mv(0.2,-0.115,1); g.stroke(); g.restore(); { const o=m(0.10,-0.10); g.fillStyle=INK; g.fillRect(o[0]-0.035,o[1]-0.035,0.07,0.07); g.fillStyle='#d8b04a'; g.fillRect(o[0]-0.022,o[1]-0.022,0.044,0.044); }
    if(hipNear)scabbard(p,!swIn&&!swTr);
    // head: face in the opening of an ivory hood
    const nk=m(0.03,-TO), ha=p.lean*0.45+p.head; ol(nk[0],nk[1]+0.02,nk[0]+sin(ha)*0.08,nk[1]-0.07,0.055,0.05); seg(nk[0],nk[1]+0.02,nk[0]+sin(ha)*0.08,nk[1]-0.07,0.055,0.05,C.skin,C.skin); g.save(); g.translate(nk[0],nk[1]); g.rotate(ha); if(V.look){ g.scale(-1,1); LX=-LX; }
    const face=()=>{ g.beginPath(); g.moveTo(-0.05,-0.36); g.quadraticCurveTo(0.12,-0.42,0.165,-0.29); g.quadraticCurveTo(0.165,-0.25,0.172,-0.235); g.lineTo(0.2,-0.195); g.quadraticCurveTo(0.2,-0.172,0.17,-0.17); g.quadraticCurveTo(0.178,-0.11,0.135,-0.07); g.quadraticCurveTo(0.08,-0.045,0.02,-0.07); g.lineTo(-0.08,-0.13); g.closePath(); };
    const hood=()=>{ g.beginPath(); g.moveTo(0.175,-0.355); g.quadraticCurveTo(0.12,-0.475,-0.02,-0.47); g.quadraticCurveTo(-0.17,-0.45,-0.27,-0.31); g.quadraticCurveTo(-0.33,-0.22,-0.375,-0.17); g.quadraticCurveTo(-0.33,-0.10,-0.25,-0.09); g.quadraticCurveTo(-0.16,-0.01,-0.03,0.005); g.quadraticCurveTo(0.045,-0.01,0.03,-0.06); g.quadraticCurveTo(-0.055,-0.16,0.01,-0.27); g.quadraticCurveTo(0.06,-0.345,0.175,-0.355); g.closePath(); };
    g.strokeStyle=INK; g.lineWidth=0.045; face(); g.stroke(); hood(); g.stroke(); face(); g.fillStyle=C.skinL; g.fill(); g.save(); g.clip(); g.fillStyle='#ab693f'; g.beginPath(); g.moveTo(-0.06,-0.16); g.quadraticCurveTo(0.05,-0.085,0.17,-0.082); g.lineTo(0.17,-0.03); g.lineTo(-0.08,-0.03); g.fill(); g.fillStyle='#b4553f'; g.beginPath(); g.ellipse(0.158,-0.118,0.022,0.012,-0.1,0,7); g.fill(); g.fillStyle=C.skinH; g.beginPath(); g.ellipse(0.14,-0.255,0.045,0.06,0,0,7); g.fill(); g.fillStyle='rgba(214,80,54,.45)'; g.beginPath(); g.ellipse(0.10,-0.155,0.032,0.022,0,0,7); g.fill(); g.fillStyle=C.hair; g.beginPath(); g.moveTo(0.18,-0.38); g.lineTo(0.165,-0.285); g.quadraticCurveTo(0.12,-0.31,0.085,-0.275); g.quadraticCurveTo(0.055,-0.20,0.035,-0.05); g.lineTo(-0.1,-0.05); g.lineTo(-0.1,-0.4); g.closePath(); g.fill(); g.strokeStyle=C.hairL; g.lineWidth=0.014; g.beginPath(); g.moveTo(0.13,-0.315); g.quadraticCurveTo(0.05,-0.27,0.02,-0.12); g.stroke(); g.restore();
    if(V.blink||V.hurt>0){ g.strokeStyle=INK; g.lineWidth=0.016; g.beginPath(); g.moveTo(0.09,-0.21); g.lineTo(0.15,-0.21); g.stroke(); } else { g.fillStyle='#fff6e4'; g.beginPath(); g.ellipse(0.118,-0.218,0.03,0.033,0,0,7); g.fill(); g.fillStyle=INK; g.beginPath(); g.ellipse(0.13,-0.216,0.018,0.028,0,0,7); g.fill(); g.fillStyle='#fff'; g.beginPath(); g.arc(0.135,-0.228,0.007,0,7); g.fill(); g.strokeStyle=INK; g.lineWidth=0.015; g.beginPath(); g.moveTo(0.085,-0.243); g.quadraticCurveTo(0.12,-0.26,0.152,-0.24); g.stroke(); }
    g.strokeStyle='#5d2d24'; g.lineWidth=0.013; g.beginPath(); g.moveTo(0.12,-0.115); g.quadraticCurveTo(0.145,V.done?-0.09:-0.105,0.165,-0.12); g.stroke();
    hood(); g.fillStyle=C.hoodL; g.fill(); g.save(); g.clip(); g.fillStyle=C.hood; g.beginPath(); g.moveTo(-0.40,-0.18); g.quadraticCurveTo(-0.14,-0.20,0.02,0.03); g.lineTo(-0.3,0.05); g.fill(); g.fillStyle=C.hoodH; g.beginPath(); g.ellipse(-0.09,-0.40,0.13,0.035,-0.32,0,7); g.fill(); g.strokeStyle='rgba(150,136,106,.8)'; g.lineWidth=0.014; g.beginPath(); g.moveTo(-0.30,-0.17); g.quadraticCurveTo(-0.16,-0.24,-0.10,-0.35); g.stroke(); g.beginPath(); g.moveTo(-0.20,-0.09); g.quadraticCurveTo(-0.10,-0.14,-0.07,-0.23); g.stroke(); g.restore(); g.strokeStyle=C.hoodH; g.lineWidth=0.024; g.beginPath(); g.moveTo(0.155,-0.362); g.quadraticCurveTo(0.055,-0.35,0.005,-0.27); g.quadraticCurveTo(-0.052,-0.16,0.02,-0.065); g.stroke(); g.restore(); if(V.look)LX=-LX;
    // the neck wrap the scarf hangs from
    g.strokeStyle=INK; g.lineWidth=0.115; g.beginPath(); mv(-0.09,-TO+0.005); mv(0.10,-TO+0.02,1); g.stroke(); g.strokeStyle=C.hoodL; g.lineWidth=0.078; g.stroke();
    arm(nS,ax,ay,p.nb,C,grip(N)?3:V.hands[N]>0,itemFor(N,false)); if(V.shieldH===N&&shIn)shield(ax+0.02,ay,p.sx,shA,glow,false);
    // on the way back to its place
    if(shTr){ const t=ease(V.stowT/0.7); shield(mix(V.hold[2],bk[0],t),mix(V.hold[3],bk[1],t),mix(0.8,0.42,t),p.lean*t,glow,false); }
    if(swTr){ const o=hipAt(p), t=ease(V.stowT/0.7), a=p.sc; sword(mix(V.hold[0],o[0]-cos(a)*0,t),mix(V.hold[1],o[1],t),mix(V.holdA||0,a,Math.min(1,t*1.6)),false); }
    g.restore(); lampAt(s,p);
  }
  // for tests: how far the hold is beyond her reach (0 = in her fist), and where the near foot is
  function gripError(s){ const p=V.p, o=[U(p,-0.055,-TO+0.045),U(p,0.085,-TO+0.05)]; let e=0; const c=(S,x,y)=>{ const d=Math.hypot((x-s.x-V.ox)*V.face-S[0],y-s.y-V.oy-S[1]); e=Math.max(e,d-(UA+FA)-0.045); }; if(p.lockB===1)c(o[1],s.hx,s.hy); if(p.lockA===1)c(o[0],s.hx,s.hy); if(p.lockA===2)c(o[0],s.hx2,s.hy2); return Math.max(0,e); }
  return { tick, draw, gripError, reset(){ V.init=false; V.n=-1; V.spin=0; V.land=0; V.kind=''; V.w=1; }, lampPoint:()=>LP, V };
})();
