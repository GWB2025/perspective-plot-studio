import {A_DECK_PLAN} from './titanic-a-deck-data.mjs';
import {SURVEY_DECKS,SURVEY_SHEETS,pixelToWorld,surveyElevation} from './titanic-survey.mjs';
import {compileWallPaths,createInterior,buildInteriorScene,canStand} from './interior-geometry.mjs';
import {exportSVG} from './export.mjs';
export {A_DECK_PLAN};
const deck=SURVEY_DECKS.find(d=>d.id==='a');
const calibration={...deck,metresPerPixel:SURVEY_SHEETS[deck.sheet].metresPerPixel};
export const A_DECK_Y=surveyElevation(deck.elevationPixel);
export const EYE_HEIGHT=1.65;
export function aDeckPoint(pixel){
  const [x,,z]=pixelToWorld(pixel,calibration,A_DECK_Y);
  return [x,z];
}
function buildModel(){
  const paths=A_DECK_PLAN.wallPaths.map(p=>({...p,points:p.points.map(aDeckPoint)}));
  const {walls,doors}=compileWallPaths(paths);
  const obstacles=A_DECK_PLAN.obstacles.map(o=>({...o,ring:o.ring.map(aDeckPoint)}));
  const model=createInterior({boundary:deck.outline[0].map(aDeckPoint),walls,obstacles,baseY:A_DECK_Y,railHeight:A_DECK_PLAN.railHeight});
  return {...model,doors,scene:buildInteriorScene(model)};
}
export const A_DECK_MODEL=buildModel();
export const A_DECK_STATIONS=A_DECK_PLAN.stations.map(s=>{
  const position=aDeckPoint(s.pixel),target=aDeckPoint(s.look);
  if(!canStand(A_DECK_MODEL,position))throw new RangeError('Blocked historical viewpoint: '+s.id);
  return {...s,position,yaw:Math.atan2(target[0]-position[0],target[1]-position[1])};
});
export function aDeckCamera(position,yaw,pitch=0){
  if(!canStand(A_DECK_MODEL,position)||![yaw,pitch].every(Number.isFinite))throw new RangeError('Invalid historical camera');
  return {x:position[0],y:A_DECK_Y+EYE_HEIGHT,z:position[1],yaw,pitch};
}
export function stationCamera(id){
  const s=A_DECK_STATIONS.find(s=>s.id===id);
  if(!s)throw new RangeError('Unknown historical viewpoint');
  return aDeckCamera(s.position,s.yaw);
}
// Orthographic plan: positive Z (bow) right, positive X (starboard) down.
// Uniform metric scale on both axes, with a small physical-view margin.
export function planProjection(model,padding=.025){
  const bounds=model.boundary;
  const minX=Math.min(...bounds.map(p=>p[0])),maxX=Math.max(...bounds.map(p=>p[0]));
  const minZ=Math.min(...bounds.map(p=>p[1])),maxZ=Math.max(...bounds.map(p=>p[1]));
  const h=(maxX-minX)*(1+2*padding),w=(maxZ-minZ)*(1+2*padding);
  const cx=(minX+maxX)/2,cz=(minZ+maxZ)/2;
  const project=([x,z])=>({x:2*(z-cz)/w,y:-2*(x-cx)/h});
  return {aspect:w/h,project,lines:model.segments.map(s=>({a:project(s.a),b:project(s.b),kind:s.kind}))};
}
export function exportADeckSVG(lines,settings,kind='perspective'){
  if(!['perspective','plan'].includes(kind))throw new RangeError('Unknown A Deck export');
  const out=exportSVG(lines,settings);
  const description='Titanic World – A Deck '+kind+'; The Shipbuilder Plate III, June 1911 shared Olympic/Titanic design, not verified April 1912 as fitted. Internet Archive, collection of João Gonçalves, Public Domain Mark 1.0. Approximate hand trace, estimated wall heights and door widths, interpreted openings, no vertical stair travel.';
  return {...out,svg:out.svg.replace('>\n','>\n<desc>'+description+'</desc>\n')};
}
