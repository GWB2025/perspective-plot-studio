// General 2D line-segment architecture and continuous swept-disc collision.
// Points are [x,z] in metres. No grid or axis-alignment assumption.
const EPS=1e-9;
export const OBSERVER_RADIUS=.26;
const vec=(a,b)=>[a[0]-b[0],a[1]-b[1]];
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]];
const scale=(a,k)=>[a[0]*k,a[1]*k];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
const cross=(a,b)=>a[0]*b[1]-a[1]*b[0];
const length=a=>Math.hypot(...a);
const finite=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite);
const mix=(a,b,t)=>add(a,scale(vec(b,a),t));
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const key=p=>p.map(v=>v.toFixed(7)).join(',');
export function distanceToSegment(p,a,b){
  const d=vec(b,a),dd=dot(d,d);
  return length(vec(p,mix(a,b,dd?clamp(dot(vec(p,a),d)/dd,0,1):0)));
}
export function pointInRing(p,ring){
  let inside=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const a=ring[j],b=ring[i];
    if(distanceToSegment(p,a,b)<EPS)return true;
    if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])inside=!inside;
  }
  return inside;
}
function intersects(a,b,c,d){
  const s=vec(b,a),t=vec(d,c),w=vec(c,a),q=cross(s,t);
  if(Math.abs(q)<EPS){
    if(Math.abs(cross(w,s))>EPS)return false;
    return [a,b].some(p=>distanceToSegment(p,c,d)<EPS)||[c,d].some(p=>distanceToSegment(p,a,b)<EPS);
  }
  const u=cross(w,t)/q,v=cross(w,s)/q;
  return u>=-EPS&&u<=1+EPS&&v>=-EPS&&v<=1+EPS;
}
function validateRing(ring){
  if(!Array.isArray(ring)||ring.length<3||!ring.every(finite)||new Set(ring.map(key)).size!==ring.length)throw new RangeError('Invalid polygon');
  const area=ring.reduce((acc,p,i)=>acc+cross(p,ring[(i+1)%ring.length]),0);
  if(Math.abs(area)<EPS)throw new RangeError('Degenerate polygon');
  for(let i=0;i<ring.length;i++)for(let j=i+2;j<ring.length;j++){
    if(i===0&&j===ring.length-1)continue;
    if(intersects(ring[i],ring[(i+1)%ring.length],ring[j],ring[(j+1)%ring.length]))throw new RangeError('Self-intersecting polygon');
  }
}

// Exact time-of-impact for a moving point against a capsule (finite segment
// expanded by the observer radius). Test both parallel sides and round ends.
export function sweepDiscSegment(start,delta,a,b,radius){
  const axis=vec(b,a),len=length(axis),speed2=dot(delta,delta);
  if(!speed2)return null;
  let best=null;
  function consider(t,n){
    if(t< -EPS||t>1+EPS||dot(delta,n)>=-EPS)return;
    t=clamp(t,0,1);
    if(!best||t<best.t)best={t,normal:n.map(v=>Math.abs(v)<EPS?0:v)};
  }
  if(len>EPS){
    const u=scale(axis,1/len),n=[-u[1],u[0]],relative=vec(start,a);
    const dn=dot(delta,n),d=dot(relative,n);
    if(Math.abs(dn)>EPS)for(const side of [-1,1]){
      const t=(side*radius-d)/dn;
      const along=dot(add(relative,scale(delta,t)),u);
      if(along>=-EPS&&along<=len+EPS)consider(t,scale(n,side));
    }
  }
  // Round caps cover endpoints, including isolated zero-length obstacles.
  for(const endpoint of [a,b]){
    const w=vec(start,endpoint),projection=dot(w,delta),c=dot(w,w)-radius*radius;
    const disc=projection*projection-speed2*c;
    if(disc< -EPS)continue;
    const t=(-projection-Math.sqrt(Math.max(0,disc)))/speed2;
    const n=vec(add(start,scale(delta,t)),endpoint),norm=length(n);
    if(norm>EPS)consider(t,scale(n,1/norm));
  }
  return best;
}

// Door fractions are along an explicitly identified polyline edge. The gap
// remains open for collision and perspective; evidence is retained separately.
export function compileWallPaths(paths){
  const walls=[],doors=[],ids=new Set();
  for(const path of paths){
    const {id,points,height=2.6,kind='wall',doors:openings=[]}=path;
    if(typeof id!=='string'||!id||ids.has(id)||!Array.isArray(points)||points.length<2||!points.every(finite)||!Number.isFinite(height)||height<=0)throw new RangeError('Invalid wall path');
    ids.add(id);
    const count=points.length-1;
    for(const d of openings)if(!Number.isInteger(d.edge)||d.edge<0||d.edge>=count||!Number.isFinite(d.from)||!Number.isFinite(d.to)||d.from<0||d.to>1||d.from>=d.to||!['drawn','inferred'].includes(d.evidence))throw new RangeError('Invalid door gap');
    for(let i=0;i<count;i++){
      const a=points[i],b=points[i+1];
      if(length(vec(a,b))<EPS)throw new RangeError('Degenerate wall edge');
      let from=0,index=0;
      const emit=(lo,hi)=>{
        if(hi-lo>EPS)walls.push({id:`${id}:${i}:${index++}`,a:mix(a,b,lo),b:mix(a,b,hi),kind,height});
      };
      for(const d of openings.filter(d=>d.edge===i).sort((a,b)=>a.from-b.from)){
        if(d.from<from-EPS)throw new RangeError('Overlapping door gaps');
        emit(from,d.from);
        doors.push({id:`${id}:door:${i}:${doors.length}`,a:mix(a,b,d.from),b:mix(a,b,d.to),evidence:d.evidence,description:d.description??'',wallId:id});
        from=d.to;
      }
      emit(from,1);
    }
  }
  return {walls,doors};
}
export function createInterior({boundary,walls=[],obstacles=[],baseY=0,railHeight=1.1}){
  if(!Number.isFinite(baseY)||!Number.isFinite(railHeight)||railHeight<=0)throw new RangeError('Invalid deck elevation');
  validateRing(boundary);
  const ids=new Set(),segments=[];
  function addSegment(s){
    if(typeof s.id!=='string'||!s.id||ids.has(s.id)||!finite(s.a)||!finite(s.b)||length(vec(s.a,s.b))<EPS||!Number.isFinite(s.height)||s.height<=0)throw new RangeError('Invalid segment');
    if(!pointInRing(s.a,boundary)||!pointInRing(s.b,boundary)||!pointInRing(mix(s.a,s.b,.5),boundary))throw new RangeError('Segment outside deck perimeter: '+s.id);
    ids.add(s.id);segments.push(s);
  }
  boundary.forEach((a,i)=>addSegment({id:'perimeter:'+i,a,b:boundary[(i+1)%boundary.length],height:railHeight,kind:'rail'}));
  walls.forEach(addSegment);
  for(const obstacle of obstacles){
    validateRing(obstacle.ring);
    if(typeof obstacle.id!=='string'||!obstacle.id)throw new RangeError('Invalid obstacle ID');
    obstacle.ring.forEach((a,i)=>addSegment({id:obstacle.id+':'+i,a,b:obstacle.ring[(i+1)%obstacle.ring.length],height:obstacle.height,kind:obstacle.kind??'keepout'}));
  }
  return {boundary,walls,obstacles,baseY,segments};
}
export function canStand(model,p,radius=OBSERVER_RADIUS){
  if(!finite(p)||!Number.isFinite(radius)||radius<=0||!pointInRing(p,model.boundary))return false;
  if(model.obstacles.some(o=>pointInRing(p,o.ring)))return false;
  return model.segments.every(s=>distanceToSegment(p,s.a,s.b)>=radius-1e-7);
}
export function moveObserver(model,start,delta,radius=OBSERVER_RADIUS){
  if(!canStand(model,start,radius)||!finite(delta))throw new RangeError('Invalid observer movement');
  let p=start.slice(),remaining=delta.slice();
  for(let iteration=0;iteration<8&&length(remaining)>EPS;iteration++){
    let hit=null;
    for(const s of model.segments){
      // Cheap broad phase for the capsule AABB.
      const q=add(p,remaining);
      if(Math.max(p[0],q[0])+radius<Math.min(s.a[0],s.b[0])||Math.min(p[0],q[0])-radius>Math.max(s.a[0],s.b[0])||
         Math.max(p[1],q[1])+radius<Math.min(s.a[1],s.b[1])||Math.min(p[1],q[1])-radius>Math.max(s.a[1],s.b[1]))continue;
      const h=sweepDiscSegment(p,remaining,s.a,s.b,radius);
      if(h&&(!hit||h.t<hit.t))hit=h;
    }
    if(!hit){
      const q=add(p,remaining);
      if(canStand(model,q,radius))p=q;
      break;
    }
    const t=Math.max(0,hit.t-1e-6/length(remaining));
    const q=add(p,scale(remaining,t));
    if(!canStand(model,q,radius))break;
    p=q;
    remaining=scale(remaining,1-hit.t);
    const inward=Math.min(0,dot(remaining,hit.normal));
    remaining=vec(remaining,scale(hit.normal,inward));
  }
  return p;
}
export function buildInteriorScene(model){
  const faces=[],edges=[],seen=new Set();
  function edge(a,b){
    const key=[a.map(v=>v.toFixed(7)).join(','),b.map(v=>v.toFixed(7)).join(',')].sort().join('|');
    if(!seen.has(key)){seen.add(key);edges.push({a,b});}
  }
  for(const s of model.segments){
    const a=[s.a[0],model.baseY,s.a[1]],b=[s.b[0],model.baseY,s.b[1]];
    const c=[b[0],b[1]+s.height,b[2]],d=[a[0],a[1]+s.height,a[2]];
    faces.push({kind:s.kind,vertices:[a,b,c,d]});
    edge(a,b);edge(b,c);edge(c,d);edge(d,a);
  }
  return {faces,edges};
}
