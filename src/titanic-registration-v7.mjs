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

// Original June 1911 Shipbuilder Fig. 76, rendered at 3 pixels per PDF point
// (1452 x 2016). Caption calls it C Deck; the plan's rooms and stair/casing
// geometry correspond to Plate IV's Saloon Deck D and the 1912 report.
const f76Controls=[
 {name:'aft saloon port corner',source:[250,1800],target:[910,538]},
 {name:'aft saloon starboard corner',source:[1108,1800],target:[910,730]},
 {name:'forward reception port corner',source:[255,185],target:[1260,535]},
 {name:'forward reception starboard corner',source:[1120,185],target:[1260,725]}
];
const f76Checks=[
 {name:'casing forward port corner',source:[590,445],target:[1205,610]},
 {name:'casing forward starboard corner',source:[782,445],target:[1205,650]},
 {name:'casing aft port corner',source:[590,926],target:[1102,610]},
 {name:'casing aft starboard corner',source:[782,926],target:[1102,650]},
 {name:'saloon partition port inner end',source:[545,700],target:[1150,601]},
 {name:'saloon partition starboard inner end',source:[835,700],target:[1150,664]}
];
const f76Fit=fitSimilarity(f76Controls);
// Manually sampled table centres and approximate half-width/half-length in
// source-image pixels. A subset only; do not infer exact seating totals.
const sampled=[
 [318,797,19,15,'rect'],[334,1100,13,19,'rect'],[309,1248,23,14,'rect'],[310,1605,20,15,'rect'],
 [410,821,22,22,'round'],[410,927,22,22,'round'],[404,1244,16,32,'oval'],[400,1563,23,23,'round'],
 [495,1076,20,16,'rect'],[495,1333,19,23,'rect'],
 [686,1015,19,20,'rect'],[681,1245,27,51,'oval'],[684,1470,18,15,'rect'],
 [960,824,22,22,'round'],[960,935,22,22,'round'],[965,1246,16,33,'oval'],[958,1562,22,22,'round'],
 [1050,801,20,15,'rect'],[1020,1110,17,18,'rect'],[1050,1248,21,15,'rect'],[1050,1604,19,14,'rect'],
 [870,1075,20,18,'rect'],[870,1420,20,16,'rect']
].map(([x,y,rx,ry,shape],i)=>({id:'d-table-'+i,centre:[x,y],rx,ry,shape,room:'dining'}));
const reception=[
 [398,317,12,12,'round'],[304,486,12,12,'round'],[973,400,12,12,'round'],[1082,485,12,12,'round']
].map(([x,y,rx,ry,shape],i)=>({id:'d-reception-table-'+i,centre:[x,y],rx,ry,shape,room:'reception'}));
export const FIG76={sourceId:'SB1911',pdfPage:264,figure:76,controls:f76Controls,checks:f76Checks,fit:f76Fit,checkReport:registrationResiduals(f76Fit,f76Checks),tables:[...sampled,...reception]};
