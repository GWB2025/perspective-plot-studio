import {A_DECK_MODEL,A_DECK_STATIONS,A_DECK_Y,EYE_HEIGHT,aDeckPoint} from './titanic-a-deck.mjs';
import {B_DECK_PLAN} from './titanic-b-deck-data.mjs';
import {SURVEY_DECKS,surveyElevation} from './titanic-survey.mjs';
import {fitSimilarity,registrationResiduals} from './registration.mjs';
import {compileWallPaths,createInterior,buildInteriorScene,canStand} from './interior-geometry.mjs';
import {windowScreen,wallPanelling,doorLintels,columnScene} from './architectural-detail.mjs';
import {exportSVG} from './export.mjs';
import {makeStaircase,stairPosition,advanceStair,stairScene} from './staircase.mjs';
export {B_DECK_PLAN};
const target=p=>aDeckPoint(p).reverse();
const control=(name,source,aPixel)=>({name,source,target:target(aPixel)});
// Two common forward/aft staircase aft ends: local registration only.
// They are not surveyed control points; independent features should be checked.
const bControls=[control('aft staircase',[752,178],[743,876]),control('forward staircase',[1241,178],[1240,876])];
export const B_REGISTRATION=fitSimilarity(bControls);
export const B_DECK_Y=surveyElevation(SURVEY_DECKS.find(d=>d.id==='b').elevationPixel);
export const bDeckPoint=p=>B_REGISTRATION.map(p).reverse();
const bBoundary=SURVEY_DECKS.find(d=>d.id==='b').outline[1].map(bDeckPoint);
const bPath=B_DECK_PLAN.wallPaths.map(p=>({...p,points:p.points.map(bDeckPoint)}));
const bCompiled=compileWallPaths(bPath);
const bObstacles=B_DECK_PLAN.obstacles.map(o=>({...o,ring:o.ring.map(bDeckPoint)}));
const bModel=createInterior({boundary:bBoundary,walls:bCompiled.walls,obstacles:bObstacles,baseY:B_DECK_Y,railHeight:B_DECK_PLAN.railHeight});
export const B_DECK_MODEL={...bModel,doors:bCompiled.doors,scene:buildInteriorScene(bModel)};
export const B_DECK_STATIONS=B_DECK_PLAN.stations.map(s=>{
 const position=bDeckPoint(s.pixel),look=bDeckPoint(s.look);
 if(!canStand(B_DECK_MODEL,position))throw new RangeError('Blocked B Deck viewpoint: '+s.id);
 return {...s,position,yaw:Math.atan2(look[0]-position[0],look[1]-position[1])};
});

// NARA 5722336, drawing labelled S.S. Titanic; archive date 1912,
// scan metadata c.1910. Coordinates refer to a 2650 × 2296 pixel resize.
// Only factual control locations and residuals cross into this comparison;
// the published walkable geometry continues to use the 1911 Shipbuilder.
// Fit the aft/forward staircase extrema; check non-fit perimeter points.
function archival(deck,controls,checks){
 const fit=fitSimilarity(controls);
 return {deck,sourceId:'NARA5722336',controls,fit,checks:registrationResiduals(fit,checks)};
}
const bCheck=(name,source,bPixel)=>({name,source,target:bDeckPoint(bPixel).reverse()});
export const ARCHIVAL_COMPARISON={
 a:archival('a',[control('aft staircase',[1036,1296],[743,876]),control('forward staircase',[1614,1300],[1240,876])],
  [control('aft deck end',[600,1295],[384,879]),control('forward deck end',[1958,1308],[1528,874]),
   control('forward port edge',[1958,1190],[1528,778]),control('forward starboard edge',[1958,1410],[1528,970])]),
 b:archival('b',[control('aft staircase',[1036,1617],[743,876]),control('forward staircase',[1614,1618],[1240,876])],
  [bCheck('forward port edge',[1985,1506],[1551,80]),bCheck('forward starboard edge',[1985,1730],[1550,268]),
   bCheck('aft port step',[640,1501],[408,92]),bCheck('aft starboard step',[640,1715],[410,279])])
};
const endpoint=(deck,id,name,position,look)=>({deck,id,name,position,yaw:Math.atan2(look[0]-position[0],look[1]-position[1])});
const top=aDeckPoint([1235,876]);
const bottom=bDeckPoint([1236,190]);
export const STAIR_ENDPOINTS={
 a:endpoint('a','stairhead','Grand Staircase · A landing',top,aDeckPoint([1254,876])),
 b:endpoint('b','stairfoot','Grand Staircase · B landing',bottom,bDeckPoint([1255,190]))
};
const x=top[0],z=top[1],mid=(A_DECK_Y+B_DECK_Y)/2;
export const GRAND_STAIR=makeStaircase({points:[[x,A_DECK_Y,z],[x,mid,z+3.7],[bottom[0],mid,z+3.7],[bottom[0],B_DECK_Y,bottom[1]]],width:1.35,riserTarget:.17});
for(const [id,s] of Object.entries(STAIR_ENDPOINTS)){
 if(!canStand(id==='a'?A_DECK_MODEL:B_DECK_MODEL,s.position))throw new RangeError('Invalid staircase landing: '+id);
}
export const DECKS={
 a:{id:'a',name:'A Deck',model:A_DECK_MODEL,stations:[...A_DECK_STATIONS,STAIR_ENDPOINTS.a],plate:'III'},
 b:{id:'b',name:'B Deck · central bridge',model:B_DECK_MODEL,stations:[...B_DECK_STATIONS,STAIR_ENDPOINTS.b],plate:'IV'}
};
const stairMesh=stairScene(GRAND_STAIR);
// Factual comparison markers only, not navigable or export geometry. The
// original archival scan is neither bundled nor redistributed.
const comparePoint=(deck,p)=>ARCHIVAL_COMPARISON[deck].fit.map(p).reverse();
export const COMPARISON_MARKS={
 a:[{name:'Forward screen with windows',a:comparePoint('a',[1400,1180]),b:comparePoint('a',[1858,1184])},{name:'Forward screen with windows',a:comparePoint('a',[1400,1410]),b:comparePoint('a',[1858,1410])}],
 b:[{name:'Private promenade range',a:comparePoint('b',[1460,1510]),b:comparePoint('b',[1570,1510])},{name:'Private promenade range',a:comparePoint('b',[1460,1717]),b:comparePoint('b',[1570,1717])}]
};
const concat=(...scenes)=>({faces:scenes.flatMap(s=>s.faces),edges:scenes.flatMap(s=>s.edges)});
// Keep the old stair/lift ring for free walking collision, but replace its
// rendered placeholder with the staircase and a separate lift bank.
function deckStructure(deck){
 const d=DECKS[deck].model;
 let segments=d.segments.filter(s=>!s.id.startsWith('grand-stair-lifts:'));
 const screens=[];
 if(deck==='b'){
  // Plate IV labels the promenade screen/large windows. The bay count,
  // sill and head heights here are estimates, not measured window schedules.
  const replacement=[];
  for(const s of segments){
   if(!['perimeter:0','perimeter:2'].includes(s.id)){replacement.push(s);continue;}
   const lerp=t=>s.a.map((v,i)=>v+(s.b[i]-v)*t);
   const fractions=s.id==='perimeter:0'?[(700-408)/(1551-408),(1485-408)/(1551-408)]:[(1550-1485)/(1550-410),(1550-700)/(1550-410)];
   const a=lerp(fractions[0]),b=lerp(fractions[1]);
   replacement.push({...s,b:a},{...s,a:b});
   screens.push(windowScreen({a,b,baseY:d.baseY,bays:40}));
  }
  segments=replacement;
 }
 const base=buildInteriorScene({...d,segments});
 const p=deck==='a'?aDeckPoint:bDeckPoint;
 const l=1270,r=deck==='a'?1290:1294,lo=deck==='a'?855:155,hi=deck==='a'?898:200;
 const ring=[[l,lo],[r,lo],[r,hi],[l,hi]].map(p),y=d.baseY;
 const liftSegments=ring.map((a,i)=>({a,b:ring[(i+1)%4],height:2.65,kind:'lift'}));
 const publicWalls=deck==='a'?d.walls.filter(s=>/^(smoking-|lounge-|reading-)/.test(s.id)):d.walls.filter(s=>/^(restaurant-|smoking-)/.test(s.id));
 const columns=[columnScene([x-.96,z+3.1],y,2.65),columnScene([bottom[0]+.96,z+3.1],y,2.65)];
 return {base:concat(base,buildInteriorScene({baseY:y,segments:liftSegments}),...screens,...columns,doorLintels(d.doors,y)),panels:wallPanelling(publicWalls,y),hatched:wallPanelling(publicWalls,y,{hatch:true})};
}
const structure={a:deckStructure('a'),b:deckStructure('b')};
// Local opaque landing floors around the interpreted stair opening. No
// whole-deck floor/ceiling has been invented. The surfaces carry no plotted
// perimeter edges beyond the explicit stair-opening rim.
const floor=(xmin,xmax,zmin,zmax,y)=>({vertices:[[xmin,y,zmin],[xmax,y,zmin],[xmax,y,zmax],[xmin,y,zmax]],kind:'landing floor'});
const minX=x-.95,maxX=bottom[0]+.95,minZ=z,maxZ=z+4.4;
const landingFloors={faces:[
 floor(-5,minX,z-4,z+9,A_DECK_Y),floor(maxX,5,z-4,z+9,A_DECK_Y),
 floor(minX,maxX,z-4,minZ,A_DECK_Y),floor(minX,maxX,maxZ,z+9,A_DECK_Y),
 floor(-5,5,z-4,z+9,B_DECK_Y)],edges:[]};

export function stationState(deck,id){
 const d=DECKS[deck],s=d?.stations.find(s=>s.id===id);
 if(!s)throw new RangeError('Unknown deck viewpoint');
 return {kind:'deck',deck,position:s.position.slice(),yaw:s.yaw,pitch:0};
}
export function canEnterGrandStair(state){
 if(state.kind!=='deck'||!DECKS[state.deck])return false;
 const s=STAIR_ENDPOINTS[state.deck];
 return Math.hypot(state.position[0]-s.position[0],state.position[1]-s.position[1])<=.35;
}
export function enterGrandStair(state){
 if(!canEnterGrandStair(state))return null;
 const distance=state.deck==='a'?0:GRAND_STAIR.length,direction=state.deck==='a'?1:-1;
 const p=stairPosition(GRAND_STAIR,distance);
 return {kind:'stair',distance,direction,yaw:p.yaw+(direction<0?Math.PI:0),pitch:direction>0?-.5:.15};
}
export function moveGrandStair(state,delta){
 if(state.kind!=='stair')throw new RangeError('Not on staircase');
 if(!delta)return state;
 const p=advanceStair(GRAND_STAIR,state.distance,delta);
 if(p.endpoint){
  const deck=p.endpoint==='top'?'a':'b';
  const landing=stationState(deck,STAIR_ENDPOINTS[deck].id);
  return {...landing,yaw:p.yaw+(delta<0?Math.PI:0)};
 }
 const previous=stairPosition(GRAND_STAIR,state.distance);
 return {...state,distance:p.distance,yaw:state.yaw+p.yaw-previous.yaw};
}
export function worldCamera(state){
 if(state.kind==='stair'){
  const p=stairPosition(GRAND_STAIR,state.distance).feet;
  return {x:p[0],y:p[1]+EYE_HEIGHT,z:p[2],yaw:state.yaw,pitch:state.pitch};
 }
 return {x:state.position[0],y:DECKS[state.deck].model.baseY+EYE_HEIGHT,z:state.position[1],yaw:state.yaw,pitch:state.pitch};
}
export function worldScene(state,{hatch=false,detail=true}={}){
 const ds=id=>concat(structure[id].base,...(detail?[hatch?structure[id].hatched:structure[id].panels]:[]));
 return state.kind==='stair'?concat(ds('a'),ds('b'),stairMesh,landingFloors):concat(ds(state.deck),stairMesh,landingFloors);
}
export function exportTitanicInteriorSVG(lines,settings,selection,kind='perspective'){
 if(!['a','b','stair'].includes(selection)||!['perspective','plan'].includes(kind)||(selection==='stair'&&kind==='plan'))throw new RangeError('Invalid historical interior export');
 const out=exportSVG(lines,settings);
 const plate=selection==='a'?'III':selection==='b'?'IV':'III and IV';
 const label=selection==='stair'?'A–B Grand Staircase':selection.toUpperCase()+' Deck';
 const desc='Titanic World v0.5: '+label+' '+kind+'; The Shipbuilder Plate '+plate+', June 1911, shared Olympic/Titanic design; nominal geometry, interpreted door/window details and staircase, not verified 1912 as fitted. Internet Archive, João Gonçalves collection, Public Domain Mark 1.0.';
 return {...out,svg:out.svg.replace('>\n','>\n<desc>'+desc+'</desc>\n')};
}
