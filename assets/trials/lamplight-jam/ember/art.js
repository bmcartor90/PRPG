'use strict';
// The world, drawn from the level data. Reads only. Everything here is paint: nothing changes the game.
const PAL={ink:'#0b2028',rockA:'#12333c',rockB:'#184550',rockC:'#0e2932',rockD:'#205861',crust:'#e2623a',lit:'#ffbe82',go:'#ffc21f',goD:'#d98a08',bone:'#fff0d2',sand:'#f3c889',sandD:'#d99a5c',wood:'#5a2c26',woodL:'#8d4731'};
const h1=n=>{ let x=Math.imul(n|0,374761393)^0x5bd1e995; x=Math.imul(x^(x>>>13),1274126177); return ((x^(x>>>16))>>>0)/4294967296; }, h2=(a,b)=>h1(Math.imul(a|0,73856093)^Math.imul(b|0,19349663));
const mk=(w,h)=>{ const c=document.createElement('canvas'); c.width=w; c.height=h; return c; };
const PX=64, CH=8;            // rock is painted once in 8 x 8 tile pieces
function Art(L){
  const chunks=new Map(), fl=L.floor, shapes=[];
  const isSand=x=>L.sand.some(s=>x>s[0]&&x<s[1]);
  const wob=(x,y)=>(h2(Math.round(x*7),Math.round(y*5))-.5);
  function boxPath(g,b){       // straight where she stands, chipped at the sides
    const [x,y,w,h]=b; g.beginPath(); g.moveTo(x+.05,y); g.lineTo(x+w-.05,y);
    for(let v=y+.12;v<y+h;v+=.45) g.lineTo(x+w-.09*h2(v*9,x*3),v); g.lineTo(x+w-.05,y+h);
    for(let u=x+w-.3;u>x;u-=.5) g.lineTo(u,y+h-.10*h2(u*9,y*7)); g.lineTo(x+.05,y+h);
    for(let v=y+h-.12;v>y;v-=.45) g.lineTo(x+.09*h2(v*9,x*5),v); g.closePath(); }
  function floorPath(g){ g.beginPath(); g.moveTo(-9,60); g.lineTo(-9,fl[0][1]); for(const p of fl) g.lineTo(p[0],p[1]); g.lineTo(330,fl[fl.length-1][1]); g.lineTo(330,60); g.closePath(); }
  function strata(g,x0,y0,x1,y1,top){
    g.fillStyle=PAL.rockA; g.fillRect(x0-1,y0-1,x1-x0+2,y1-y0+2); x0=Math.floor(x0); x1=Math.ceil(x1);
    for(let k=Math.floor(y0/.8)-2;k<y1/.8+2;k++){ const y=k*.8, t=.25+h1(k*3)*.55; g.fillStyle=[PAL.rockB,PAL.rockC,PAL.rockD,PAL.rockC][Math.floor(h1(k)*4)]; g.beginPath();
      for(let x=x0-1;x<=x1+1;x+=.5) g.lineTo(x,y+Math.sin(x*.31+k)*.16+wob(x,k)*.09); for(let x=x1+1;x>=x0-1;x-=.5) g.lineTo(x,y+t+Math.sin(x*.37+k*2)*.14+wob(x,k+40)*.09); g.fill(); }
    for(let i=Math.floor(x0);i<=x1;i++) for(let j=Math.floor(y0);j<=y1;j++){ const r=h2(i*3+1,j*7+5); if(r>.62) continue; const x=i+h2(i,j), y=j+h2(j,i), s=.2+r*.7; g.fillStyle=r<.3?'rgba(74,150,150,.16)':'rgba(4,16,22,.28)'; g.beginPath(); g.moveTo(x,y); g.lineTo(x+s,y+s*.2); g.lineTo(x+s*.75,y+s*.62); g.lineTo(x+s*.1,y+s*.5); g.fill(); } }
  const deep=(g,f)=>{ g.fillStyle='rgba(226,98,58,.13)'; f(0); g.fillStyle='rgba(5,20,30,.12)'; for(const d of[.9,1.9,3.2,4.9,7]) f(d); };       // darker in steps, like cut paper
  function crust(g,x0,x1,yf,sand){
    const n=Math.max(2,Math.round((x1-x0)/.22)), X=i=>x0+(x1-x0)*i/n; if(x1-x0<.1) return;
    const band=(d,am,c,s)=>{ g.fillStyle=c; g.beginPath(); for(let i=0;i<=n;i++) g.lineTo(X(i),yf(X(i))-.01); for(let i=n;i>=0;i--) g.lineTo(X(i),yf(X(i))+d+am*h2(Math.round(X(i)*4.5),s)); g.fill(); };
    if(sand){ band(.75,.35,'#a85a3c',1); band(.5,.22,PAL.sandD,2); band(.24,.12,PAL.sand,3); band(.05,.03,'#ffe9bb',4); g.strokeStyle='rgba(168,90,60,.5)'; g.lineWidth=.035; for(let i=1;i<n;i+=3){ const x=X(i); g.beginPath(); g.moveTo(x,yf(x)+.2); g.quadraticCurveTo(x+.25,yf(x)+.12,x+.5,yf(x)+.22); g.stroke(); } }
    else { band(.34,.34,'#8c3a2e',5); band(.18,.2,PAL.crust,6); band(.07,.05,PAL.lit,7); } }
  function sides(g,x,y0,y1,right){ const n=Math.ceil((y1-y0)/.4); g.fillStyle=right?'rgba(238,116,66,.85)':'rgba(58,140,142,.55)'; g.beginPath(); const s=right?-1:1; g.moveTo(x,y0); g.lineTo(x,y1); for(let i=n;i>=0;i--){ const y=y0+(y1-y0)*i/n; g.lineTo(x+s*(.07+.13*h2(Math.round(y*5),x*3)),y); } g.fill(); }
  function paint(g,x0,y0,x1,y1){
    for(const b of L.boxes){ if(b[0]>x1+1||b[0]+b[2]<x0-1||b[1]>y1+1||b[1]+b[3]<y0-1) continue; const [x,y,w,h]=b;
      g.save(); boxPath(g,b); g.clip(); strata(g,Math.max(x,x0-1),Math.max(y,y0-1),Math.min(x+w,x1+1),Math.min(y+h,y1+1)); deep(g,d=>g.fillRect(x-1,y+d,w+2,h));
      g.fillStyle='rgba(4,16,24,.5)'; g.fillRect(x,y+h-.35,w,.35); sides(g,x,y,y+h,false); sides(g,x+w,y,y+h,true); crust(g,x,x+w,()=>y,false); g.restore(); }
    g.save(); floorPath(g); g.clip();
    strata(g,x0-1,y0-1,x1+1,y1+1); deep(g,d=>{ g.save(); g.translate(0,d); floorPath(g); g.restore(); g.fill(); });
    for(let i=1;i<fl.length;i++){ const a=fl[i-1],b=fl[i]; if(b[0]<=a[0]||a[0]>x1+1||b[0]<x0-1) continue; g.save(); g.beginPath(); g.rect(a[0]-.05,-99,b[0]-a[0]+.10,199); g.clip(); 
const f=x=>a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]); const X0=Math.floor(Math.max(a[0],x0-1)/.88)*.88, sd=isSand((a[0]+b[0])/2); crust(g,Math.max(a[0],X0)-.05,Math.min(b[0],x1+1)+.05,f,sd); g.restore(); }
    for(let i=1;i<fl.length;i++) if(fl[i][0]===fl[i-1][0]&&fl[i][1]>fl[i-1][1]) sides(g,fl[i][0],fl[i-1][1],fl[i][1],true);
    g.restore();
    // scrub on the tops
    const top=(xa,xb,f,k)=>{ for(let x=Math.ceil(xa/.9)*.9;x<xb-.2;x+=.9){ const r=h2(x*10,k); if(r>.42) continue; const y=f(x); g.lineCap='round'; for(let j=0;j<5;j++){ const a=(j-2)*.13+(r-.2); g.strokeStyle=j%2?'#2f8f83':'#1d5f60'; g.lineWidth=.05; g.beginPath(); g.moveTo(x+(j-2)*.05,y+.03); g.quadraticCurveTo(x+a*.6,y-.15,x+a*1.5,y-.2-.22*h2(j,x*7)); g.stroke(); } } };
    for(let i=1;i<fl.length;i++){ const a=fl[i-1],b=fl[i]; if(b[0]-a[0]>1&&!isSand((a[0]+b[0])/2)&&Math.abs(b[1]-a[1])<.1) top(Math.max(a[0]+.3,x0-1),Math.min(b[0]-.3,x1+1),()=>a[1],i); }
    // painted marks: this is the way
    g.lineJoin='miter'; g.lineCap='butt';
    for(const m of MARKS){ const [k,x,y,n]=m; for(let i=0;i<n;i++){ g.save(); g.translate(x+(k===1?i*.75:0),y-(k===0?i*.95:0)); g.rotate(k===1?Math.PI/2:0); if(k===2) g.scale(-1,1); g.fillStyle='rgba(255,194,31,'+(.95-i*.12)+')'; g.beginPath(); g.moveTo(-.34,.2); g.lineTo(0,-.2); g.lineTo(.34,.2); g.lineTo(.34,.46); g.lineTo(0,.06); g.lineTo(-.34,.46); g.fill(); g.restore(); } }
    for(const b of L.boxes) if(b[3]===7.98) for(let x=b[0]+.25;x<b[0]+b[2]-.4;x+=.8){ g.fillStyle=PAL.go; g.beginPath(); const y=b[1]+b[3]-.16; g.moveTo(x,y); g.lineTo(x+.3,y); g.lineTo(x+.55,y-.26); g.lineTo(x+.25,y-.26); g.fill(); } }
  const MARKS=[[0,58.4+.62,-2.2,4],[0,275.62,-15.6,4],[0,199.4+.62,-13.4,4],[0,147.6,1.6,3],[0,183.2,1.4,3],[1,53,-7.05,0]];
  function rock(g,x0,y0,x1,y1){
    for(let i=Math.floor(x0/CH);i<=Math.floor(x1/CH);i++) for(let j=Math.floor(y0/CH);j<=Math.floor(y1/CH);j++){ const k=i*1000+j; let c=chunks.get(k);
      if(!c){ c=mk(CH*PX+2,CH*PX+2); const q=c.getContext('2d'); q.setTransform(PX,0,0,PX,-i*CH*PX+1,-j*CH*PX+1); paint(q,i*CH,j*CH,(i+1)*CH,(j+1)*CH); chunks.set(k,c); if(chunks.size>70) chunks.delete(chunks.keys().next().value); }
      g.drawImage(c,1,1,CH*PX,CH*PX,i*CH,j*CH,CH+.012,CH+.012); } }
  // ---- far country: strips of mesas, each painted once
  function strip(seed,w,h,cols,sc,n,arch){ const c=mk(w,h), g=c.getContext('2d'); const mes=(x,bw,top,k)=>{ for(const o of[-w,0,w]){ const X=x+o; if(X>w+50||X+bw<-50) continue; const sl=bw*.10, rows=7; let pts=[]; for(let i=0;i<=rows;i++){ const y=top+(h-top)*i/rows, e=sl*i/rows+(i%2?bw*.018:0); pts.push([e,y]); }
        g.fillStyle=cols[0]; g.beginPath(); for(const p of pts) g.lineTo(X-p[0],p[1]); for(const p of pts.slice().reverse()) g.lineTo(X+bw+p[0],p[1]); g.fill(); g.save(); g.clip();
        g.fillStyle=cols[1]; g.beginPath(); const m=X+bw*(.45+.2*h1(k)); g.moveTo(m,top); for(let i=1;i<=9;i++) g.lineTo(m-bw*.05*i*.6+(i%2?bw*.05:-bw*.03),top+(h-top)*i/9); g.lineTo(X+bw*1.4,h); g.lineTo(X+bw*1.4,top); g.fill();
        for(let i=0;i<6;i++){ const y=top+10+(h-top)*(i+h1(k*7+i)*.6)/6; g.fillStyle=i%2?cols[2]:cols[3]; g.globalAlpha=.55; g.fillRect(X-bw,y,bw*3,3+h1(k+i)*9*sc); g.globalAlpha=1; }
        g.fillStyle=cols[4]; g.fillRect(X-bw,top,bw*3,4*sc); g.restore(); } };
    for(let i=0;i<n;i++){ const r=h1(seed+i*5), bw=(60+r*r*330)*sc; mes((i+.5*h1(seed+i))*w/n,bw,h*(.12+.55*h1(seed+i*3)),seed*31+i); } return c; }
  const far=strip(11,1600,360,['#f7a98a','#fdc39a','#ef9079','#ffd3a6','#ffe0b4'],.8,9), mid=strip(5,1800,430,['#c9503f','#ec7a52','#a93d38','#f79a63','#ffb67c'],1,8), near=strip(29,2000,470,['#7c2c34','#a63f3a','#5f222e','#c1533f','#d96a48'],1.15,7);
  function sky(g,W,H,cx,cy,t,glow){
    let q=g.createLinearGradient(0,0,0,H); q.addColorStop(0,'#0f7f88'); q.addColorStop(.38,'#4fb7a8'); q.addColorStop(.66,'#f6dfa6'); q.addColorStop(1,'#ffb27a'); g.fillStyle=q; g.fillRect(0,0,W,H);
    const S=Math.max(H/720,W/1500), hy=H*.60-cy*S*3.2, sx=W*.72-cx*S*.35, sy=hy-H*.17; g.fillStyle='rgba(255,244,205,.35)'; g.beginPath(); g.arc(sx,sy,H*.27,0,7); g.fill(); g.fillStyle='#fff6d6'; g.beginPath(); g.arc(sx,sy,H*.205,0,7); g.fill();
    g.fillStyle='rgba(255,248,224,.75)'; for(let i=0;i<7;i++){ const y=H*(.08+.40*h1(i*3+2))-cy*S*1.2, w=H*(.18+.36*h1(i+9)), x=((h1(i*7)*2200*S-cx*S*(.8+i*.12)-t*4*S)%(W+w*2)+W+w*2)%(W+w*2)-w; g.beginPath(); g.moveTo(x,y); g.lineTo(x+w*.3,y-H*.012); g.lineTo(x+w*.62,y-H*.02); g.lineTo(x+w,y); g.lineTo(x+w*.7,y+H*.008); g.lineTo(x+w*.2,y+H*.007); g.fill(); }
    const lay=(c,k,y,ky,z)=>{ const w=c.width*S*z,h=c.height*S*z; let x=-((cx*S*k)%w); if(x>0) x-=w; const Y=Math.round(y-cy*S*ky); for(;x<W;x+=w) g.drawImage(c,x,Y,w+1,h); return Y+h; };
    let b=lay(far,3,hy-H*.20,3.2,1); g.fillStyle='#fbbd92'; g.fillRect(0,b-2,W,H); b=lay(mid,8,hy-H*.13,5,1.05); q=g.createLinearGradient(0,hy,0,H*1.05); q.addColorStop(0,'rgba(255,205,140,0)'); q.addColorStop(1,'rgba(255,190,130,.42)'); g.fillStyle='#e8805a'; g.fillRect(0,b-2,W,H); g.fillStyle=q; g.fillRect(0,0,W,H);
    b=lay(near,17,hy+H*.02,8,1.1); g.fillStyle='#8f3638'; g.fillRect(0,b-2,W,H); q=g.createLinearGradient(0,hy,0,H*1.1); q.addColorStop(0,'rgba(255,196,130,.10)'); q.addColorStop(1,'rgba(255,170,110,.36)'); g.fillStyle=q; g.fillRect(0,0,W,H); }
  // ---- furniture of the old courier road
  const ground=(x,y)=>{ let b=99; for(let i=1;i<fl.length;i++) if(x>=fl[i-1][0]&&x<fl[i][0]) b=fl[i-1][1]+(fl[i][1]-fl[i-1][1])*(x-fl[i-1][0])/(fl[i][0]-fl[i-1][0]); for(const q of L.boxes) if(x>q[0]&&x<q[0]+q[2]&&q[1]>y&&q[1]<b) b=q[1]; return b; };
  function pole(g,x,y0,y1,w){ g.fillStyle=PAL.wood; g.beginPath(); g.moveTo(x-w*.8,y0); g.lineTo(x+w*.8,y0); g.lineTo(x+w*1.3,y1); g.lineTo(x-w*1.3,y1); g.fill(); g.fillStyle=PAL.woodL; g.beginPath(); g.moveTo(x+w*.15,y0); g.lineTo(x+w*.8,y0); g.lineTo(x+w*1.3,y1); g.lineTo(x+w*.4,y1); g.fill(); g.fillStyle='#3d1c1e'; for(let y=y0+.8;y<y1;y+=1.7) g.fillRect(x-w*1.15,y,w*2.3,.12); }
  function props(g,s,t,x0,x1){
    for(let i=0;i<L.vines.length;i++){ const v=L.vines[i]; if(v[0]<x0-6||v[0]>x1+6) continue; const px=v[0]-2.6; pole(g,px,v[1]-1.3,ground(px,v[1])+.1,.17); g.lineCap='round'; g.strokeStyle=PAL.wood; g.lineWidth=.3; g.beginPath(); g.moveTo(px,v[1]-1); g.quadraticCurveTo(px+.5,v[1]-.35,v[0]+.4,v[1]-.2); g.stroke(); g.strokeStyle=PAL.woodL; g.lineWidth=.1; g.beginPath(); g.moveTo(px+.1,v[1]-1.05); g.quadraticCurveTo(px+.6,v[1]-.45,v[0]+.4,v[1]-.28); g.stroke(); g.beginPath(); g.strokeStyle=PAL.wood; g.lineWidth=.13; g.moveTo(px,v[1]+1.3); g.lineTo(px+1.6,v[1]-.35); g.stroke(); }
    for(let i=0;i<L.pegs.length;i++){ const p=L.pegs[i]; if(p[0]<x0-6||p[0]>x1+6) continue; pole(g,p[0],p[1]+.2,ground(p[0],p[1])+.1,.16); }
    for(const l of L.wires){ if(l[2]<x0-2||l[0]>x1+2) continue; for(const e of[0,2]) pole(g,l[e]+(e?.14:-.14),l[e+1]-.35,ground(l[e]+(e?.14:-.14),l[e+1])+.1,.13); } }
  function toys(g,s,t,x0,x1,aim){
    for(const l of L.wires){ if(l[2]<x0-2||l[0]>x1+2) continue; const y=x=>{ const u=(x-l[0])/(l[2]-l[0]); return l[1]+(l[3]-l[1])*u+l[4]*4*u*(1-u); }; for(const [w,c] of[[.17,PAL.ink],[.10,PAL.go],[.03,'#fff3b8']]){ g.strokeStyle=c; g.lineWidth=w; g.beginPath(); for(let i=0;i<=40;i++) g.lineTo(l[0]+(l[2]-l[0])*i/40,y(l[0]+(l[2]-l[0])*i/40)); g.stroke(); }
      for(let i=1;i<9;i++){ const x=l[0]+(l[2]-l[0])*i/9, k=.35+.05*Math.sin(t*3+i); g.fillStyle=i%2?PAL.crust:PAL.bone; g.strokeStyle=PAL.ink; g.lineWidth=.03; g.beginPath(); g.moveTo(x-.13,y(x)+.05); g.lineTo(x+.13,y(x)+.05); g.lineTo(x+.05*Math.sin(t*4+i),y(x)+.05+k); g.closePath(); g.fill(); g.stroke(); } }
    for(let i=0;i<L.pegs.length;i++){ const p=L.pegs[i]; if(p[0]<x0-7||p[0]>x1+7) continue; const on=aim===i||(s.st===6&&s.idx===i);
      if(aim===i){ g.strokeStyle='rgba(255,246,214,.9)'; g.lineWidth=.06; g.setLineDash([.28,.22]); g.lineDashOffset=-t*2; g.beginPath(); g.arc(p[0],p[1],.72+.05*Math.sin(t*9),0,7); g.stroke(); g.setLineDash([]); }
      g.fillStyle=PAL.ink; g.beginPath(); g.arc(p[0],p[1],.40,0,7); g.fill(); g.fillStyle=on?'#ffe27a':PAL.go; g.beginPath(); g.arc(p[0],p[1],.33,0,7); g.fill(); g.fillStyle=PAL.goD; g.beginPath(); g.arc(p[0]-.03,p[1]+.05,.33,.5,2.7); g.fill(); g.fillStyle='#fff6d2'; g.beginPath(); g.ellipse(p[0]+.1,p[1]-.13,.1,.06,.5,0,7); g.fill(); g.fillStyle=PAL.ink; g.beginPath(); g.arc(p[0],p[1],.09,0,7); g.fill(); g.fillStyle=PAL.crust; g.fillRect(p[0]-.2,p[1]+.36,.4,.13); }
    for(let i=0;i<L.vines.length;i++){ const v=L.vines[i]; if(v[0]<x0-9||v[0]>x1+9) continue; const on=s.st===5&&s.idx===i, R=on?s.R:v[2], th=s.vth[i], om=s.vom[i], P=[[v[0],v[1]-.3]], n=12; for(let k=1;k<=n;k++){ const r=R*k/n, a=on?th:th*(.7+.3*k/n)+Math.sin(t*1.7+k*.4+i)*.012*k/3; P.push([v[0]+Math.sin(a)*r,v[1]+Math.cos(a)*r]); }
      if(on){ let a=th; for(let k=1;k<=7;k++){ a=th-Math.max(-.9,Math.min(.9,om*.055*k)); const q=P[P.length-1], d=(v[2]-R)/7; P.push([q[0]+Math.sin(a)*d,q[1]+Math.cos(a)*d]); } }
      g.lineJoin=g.lineCap='round'; for(const [w,c,o] of[[.27,PAL.ink,0],[.19,'#1f7a63',0],[.07,'#5fc58d',.045]]){ g.strokeStyle=c; g.lineWidth=w; g.beginPath(); for(const q of P) g.lineTo(q[0]+o,q[1]); g.stroke(); }
      for(let k=2;k<P.length-1;k++){ const q=P[k], d=k%2?1:-1; g.fillStyle='#2f9b75'; g.strokeStyle=PAL.ink; g.lineWidth=.035; g.beginPath(); g.moveTo(q[0],q[1]); g.quadraticCurveTo(q[0]+d*.28,q[1]-.22,q[0]+d*.42,q[1]+.06); g.quadraticCurveTo(q[0]+d*.2,q[1]+.14,q[0],q[1]); g.fill(); g.stroke(); if(k%3===0) bloom(g,q[0]-d*.1,q[1]+.05,.15,k); }
      bloom(g,P[P.length-1][0],P[P.length-1][1],.27,1); }
    for(let i=0;i<L.clay.length;i++){ if(s.clay[i]) continue; const [x,y,w,h]=L.clay[i]; if(x<x0-2||x>x1+2) continue; g.fillStyle=PAL.ink; g.fillRect(x-.05,y-.05,w+.1,h+.05); g.fillStyle='#e8804a'; g.fillRect(x,y,w,h); g.fillStyle='#ffb27a'; g.fillRect(x+w*.62,y,w*.38,h); g.fillStyle='#c55a34'; g.fillRect(x,y,w*.2,h); g.strokeStyle='#8c3a2e'; g.lineWidth=.05; for(let k=1;k<h;k++){ g.beginPath(); g.moveTo(x,y+k); g.lineTo(x+w*.4,y+k+.1); g.lineTo(x+w,y+k-.06); g.stroke(); } g.beginPath(); g.moveTo(x+.2,y+.3); g.lineTo(x+.5,y+1.1); g.lineTo(x+.25,y+1.8); g.lineTo(x+.6,y+2.9); g.stroke();
      const cx=x+w/2, cy=y+h*.55; g.fillStyle=PAL.go; g.strokeStyle=PAL.ink; g.lineWidth=.04; g.beginPath(); for(let k=0;k<16;k++){ const r=k%2?.2:.38, a=k*Math.PI/8; g.lineTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r); } g.closePath(); g.fill(); g.stroke(); }
    for(let i=0;i<L.bugs.length;i++){ const b=L.bugs[i]; if(b[0]<x0-2||b[0]>x1+2) continue; bug(g,b[0],bugY(s,L,i),t+i,s.bug[i]); } }
  function bloom(g,x,y,r,k){ g.fillStyle=PAL.go; g.strokeStyle=PAL.ink; g.lineWidth=.035; for(let i=0;i<5;i++){ const a=i*1.257+k; g.beginPath(); g.ellipse(x+Math.cos(a)*r*.6,y+Math.sin(a)*r*.6,r*.55,r*.38,a,0,7); g.fill(); g.stroke(); } g.fillStyle=PAL.crust; g.beginPath(); g.arc(x,y,r*.35,0,7); g.fill(); }
  function bug(g,x,y,t,rest){ const k=rest>0?Math.min(1,rest):0, sq=rest>.95?.6:1; g.save(); g.translate(x,y+k*.35); g.scale(2-sq,sq); const a=1-k*.45; if(!k){ const q=g.createRadialGradient(0,0,.2,0,0,1.3); q.addColorStop(0,'rgba(255,214,90,.55)'); q.addColorStop(1,'rgba(255,190,60,0)'); g.fillStyle=q; g.fillRect(-1.3,-1.3,2.6,2.6); }
    const f=Math.sin(t*(k?18:34))*.35; g.strokeStyle=PAL.ink; g.lineWidth=.05; g.fillStyle='rgba(255,248,224,.85)'; for(const d of[-1,1]){ g.save(); g.scale(d,1); g.rotate(-.35+f); g.beginPath(); g.ellipse(.62,-.12,.42,.16,-.2,0,7); g.fill(); g.stroke(); g.restore(); }
    g.lineCap='round'; for(const d of[-.24,0,.24]){ g.beginPath(); g.moveTo(d,.36); g.lineTo(d*1.5,.56+.04*Math.sin(t*6+d*9)); g.stroke(); }
    g.fillStyle=k?'#b06a2a':PAL.go; g.lineWidth=.07; g.beginPath(); g.ellipse(0,.02,.5,.42,0,0,7); g.fill(); g.stroke(); g.fillStyle=k?'#8f4f24':PAL.goD; g.beginPath(); g.ellipse(0,.14,.46,.27,0,.1,3.04); g.fill(); g.strokeStyle=PAL.ink; g.lineWidth=.045; for(const d of[-.2,.2]){ g.beginPath(); g.moveTo(d,-.36); g.quadraticCurveTo(d*1.7,.02,d,.40); g.stroke(); }
    g.fillStyle=PAL.crust; g.beginPath(); g.ellipse(0,-.36,.34,.09,0,0,7); g.fill(); g.stroke(); g.fillStyle=PAL.ink; if(k){ g.lineWidth=.05; g.beginPath(); g.moveTo(-.2,.02); g.lineTo(-.08,.02); g.moveTo(.08,.02); g.lineTo(.2,.02); g.stroke(); } else for(const d of[-.13,.13]){ g.beginPath(); g.arc(d,.02,.07,0,7); g.fill(); g.fillStyle='#fff'; g.beginPath(); g.arc(d+.025,-.005,.025,0,7); g.fill(); g.fillStyle=PAL.ink; }
    g.restore(); }
  function beacon(g,s,t){ const x=0,y=0; g.save(); g.translate(L.goal[0]+3,L.goal[1]); g.scale(.66,.66); g.lineJoin='round'; g.strokeStyle=PAL.ink; g.lineWidth=.08; const poly=(c,p)=>{ g.fillStyle=c; g.beginPath(); for(const q of p) g.lineTo(x+q[0],y+q[1]); g.closePath(); g.fill(); g.stroke(); };
    poly('#b04a38',[[-1.6,0],[-1.1,-1],[1.1,-1],[1.6,0]]); poly('#e8804a',[[-.75,-1],[-.5,-3.4],[.5,-3.4],[.75,-1]]); poly('#ffb27a',[[.1,-1],[.1,-3.4],[.5,-3.4],[.75,-1]]); poly(PAL.go,[[-1.5,-4.4],[-.8,-3.4],[.8,-3.4],[1.5,-4.4]]); g.fillStyle=PAL.goD; g.fillRect(x-1.2,y-4.05,2.4,.14);
    if(s.done){ const k=Math.min(1,s.doneN/40), h=(1.4+s.heat*.75)*k; for(const [c,w,m] of[['#d2401e',1.35,1],['#ff8a12',1,.78],['#ffd23a',.66,.55],['#fff6d2',.34,.34]]){ g.fillStyle=c; g.beginPath(); g.moveTo(x-w,y-4.35); for(let i=0;i<=10;i++){ const u=i/10, a=Math.sin(Math.PI*u), z=(i%2?.72:1)*a*h*m*(1+.12*Math.sin(t*13+i*2.1)); g.lineTo(x-w+2*w*u+.15*Math.sin(t*7+i),y-4.35-z); } g.lineTo(x+w,y-4.35); g.fill(); } } g.restore(); }
  return {rock,sky,props,toys,beacon,isSand};
}
