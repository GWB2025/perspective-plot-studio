import test from 'node:test';
import assert from 'node:assert/strict';
import {distanceToSegment,pointInRing,sweepDiscSegment,compileWallPaths,createInterior,canStand,moveObserver,buildInteriorScene} from '../src/interior-geometry.mjs';

const near=(a,b,tol=1e-5)=>assert.ok(Math.abs(a-b)<tol,`${a} != ${b}`);
const square=[[0,0],[10,0],[10,10],[0,10]];
const wall=(id,a,b)=>({id,a,b,height:2.6,kind:'wall'});
test('finite segment distance includes endpoints and oblique walls',()=>{
 near(distanceToSegment([3,4],[0,0],[10,0]),4);
 near(distanceToSegment([-3,4],[0,0],[10,0]),5);
 near(distanceToSegment([4,0],[0,0],[4,4]),Math.sqrt(8));
 assert.equal(pointInRing([5,5],square),true);
 assert.equal(pointInRing([12,5],square),false);
 assert.equal(pointInRing([0,5],square),true);
});
test('continuous sweep detects wall, endpoint, and ignores moving away/tangential contact',()=>{
 let h=sweepDiscSegment([1,5],[8,0],[5,1],[5,9],.25);near(h.t,(4-.25)/8);assert.deepEqual(h.normal,[-1,0]);
 h=sweepDiscSegment([1,1],[6,0],[4,1],[4,5],.25);near(h.t,2.75/6);
 assert.equal(sweepDiscSegment([4.75,5],[-1,0],[5,1],[5,9],.25),null);
 assert.equal(sweepDiscSegment([4.75,5],[0,2],[5,1],[5,9],.25),null);
 assert.equal(sweepDiscSegment([1,1],[0,0],[5,1],[5,9],.25),null);
});
test('door openings are split deterministically and preserve explicit evidence',()=>{
 const r=compileWallPaths([{id:'p',points:[[0,0],[10,0]],height:2.5,doors:[{edge:0,from:.4,to:.6,evidence:'inferred'}]}]);
 assert.deepEqual(r.walls.map(w=>[w.a,w.b]),[[[0,0],[4,0]],[[6,0],[10,0]]]);
 assert.deepEqual(r.doors.map(d=>[d.a,d.b,d.evidence]),[[[4,0],[6,0],'inferred']]);
 assert.throws(()=>compileWallPaths([{id:'p',points:[[0,0],[10,0]],height:2.5,doors:[{edge:0,from:.4,to:.3,evidence:'inferred'}]}]));
 assert.throws(()=>compileWallPaths([{id:'p',points:[[0,0],[10,0]],height:2.5,doors:[{edge:0,from:.3,to:.6,evidence:'inferred'},{edge:0,from:.5,to:.8,evidence:'drawn'}]}]));
});
const make=(walls=[],obstacles=[])=>createInterior({boundary:square,walls,obstacles,baseY:0});
test('walls and perimeter stop long displacement without tunnelling',()=>{
 const model=make([wall('barrier',[5,0],[5,10])]);
 const p=moveObserver(model,[2,5],[100,0]);
 near(p[0],4.74,.001);near(p[1],5);
 assert.ok(canStand(model,p));assert.equal(canStand(model,[5,5]),false);
 assert.equal(canStand(model,[-1,5]),false);
 const q=moveObserver(model,[2,5],[-100,0]);near(q[0],.26,.001);
});
test('tangent component slides along a wall and a visible doorway permits passage',()=>{
 const model=make([wall('lower',[5,0],[5,4]),wall('upper',[5,6],[5,10])]);
 const p=moveObserver(model,[2,2],[6,1]);near(p[0],4.74,.001);near(p[1],3,.001);
 const q=moveObserver(model,[2,5],[6,0]);near(q[0],8);near(q[1],5);assert.ok(canStand(model,q));
 const tooNarrow=make([wall('lower',[5,0],[5,4.8]),wall('upper',[5,5.2],[5,10])]);
 assert.ok(moveObserver(tooNarrow,[2,5],[6,0])[0]<5);
});
test('obstacles and angled walls stop observer; wall faces are finite convex quadrilaterals',()=>{
 const model=make([wall('diagonal',[2,2],[8,8])],[{id:'stairs',ring:[[7,1],[9,1],[9,3],[7,3]],height:1.1}]);
 assert.equal(canStand(model,[8,2]),false);
 const p=moveObserver(model,[1,5],[8,-2]);assert.ok(canStand(model,p));assert.ok(p[1]>p[0]);
 const scene=buildInteriorScene(model);
 assert.equal(scene.faces.length,model.segments.length);
 for(const f of scene.faces){assert.equal(f.vertices.length,4);assert.ok(f.vertices.flat().every(Number.isFinite));}
 assert.ok(scene.edges.length>scene.faces.length);
});
test('invalid boundaries, degenerate segments, and starting positions are rejected',()=>{
 assert.throws(()=>make([wall('bad',[2,2],[2,2])]));
 assert.throws(()=>createInterior({boundary:[[0,0],[1,1],[2,2]],walls:[],obstacles:[],baseY:0}));
 assert.throws(()=>moveObserver(make(),[-1,5],[1,0]));
 assert.throws(()=>moveObserver(make(),[1,1],[Infinity,0]));
});
