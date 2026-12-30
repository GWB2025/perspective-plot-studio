import test from 'node:test';
import assert from 'node:assert/strict';
import {makeStaircase,stairPosition,stairScene,advanceStair} from '../src/staircase.mjs';

const config={points:[[0,3,0],[0,1.5,3],[1.5,1.5,3],[1.5,0,0]],width:1.2,riserTarget:.17};
test('switchback stair geometry has treads, risers, intermediate level landing and bounded rise',()=>{
 const s=makeStaircase(config);
 assert.equal(s.flights.length,3);
 assert.equal(s.flights[1].steps,1);
 assert.ok(s.flights[0].steps>=8);
 assert.ok(s.flights.every(f=>Math.abs(f.rise/f.steps)<=.18));
 assert.ok(s.length>6.5);
 assert.deepEqual(stairPosition(s,0).feet,[0,3,0]);
 assert.deepEqual(stairPosition(s,s.length).feet,[1.5,0,0]);
 const middle=stairPosition(s,s.flights[0].length+.75);
 assert.equal(middle.feet[1],1.5);
 const scene=stairScene(s);
 assert.ok(scene.faces.length>30);
 assert.ok(scene.edges.length>60);
 assert.ok(scene.faces.every(f=>f.vertices.flat().every(Number.isFinite)));
 assert.throws(()=>makeStaircase({...config,points:[[0,1,0],[0,0,0]]}));
});
test('stair position follows the 3D flight bidirectionally, never crosses its bounds',()=>{
 const s=makeStaircase(config);
 const p=advanceStair(s,0,1.2);
 assert.ok(p.distance>0&&p.distance<s.length);
 assert.ok(p.feet[1]<3&&p.feet[1]>1.5);
 assert.equal(p.endpoint,null);
 const end=advanceStair(s,p.distance,999);
 assert.equal(end.endpoint,'bottom');
 assert.deepEqual(end.feet,config.points.at(-1));
 const back=advanceStair(s,end.distance,-999);
 assert.equal(back.endpoint,'top');
 assert.deepEqual(back.feet,config.points[0]);
});
