// Original schematic ship geometry. X = starboard, Y = up from keel,
// Z = forward. Major dimensions are metres, not a measured hull-lines plan.
export const TITANIC=Object.freeze({
  length:269.06,beam:28.194,height:53.34,target:Object.freeze([0,23,0])
});

const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const radians=degrees=>degrees*Math.PI/180;

export function orbitCamera({azimuth=65,elevation=15,distance=345}={}){
  if(![azimuth,elevation,distance].every(Number.isFinite))throw new RangeError('Invalid orbit');
  const a=radians(azimuth),e=radians(clamp(elevation,3,80)),d=clamp(distance,180,700);
  const [x,y,z]=TITANIC.target;
  return {
    x:x+d*Math.cos(e)*Math.sin(a),
    y:y+d*Math.sin(e),
    z:z+d*Math.cos(e)*Math.cos(a),
    yaw:a+Math.PI,pitch:-e
  };
}

// Explicit feature edges are independent of the triangulation: internal
// diagonals do not appear in drawings, while faces still mask distant lines.
class MeshBuilder {
  faces=[];
  edges=[];
  #edgeKeys=new Set();
  edge(a,b){
    const key=p=>p.map(v=>v.toFixed(7)).join(',');
    const A=key(a),B=key(b),id=[A,B].sort().join('|');
    if(A===B||this.#edgeKeys.has(id))return;
    this.#edgeKeys.add(id);this.edges.push({a,b});
  }
  polygon(kind,vertices){
    for(let i=1;i<vertices.length-1;i++){
      const a=vertices[0],b=vertices[i],c=vertices[i+1];
      const u=b.map((v,k)=>v-a[k]),v=c.map((n,k)=>n-a[k]);
      if(Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])>1e-8)
        this.faces.push({kind,vertices:[a,b,c]});
    }
  }
  ring(vertices){vertices.forEach((a,i)=>this.edge(a,vertices[(i+1)%vertices.length]));}
  box(kind,x0,x1,y0,y1,z0,z1){
    const low=[[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]];
    const high=low.map(([x,,z])=>[x,y1,z]);
    this.prism(kind,low,high);
  }
  prism(kind,low,high,vertical=true){
    this.polygon(kind,low);this.polygon(kind,high);
    this.ring(low);this.ring(high);
    for(let i=0;i<low.length;i++){
      const j=(i+1)%low.length;
      this.polygon(kind,[low[i],low[j],high[j],high[i]]);
      if(vertical)this.edge(low[i],high[i]);
    }
  }
  rectangle(kind,points){
    this.polygon(kind,points);this.ring(points);
  }
}

function hull(mesh){
  const half=TITANIC.length/2,b=TITANIC.beam/2;
  // Each station defines half-breadth and sheer (top of hull). Ends are
  // slightly blunt to avoid degenerate polygons; the foredeck rises.
  const stations=[
    [-half,.4,19],[-128,4.8,19],[-118,9.9,19],[-100,b,18],
    [-75,b,18],[-40,b,18],[0,b,18],[40,b,18],[75,b,18],
    [90,b,18],[105,10.5,20],[119,6.2,21],[130,2.1,22],[half,.25,22]
  ];
  // Rings are ordered port keel -> port side -> starboard -> starboard keel.
  const section=([z,w,top])=>[
    [-w*.38,0,z],[-w*.85,3,z],[-w,8,z],[-w,13,z],[-w,top,z],
    [w,top,z],[w,13,z],[w,8,z],[w*.85,3,z],[w*.38,0,z]
  ];
  const rings=stations.map(section);
  mesh.polygon('hull',rings[0]);mesh.polygon('hull',rings.at(-1));
  mesh.ring(rings[0]);mesh.ring(rings.at(-1));
  for(let i=0;i<rings.length-1;i++){
    const a=rings[i],b=rings[i+1];
    for(let k=0;k<a.length;k++){
      const j=(k+1)%a.length;
      mesh.polygon('hull',[a[k],a[j],b[j],b[k]]);
      // Keel, waterline, sheer and bilge lines; no tessellation diagonals.
      if([0,2,3,4,5,6,7,9].includes(k))mesh.edge(a[k],b[k]);
    }
  }
}

function superstructure(mesh){
  // Long stepped deckhouses and wheelhouse. Bow is positive Z.
  const layers=[
    [-11.8,11.8,18,22,-93,92],
    [-10.4,10.4,22,26,-79,82],
    [-8.8,8.8,26,29,-62,66],
    [-11,11,26,29,66,82],
    [-8,8,29,32,67,78]
  ];
  layers.forEach((bounds,i)=>mesh.box('deckhouse-'+i,...bounds));
  mesh.box('forecastle',-5,5,20,23,105,118);
  mesh.box('poop-deck',-6,6,19,22,-124,-110);

  // Repeated apertures are linework on the visible outer surfaces.
  for(const sign of [-1,1]){
    const port=(x,y,z,w,h)=>mesh.ring([[x,y,z],[x,y,z+w],[x,y+h,z+w],[x,y+h,z]]);
    for(let z=-93;z<=88;z+=4.4)port(sign*(TITANIC.beam/2+.005),14,z,1,1);
    for(let z=-89;z<=85;z+=4.2)port(sign*11.805,19,z,1.8,1.4);
    for(let z=-75;z<=77;z+=4.5)port(sign*10.405,23,z,1.7,1.4);
    for(let x=-7.5;x<7;x+=2.3)mesh.ring([[x,29.6,78.005],[x+1.5,29.6,78.005],[x+1.5,31,78.005],[x,31,78.005]]);
    // Lifeboat silhouettes along the boat deck; a tapered prism per boat.
    for(const z of [-68,-46,-24,0,24,48,70]){
      const x=sign*10.8;
      const outline=[[x,0,z-4],[x+1.25,0,z-2.8],[x+1.25,0,z+2.8],[x,0,z+4],[x-1.25,0,z+2.8],[x-1.25,0,z-2.8]];
      const low=outline.map(([X,,Z])=>[x+(X-x)*.68,26.3,z+(Z-z)*.85]);
      const high=outline.map(([X,,Z])=>[X,27.5,Z]);
      mesh.prism('lifeboat',low,high);
    }
  }

  // Four raked, elliptical funnels. Rings distinguish the cap band.
  for(const [index,z] of [49,16,-17,-50].entries()){
    const kind='funnel-'+(index+1);
    const ring=(y,offset,scale)=>Array.from({length:16},(_,i)=>{
      const a=2*Math.PI*i/16;
      return [3.9*scale*Math.cos(a),y,z+offset+5.3*scale*Math.sin(a)];
    });
    const low=ring(29,0,1),band=ring(48,-2.7,.96),top=ring(TITANIC.height,-3.5,.94);
    // Each tier is triangulated; end caps are opaque for top views.
    mesh.prism(kind,low,band);mesh.prism(kind,band,top);
  }
  for(const [z,y] of [[101,21],[-104,19]]){
    const top=[0,51,z-4];
    mesh.edge([0,y,z],top);
    mesh.edge([-1.0,y,z],[0,51,z-4]);
    mesh.edge([-4,39,z-2],[4,39,z-2]);
  }
  // Subtle bow/stern rail linework.
  for(const [z0,z1,width,y] of [[-122,-96,6,20.1],[98,120,5,22.1]]){
    for(const side of [-1,1]){
      mesh.edge([side*width,y,z0],[side*width,y,z1]);
      for(let z=z0;z<=z1;z+=4)mesh.edge([side*width,y-1,z],[side*width,y,z]);
    }
  }
}

export function buildTitanic(){
  const mesh=new MeshBuilder();
  hull(mesh);superstructure(mesh);
  return {faces:mesh.faces,edges:mesh.edges};
}

// Schematic partial interior decks, not archival plans: they reuse the
// existing collision-aware grid schema. Each cell is 2 m or 2.5 m.
export const TITANIC_INTERIORS=[
  {
    name:'Titanic · A Deck promenade (schematic)',cellSize:2.5,
    zones:{A:{floor:0,ceiling:3.2},B:{floor:0,ceiling:2.6},C:{floor:0,ceiling:4.2}},
    rows:[
      '###################',
      '#AAAAAAAAAAAAAAAAA#',
      '#A###A###A###A###A#',
      '#ABBBABBBACCCABBBA#',
      '#ABBBABBBACCCABBBA#',
      '#A###A###ACCCA###A#',
      '#AAAAAAAAACCCAAAAA#',
      '#A###A###A###A###A#',
      '#ABBBABBBABBBAABBA#',
      '#ABBBABBBABBBAABBA#',
      '#AAAAAAAAAAAAAAAAA#',
      '###################'
    ],
    start:{x:3.75,z:3.75,yaw:90}
  },
  {
    name:'Titanic · D Deck reception (schematic)',cellSize:2,
    zones:{A:{floor:0,ceiling:3},B:{floor:0,ceiling:2.55},C:{floor:0,ceiling:4.1}},
    rows:[
      '#################',
      '#BBBB#AAAAA#BBBB#',
      '#BBBB#AAAAA#BBBB#',
      '#BBBBAAAAAAABBBB#',
      '######AAAAA######',
      '#CCCCCAAAAACCCCC#',
      '#CCCCCAAAAACCCCC#',
      '#CCCCCAAAAACCCCC#',
      '#AAAAAAAAAAAAAAA#',
      '#BBBB#AAAAA#BBBB#',
      '#BBBB#AAAAA#BBBB#',
      '#################'
    ],
    start:{x:17,z:3,yaw:0}
  }
];
