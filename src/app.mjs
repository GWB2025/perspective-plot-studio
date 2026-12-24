import {WORLDS} from './worlds.mjs';
import {TITANIC_INTERIORS} from './titanic.mjs';
import {validateWorld,buildScene,initialPlayer,movePlayer,cell} from './world.mjs';
import {renderScene} from './projection.mjs';
import {exportSVG} from './export.mjs';
const $=id=>document.getElementById(id);
const view=$('view'),map=$('map'),ctx=view.getContext('2d'),mc=map.getContext('2d');
const options=[...WORLDS,...TITANIC_INTERIORS].map(w=>structuredClone(w));
const palette=['#dbe9de','#e7dfcc','#d8e1eb','#ead8d1','#e5deed','#dce9d7'];
let world,scene,player,segments=[],trail=[],dirty=true,viewAspect=1.6,drag=null,worldIndex=0,noticeTimer;
const hold=new Map(),keys=new Set();
let lastTime=performance.now();
const keymap={KeyW:'forward',ArrowUp:'forward',KeyS:'back',ArrowDown:'back',KeyA:'left',KeyD:'right',ArrowLeft:'turnLeft',ArrowRight:'turnRight',KeyQ:'turnLeft',KeyE:'turnRight',KeyR:'lookUp',KeyF:'lookDown'};

function announce(message){
  clearTimeout(noticeTimer);$('alert').hidden=false;$('alert').textContent=message;
  noticeTimer=setTimeout(()=>$('alert').hidden=true,7000);
}
function download(text,name,type){
  const url=URL.createObjectURL(new Blob([text],{type})),a=document.createElement('a');
  a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
}
function slug(name){return name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'world';}
function worldOptions(){
  $('world').replaceChildren(...options.map((w,i)=>{
    const el=document.createElement('option');el.value=String(i);el.textContent=w.name;return el;
  }));
  $('world').value=String(worldIndex);
}
function setWorld(index){
  const next=validateWorld(options[index]),mesh=buildScene(next);
  worldIndex=index;world=next;scene=mesh;player=initialPlayer(world);
  trail=[[player.x,player.z]];dirty=true;worldOptions();$('scene-name').textContent=world.name;
  const keys=Object.keys(world.zones).sort();
  $('zone-key').replaceChildren(...keys.map((key,i)=>{
    const el=document.createElement('span'),swatch=document.createElement('i');
    swatch.style.background=palette[i%palette.length];const titanicLabels=world.name===TITANIC_INTERIORS[0].name?{A:'Promenade / passage',B:'Cabins',C:'Lounge'}:world.name===TITANIC_INTERIORS[1].name?{A:'Reception / passage',B:'Cabins',C:'Dining area'}:null;
    el.append(swatch,document.createTextNode(titanicLabels?.[key]??(key+' · '+world.zones[key].floor.toFixed(2)+' m')));
    return el;
  }));
}
function resize(canvas){
  const rect=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);
  const w=Math.max(1,Math.round(rect.width*dpr)),h=Math.max(1,Math.round(rect.height*dpr));
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
}
function projectToCanvas(p,w,h){return [(p.x+1)*w/2,(1-p.y)*h/2];}
function renderView(){
  resize(view);
  const w=view.width,h=view.height;viewAspect=w/h;
  const start=performance.now(),fov=Number($('fov').value),mode=$('mode').value;
  segments=renderScene(scene,player,{fov,aspect:viewAspect,mode});
  ctx.fillStyle='#fcfaf2';ctx.fillRect(0,0,w,h);
  // Draw the actual projected feature edges, without embellishment.
  ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle=mode==='hidden'?'#21352e':'#5a6b65';
  ctx.lineWidth=Math.max(1.1,Math.min(w,h)/520);ctx.beginPath();
  for(const {a,b} of segments){
    ctx.moveTo(...projectToCanvas(a,w,h));ctx.lineTo(...projectToCanvas(b,w,h));
  }
  ctx.stroke();
  $('scene-name').textContent=world.name;
  $('view-mode').textContent=mode==='hidden'?'Hidden line':'Wireframe';
  $('position').textContent=player.x.toFixed(2)+' / '+player.z.toFixed(2)+' m';
  $('heading').textContent=((player.yaw*180/Math.PI%360+360)%360).toFixed(0)+'°';
  $('floor').textContent=player.floor.toFixed(2)+' m';
  $('segments').textContent=String(segments.length);
  $('render-time').textContent=(performance.now()-start).toFixed(1)+' ms render';
  updateExport();
}
function drawMap(){
  resize(map);const W=map.width,H=map.height;
  const pad=12*(devicePixelRatio>1?2:1),unit=Math.min((W-2*pad)/world.width,(H-2*pad)/world.height);
  const ox=(W-unit*world.width)/2,oy=(H-unit*world.height)/2;
  const toCanvas=(x,z)=>[ox+x/world.cellSize*unit,oy+z/world.cellSize*unit];
  mc.fillStyle='#e8ede7';mc.fillRect(0,0,W,H);
  const ids=Object.keys(world.zones).sort();
  for(let r=0;r<world.height;r++)for(let c=0;c<world.width;c++){
    const id=world.rows[r][c],zone=cell(world,c,r);
    mc.fillStyle=zone?palette[ids.indexOf(id)%palette.length]:'#799084';
    mc.fillRect(ox+c*unit,oy+r*unit,unit+.15,unit+.15);
    if(zone){
      mc.strokeStyle='#6b847a34';mc.lineWidth=.65;mc.strokeRect(ox+c*unit,oy+r*unit,unit,unit);
      if(unit>22){
        mc.fillStyle='#587066';mc.font=Math.max(8,unit*.34)+'px sans-serif';mc.textAlign='center';mc.textBaseline='middle';
        mc.fillText(id,ox+(c+.5)*unit,oy+(r+.5)*unit);
      }
    }
  }
  if($('trail').checked&&trail.length>1){
    mc.strokeStyle='#ad7043aa';mc.lineWidth=Math.max(1,unit*.075);mc.lineJoin='round';mc.beginPath();
    trail.forEach((p,i)=>i?mc.lineTo(...toCanvas(...p)):mc.moveTo(...toCanvas(...p)));mc.stroke();
  }
  const [px,pz]=toCanvas(player.x,player.z);
  const half=Math.atan(Math.tan(Number($('fov').value)*Math.PI/360)*viewAspect);
  const radius=unit*2.2;
  mc.fillStyle='#276e5330';mc.beginPath();mc.moveTo(px,pz);
  for(let i=0;i<=16;i++){
    const a=player.yaw-half+i/16*half*2;mc.lineTo(px+Math.sin(a)*radius,pz+Math.cos(a)*radius);
  }
  mc.closePath();mc.fill();
  mc.fillStyle='#1d6547';mc.strokeStyle='#fff';mc.lineWidth=Math.max(1,unit*.05);
  const point=(yaw,r)=>[px+Math.sin(yaw)*r,pz+Math.cos(yaw)*r];
  mc.beginPath();mc.moveTo(...point(player.yaw,unit*.45));
  mc.lineTo(...point(player.yaw+2.38,unit*.33));mc.lineTo(...point(player.yaw-2.38,unit*.33));
  mc.closePath();mc.fill();mc.stroke();
}
function exportSettings(){return {paper:$('paper').value,orientation:$('orientation').value,margin:Number($('margin').value),aspect:viewAspect,penWidth:Number($('nib').value)};}
function updateExport(){
  try{
    const p=exportSVG(segments,exportSettings());
    $('export-stats').textContent=p.segments ? p.width+' × '+p.height+' mm · '+p.segments+' paths · '+(p.lengthMm/1000).toFixed(2)+' m' : 'No visible edges — change viewpoint';
    $('export').disabled=p.segments===0;
  }catch(error){$('export-stats').textContent=error.message;$('export').disabled=true;}
}
function active(action){return keys.has(action)||[...hold.values()].includes(action);}
function clampPitch(v){return Math.max(-.65,Math.min(.65,v));}
function frame(now){
  const dt=Math.min(.05,Math.max(0,(now-lastTime)/1000));lastTime=now;
  let turn=(active('turnRight')?1:0)-(active('turnLeft')?1:0),
      pitch=(active('lookUp')?1:0)-(active('lookDown')?1:0);
  if(turn||pitch){player.yaw+=turn*dt*1.7;player.pitch=clampPitch(player.pitch+pitch*dt*1.1);dirty=true;}
  let fw=(active('forward')?1:0)-(active('back')?1:0),
      right=(active('right')?1:0)-(active('left')?1:0);
  if(fw||right){
    const length=Math.hypot(fw,right),speed=Number($('speed').value)*dt/length,old=player;
    player=movePlayer(world,player,(Math.sin(player.yaw)*fw+Math.cos(player.yaw)*right)*speed,(Math.cos(player.yaw)*fw-Math.sin(player.yaw)*right)*speed);
    if(Math.hypot(player.x-old.x,player.z-old.z)>1e-8)dirty=true;
    if(Math.hypot(player.x-trail.at(-1)[0],player.z-trail.at(-1)[1])>.23){
      trail.push([player.x,player.z]);if(trail.length>800)trail.shift();
    }
  }
  if(dirty){dirty=false;renderView();drawMap();}
  requestAnimationFrame(frame);
}
const pressedCodes=new Map();
window.addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey||['INPUT','SELECT','TEXTAREA','BUTTON'].includes(document.activeElement?.tagName))return;
  const action=keymap[e.code];if(!action)return;e.preventDefault();pressedCodes.set(e.code,action);keys.add(action);
});
window.addEventListener('keyup',e=>{
  const action=pressedCodes.get(e.code);if(!action)return;
  pressedCodes.delete(e.code);if(![...pressedCodes.values()].includes(action))keys.delete(action);
});
function clearControls(){keys.clear();pressedCodes.clear();hold.clear();drag=null;document.querySelectorAll('.active').forEach(el=>el.classList.remove('active'));}
window.addEventListener('blur',clearControls);
document.addEventListener('visibilitychange',()=>{if(document.hidden)clearControls();});
for(const button of document.querySelectorAll('[data-hold]')){
  button.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;e.preventDefault();button.setPointerCapture(e.pointerId);
    hold.set(e.pointerId,button.dataset.hold);button.classList.add('active');
  });
  const release=e=>{hold.delete(e.pointerId);button.classList.remove('active');};
  button.addEventListener('pointerup',release);button.addEventListener('pointercancel',release);button.addEventListener('lostpointercapture',release);
  // Keyboard focus users can press and hold Space or Enter.
  button.addEventListener('keydown',e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();hold.set(button,button.dataset.hold);button.classList.add('active');}});
  button.addEventListener('keyup',e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();hold.delete(button);button.classList.remove('active');}});
  button.addEventListener('blur',()=>{hold.delete(button);button.classList.remove('active');});
}
view.addEventListener('pointerdown',e=>{
  if(e.button!==0||drag)return;view.focus({preventScroll:true});view.setPointerCapture(e.pointerId);
  drag={id:e.pointerId,x:e.clientX,y:e.clientY};e.preventDefault();
});
view.addEventListener('pointermove',e=>{
  if(drag?.id!==e.pointerId)return;
  player.yaw+=(e.clientX-drag.x)*.006;
  player.pitch=clampPitch(player.pitch-(e.clientY-drag.y)*.006);
  drag.x=e.clientX;drag.y=e.clientY;dirty=true;
});
const endDrag=e=>{if(drag?.id===e.pointerId)drag=null;};
view.addEventListener('pointerup',endDrag);view.addEventListener('pointercancel',endDrag);view.addEventListener('lostpointercapture',endDrag);
$('world').addEventListener('change',()=>{setWorld(Number($('world').value));view.focus({preventScroll:true});});
$('reset').addEventListener('click',()=>{player=initialPlayer(world);trail=[[player.x,player.z]];dirty=true;view.focus({preventScroll:true});});
$('level').addEventListener('click',()=>{player.pitch=0;dirty=true;view.focus({preventScroll:true});});
$('mode').addEventListener('change',()=>dirty=true);
$('fov').addEventListener('input',()=>{$('fov-value').textContent=$('fov').value+'°';dirty=true;});
$('trail').addEventListener('change',()=>dirty=true);
for(const id of ['paper','orientation','margin','nib'])$(id).addEventListener('input',updateExport);
$('export').addEventListener('click',()=>{
  try{
    // Recalculate immediately so the exported geometry matches the current camera.
    renderView();const p=exportSVG(segments,exportSettings());
    download(p.svg,slug(world.name)+'-perspective.svg','image/svg+xml');
    announce('SVG exported at '+p.width+' × '+p.height+' mm. Import into SVG Plotter at actual size.');
  }catch(error){announce(error.message);}
});
$('save-world').addEventListener('click',()=>download(JSON.stringify(options[worldIndex],null,2)+'\n',slug(world.name)+'.json','application/json'));
$('import').addEventListener('change',async e=>{
  const file=e.target.files?.[0];e.target.value='';if(!file)return;
  try{
    if(file.size>50000)throw new Error('World file must be under 50 kB.');
    const spec=JSON.parse(await file.text()),valid=validateWorld(spec);
    // Keep only sanitised, supported schema fields.
    options.push({name:valid.name,cellSize:valid.cellSize,rows:[...valid.rows],zones:valid.zones,start:valid.start});
    setWorld(options.length-1);announce('Imported '+valid.name+'.');
  }catch(error){announce('Import rejected: '+error.message);}
});
new ResizeObserver(()=>dirty=true).observe($('view-wrap'));
window.addEventListener('resize',()=>dirty=true);
const requested=new URLSearchParams(location.search).get('world');
const initial=requested==='titanic-a'?WORLDS.length:requested==='titanic-d'?WORLDS.length+1:0;
setWorld(initial);requestAnimationFrame(frame);

