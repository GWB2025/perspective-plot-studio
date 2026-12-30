import {exportSVG} from './export.mjs';
import {SURVEY_DECKS,SURVEY_SHEETS} from './titanic-survey-data.mjs';
export {SURVEY_DECKS,SURVEY_SHEETS};

const finitePair=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite);
const signedArea=ring=>ring.reduce((s,[x,y],i)=>{
  const [u,v]=ring[(i+1)%ring.length];return s+x*v-y*u;
},0)/2;

// Image u/v axes are rotated into the deck's fitted centreline.
// Ship coordinates follow the existing model: X starboard, Y up, Z forward.
export function pixelToWorld(pixel,cal,elevation){
  if(!finitePair(pixel)||!finitePair(cal.origin)||!finitePair(cal.forward)||
    !Number.isFinite(cal.metresPerPixel)||cal.metresPerPixel<=0||
    !Number.isFinite(elevation))throw new RangeError('Invalid survey calibration');
  const [du,dv]=cal.forward,length=Math.hypot(du,dv);
  if(!length)throw new RangeError('Centreline direction is zero');
  const u=(pixel[0]-cal.origin[0])*cal.metresPerPixel;
  const v=(pixel[1]-cal.origin[1])*cal.metresPerPixel;
  return [(-dv*u+du*v)/length,elevation,(du*u+dv*v)/length];
}

// Plate VII engine-room section: nominal centreline levels, registered
// vertically to the Plate III midship keel and Boat Deck. No sheer/camber yet.
export function surveyElevation(pixelY){
  if(!Number.isFinite(pixelY))throw new RangeError('Invalid elevation pixel');
  return (947-pixelY)*SURVEY_SHEETS.VII.metresPerPixel;
}

export function validateSurvey(decks){
  if(!Array.isArray(decks)||!decks.length)throw new TypeError('No survey decks');
  const ids=new Set();
  for(const d of decks){
    const sheet=SURVEY_SHEETS[d.sheet];
    if(typeof d.id!=='string'||!d.id||ids.has(d.id)||!sheet||
      typeof d.name!=='string'||!d.name||!Number.isFinite(d.elevationPixel)||
      d.elevationPixel<0||d.elevationPixel>=947)throw new RangeError('Invalid survey deck');
    ids.add(d.id);
    const cal={...d,metresPerPixel:sheet.metresPerPixel};
    pixelToWorld(d.origin,cal,surveyElevation(d.elevationPixel));
    if(!Array.isArray(d.outline)||!d.outline.length||!Array.isArray(d.features))
      throw new RangeError('Missing survey outlines');
    for(const f of d.features)if(typeof f.name!=='string'||!f.name)throw new RangeError('Unnamed feature');
    for(const ring of [...d.outline,...d.features.map(f=>f.ring)]){
      if(!Array.isArray(ring)||ring.length<3||
        !ring.every(p=>finitePair(p)&&p[0]>=0&&p[0]<sheet.width&&p[1]>=0&&p[1]<sheet.height)||
        Math.abs(signedArea(ring))<1||new Set(ring.map(p=>p.join(','))).size!==ring.length)
        throw new RangeError('Invalid survey ring');
    }
  }
  return decks;
}

export function buildDeckSurvey(selection='all'){
  validateSurvey(SURVEY_DECKS);
  if(selection!=='all'&&!SURVEY_DECKS.some(d=>d.id===selection))
    throw new RangeError('Unknown survey deck');
  const edges=[],keys=new Set();
  for(const d of SURVEY_DECKS){
    if(selection!=='all'&&d.id!==selection)continue;
    const cal={...d,metresPerPixel:SURVEY_SHEETS[d.sheet].metresPerPixel};
    const y=surveyElevation(d.elevationPixel);
    function addRing(ring,kind,name){
      const points=ring.map(p=>pixelToWorld(p,cal,y));
      for(let i=0;i<points.length;i++){
        const a=points[i],b=points[(i+1)%points.length];
        const key=[a.join(','),b.join(',')].sort().join('|');
        if(keys.has(key))continue;
        keys.add(key);edges.push({a,b,deck:d.id,kind,name,source:'SB1911',plate:cal.sheet});
      }
    }
    d.outline.forEach(r=>addRing(r,'outline',d.name));
    d.features.forEach(f=>addRing(f.ring,'feature',f.name));
  }
  // Survey linework is intentionally not a solid deck or a collision mesh:
  // G/Orlop and machinery-space openings are not yet traced.
  return {faces:[],edges};
}


// Preserve plot paths and physical dimensions; put provenance in the SVG description.
export function exportSurveySVG(lines,settings,selection='all'){
  const deck=SURVEY_DECKS.find(d=>d.id===selection);
  if(selection!=='all'&&!deck)throw new RangeError('Unknown survey deck');
  const label=deck?deck.name:'All nominal deck levels';
  const plate=deck?'Plate '+deck.sheet:'Plates III–V';
  const description=`Titanic World – ${label}; preliminary 1911 Olympic/Titanic design, not the verified April 1912 arrangement. The Shipbuilder, ${plate} and Plate VII; Internet Archive, digitised copy from the collection of João Gonçalves. Public Domain Mark 1.0. Approximate outline linework; not a walkable deck or scale engineering survey.`;
  const escaped=description.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const result=exportSVG(lines,settings);
  return {...result,svg:result.svg.replace('>\n','>\n<desc>'+escaped+'</desc>\n')};
}
