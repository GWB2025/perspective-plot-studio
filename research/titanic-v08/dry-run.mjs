// REVIEW ONLY: evaluate the existing models without mutating them or changing
// app imports. This is a horizontal clearance/topology stress test, not the
// final integration: intentionally does not warp scenes, metre-defined
// architectural details, stair walklines or elevation.
import {getDecks, STAIR_ROUTES} from '../../src/titanic-world-v7.mjs';
import {canStand,pointInRing} from '../../src/interior-geometry.mjs';
import {registrationV8Review as adapter} from './candidate-registration.mjs';
import {pathToFileURL} from 'node:url';

const cloneDeck=(deck,entry)=>{
  const map=p=>adapter.migratePoint(deck,p);
  const segment=s=>({...s,a:map(s.a),b:map(s.b)});
  const m=entry.model;
  const model={...m,boundary:m.boundary.map(map),walls:m.walls.map(segment),
    doors:m.doors.map(segment),segments:m.segments.map(segment),
    obstacles:m.obstacles.map(o=>({...o,ring:o.ring.map(map)}))};
  return {...entry,model,stations:entry.stations.map(s=>adapter.migrateStation(deck,s))};
};

export function dryRun(){
  const variants={};
  for(const revision of ['1911','1912-study']){
    const old=getDecks(revision), decks={};
    for(const [deck,entry] of Object.entries(old)){
      const next=cloneDeck(deck,entry),m=next.model;
      const invalid=next.stations.filter(s=>!canStand(m,s.position)).map(s=>s.id);
      const outside=m.walls.filter(w=>![w.a,w.b,w.a.map((x,i)=>(x+w.b[i])/2)]
          .every(p=>pointInRing(p,m.boundary))).map(w=>w.id);
      const obstacleOutside=m.obstacles.filter(o=>!o.ring.every(p=>pointInRing(p,m.boundary))).map(o=>o.id);
      decks[deck]={wallCount:m.walls.length,obstacleCount:m.obstacles.length,
        stationCount:next.stations.length,doors:m.doors.length,baseY:m.baseY,
        stationFailures:invalid,wallOutside:outside,obstacleOutside};
    }
    variants[revision]=decks;
  }
  const stairs=Object.fromEntries(Object.entries(STAIR_ROUTES).map(([id,route])=>{
    const oldTop=route.top.position,oldBottom=route.bottom.position;
    const top=adapter.migratePoint(route.upper,oldTop),bottom=adapter.migratePoint(route.lower,oldBottom);
    const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
    return [id,{upper:route.upper,lower:route.lower,oldTop,oldBottom,top,bottom,
      topShift:dist(top,oldTop),bottomShift:dist(bottom,oldBottom),
      oldPlanSeparation:dist(oldTop,oldBottom),newPlanSeparation:dist(top,bottom),
      integration:'Rebuild interpreted connector after review; no existing walk-line changed.'}];
  }));
  return {variants,stairs};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
  console.log(JSON.stringify(dryRun(),null,2));
