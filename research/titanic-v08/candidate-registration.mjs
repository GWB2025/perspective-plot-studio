// Proposal only: deliberately not imported by a-deck.html or v0.7.
// Transform coordinates [u,v] → [Z forward,X starboard] metres.
// The application uses [X,Z]; convert explicitly at the wrapper boundary.
import {DATA} from './candidate-data.mjs';
const finitePair=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite);

export function makeRegistration({matrix,translation}){
  if(!Array.isArray(matrix)||matrix.length!==2||!matrix.every(finitePair)||
      !finitePair(translation))throw new RangeError('Invalid registration');
  const [[a,b],[c,d]]=matrix,[tz,tx]=translation;
  const det=a*d-b*c;
  if(!Number.isFinite(det)||det<=1e-12)throw new RangeError('Reflected or singular registration');
  const check=p=>{if(!finitePair(p))throw new RangeError('Invalid point');return p;};
  const map=p=>{const [u,v]=check(p);return [a*u+b*v+tz,c*u+d*v+tx];};
  const inverse=p=>{
    const [z,x]=check(p),u=z-tz,v=x-tx;
    return [(d*u-b*v)/det,(-c*u+a*v)/det];
  };
  return {map,inverse,world:p=>map(p).reverse(),
    pixel:p=>inverse(check(p).slice().reverse())};
}

export function createAdapter(data=DATA){
  const baseline={},candidate={};
  for(const deck of 'abcd'){
    baseline[deck]=makeRegistration(data.baseline[deck]);
    candidate[deck]=makeRegistration(data.candidate[deck]);
  }
  const migratePoint=(deck,p)=>{
    if(!baseline[deck])throw new RangeError('Unknown deck');
    return candidate[deck].world(baseline[deck].pixel(p));
  };
  const migrateStation=(deck,s)=>{
    if(!Number.isFinite(s.yaw))throw new RangeError('Invalid heading');
    const position=migratePoint(deck,s.position);
    const q=migratePoint(deck,[s.position[0]+Math.sin(s.yaw),s.position[1]+Math.cos(s.yaw)]);
    return {...s,position,yaw:Math.atan2(q[0]-position[0],q[1]-position[1])};
  };
  return {baseline,candidate,migratePoint,migrateStation};
}

// Use only for source-derived plan coordinates. Do not blindly transform
// metre-defined safety clearances, stair widths, deck elevations, fixture
// dimensions, architectural embellishments or reported 192 ft A screen.
export const registrationV8Review=createAdapter();
