import test from 'node:test';
import assert from 'node:assert/strict';
import {getDecks,STAIR_ROUTES} from '../../src/titanic-world-v7.mjs';
import {dryRun} from './dry-run.mjs';

test('horizontal remapping preserves both variants and all station clearances',()=>{
  const result=dryRun();
  for(const rev of ['1911','1912-study']){
    const old=getDecks(rev);
    for(const d of 'abcd'){
      const v=result.variants[rev][d];
      assert.equal(v.wallCount,old[d].model.walls.length);
      assert.equal(v.obstacleCount,old[d].model.obstacles.length);
      assert.equal(v.stationCount,old[d].stations.length);
      assert.equal(v.doors,old[d].model.doors.length);
      assert.equal(v.baseY,old[d].model.baseY);
      assert.deepEqual(v.stationFailures,[]);
      assert.deepEqual(v.wallOutside,[]);
      assert.deepEqual(v.obstacleOutside,[]);
    }
  }
  assert.notEqual(result.variants['1911'].b.obstacleCount,result.variants['1912-study'].b.obstacleCount);
});

test('dry run creates no mutations of original historical data or stairs',()=>{
  const before=JSON.stringify([getDecks('1911'),getDecks('1912-study'),STAIR_ROUTES]);
  dryRun();
  assert.equal(JSON.stringify([getDecks('1911'),getDecks('1912-study'),STAIR_ROUTES]),before);
});

test('landing displacement is reported and A datum remains unchanged',()=>{
  const r=dryRun();
  assert.ok(r.stairs.ab.topShift<1e-9);
  for(const id of ['ab','bc-port','bc-starboard','cd']){
    assert.ok(Number.isFinite(r.stairs[id].newPlanSeparation));
    assert.ok(r.stairs[id].bottomShift>0);
    assert.match(r.stairs[id].integration,/Rebuild/);
  }
});
