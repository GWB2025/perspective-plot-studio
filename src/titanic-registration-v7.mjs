// Plate IV coordinates, manual visual readings (not an as-fitted survey).
// Check landmarks are not used to fit the transform; all are labelled
// geometric features visible on both plan rows, not arbitrary cabin walls.
import {fitSimilarity,registrationResiduals} from './registration.mjs';
import {bDeckPoint} from './titanic-decks.mjs';
import {C_REGISTRATION as PREVIOUS} from './titanic-world-v6.mjs';

function register(landmarks,checks,reference,previous){
 const mapControls=items=>items.map(([name,source,target])=>({name,source,target:reference(target).reverse()}));
 const controls=mapControls(landmarks),heldOut=mapControls(checks),fit=fitSimilarity(controls);
 return {controls,checks:heldOut,fit,checkReport:registrationResiduals(fit,heldOut),
  ...(previous?{previousCheckReport:registrationResiduals(previous,heldOut)}:{})};
}
const c=register([
 ['aft first staircase aft end',[752,412],[752,178]],
 ['forward first staircase aft end',[1239,412],[1241,178]],
 ['reciprocating engine casing forward port corner',[849,395],[849,159]],
 ['reciprocating engine casing forward starboard corner',[849,434],[849,199]],
 ['No. 2 boiler casing forward port corner',[1193,394],[1193,159]],
 ['No. 2 boiler casing forward starboard corner',[1193,434],[1193,198]]
],[
 ['reciprocating engine casing aft port corner',[785,396],[791,159]],
 ['reciprocating engine casing aft starboard corner',[785,434],[791,199]],
 ['No. 2 boiler casing aft port corner',[1108,394],[1107,159]],
 ['No. 2 boiler casing aft starboard corner',[1108,434],[1107,198]]
],bDeckPoint,PREVIOUS);
export const cDeckPoint=p=>c.fit.map(p).reverse();
const d=register([
 ['second class stair enclosure forward end',[575,630],[575,412]],
 ['forward first class stair aft end',[1240,630],[1239,412]],
 ['No. 2 boiler casing forward port corner',[1192,610],[1193,394]],
 ['No. 2 boiler casing forward starboard corner',[1192,650],[1193,434]]
],[
 ['No. 2 boiler casing aft port corner',[1118,610],[1108,394]],
 ['No. 2 boiler casing aft starboard corner',[1118,650],[1108,434]],
 ['forward boiler space forward port corner',[1478,609],[1478,396]],
 ['forward boiler space forward starboard corner',[1478,650],[1478,435]]
],cDeckPoint);
export const dDeckPoint=p=>d.fit.map(p).reverse();
export const REGISTRATION={c,d};
// The previous C model is retained as a reproducible baseline; migrate its
// existing wall geometry via the invertible old pixel-to-world transform.
export function previousCPointToV7([x,z]){
 const [tz,tx]=PREVIOUS.translation,s=PREVIOUS.scale,a=PREVIOUS.rotation;
 const dz=(z-tz)/s,dx=(x-tx)/s;
 return cDeckPoint([Math.cos(a)*dz+Math.sin(a)*dx,-Math.sin(a)*dz+Math.cos(a)*dx]);
}
