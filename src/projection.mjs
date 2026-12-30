// Camera-space geometry, frustum clipping and analytic hidden-line rendering.
const EPS = 1e-9;
const DEPTH_EPS = 1e-7;
const mix = (a,b,t) => a.map((v,i)=>v+(b[i]-v)*t);
const mix2 = (a,b,t) => ({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,q:a.q+(b.q-a.q)*t});

export function cameraPoint(point, camera) {
  const dx=point[0]-camera.x,dy=point[1]-camera.y,dz=point[2]-camera.z;
  const cy=Math.cos(camera.yaw),sy=Math.sin(camera.yaw);
  const x=dx*cy-dz*sy, z=dx*sy+dz*cy;
  const cp=Math.cos(camera.pitch??0),sp=Math.sin(camera.pitch??0);
  return [x,dy*cp-z*sp,z*cp+dy*sp];
}

export function frustum(fov,aspect,near=.05,far=80) {
  if(![fov,aspect,near,far].every(Number.isFinite)||fov<=0||fov>=179||aspect<=0||near<=0||far<=near)throw new RangeError('Invalid camera frustum');
  const fy=1/Math.tan(fov*Math.PI/360),fx=fy/aspect;
  return {fx,fy,near,far,planes:[
    p=>p[2]-near,p=>far-p[2],p=>p[2]+fx*p[0],p=>p[2]-fx*p[0],
    p=>p[2]+fy*p[1],p=>p[2]-fy*p[1]
  ]};
}
export function project(p,f) {
  if(p[2]<=0||!p.every(Number.isFinite))throw new RangeError('Projection requires positive finite depth');
  return {x:f.fx*p[0]/p[2],y:f.fy*p[1]/p[2],q:1/p[2]};
}
// Intersect parameter interval with the half-space v(t)>=0.
function positiveInterval(v0,v1,lo,hi){
  const d=v1-v0;
  if(Math.abs(d)<EPS)return v0>=-EPS?[lo,hi]:null;
  const t=-v0/d;
  if(d>0)lo=Math.max(lo,t);else hi=Math.min(hi,t);
  return hi>=lo-EPS?[Math.max(0,lo),Math.min(1,hi)]:null;
}
export function clipSegment(a,b,f){
  let interval=[0,1];
  for(const plane of f.planes){
    interval=positiveInterval(plane(a),plane(b),...interval);
    if(!interval)return null;
  }
  return [mix(a,b,interval[0]),mix(a,b,interval[1])];
}
export function clipPolygon(vertices,f){
  let result=vertices.map(v=>v.slice());
  for(const plane of f.planes){
    if(!result.length)break;
    const output=[];
    let a=result.at(-1),va=plane(a);
    for(const b of result){
      const vb=plane(b),ina=va>=-EPS,inb=vb>=-EPS;
      if(ina!==inb)output.push(mix(a,b,va/(va-vb)));
      if(inb)output.push(b);
      a=b;va=vb;
    }
    result=output;
  }
  return result;
}
const cross = (ax,ay,bx,by)=>ax*by-ay*bx;
const bbox = points => ({
  xmin:Math.min(...points.map(p=>p.x)),xmax:Math.max(...points.map(p=>p.x)),
  ymin:Math.min(...points.map(p=>p.y)),ymax:Math.max(...points.map(p=>p.y))
});
function areasign(points){
  let area=0;
  for(let i=0;i<points.length;i++){
    const a=points[i],b=points[(i+1)%points.length];area+=a.x*b.y-a.y*b.x;
  }
  return Math.sign(area);
}
export function depthFace(points){
  if(points.length<3)return null;
  let abc=null;
  const p=points[0];
  for(let i=1;i<points.length-1&&!abc;i++){
    const b=points[i],c=points[i+1];
    const dx=b.x-p.x,dy=b.y-p.y,ex=c.x-p.x,ey=c.y-p.y;
    const determinant=cross(dx,dy,ex,ey);
    if(Math.abs(determinant)<EPS)continue;
    const aq=((b.q-p.q)*ey-(c.q-p.q)*dy)/determinant;
    const bq=(dx*(c.q-p.q)-ex*(b.q-p.q))/determinant;
    abc=[aq,bq,p.q-aq*p.x-bq*p.y];
  }
  const sign=areasign(points);
  if(!abc||!sign||!abc.every(Number.isFinite))return null;
  const [a,b,c]=abc;
  return {points,sign,box:bbox(points),q:(x,y)=>a*x+b*y+c};
}
function overlaps(a,b){
  return a.xmin<=b.xmax+EPS&&a.xmax>=b.xmin-EPS&&a.ymin<=b.ymax+EPS&&a.ymax>=b.ymin-EPS;
}
function coverInterval(line,face){
  let interval=[0,1];
  const [u,v]=line;
  for(let i=0;i<face.points.length;i++){
    const a=face.points[i],b=face.points[(i+1)%face.points.length];
    const half=p=>face.sign*cross(b.x-a.x,b.y-a.y,p.x-a.x,p.y-a.y);
    interval=positiveInterval(half(u),half(v),...interval);
    if(!interval)return null;
  }
  // q=1/depth is affine along a projected line or plane. Only strictly
  // nearer faces hide the edge; a coplanar face must never hide its own edge.
  const depth=p=>face.q(p.x,p.y)-p.q-DEPTH_EPS;
  const d0=depth(u),d1=depth(v);
  if(d0<=0&&d1<=0)return null;
  interval=positiveInterval(d0,d1,...interval);
  return interval&&interval[1]-interval[0]>EPS?interval:null;
}
export function visibleIntervals(line,faces){
  const box=bbox(line),hidden=[];
  for(const face of faces){
    if(!face||!overlaps(box,face.box))continue;
    const i=coverInterval(line,face);
    if(i)hidden.push(i);
  }
  hidden.sort((a,b)=>a[0]-b[0]);
  const visible=[];let cursor=0;
  for(const [lo,hi] of hidden){
    if(lo>cursor+EPS)visible.push([cursor,lo]);
    cursor=Math.max(cursor,hi);
    if(cursor>=1-EPS)break;
  }
  if(cursor<1-EPS)visible.push([cursor,1]);
  return visible;
}

export function renderScene(scene,camera,{fov=58,aspect=1.6,mode='hidden',near=.05,far=80}={}){
  const f=frustum(fov,aspect,near,far);
  const transform=p=>cameraPoint(p,camera);
  const faces=mode==='wireframe'?[]:scene.faces.map(face=>{
    const polygon=clipPolygon(face.vertices.map(transform),f);
    return polygon.length>=3?depthFace(polygon.map(p=>project(p,f))):null;
  }).filter(Boolean);
  const segments=[];
  for(const edge of scene.edges){
    const clipped=clipSegment(transform(edge.a),transform(edge.b),f);
    if(!clipped)continue;
    const line=clipped.map(p=>project(p,f));
    if(Math.hypot(line[0].x-line[1].x,line[0].y-line[1].y)<EPS)continue;
    for(const [lo,hi] of visibleIntervals(line,faces)){
      const a=mix2(...line,lo),b=mix2(...line,hi);
      if(Math.hypot(b.x-a.x,b.y-a.y)>EPS)segments.push(edge.style?{a,b,style:edge.style}:{a,b});
    }
  }
  return segments;
}
