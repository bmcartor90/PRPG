// Lays the level out in sections with local coordinates and writes level.js as plain data.
const L={start:[3,4],goal:[0,0],bounds:[0,0,0,0],floor:[],sand:[],boxes:[],clay:[],vines:[],pegs:[],wires:[],bugs:[]};
let ox=0,oy=0; const at=(x,y)=>{ox=x;oy=y}, r=v=>Math.round(v*1000)/1000;
const F=(...p)=>p.forEach(q=>L.floor.push([r(ox+q[0]),r(oy+q[1])])), pt=(k,...p)=>p.forEach(q=>L[k].push([r(ox+q[0]),r(oy+q[1]),...q.slice(2)]));
const sand=(a,b)=>L.sand.push([r(ox+a),r(ox+b)]), wire=(a,b,c,d,e)=>L.wires.push([r(ox+a),r(oy+b),r(ox+c),r(oy+d),e]);
// 1. the run-down, two vines
F([0,4],[8,4],[19,10],[24,10],[29,8],[29,12],[61,12]); sand(30,58); pt('boxes',[-3,-24,3.4,50],[27.6,9.05,1.4,8]);
pt('vines',[36,-2.5,7.4],[46.4,-7.5,7.8]);
pt('boxes',[52.2,-20,2.2,13.4]);                         // hanging wall of the chimney
// 2. plateau: clay, low gate, slope, two posts, two wires
at(61,-9); pt('boxes',[-2.6,0,3.4,24]); F([0,0],[20,0],[30,5.5],[35,4],[35,13],[86,13]); sand(36,83);
pt('clay',[7,-4,.9,4]); pt('boxes',[14,-9,5.2,7.98],[33.4,4.95,1.6,12]);
pt('pegs',[42.5,-2],[53,-3.4]); wire(58,-3.4,75.5,1.2,.9); wire(78,1,88,1,.3);
// 3. lamp bugs over a pit, clay in the air
at(147,-4); pt('boxes',[0,0,5,14]); F([0,0],[5,0],[5,8.5],[38,8.5]); sand(6,34); pt('bugs',[10.6,-1.3],[20.8,-2.7],[31,-4.2]);
at(185,-8); pt('boxes',[-2.4,0,4,14]); pt('clay',[-.6,-5,.9,5]); F([0,0],[17,0]);
// 4. up the flue: posts one over the other
pt('pegs',[8,-4.6],[10,-10.8]); at(202,-22); pt('boxes',[-2.6,0,4,16]); pt('boxes',[-17.4,-14,2.6,16.6]);
// 5. the plunge
F([0,0],[4,0],[27,14.5],[33,14.5],[39,12],[39,18],[76,18]); pt('boxes',[37.4,13.1,1.6,8]); sand(40,66);
pt('pegs',[46.5,5.4]); pt('vines',[57.5,1.2,8]); pt('bugs',[69,13.6]);
// 6. the beacon
at(278,-22); pt('boxes',[-3,0,4,20],[-9.6,-16,2.2,16]); F([0,0],[34,0]); pt('clay',[6,-4,.9,4]); pt('boxes',[34,-24,3,40]);
L.goal=[r(ox+19),oy]; L.bounds=[0,-50,ox+33,20];
require('fs').writeFileSync(__dirname+'/level.js',"'use strict';\n// The Kiln Road. Plain data, in tiles, y down. Written by build_level.js.\nconst LEVEL={\n"+Object.keys(L).map(k=>'  '+k+':'+JSON.stringify(L[k])).join(',\n')+"\n};\nif(typeof module!=='undefined') module.exports={LEVEL};\n");
