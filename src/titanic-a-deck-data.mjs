// First detailed hand trace of The Shipbuilder Plate III, June 1911.
// All coordinates are source pixels in the v0.3 1983 x 1008 sheet.
// Approximate centre-lines, not measured as-fitted walls. All gaps are
// nominal widths; "drawn" means a door symbol is discernible, "inferred"
// means the connection/width is interpreted where the scan is ambiguous.
const walls=[],obstacles=[],stations=[];
const p=(id,points,doors=[],height=2.65)=>walls.push({id,points,doors,height});
function axial(id,a,b,gaps=[]){
  const k=a[0]===b[0]?1:0;
  const doors=gaps.map(([lo,hi,evidence='drawn',description=''])=>({
    edge:0,from:(lo-a[k])/(b[k]-a[k]),to:(hi-a[k])/(b[k]-a[k]),evidence,description
  }));
  p(id,[a,b],doors);
}
const h=(id,u0,u1,v,gaps)=>axial(id,[u0,v],[u1,v],gaps);
const v=(id,u,v0,v1,gaps)=>axial(id,[u,v0],[u,v1],gaps);
const block=(id,name,ring,height=2.65,kind='casing')=>obstacles.push({id,name,ring,height,kind});
const rect=(id,name,u0,v0,u1,v1,height,kind)=>block(id,name,[[u0,v0],[u1,v0],[u1,v1],[u0,v1]],height,kind);
const station=(id,name,pixel,look)=>stations.push({id,name,pixel,look});

// Stern: veranda/palm courts, stepped bay windows and smoking room.
p('veranda-port-bay',[[522,812],[534,812],[542,803],[566,803],[576,812],[585,812],[585,818]]);
v('veranda-port-aft',522,812,855,[[835,843,'inferred','Promenade access interpretation']]);
p('veranda-starboard-bay',[[522,942],[534,942],[542,951],[567,951],[577,942],[585,942],[585,935]]);
v('veranda-starboard-aft',522,898,942,[[918,926,'inferred','Promenade access interpretation']]);
v('veranda-port-smoke',585,818,855,[[839,847,'inferred','Connection from palm court']]);
v('veranda-starboard-smoke',585,898,935,[[908,916,'inferred','Connection from palm court']]);
p('smoking-port-bays',[[585,818],[598,818],[608,809],[634,809],[643,818],[669,818],[682,809],[705,809],[714,818],[722,818]]);
p('smoking-starboard-bays',[[585,935],[598,935],[608,943],[635,943],[644,935],[669,935],[681,943],[705,943],[714,935],[722,935]]);
// Combined stair/fan/lavatory/service spaces. No public access simulated.
block('aft-service','Aft service and stair enclosure',[[503,847],[522,847],[522,855],[596,855],[596,898],[522,898],[522,910],[503,910]],2.65,'service');
rect('smoking-service','Turbine casing and service block',662,855,722,898,2.65,'service');
v('smoking-to-entrance-port',722,818,855,[[834,842,'drawn','Smoking room doorway']]);
v('smoking-to-entrance-starboard',722,898,935,[[900,908,'drawn','Smoking room doorway']]);

// Aft first-class entrance and passages around engine/boiler casings.
h('aft-entrance-port',722,755,818,[[734,742,'drawn','Promenade doorway']]);
p('aft-entrance-port-step',[[755,818],[755,807],[790,807],[790,842]]);
h('aft-entrance-starboard',722,755,935,[[734,742,'drawn','Promenade doorway']]);
p('aft-entrance-starboard-step',[[755,935],[755,944],[790,944],[790,919]]);
h('aft-port-passage',790,904,842,[[855,863,'drawn','Promenade doorway']]);
h('aft-starboard-passage',790,904,919,[[855,863,'drawn','Pantry/bar passage']]);
block('aft-stair-engine','Aft staircase and engine casing',[[743,866],[750,855],[841,855],[841,898],[750,898],[743,887]],2.65,'casing');
rect('mid-boiler','Boiler and fan casing',866,855,964,898,2.65,'casing');
v('pantry-aft-wall',841,898,919,[[905,913,'inferred','Pantry door interpretation']]);
h('pantry-top',841,866,898);
v('pantry-forward-wall',904,898,919,[[903,911,'drawn','Pantry/bar doorway']]);
rect('cloak-room','Cloak room (interior not modelled)',904,817,931,842,2.65,'service');
rect('dark-room','Dark room (interior not modelled)',904,919,931,935,2.65,'service');

// Lounge, reading and writing room, and connecting corridor.
v('lounge-aft-port',931,842,855,[[845,852,'drawn','Lounge door']]);
v('lounge-aft-starboard',931,898,919,[[903,911,'drawn','Lounge door']]);
p('lounge-port-bays',[[931,817],[952,817],[961,809],[981,809],[990,817],[1011,817],[1020,808],[1040,808],[1049,817],[1056,817]]);
p('lounge-starboard-bays',[[931,935],[952,935],[961,943],[981,943],[990,935],[1011,935],[1020,943],[1040,943],[1049,935],[1056,935]]);
v('lounge-reading-separator',1056,817,898);
v('lounge-starboard-return',1056,909,935);
p('reading-port-bay',[[1056,817],[1068,817],[1078,811],[1087,809],[1097,811],[1108,817],[1140,817],[1140,855]]);
h('reading-corridor-wall',1056,1111,898,[[1086,1094,'drawn','Reading and writing room doorway']]);
rect('forward-boiler-aft','Boiler/fan casing between lounge and entrance',1111,855,1208,898,2.65,'casing');
h('corridor-starboard-wall',1056,1208,909);

// Forward first-class entrance / Grand Staircase and lift openings.
v('forward-entrance-aft-port',1208,817,855,[[821,829,'drawn','Promenade doorway']]);
h('forward-entrance-port',1208,1277,817,[[1235,1243,'drawn','Promenade doorway']]);
v('forward-entrance-aft-starboard',1208,909,932,[[916,924,'drawn','Promenade doorway']]);
h('forward-entrance-starboard',1208,1277,932,[[1235,1243,'drawn','Promenade doorway']]);
block('grand-stair-lifts','Forward Grand Staircase and lift shafts (blocked)',[[1240,866],[1248,855],[1290,855],[1290,898],[1248,898],[1240,887]],1.15,'stairs');
rect('forward-service-aft','Service and lavatory compartments',1310,855,1324,898,2.65,'service');
rect('forward-boiler','Forward boiler casing, fans, service spaces',1332,855,1468,898,2.65,'casing');
rect('forward-service-bow','Service/cabin subdivisions not opened',1475,855,1506,898,2.65,'service');

// Cabin bands: principal wall lines and interpreted openings. Small paired
// cabins are deliberately simplified rather than assigning exact numbers.
p('forward-port-exterior',[[1277,817],[1277,808],[1506,808],[1506,855]]);
p('forward-starboard-exterior',[[1277,932],[1277,941],[1506,941],[1506,898]]);
v('forward-three-port-aft',1277,817,835,[[823,830,'inferred','Triple cabin door interpretation']]);
h('forward-three-port-bottom',1277,1301,835);
v('forward-three-port-fore',1301,808,835);
v('forward-three-starboard-aft',1277,915,932,[[921,928,'inferred','Triple cabin door interpretation']]);
h('forward-three-starboard-top',1277,1301,915);
v('forward-three-starboard-fore',1301,915,941);
// Trace the four paired cabin groups on both sides. Short cross-passages
// separate them and are left open at the corridor ends as on the sheet.
const groups=[[1301,1356,1323],[1363,1406,1384],[1413,1457,1435],[1463,1506,1484]];
for(const [i,[left,right,mid]] of groups.entries()){
  for(const [side,top,bottom,split,doorCentres] of [
    ['port',808,844,827,[817,836]],['starboard',907,941,923,[915,932]]
  ]){
    const tag='cabins-'+side+'-'+(i+1),open=centre=>[centre-3.5,centre+3.5,'inferred','Cabin door location/width interpreted from plate'];
    // Left/right ends face the narrow cross-passage; the centre partition
    // separates paired rooms rather than allowing a route through cabins.
    const leftTop=i===0&&side==='port'?835:top;
    const leftBottom=i===0&&side==='starboard'?915:bottom;
    if(leftBottom-leftTop>1){
      const gaps=doorCentres.filter(c=>c-3.5>=leftTop&&c+3.5<=leftBottom).map(open);
      v(tag+'-left',left,leftTop,leftBottom,gaps);
    }
    if(i<groups.length-1)v(tag+'-right',right,top,bottom,doorCentres.map(open));
    v(tag+'-middle',mid,top,bottom);
    h(tag+'-split',left,right,split);
    if(side==='port')h(tag+'-corridor-edge',left,right,bottom,[[mid-10,mid-3,'inferred','Lower cabin access'],[mid+3,mid+10,'inferred','Lower cabin access']]);
    else h(tag+'-corridor-edge',left,right,top,[[mid-10,mid-3,'inferred','Upper cabin access'],[mid+3,mid+10,'inferred','Upper cabin access']]);
  }
}

station('aft-promenade','Aft promenade',[500,930],[550,930]);
station('veranda','Veranda and palm court',[550,830],[580,830]);
station('smoking','First Class Smoking Room',[615,838],[700,838]);
station('aft-entrance','Aft first-class entrance',[733,833],[772,833]);
station('lounge','First Class Lounge',[993,866],[1000,932]);
station('reading','Reading and Writing Room',[1090,837],[1090,893]);
station('corridor','First-class corridor',[1160,903.5],[1060,903.5]);
station('grand-stair','Forward entrance / Grand Staircase',[1223,867],[1260,870]);
station('forward-corridor','Forward cabin corridor',[1390,849.5],[1460,849.5]);
station('forward-promenade','Forward promenade',[1470,792],[1300,792]);
station('starboard-promenade','Starboard promenade',[1080,955],[980,955]);

export const A_DECK_PLAN={
  sourceId:'SB1911',plate:'III',pdfPage:317,sourceVersion:'1911 shared Olympic/Titanic design',
  historicalStatus:'preliminary trace, not verified April 1912 as fitted',
  wallHeight:2.65,railHeight:1.1,wallPaths:walls,obstacles,stations
};
