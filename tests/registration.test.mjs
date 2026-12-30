import test from 'node:test';
import assert from 'node:assert/strict';
import {fitSimilarity,registrationResiduals} from '../src/registration.mjs';

test('least-squares orientation-preserving similarity recovers known transform',()=>{
  const points=[[0,0],[8,2],[3,9],[-4,5]];
  const transform=p=>[4-2*p[1],7+2*p[0]];
  const fit=fitSimilarity(points.map(source=>({source,target:transform(source)})));
  assert.ok(Math.abs(fit.scale-2)<1e-10);
  assert.ok(fit.rms<1e-10);
  assert.ok(Math.hypot(...fit.map([4,1]).map((v,i)=>v-transform([4,1])[i]))<1e-10);
  assert.throws(()=>fitSimilarity([{source:[0,0],target:[1,1]},{source:[0,0],target:[2,2]}]));
});
test('independent check points report metre residuals without refitting',()=>{
  const fit=fitSimilarity([{source:[0,0],target:[1,2]},{source:[1,0],target:[3,2]}]);
  const report=registrationResiduals(fit,[{name:'check',source:[2,0],target:[5,3]}]);
  assert.equal(report.rms,1);
  assert.equal(report.max,1);
  assert.equal(report.residuals[0].name,'check');
});
