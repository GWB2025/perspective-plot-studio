// v0.6 historical studies. All coordinates are metres unless marked as plate pixels.
import {DECKS as LEGACY,GRAND_STAIR,STAIR_ENDPOINTS as OLD_ENDPOINTS,bDeckPoint,B_DECK_Y,COMPARISON_MARKS} from './titanic-decks.mjs';
import {aDeckPoint,EYE_HEIGHT} from './titanic-a-deck.mjs';
import {SURVEY_DECKS,surveyElevation} from './titanic-survey.mjs';
import {fitSimilarity} from './registration.mjs';
import {compileWallPaths,createInterior,canStand,buildInteriorScene} from './interior-geometry.mjs';
import {windowScreen,wallPanelling,doorLintels,columnScene} from './architectural-detail.mjs';
import {makeStaircase,stairPosition,advanceStair,stairScene} from './staircase.mjs';
import {exportSVG} from './export.mjs';
export {COMPARISON_MARKS};
const metric=(p,map)=>p.map(map);
const rect=(id,kind,x0,y0,x1,y1,map,height=2.65)=>({id,kind,height,ring:metric([[x0,y0],[x1,y0],[x1,y1],[x0,y1]],map)});
const station=(deck,id,name,p,look,map)=>{const position=map(p),q=map(look);return {deck,id,name,position,yaw:Math.atan2(q[0]-position[0],q[1]-position[1])};};
const withObstacles=(deck,extras)=>{const o=deck.model;const model=createInterior({...o,obstacles:[...o.obstacles,...extras],railHeight:1.1});return {...deck,model:{...model,doors:o.doors}};};
const C_Y=surveyElevation(SURVEY_DECKS.find(d=>d.id==='c').elevationPixel);
export const C_REGISTRATION=fitSimilarity([
 {name:'aft first-class stair aft end',source:[752,412],target:bDeckPoint([752,178]).reverse()},
 {name:'forward first-class stair aft end',source:[1239,412],target:bDeckPoint([1241,178]).reverse()}
]);
export const cDeckPoint=p=>C_REGISTRATION.map(p).reverse();
// Plate IV: central forward slice only. Cut boundaries are explicit; the
// adjacent unmodelled C Deck is not temporarily exposed as open floor.
const cBoundary=metric([[1000,319],[1450,320],[1540,325],[1540,501],[1450,507],[1000,509]],cDeckPoint);
const cObs=[];
const cb=(id,kind,x0,y0,x1,y1,height)=>cObs.push(rect(id,kind,x0,y0,x1,y1,cDeckPoint,height));
cb('c-port-cabins','cabins',1002,321,1204,355);
cb('c-port-cabins-ahead','cabins',1207,321,1299,350);
cb('c-port-cabins-forward','cabins',1322,326,1512,363);
cb('c-starboard-cabins','cabins',1002,473,1204,506);
cb('c-offices','service',1206,482,1260,505);
cb('c-starboard-cabins-forward','cabins',1262,464,1512,502);
cb('c-aft-boiler','casing',1002,365,1204,463);
cb('c-forward-boiler','casing',1322,375,1489,453);
cb('c-forward-cabins-inboard','cabins',1493,372,1512,454);
cb('c-grand-stair-lifts','stairs',1239,400,1286,427,1.15);
cb('c-bed','furniture',1302,327,1309,341,.55);
cb('c-wardrobe','furniture',1314,327,1319,333,1.9);
const cPaths=[
 {id:'c-cabin-port',points:[[1300,325],[1320,325]]},
 {id:'c-cabin-aft',points:[[1300,325],[1300,362]]},
 {id:'c-cabin-forward',points:[[1320,325],[1320,362]]},
 {id:'c-cabin-entry',points:[[1300,362],[1320,362]],doors:[{edge:0,from:.35,to:.75,evidence:'inferred',description:'Demonstration cabin aperture; not a verified room assignment'}]},
 {id:'c-offices-front',points:[[1206,475],[1260,475]],doors:[{edge:0,from:.25,to:.4,evidence:'inferred'},{edge:0,from:.65,to:.8,evidence:'inferred'}]}
].map(p=>({...p,points:metric(p.points,cDeckPoint)}));
const cc=compileWallPaths(cPaths);
const cModel=createInterior({boundary:cBoundary,walls:cc.walls,obstacles:cObs,baseY:C_Y,railHeight:2.65});
const cStation=(...args)=>station('c',...args,cDeckPoint);
const cStations=[
 cStation('entrance','Forward first-class entrance',[1220,412],[1239,412]),
 cStation('offices','Purser and enquiry offices · frontage',[1230,468],[1230,482]),
 cStation('port-corridor','Port cabin corridor',[1390,369],[1330,369]),
 cStation('starboard-corridor','Starboard cabin corridor',[1390,458.5],[1330,458.5]),
 cStation('cabin','Illustrative furnished cabin',[1311,351],[1307,333])
];
const bPort=station('b','stairfoot-port','Grand Staircase · B port landing',[1236,166],[1255,166],bDeckPoint);
const cFoot=cStation('stairfoot-c','Grand Staircase · C landing',[1235,412],[1254,412]);
export const STAIR_ENDPOINTS={a:[OLD_ENDPOINTS.a],b:[OLD_ENDPOINTS.b,bPort],c:[cFoot]};
export const DECKS={
 a:withObstacles(LEGACY.a,[
  rect('lounge-table','furniture',1008,870,1015,879,aDeckPoint,.75),
  rect('smoking-table','furniture',647,863,655,871,aDeckPoint,.75),
  rect('writing-table','furniture',1105,828,1113,835,aDeckPoint,.78)]),
 b:withObstacles({...LEGACY.b,stations:[...LEGACY.b.stations,bPort]},[
  rect('restaurant-table','furniture',605,159,614,166,bDeckPoint,.75),
  rect('restaurant-table-2','furniture',626,191,635,198,bDeckPoint,.75)]),
 c:{id:'c',name:'C Deck · forward accommodation',plate:'IV',model:{...cModel,doors:cc.doors},stations:[...cStations,cFoot]}
};
// Separate evidence study: 1912 enquiry report gives the screen length and
// revised accommodation programme, NOT exact endpoints, bay count or cabins.
const screenLength=192*.3048;
const aScreens=DECKS.a.model.segments.filter(s=>['perimeter:6','perimeter:8'].includes(s.id)).map(s=>{
 const forward=s.a[1]>s.b[1]?s.a:s.b,aft=forward===s.a?s.b:s.a;
 const len=Math.hypot(...forward.map((v,i)=>v-aft[i]));
 const back=forward.map((v,i)=>v+(aft[i]-v)*screenLength/len);
 return {id:s.id,a:back,b:forward};
});
export const STUDY={screenLength,aScreens,reportedDeckSeparation:9*.3048,sourceId:'INQUIRY1912'};
const studyBlocks=[];
for(const [side,low,high] of [['port',112,108],['starboard',247,243]]){
 // Interpolate the 1911 outline, leaving only an illustrative 0.10 m
 // clearance (less than observer radius); no new room subdivision claimed.
 const outer=u=>side==='port'?92+(80-92)*(u-408)/(1551-408)+.7:279+(268-279)*(u-410)/(1550-410)-.7;
 const band=(id,x0,x1,inside)=>({id,kind:'study',height:2.65,ring:metric([[x0,outer(x0)],[x1,outer(x1)],[x1,inside],[x0,inside]],bDeckPoint)});
 studyBlocks.push(band('study-'+side,740,1208,low),band('study-forward-'+side,1278,1528,high));
}
// Block revised restaurant/reception programme rather than invent the
// exact Café Parisien furniture, partitions and navigable doorway schedule.
studyBlocks.push(rect('study-restaurant-extension-port','study',570,96,649,123,bDeckPoint));
studyBlocks.push(rect('study-restaurant-extension-starboard','study',570,234,649,268,bDeckPoint));
const revisedB=withObstacles({...DECKS.b,stations:DECKS.b.stations.filter(s=>!['aft-first-promenade','forward-promenade','starboard-promenade','restaurant'].includes(s.id))},studyBlocks);
revisedB.stations.push(station('b','restaurant-study','Restaurant · indicative 1912 reception study',[615,179],[615,124],bDeckPoint));
const revised={...DECKS,b:revisedB};
export function getDecks(revision='1911'){if(revision==='1911')return DECKS;if(revision==='1912-study')return revised;throw new RangeError('Unknown historical revision');}
for(const decks of [DECKS,revised])for(const d of Object.values(decks))for(const s of d.stations)if(!canStand(d.model,s.position))throw new Error('Blocked v0.6 station: '+d.id+' '+s.id);

const point3=(station,y)=>[station.position[0],y,station.position[1]];
const a=OLD_ENDPOINTS.a,b=OLD_ENDPOINTS.b;
const z=a.position[1],mid=(B_DECK_Y+C_Y)/2,join=[a.position[0],mid,z+4.2],cEnd=point3(cFoot,C_Y);
const route=(id,upper,lower,top,bottom,stair,name)=>({id,upper,lower,top,bottom,stair,name});
export const STAIR_ROUTES={
 ab:route('ab','a','b',a,b,GRAND_STAIR,'A ↔ B'),
 'bc-port':route('bc-port','b','c',bPort,cFoot,makeStaircase({points:[point3(bPort,B_DECK_Y),[bPort.position[0],mid,z+4.2],join,cEnd],width:1.2}),'B ↔ C · port'),
 'bc-starboard':route('bc-starboard','b','c',b,cFoot,makeStaircase({points:[point3(b,B_DECK_Y),[b.position[0],mid,z+4.2],join,cEnd],width:1.2}),'B ↔ C · starboard')
};
export function stationState(deck,id,revision='1911'){
 const s=getDecks(revision)[deck]?.stations.find(s=>s.id===id);
 if(!s)throw new RangeError('Unknown deck viewpoint');
 return {kind:'deck',deck,revision,stationId:id,position:s.position.slice(),yaw:s.yaw,pitch:0};
}
export function stairOptions(state){
 if(state.kind!=='deck')return [];
 return Object.values(STAIR_ROUTES).filter(r=>[r.top,r.bottom].some(s=>s.deck===state.deck&&Math.hypot(...s.position.map((v,i)=>v-state.position[i]))<=.35));
}
export const canEnterGrandStair=s=>stairOptions(s).length>0;
export function enterGrandStair(state,id){
 const route=stairOptions(state).find(r=>!id||id===r.id);
 if(!route)return null;
 const direction=state.deck===route.upper?1:-1,distance=direction===1?0:route.stair.length,p=stairPosition(route.stair,distance);
 return {kind:'stair',route:route.id,revision:state.revision,distance,direction,yaw:p.yaw+(direction<0?Math.PI:0),pitch:direction>0?-.5:.15};
}
export function moveGrandStair(state,delta){
 if(state.kind!=='stair')throw new RangeError('Not on staircase');
 if(!delta)return state;
 const r=STAIR_ROUTES[state.route],p=advanceStair(r.stair,state.distance,delta);
 if(p.endpoint){const s=p.endpoint==='top'?r.top:r.bottom;return {...stationState(s.deck,s.id,state.revision),yaw:p.yaw+(delta<0?Math.PI:0)};}
 return {...state,distance:p.distance,yaw:state.yaw+p.yaw-stairPosition(r.stair,state.distance).yaw};
}
export function worldCamera(state){
 if(state.kind==='stair'){const p=stairPosition(STAIR_ROUTES[state.route].stair,state.distance).feet;return {x:p[0],y:p[1]+EYE_HEIGHT,z:p[2],yaw:state.yaw,pitch:state.pitch};}
 return {x:state.position[0],z:state.position[1],y:getDecks(state.revision)[state.deck].model.baseY+EYE_HEIGHT,yaw:state.yaw,pitch:state.pitch};
}
const k=p=>p.map(v=>v.toFixed(6)).join(',');
function union(...scenes){
 const f=new Map(),e=new Map();
 for(const s of scenes){for(const face of s.faces)f.set(face.vertices.map(k).sort().join('|'),face);for(const edge of s.edges){const id=[k(edge.a),k(edge.b)].sort().join('|');if(!e.has(id))e.set(id,edge);}}
 return {faces:[...f.values()],edges:[...e.values()]};
}
function ornaments(stair){
 const edges=[];
 for(const f of stair.flights){
  if(Math.abs(f.rise)<1e-6)continue;
  const n=Math.ceil(f.run/.52);
  for(const side of [-1,1])for(let i=0;i<n;i++){
   const point=(t,h)=>[f.a[0]+t*(f.b[0]-f.a[0])+side*f.normal[0]*stair.width/2,f.a[1]+t*f.rise+h,f.a[2]+t*(f.b[2]-f.a[2])+side*f.normal[2]*stair.width/2];
   const l=i/n,r=(i+1)/n,m=(l+r)/2,diamond=[point(l,.48),point(m,.75),point(r,.48),point(m,.22)];
   diamond.forEach((a,j)=>edges.push({a,b:diamond[(j+1)%4],style:'detail'}));
  }
 }
 return {faces:[],edges};
}
const stairMesh=Object.fromEntries(Object.entries(STAIR_ROUTES).map(([id,r])=>[id,union(stairScene(r.stair),ornaments(r.stair))]));
function furnitureTops(model){
 const faces=[],edges=[];
 for(const o of model.obstacles.filter(o=>o.kind==='furniture')){
  const vertices=o.ring.map(p=>[p[0],model.baseY+o.height,p[1]]);
  faces.push({vertices,kind:'furniture top'});vertices.forEach((a,i)=>edges.push({a,b:vertices[(i+1)%vertices.length],style:'detail'}));
  if(o.id==='c-bed'){
   const [a,b,c,d]=vertices,at=(u,v,h)=>a.map((x,i)=>x+(b[i]-x)*u+(d[i]-x)*v+(i===1?h:0));
   const pillow=[at(.08,.07,.10),at(.92,.07,.10),at(.92,.25,.10),at(.08,.25,.10)];
   faces.push({vertices:pillow,kind:'pillow'});pillow.forEach((a,i)=>edges.push({a,b:pillow[(i+1)%4],style:'detail'}));
   edges.push({a:at(0,.36,.005),b:at(1,.36,.005),style:'detail'});
  }
 }
 return {faces,edges};
}
function deckStructure(deck,revision,{hatch,detail}){
 const d=getDecks(revision)[deck].model,y=d.baseY;
 let segments=d.segments.filter(s=>!s.id.startsWith('grand-stair-lifts:')&&!s.id.startsWith('c-grand-stair-lifts:'));
 const screens=[];
 const replace=(id,a,b,bays)=>{
  const s=segments.find(s=>s.id===id);if(!s)return;
  if(Math.hypot(...a.map((v,i)=>v-s.a[i]))>Math.hypot(...b.map((v,i)=>v-s.a[i]))) [a,b]=[b,a];
  segments=segments.filter(x=>x!==s);
  if(k(a)!==k(s.a))segments.push({...s,b:a});
  if(k(b)!==k(s.b))segments.push({...s,a:b});
  screens.push(windowScreen({a,b,baseY:y,bays}));
 };
 if(deck==='a'&&revision==='1912-study')for(const s of aScreens)replace(s.id,s.a,s.b,25);
 if(deck==='b'&&revision==='1911')for(const id of ['perimeter:0','perimeter:2']){
  const s=segments.find(s=>s.id===id),mix=t=>s.a.map((v,i)=>v+(s.b[i]-v)*t);
  const f=id==='perimeter:0'?[(700-408)/(1551-408),(1485-408)/(1551-408)]:[(1550-1485)/(1550-410),(1550-700)/(1550-410)];
  replace(id,mix(f[0]),mix(f[1]),40);
 }
 const p=deck==='a'?aDeckPoint:deck==='b'?bDeckPoint:cDeckPoint;
 const ring=deck==='a'?[[1270,855],[1290,855],[1290,898],[1270,898]]:deck==='b'?[[1270,155],[1294,155],[1294,200],[1270,200]]:[[1270,400],[1286,400],[1286,427],[1270,427]];
 const lift=metric(ring,p),liftSegments=lift.map((a,i)=>({a,b:lift[(i+1)%4],height:2.65,kind:'lift'}));
 const publicWalls=d.walls.filter(s=>/^(smoking-|lounge-|reading-|restaurant-)/.test(s.id));
 return union(buildInteriorScene({...d,segments}),buildInteriorScene({baseY:y,segments:liftSegments}),furnitureTops(d),...screens,doorLintels(d.doors,y),...(detail?[wallPanelling(publicWalls,y,{hatch}),columnScene([a.position[0]-.96,z+3.1],y,2.65)]:[]));
}
// Local deck slabs surrounding the stair openings only, not invented floors.
function localFloors(deck,revision){
 const y=getDecks(revision)[deck].model.baseY,x0=-2.8,x1=3.0,z0=z-.3,z1=z+5.1;
 const floor=(a,b,c,d)=>({vertices:[[a,y,c],[b,y,c],[b,y,d],[a,y,d]],kind:'landing floor'});
 return {faces:deck==='c'?[floor(-5,5,z-4,z+9)]:[floor(-5,x0,z-4,z+9),floor(x1,5,z-4,z+9),floor(x0,x1,z-4,z0),floor(x0,x1,z1,z+9)],edges:[]};
}
export function worldScene(state,{hatch=false,detail=true}={}){
 const revision=state.revision??'1911',route=STAIR_ROUTES[state.route],ids=state.kind==='stair'?[route.upper,route.lower]:[state.deck];
 const stairs=Object.values(STAIR_ROUTES).filter(r=>route?(route.id==='ab'?r.id==='ab':r.id.startsWith('bc-')):ids.some(id=>r.upper===id||r.lower===id)).map(r=>stairMesh[r.id]);
 return union(...ids.map(id=>deckStructure(id,revision,{hatch,detail})),...ids.map(id=>localFloors(id,revision)),...stairs);
}
// A true orthographic longitudinal cut (constant transverse x). The vertical
// extent includes whitespace to keep the uniform-scale plot aspect <= 8.
function cutZ(a,b,x){
 if((a[0]<=x&&x<b[0])||(b[0]<=x&&x<a[0]))return a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]);
 return null;
}
export function sectionProjection(x=0,revision='1911',focus='full'){
 if(!Number.isFinite(x)||Math.abs(x)>14)throw new RangeError('Invalid section plane');
 const decks=getDecks(revision),all=Object.values(decks),zs=all.flatMap(d=>d.model.boundary.map(p=>p[1]));
 if(!['full','staircase'].includes(focus))throw new RangeError('Unknown section focus');
 const min=focus==='full'?Math.min(...zs)-3:z-9,max=focus==='full'?Math.max(...zs)+3:z+12,w=max-min,cy=(all[0].model.baseY+all.at(-1).model.baseY+2.65)/2,h=Math.max(w/8,12),project=([z,y])=>({x:2*(z-(max+min)/2)/w,y:2*(y-cy)/h}),lines=[];
 const emit=(a,b,style='structure')=>{
  if(a[0]===b[0]){if(a[0]<min||a[0]>max)return;}
  else{const t0=(min-a[0])/(b[0]-a[0]),t1=(max-a[0])/(b[0]-a[0]),lo=Math.max(0,Math.min(t0,t1)),hi=Math.min(1,Math.max(t0,t1));if(lo>hi)return;const mix=t=>a.map((v,i)=>v+t*(b[i]-v));[a,b]=[mix(lo),mix(hi)];}
  lines.push({a:project(a),b:project(b),style});
 };
 const levels=[];
 for(const d of all){
  const {boundary,segments,baseY}=d.model,ends=boundary.map((a,i)=>cutZ(a,boundary[(i+1)%boundary.length],x)).filter(v=>v!==null).sort((a,b)=>a-b);
  for(let i=0;i+1<ends.length;i+=2)emit([ends[i],baseY],[ends[i+1],baseY]);
  for(const s of segments){const q=cutZ(s.a,s.b,x);if(q!==null)emit([q,baseY],[q,baseY+s.height]);}
  levels.push({id:d.id,y:baseY,at:project([min+1,baseY])});
 }
 // Dashed projected stair paths are guides, not physical cut intersections.
 const guides=[];
 for(const r of Object.values(STAIR_ROUTES))for(const f of r.stair.flights){
  const a=project([f.a[2],f.a[1]]),b=project([f.b[2],f.b[1]]);
  guides.push({a,b,style:'detail'});
  for(let i=0;i<5;i+=2){const mix=t=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});lines.push({a:mix(i/5),b:mix(Math.min(1,(i+1)/5)),style:'detail'});}
 }
 return {aspect:w/h,project,lines,levels,guides,transverse:x};
}
export function exportTitanicInteriorSVG(lines,settings,selection,kind='perspective',revision='1911'){
 if(!['a','b','c','stair','all'].includes(selection)||!['perspective','plan','section'].includes(kind)||!['1911','1912-study'].includes(revision))throw new RangeError('Invalid historical interior export');
 const out=exportSVG(lines,settings),label=revision==='1911'?'1911 shared Olympic/Titanic design':'1912 evidence study (not verified as fitted)';
 const desc='Titanic World v0.6, '+selection+' '+kind+'; '+label+'; The Shipbuilder Plates III–IV, June 1911; 1912 British inquiry report. C Deck central forward slice, estimated elevations, stair and fittings; sectional stair paths projected as guides. Internet Archive, João Gonçalves collection, Public Domain Mark 1.0.';
 return {...out,svg:out.svg.replace('>\n','>\n<desc>'+desc+'</desc>\n')};
}

// Shared scene primitives for later registered decks. The v0.6 exports and
// reproducible legacy samples retain their original behaviour.
export {union,ornaments,deckStructure,localFloors};
