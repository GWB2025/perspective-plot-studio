import test from 'node:test';
import assert from 'node:assert/strict';
import {buildTitanic, TITANIC, orbitCamera, TITANIC_INTERIORS} from '../src/titanic.mjs';
import {cameraPoint,renderScene} from '../src/projection.mjs';
import {validateWorld,reachableCells,buildScene,initialPlayer,movePlayer,findSupport} from '../src/world.mjs';
import {exportSVG} from '../src/export.mjs';

const close = (a,b) => assert.ok(Math.abs(a-b)<1e-6, `${a} differs from ${b}`);
test('ship envelope is at metre scale and symmetric port/starboard',()=>{
  const {faces,edges}=buildTitanic();
  assert.ok(faces.length>100 && edges.length>100);
  const hull=faces.filter(f=>f.kind==='hull').flatMap(f=>f.vertices);
  const bounds=i=>[Math.min(...hull.map(p=>p[i])),Math.max(...hull.map(p=>p[i]))];
  close(bounds(2)[1]-bounds(2)[0],TITANIC.length);
  close(bounds(0)[1]-bounds(0)[0],TITANIC.beam);
  close(bounds(0)[0],-bounds(0)[1]);
  close(bounds(1)[0],0);
});
test('every exterior face is finite, convex and planar (triangle)',()=>{
  const {faces,edges}=buildTitanic();
  for(const {vertices} of faces){
    assert.equal(vertices.length,3);
    assert.ok(vertices.flat().every(Number.isFinite));
    const [a,b,c]=vertices, u=b.map((x,i)=>x-a[i]),v=c.map((x,i)=>x-a[i]);
    assert.ok(Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])>1e-8);
  }
  const key=p=>p.map(v=>v.toFixed(7)).join(',');
  const keys=edges.map(({a,b})=>[key(a),key(b)].sort().join('|'));
  assert.equal(new Set(keys).size,keys.length);
  assert.ok(edges.every(({a,b})=>key(a)!==key(b)));
});
test('four separately identified funnels are above the hull',()=>{
  const {faces}=buildTitanic();
  for(let i=1;i<=4;i++){
    const vertices=faces.filter(f=>f.kind==='funnel-'+i).flatMap(f=>f.vertices);
    assert.ok(vertices.length>20);
    assert.ok(Math.min(...vertices.map(v=>v[1]))>20);
    assert.ok(Math.max(...vertices.map(v=>v[1]))<=TITANIC.height);
  }
});
test('orbit aims at the ship centre at every heading and elevation',()=>{
  for(const azimuth of [-180,-90,0,90,180])for(const elevation of [8,25,65]){
    const camera=orbitCamera({azimuth,elevation,distance:400});
    const p=cameraPoint(TITANIC.target,camera);
    close(p[0],0);close(p[1],0);close(p[2],400);
  }
});
test('orbit clamps distance and elevation to keep camera outside the model',()=>{
  const camera=orbitCamera({azimuth:90,elevation:99,distance:1});
  assert.ok(camera.y>TITANIC.height);
  assert.ok(Math.hypot(camera.x,camera.y-TITANIC.target[1],camera.z)>=180-1e-6);
  assert.throws(()=>orbitCamera({azimuth:NaN}));
});
test('all standard exterior views create finite, clipped, non-empty hidden-line and wireframe output',()=>{
  const mesh=buildTitanic();
  for(const azimuth of [0,40,90,140,180,270])for(const mode of ['hidden','wireframe']){
    const lines=renderScene(mesh,orbitCamera({azimuth,elevation:18,distance:365}),{far:1500,mode,aspect:1.6});
    assert.ok(lines.length>10);
    for(const {a,b} of lines)for(const p of [a,b])assert.ok([p.x,p.y,p.q].every(Number.isFinite)&&Math.abs(p.x)<=1.000001&&Math.abs(p.y)<=1.000001&&p.q>0);
  }
});
test('hidden lines genuinely remove occluded geometry',()=>{
  const mesh=buildTitanic(),camera=orbitCamera({azimuth:65,elevation:15,distance:365});
  const wire=renderScene(mesh,camera,{far:1500,mode:'wireframe'});
  const hidden=renderScene(mesh,camera,{far:1500});
  const total=lines=>lines.reduce((sum,{a,b})=>sum+Math.hypot(b.x-a.x,b.y-a.y),0);
  assert.ok(total(hidden)<total(wire)*.9);
});
test('exterior exports physical A4 dimensions, valid margins and paths',()=>{
  const lines=renderScene(buildTitanic(),orbitCamera({azimuth:65}),{far:1500});
  const out=exportSVG(lines,{paper:'A4',orientation:'landscape',margin:10,penWidth:.36});
  assert.match(out.svg,/width="297mm" height="210mm"/);
  assert.ok(out.segments>20 && out.lengthMm>0);
  for(const match of out.svg.matchAll(/M ([\d.]+) ([\d.]+) L ([\d.]+) ([\d.]+)/g)){
    const [,x,y,X,Y]=match.map(Number);
    assert.ok([x,X].every(v=>v>=10&&v<=287)&&[y,Y].every(v=>v>=10&&v<=200));
  }
});
test('both interior sections validate and every open cell can be visited',()=>{
  assert.equal(TITANIC_INTERIORS.length,2);
  for(const spec of TITANIC_INTERIORS){
    const w=validateWorld(spec);
    assert.equal(reachableCells(w).size,w.cellCount);
    assert.ok(renderScene(buildScene(w),initialPlayer(w)).length>0);
  }
});
test('walkable interiors do not permit crossing solid boundaries',()=>{
  for(const spec of TITANIC_INTERIORS){
    const w=validateWorld(spec),p=initialPlayer(w);
    for(const [dx,dz] of [[100,0],[-100,0],[0,100],[0,-100]]){
      const moved=movePlayer(w,p,dx,dz);
      assert.ok(findSupport(w,moved.x,moved.z));
      assert.ok(moved.x>0&&moved.x<w.width*w.cellSize&&moved.z>0&&moved.z<w.height*w.cellSize);
    }
  }
});
