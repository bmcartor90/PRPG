// Lays out LAMPLIGHT's level in sections with local coordinates, writes final/level.js as plain data.
const L={start:[0,0],bounds:[0,0,0,0],floor:[],boxes:[],ropes:[],vines:[],lines:[],bows:[],hooks:[],water:[],lamps:[],leaves:[],foes:[],checks:[]};
let ox=0,oy=0,SX=0,SY=0; const r=v=>Math.round(v*1000)/1000, at=(x,y)=>{ox=x+SX;oy=y+SY}, X=x=>r(ox+x), Y=y=>r(oy+y);
const F=(...p)=>p.forEach(q=>{const a=[X(q[0]),Y(q[1])],b=L.floor[L.floor.length-1]; if(!b||b[0]!==a[0]||b[1]!==a[1])L.floor.push(a)});
const box=(a,b,c,d)=>L.boxes.push([X(a),Y(b),X(c),Y(d)]), pt=(k,x,y,...z)=>L[k].push([X(x),Y(y),...z]), seg=(k,a,b,c,d,e)=>L[k].push([X(a),Y(b),X(c),Y(d),e]);
const water=(a,b,y)=>L.water.push([X(a),X(b),Y(y)]), leaf=(x,y,k,w=1.25)=>pt('leaves',x,y,w,k), check=(x,y)=>pt('checks',x,y);
// the bank of a cliff: a box behind the lip so walls can be climbed. bankR: ground to the right of x. bankL: ground to the left.
const bankR=(x,top,d=14)=>box(x,top,x+1.4,top+d), bankL=(x,top,d=12)=>box(x-1.4,top+.02,x,top+d);

let KN=0; const knot=(x,y=0,h=6.2)=>{ box(x,y-h,x+1.2,y); L.boxes[L.boxes.length-1].push(2+KN++); };
// 1. First light: a lamp, a slope, leaves that open for a lit runner
at(0,10); L.start=[X(1.5),Y(0)]; check(1.5,0); box(-4,-30,-1.5,20); F([-4,0],[18,0],[27,4.4],[32,4.4],[32,10],[48,10],[48,2]); pt('lamps',9,0,0);
bankL(32,4.4); water(32,48,6.6); bankR(48,2); leaf(36.8,3.5,-1,2.2); leaf(42.6,2.7,-1,2.4);
// 2. The rope, alone
at(48,12); check(2,0); F([10,0],[10,7],[20.6,7],[20.6,-8.4]); bankL(10,0); water(10,20.6,3.4); seg('ropes',10,.4,20.6,.4,.35); bankR(20.6,-8.4,17);
// 3. The lamp and the path that unrolls
at(68.6,3.6); check(2,0); pt('lamps',8,0,0); F([13,0],[13,9],[41.4,9],[41.4,.9]); bankL(13,0); water(13,41.4,5); [17.4,22.6,27.8,33,37.6].forEach((x,i)=>leaf(x,[-.5,-.8,-.8,-.6,-.2][i],1,1.6)); bankR(41.4,.9);
// 4. Vines, then one-handed hooks
at(110,4.5); check(2,0); F([8,0],[8,10],[36,10],[36,-10.5]); bankL(8,0); water(8,36,6); pt('vines',12.6,-8,6.8); pt('vines',20,-10.4,7); pt('hooks',26.6,-10.8); pt('hooks',32,-13.4); bankR(36,-10.5,22);
SY=-2.5;
// 5. The monster vine alone, then the hog alone
at(146,-3.5); check(2,0); F([36,0]); knot(17.2); box(11,-14,15,-6.4); pt('foes',13,-6.4,2,1); L.foes[L.foes.length-1].unshift(1); pt('foes',28,0,19,35); { const f=L.foes[L.foes.length-1]; f[2]=X(19); f[3]=X(35); f.unshift(2); }
// 5b. A rope over the river, and the monster above it
at(182,-3.5); check(1,0); F([8,0],[8,9],[19,9],[19,-8.6]); bankL(8,0); water(8,19,5.4); seg('ropes',8,.4,19,.4,.35); box(9.5,-21,13.5,-13); pt('foes',11.5,-13,2,1); L.foes[L.foes.length-1].unshift(1); bankR(19,-8.6,19); knot(26,-8.6);
SX=30; SY=-11.1;
// 6. A slope to ride, a launch, a chimney
at(182,-3.5); check(1,0); F([4,0],[28,13],[33,13],[39,10.6],[39,17],[50,17],[50,-1.5]); bankL(39,11.45,10); water(39,50,14); knot(30.6,13,5.5); box(41.3,-14,43.4,5.7); bankR(50,-1.5,20);
// 7. The bow and the overhead line
at(232,-5); check(2,0); F([12,0],[12,12],[40,12],[40,-7.5]); pt('bows',9.5,0,4.7,.06); knot(4.6); bankL(12,0,14); water(12,40,8); seg('lines',17.5,-5.8,37,-7.6,.5); bankR(40,-7.5,22);
SY-=2;
// 8. All of it: path, rope under a monster vine, hooks
at(272,-10.5); check(2,0); pt('lamps',5,0,0); F([10,0],[10,11],[56,11],[56,-10]); bankL(10,0); water(10,56,7); leaf(13.4,-.6,2,1.4); leaf(18.3,-1.1,2,1.7);
box(23,-1.6,24.4,14); seg('ropes',24.4,-1,34.4,-1,.35); box(34.4,-6,36,14); box(27.6,-20,31.6,-13); pt('foes',29.6,-13,2,1); L.foes[L.foes.length-1].unshift(1); pt('hooks',40.8,-10.9); pt('hooks',46.2,-12.1); pt('vines',51.6,-18,7); bankR(56,-10,24);
// 9. Hog on the high shelf, the long ride
at(328,-20.5); check(2,0); pt('foes',12,0,6,18); { const f=L.foes[L.foes.length-1]; f[2]=X(6); f[3]=X(18); f.unshift(2); }
F([20,0],[20,10],[44,10],[44,0]); bankL(20,0); water(20,44,6.5); leaf(32.8,-.8,-2,2.3); bankR(44,0,14); SX+=28;
at(328,-20.5); F([16,0],[20,0],[50,17],[55,17],[62,14],[62,20],[78,20],[78,8]); bankL(62,14.85,10); water(62,78,17.4); pt('vines',70,3,7); bankR(78,8,14);
// 10. The last path up to the heart
at(406,-12.5); check(2,0); pt('lamps',6,0,0); F([11,0],[11,9],[33,9],[33,-6]); bankL(11,0); water(11,33,5); leaf(14.6,-.6,3,1.3); leaf(18.9,-1.6,3,1.6); leaf(24.2,-3.2,3,1.5); leaf(29.2,-4.7,3,1.4); box(20,-19,24,-12.4); pt('foes',22,-12.4,2,1); L.foes[L.foes.length-1].unshift(1); bankR(33,-6,16);
at(439,-18.5); check(2,0); F([34,0]); knot(6); pt('lamps',20,0,1); L.foes.push([3,X(20),Y(-2.2),0,0]); box(21.4,-60,32,2); L.boxes[L.boxes.length-1].push(1); L.bounds=[-2,-60,X(30),20];
require('fs').writeFileSync('/home/claude/jam/final/level.js',"'use strict';\n// LAMPLIGHT level: plain data, tiles, y down. Written by /home/claude/jam/ember/final_tools/build_level.js. Boxes are x0,y0,x1,y1.\nvar G = globalThis.G = globalThis.G || {};\nG.LEVEL={\n"+Object.keys(L).map(k=>'  '+k+':'+JSON.stringify(L[k])).join(',\n')+"\n};\n");
