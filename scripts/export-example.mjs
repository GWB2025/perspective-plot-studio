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

// v0.5 samples: registered B Deck plan, decorated public spaces and stairs.
// Existing v0.4 sample bytes remain unchanged.
const {DECKS,stationState,enterGrandStair,moveGrandStair,worldScene,worldCamera,exportTitanicInteriorSVG}=await import('../src/titanic-decks.mjs');
const bPlan=planProjection(DECKS.b.model);
let stair=enterGrandStair(stationState('a','stairhead'));
stair=moveGrandStair(stair,.8);stair.pitch=-.65;
const plotStyles={structure:.46,detail:.33,hatch:.22};
for(const [name,selection,kind,lines,aspect,styles] of [
 ['b-deck-plan','b','plan',bPlan.lines,bPlan.aspect,null],
 ...[['b-deck-restaurant','b',stationState('b','restaurant')],['b-deck-promenade','b',stationState('b','forward-promenade')],['a-deck-lounge-detail','a',stationState('a','lounge')],['grand-staircase','stair',stair]].map(([name,id,state])=>[name,id,'perspective',renderScene(worldScene(state,{hatch:true}),worldCamera(state),{fov:65,aspect:1.6,far:300}),1.6,plotStyles])
]){
 const out=exportTitanicInteriorSVG(lines,{...aDeckSettings,aspect,strokeStyles:styles},selection,kind);
 await writeFile(new URL('titanic-1911-'+name+'.svg',folder),out.svg);
 console.log('v0.5 '+name+': '+out.segments+' paths, '+out.lengthMm.toFixed(1)+' mm pen-down travel');
}

// v0.6 source-constrained model samples. Separate filenames preserve baseline bytes.
const V6=await import('../src/titanic-world-v6.mjs');
let bc=V6.enterGrandStair(V6.stationState('b','stairfoot'),'bc-starboard');
bc=V6.moveGrandStair(bc,.75);bc.pitch=-.6;
const cPlan=planProjection(V6.DECKS.c.model),studyPlan=planProjection(V6.getDecks('1912-study').b.model),section=V6.sectionProjection(0),sectionDetail=V6.sectionProjection(0,'1911','staircase');
const samples=[
 ['c-deck-plan','c','plan',cPlan.lines,cPlan.aspect,'1911'],
 ['section','all','section',section.lines,section.aspect,'1911'],
 ['section-detail','all','section',sectionDetail.lines,sectionDetail.aspect,'1911'],
 ['1912-b-study','b','plan',studyPlan.lines,studyPlan.aspect,'1912-study'],
 ...[['c-cabin','c',V6.stationState('c','cabin')],['bc-staircase','stair',bc],['1912-a-promenade','a',V6.stationState('a','forward-promenade','1912-study')]].map(([name,selection,state])=>[name,selection,'perspective',renderScene(V6.worldScene(state),V6.worldCamera(state),{fov:65,aspect:1.6,far:300}),1.6,state.revision])
];
for(const [name,selection,kind,lines,aspect,revision] of samples){
 const out=V6.exportTitanicInteriorSVG(lines,{...aDeckSettings,aspect},selection,kind,revision);
 await writeFile(new URL('titanic-v06-'+name+'.svg',folder),out.svg);
 console.log('v0.6 '+name+': '+out.segments+' paths, '+out.lengthMm.toFixed(1)+' mm pen-down travel');
}

// v0.7 preserves all earlier samples and adds independently named C/D plots.
const V7=await import('../src/titanic-world-v7.mjs');
let cd=V7.enterGrandStair(V7.stationState('c','stairfoot-c'),'cd');
cd=V7.moveGrandStair(cd,.85);cd.pitch=-.55;
const plansV7=['c','d'].map(id=>{const p=V7.planProjection(V7.DECKS[id].model);return [id+'-deck-plan',id,'plan',p.lines,p.aspect,undefined];});
const sectionsV7=['full','staircase','dining'].map(focus=>{const p=V7.sectionProjection(0,'1911',focus);return ['section-'+focus,'all','section',p.lines,p.aspect,p];});
const viewsV7=[
 ['c-library','c',V7.stationState('c','library')],
 ['c-forward-well','c',V7.stationState('c','forward-well')],
 ['c-aft-well','c',V7.stationState('c','aft-well')],
 ['c-cabin','c',V7.stationState('c','cabin-aft')],
 ['d-reception','d',V7.stationState('d','reception')],
 ['d-dining','d',V7.stationState('d','dining')],
 ['d-cabin','d',V7.stationState('d','cabin')],
 ['cd-staircase','stair',cd]
].map(([name,id,state])=>[name,id,'perspective',renderScene(V7.worldScene(state),V7.worldCamera(state),{fov:65,aspect:1.6,far:300}),1.6,undefined]);
for(const [name,selection,kind,lines,aspect,sectionInfo] of [...plansV7,...sectionsV7,...viewsV7]){
 const out=V7.exportTitanicInteriorSVG(lines,{...aDeckSettings,aspect,sectionInfo},selection,kind);
 await writeFile(new URL('titanic-v07-'+name+'.svg',folder),out.svg);
 console.log('v0.7 '+name+': '+out.segments+' paths, '+out.lengthMm.toFixed(1)+' mm pen-down travel');
}
