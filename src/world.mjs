// Validated original grid-world schema, architectural mesh and disc collision.
export const RADIUS=.22, PLAYER_HEIGHT=1.85, EYE_HEIGHT=1.62, STEP=.24;
const EPS=1e-8;
function finite(v,min,max){return typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;}
export function validateWorld(input){
  if(!input||typeof input!=='object'||Array.isArray(input))throw new TypeError('World must be an object');
  if(!input.name||typeof input.name!=='string'||input.name.length>80)throw new TypeError('Enter a world name (1–80 characters)');
  const s=input.cellSize;
  if(!finite(s,1,5))throw new RangeError('Cell size must be 1–5 metres');
  if(!Array.isArray(input.rows)||input.rows.length<3||input.rows.length>24||typeof input.rows[0]!=='string')throw new RangeError('World must have 3–24 rows');
  const width=input.rows[0].length;
  if(width<3||width>24||!input.rows.every(r=>typeof r==='string'&&r.length===width))throw new RangeError('World rows must have equal width (3–24 cells)');
  if(!input.zones||typeof input.zones!=='object'||Array.isArray(input.zones))throw new TypeError('Zones must be an object');
  const zones=Object.create(null);
  for(const [key,value] of Object.entries(input.zones)){
    if(!/^[A-Z]$/.test(key)||!value||!finite(value.floor,-5,12)||!finite(value.ceiling,-4,20)||value.ceiling-value.floor<.5)throw new RangeError('Invalid zone floor/ceiling');
    zones[key]={floor:value.floor,ceiling:value.ceiling};
  }
  let cellCount=0;
  for(const row of input.rows)for(const c of row){
    if(c==='#')continue;
    if(!Object.hasOwn(zones,c))throw new TypeError('Unknown zone: '+c);
    cellCount++;
  }
  if(cellCount===0||cellCount>180)throw new RangeError('Use 1–180 open cells');
  const start=input.start;
  if(!start||!finite(start.x,0,width*s)||!finite(start.z,0,input.rows.length*s)||!finite(start.yaw,-360,360))throw new RangeError('Invalid starting position or yaw');
  const world={name:input.name,cellSize:s,rows:[...input.rows],zones,width,height:input.rows.length,cellCount,start:{x:start.x,z:start.z,yaw:start.yaw}};
  if(!findSupport(world,start.x,start.z))throw new RangeError('Start must have room for the observer');
  return world;
}
export function cell(world,c,r){
  const key=world.rows[r]?.[c];
  return key&&key!=='#'?world.zones[key]:null;
}
export function findSupport(w,x,z,radius=RADIUS,height=PLAYER_HEIGHT){
  if(![x,z,radius,height].every(Number.isFinite)||radius<=0||height<=0)return null;
  let floor=-Infinity,ceiling=Infinity;
  const s=w.cellSize;
  for(let r=Math.floor((z-radius)/s);r<=Math.floor((z+radius)/s);r++){
    for(let c=Math.floor((x-radius)/s);c<=Math.floor((x+radius)/s);c++){
      const cx=Math.max(c*s,Math.min((c+1)*s,x)),cz=Math.max(r*s,Math.min((r+1)*s,z));
      if((cx-x)**2+(cz-z)**2>=radius**2-EPS)continue;
      const q=cell(w,c,r);
      if(!q)return null;
      floor=Math.max(floor,q.floor);ceiling=Math.min(ceiling,q.ceiling);
    }
  }
  return Number.isFinite(floor)&&ceiling-floor>=height-EPS?{floor,ceiling}:null;
}
export function initialPlayer(w){
  const {x,z,yaw}=w.start,support=findSupport(w,x,z);
  return {x,z,floor:support.floor,y:support.floor+EYE_HEIGHT,yaw:yaw*Math.PI/180,pitch:0};
}
export function movePlayer(w,p,dx,dz){
  if(![dx,dz].every(Number.isFinite)||Math.hypot(dx,dz)>1000)throw new RangeError('Invalid displacement');
  const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/(.45*RADIUS)));
  let result={...p};
  function attempt(x,z){
    const support=findSupport(w,x,z);
    if(!support||Math.abs(support.floor-result.floor)>STEP+EPS)return false;
    result={...result,x,z,floor:support.floor,y:support.floor+EYE_HEIGHT};return true;
  }
  for(let i=0;i<n;i++){
    const x=result.x+dx/n,z=result.z+dz/n;
    if(!attempt(x,z)){
      attempt(x,result.z);attempt(result.x,z);
    }
  }
  return result;
}
export function reachableCells(w){
  const s=w.cellSize,c=Math.floor(w.start.x/s),r=Math.floor(w.start.z/s);
  const stack=[[c,r]],seen=new Set([c+','+r]);
  while(stack.length){
    const [x,y]=stack.pop(),a=cell(w,x,y);
    for(const [u,v] of [[x+1,y],[x-1,y],[x,y+1],[x,y-1]]){
      const b=cell(w,u,v),k=u+','+v;
      if(!b||seen.has(k)||Math.abs(a.floor-b.floor)>STEP+EPS||Math.min(a.ceiling,b.ceiling)-Math.max(a.floor,b.floor)<PLAYER_HEIGHT-EPS)continue;
      seen.add(k);stack.push([u,v]);
    }
  }
  return seen;
}

const quant=n=>Math.round(n*1e8)/1e8;
function featureEdges(faces){
  const groups=new Map();
  for(const face of faces){
    const vs=face.vertices;
    for(let i=0;i<vs.length;i++){
      const a=vs[i].map(quant),b=vs[(i+1)%vs.length].map(quant);
      const axis=a.findIndex((v,j)=>Math.abs(v-b[j])>EPS);
      if(axis<0)continue;
      const fixed=a.slice();fixed[axis]=0;
      const key=axis+':'+fixed.join(',');
      if(!groups.has(key))groups.set(key,{axis,fixed,intervals:[]});
      groups.get(key).intervals.push({lo:Math.min(a[axis],b[axis]),hi:Math.max(a[axis],b[axis]),normal:face.axis});
    }
  }
  const edges=[];
  for(const {axis,fixed,intervals} of groups.values()){
    const ends=[...new Set(intervals.flatMap(i=>[i.lo,i.hi]))].sort((a,b)=>a-b);
    let start=null,end=null;
    const emit=()=>{if(start===null)return;const a=[...fixed],b=[...fixed];a[axis]=start;b[axis]=end;edges.push({a,b});start=end=null;};
    for(let i=0;i<ends.length-1;i++){
      const lo=ends[i],hi=ends[i+1],mid=(lo+hi)/2;
      const touching=intervals.filter(q=>q.lo<mid&&q.hi>mid);
      const normals=new Set(touching.map(q=>q.normal));
      if(touching.length===1||normals.size>1){
        if(start===null)start=lo;end=hi;
      }else emit();
    }
    emit();
  }
  return edges;
}
export function buildScene(world){
  const faces=[],s=world.cellSize;
  const face=(axis,kind,vertices)=>faces.push({axis,kind,vertices});
  for(let r=0;r<world.height;r++)for(let c=0;c<world.width;c++){
    const q=cell(world,c,r);if(!q)continue;
    const x=c*s,z=r*s,X=x+s,Z=z+s,F=q.floor,C=q.ceiling;
    face(1,'floor',[[x,F,z],[X,F,z],[X,F,Z],[x,F,Z]]);
    face(1,'ceiling',[[x,C,z],[x,C,Z],[X,C,Z],[X,C,z]]);
    const sides=[
      {nc:c-1,nr:r,axis:0,a:[x,z],b:[x,Z]},
      {nc:c+1,nr:r,axis:0,a:[X,Z],b:[X,z]},
      {nc:c,nr:r-1,axis:2,a:[X,z],b:[x,z]},
      {nc:c,nr:r+1,axis:2,a:[x,Z],b:[X,Z]}
    ];
    for(const side of sides){
      const wall=(lo,hi,kind)=>{
        if(hi-lo<EPS)return;
        const [ax,az]=side.a,[bx,bz]=side.b;
        face(side.axis,kind,[[ax,lo,az],[bx,lo,bz],[bx,hi,bz],[ax,hi,az]]);
      };
      const n=cell(world,side.nc,side.nr);
      if(!n||Math.max(F,n.floor)>=Math.min(C,n.ceiling)-EPS)wall(F,C,'wall');
      else{
        // A step is exposed only on its lower side; a lintel only on
        // the higher-ceiling side. One physical face per transition.
        if(F<n.floor)wall(F,n.floor,'riser');
        if(C>n.ceiling)wall(n.ceiling,C,'lintel');
      }
    }
  }
  return {faces,edges:featureEdges(faces)};
}
