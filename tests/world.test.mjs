import test from 'node:test';
import assert from 'node:assert/strict';
import {validateWorld,buildScene,findSupport,movePlayer,initialPlayer,reachableCells} from '../src/world.mjs';
import {WORLDS} from '../src/worlds.mjs';
const base={name:'Test',cellSize:2,zones:{A:{floor:0,ceiling:2.8},B:{floor:.15,ceiling:3.4},C:{floor:1,ceiling:3.4}},rows:['#####','#ABA#','#AAA#','#####'],start:{x:3,z:3,yaw:0}};
const original=()=>structuredClone(base);

test('validates original world and rejects malformed dimensions and unknown zones',()=>{
  assert.equal(validateWorld(original()).width,5);
  for(const modify of [w=>w.rows[1]='#AA#',w=>w.rows[1]='#AXA#',w=>w.zones.A.ceiling=0,w=>w.start.x=0,w=>w.cellSize=NaN,w=>w.name='']){
    const w=original();modify(w);assert.throws(()=>validateWorld(w));
  }
});
test('rejects unrelated legacy map formats',()=>assert.throws(()=>validateWorld({sectors:[],lines:[],nodes:[]})));
test('starting player has valid floor and eye height',()=>{
  const w=validateWorld(original()),p=initialPlayer(w);
  assert.equal(p.floor,0);assert.ok(p.y>1.5 && p.y<1.8);
});
test('disc collision stops player before outer wall with long displacement',()=>{
  const w=validateWorld(original()),p=initialPlayer(w);
  const next=movePlayer(w,p,-20,0);
  assert.ok(next.x>=2+.219 && next.x<2.5);
});
test('diagonal movement slides along a wall',()=>{
  const w=validateWorld(original()),p=initialPlayer(w);
  const next=movePlayer(w,p,-2,2);
  assert.ok(next.x>=2+.219 && next.z>4);
});
test('climbs shallow step and stops at excessive step',()=>{
  const w=validateWorld(original()),p=initialPlayer(w);
  assert.equal(movePlayer(w,p,2,0).floor,.15);
  const steep=original();steep.rows[1]='#ACA#';
  const s=validateWorld(steep);
  assert.ok(movePlayer(s,initialPlayer(s),2,0).x<4);
});
test('headroom measured across overlapping cells',()=>{
  const w=original();w.zones.B.ceiling=1.8;w.zones.B.floor=0;
  const v=validateWorld(w);
  assert.equal(findSupport(v,4.02,3,.22,1.85),null);
});
test('coplanar tessellation edges are removed',()=>{
  const w=validateWorld({name:'Rect',cellSize:2,zones:{A:{floor:0,ceiling:3}},rows:['####','#AA#','####'],start:{x:3,z:3,yaw:0}});
  const scene=buildScene(w);
  assert.equal(scene.edges.length,12,'rectangular room should have 12 feature edges');
  for(const e of scene.edges)assert.ok(e.a.every(Number.isFinite)&&e.b.every(Number.isFinite));
});
test('floor and ceiling transitions produce vertical riser faces',()=>{
  const scene=buildScene(validateWorld(original()));
  assert.ok(scene.faces.some(f=>f.kind==='riser'));
  assert.ok(scene.faces.some(f=>f.kind==='lintel'));
});
test('all original example cells are reachable and geometry finite',()=>{
  for(const spec of WORLDS){
    const w=validateWorld(spec),scene=buildScene(w);
    assert.equal(reachableCells(w).size,w.cellCount,`${w.name} is not fully reachable`);
    assert.ok(scene.edges.length>12 && scene.faces.length>20);
  }
});
