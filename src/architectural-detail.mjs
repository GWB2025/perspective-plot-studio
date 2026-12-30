// Independent architectural detail geometry; dimensional choices are estimates.
// Window openings are real omitted faces; decorative linework does not affect
// walking collision. All coordinates are world metres.
function wallFrame(a,b,baseY){
 const len=Math.hypot(b[0]-a[0],b[1]-a[1]);
 if(!Number.isFinite(len)||len<1e-8||!Number.isFinite(baseY))throw new RangeError('Invalid detail wall');
 const point=(u,y)=>[a[0]+(b[0]-a[0])*u/len,baseY+y,a[1]+(b[1]-a[1])*u/len];
 return {len,point};
}
function builder(){
 const faces=[],edges=[],seen=new Set();
 function edge(a,b,style='structure'){
  const key=[a,b].map(p=>p.map(v=>v.toFixed(6)).join(',')).sort().join('|');
  if(!seen.has(key)){seen.add(key);edges.push({a,b,style});}
 }
 function face(vertices,kind='detail',style='structure'){
  faces.push({vertices,kind});
  vertices.forEach((a,i)=>edge(a,vertices[(i+1)%vertices.length],style));
 }
 return {faces,edges,edge,face};
}
export function windowScreen({a,b,baseY,height=2.65,bays=8,sill=1,head=2.22,mullion=.12}){
 const {len,point}=wallFrame(a,b,baseY);
 if(!Number.isInteger(bays)||bays<1||!(mullion>0&&mullion<len/bays/2)||!(0<sill&&sill<head&&head<height))throw new RangeError('Invalid window screen');
 const s=builder(),rect=(u0,u1,y0,y1,style)=>s.face([point(u0,y0),point(u1,y0),point(u1,y1),point(u0,y1)],'window screen',style);
 rect(0,len,0,sill,'structure');rect(0,len,head,height,'structure');
 for(let i=0;i<=bays;i++){
  const u=i*len/bays,lo=Math.max(0,u-mullion/2),hi=Math.min(len,u+mullion/2);
  rect(lo,hi,sill,head,'structure');
 }
 for(let i=0;i<bays;i++){
  const lo=i*len/bays+mullion/2,hi=(i+1)*len/bays-mullion/2;
  s.edge(point((lo+hi)/2,sill),point((lo+hi)/2,head),'detail');
  s.edge(point(lo,(sill+head)/2),point(hi,(sill+head)/2),'detail');
 }
 return {faces:s.faces,edges:s.edges};
}
export function wallPanelling(walls,baseY,{hatch=false}={}){
 const s=builder();
 for(const w of walls){
  const {len,point}=wallFrame(w.a,w.b,baseY);
  if(len<.75)continue;
  const n=Math.max(1,Math.floor(len/1.15)),division=len/n;
  s.edge(point(0,1.18),point(len,1.18),'detail');
  for(let i=0;i<n;i++){
   const lo=i*division+.10,hi=(i+1)*division-.10,bottom=.24,top=1.04;
   const p=[point(lo,bottom),point(hi,bottom),point(hi,top),point(lo,top)];
   p.forEach((v,k)=>s.edge(v,p[(k+1)%4],'detail'));
   if(hatch){
    // Parallel 45° clipped strokes confined to each rectangular panel.
    for(let k=-(top-bottom);k<hi-lo;k+=.22){
     const startX=Math.max(0,k),startY=Math.max(0,-k);
     const extent=Math.min(hi-lo-startX,top-bottom-startY);
     if(extent>.025)s.edge(point(lo+startX,bottom+startY),point(lo+startX+extent,bottom+startY+extent),'hatch');
    }
   }
  }
 }
 return {faces:s.faces,edges:s.edges};
}
export function doorLintels(doors,baseY,{head=2.1,height=2.65}={}){
 if(!(head>0&&height>head))throw new RangeError('Invalid door surround');
 const s=builder();
 for(const door of doors){
  const {len,point}=wallFrame(door.a,door.b,baseY);
  s.face([point(0,head),point(len,head),point(len,height),point(0,height)],'door lintel');
 }
 return {faces:s.faces,edges:s.edges};
}
export function columnScene([x,z],baseY,height,width=.24){
 if(![x,z,baseY,height,width].every(Number.isFinite)||height<=0||width<=0)throw new RangeError('Invalid column');
 const s=builder(),r=width/2,ring=[[x-r,z-r],[x+r,z-r],[x+r,z+r],[x-r,z+r]];
 for(let i=0;i<4;i++){
  const [a,b]=[ring[i],ring[(i+1)%4]];
  s.face([[a[0],baseY,a[1]],[b[0],baseY,b[1]],[b[0],baseY+height,b[1]],[a[0],baseY+height,a[1]]],'column');
 }
 return {faces:s.faces,edges:s.edges};
}
