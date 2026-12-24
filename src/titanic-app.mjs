import {buildTitanic,orbitCamera} from './titanic.mjs';
import {renderScene} from './projection.mjs';
import {exportSVG} from './export.mjs';

const $=id=>document.getElementById(id);
const canvas=$('view'),ctx=canvas.getContext('2d'),mesh=buildTitanic();
const presets={
  bow:{azimuth:65,elevation:15,distance:300,fov:44},
  broadside:{azimuth:90,elevation:5,distance:300,fov:44},
  stern:{azimuth:130,elevation:15,distance:300,fov:44},
  above:{azimuth:85,elevation:65,distance:325,fov:44}
};
let state={...presets.bow},selected='bow',segments=[],aspect=1.6,dirty=true,drag=null;
const bounds={azimuth:[-180,180],elevation:[3,80],distance:[180,700],fov:[26,75]};
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
function change(key,value){
  if(key==='azimuth')value=((value+180)%360+360)%360-180;
  const v=clamp(value,...bounds[key]);
  state[key]=v;selected=null;dirty=true;sync();
}
function sync(){
  for(const [key,value] of Object.entries(state)){
    $(key).value=String(value);
    $(key+'-value').textContent=Math.round(value)+(key==='distance'?' m':'°');
  }
  for(const b of document.querySelectorAll('[data-preset]'))b.setAttribute('aria-pressed',String(b.dataset.preset===selected));
}
function preset(id){state={...presets[id]};selected=id;dirty=true;sync();}
function settings(){
  return {paper:$('paper').value,orientation:$('orientation').value,margin:Number($('margin').value),penWidth:Number($('nib').value),aspect};
}
function stats(){
  try{
    const out=exportSVG(segments,settings());
    $('export-stats').textContent=out.width+' × '+out.height+' mm · '+out.segments+' paths · '+(out.lengthMm/1000).toFixed(2)+' m';
    $('export').disabled=!out.segments;
  }catch(e){$('export').disabled=true;$('export-stats').textContent=e.message;}
}
function render(){
  const start=performance.now(),rect=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);
  const width=Math.max(1,Math.round(rect.width*dpr)),height=Math.max(1,Math.round(rect.height*dpr));
  if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
  aspect=width/height;
  const mode=$('mode').value;
  segments=renderScene(mesh,orbitCamera(state),{fov:state.fov,aspect,far:1500,mode});
  ctx.fillStyle='#fcfaf2';ctx.fillRect(0,0,width,height);
  ctx.strokeStyle=mode==='hidden'?'#21352e':'#5a6b65';ctx.lineWidth=Math.max(1,Math.min(width,height)/650);
  ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();
  for(const {a,b} of segments){
    ctx.moveTo((a.x+1)*width/2,(1-a.y)*height/2);
    ctx.lineTo((b.x+1)*width/2,(1-b.y)*height/2);
  }
  ctx.stroke();
  $('view-mode').textContent=mode==='hidden'?'Hidden line':'Wireframe';
  $('azimuth-stat').textContent=Math.round(state.azimuth)+'°';
  $('elevation-stat').textContent=Math.round(state.elevation)+'°';
  $('distance-stat').textContent=Math.round(state.distance)+' m';
  $('segments').textContent=String(segments.length);
  $('render-time').textContent=(performance.now()-start).toFixed(1)+' ms render';
  stats();dirty=false;
}
for(const b of document.querySelectorAll('[data-preset]'))b.addEventListener('click',()=>preset(b.dataset.preset));
for(const key of Object.keys(bounds))$(key).addEventListener('input',()=>change(key,Number($(key).value)));
$('reset').addEventListener('click',()=>preset('bow'));
$('mode').addEventListener('change',()=>dirty=true);
for(const id of ['paper','orientation','margin','nib'])$(id).addEventListener('input',stats);
canvas.addEventListener('pointerdown',e=>{
  if(e.button!==0||drag)return;
  canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);
  drag={id:e.pointerId,x:e.clientX,y:e.clientY};e.preventDefault();
});
canvas.addEventListener('pointermove',e=>{
  if(drag?.id!==e.pointerId)return;
  change('azimuth',state.azimuth-(e.clientX-drag.x)*.45);
  change('elevation',state.elevation+(e.clientY-drag.y)*.35);
  drag.x=e.clientX;drag.y=e.clientY;
});
for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,e=>{if(drag?.id===e.pointerId)drag=null;});
canvas.addEventListener('wheel',e=>{e.preventDefault();change('distance',state.distance*Math.exp(clamp(e.deltaY,-150,150)*.002));},{passive:false});
canvas.addEventListener('keydown',e=>{
  const moves={ArrowLeft:['azimuth',-5],ArrowRight:['azimuth',5],ArrowUp:['elevation',5],ArrowDown:['elevation',-5],'+':['distance',-15],'-':['distance',15]};
  const move=moves[e.key];if(!move)return;e.preventDefault();change(move[0],state[move[0]]+move[1]);
});
$('export').addEventListener('click',()=>{
  try{
    if(dirty)render();
    const result=exportSVG(segments,settings());
    const url=URL.createObjectURL(new Blob([result.svg],{type:'image/svg+xml'})),a=document.createElement('a');
    a.href=url;a.download='titanic-'+(selected??'custom')+'-'+$('paper').value.toLowerCase()+'.svg';a.click();
    setTimeout(()=>URL.revokeObjectURL(url),2000);
  }catch(e){$('export-stats').textContent=e.message;}
});
new ResizeObserver(()=>dirty=true).observe($('view-wrap'));
function frame(){if(dirty)render();requestAnimationFrame(frame);}
sync();requestAnimationFrame(frame);
