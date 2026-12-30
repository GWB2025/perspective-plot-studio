import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {A_DECK_PLAN,A_DECK_MODEL,A_DECK_STATIONS,aDeckPoint,aDeckCamera,stationCamera,exportADeckSVG,planProjection} from '../src/titanic-a-deck.mjs';
import {canStand,moveObserver,distanceToSegment,OBSERVER_RADIUS,pointInRing} from '../src/interior-geometry.mjs';
import {SURVEY_DECKS,SURVEY_SHEETS,surveyElevation} from '../src/titanic-survey.mjs';
import {renderScene} from '../src/projection.mjs';

const close=(a,b,tol=1e-5)=>assert.ok(Math.abs(a-b)<tol,`${a} != ${b}`);
test('A Deck derives from acquired Plate III, geometry is registered to the v0.3 survey',()=>{
 const cat=JSON.parse(readFileSync(new URL('../reference/titanic/catalogue.json',import.meta.url)));
 const s=cat.sources.find(s=>s.id===A_DECK_PLAN.sourceId);
 assert.equal(s.status,'acquired');assert.equal(s.publicGeometry,true);
 assert.ok(s.sheets.some(p=>p.id===A_DECK_PLAN.plate&&p.pdfPage===A_DECK_PLAN.pdfPage));
 const deck=SURVEY_DECKS.find(d=>d.id==='a');
 assert.equal(A_DECK_MODEL.baseY,surveyElevation(deck.elevationPixel));
 assert.deepEqual(A_DECK_MODEL.boundary,deck.outline[0].map(aDeckPoint));
 assert.ok(A_DECK_MODEL.segments.length>150);
 assert.ok(A_DECK_MODEL.doors.length>=20);
 assert.ok(A_DECK_MODEL.doors.every(d=>['drawn','inferred'].includes(d.evidence)));
});
test('all marked viewpoints have clearance, finite camera coordinates, and produce visible hidden-line views',()=>{
 assert.ok(A_DECK_STATIONS.length>=8);
 for(const s of A_DECK_STATIONS){
  assert.ok(canStand(A_DECK_MODEL,s.position),s.id);
  const c=stationCamera(s.id);
  assert.ok(Object.values(c).every(Number.isFinite));
  close(c.y,A_DECK_MODEL.baseY+1.65);
  const lines=renderScene(A_DECK_MODEL.scene,c,{fov:65,aspect:1.6,far:180});
  assert.ok(lines.length>3,s.id);
 }
 assert.throws(()=>stationCamera('invalid'));
});
test('obstructions are non-navigable, observer cannot leave the deck from any station',()=>{
 for(const p of A_DECK_MODEL.obstacles){
  const centre=p.ring.reduce((v,q)=>[v[0]+q[0]/p.ring.length,v[1]+q[1]/p.ring.length],[0,0]);
  assert.equal(canStand(A_DECK_MODEL,centre),false,p.id);
 }
 for(const s of A_DECK_STATIONS)for(const d of [[200,0],[-200,0],[0,200],[0,-200],[150,150]]){
  const p=moveObserver(A_DECK_MODEL,s.position,d);
  assert.ok(canStand(A_DECK_MODEL,p),s.id);
  assert.ok(pointInRing(p,A_DECK_MODEL.boundary),s.id);
 }
});
test('walk documented cross-deck routes through doors and promenade, without teleporting',()=>{
 // Waypoints in source pixels; only short corners are approximated.
 const routes=[
  [[738,801],[738,827],[733,838],[710,838],[615,838]],
  [[1239,801],[1239,831],[1223,840],[1223,903],[1170,903],[1090,903],[1048,903],[1000,903]],
  [[1090,903],[1090,889],[1090,835]]
 ];
 for(const pixels of routes){
  let p=aDeckPoint(pixels[0]);assert.ok(canStand(A_DECK_MODEL,p),'start '+pixels[0]);
  for(const q0 of pixels.slice(1)){
   const q=aDeckPoint(q0);
   assert.ok(canStand(A_DECK_MODEL,q),'target '+q0);
   p=moveObserver(A_DECK_MODEL,p,[q[0]-p[0],q[1]-p[1]]);
   assert.ok(Math.hypot(p[0]-q[0],p[1]-q[1])<.04,'waypoint '+q0+' not reached');
  }
 }
});
test('orthographic plan export preserves metre aspect and perspective SVG carries provenance',()=>{
 const plan=planProjection(A_DECK_MODEL);
 assert.ok(plan.aspect>4&&plan.aspect<8);assert.ok(plan.lines.length>100);
 for(const l of plan.lines)for(const p of [l.a,l.b])assert.ok(Math.abs(p.x)<=1&&Math.abs(p.y)<=1);
 const svg=exportADeckSVG(plan.lines,{paper:'A4',orientation:'landscape',aspect:plan.aspect},'plan');
 assert.match(svg.svg,/width="297mm" height="210mm"/);assert.match(svg.svg,/<desc>.*Plate III.*1911.*not.*1912/);
 assert.ok(svg.segments>100);
 assert.throws(()=>exportADeckSVG([],{},'invalid'));
});
