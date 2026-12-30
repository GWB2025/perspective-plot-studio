import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {SURVEY_DECKS, SURVEY_SHEETS, pixelToWorld, surveyElevation, validateSurvey, buildDeckSurvey} from '../src/titanic-survey.mjs';
import {orbitCamera,TITANIC} from '../src/titanic.mjs';
import {renderScene} from '../src/projection.mjs';
import {exportSVG} from '../src/export.mjs';

const catalogue=JSON.parse(readFileSync(new URL('../reference/titanic/catalogue.json',import.meta.url)));
const approx=(a,b,tolerance=1e-6)=>assert.ok(Math.abs(a-b)<=tolerance,`${a} not within ${tolerance} of ${b}`);
test('every survey sheet identifies an acquired public-geometry source and its exact plate',()=>{
  for(const sheet of Object.values(SURVEY_SHEETS)){
    const source=catalogue.sources.find(s=>s.id===sheet.sourceId);
    assert.equal(source.publicGeometry,true);
    assert.equal(source.status,'acquired');
    assert.ok(/^[a-f0-9]{64}$/.test(source.sha256));
    assert.ok(source.sheets.some(s=>s.id===sheet.plate&&s.pdfPage===sheet.pdfPage));
  }
});
test('pixel calibration puts origin on centreline, bow positive Z, starboard positive X',()=>{
  const cal={origin:[100,200],forward:[3,4],metresPerPixel:.5};
  assert.deepEqual(pixelToWorld([100,200],cal,10),[0,10,0]);
  const bow=pixelToWorld([106,208],cal,10);
  approx(bow[0],0);approx(bow[2],5);
  const starboard=pixelToWorld([92,206],cal,10);
  approx(starboard[0],5);approx(starboard[2],0);
  assert.throws(()=>pixelToWorld([NaN,5],cal,10));
  assert.throws(()=>pixelToWorld([1,2],{...cal,forward:[0,0]},10));
  assert.throws(()=>pixelToWorld([1,2],{...cal,metresPerPixel:0},10));
});
test('vertical calibration maps keel to zero and orders deck heights from Boat to tank top',()=>{
  approx(surveyElevation(947),0);
  assert.ok(surveyElevation(61)>27&&surveyElevation(61)<32);
  const levels=SURVEY_DECKS.map(d=>surveyElevation(d.elevationPixel));
  assert.ok(levels.every((v,i)=>v>0&&(i===0||v<levels[i-1])));
  assert.ok(levels.every((v,i)=>i===0||(levels[i-1]-v>1&&levels[i-1]-v<6)));
  assert.throws(()=>surveyElevation(Infinity));
});
test('ten documented nominal levels validate; B has three separate deck components',()=>{
  assert.deepEqual(SURVEY_DECKS.map(d=>d.id),['boat','a','b','c','d','e','f','g','orlop','tank']);
  assert.doesNotThrow(()=>validateSurvey(SURVEY_DECKS));
  assert.equal(SURVEY_DECKS.find(d=>d.id==='b').outline.length,3);
  assert.ok(SURVEY_DECKS.find(d=>d.id==='a').features.length>=3);
});
test('rejects invalid survey reference, bad vertex, duplicate IDs, degenerate ring, unregistered location',()=>{
  const decks=()=>structuredClone(SURVEY_DECKS);
  let d=decks();d[0].sheet='unknown';assert.throws(()=>validateSurvey(d));
  d=decks();d[0].outline[0][0]=[Infinity,0];assert.throws(()=>validateSurvey(d));
  d=decks();d[1].id=d[0].id;assert.throws(()=>validateSurvey(d));
  d=decks();d[0].outline[0]=[[1,1],[2,2],[3,3]];assert.throws(()=>validateSurvey(d));
  d=decks();d[0].outline[0][0]=[99999,1];assert.throws(()=>validateSurvey(d));
});
test('survey registers finite geometry within a conservative ship envelope; no invented faces',()=>{
  const mesh=buildDeckSurvey();
  assert.equal(mesh.faces.length,0);
  assert.ok(mesh.edges.length>150);
  for(const e of mesh.edges){
    assert.ok(e.a.every(Number.isFinite)&&e.b.every(Number.isFinite));
    assert.notDeepEqual(e.a,e.b);
    assert.equal(e.a[1],e.b[1]);
    assert.ok(SURVEY_DECKS.some(d=>d.id===e.deck));
    for(const [x,y,z] of [e.a,e.b]){
      assert.ok(Math.abs(x)<=TITANIC.beam/2+2);
      assert.ok(Math.abs(z)<=TITANIC.length/2+4);
      assert.ok(y>0&&y<35);
    }
  }
});
test('deck selection is exact, with closed outline rings and no duplicate line segments',()=>{
  for(const deck of SURVEY_DECKS){
    const {edges}=buildDeckSurvey(deck.id);
    assert.ok(edges.length>=4&&edges.every(e=>e.deck===deck.id));
    const ids=edges.map(e=>[e.a.join(','),e.b.join(',')].sort().join('|'));
    assert.equal(new Set(ids).size,ids.length);
    assert.ok(edges.some(e=>e.kind==='outline'));
  }
  assert.throws(()=>buildDeckSurvey('bogus'));
});
test('historical survey produces valid projected lines and physical SVG for every deck',()=>{
  for(const deck of ['all',...SURVEY_DECKS.map(d=>d.id)]){
    const lines=renderScene(buildDeckSurvey(deck),orbitCamera({azimuth:90,elevation:75,distance:365}),{mode:'wireframe',far:1500,aspect:1.6});
    assert.ok(lines.length>3);
    assert.ok(lines.every(({a,b})=>[a,b].every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)&&Math.abs(p.x)<=1.000001&&Math.abs(p.y)<=1.000001)));
    const out=exportSVG(lines,{paper:'A4',orientation:'landscape',margin:10,penWidth:.36});
    assert.match(out.svg,/width="297mm" height="210mm"/);
    assert.ok(out.segments>3);
  }
});
test('historical SVG attaches a machine-readable provenance description without altering plot paths',async()=>{
  const {exportSurveySVG}=await import('../src/titanic-survey.mjs');
  const lines=renderScene(buildDeckSurvey('a'),orbitCamera({azimuth:90,elevation:75,distance:365}),{mode:'wireframe',far:1500});
  const base=exportSVG(lines),survey=exportSurveySVG(lines,{},'a');
  assert.equal(survey.segments,base.segments);
  assert.equal(survey.svg.replace(/<desc>[^<]*<\/desc>\n/,''),base.svg);
  assert.match(survey.svg,/<desc>.*A Deck.*1911.*not.*1912.*Plate III.*Internet Archive.*<\/desc>/i);
  assert.throws(()=>exportSurveySVG(lines,{},'no-such-deck'));
});
