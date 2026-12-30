import {A_DECK_MODEL as model,A_DECK_STATIONS,stationCamera,aDeckCamera,planProjection,exportADeckSVG} from './titanic-a-deck.mjs';
import {moveObserver} from './interior-geometry.mjs';
import {renderScene} from './projection.mjs';
const $=id=>document.getElementById(id),view=$('view'),map=$('plan');
const ctx=view.getContext('2d'),mapCtx=map.getContext('2d'),plan=planProjection(model);
const keys=new Set(),held=new Map();
const recognised=new Set(['w','a','s','d','arrowleft','arrowright','arrowup','arrowdown']);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
let station=A_DECK_STATIONS[0].id,camera,position,yaw,pitch,dirty=true,aspect=1.6,lines=[],last,drag=null;
function jump(id){
  const s=A_DECK_STATIONS.find(s=>s.id===id);
  if(!s)return;
  station=id;position=s.position.slice();({yaw,pitch}=stationCamera(id));
  $('station').value=id;$('station-name').textContent=s.name;$('movement-stat').textContent='Ready';
  keys.clear();held.clear();dirty=true;
}
function advance(dt,active){
  const turn=Number(active.has('arrowright'))-Number(active.has('arrowleft'));
  const tilt=Number(active.has('arrowup'))-Number(active.has('arrowdown'));
  yaw=wrap(yaw+turn*1.6*dt);pitch=clamp(pitch+tilt*1.3*dt,-Math.PI/3,Math.PI/3);
  const forward=Number(active.has('w'))-Number(active.has('s'));
  const side=Number(active.has('d'))-Number(active.has('a'));
  if(forward||side){
    const k=1.8*dt/Math.hypot(forward,side);
    const delta=[k*(forward*Math.sin(yaw)+side*Math.cos(yaw)),k*(forward*Math.cos(yaw)-side*Math.sin(yaw))];
    const next=moveObserver(model,position,delta);
    const distance=Math.hypot(next[0]-position[0],next[1]-position[1]);
    $('movement-stat').textContent=distance<Math.hypot(...delta)*.95?'Barrier':'Walking';
    position=next;dirty=true;
  }else $('movement-stat').textContent='Ready';
  if(turn||tilt)dirty=true;
}
function size(canvas){
  const r=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);
  const w=Math.max(1,Math.round(r.width*dpr)),h=Math.max(1,Math.round(r.height*dpr));
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
  return [w,h];
}
function stroke(context,segments,point){
  context.beginPath();
  for(const {a,b} of segments){context.moveTo(...point(a));context.lineTo(...point(b));}
  context.stroke();
}
function drawMap(){
  const [w,h]=size(map),scale=Math.min(w/plan.aspect,h),pw=scale*plan.aspect,ph=scale;
  const toCanvas=p=>[w/2+p.x*pw/2,h/2-p.y*ph/2];
  const project=p=>toCanvas(plan.project(p));
  mapCtx.fillStyle='#fcfaf2';mapCtx.fillRect(0,0,w,h);
  mapCtx.fillStyle='#c9d1c9';
  for(const ob of model.obstacles){
    mapCtx.beginPath();mapCtx.moveTo(...project(ob.ring[0]));
    for(const p of ob.ring.slice(1))mapCtx.lineTo(...project(p));
    mapCtx.closePath();mapCtx.fill();
  }
  mapCtx.strokeStyle='#344841';mapCtx.lineWidth=Math.max(1,h/200);
  stroke(mapCtx,plan.lines,toCanvas);
  for(const [evidence,color] of [['drawn','#278363'],['inferred','#bf791c']]){
    mapCtx.strokeStyle=color;mapCtx.lineWidth=Math.max(1.5,h/120);
    stroke(mapCtx,model.doors.filter(d=>d.evidence===evidence),project);
  }
  const [x,y]=project(position),r=Math.max(4,h/43);
  mapCtx.fillStyle='#326b96';mapCtx.beginPath();mapCtx.arc(x,y,r,0,Math.PI*2);mapCtx.fill();
  mapCtx.strokeStyle='#326b96';mapCtx.lineWidth=r*.55;mapCtx.beginPath();
  mapCtx.moveTo(x,y);mapCtx.lineTo(x+2.8*r*Math.cos(yaw),y+2.8*r*Math.sin(yaw));mapCtx.stroke();
}
function plot(){
  const kind=$('export-kind').value;
  return exportADeckSVG(kind==='plan'?plan.lines:lines,{paper:$('paper').value,orientation:$('orientation').value,margin:Number($('margin').value),penWidth:Number($('nib').value),aspect:kind==='plan'?plan.aspect:aspect},kind);
}
function stats(){
  try{const out=plot();$('export-stats').textContent=out.width+' × '+out.height+' mm · '+out.segments+' paths · '+(out.lengthMm/1000).toFixed(2)+' m';$('export').disabled=!out.segments;}
  catch(e){$('export-stats').textContent=e.message;$('export').disabled=true;}
}
function render(){
  const start=performance.now(),[w,h]=size(view);aspect=w/h;
  camera=aDeckCamera(position,yaw,pitch);
  const mode=$('mode').value;
  lines=renderScene(model.scene,camera,{fov:65,aspect,far:300,mode});
  ctx.fillStyle='#fcfaf2';ctx.fillRect(0,0,w,h);
  ctx.strokeStyle='#344841';ctx.lineWidth=Math.max(1,h/600);
  ctx.lineCap='round';ctx.lineJoin='round';
  stroke(ctx,lines,p=>[(p.x+1)*w/2,(1-p.y)*h/2]);
  drawMap();
  $('position-stat').textContent=position.map(n=>n.toFixed(1)).join(', ')+' m';
  $('heading-stat').textContent=Math.round(yaw*180/Math.PI)+'°';
  $('segments').textContent=String(lines.length);
  $('render-time').textContent=(performance.now()-start).toFixed(1)+' ms render';
  stats();dirty=false;
}
for(const s of A_DECK_STATIONS){const option=document.createElement('option');option.value=s.id;option.textContent=s.name;$('station').append(option);}
jump(new URLSearchParams(location.search).get('station')??station);
if(!position)jump(station);
$('station').addEventListener('change',()=>jump($('station').value));
$('reset').addEventListener('click',()=>jump(station));
$('level').addEventListener('click',()=>{pitch=0;dirty=true;});
$('mode').addEventListener('change',()=>dirty=true);
for(const id of ['paper','orientation','margin','nib','export-kind'])for(const type of ['input','change'])$(id).addEventListener(type,stats);
view.addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(recognised.has(k)){e.preventDefault();keys.add(k);}});
view.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
view.addEventListener('blur',()=>keys.clear());
window.addEventListener('blur',()=>{keys.clear();held.clear();drag=null;});
document.addEventListener('visibilitychange',()=>{keys.clear();held.clear();drag=null;});
for(const button of document.querySelectorAll('[data-key]')){
  const key=button.dataset.key;
  button.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();button.setPointerCapture(e.pointerId);held.set(e.pointerId,key);});
  for(const type of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(type,e=>held.delete(e.pointerId));
  button.addEventListener('click',e=>{if(e.detail===0)advance(.16,new Set([key]));});
}
view.addEventListener('pointerdown',e=>{if(e.button!==0||drag)return;view.focus({preventScroll:true});view.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY};e.preventDefault();});
view.addEventListener('pointermove',e=>{if(drag?.id!==e.pointerId)return;yaw=wrap(yaw-(e.clientX-drag.x)*.006);pitch=clamp(pitch+(e.clientY-drag.y)*.006,-Math.PI/3,Math.PI/3);drag.x=e.clientX;drag.y=e.clientY;dirty=true;});
for(const type of ['pointerup','pointercancel','lostpointercapture'])view.addEventListener(type,e=>{if(drag?.id===e.pointerId)drag=null;});
$('export').addEventListener('click',()=>{
  try{if(dirty)render();const out=plot(),url=URL.createObjectURL(new Blob([out.svg],{type:'image/svg+xml'})),a=document.createElement('a');
    a.href=url;a.download='titanic-1911-a-deck-'+$('export-kind').value+'-'+$('paper').value.toLowerCase()+'.svg';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
  }catch(e){$('export-stats').textContent=e.message;}
});
const observer=new ResizeObserver(()=>dirty=true);observer.observe($('view-wrap'));observer.observe(map);
function frame(t){
  const dt=last===undefined?0:clamp((t-last)/1000,0,.05);last=t;
  advance(dt,new Set([...keys,...held.values()]));if(dirty)render();requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
