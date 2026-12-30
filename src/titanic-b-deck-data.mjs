// Plate IV, June 1911 shared design. Coordinates at 108 dpi, as in v0.3.
// The central bridge section only; detached poop/forecastle are not walkable.
// Blocked cabin/service bands are intentionally not individual room reconstructions.
const wallPaths=[],obstacles=[],stations=[];
const path=(id,points,doors=[],height=2.65)=>wallPaths.push({id,points,doors,height});
function axial(id,a,b,openings=[]){
  const k=a[0]===b[0]?1:0;
  path(id,[a,b],openings.map(([lo,hi,evidence='inferred'])=>({edge:0,from:(lo-a[k])/(b[k]-a[k]),to:(hi-a[k])/(b[k]-a[k]),evidence,description:'Nominal aperture, 1911 interpretation'})));
}
const h=(id,u0,u1,v,doors)=>axial(id,[u0,v],[u1,v],doors);
const v=(id,u,v0,v1,doors)=>axial(id,[u,v0],[u,v1],doors);
const block=(id,name,ring,height=2.65,kind='service')=>obstacles.push({id,name,ring,height,kind});
const rect=(id,name,u0,v0,u1,v1,height,kind)=>block(id,name,[[u0,v0],[u1,v0],[u1,v1],[u0,v1]],height,kind);
const station=(id,name,pixel,look)=>stations.push({id,name,pixel,look});

// Aft second-class entrance and smoking room; adjacent small service rooms.
rect('aft-second-stair','Second-class staircase and lift',385,160,435,206,1.15,'stairs');
rect('second-bar','Second-class bar and service',446,112,465,144);
rect('smoking-lavatory','Smoking-room lavatories',446,216,465,247);
h('smoking-top',465,525,115,[[505,513]]);
v('smoking-aft',450,145,215,[[167,175],[194,202]]);
h('smoking-bottom',465,525,247,[[506,514]]);
v('smoking-forward',525,115,247,[[153,161,'drawn'],[209,217,'drawn']]);
v('second-entrance-aft-upper',538,123,158,[[135,143]]);
v('second-entrance-aft-lower',538,204,233,[[216,224]]);
h('second-entrance-top',525,565,124,[[537,545]]);
h('second-entrance-bottom',525,565,233,[[537,545]]);
rect('second-restaurant-stair','Second-class staircase between entrance and restaurant',546,163,578,205,1.15,'stairs');
// Restaurant and aft service block, 1911 arrangement. Curved bays simplified.
path('restaurant-port',[[565,124],[598,124],[606,116],[619,116],[630,124],[662,124]],[{edge:0,from:.36,to:.62,evidence:'inferred'}]);
path('restaurant-starboard',[[565,233],[598,233],[606,241],[619,241],[630,233],[662,233]],[{edge:0,from:.36,to:.62,evidence:'inferred'}]);
v('restaurant-entrance-top',565,124,163,[[144,152]]);
v('restaurant-entrance-bottom',565,205,233,[[213,221]]);
rect('restaurant-pantry','Pantry / scullery / galley and turbine casing',650,113,723,205,2.65,'service');
rect('restaurant-store','Wine room and cabins',662,216,723,233,2.65,'service');
v('restaurant-forward-return',650,205,216,[[206,214]]);

// First-class accommodation, grouped into blocked cabin banks. The corridors
// on their inboard sides and outboard promenades are walking areas.
for(const [side,y1,y2] of [['port',112,151],['starboard',205,247]]){
 for(const [i,[left,right]] of [[740,812],[819,903],[903,992],[1000,1085],[1092,1208]].entries()){
  rect('cabins-'+side+'-'+i,'Unmodelled first-class cabin range',left,y1,right,y2,2.65,'cabins');
 }
 for(const [i,[left,right]] of [[1278,1332],[1337,1402],[1407,1463],[1468,1528]].entries()){
  rect('forward-cabins-'+side+'-'+i,'Unmodelled forward cabin range',left,side==='port'?108:204,right,side==='port'?154:243,2.65,'cabins');
 }
}
// Principal casings and the aft stair well.
block('aft-first-stair','Aft first-class staircase and lifts',[[752,166],[760,158],[791,158],[791,199],[759,199],[752,190]],1.15,'stairs');
rect('aft-engine','Engine casing',791,159,849,199,2.65,'casing');
rect('boiler-aft','Aft boiler casing and service rooms',856,159,994,199,2.65,'casing');
rect('mid-cabins','Central cabins and service rooms',1001,158,1085,199,2.65,'service');
rect('boiler-mid','Forward boiler casing and services',1093,158,1208,198,2.65,'casing');

// Forward first-class entrance and stair/lift enclosure.
h('first-entrance-port',1208,1278,122,[[1231,1241,'drawn']]);
h('first-entrance-starboard',1208,1278,234,[[1231,1241,'drawn']]);
v('first-entrance-aft-port',1208,122,151,[[130,138,'inferred']]);
v('first-entrance-aft-starboard',1208,205,234,[[218,226,'inferred']]);
block('grand-stair-lifts','Forward staircase and lift shafts (guided stair access only)',[[1241,166],[1249,155],[1294,155],[1294,200],[1249,200],[1241,190]],1.15,'stairs');
rect('forward-service','Forward service rooms',1316,158,1333,199,2.65,'service');
rect('forward-boiler','Boiler and fan casing',1340,158,1490,199,2.65,'casing');
rect('forward-end','Forward central cabins',1501,156,1528,201,2.65,'cabins');
// Detail lines of the perimeter screen(s) will be rendered separately.
station('second-promenade','Second-class promenade',[485,104],[625,104]);
station('second-smoking','Second Class Smoking Room',[485,181],[516,181]);
station('restaurant','Restaurant (1911 arrangement)',[615,179],[650,179]);
station('aft-first-promenade','Aft first-class promenade',[735,99],[1000,96]);
station('first-corridor','First-class cabin corridor',[980,154.8],[1110,154.8]);
station('first-entrance','Forward first-class entrance',[1224,176],[1240,178]);
station('forward-promenade','Forward first-class promenade',[1450,93],[1290,93]);
station('starboard-promenade','Starboard promenade',[1000,260],[800,260]);
station('forward-corridor','Forward cabin corridor',[1450,202],[1300,202]);

// Additional short, nominal wall traces along the cabin-group corridors.
// Groups themselves are solid; these lines represent adjacent transit partitions.
for(const [i,[u0,u1]] of [[725,740],[812,819],[994,1001],[1085,1092]].entries()){
 h('port-cross-return-'+i,u0,u1,112);
 h('starboard-cross-return-'+i,u0,u1,247);
}
export const B_DECK_PLAN={sourceId:'SB1911',plate:'IV',pdfPage:319,wallPaths,obstacles,stations,railHeight:1.1,
 historicalStatus:'1911 shared design; major differences to Titanic’s revised B Deck not modelled'};
