// v0.7 extends the registered historical study without changing the
// reproducible v0.6 models and examples.
import * as V6 from './titanic-world-v6.mjs';
import {C_DECK,D_DECK,C_LANDING,D_LANDING} from './titanic-deck-data-v7.mjs';
import {REGISTRATION,FIG76,cDeckPoint,dDeckPoint} from './titanic-registration-v7.mjs';
import {EYE_HEIGHT,planProjection as legacyPlan} from './titanic-a-deck.mjs';
import {buildInteriorScene} from './interior-geometry.mjs';
import {wallPanelling,doorLintels} from './architectural-detail.mjs';
import {makeStaircase,stairPosition,advanceStair,stairScene} from './staircase.mjs';
import {exportSVG} from './export.mjs';
export {REGISTRATION,FIG76,cDeckPoint,dDeckPoint};
export const {COMPARISON_MARKS,STUDY}=V6;
const {union,ornaments}=V6;
export const DECKS={...V6.DECKS,c:C_DECK,d:D_DECK};
export const STAIR_ENDPOINTS={...V6.STAIR_ENDPOINTS,c:[C_LANDING],d:[D_LANDING]};
const revised={...V6.getDecks('1912-study'),c:C_DECK,d:D_DECK};
export function getDecks(revision='1911'){
 if(revision==='1911')return DECKS;
 if(revision==='1912-study')return revised;
 throw new RangeError('Unknown historical revision');
}
const feet=(s,d)=>[s.position[0],DECKS[d].model.baseY,s.position[1]];
const cy=C_DECK.model.baseY,dy=D_DECK.model.baseY,cFeet=feet(C_LANDING,'c'),dFeet=feet(D_LANDING,'d'),mid=(cy+dy)/2;
const z=cFeet[2],landingZ=z+4.55;
const cd={id:'cd',upper:'c',lower:'d',top:C_LANDING,bottom:D_LANDING,name:'C ↔ D',
 stair:makeStaircase({points:[cFeet,[cFeet[0],mid,landingZ],[dFeet[0],mid,landingZ],dFeet],width:1.35})};
function remapBc(r){
 return {...r,bottom:C_LANDING,stair:makeStaircase({points:[...r.stair.points.slice(0,-1),cFeet],width:r.stair.width})};
}
export const STAIR_ROUTES={ab:V6.STAIR_ROUTES.ab,'bc-port':remapBc(V6.STAIR_ROUTES['bc-port']),
 'bc-starboard':remapBc(V6.STAIR_ROUTES['bc-starboard']),cd};
export function stationState(deck,id,revision='1911'){
 const s=getDecks(revision)[deck]?.stations.find(s=>s.id===id);
 if(!s)throw new RangeError('Unknown deck viewpoint');
 return {kind:'deck',deck,revision,stationId:id,position:s.position.slice(),yaw:s.yaw,pitch:0};
}
export function stairOptions(state){
 if(state.kind!=='deck')return [];
 return Object.values(STAIR_ROUTES).filter(r=>[r.top,r.bottom].some(s=>s.deck===state.deck&&Math.hypot(...s.position.map((v,i)=>v-state.position[i]))<=.35));
}
export const canEnterGrandStair=state=>stairOptions(state).length>0;
export function enterGrandStair(state,id){
 const r=stairOptions(state).find(r=>!id||r.id===id);if(!r)return null;
 const direction=state.deck===r.upper?1:-1,distance=direction===1?0:r.stair.length,p=stairPosition(r.stair,distance);
 return {kind:'stair',route:r.id,revision:state.revision,distance,direction,yaw:p.yaw+(direction<0?Math.PI:0),pitch:direction>0?-.5:.15};
}
export function moveGrandStair(state,delta){
 if(state.kind!=='stair')throw new RangeError('Not on staircase');if(!delta)return state;
 const r=STAIR_ROUTES[state.route],p=advanceStair(r.stair,state.distance,delta);
 if(p.endpoint){const s=p.endpoint==='top'?r.top:r.bottom;return {...stationState(s.deck,s.id,state.revision),yaw:p.yaw+(delta<0?Math.PI:0)};}
 return {...state,distance:p.distance,yaw:state.yaw+p.yaw-stairPosition(r.stair,state.distance).yaw};
}
export function worldCamera(state){
 if(state.kind==='stair'){const p=stairPosition(STAIR_ROUTES[state.route].stair,state.distance).feet;return {x:p[0],y:p[1]+EYE_HEIGHT,z:p[2],yaw:state.yaw,pitch:state.pitch};}
 return {x:state.position[0],z:state.position[1],y:getDecks(state.revision)[state.deck].model.baseY+EYE_HEIGHT,yaw:state.yaw,pitch:state.pitch};
}

// Furniture geometry is independent of collision footprints. Outlines and
// the tops of tables/seats are rendered, plus legs, chair backs and bedding.
function furnitureScene(model){
 const faces=[],edges=[],y=model.baseY;
 const edge=(a,b,style='detail')=>edges.push({a,b,style});
 const face=(vertices,kind)=>{faces.push({vertices,kind});vertices.forEach((a,i)=>edge(a,vertices[(i+1)%vertices.length]));};
 for(const o of model.obstacles.filter(o=>o.kind==='furniture')){
  const ring=o.ring,top=ring.map(([x,z])=>[x,y+o.height,z]),type=o.fixture;
  if(['table','chair'].includes(type)){
   face(top,type+' top');const below=top.map(([x,h,z])=>[x,h-.055,z]);
   for(let i=0;i<top.length;i++)face([top[i],top[(i+1)%top.length],below[(i+1)%top.length],below[i]],type+' edge');
   const centre=ring.reduce((p,q)=>p.map((v,i)=>v+q[i]/ring.length),[0,0]);
   for(let j=0;j<4;j++){
    const p=ring[Math.floor(j*ring.length/4)].map((v,i)=>centre[i]+.76*(v-centre[i]));
    edge([p[0],y,p[1]],[p[0],y+o.height-.055,p[1]]);
   }
   if(type==='chair'){
    const index=Number(o.id.match(/d-chair-\d+-(\d)$/)?.[1]??'2');
    const [a,b]=[[0,3],[1,2],[0,1],[3,2]][index].map(i=>top[i]);
    const lift=p=>[p[0],y+.95,p[2]];
    face([a,b,lift(b),lift(a)],'chair back');
   }
  }else{
   face(top,type??'furniture top');
   if(type==='bed'){
    const [a,b,,d]=top,at=(u,v,h=0)=>a.map((p,i)=>p+(b[i]-p)*u+(d[i]-p)*v+(i===1?h:0));
    face([at(.08,.06,.10),at(.92,.06,.10),at(.92,.27,.10),at(.08,.27,.10)],'pillow');
    edge(at(.04,.35,.004),at(.96,.35,.004));
   }
   if(type==='cabinet'&&top.length===4){
    const [a,b]=top.slice(2),p=[(a[0]+b[0])/2,y+o.height,(a[2]+b[2])/2];edge(p,[p[0],y,p[2]]);
   }
  }
 }
 return {faces,edges};
}
// Factual period description: white Jacobean panelling, large leaded
// windows in front of grouped sidelights, moulded ceiling. The repeated
// rectangular pattern is deliberately an original schematic, not a traced
// historic ornament schedule.
function saloonDecoration(model,hatch){
 const y=model.baseY,z0=dDeckPoint([910,630])[1],z1=dDeckPoint([1260,630])[1],sides=[],edges=[];
 const line=(a,b)=>edges.push({a,b,style:'detail'});
 for(const s of model.segments.filter(s=>s.id.startsWith('perimeter:'))){
  if(Math.abs(s.b[1]-s.a[1])<1)continue;
  const t0=(z0-s.a[1])/(s.b[1]-s.a[1]),t1=(z1-s.a[1])/(s.b[1]-s.a[1]),lo=Math.max(0,Math.min(t0,t1)),hi=Math.min(1,Math.max(t0,t1));
  if(hi<=lo)continue;const at=t=>s.a.map((v,i)=>v+t*(s.b[i]-v)),a=at(lo),b=at(hi),length=Math.hypot(...a.map((v,i)=>v-b[i]));
  if(length<.8)continue;sides.push({...s,a,b});
  const count=Math.max(1,Math.round(length/3.8)),p=(u,h)=>[a[0]+u*(b[0]-a[0]),y+h,a[1]+u*(b[1]-a[1])];
  for(let i=0;i<count;i++){
   const l=(i+.08)/count,r=(i+.92)/count,frame=[p(l,1.22),p(r,1.22),p(r,2.70),p(l,2.70)];
   frame.forEach((a,j)=>line(a,frame[(j+1)%4]));
   const n=i%2?4:6;
   for(let j=1;j<n;j++){const u=l+(r-l)*j/n;line(p(u,1.22),p(u,2.70));}
   line(p(l,1.96),p(r,1.96));
  }
  line(p(0,2.82),p(1,2.82));
 }
 // Indicative ceiling moulding panels, confined to the open dining bays.
 for(const [lower,upper] of [[546,596],[664,716]])for(let u=924;u<1130;u+=35){
  const points=[[u,lower],[u+28,lower],[u+28,upper],[u,upper]].map(dDeckPoint).map(([x,z])=>[x,y+2.97,z]);
  points.forEach((p,i)=>line(p,points[(i+1)%4]));
 }
 return union({faces:[],edges},wallPanelling(sides,y,{hatch}));
}
function newDeckStructure(deck,opts){
 const d=DECKS[deck].model,y=d.baseY,isD=deck==='d';
 const lightweight=new Set(d.obstacles.filter(o=>['chair','table'].includes(o.fixture)).map(o=>o.id));
 const segments=d.segments.filter(s=>!s.id.startsWith(deck+'-grand-stair-lifts:')&&!lightweight.has(s.id.slice(0,s.id.lastIndexOf(':'))));
 // Render lift enclosures at the forward ends of the source stair blocks.
 const liftPixels=isD?[[1270,610],[1289,610],[1289,650],[1270,650]]:[[1270,400],[1286,400],[1286,427],[1270,427]];
 const lift=liftPixels.map(isD?dDeckPoint:cDeckPoint);
 const liftSegments=lift.map((a,i)=>({a,b:lift[(i+1)%4],height:isD?3.02:2.65,kind:'lift'}));
 const publicWalls=d.walls.filter(s=>isD?s.id.startsWith('d-saloon')||s.id.startsWith('d-entrance')||s.id.startsWith('d-dining-bay'):s.id.startsWith('c-library'));
 return union(buildInteriorScene({...d,segments}),buildInteriorScene({baseY:y,segments:liftSegments}),furnitureScene(d),
  doorLintels(d.doors,y,{head:2.1,height:isD?3.02:2.65}),...(opts.detail?[wallPanelling(publicWalls,y,{hatch:opts.hatch}),...(isD?[saloonDecoration(d,opts.hatch)]:[])]:[]));
}
const stairMesh=Object.fromEntries(Object.entries(STAIR_ROUTES).map(([id,r])=>[id,union(stairScene(r.stair),ornaments(r.stair))]));
function localFloors(deck,revision){
 if(deck==='a'||deck==='b')return V6.localFloors(deck,revision);
 const y=DECKS[deck].model.baseY,x0=-3.1,x1=3.5,z0=z-.5,z1=landingZ+.9;
 const floor=(a,b,c,d)=>({vertices:[[a,y,c],[b,y,c],[b,y,d],[a,y,d]],kind:'landing floor'});
 return {faces:deck==='d'?[floor(-5,5,z-4,z+9)]:[floor(-5,x0,z-4,z+9),floor(x1,5,z-4,z+9),floor(x0,x1,z-4,z0),floor(x0,x1,z1,z+9)],edges:[]};
}
export function worldScene(state,{hatch=false,detail=true}={}){
 const rev=state.revision??'1911',route=STAIR_ROUTES[state.route],ids=state.kind==='stair'?[route.upper,route.lower]:[state.deck];
 const routes=Object.values(STAIR_ROUTES).filter(r=>route?(route.id.startsWith('bc-')?r.id.startsWith('bc-'):r.id===route.id):ids.some(id=>r.upper===id||r.lower===id));
 const structures=ids.map(id=>id==='a'||id==='b'?V6.deckStructure(id,rev,{hatch,detail}):newDeckStructure(id,{hatch,detail}));
 return union(...structures,...ids.map(id=>localFloors(id,rev)),...(ids.includes('d')&&!ids.includes('c')?[localFloors('c',rev)]:[]),...routes.map(r=>stairMesh[r.id]));
}

// Preserve physical aspect for a full-length ship plan while meeting the
// exporter’s maximum viewport aspect by expanding unused transverse space.
export function planProjection(model,padding=.025){
 const p=legacyPlan(model,padding);
 if(p.aspect<=8)return p;
 const sy=8/p.aspect,project=q=>{const a=p.project(q);return {x:a.x,y:a.y*sy};};
 return {aspect:8,project,lines:model.segments.map(s=>({a:project(s.a),b:project(s.b),kind:s.kind}))};
}
function cutZ(a,b,x){
 if((a[0]<=x&&x<b[0])||(b[0]<=x&&x<a[0]))return a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]);
 return null;
}
// Constant-x orthographic cut. Projected connector guides are dashed,
// rather than falsely asserted to lie in the actual cutting plane.
export function sectionProjection(x=0,revision='1911',focus='full'){
 if(!Number.isFinite(x)||Math.abs(x)>14)throw new RangeError('Invalid section plane');
 if(!['full','staircase','dining'].includes(focus))throw new RangeError('Unknown section focus');
 const ds=Object.values(getDecks(revision)),zs=ds.flatMap(d=>d.model.boundary.map(p=>p[1]));
 const ranges={full:[Math.min(...zs)-3,Math.max(...zs)+3],staircase:[z-9,z+12],dining:[dDeckPoint([906,630])[1]-2,dDeckPoint([1320,630])[1]+2]};
 const [min,max]=ranges[focus],w=max-min,cy=(ds[0].model.baseY+ds.at(-1).model.baseY+2.65)/2,h=Math.max(w/8,15);
 const project=([z,y])=>({x:2*(z-(max+min)/2)/w,y:2*(y-cy)/h}),lines=[],guides=[],levels=[];
 function clipped(a,b){
  if(a[0]===b[0])return a[0]<min||a[0]>max?null:[a,b];
  const p=(min-a[0])/(b[0]-a[0]),q=(max-a[0])/(b[0]-a[0]),l=Math.max(0,Math.min(p,q)),r=Math.min(1,Math.max(p,q));
  if(l>r)return null;const mix=t=>a.map((v,i)=>v+(b[i]-v)*t);return [mix(l),mix(r)];
 }
 function emit(a,b,style='structure'){
  const ends=clipped(a,b);if(ends)lines.push({a:project(ends[0]),b:project(ends[1]),style});
 }
 for(const d of ds){
  const {boundary,segments,baseY}=d.model,ends=boundary.map((a,i)=>cutZ(a,boundary[(i+1)%boundary.length],x)).filter(v=>v!==null).sort((a,b)=>a-b);
  for(let i=0;i+1<ends.length;i+=2)emit([ends[i],baseY],[ends[i+1],baseY]);
  for(const s of segments){const q=cutZ(s.a,s.b,x);if(q!==null)emit([q,baseY],[q,baseY+s.height]);}
  levels.push({id:d.id,y:baseY,at:project([min+1,baseY])});
 }
 const seen=new Set();
 for(const r of Object.values(STAIR_ROUTES))for(const f of r.stair.flights){
  const a=[f.a[2],f.a[1]],b=[f.b[2],f.b[1]],key=[a,b].map(p=>p.map(v=>v.toFixed(5)).join(',')).sort().join('|');
  if(seen.has(key))continue;seen.add(key);
  const ends=clipped(a,b);if(!ends)continue;
  guides.push({a:project(ends[0]),b:project(ends[1]),style:'detail'});
  for(let i=0;i<5;i+=2){const mix=t=>a.map((v,j)=>v+(b[j]-v)*t);emit(mix(i/5),mix(Math.min(1,(i+1)/5)),'detail');}
 }
 const scaleMetres=focus==='full'?25:5,scaleY=cy-h/2+1,scaleX=min+2;
 const start=lines.length;
 emit([scaleX,scaleY],[scaleX+scaleMetres,scaleY],'detail');
 for(const q of [scaleX,scaleX+scaleMetres])emit([q,scaleY-.25],[q,scaleY+.25],'detail');
 return {aspect:w/h,project,lines,levels,guides,transverse:x,focus,scaleMetres,scaleLines:lines.slice(start),scaleLabel:project([scaleX+scaleMetres/2,scaleY+.35])};
}
export function exportTitanicInteriorSVG(lines,settings,selection,kind='perspective',revision='1911'){
 if(!['a','b','c','d','stair','all'].includes(selection)||!['perspective','plan','section'].includes(kind)||!['1911','1912-study'].includes(revision))throw new RangeError('Invalid historical interior export');
 const out=exportSVG(lines,settings),label=revision==='1911'?'1911 shared Olympic/Titanic design':'1912 evidence study (not verified as fitted)';
 const info=settings.sectionInfo;
 const extra=kind==='section'&&info&&Number.isFinite(info.transverse)&&[5,25].includes(info.scaleMetres)&&['full','staircase','dining'].includes(info.focus)?' Cut x='+info.transverse+' m; '+info.focus+'; scale bar '+info.scaleMetres+' m.':'';
 const desc='Titanic World v0.7, '+selection+' '+kind+'; '+label+'; The Shipbuilder Plates III–IV and Figure 76, June 1911; 1912 British inquiry report. C Deck full-length compartment study; D Deck first-class slice; indicative furnishings, stair and nominal/factual central levels, not a verified as-fitted survey.'+extra+' Internet Archive, João Gonçalves collection, Public Domain Mark 1.0.';
 return {...out,svg:out.svg.replace('>\n','>\n<desc>'+desc+'</desc>\n')};
}
