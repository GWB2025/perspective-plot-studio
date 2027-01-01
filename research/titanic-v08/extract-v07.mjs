import {SURVEY_DECKS,SURVEY_SHEETS} from '../../src/titanic-survey-data.mjs';
import {aDeckPoint} from '../../src/titanic-a-deck.mjs';
import {bDeckPoint,B_REGISTRATION,ARCHIVAL_COMPARISON} from '../../src/titanic-decks.mjs';
import {REGISTRATION,FIG76,cDeckPoint,dDeckPoint} from '../../src/titanic-registration-v7.mjs';
import {C_REGISTRATION as C_PREVIOUS} from '../../src/titanic-world-v6.mjs';
import {DECKS,STAIR_ROUTES,getDecks} from '../../src/titanic-world-v7.mjs';
const asMatrix=f=>{const p=f([0,0]).reverse(),u=f([1,0]).reverse(),v=f([0,1]).reverse();return {matrix:[[u[0]-p[0],v[0]-p[0]],[u[1]-p[1],v[1]-p[1]]],translation:p};};
const out={baseline:Object.fromEntries(Object.entries({a:aDeckPoint,b:bDeckPoint,c:cDeckPoint,d:dDeckPoint}).map(([d,f])=>[d,asMatrix(f)])),survey:{decks:SURVEY_DECKS.filter(d=>'abcd'.includes(d.id)),sheets:SURVEY_SHEETS},v7:{registration:REGISTRATION,previousC:C_PREVIOUS,b:B_REGISTRATION,figure76:FIG76,nara:ARCHIVAL_COMPARISON},v7Extents:Object.fromEntries(Object.entries(DECKS).map(([d,deck])=>[d,[0,1].map(k=>Math.max(...deck.model.boundary.map(p=>p[k]))-Math.min(...deck.model.boundary.map(p=>p[k])))])),nominalElevations:Object.fromEntries(Object.entries(DECKS).map(([d,deck])=>[d,deck.model.baseY])),variantCounts:Object.fromEntries(['1911','1912-study'].map(r=>[r,Object.fromEntries(Object.entries(getDecks(r)).map(([d,deck])=>[d,{walls:deck.model.walls.length,obstacles:deck.model.obstacles.length,stations:deck.stations.length}]))])),stairs:Object.fromEntries(Object.entries(STAIR_ROUTES).map(([id,r])=>[id,{upper:r.upper,lower:r.lower,top:r.top,bottom:r.bottom,points:r.stair.points}]))};
console.log(JSON.stringify(out,null,2));
