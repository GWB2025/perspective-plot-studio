import test from 'node:test';
import assert from 'node:assert/strict';
import {A_DECK_MODEL} from '../src/titanic-a-deck.mjs';
import {B_DECK_MODEL,B_DECK_STATIONS,B_DECK_PLAN,B_REGISTRATION,ARCHIVAL_COMPARISON,GRAND_STAIR,STAIR_ENDPOINTS,DECKS,stationState,enterGrandStair,moveGrandStair,worldCamera,worldScene,bDeckPoint,exportTitanicInteriorSVG} from '../src/titanic-decks.mjs';
import {canStand,moveObserver} from '../src/interior-geometry.mjs';
import {renderScene} from '../src/projection.mjs';

test('B Deck is registered with common staircase controls and independent source checks',()=>{
 assert.equal(B_DECK_PLAN.plate,'IV');
 assert.equal(B_DECK_PLAN.sourceId,'SB1911');
 assert.ok(B_REGISTRATION.rms<.001);
 assert.ok(B_REGISTRATION.scale>.13&&B_REGISTRATION.scale<.16);
 assert.ok(ARCHIVAL_COMPARISON.a.checks.rms<6);
 assert.ok(ARCHIVAL_COMPARISON.b.checks.rms<6);
 assert.ok(B_DECK_MODEL.baseY<A_DECK_MODEL.baseY);
 assert.equal(B_DECK_MODEL.boundary.length,8);
 assert.ok(B_DECK_MODEL.walls.length>25);
 for(const s of B_DECK_STATIONS){
  assert.ok(canStand(B_DECK_MODEL,s.position),s.id);
  const p=moveObserver(B_DECK_MODEL,s.position,[300,0]);
  assert.ok(canStand(B_DECK_MODEL,p));
 }
});
test('source-traced B Deck viewpoints project; two deck endpoints are on the same connected staircase',()=>{
 for(const [id,deck] of Object.entries(DECKS)){
  const s=STAIR_ENDPOINTS[id];
  assert.ok(canStand(deck.model,s.position),id);
  const state=stationState(id,s.id);
  const camera=worldCamera(state);
  assert.ok(renderScene(worldScene(state),camera,{far:300}).length>0);
 }
 const [a,b]=GRAND_STAIR.points;
 assert.equal(a[1],A_DECK_MODEL.baseY);
 assert.ok(b[1]<a[1]);
 assert.equal(GRAND_STAIR.points.at(-1)[1],B_DECK_MODEL.baseY);
});
test('physical staircase traversal requires proximity and preserves position and elevation through reversal',()=>{
 const remote=stationState('a','smoking');
 assert.equal(enterGrandStair(remote),null);
 let state=stationState('a',STAIR_ENDPOINTS.a.id);
 state=enterGrandStair(state);
 assert.equal(state.kind,'stair');
 let prior=worldCamera(state).y;
 for(let i=0;i<4;i++){
  state=moveGrandStair(state,.4);
  assert.ok(worldCamera(state).y<=prior+1e-9);
  prior=worldCamera(state).y;
 }
 const reversed=moveGrandStair(state,-.3);
 assert.ok(worldCamera(reversed).y>prior);
 let count=0;
 while(state.kind==='stair'&&count++<100)state=moveGrandStair(state,.15);
 assert.equal(state.deck,'b');
 assert.deepEqual(state.position,STAIR_ENDPOINTS.b.position);
 assert.ok(canStand(B_DECK_MODEL,state.position));
 const back=enterGrandStair(state);
 assert.equal(back.kind,'stair');
 const top=moveGrandStair(back,-100);
 assert.equal(top.deck,'a');
 assert.deepEqual(top.position,STAIR_ENDPOINTS.a.position);
});

test('B Deck walks from second-class smoking room, forward entrance and cabin passage to the promenades',()=>{
 for(const route of [[[485,181],[510,181],[510,238],[510,254]],[[1224,176],[1224,144],[1236,132],[1236,104],[1400,96]],[[1224,176],[1224,154.5],[1205,154.5],[1100,154.5],[980,154.5]]]){
  let p=bDeckPoint(route[0]);
  for(const pixel of route.slice(1)){
   const q=bDeckPoint(pixel);
   assert.ok(canStand(B_DECK_MODEL,q));
   p=moveObserver(B_DECK_MODEL,p,[q[0]-p[0],q[1]-p[1]]);
   assert.ok(Math.hypot(p[0]-q[0],p[1]-q[1])<.01);
  }
 }
});
test('decorated staircase and B Deck exports retain source labels and stroke groups',()=>{
 const b=stationState('b','restaurant'),scene=worldScene(b,{hatch:true});
 assert.ok(scene.edges.some(e=>e.style==='hatch'));
 const lines=renderScene(scene,worldCamera(b),{fov:65,aspect:1.6,far:300});
 const out=exportTitanicInteriorSVG(lines,{paper:'A4',aspect:1.6,strokeStyles:{structure:.46,detail:.36,hatch:.25}},'b');
 assert.match(out.svg,/<desc>.*Plate IV.*not verified 1912/);
 assert.ok(out.segments>15);
 assert.throws(()=>exportTitanicInteriorSVG([],{},'stair','plan'));
});
