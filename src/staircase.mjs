// Metric, guided polyline stair connector. 3D treads and risers are rendered;
// the eye height follows the interpolated walk line for smooth navigation.
const valid=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
export function makeStaircase({points,width=1.2,riserTarget=.17}){
  if(!Array.isArray(points)||points.length<2||!points.every(valid)||!(width>=.8)||!(riserTarget>0&&riserTarget<=.18))throw new RangeError('Invalid stair configuration');
  let length=0;
  const flights=points.slice(1).map((b,i)=>{
    const a=points[i],dx=b[0]-a[0],dz=b[2]-a[2],rise=b[1]-a[1],run=Math.hypot(dx,dz);
    if(run<.1||rise>1e-8||Math.abs(rise)>run*.95)throw new RangeError('Invalid stair flight');
    const steps=Math.max(1,Math.ceil(Math.abs(rise)/riserTarget)),distance=Math.hypot(run,rise);
    const f={a,b,rise,run,steps,length:distance,start:length,normal:[dz/run,0,-dx/run],yaw:Math.atan2(dx,dz)};
    length+=distance;return f;
  });
  if(points.at(-1)[1]>=points[0][1])throw new RangeError('Stair endpoints must descend');
  return {points:points.map(p=>p.slice()),width,flights,length};
}
export function stairPosition(stair,distance){
  if(!Number.isFinite(distance))throw new RangeError('Invalid stair distance');
  const d=clamp(distance,0,stair.length);
  const f=stair.flights.find(f=>d<=f.start+f.length)??stair.flights.at(-1);
  const t=clamp((d-f.start)/f.length,0,1);
  return {distance:d,feet:mix(f.a,f.b,t),yaw:f.yaw,endpoint:d===0?'top':d===stair.length?'bottom':null};
}
export function advanceStair(stair,distance,delta){return stairPosition(stair,distance+delta);}
export function stairScene(stair){
  const faces=[],edges=[],seen=new Set();
  function edge(a,b,style='structure'){
    const key=[a,b].map(p=>p.map(v=>v.toFixed(6)).join(',')).sort().join('|');
    if(!seen.has(key)){seen.add(key);edges.push({a,b,style});}
  }
  function quad(a,b,c,d,kind){
    faces.push({vertices:[a,b,c,d],kind});
    for(const [p,q] of [[a,b],[b,c],[c,d],[d,a]])edge(p,q);
  }
  for(const f of stair.flights){
    const point=(t,y,side)=>[f.a[0]+(f.b[0]-f.a[0])*t+f.normal[0]*side*stair.width/2,y,f.a[2]+(f.b[2]-f.a[2])*t+f.normal[2]*side*stair.width/2];
    for(let i=0;i<f.steps;i++){
      const t0=i/f.steps,t1=(i+1)/f.steps,y0=f.a[1]+f.rise*t0,y1=f.a[1]+f.rise*t1;
      quad(point(t0,y0,-1),point(t1,y0,-1),point(t1,y0,1),point(t0,y0,1),'tread');
      if(Math.abs(y1-y0)>1e-8)quad(point(t1,y0,-1),point(t1,y1,-1),point(t1,y1,1),point(t1,y0,1),'riser');
    }
    for(const side of [-1,1]){
      edge(point(0,f.a[1]+.95,side),point(1,f.b[1]+.95,side));
      const count=Math.ceil(f.run/.26);
      for(let k=0;k<=count;k++){
        const t=k/count,y=f.a[1]+f.rise*t;
        edge(point(t,y,side),point(t,y+.95,side),'detail');
      }
      // A sloped stringer provides a visual side boundary; the guided
      // corridor constrains lateral movement, not the decorative balusters.
      edge(point(0,f.a[1]-.15,side),point(1,f.b[1]-.15,side));
    }
  }
  // Square turning platforms close the small seams at right-angle joints.
  for(let i=1;i<stair.points.length-1;i++){
    const [x,y,z]=stair.points[i],r=stair.width/2;
    quad([x-r,y,z-r],[x+r,y,z-r],[x+r,y,z+r],[x-r,y,z+r],'turning landing');
  }
  return {faces,edges};
}
