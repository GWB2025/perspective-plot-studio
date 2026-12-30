import test from 'node:test';
import assert from 'node:assert/strict';
import {canStand,moveObserver} from '../src/interior-geometry.mjs';
import {DECKS,getDecks,STUDY,STAIR_ROUTES,stairOptions,stationState,enterGrandStair,moveGrandStair,worldCamera,worldScene,sectionProjection,exportTitanicInteriorSVG} from '../src/titanic-world-v6.mjs';
import {renderScene} from '../src/projection.mjs';
test('registered C Deck stations and cabin are navigable; furniture is solid',()=>{
 const c=DECKS.c; assert.ok(c.stations.length>=5);
 assert.ok(c.model.baseY<DECKS.b.model.baseY);
 for(const s of c.stations) assert.ok(canStand(c.model,s.position),s.id);
 const bed=c.model.obstacles.find(o=>o.kind==='furniture');
 assert.ok(bed);const center=bed.ring.reduce((p,q)=>p.map((v,i)=>v+q[i]/4),[0,0]);
 assert.ok(!canStand(c.model,center));
 const s=stationState('c','cabin'),d=center.map((v,i)=>v-s.position[i]);
 const stop=moveObserver(c.model,s.position,d);assert.ok(canStand(c.model,stop));assert.notDeepEqual(stop,center);
});
test('B–C fork is reversible and both routes arrive at the same C landing',()=>{
 const c=stationState('c','stairfoot-c');
 assert.equal(stairOptions(c).length,2);
 for(const [id,b] of [['bc-port','stairfoot-port'],['bc-starboard','stairfoot']]){
  const top=stationState('b',b),route=STAIR_ROUTES[id];
  assert.ok(stairOptions(top).some(r=>r.id===id));
  let s=enterGrandStair(top,id);assert.equal(s.direction,1);
  s=moveGrandStair(s,route.stair.length*.5);
  assert.equal(s.kind,'stair');assert.ok(worldCamera(s).y<DECKS.b.model.baseY+1.65);
  s=moveGrandStair(s,100);assert.equal(s.deck,'c');assert.deepEqual(s.position,c.position);
  s=enterGrandStair(c,id);assert.equal(s.direction,-1);
  s=moveGrandStair(s,-100);assert.deepEqual(s.position,top.position);
 }
 assert.deepEqual(STAIR_ROUTES['bc-port'].stair.points.slice(-2),STAIR_ROUTES['bc-starboard'].stair.points.slice(-2));
});
test('historical study is separated and uses reported 192-foot weather screen',()=>{
 const revised=getDecks('1912-study');assert.notEqual(revised.b.model,DECKS.b.model);
 assert.equal(STUDY.screenLength,192*.3048);
 for(const s of revised.b.stations)assert.ok(canStand(revised.b.model,s.position),s.id);
 assert.ok(DECKS.b.stations.some(s=>s.id==='forward-promenade'));
 assert.ok(!revised.b.stations.some(s=>s.id==='forward-promenade'));
 assert.ok(revised.b.model.obstacles.some(o=>o.kind==='study'));
 assert.ok(STUDY.aScreens.every(s=>Math.abs(Math.hypot(...s.a.map((v,i)=>v-s.b[i]))-STUDY.screenLength)<1e-8));
});
test('section cut is metric, responsive to plane and exports plot-ready paths',()=>{
 const a=sectionProjection(0),b=sectionProjection(8);
 assert.equal(a.levels.length,3);assert.notDeepEqual(a.lines,b.lines);
 const detail=sectionProjection(0,'1911','staircase');assert.ok(detail.aspect<a.aspect);assert.ok(detail.lines.every(l=>[l.a,l.b].every(p=>Math.abs(p.x)<=1+1e-9&&Math.abs(p.y)<=1+1e-9)));
 assert.ok(a.aspect<=8);
 assert.ok(a.lines.every(l=>[l.a,l.b].every(p=>Math.abs(p.x)<=1+1e-9&&Math.abs(p.y)<=1+1e-9)));
 const out=exportTitanicInteriorSVG(a.lines,{aspect:a.aspect},'all','section','1912-study');
 assert.ok(out.segments>5);assert.match(out.svg,/1912 evidence study/);
});
test('all three deck scenes render and stair mesh is not duplicated',()=>{
 for(const [d,deck] of Object.entries(DECKS)){
  const state=stationState(d,deck.stations[0].id);
  const scene=worldScene(state);
  const edgeKey=e=>[e.a,e.b].map(p=>p.map(v=>v.toFixed(6)).join(',')).sort().join('|');
  assert.equal(new Set(scene.edges.map(edgeKey)).size,scene.edges.length);
  assert.ok(renderScene(scene,worldCamera(state),{aspect:1.6,far:300}).length>0);
 }
});
