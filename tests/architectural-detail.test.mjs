import test from 'node:test';
import assert from 'node:assert/strict';
import {windowScreen,wallPanelling,doorLintels,columnScene} from '../src/architectural-detail.mjs';
import {renderScene} from '../src/projection.mjs';
import {exportSVG} from '../src/export.mjs';

test('window screen has actual transparent apertures and structural sill and header',()=>{
 const screen=windowScreen({a:[-4,5],b:[4,5],baseY:0,height:2.6,bays:4});
 assert.ok(screen.faces.length>=6);
 assert.ok(screen.edges.some(e=>e.style==='detail'));
 // A sightline through the centre of a pane reaches a line behind it.
 const line={a:[-2.5,1.5,7],b:[-1.5,1.5,7]};
 const camera={x:-2,y:1.5,z:0,yaw:0,pitch:0};
 const visible=renderScene({...screen,edges:[line]},camera);
 assert.ok(visible.length>0);
 // A horizontal edge behind the opaque sill is hidden.
 const hidden=renderScene({...screen,edges:[{a:[-2.5,.5,7],b:[-1.5,.5,7]}]},camera);
 assert.equal(hidden.length,0);
 assert.throws(()=>windowScreen({a:[0,0],b:[0,0],baseY:0,bays:4}));
});
test('panelling, hatch, door header and pillars produce finite styled geometry',()=>{
 const scene=wallPanelling([{a:[0,4],b:[4,4],height:2.6}],0,{hatch:true});
 assert.ok(scene.edges.some(e=>e.style==='hatch'));
 assert.ok(scene.edges.some(e=>e.style==='detail'));
 assert.ok(scene.edges.every(e=>[...e.a,...e.b].every(Number.isFinite)));
 const door=doorLintels([{a:[0,4],b:[1,4]}],0);
 assert.equal(door.faces.length,1);
 assert.equal(columnScene([0,4],0,2.6).faces.length,4);
});
test('styles survive visibility and opt-in SVG physical stroke groups; legacy export unchanged',()=>{
 const lines=renderScene({faces:[],edges:[{a:[0,0,4],b:[1,0,4],style:'detail'},{a:[0,1,4],b:[1,1,4],style:'structure'}]},
  {x:0,y:0,z:0,yaw:0});
 assert.equal(lines[0].style,'detail');
 const uniform=exportSVG(lines,{penWidth:.36});
 assert.equal((uniform.svg.match(/stroke-width=/g)||[]).length,1);
 const styled=exportSVG(lines,{penWidth:.36,strokeStyles:{structure:.46,detail:.36,hatch:.25}});
 assert.match(styled.svg,/stroke-width="0.46"/);
 assert.match(styled.svg,/stroke-width="0.36"/);
 assert.equal(styled.segments,uniform.segments);
 assert.equal(styled.lengthMm,uniform.lengthMm);
 assert.throws(()=>exportSVG(lines,{strokeStyles:{detail:-1}}));
});
