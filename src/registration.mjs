// Two-dimensional least-squares similarity, target axes in [forward,starboard].
// No extrapolated historical claims: report independent check points separately.
const pair=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite);
export function registrationResiduals(fit,controls){
  if(!controls.length)throw new RangeError('Missing control points');
  const residuals=controls.map(c=>{
    if(!pair(c.source)||!pair(c.target))throw new RangeError('Invalid control point');
    const predicted=fit.map(c.source),error=predicted.map((v,i)=>v-c.target[i]);
    return {name:c.name??'',predicted,error,distance:Math.hypot(...error)};
  });
  return {residuals,rms:Math.sqrt(residuals.reduce((s,r)=>s+r.distance**2,0)/residuals.length),max:Math.max(...residuals.map(r=>r.distance))};
}
export function fitSimilarity(controls){
  if(!Array.isArray(controls)||controls.length<2||!controls.every(c=>pair(c.source)&&pair(c.target)))throw new RangeError('At least two finite control points required');
  const n=controls.length;
  const mean=key=>[0,1].map(i=>controls.reduce((s,c)=>s+c[key][i],0)/n);
  const a=mean('source'),b=mean('target');
  let norm=0,dot=0,cross=0;
  for(const {source:s,target:t} of controls){
    const x=s[0]-a[0],y=s[1]-a[1],u=t[0]-b[0],v=t[1]-b[1];
    norm+=x*x+y*y;dot+=x*u+y*v;cross+=x*v-y*u;
  }
  if(norm<1e-12||Math.hypot(dot,cross)<1e-12)throw new RangeError('Degenerate registration controls');
  const c=dot/norm,s=cross/norm,scale=Math.hypot(c,s);
  const map=([u,v])=>[b[0]+c*(u-a[0])-s*(v-a[1]),b[1]+s*(u-a[0])+c*(v-a[1])];
  const fit={map,scale,rotation:Math.atan2(s,c),translation:map([0,0])};
  return {...fit,...registrationResiduals(fit,controls)};
}
