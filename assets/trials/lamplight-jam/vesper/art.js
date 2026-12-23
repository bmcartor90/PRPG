// VESPER art: every layer is painted once at load, from seeds, into its own canvas. Nothing here touches the sim.
// Each function that paints something returns or fills one layer = one sprite in the real engine.
'use strict';
const TAU=Math.PI*2, clamp=(v,a,b)=>v<a?a:v>b?b:v, mixn=(a,b,t)=>a+(b-a)*t;
function rng(seed){ let a=(seed*2654435761+12345)>>>0; return ()=>{ a=(a+0x6D2B79F5)>>>0; let t=a; t=Math.imul(t^t>>>15,t|1); t^=t+Math.imul(t^t>>>7,t|61); return((t^t>>>14)>>>0)/4294967296; }; }
const hex=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
const rgba=(h,a)=>{ const c=typeof h==='string'?hex(h):h; return `rgba(${c[0]|0},${c[1]|0},${c[2]|0},${a===undefined?1:a})`; };
const mixc=(a,b,t)=>{ a=typeof a==='string'?hex(a):a; b=typeof b==='string'?hex(b):b; return [mixn(a[0],b[0],t),mixn(a[1],b[1],t),mixn(a[2],b[2],t)]; };
let SOFT=false;
function canvas(w,h){ const c=document.createElement('canvas'); c.width=Math.max(1,Math.ceil(w)); c.height=Math.max(1,Math.ceil(h)); c.g=c.getContext('2d',{willReadFrequently:SOFT}); return c; }

// the two moods the whole world is graded between
const MOOD={
  night:{ top:'#0b2429', mid:'#1c514e', low:'#7d7a5c', hor:'#e08d5c', cloud:'#2b6660', cloudLo:'#d98a5e', mist:'#5f8d7c', L:['#4c7a6b','#2b5c54','#193f3e','#0e2a2c'], rim:['#c98f66','#7e8f6c','#3f7266','#25504c'] },
  dawn:{ top:'#4f9c96', mid:'#f2dc9c', low:'#ffc983', hor:'#ff9a62', cloud:'#f3e6bd', cloudLo:'#ff8a5e', mist:'#ffd9a0', L:['#eeb285','#b9ae7c','#6f9a72','#2c6655'], rim:['#fff0c0','#ffd896','#f3d07c','#c9c070'] } };
let NOISE=null;
function noiseTile(){ if(NOISE)return NOISE; const c=canvas(256,256), r=rng(5), d=c.g.createImageData(256,256); for(let i=0;i<65536;i++){ const v=r(), k=v<.5?0:255; d.data[i*4]=d.data[i*4+1]=d.data[i*4+2]=k; d.data[i*4+3]=Math.abs(v-.5)*70; } c.g.putImageData(d,0,0);
  const e=canvas(256,256); e.g.drawImage(c,0,0); e.g.globalAlpha=.7; e.g.drawImage(c,0,0,128,128,0,0,256,256); e.g.globalAlpha=.5; e.g.drawImage(c,0,0,64,32,0,0,256,256); return NOISE=e; }
function grain(g,w,h,a){ g.save(); g.setTransform(1,0,0,1,0,0); g.globalCompositeOperation='source-atop'; g.globalAlpha=a; g.fillStyle=g.createPattern(noiseTile(),'repeat'); g.fillRect(0,0,w,h); g.restore(); }
// a loaded brush: several hairs that run out at different lengths
function brush(g,r,x0,y0,x1,y1,bow,w,col,a,hairs){ hairs=hairs||5; const dx=x1-x0, dy=y1-y0, L=Math.hypot(dx,dy)||1, nx=-dy/L, ny=dx/L; g.strokeStyle=rgba(col,a); g.lineCap='round';
  for(let i=0;i<hairs;i++){ const o=(i/(hairs-1||1)-.5)*w+(r()-.5)*w*.3, s=r()*.18, e=1-r()*.35; g.lineWidth=w/hairs*(.6+r()*1.1); g.beginPath(); g.moveTo(x0+dx*s+nx*o,y0+dy*s+ny*o); g.quadraticCurveTo(x0+dx*.5+nx*(o+bow),y0+dy*.5+ny*(o+bow),x0+dx*e+nx*o*.6,y0+dy*e+ny*o*.6); g.stroke(); } }
function limb(g,p,w0,w1,col){          // tapered tube along points
  const n=p.length, L=[],R=[]; for(let i=0;i<n;i++){ const a=p[Math.max(0,i-1)], b=p[Math.min(n-1,i+1)], d=Math.hypot(b[0]-a[0],b[1]-a[1])||1, w=mixn(w0,w1,i/(n-1))/2, nx=-(b[1]-a[1])/d*w, ny=(b[0]-a[0])/d*w; L.push([p[i][0]+nx,p[i][1]+ny]); R.push([p[i][0]-nx,p[i][1]-ny]); }
  g.fillStyle=typeof col==='string'?col:rgba(col); g.beginPath(); smooth(g,L,true); smooth(g,R.reverse(),false); g.closePath(); g.fill(); }
function smooth(g,p,start){ if(start)g.moveTo(p[0][0],p[0][1]); else g.lineTo(p[0][0],p[0][1]); for(let i=1;i<p.length-1;i++)g.quadraticCurveTo(p[i][0],p[i][1],(p[i][0]+p[i+1][0])/2,(p[i][1]+p[i+1][1])/2); const e=p[p.length-1]; g.lineTo(e[0],e[1]); }
const curve=(x0,y0,cx,cy,x1,y1,n)=>{ const o=[]; for(let i=0;i<=n;i++){ const t=i/n,u=1-t; o.push([u*u*x0+2*u*t*cx+t*t*x1,u*u*y0+2*u*t*cy+t*t*y1]); } return o; };

// ------------------------------------------------ sky
function paintSky(w,h,m,dawn){ const c=canvas(w,h), g=c.g, r=rng(11), G=g.createLinearGradient(0,0,0,h*.74); G.addColorStop(0,m.top); G.addColorStop(dawn?.34:.42,m.mid); G.addColorStop(.76,m.low); G.addColorStop(1,m.hor); g.fillStyle=G; g.fillRect(0,0,w,h);
  const u=h/11; for(let i=0;i<150;i++){ const y=r()*h*.72, t=y/h; brush(g,r,r()*w*1.2-w*.2,y,r()*w*1.2,y+(r()-.5)*u*.5,(r()-.5)*u,u*(.2+r()*.6),mixc(m.mid,t>.45?m.hor:m.top,r()),.07,6); }
  // long flat clouds, lit from below
  for(let k=0;k<13;k++){ const y=h*(.07+.56*r()), x=r()*w, L=u*(3+r()*7), t=u*(.12+r()*.34); for(let j=0;j<9;j++){ const q=j/8, xx=x+(q-.5)*L+(r()-.5)*u; brush(g,r,xx-L*.2,y+(r()-.5)*t,xx+L*.2,y+(r()-.5)*t,(r()-.5)*t,t*(.5+r()),m.cloud,.34,6); } for(let j=0;j<6;j++){ const xx=x+(r()-.5)*L; brush(g,r,xx-L*.12,y+t*.75,xx+L*.12,y+t*.7,0,t*.32,m.cloudLo,.42,4); } }
  if(!dawn){ g.fillStyle='#e9f0d8'; for(let i=0;i<70;i++){ const y=r()*r()*h*.5; g.globalAlpha=.25+.6*r(); const q=u*(.012+.022*r()); g.beginPath(); g.arc(r()*w,y,q,0,TAU); g.fill(); } g.globalAlpha=1; }
  grain(g,w,h,.16); return c; }
function paintSun(R,dawn){ const c=canvas(R*6,R*6), g=c.g, m=R*3, G=g.createRadialGradient(m,m,R*.9,m,m,R*3); const q=dawn?'#ffb870':'#d8e2bc'; G.addColorStop(0,rgba(q,dawn?.6:.22)); G.addColorStop(.35,rgba(q,dawn?.2:.07)); G.addColorStop(1,rgba(q,0)); g.fillStyle=G; g.fillRect(0,0,R*6,R*6);
  const D=g.createLinearGradient(0,m-R,0,m+R); D.addColorStop(0,dawn?'#fff3c4':'#eef2da'); D.addColorStop(1,dawn?'#ff7d4e':'#d9b98c'); g.fillStyle=D; g.beginPath(); g.arc(m,m,R,0,TAU); g.fill(); const r=rng(3); g.save(); g.clip(); for(let i=0;i<30;i++){ const y=m-R+2*R*r(); brush(g,r,m-R,y,m+R,y+R*.1*(r()-.5),0,R*.1,dawn?'#ffe9b0':'#c6cfae',.16,5); } g.restore(); return c; }

// ------------------------------------------------ the stilt trees that make the skyline
function canopy(g,r,x,y,w,h,col,rim,u){ const n=5+(r()*3|0); g.fillStyle=rgba(col); for(let i=0;i<n;i++){ const cx=x+(i/(n-1)-.5)*w*.82+(r()-.5)*w*.1, cw=w*(.24+.16*r()), cy=y+(r()-.5)*h*.55+Math.abs(i/(n-1)-.5)*h*.5; pad(g,r,cx,cy,cw,h*(.34+.22*r())); }
  for(let i=0;i<n*4;i++){ const a=(r()-.5), cx=x+a*w*.95, cy=y+(r()-.62)*h*.7+Math.abs(a)*h*.4; brush(g,r,cx-w*.07,cy+h*.03,cx+w*.07,cy,-h*.08,h*.12,rim,.20,5); }
  g.strokeStyle=rgba(col,.9); for(let i=0;i<n*3;i++){ const a=r()-.5, cx=x+a*w*.95, l=h*(.4+r()*1.1); g.lineWidth=u*(.015+.03*r()); g.beginPath(); g.moveTo(cx,y+h*.15); g.quadraticCurveTo(cx+u*.1,y+h*.2+l*.5,cx+(r()-.5)*u*.3,y+h*.2+l); g.stroke(); } }
function pad(g,r,x,y,w,h){ g.beginPath(); const n=11; for(let i=0;i<=n;i++){ const a=Math.PI+Math.PI*i/n; const k=.9+.2*r(); g[i?'lineTo':'moveTo'](x+Math.cos(a)*w*k,y+Math.sin(a)*h*k); } for(let i=0;i<=n;i++){ const t=i/n; g.quadraticCurveTo(x+w*(1-2*t)+w/n,y+h*(.34+.16*r()),x+w*(1-2*t)-w/n*.2,y+h*.1*r()); } g.closePath(); g.fill(); }
function stiltTree(g,r,x,base,H,col,rim,u,wide){ const lean=(r()-.5)*H*.16, tk=H*.05*(wide||1), knee=H*(.20+.10*r()), top=base-H, n=5+(r()*3|0);
  for(let i=0;i<n;i++){ const a=(i/(n-1)-.5)*2, sx=x+a*H*(.13+.08*r()); limb(g,curve(x+lean*.15,base-knee*(1+.25*r()),x+a*H*.13,base-knee*.95,sx,base+u*.3,7),tk*.5,tk*.24,rgba(col)); }
  limb(g,curve(x,base-knee*.85,x+lean*.1,base-H*.6,x+lean,top+H*.06,9),tk*1.15,tk*.55,rgba(col));
  for(let i=0;i<5;i++){ const s=i%2?1:-1, y0=base-H*(.58+.08*i); limb(g,curve(x+lean*.6,y0,x+lean+s*H*.12,y0-H*.03,x+lean+s*H*(.20+.1*r()),y0-H*(.10+.05*r()),6),tk*.4,tk*.14,rgba(col)); }
  for(let i=0;i<6;i++)brush(g,r,x+tk*(.15+.2*r()),base-knee*.9,x+lean+tk*.12,base-H*.8,lean*.2,tk*.2,rim,.24,3);
  canopy(g,r,x+lean,top+H*.12,H*(.72+.3*r()),H*.17,col,rim,u); canopy(g,r,x+lean+H*.1*(r()-.5),top,H*(.4+.2*r()),H*.13,col,rim,u); }
// one looping parallax layer. LW = loop width, base = where its water line sits inside the canvas
function paintLayer(k,LW,h,base,u,m){ const c=canvas(LW,h), g=c.g, r=rng(40+k), col=m.L[k], rim=m.rim[k]; const twice=f=>{ for(const o of[-LW,0,LW]){ g.save(); g.translate(o,0); f(); g.restore(); } };
  const put=(x,f)=>{ const s=rngState++; for(const o of[-LW,0,LW]){ const q=rng(s); g.save(); g.translate(x+o,0); f(q); g.restore(); } }; let rngState=1000*(k+1);
  if(k===0){ for(let i=0;i<13;i++){ const x=(i+r()*.7)/13*LW, H=u*(1.6+r()*2.4), w=u*(1.2+r()*2.2); put(x,q=>{ g.fillStyle=rgba(col); g.beginPath(); g.moveTo(-w,base+u); g.bezierCurveTo(-w*.7,base-H*.4,-w*.4,base-H*(.9+.1*q()),-w*.05,base-H); g.bezierCurveTo(w*.35,base-H*1.02,w*.5,base-H*.3,w*1.1,base+u); g.fill(); for(let j=0;j<7;j++)brush(g,q,w*(.0+.1*j),base-H*(.95-.1*j),w*(.25+.12*j),base-H*.1,-u*.1,u*.12,rim,.22,4); }); }
    for(let i=0;i<14;i++)put(r()*LW,q=>stiltTree(g,q,0,base+u*.1,u*(1.4+1.5*q()),col,rim,u*.5)); }
  else{ const n=[0,8,5,3][k], HH=[0,5.4,8.6,13][k]; for(let i=0;i<n;i++)put((i+.15+r()*.6)/n*LW,q=>stiltTree(g,q,0,base,u*HH*(.72+.4*q()),col,rim,u,k===3?1.25:1));
    for(let i=0;i<n*7;i++)put(r()*LW,q=>{ g.fillStyle=rgba(col); pad(g,q,0,base+u*.1,u*(.5+q()*1.1)*(.6+k*.25),u*(.25+q()*.4)*(.6+k*.3)); });
    g.strokeStyle=rgba(col); for(let i=0;i<n*22;i++)put(r()*LW,q=>{ const l=u*(.5+q()*1.2)*(.5+k*.22), b=(q()-.5)*l*.5; g.lineWidth=u*(.03+.02*k*q()); g.beginPath(); g.moveTo(0,base+u*.2); g.quadraticCurveTo(b*.2,base-l*.6,b,base-l); g.stroke(); if(q()<.35){ g.lineWidth=u*(.07+.03*k); g.beginPath(); g.moveTo(b*.8,base-l*.86); g.lineTo(b*.97,base-l*1.02); g.stroke(); } }); }
  if(k===0){ const F=g.createLinearGradient(0,base-u*3.6,0,base-u*.6); F.addColorStop(0,rgba(m.mist,0)); F.addColorStop(1,rgba(m.mist,.95)); g.fillStyle=F; g.fillRect(0,0,LW,base+u*.1); }
  // ground mist swallows the feet of every layer
  const G=g.createLinearGradient(0,base-u*(3.4-k*.5),0,base+u*.6); G.addColorStop(0,rgba(m.mist,0)); G.addColorStop(1,rgba(m.mist,[.86,.72,.52,.30][k])); g.globalCompositeOperation='source-atop'; g.fillStyle=G; g.fillRect(0,0,LW,base+u*.6); g.globalCompositeOperation='source-over';
  const W=g.createLinearGradient(0,base,0,h); W.addColorStop(0,rgba(mixc(m.mist,col,.35+.12*k))); W.addColorStop(1,rgba(mixc(m.L[3],col,.3))); g.fillStyle=W; g.fillRect(0,base+u*.05,LW,h);
  for(let i=0;i<60;i++){ const y=base+u*.1+(h-base)*r()*r(); const x=r()*LW, L=u*(.6+r()*2.2); brush(g,r,x,y,x+L,y,0,u*.05,r()<.5?m.mist:rim,.35,3); }
  grain(g,LW,h,.20); return c; }
function paintFront(LW,h,u,dark,flip){ const c=canvas(LW,h), g=c.g, r=rng(flip?77:71); let s=500; const put=(x,f)=>{ const k=s++; for(const o of[-LW,0,LW]){ const q=rng(k); g.save(); g.translate(x+o,0); f(q); g.restore(); } };
  if(!flip){ for(let i=0;i<7;i++)put((i+r()*.7)/7*LW,q=>{ const n=9+(q()*9|0); for(let j=0;j<n;j++){ const l=h*(.35+.6*q()), b=(q()-.5)*l*.7, x=(q()-.5)*u*2.2; limb(g,curve(x,h+4,x+b*.15,h-l*.6,x+b,h-l,7),u*.13,u*.02,dark); if(q()<.3)limb(g,[[x+b*.8,h-l*.86],[x+b*.9,h-l*.95],[x+b,h-l*1.04]],u*.2,u*.16,dark); } g.fillStyle=dark; pad(g,q,0,h,u*(1.2+q()),u*(.5+.5*q())); });
    for(let i=0;i<2;i++)put((i+.5)/2*LW,q=>{ limb(g,curve(-u*3,h+u*.5,-u*.4,-h*.5+u*1.2,u*3.4,h+u*.5,16),u*.42,u*.3,dark); }); }
  else{ for(let i=0;i<8;i++)put((i+r()*.6)/8*LW,q=>{ g.fillStyle=dark; pad(g,q,0,0,u*(1.4+1.6*q()),u*.5); for(let j=0;j<7;j++){ const x=(q()-.5)*u*3.4, l=h*(.25+.7*q()*q()); limb(g,curve(x,-2,x+u*.15,l*.5,x+(q()-.5)*u*.5,l,6),u*.09,u*.015,dark); for(let e=0;e<l/u*3;e++){ const y=e*u/3; g.beginPath(); g.ellipse(x+u*.05,y,u*.11,u*.04,q()*3,0,TAU); g.fill(); } } }); }
  const b=canvas(LW,h); try{ b.g.filter=`blur(${(u*.045).toFixed(1)}px)`; }catch(e){} b.g.drawImage(c,0,0); return b; }

// ------------------------------------------------ the play layer: painted twice, asleep and lit
const PLAY={ dark:{ deep:'#04100f', body:'#0a1f20', soil:['#0d2627','#0f2c2b','#081a1b'], stone:'#15383a', root:'#123231', bark:'#0b2224', barks:['#12302f','#081a1c','#17403c'], rim:'#3d7467', moss:['#143f36','#1c5243','#0f322d'], blade:['#164a3e','#1f5c4a','#103a34'], flower:['#2d5f58','#2d5f58'], cut:'#24564e' },
  lit:{ deep:'#2a130c', body:'#6b3a1f', soil:['#8a4c26','#a8622f','#54290f'], stone:'#c08a55', root:'#4a2412', bark:'#7a4426', barks:['#a5642f','#552a14','#cf8f4c'], rim:'#ffd98a', moss:['#8fa032','#c1bd45','#5c7a2a'], blade:['#a9b53c','#e0cf5c','#6f9434'], flower:['#ff7f5a','#fff0cf'], cut:'#f0c070' } };
function playItems(L,SIM){ const I=[], add=(x0,x1,y0,y1,f)=>I.push({x0,x1,y0,y1,f}), gy=x=>SIM.groundY(L,x); let seed=9000; const S=()=>seed++;
  // boughs overhead: whatever hangs in this level hangs from something
  const bough=(p,w0,w1)=>{ const s=S(); add(Math.min(...p.map(q=>q[0]))-3,Math.max(...p.map(q=>q[0]))+3,-14,8,(g,P)=>{ const r=rng(s); limb(g,p,w0,w1,P.bark); for(let i=0;i<p.length-1;i++)for(let k=0;k<4;k++)brush(g,r,p[i][0],p[i][1]+(r()-.5)*w1,p[i+1][0],p[i+1][1]+(r()-.5)*w1,0,.12,P.barks[k%3],.5,4);
    for(let i=1;i<p.length;i++)for(let k=0;k<2;k++){ g.fillStyle=P.moss[(i+k)%3]; pad(g,r,p[i][0]+(r()-.5)*2,p[i][1]-.25-r()*.5,1+r()*1.1,.45+r()*.35); }
    for(let i=0;i<p.length*7;i++){ const q=p[1+(r()*(p.length-1)|0)]; brush(g,r,q[0]+(r()-.5)*2.6,q[1]-.4-r()*.4,q[0]+(r()-.5)*2.6,q[1]-.5-r()*.4,-.1,.16,P.blade[r()*3|0],.5,4); }
    g.strokeStyle=P.moss[0]; for(let i=0;i<p.length*4;i++){ const q=p[r()*p.length|0], x=q[0]+(r()-.5)*2, l=.4+r()*1.5; g.lineWidth=.04; g.beginPath(); g.moveTo(x,q[1]); g.quadraticCurveTo(x+.1,q[1]+l*.5,x,q[1]+l); g.stroke(); } }); };
  bough([[45.4,-6.4],[49,-7.9],[54,-8.35],[59.7,-7.9],[64,-8.5],[68.3,-9.5],[74,-10.2],[81,-11.6]],1.15,.4); bough(curve(157.6,1,155.6,-1.2,150.8,-.2,7),.55,.16);
  // the posts that carry the rope
  for(const r0 of L.ropes)for(const[x,y,by,k]of[[r0[0],r0[1],1,-1],[r0[2]+1.3,r0[3],-1.2,1]]){ add(x-2,x+2,-4,3,(g,P)=>{ limb(g,curve(x+k*.5,by+.2,x+k*.6,y-.2,x-(k>0?1.3:0),y-.12,8),.34,.14,P.bark); limb(g,curve(x+k*.42,by+.1,x+k*.5,y-.1,x-(k>0?1.2:0),y-.17,8),.09,.03,P.barks[2]); }); }
  // aerial roots standing behind the hanging trunks
  L.solids.forEach((b,bi)=>{ if(b[4]!==2)return; const s=S(), y=b[1]+b[3]; add(b[0]-4,b[0]+b[2]+4,y-3,17,(g,P)=>{ const r=rng(s); for(let i=0;i<8;i++){ const a=[0,1,.14,.86,.3,.7,.42,.6][i], k=(a-.5)*2, x=b[0]+b[2]*(.5+k*.42), e=b[0]+b[2]/2+k*(3.1+.5*r()), Y2=gy(e)+.35, c=mixc(P.bark,P.deep,.18+.09*(i>>1)), q=[[x,y-1.4],[x+k*.25,y-.1],[x+k*(1.1+.3*r()),y+.7+.3*r()],[mixn(x,e,.72),mixn(y,Y2,.42)],[mixn(x,e,.93),mixn(y,Y2,.7)],[e,Y2]]; limb(g,q,.52,.22,rgba(c)); limb(g,q.map(z=>[z[0]-.07,z[1]]),.12,.05,rgba(mixc(P.barks[2],c,.45))); } }); });
  // trunks and logs
  const trunk=b=>{ const s=S(), x=b[0],y=b[1],w=b[2],h=b[3];
    if(b[4]===0)add(x-1,x+w+1,y-1,y+h+1,(g,P)=>{ const r=rng(s); g.fillStyle=P.bark; g.beginPath(); g.moveTo(x+.1,y+.12); g.quadraticCurveTo(x+w/2,y-.05,x+w-.25,y+.05); g.quadraticCurveTo(x+w+.12,y+h/2,x+w-.2,y+h-.05); g.quadraticCurveTo(x+w/2,y+h+.08,x+.1,y+h-.1); g.quadraticCurveTo(x-.12,y+h/2,x+.1,y+.12); g.fill();
        g.save(); g.clip(); for(let i=0;i<34;i++){ const v=r()*h; brush(g,r,x,y+v,x+w,y+v+(r()-.5)*.2,(r()-.5)*.25,.1,P.barks[i%3],.55,4); } g.restore();
        g.fillStyle=P.cut; g.beginPath(); g.ellipse(x+w-.2,y+h/2,.24,h*.47,0,0,TAU); g.fill(); g.strokeStyle=P.barks[1]; g.lineWidth=.035; for(let k=1;k<5;k++){ g.beginPath(); g.ellipse(x+w-.2,y+h/2,.24*k/5,h*.47*k/5,0,0,TAU); g.stroke(); }
        // it leans on two crossed props, so it is not floating
        for(const q of[.35,w-.6]){ limb(g,[[x+q-.35,gy(x+q)+.2],[x+q,y+h*.8],[x+q+.1,y+h*.6]],.22,.16,P.root); limb(g,[[x+q+.4,gy(x+q)+.2],[x+q+.05,y+h*.8],[x+q-.1,y+h*.6]],.2,.15,P.bark); }
        mossTop(g,r,x,y,w,P); });
    else add(x-2,x+w+2,y-1.5,Math.min(17,y+h+2),(g,P)=>{ const r=rng(s), hang=b[4]===2, yb=hang?y+h:17; const wob=(v,k)=>.045*Math.sin(v*1.7+x+k*2)+.03*Math.sin(v*4.1+k);
        g.beginPath(); g.moveTo(x+wob(y,0),y); for(let v=y;v<=yb;v+=.4)g.lineTo(x+wob(v,0)-(hang?0:Math.max(0,(v-9))*.0),v); if(hang)for(let i=0;i<=12;i++)g.quadraticCurveTo(x+w*(i-.5)/12,yb+(i%2?.75:.2)*(.6+.5*r()),x+w*i/12,yb+.05); for(let v=yb;v>=y;v-=.4)g.lineTo(x+w+wob(v,1),v); g.closePath();
        const G=g.createLinearGradient(x,0,x+w,0); G.addColorStop(0,P.barks[0]); G.addColorStop(Math.min(.3,.7/w),P.bark); G.addColorStop(1-Math.min(.3,.7/w),P.bark); G.addColorStop(1,P.barks[1]); g.fillStyle=G; g.fill(); g.save(); g.clip();
        const n=w*26; for(let i=0;i<n;i++){ const u=r(), xx=x+u*w, y0=y+(yb-y)*r()*1.1-1.4, l=1+r()*2.6; brush(g,r,xx,y0,xx+(r()-.5)*.3,y0+l,(r()-.5)*.35,.10+.1*r(),P.barks[r()*3|0],.42,4); }
        for(let i=0;i<w*1.1;i++){ const kx=x+.5+r()*(w-1), ky=y+1.4+r()*Math.min(9,yb-y-2), kr=.16+r()*.22; g.strokeStyle=P.barks[1]; g.lineWidth=.05; for(let q=0;q<4;q++){ g.beginPath(); g.ellipse(kx,ky,kr*(1-q*.22),kr*1.5*(1-q*.22),.1,0,TAU); g.stroke(); } g.fillStyle=P.deep; g.beginPath(); g.ellipse(kx,ky,kr*.3,kr*.5,.1,0,TAU); g.fill(); }
        const V=g.createLinearGradient(0,8,0,15); V.addColorStop(0,rgba(P.deep,0)); V.addColorStop(1,rgba(P.deep,.9)); g.fillStyle=V; g.fillRect(x-1,8,w+2,9); g.restore();
        // light catching the edges she slides on
        g.strokeStyle=rgba(P.rim,.34); g.lineWidth=.05; for(const k of[0,1]){ g.beginPath(); for(let v=y+.1;v<yb;v+=.4)g.lineTo(x+(k?w-.03:.03)+wob(v,k),v); g.setLineDash([1.9,.8,.5,1.7]); g.stroke(); g.setLineDash([]); }
        for(let i=0;i<w*2;i++){ const kx=x+r()*w, ky=y+1+r()*8; if(ky>yb-1)continue; g.fillStyle=P.moss[i%3]; pad(g,r,kx,ky,.18+r()*.3,.1+r()*.12); }
        if(!hang)mossTop(g,r,x,y,w,P); }); };
  const over=b=>b[4]===1&&gy(b[0]+b[2])<8; L.solids.filter(b=>!over(b)).forEach(trunk);
  // the ground, in slices so each chunk only paints what it shows
  for(let a=-12;a<180;a+=4){ const s=S(); add(a-1.2,a+5.2,-4,18,(g,P)=>{ const r=rng(s); g.beginPath(); g.moveTo(a-.02,18); for(let q=0;q<=20;q++)g.lineTo(a+q*.2+(q===20?.02:0),gy(a+q*.2)); g.lineTo(a+4.02,18); g.closePath(); g.save(); g.clip(); for(let j=0;j<=16;j++){ const d=j*.3; g.fillStyle=rgba(mixc(P.body,P.deep,Math.pow(j/16,.8))); g.beginPath(); g.moveTo(a-.02,18); for(let q=0;q<=20;q++)g.lineTo(a+q*.2+(q===20?.02:0),gy(a+q*.2)+d); g.lineTo(a+4.02,18); g.fill(); }   // darkens with depth below the surface, so slices meet
      for(let i=0;i<26;i++){ const x=a+r()*4, d=r()*r()*3.2, k=.8*(1-d/3.6); brush(g,r,x-.7,gy(x-.7)+d+.1,x+.7,gy(x+.7)+d+.1,.06,.16+.1*r(),P.soil[r()*3|0],.5*k+.08,5); }
      for(let i=0;i<5;i++){ const x=a+r()*4, y=gy(x)+.4+r()*1.6, q=.1+r()*.22; g.fillStyle=rgba(P.stone,.8-.3*(y-gy(x))); g.beginPath(); g.ellipse(x,y,q*1.4,q,r()-.5,0,TAU); g.fill(); g.fillStyle=rgba(P.rim,.25); g.beginPath(); g.ellipse(x-q*.2,y-q*.35,q*.9,q*.35,r()-.5,0,TAU); g.fill(); }
      for(let i=0;i<4;i++){ const x=a+r()*4, y=gy(x); limb(g,curve(x,y,x+(r()-.5)*.8,y+.8,x+(r()-.5)*1.8,y+1+r()*1.6,6),.11,.02,P.root); } g.restore(); }); }
  for(let a=-12;a<180;a+=2){ const s=S(); add(a-.8,a+2.8,-4,18,(g,P)=>{ const r=rng(s); turf(g,r,a,a+2,gy,P,L.water,1); }); }
  L.solids.filter(over).forEach(trunk);                             // a trunk with a hill behind it is painted over the hill
  return I; }
function mossTop(g,r,x,y,w,P){ g.fillStyle=P.moss[0]; g.beginPath(); g.moveTo(x-.06,y+.02); g.lineTo(x+w+.06,y+.02); const n=Math.round(w*4); for(let i=n;i>=0;i--){ const xx=x-.06+(w+.12)*i/n, d=(i%2?.12:.3)+.16*r(); g.quadraticCurveTo(xx+(w/n)*.5,y+d*1.3,xx,y+d*.7); } g.closePath(); g.fill(); 
  for(let i=0;i<w*9;i++){ const xx=x+r()*w; brush(g,r,xx-.12,y+.08+r()*.1,xx+.14,y+.07+r()*.1,0,.07,P.moss[1],.7,3); } turf(g,r,x,x+w,()=>y,P,99,.75); }
function turf(g,r,x0,x1,gy,P,water,k){ const n=(x1-x0)*15*k|0; g.lineCap='round'; for(let i=0;i<n*.7;i++){ const x=x0+r()*(x1-x0), y=gy(x); if(y>water-.1&&r()<.75)continue; brush(g,r,x-.2,gy(x-.2)+.07,x+.2,gy(x+.2)+.07,.03,.13,P.moss[r()*3|0],.85,3); }
  for(let i=0;i<n;i++){ const x=x0+r()*(x1-x0), y=gy(x); if(y>water-.1&&r()<.8)continue; const l=(.10+r()*r()*.36)*k, b=(r()-.4)*l; g.strokeStyle=P.blade[r()*3|0]; g.lineWidth=.025+.03*r(); g.beginPath(); g.moveTo(x,y+.06); g.quadraticCurveTo(x+b*.1,y-l*.6,x+b,y-l); g.stroke(); }
  g.strokeStyle=rgba(P.rim,.5); g.lineWidth=.03; g.beginPath(); let on=false; for(let x=x0;x<=x1+.01;x+=.2){ const y=gy(x)+.01; if(y<water&&r()<.8){ g[on?'lineTo':'moveTo'](x,y); on=true; } else on=false; } g.stroke();
  for(let i=0;i<n*.10;i++){ const x=x0+r()*(x1-x0), y=gy(x); if(y>water-.2)continue; const l=.2+r()*.3; g.strokeStyle=P.blade[0]; g.lineWidth=.025; g.beginPath(); g.moveTo(x,y); g.lineTo(x+.04,y-l); g.stroke(); g.fillStyle=P.flower[r()<.6?0:1]; for(let q=0;q<5;q++){ const a=q*TAU/5; g.beginPath(); g.ellipse(x+.04+Math.cos(a)*.055,y-l+Math.sin(a)*.055,.05,.03,a,0,TAU); g.fill(); } } }

// ------------------------------------------------ props
// the paper husk: a seed lantern, ribbed, open veins, lit from inside. Hangs from (cx, 0)
function paintHusk(w,h,lit){ const c=canvas(w*1.3,h*1.15), g=c.g, r=rng(21), cx=w*.65, y0=h*.06; const side=k=>[[cx,y0],[cx+k*w*.30,y0+h*.10],[cx+k*w*.50,y0+h*.42],[cx+k*w*.40,y0+h*.70],[cx+k*w*.12,y0+h*.90],[cx,y0+h*1.02]]; const shape=()=>{ g.beginPath(); smooth(g,side(1),true); smooth(g,side(-1).reverse(),false); g.closePath(); };
  shape(); const G=g.createRadialGradient(cx,y0+h*.52,h*.02,cx,y0+h*.5,h*.62); if(lit){ G.addColorStop(0,'#fffbe0'); G.addColorStop(.25,'#ffe08a'); G.addColorStop(.6,'#ff9a3c'); G.addColorStop(1,'#c8421f'); } else{ G.addColorStop(0,'#5d6f58'); G.addColorStop(.6,'#3d5a50'); G.addColorStop(1,'#1d3b38'); } g.fillStyle=G; g.fill(); g.save(); g.clip();
  const vc=lit?'#b5401a':'#16302f'; g.strokeStyle=rgba(vc,.75); for(const k of[-.94,-.62,-.24,.2,.58,.92]){ g.lineWidth=w*.022; g.beginPath(); g.moveTo(cx,y0); g.bezierCurveTo(cx+k*w*.55,y0+h*.2,cx+k*w*.6,y0+h*.62,cx,y0+h*1.02); g.stroke(); } g.strokeStyle=rgba(vc,.32); g.lineWidth=w*.007; for(let i=0;i<30;i++){ const y=y0+h*(.12+.8*r()), x=cx+(r()-.5)*w*.8; g.beginPath(); g.moveTo(x,y); g.lineTo(x+(r()-.5)*w*.2,y+h*.05); g.lineTo(x+(r()-.5)*w*.26,y+h*(.05+.06*r())); g.stroke(); }
  for(let i=0;i<10;i++)brush(g,r,cx-w*.34+w*.1*r(),y0+h*(.2+.05*i),cx-w*.24+w*.1*r(),y0+h*(.3+.05*i),0,w*.05,lit?'#fff2b8':'#7f9a80',.22,3); g.restore();
  shape(); g.lineWidth=w*.03; g.strokeStyle=lit?'#7c2412':'#0b1f20'; g.stroke(); g.fillStyle=lit?'#6d7a2c':'#1e4238'; for(const a of[-.9,-.3,.3,.9]){ g.save(); g.translate(cx,y0); g.rotate(a); g.beginPath(); g.ellipse(0,h*.09,w*.07,h*.10,0,0,TAU); g.fill(); g.restore(); } return c; }
function paintPetal(w,h,lit){ const c=canvas(w*1.06,h*1.8), g=c.g, r=rng(31), y=h*.55; const shape=()=>{ g.beginPath(); g.moveTo(0,y+h*.10); g.bezierCurveTo(w*.18,y-h*.10,w*.7,y-h*.06,w*1.02,y-h*.30); g.bezierCurveTo(w*.98,y+h*.35,w*.62,y+h*.92,w*.16,y+h*.72); g.bezierCurveTo(w*.05,y+h*.62,0,y+h*.4,0,y+h*.10); g.closePath(); };
  shape(); const G=g.createLinearGradient(0,y-h*.1,0,y+h*.9); if(lit){ G.addColorStop(0,'#f4e27a'); G.addColorStop(.22,'#a9b83e'); G.addColorStop(.6,'#4f8a4a'); G.addColorStop(1,'#c8553a'); } else{ G.addColorStop(0,'#2e6a58'); G.addColorStop(1,'#0e2c2c'); } g.fillStyle=G; g.fill(); g.save(); g.clip(); g.strokeStyle=lit?'rgba(255,240,160,.6)':'rgba(90,150,125,.35)'; for(let i=0;i<8;i++){ g.lineWidth=h*.035; g.beginPath(); g.moveTo(0,y+h*.2); g.quadraticCurveTo(w*(.3+.05*i),y+h*(.05+.09*i),w*(.95-.05*i),y+h*(-.1+.13*i)); g.stroke(); } for(let i=0;i<16;i++){ const x=r()*w*.8; brush(g,r,x,y+h*(.2+.5*r()),x+w*.16,y+h*(.15+.5*r()),0,h*.1,lit?'#d8d060':'#1e4a42',.25,4); } g.restore();
  shape(); g.strokeStyle=lit?'#23401f':'#061718'; g.lineWidth=h*.05; g.stroke(); g.strokeStyle=lit?'#fff3b0':'#5c9a86'; g.lineWidth=h*.05; g.beginPath(); g.moveTo(w*.04,y+h*.06); g.bezierCurveTo(w*.2,y-h*.08,w*.7,y-h*.04,w*.99,y-h*.26); g.stroke(); return c; }
function paintPod(w,h){ const c=canvas(w*1.2,h*1.3), g=c.g, r=rng(51), cx=w*.6, y=h*1.2; limb(g,[[cx,y],[cx-w*.02,y-h*.3],[cx,y-h*.6]],w*.34,w*.2,'#c9a878'); for(let i=0;i<8;i++)brush(g,r,cx-w*.12+w*.03*i,y,cx-w*.08+w*.02*i,y-h*.5,0,w*.03,i%2?'#8a5a3a':'#f1dcae',.6,3); g.beginPath(); g.moveTo(cx-w*.5,y-h*.5); g.bezierCurveTo(cx-w*.5,y-h*1.12,cx+w*.5,y-h*1.12,cx+w*.5,y-h*.5); g.quadraticCurveTo(cx,y-h*.34,cx-w*.5,y-h*.5); const G=g.createRadialGradient(cx-w*.1,y-h*.85,h*.05,cx,y-h*.6,w*.55); G.addColorStop(0,'#ffd9a0'); G.addColorStop(.4,'#f0734a'); G.addColorStop(1,'#8c2a26'); g.fillStyle=G; g.fill(); g.lineWidth=w*.022; g.strokeStyle='#3a1218'; g.stroke(); g.fillStyle='#fff0c8'; for(const[a,b,q]of[[-.3,.68,.06],[-.08,.86,.075],[.2,.74,.07],[.36,.6,.04],[.05,.62,.04]]){ g.beginPath(); g.ellipse(cx+a*w,y-h*b,q*w,q*w*.7,0,0,TAU); g.fill(); } g.fillStyle='#e8c08a'; g.beginPath(); g.ellipse(cx,y-h*.48,w*.42,h*.07,0,0,TAU); g.fill(); return c; }
function paintGlow(R,stops){ const c=canvas(R*2,R*2), g=c.g, G=g.createRadialGradient(R,R,0,R,R,R); for(const[a,col,al]of stops)G.addColorStop(a,rgba(col,al)); g.fillStyle=G; g.fillRect(0,0,R*2,R*2); return c; }
function paintMist(w,h,col){ const c=canvas(w,h), g=c.g, r=rng(61); for(let i=0;i<26;i++){ const x=w*(.15+.7*r()), y=h*(.35+.3*r()), q=h*(.25+.25*r()); g.save(); g.translate(x,y); g.scale(3.2,1); const G=g.createRadialGradient(0,0,0,0,0,q); G.addColorStop(0,rgba(col,.12)); G.addColorStop(1,rgba(col,0)); g.fillStyle=G; g.fillRect(-q,-q,q*2,q*2); g.restore(); } return c; }
