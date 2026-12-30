import {mkdir,writeFile} from 'node:fs/promises';
import {WORLDS} from '../src/worlds.mjs';
import {buildTitanic,orbitCamera,TITANIC_INTERIORS} from '../src/titanic.mjs';
import {validateWorld,buildScene,initialPlayer} from '../src/world.mjs';
import {renderScene} from '../src/projection.mjs';
import {exportSVG} from '../src/export.mjs';

const folder=new URL('../examples/',import.meta.url);
await mkdir(folder,{recursive:true});
for(const specification of WORLDS){
  const world=validateWorld(specification);
  const slug=world.name.toLowerCase().replaceAll(' ','-');
  const result=exportSVG(renderScene(buildScene(world),initialPlayer(world)));
  await writeFile(new URL(slug+'.json',folder),JSON.stringify(specification,null,2)+'\n');
  await writeFile(new URL(slug+'.svg',folder),result.svg);
  console.log(world.name+': '+result.segments+' paths, '+result.lengthMm.toFixed(1)+' mm pen-down travel');
}

// Fixed aspect and viewing parameters make the Titanic samples deterministic.
const ship=buildTitanic();
for(const [name,azimuth,elevation,distance] of [
  ['bow',65,15,300],['broadside',90,5,300],['stern',130,15,300],['above',85,65,325]
]){
  const lines=renderScene(ship,orbitCamera({azimuth,elevation,distance}),{fov:44,aspect:1.6,far:1500});
  const result=exportSVG(lines,{paper:'A4',orientation:'landscape',margin:8,aspect:1.6,penWidth:.36});
  await writeFile(new URL('titanic-'+name+'.svg',folder),result.svg);
  console.log('Titanic '+name+': '+result.segments+' paths, '+result.lengthMm.toFixed(1)+' mm pen-down travel');
}
for(const [i,world] of TITANIC_INTERIORS.entries())
  await writeFile(new URL('titanic-deck-'+['a','d'][i]+'.json',folder),JSON.stringify(world,null,2)+'\n');

// Reproducible survey linework samples with embedded historical provenance.
const {buildDeckSurvey,exportSurveySVG}=await import('../src/titanic-survey.mjs');
for(const selection of ['all','a']){
  const lines=renderScene(buildDeckSurvey(selection),orbitCamera(selection==='all'?{azimuth:65,elevation:25,distance:310}:{azimuth:90,elevation:75,distance:230}),{mode:'wireframe',fov:selection==='all'?35:34,aspect:1.6,far:1500});
  const result=exportSurveySVG(lines,{paper:'A4',orientation:'landscape',margin:8,aspect:1.6,penWidth:.36},selection);
  await writeFile(new URL('titanic-1911-survey-'+selection+'.svg',folder),result.svg);
  console.log('1911 survey '+selection+': '+result.segments+' paths, '+result.lengthMm.toFixed(1)+' mm pen-down travel');
}

// Trace-based historical A Deck: plan and three named public-room viewpoints.
const {A_DECK_MODEL,planProjection,stationCamera,exportADeckSVG}=await import('../src/titanic-a-deck.mjs');
const plan=planProjection(A_DECK_MODEL);
const aDeckSettings={paper:'A4',orientation:'landscape',margin:8,penWidth:.36};
for(const [name,lines,aspect] of [
  ['plan',plan.lines,plan.aspect],
  ...['smoking','lounge','reading'].map(id=>[id,renderScene(A_DECK_MODEL.scene,stationCamera(id),{fov:65,aspect:1.6,far:300}),1.6])
]){
  const result=exportADeckSVG(lines,{...aDeckSettings,aspect},name==='plan'?'plan':'perspective');
  await writeFile(new URL('titanic-1911-a-deck-'+name+'.svg',folder),result.svg);
  console.log('A Deck '+name+': '+result.segments+' paths, '+result.lengthMm.toFixed(1)+' mm pen-down travel');
}
