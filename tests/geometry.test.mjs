import test from 'node:test';
import assert from 'node:assert/strict';
import {cameraPoint, frustum, clipSegment, clipPolygon, project, visibleIntervals, depthFace, renderScene} from '../src/projection.mjs';
const near = (a,b,eps=1e-7)=>assert.ok(Math.abs(a-b)<eps,`${a} != ${b}`);
const cam = {x:0,y:0,z:0,yaw:0,pitch:0};
const f = frustum(90,1,0.1,100);

test('identity camera and quarter-turn transform',()=>{
  assert.deepEqual(cameraPoint([2,3,4],cam),[2,3,4]);
  const p=cameraPoint([5,0,0],{...cam,yaw:Math.PI/2});
  near(p[0],0);near(p[1],0);near(p[2],5);
});
test('positive pitch looks upward',()=>{
  const p=cameraPoint([0,1,1],{...cam,pitch:Math.PI/4});
  near(p[1],0);near(p[2],Math.SQRT2);
});
test('projection uses reciprocal depth',()=>{
  const p=project([1,0.5,2],f);
  near(p.x,.5);near(p.y,.25);near(p.q,.5);
});
test('near plane clips crossing line and discards behind-camera line',()=>{
  const s=clipSegment([0,0,-2],[0,0,2],f);
  near(s[0][2],.1); near(s[1][2],2);
  assert.equal(clipSegment([0,0,-2],[1,0,-1],f),null);
});
test('side frustum clipping respects field of view',()=>{
  const s=clipSegment([-4,0,2],[4,0,2],f);
  near(project(s[0],f).x,-1);near(project(s[1],f).x,1);
});
test('polygon clipping keeps only in-frustum vertices',()=>{
  const poly=clipPolygon([[-4,-1,2],[4,-1,2],[4,1,2],[-4,1,2]],f);
  assert.ok(poly.length>=4);
  for(const p of poly){const q=project(p,f);assert.ok(Math.abs(q.x)<=1+1e-8 && Math.abs(q.y)<=1+1e-8);}
});
const quad=(q)=>depthFace([{x:-.5,y:-.5,q},{x:.5,y:-.5,q},{x:.5,y:.5,q},{x:-.5,y:.5,q}]);
test('foreground face hides only middle of background line',()=>{
  const line=[{x:-1,y:0,q:.2},{x:1,y:0,q:.2}];
  const intervals=visibleIntervals(line,[quad(.4)]);
  assert.equal(intervals.length,2);near(intervals[0][0],0);near(intervals[0][1],.25);
  near(intervals[1][0],.75);near(intervals[1][1],1);
});
test('background and coplanar faces do not hide line',()=>{
  const line=[{x:-1,y:0,q:.4},{x:1,y:0,q:.4}];
  assert.deepEqual(visibleIntervals(line,[quad(.2),quad(.4)]),[[0,1]]);
});
test('depth ordering switches within projected segment',()=>{
  const line=[{x:-1,y:0,q:.15},{x:1,y:0,q:.45}];
  const intervals=visibleIntervals(line,[quad(.3)]);
  assert.equal(intervals.length,2);
  near(intervals[0][1],.25);near(intervals[1][0],.5,1e-5);
});
test('overlapping occluders produce merged hidden interval',()=>{
  const left=depthFace([{x:-.8,y:-.5,q:.5},{x:.1,y:-.5,q:.5},{x:.1,y:.5,q:.5},{x:-.8,y:.5,q:.5}]);
  const right=depthFace([{x:-.1,y:-.5,q:.6},{x:.8,y:-.5,q:.6},{x:.8,y:.5,q:.6},{x:-.1,y:.5,q:.6}]);
  const parts=visibleIntervals([{x:-1,y:0,q:.2},{x:1,y:0,q:.2}],[left,right]);
  assert.equal(parts.length,2);near(parts[0][1],.1);near(parts[1][0],.9);
});
test('renderScene clips a segment against an actual surface',()=>{
  const scene={edges:[{a:[-2,0,4],b:[2,0,4]}],faces:[{vertices:[[-.5,-.5,2],[.5,-.5,2],[.5,.5,2],[-.5,.5,2]]}]};
  const hidden=renderScene(scene,cam,{fov:90,aspect:1,mode:'hidden'});
  const wire=renderScene(scene,cam,{fov:90,aspect:1,mode:'wireframe'});
  assert.equal(hidden.length,2);assert.equal(wire.length,1);
  near(hidden[0].b.x,-.25);near(hidden[1].a.x,.25);
});
