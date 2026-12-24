import test from 'node:test';
import assert from 'node:assert/strict';
import {WORLDS} from '../src/worlds.mjs';
import {validateWorld,buildScene,initialPlayer,movePlayer} from '../src/world.mjs';
import {renderScene} from '../src/projection.mjs';
import {exportSVG} from '../src/export.mjs';

const length=lines=>lines.reduce((sum,{a,b})=>sum+Math.hypot(b.x-a.x,b.y-a.y),0);

for(const specification of WORLDS){
  test(specification.name+': full turn, pitch and SVG export',()=>{
    const world=validateWorld(specification),scene=buildScene(world);
    const player=initialPlayer(world);
    let populated=0;
    for(let i=0;i<16;i++){
      const camera={...player,yaw:i*Math.PI/8,pitch:(i%3-1)*.3};
      const settings={fov:58,aspect:1.6};
      const wire=renderScene(scene,camera,{...settings,mode:'wireframe'});
      const visible=renderScene(scene,camera,{...settings,mode:'hidden'});
      if(visible.length)populated++;
      assert.ok(length(visible)<=length(wire)+1e-5);
      for(const {a,b} of visible)for(const p of [a,b]){
        assert.ok(Number.isFinite(p.x)&&Number.isFinite(p.y));
        assert.ok(Math.abs(p.x)<=1+1e-6&&Math.abs(p.y)<=1+1e-6);
      }
      const page=exportSVG(visible);
      assert.ok(page.segments>=0&&page.lengthMm>=0);
      if(visible.length)assert.ok(page.segments>0);
      assert.match(page.svg,/width="148mm" height="105mm"/);
    }
    assert.ok(populated>=12); // A close, featureless wall can legitimately hide every edge.
  });
  test(specification.name+': move, render and export different view',()=>{
    const world=validateWorld(specification),scene=buildScene(world),start=initialPlayer(world);
    const next=movePlayer(world,start,0,.65);
    assert.ok(Math.hypot(next.x-start.x,next.z-start.z)>.1);
    const settings={fov:58,aspect:1.6,mode:'hidden'};
    assert.notEqual(exportSVG(renderScene(scene,start,settings)).svg,
      exportSVG(renderScene(scene,next,settings)).svg);
  });
}
