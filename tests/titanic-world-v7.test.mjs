import test from 'node:test';
import assert from 'node:assert/strict';
import {DECKS,getDecks,REGISTRATION,FIG76,STAIR_ROUTES,stationState,stairOptions,enterGrandStair,moveGrandStair,worldCamera,worldScene,planProjection,sectionProjection,exportTitanicInteriorSVG,cDeckPoint,dDeckPoint} from '../src/titanic-world-v7.mjs';
import {canStand,moveObserver,pointInRing} from '../src/interior-geometry.mjs';
import {renderScene} from '../src/projection.mjs';

test('C registration uses multiple controls and reports held-out structural checks',()=>{
 for(const d of ['c','d']){
  const r=REGISTRATION[d];
  assert.ok(r.controls.length>=4);
  assert.ok(r.checks.length>=3);
  assert.ok(r.checkReport.rms>0 && r.checkReport.rms<3);
  assert.ok(r.fit.scale>.13&&r.fit.scale<.16);
  assert.ok(r.checks.every(c=>!r.controls.some(f=>f.name===c.name)));
 }
 assert.ok(REGISTRATION.c.checkReport.rms<=REGISTRATION.c.previousCheckReport.rms);
});
test('C Deck has bow-to-stern outline, marked wells, library and aft rooms',()=>{
 const c=DECKS.c;
 assert.ok(Math.max(...c.model.boundary.map(p=>p[1]))-Math.min(...c.model.boundary.map(p=>p[1]))>250);
 for(const id of ['aft-well','forward-well','library','third-smoke','third-general','cabin','stairfoot-c']){
  const s=stationState('c',id);assert.ok(canStand(c.model,s.position),id);
 }
 assert.ok(!canStand(c.model,cDeckPoint([1750,412])),'crew hatches and equipment unavailable');
 assert.ok(!canStand(c.model,cDeckPoint([90,420])),'stern steering gear unavailable');
 assert.ok(!canStand(c.model,cDeckPoint([1590,410])),'forward bunker hatch blocked');
});
test('C corridor extends across former model boundary and through second class library door',()=>{
 const model=DECKS.c.model;
 for(const [u,v,y] of [[950,1050,360],[640,710,360]]){
  const p=cDeckPoint([u,y]),q=cDeckPoint([v,y]);assert.ok(canStand(model,p));
  const end=moveObserver(model,p,q.map((x,i)=>x-p[i]));
  assert.ok(Math.hypot(...end.map((x,i)=>x-q[i]))<1e-5);
 }
 const p=cDeckPoint([515,350]),q=cDeckPoint([515,372]);
 assert.ok(canStand(model,p));assert.ok(canStand(model,q));
 assert.ok(Math.hypot(...moveObserver(model,p,q.map((x,i)=>x-p[i])).map((x,i)=>x-q[i]))<1e-5);
});
test('D Deck reception, dining room and stair landings are navigable in either study',()=>{
 for(const rev of ['1911','1912-study']){
  const d=getDecks(rev).d;
  for(const s of d.stations)assert.ok(canStand(d.model,s.position),s.id);
  assert.ok(d.stations.some(s=>s.id==='dining'));assert.ok(d.stations.some(s=>s.id==='reception'));
  assert.ok(d.model.obstacles.filter(o=>o.kind==='furniture').length>=12);
  assert.ok(d.model.obstacles.some(o=>o.kind==='column'));
  const p=dDeckPoint([1164,604]),q=dDeckPoint([1136,604]);
  assert.ok(canStand(d.model,p));assert.ok(canStand(d.model,q));
  assert.ok(Math.hypot(...moveObserver(d.model,p,q.map((x,i)=>x-p[i])).map((x,i)=>x-q[i]))<1e-5);
  const table=d.model.obstacles.find(o=>o.id==='d-table-0');
  const centre=table.ring.reduce((p,q)=>p.map((v,i)=>v+q[i]/table.ring.length),[0,0]);
  assert.ok(!canStand(d.model,centre));
 }
 assert.ok(Math.abs(DECKS.c.model.baseY-DECKS.d.model.baseY-10.5*.3048)<1e-9);
});
test('C to D staircase is reversible; C retains B branches',()=>{
 const c=stationState('c','stairfoot-c');
 assert.equal(stairOptions(c).length,3);
 let s=enterGrandStair(c,'cd');assert.ok(s);
 s=moveGrandStair(s,STAIR_ROUTES.cd.stair.length/2);
 assert.equal(s.kind,'stair');assert.ok(worldCamera(s).y<DECKS.c.model.baseY+1.65);
 s=moveGrandStair(s,100);assert.equal(s.deck,'d');assert.equal(s.stationId,'stairfoot-d');
 assert.ok(canStand(DECKS.d.model,s.position));
 s=enterGrandStair(s,'cd');assert.equal(s.direction,-1);
 s=moveGrandStair(s,-100);assert.deepEqual(s.position,c.position);
 for(const name of ['bc-port','bc-starboard']){
  const r=STAIR_ROUTES[name],b=stationState('b',r.top.id),end=moveGrandStair(enterGrandStair(b,name),100);
  assert.deepEqual(end.position,c.position);
 }
});
test('metric full C plan and four-level sections export without aspect distortion',()=>{
 for(const id of ['c','d']){
  const p=planProjection(DECKS[id].model);
  const o=p.project([0,0]),x=p.project([1,0]),z=p.project([0,1]);
  assert.ok(Math.abs(Math.abs(x.y-o.y)-Math.abs(z.x-o.x)*p.aspect)<1e-9);
  assert.ok(p.aspect<=8);
  assert.ok(exportTitanicInteriorSVG(p.lines,{aspect:p.aspect},id,'plan').segments>10);
 }
 for(const focus of ['full','staircase','dining']){
  const p=sectionProjection(0,'1911',focus);
  assert.equal(p.levels.length,4);
  assert.ok(p.lines.every(l=>[l.a,l.b].every(q=>Math.abs(q.x)<=1+1e-9&&Math.abs(q.y)<=1+1e-9)));
  const out=exportTitanicInteriorSVG(p.lines,{aspect:p.aspect},'all','section');
  assert.ok(out.segments>10);assert.match(out.svg,/v0.7/);
 }
});
test('new spaces render finite, nonduplicate linework',()=>{
 for(const [d,id] of [['c','library'],['c','forward-well'],['d','reception'],['d','dining'],['d','cabin']]){
  const s=stationState(d,id),mesh=worldScene(s);
  const keys=mesh.edges.map(e=>[e.a,e.b].map(p=>p.map(v=>v.toFixed(6)).join(',')).sort().join('|'));
  assert.equal(new Set(keys).size,keys.length);
  assert.ok(renderScene(mesh,worldCamera(s),{aspect:1.6,far:300}).length>10);
 }
});

test('Figure 76 registers distinct room features and provides sampled real table locations',()=>{
 assert.equal(FIG76.sourceId,'SB1911');
 assert.equal(FIG76.pdfPage,264);
 assert.ok(FIG76.checkReport.rms<5); // pixels on Plate IV, not metres
 assert.ok(FIG76.tables.length>=15);
 for(const t of FIG76.tables){
  const o=DECKS.d.model.obstacles.find(o=>o.id===t.id);
  assert.ok(o,t.id);assert.equal(o.source,'SB1911-F76');
  const midpoint=o.ring.reduce((p,q)=>p.map((v,i)=>v+q[i]/o.ring.length),[0,0]);
  assert.ok(Math.hypot(...midpoint.map((v,i)=>v-dDeckPoint(FIG76.fit.map(t.centre))[i]))<1e-7);
 }
 assert.ok(DECKS.d.model.doors.some(d=>d.evidence==='drawn'&&d.description.includes('Figure 76')));
});

test('sampled D furnishings do not overlap another fixture, wall or column',()=>{
 const d=DECKS.d.model;
 for(const f of d.obstacles.filter(o=>o.kind==='furniture')){
  for(const o of d.obstacles){
   if(o===f)continue;
   assert.ok(!f.ring.some(p=>pointInRing(p,o.ring))&&!o.ring.some(p=>pointInRing(p,f.ring)),f.id+' overlaps '+o.id);
  }
  for(const w of d.walls)for(let i=0;i<=60;i++){
   const p=w.a.map((v,k)=>v+(w.b[k]-v)*i/60);
   assert.ok(!pointInRing(p,f.ring),f.id+' overlaps '+w.id);
  }
 }
});
