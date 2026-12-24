import test from 'node:test';
import assert from 'node:assert/strict';
import {exportSVG,pageSize} from '../src/export.mjs';
const seg=[{a:{x:-1,y:-1},b:{x:1,y:1}}];
test('A6 SVG uses physical dimensions and centred margins',()=>{
  const out=exportSVG(seg,{paper:'A6',orientation:'landscape',margin:5,aspect:1,penWidth:.36});
  assert.match(out.svg,/width="148mm" height="105mm" viewBox="0 0 148 105"/);
  assert.equal(out.segments,1);assert.match(out.svg,/stroke-width="0.36"/);
  assert.match(out.svg,/M 26.5 100 L 121.5 5/);
});
test('orientation swaps dimensions',()=>{
  assert.deepEqual(pageSize('A4','portrait'),[210,297]);
  assert.deepEqual(pageSize('A4','landscape'),[297,210]);
});
test('rejects nonfinite points and invalid paper settings',()=>{
  assert.throws(()=>exportSVG([{a:{x:NaN,y:0},b:{x:1,y:0}}],{paper:'A6',orientation:'landscape',margin:5,aspect:1,penWidth:.36}));
  assert.throws(()=>exportSVG(seg,{paper:'A6',orientation:'landscape',margin:60,aspect:1,penWidth:.36}));
});
test('remove zero-length and duplicate lines, estimate physical length',()=>{
  const out=exportSVG([...seg,{a:seg[0].b,b:seg[0].a},{a:seg[0].a,b:seg[0].a}],{paper:'A6',orientation:'landscape',margin:5,aspect:1,penWidth:.36});
  assert.equal(out.segments,1);assert.ok(Math.abs(out.lengthMm-95*Math.SQRT2)<1e-6);
});
