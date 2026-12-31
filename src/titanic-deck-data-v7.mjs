// Hand-interpreted 1911 Shipbuilder Plate IV pixels. Source: SB1911,
// page index 319, 2001 x 1008. Only factual room uses and coarse outlines
// are claimed. Doors/fixture placement, blocked bands and heights estimated.
import {DECKS as V6,STAIR_ENDPOINTS as V6_ENDPOINTS} from './titanic-world-v6.mjs';
import {SURVEY_DECKS} from './titanic-survey.mjs';
import {cDeckPoint,dDeckPoint,previousCPointToV7,FIG76} from './titanic-registration-v7.mjs';
import {compileWallPaths,createInterior,canStand} from './interior-geometry.mjs';

const outline=id=>SURVEY_DECKS.find(d=>d.id===id).outline[0];
const mapRing=(ring,map)=>ring.map(map);
function clipHalf(ring,axis,at,sign){
 const inside=p=>sign*(p[axis]-at)>=-1e-8;
 const out=[];
 for(let i=0;i<ring.length;i++){
  const a=ring[i],b=ring[(i+1)%ring.length],ia=inside(a),ib=inside(b);
  if(ia)out.push(a);
  if(ia!==ib){const t=(at-a[axis])/(b[axis]-a[axis]);out.push(a.map((v,k)=>v+t*(b[k]-v)));}
 }
 return out.filter((p,i)=>!i||Math.hypot(...p.map((v,k)=>v-out[i-1][k]))>1e-8)
  .filter((p,i,a)=>i!==a.length-1||Math.hypot(...p.map((v,k)=>v-a[0][k]))>1e-8);
}
function clipRange(ring,x0,x1){return clipHalf(clipHalf(ring,0,x0,1),0,x1,-1);}
const rectangle=(x0,y0,x1,y1)=>[[x0,y0],[x1,y0],[x1,y1],[x0,y1]];
const polygon=(cx,cy,rx,ry,n=12)=>Array.from({length:n},(_,i)=>[cx+rx*Math.cos(i*2*Math.PI/n),cy+ry*Math.sin(i*2*Math.PI/n)]);

// A common builder keeps the source pixel register and the world model
// separate. Emit only metre-valued geometry to collision/render code.
function makePlan(id,map,boundary,height){
 const walls=[],obstacles=[],stations=[];
 const path=(name,points,openings=[],type='wall',h=height)=>{
  const doors=openings.map(([from,to,description='Interpreted access gap',evidence='inferred'])=>({edge:0,from,to,evidence,description}));
  walls.push({id:name,points:mapRing(points,map),height:h,kind:type,doors});
 };
 const ring=(name,kind,points,h=height,fixture,source)=>obstacles.push({id:name,kind,height:h,ring:mapRing(points,map),...(fixture?{fixture}:{}),...(source?{source}:{})});
 const box=(name,kind,x0,y0,x1,y1,h,fixture,source)=>ring(name,kind,rectangle(x0,y0,x1,y1),h,fixture,source);
 const disc=(name,kind,x,y,rx,ry,h,fixture,source)=>ring(name,kind,polygon(x,y,rx,ry),h,fixture,source);
 const station=(key,name,point,look)=>{
  const position=map(point),target=map(look);
  stations.push({deck:id,id:key,name,position,yaw:Math.atan2(target[0]-position[0],target[1]-position[1])});
 };
 const build=(baseY,sourceWalls=[],sourceObstacles=[],sourceDoors=[],sourceStations=[])=>{
  const cc=compileWallPaths(walls);
  const model=createInterior({boundary:mapRing(boundary,map),walls:[...sourceWalls,...cc.walls],obstacles:[...sourceObstacles,...obstacles],baseY,railHeight:height});
  const result={id,plate:'IV',model:{...model,doors:[...sourceDoors,...cc.doors]},stations:[...sourceStations,...stations]};
  for(const s of result.stations)if(!canStand(model,s.position))throw new RangeError('Blocked v0.7 viewpoint: '+id+' '+s.id);
  return result;
 };
 return {path,ring,box,disc,station,build};
}

function splitRingAtX(ring,values){
 const out=[];
 for(let i=0;i<ring.length;i++){
  const a=ring[i],b=ring[(i+1)%ring.length];out.push(a);
  const ts=values.map(x=>(x-a[0])/(b[0]-a[0])).filter(t=>t>1e-8&&t<1-1e-8).sort((a,b)=>a-b);
  ts.forEach(t=>out.push(a.map((v,j)=>v+(b[j]-v)*t)));
 }
 return out;
}
const cHull=splitRingAtX(outline('c'),[290,420,1540,1656]),c=makePlan('c',cDeckPoint,cHull,2.65);
// Stern steering/capstan equipment not walkable. Aft third-class rooms
// and well traced at compartment level, not a machinery reconstruction.
c.ring('c-stern-gear','machinery',clipRange(cHull,60,184));
c.path('c-third-smoke-forward',[[260,339],[260,390]],[[.4,.59,'Smoke room nominal aperture']]);
c.path('c-third-smoke-inner',[[185,411],[251,411]],[[.38,.53]]);
c.path('c-third-general-inner',[[185,432],[251,432]],[[.37,.52]]);
c.path('c-third-general-forward',[[260,448],[260,500]],[[.32,.51]]);
c.box('c-aft-third-stair','stairs',251,391,292,447,1.15);
c.box('c-hatch-6','hatch',295,389,318,438,1.05);
c.box('c-hatch-5','hatch',351,389,376,438,1.05);
c.disc('c-aft-crane-port','machinery',395,365,9,9,1.7);
c.disc('c-aft-crane-starboard','machinery',395,459,9,9,1.7);
c.station('third-smoke','Aft third-class smoking room',[220,378],[250,378]);
c.station('third-general','Aft third-class general room',[220,460],[249,460]);
c.station('aft-well','After well deck · hatchways',[330,359],[350,412]);

// Second-class library at the middle of the promenade; adjacent stair
// shafts remain blocked. The door gaps are illustrative, not a schedule.
c.box('c-aft-second-stair','stairs',381,391,413,445,1.15);
c.box('c-forward-second-stair','stairs',544,390,573,444,1.15);
c.path('c-library-port',[[450,354],[540,354]],[[61/90,69/90,'Nominal library door from promenade']]);
c.path('c-library-starboard',[[450,476],[540,476]],[[.40,.49]]);
c.path('c-library-aft',[[450,354],[450,476]],[[.33,.41]]);
c.path('c-library-forward',[[540,354],[540,476]],[[.76,.84]]);
c.box('c-library-table-1','furniture',475,384,489,395,.77,'table');
c.box('c-library-table-2','furniture',502,432,516,443,.77,'table');
c.box('c-library-bookcase','furniture',458,460,486,465,1.70,'cabinet');
c.station('library','Second Class Library',[510,405],[480,390]);
c.station('second-promenade','Second-class port promenade',[480,340],[565,340]);

// Cabin house, service/engine casings and longitudinal alleyways. Use
// clipped outboard bands to prevent fictitious hull-side passages.
for(const [id,x0,x1] of [['aft-port',580,660],['mid-port',684,1002]]){
 c.ring('c-'+id+'-band','cabins',clipHalf(clipRange(cHull,x0,x1),1,355,-1));
}
c.ring('c-aft-starboard-band','cabins',clipHalf(clipRange(cHull,580,1002),1,473,1));
c.path('c-port-house-entry',[[580,355],[580,366]],[[.12,.87,'Inquiry identifies access into port alleyway']]);
c.path('c-starboard-house-entry',[[580,464],[580,473]],[[.08,.92,'Inquiry identifies access into starboard alleyway']]);
c.box('c-aft-service','service',580,366,625,464);
c.box('c-turbine-engine-casing','casing',631,367,731,464);
c.box('c-aft-first-stair','stairs',749,394,784,437,1.15);
c.box('c-engine-and-boiler-casing','casing',770,367,989,464);
// Additional first-class cabin study. It occupies a plausible band from the
// 1911 plan; actual cabin numbers, fixture sizes and allocation unknown.
c.path('c-cabin2-aft',[[660,321],[660,355]]);
c.path('c-cabin2-forward',[[684,321],[684,355]]);
c.path('c-cabin2-entry',[[660,355],[684,355]],[[.375,.75]]);
c.box('c-cabin2-bed','furniture',662,324,670,340,.55,'bed');
c.box('c-cabin2-wardrobe','furniture',678,324,682,330,1.9,'cabinet');
c.box('c-cabin2-washstand','furniture',678,341,682,346,.82,'washstand');
c.station('cabin-aft','Illustrative furnished cabin · aft range',[673,346],[665,330]);
c.station('midship-port','First-class port alleyway · amidships',[900,360],[1000,360]);
c.station('midship-starboard','First-class starboard alleyway · amidships',[900,468.5],[1000,468.5]);
c.station('aft-first-stair','Aft first-class staircase frontage',[743,414],[760,414]);

// Close the narrow slivers behind the previous central cabin blocks. These
// are block-outs, not new passenger rooms; keep the demonstration cabin door.
for(const [id,x0,x1,y,sign] of [
 ['mid-port',1002,1204,321,-1],['fore-port',1207,1299,321,-1],['fore-port-2',1322,1512,326,-1],
 ['mid-starboard',1002,1204,506,1],['fore-starboard',1262,1512,502,1]
])c.ring('c-shell-fill-'+id,'cabins',clipHalf(clipRange(cHull,x0,x1),1,y,sign));
// Forward well and hatchways, under the break in B Deck. Crew compartments,
// anchor gear and the pointed fore-end remain explicitly inaccessible.
// The source deckhouse ends at the forward well. Its precise class-access
// doorway arrangement is unresolved: leave a closed partition and offer the
// separate well viewpoint, rather than invent a through route.
const forwardEnds=cHull.filter(p=>Math.abs(p[0]-1540)<1e-8).sort((a,b)=>a[1]-b[1]);
c.path('c-forward-house-limit',[forwardEnds[0],forwardEnds.at(-1)],[],'boundary');
c.box('c-forward-bunker-hatch','hatch',1575,389,1601,431,1.1);
c.box('c-forward-hatch-2','hatch',1621,389,1651,431,1.1);
c.disc('c-forward-crane-port','machinery',1562,364,10,10,1.8);
c.disc('c-forward-crane-starboard','machinery',1562,459,10,10,1.8);
c.ring('c-forecastle-crew-machinery','service',clipRange(cHull,1656,1920));
c.station('forward-well','Forward well deck · hatchways',[1585,361],[1625,409]);

// Migrate the v0.6 central trace into the new frame without re-keying it.
const old=V6.c;
const migrate=s=>({...s,a:previousCPointToV7(s.a),b:previousCPointToV7(s.b)});
const migrateStation=s=>{
 const position=previousCPointToV7(s.position),p=previousCPointToV7([s.position[0]+Math.sin(s.yaw),s.position[1]+Math.cos(s.yaw)]);
 return {...s,position,yaw:Math.atan2(p[0]-position[0],p[1]-position[1])};
};
const cOldObs=old.model.obstacles.map(o=>({...o,ring:o.ring.map(previousCPointToV7),
 ...(o.id==='c-bed'?{fixture:'bed'}:o.id==='c-wardrobe'?{fixture:'cabinet'}:{})}));
const cBuilt=c.build(old.model.baseY,old.model.walls.map(migrate),cOldObs,old.model.doors.map(migrate),old.stations.map(migrateStation));
const cSegments=cBuilt.model.segments.map(s=>{
 if(!s.id.startsWith('perimeter:'))return s;
 const i=Number(s.id.split(':')[1]),x=(cHull[i][0]+cHull[(i+1)%cHull.length][0])/2;
 return (x>=290&&x<=420)||(x>=1540&&x<=1656)?{...s,height:1.1,kind:'bulwark'}:s;
});
export const C_DECK={...cBuilt,model:{...cBuilt.model,segments:cSegments},name:'C Deck · full-length compartment study'};
export const C_LANDING=C_DECK.stations.find(s=>s.id===V6_ENDPOINTS.c[0].id);

// D Deck: first-class compartment study only, not the entire D Deck.
// The central drop is the 10 ft 6 in quoted in the 1912 inquiry. Sheer
// and changing deck separation at the ends are deliberately not modelled.
const dHull=clipRange(outline('d'),900,1540),d=makePlan('d',dDeckPoint,dHull,3.02);
const dy=C_DECK.model.baseY-10.5*.3048;
d.box('d-aft-boiler','casing',900,611,970,655,3.02);
d.box('d-forward-boiler','casing',1102,610,1205,650,3.02);
d.path('d-saloon-aft-port',[[910,539],[910,611]],[[.62,.77]]);
d.path('d-saloon-aft-starboard',[[910,655],[910,730]],[[.40,.55]]);
// Two nominal doors connect the reception room with the dining saloon.
d.path('d-saloon-port-partition',[[1150,535],[1150,610]],[[66/75,1,'Figure 76 inner aisle aperture, approximate scale','drawn']]);
d.path('d-saloon-starboard-partition',[[1150,650],[1150,727]],[[0,14/77,'Figure 76 inner aisle aperture, approximate scale','drawn']]);
d.box('d-grand-stair-lifts','stairs',1240,610,1289,650,1.15);
d.path('d-entrance-port',[[1260,535],[1260,590]],[[.45,.64]]);
d.path('d-entrance-starboard',[[1260,669],[1260,725]],[[.43,.63]]);
d.path('d-entrance-forward-port',[[1260,590],[1312,590]],[[.55,.75]]);
d.path('d-entrance-forward-starboard',[[1260,669],[1312,669]],[[.55,.75]]);
// D first-class cabin range ahead of reception.
d.ring('d-port-cabins','cabins',clipHalf(clipRange(dHull,1320,1360),1,580,-1));
d.ring('d-port-cabins-forward','cabins',clipHalf(clipRange(dHull,1384,1534),1,580,-1));
d.ring('d-starboard-cabins','cabins',clipHalf(clipRange(dHull,1320,1534),1,680,1));
d.box('d-forward-service-casing','casing',1320,591,1534,669);
d.path('d-cabin-aft',[[1360,536],[1360,580]]);
d.path('d-cabin-forward',[[1384,536],[1384,580]]);
d.path('d-cabin-entry',[[1360,580],[1384,580]],[[.38,.75]]);
d.box('d-cabin-bed','furniture',1362,540,1370,555,.55,'bed');
d.box('d-cabin-wardrobe','furniture',1378,540,1382,547,1.9,'cabinet');
d.box('d-cabin-washstand','furniture',1378,558,1382,564,.82,'washstand');

// Register the selected Fig. 76 actual table centres. Chairs are approximate
// four-seat samples, not a complete furniture or seating inventory.
for(const t of FIG76.tables){
 const [x,y]=FIG76.fit.map(t.centre),rx=t.ry*FIG76.fit.scale,ry=t.rx*FIG76.fit.scale;
 if(t.shape==='rect')d.box(t.id,'furniture',x-rx,y-ry,x+rx,y+ry,.76,'table','SB1911-F76');
 else d.disc(t.id,'furniture',x,y,rx,ry,.76,'table','SB1911-F76');
 const chair=2.15,sep=3.8;
 for(const [j,dx,dy] of [[0,-rx-sep,0],[1,rx+sep,0],[2,0,-ry-sep],[3,0,ry+sep]]){
  // Keep chair back orientation tied to the D pixel axes.
  const id=t.room==='dining'?'d-chair-'+t.id.slice('d-table-'.length)+'-'+j:'d-chair-'+(100+Number(t.id.slice('d-reception-table-'.length)))+'-'+j;
  // Omit three schematic seats that would overlap a column, divider or
  // another chair in the approximate registration. Table centres stay fixed.
  if(['d-chair-8-3','d-chair-19-2','d-chair-18-1'].includes(id))continue;
  d.box(id,'furniture',x+dx-chair,y+dy-chair,x+dx+chair,y+dy+chair,.46,'chair');
 }
}
// Two of the documented outer recessed-bay partitions (Figure 76). They
// are interpreted as low dividers rather than inventing exact masonry.
for(const [id,a,b] of [
 ['port-a',[255,1074],[405,1074]],['port-b',[255,1415],[405,1415]],
 ['starboard-a',[1113,1074],[962,1074]],['starboard-b',[1113,1415],[962,1415]]
])d.path('d-dining-bay-'+id,[FIG76.fit.map(a),FIG76.fit.map(b)],[],'partition',1.9);
// A pair of representative settees in documented reception seating areas.
for(const [i,p] of [[0,[427,207]],[1,[955,207]]]){
 const [x,y]=FIG76.fit.map(p);d.box('d-reception-settee-'+i,'furniture',x-2.8,y-6.8,x+2.8,y+6.8,.8,'settee');
}
for(const [i,x,y] of [[0,990,602],[1,1064,602],[2,990,660],[3,1064,660],[4,1219,603],[5,1219,661]])
 d.disc('d-column-'+i,'column',x,y,1.65,1.65,3.02);
d.station('reception','First Class Reception Room',[1210,579],[1236,630]);
d.station('dining','First Class Dining Saloon',[1008,690],[1118,699]);
d.station('dining-port','Dining saloon · port aisle',[964,585],[1125,585]);
d.station('dining-centre','Dining saloon · central aisle',[1010,630],[1090,630]);
d.station('entrance','First-class entrance',[1299,628],[1240,630]);
d.station('cabin','Illustrative furnished cabin',[1373,568],[1366,545]);
d.station('forward-corridor','Forward cabin corridor',[1450,585.5],[1330,585.5]);
d.station('stairfoot-d','Grand Staircase · D landing',[1236,642],[1255,642]);
export const D_DECK={...d.build(dy),name:'D Deck · first-class reception and dining'};
export const D_LANDING=D_DECK.stations.find(s=>s.id==='stairfoot-d');
