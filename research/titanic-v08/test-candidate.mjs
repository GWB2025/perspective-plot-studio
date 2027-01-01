// Test-first browser-language migration contract; no published module imports it.
import test from 'node:test';
import assert from 'node:assert/strict';
import {DATA} from './candidate-data.mjs';
import {makeRegistration, createAdapter} from './candidate-registration.mjs';

const near=(a,b,t=1e-8)=>assert.ok(Math.hypot(...a.map((v,i)=>v-b[i]))<t,
  JSON.stringify({a,b}));

test('candidate maps and inverses round trip in [Z,X] metres',()=>{
  for(const d of 'abcd'){
    const t=makeRegistration(DATA.candidate[d]),p=[1234,412];
    near(t.inverse(t.map(p)),p);
    near(t.world(p),t.map(p).reverse());
  }
});

test('all three Plate IV rows share same linear transform; A datum unchanged',()=>{
  assert.deepEqual(DATA.candidate.a,DATA.baseline.a);
  for(const d of 'cd')assert.deepEqual(DATA.candidate[d].matrix,DATA.candidate.b.matrix);
});

test('migrate source-backed world positions by inverse of v0.7',()=>{
  const a=createAdapter(DATA);
  for(const d of 'abcd')for(const p of [[68,420],[1239,412],[1913,410]]){
    const old=a.baseline[d].world(p);
    near(a.migratePoint(d,old),a.candidate[d].world(p));
  }
});

test('heading is migrated from transformed look direction, not translated',()=>{
  const a=createAdapter(DATA),s={id:'test',position:[1,2],yaw:.6};
  const p=a.migrateStation('c',s);
  const q=a.migratePoint('c',[s.position[0]+Math.sin(s.yaw),s.position[1]+Math.cos(s.yaw)]);
  assert.ok(Math.abs(p.yaw-Math.atan2(q[0]-p.position[0],q[1]-p.position[1]))<1e-12);
  assert.equal(p.id,s.id);
  assert.deepEqual(s,{id:'test',position:[1,2],yaw:.6});
});

test('invalid and reflected transforms rejected',()=>{
  for(const matrix of [[[1,0],[0,0]],[[-1,0],[0,1]],[[1,Infinity],[0,1]]]){
    assert.throws(()=>makeRegistration({matrix,translation:[0,0]}),RangeError);
  }
  assert.throws(()=>createAdapter(DATA).migratePoint('x',[0,0]),RangeError);
});
