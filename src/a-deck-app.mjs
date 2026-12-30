import {planProjection} from './titanic-a-deck.mjs';
import {DECKS,STAIR_ENDPOINTS,GRAND_STAIR,COMPARISON_MARKS,stationState,canEnterGrandStair,enterGrandStair,moveGrandStair,worldCamera,worldScene,exportTitanicInteriorSVG} from './titanic-decks.mjs';
import {moveObserver} from './interior-geometry.mjs';
import {renderScene} from './projection.mjs';
const $=id=>document.getElementById(id),view=$('view'),map=$('plan');
const ctx=view.getContext('2d'),mapCtx=map.getContext('2d');
const plans=Object.fromEntries(Object.entries(DECKS).map(([id,d])=>[id,planProjection(d.model)]));
const keys=new Set(),held=new Map(),recognised=new Set(['w','a','s','d','arrowleft','arrowright','arrowup','arrowdown']);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const params=new URLSearchParams(location.search);
let selectedDeck=DECKS[params.get('deck')]?params.get('deck'):'a',selectedStation,stationOptionsDeck,state,dirty=true,aspect=1.6,lines=[],last,drag=null;
const sceneCache=new Map();
function scene(){
 const key=(state.kind==='stair'?'stair':state.deck)+':'+Boolean($('hatch').checked);
 if(!sceneCache.has(key))sceneCache.set(key,worldScene(state,{hatch:Boolean($('hatch').checked)}));
 return sceneCache.get(key);
}
function mapDeck(){return state.kind==='deck'?state.deck:state.distance<GRAND_STAIR.length/2?'a':'b';}
function fillStations(deck){
 if(stationOptionsDeck===deck)return;
 const select=$('station');select.replaceChildren();
 for(const s of DECKS[deck].stations){
  const option=document.createElement('option');option.value=s.id;option.textContent=s.name;select.append(option);
 }
 stationOptionsDeck=deck;
}
function sync(){
 const onStair=state.kind==='stair',deck=mapDeck();
 $('deck').value=selectedDeck;$('deck').disabled=onStair;
 $('station').disabled=onStair;
 $('reset').disabled=onStair;
 $('stair-access').disabled=onStair||!canEnterGrandStair(state);
 $('stair-access').textContent=onStair?'On the Grand Staircase':selectedDeck==='a'?'Descend to B Deck':'Ascend to A Deck';
 $('deck-title').textContent=onStair?'Grand Staircase · A ↔ B':selectedDeck==='a'?'A Deck · Promenade Deck':'B Deck · central bridge';
 $('plan-title').textContent=DECKS[deck].name+' plan';
 $('export-kind').disabled=onStair;
 if(onStair){
  $('export-kind').value='perspective';
  $('station-name').textContent='Grand Staircase';
  $('stair-info').textContent='W / ↑ to proceed, S / ↓ to reverse. Lateral movement is constrained to the interpreted flight.';
 }else{
  fillStations(selectedDeck);$('station').value=selectedStation;
  $('station-name').textContent=DECKS[selectedDeck].stations.find(s=>s.id===selectedStation)?.name??DECKS[selectedDeck].name;
  $('stair-info').textContent=canEnterGrandStair(state)?'Ready at the landing. Enter the staircase, then walk using W/S or the touch buttons.':'Choose the Grand Staircase landing viewpoint or walk to the marked access point.';
 }
}
function jump(deck,id){
 const s=DECKS[deck].stations.find(s=>s.id===id)??DECKS[deck].stations[0];
 selectedDeck=deck;selectedStation=s.id;state=stationState(deck,s.id);
 keys.clear();held.clear();dirty=true;sync();
}
function enter(){
 const next=enterGrandStair(state);
 if(!next)return;
 state=next;keys.clear();held.clear();dirty=true;sync();view.focus({preventScroll:true});
}
function advance(dt,active){
 if(!dt||!active.size)return;
 const turn=Number(active.has('arrowright'))-Number(active.has('arrowleft'));
 const tilt=Number(active.has('arrowup'))-Number(active.has('arrowdown'));
 const forward=Number(active.has('w'))-Number(active.has('s'));
 const side=Number(active.has('d'))-Number(active.has('a'));
 let movement='Ready';
 if(state.kind==='stair'){
  if(forward){
   const next=moveGrandStair(state,forward*state.direction*1.25*dt);
   if(next.kind==='deck'){
    selectedDeck=next.deck;selectedStation=STAIR_ENDPOINTS[next.deck].id;
    // Stop at the physical landing; a new press continues free walking.
    keys.clear();held.clear();
   }
   state=next;movement=next.kind==='deck'?'Arrived':'On stairs';dirty=true;sync();
  }else if(side)movement='Guided stairs';
 }else if(forward||side){
  const k=1.8*dt/Math.hypot(forward,side),yaw=state.yaw;
  const delta=[k*(forward*Math.sin(yaw)+side*Math.cos(yaw)),k*(forward*Math.cos(yaw)-side*Math.sin(yaw))];
  const next=moveObserver(DECKS[state.deck].model,state.position,delta);
  const distance=Math.hypot(next[0]-state.position[0],next[1]-state.position[1]);
  movement=distance<Math.hypot(...delta)*.95?'Barrier':'Walking';
  state={...state,position:next};dirty=true;sync();
 }
 if(turn||tilt){state={...state,yaw:wrap(state.yaw+turn*1.6*dt),pitch:clamp(state.pitch+tilt*1.3*dt,-Math.PI/3,Math.PI/3)};dirty=true;}
 $('movement-stat').textContent=movement;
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
function drawMap(camera){
 const deck=mapDeck(),model=DECKS[deck].model,plan=plans[deck];
 const [w,h]=size(map),scale=Math.min(w/plan.aspect,h),pw=scale*plan.aspect,ph=scale;
 const toCanvas=p=>[w/2+p.x*pw/2,h/2-p.y*ph/2],project=p=>toCanvas(plan.project(p));
 mapCtx.fillStyle='#fcfaf2';mapCtx.fillRect(0,0,w,h);mapCtx.fillStyle='#c9d1c9';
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
 if($('comparison').checked){
  mapCtx.setLineDash([5,4]);mapCtx.strokeStyle='#b35555';mapCtx.lineWidth=Math.max(2,h/80);
  stroke(mapCtx,COMPARISON_MARKS[deck],project);mapCtx.setLineDash([]);
 }
 const [sx,sy]=project(STAIR_ENDPOINTS[deck].position),r=Math.max(4,h/43);
 mapCtx.fillStyle='#8053a4';mapCtx.beginPath();mapCtx.arc(sx,sy,r*1.3,0,Math.PI*2);mapCtx.fill();
 const [x,y]=project([camera.x,camera.z]);
 mapCtx.fillStyle='#326b96';mapCtx.beginPath();mapCtx.arc(x,y,r,0,Math.PI*2);mapCtx.fill();
 mapCtx.strokeStyle='#326b96';mapCtx.lineWidth=r*.55;mapCtx.beginPath();
 mapCtx.moveTo(x,y);mapCtx.lineTo(x+2.8*r*Math.cos(camera.yaw),y+2.8*r*Math.sin(camera.yaw));mapCtx.stroke();
}
function plot(){
 const kind=state.kind==='stair'?'perspective':$('export-kind').value,plan=plans[mapDeck()],penWidth=Number($('nib').value);
 const strokeStyles=$('weight').value==='architectural'?{structure:penWidth,detail:Math.max(.12,penWidth*.72),hatch:Math.max(.1,penWidth*.48)}:null;
 return exportTitanicInteriorSVG(kind==='plan'?plan.lines:lines,{paper:$('paper').value,orientation:$('orientation').value,margin:Number($('margin').value),penWidth,strokeStyles,aspect:kind==='plan'?plan.aspect:aspect},state.kind==='stair'?'stair':state.deck,kind);
}
function stats(){
 try{const out=plot();$('export-stats').textContent=out.width+' × '+out.height+' mm · '+out.segments+' paths · '+(out.lengthMm/1000).toFixed(2)+' m';$('export').disabled=!out.segments;}
 catch(e){$('export-stats').textContent=e.message;$('export').disabled=true;}
}
function render(){
 const start=performance.now(),[w,h]=size(view);aspect=w/h;
 const camera=worldCamera(state),mode=$('mode').value;
 lines=renderScene(scene(),camera,{fov:65,aspect,far:300,mode});
 ctx.fillStyle='#fcfaf2';ctx.fillRect(0,0,w,h);
 ctx.lineCap='round';ctx.lineJoin='round';
 for(const [style,colour,factor] of [['structure','#344841',1],['detail','#50645a',.75],['hatch','#7d8b80',.55]]){
  ctx.strokeStyle=colour;ctx.lineWidth=Math.max(.65,h/600*factor);
  stroke(ctx,lines.filter(l=>(l.style??'structure')===style),p=>[(p.x+1)*w/2,(1-p.y)*h/2]);
 }
 drawMap(camera);
 $('position-stat').textContent=[camera.x,camera.z].map(n=>n.toFixed(1)).join(', ')+' m';
 $('elevation-stat').textContent=camera.y.toFixed(2)+' m';
 $('heading-stat').textContent=Math.round(wrap(camera.yaw)*180/Math.PI)+'°';
 $('segments').textContent=String(lines.length);
 $('render-time').textContent=(performance.now()-start).toFixed(1)+' ms render';
 stats();dirty=false;
}
jump(selectedDeck,params.get('station')??DECKS[selectedDeck].stations[0].id);
$('deck').addEventListener('change',()=>jump($('deck').value,DECKS[$('deck').value].stations[0].id));
$('station').addEventListener('change',()=>jump(selectedDeck,$('station').value));
$('reset').addEventListener('click',()=>jump(selectedDeck,selectedStation));
$('stair-access').addEventListener('click',enter);
$('level').addEventListener('click',()=>{state={...state,pitch:0};dirty=true;});
for(const id of ['mode','hatch','comparison'])$(id).addEventListener('change',()=>dirty=true);
for(const id of ['paper','orientation','margin','nib','export-kind','weight'])for(const type of ['input','change'])$(id).addEventListener(type,stats);
view.addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(recognised.has(k)){e.preventDefault();keys.add(k);}});
view.addEventListener('keyup',e=>{keys.delete(e.key.toLowerCase());if(!keys.size)$('movement-stat').textContent='Ready';});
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
view.addEventListener('pointermove',e=>{if(drag?.id!==e.pointerId)return;state={...state,yaw:wrap(state.yaw-(e.clientX-drag.x)*.006),pitch:clamp(state.pitch+(e.clientY-drag.y)*.006,-Math.PI/3,Math.PI/3)};drag.x=e.clientX;drag.y=e.clientY;dirty=true;});
for(const type of ['pointerup','pointercancel','lostpointercapture'])view.addEventListener(type,e=>{if(drag?.id===e.pointerId)drag=null;});
$('export').addEventListener('click',()=>{
 try{if(dirty)render();const out=plot(),url=URL.createObjectURL(new Blob([out.svg],{type:'image/svg+xml'})),a=document.createElement('a');
  a.href=url;a.download='titanic-1911-'+(state.kind==='stair'?'grand-staircase':state.deck+'-deck')+'-'+$('export-kind').value+'-'+$('paper').value.toLowerCase()+'.svg';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
 }catch(e){$('export-stats').textContent=e.message;}
});
const observer=new ResizeObserver(()=>dirty=true);observer.observe($('view-wrap'));observer.observe(map);
function frame(t){
 const dt=last===undefined?0:clamp((t-last)/1000,0,.05);last=t;
 advance(dt,new Set([...keys,...held.values()]));if(dirty)render();requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
