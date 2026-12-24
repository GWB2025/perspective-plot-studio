const PAPERS={A4:[210,297],A5:[148,210],A6:[105,148],Postcard:[105,148]};
export function pageSize(paper,orientation){
  if(!Object.hasOwn(PAPERS,paper)||!['portrait','landscape'].includes(orientation))throw new RangeError('Unknown paper or orientation');
  const [w,h]=PAPERS[paper];return orientation==='landscape'?[h,w]:[w,h];
}
const format=n=>String(Number(n.toFixed(4)));
export function exportSVG(segments,{paper='A6',orientation='landscape',margin=5,aspect=1.6,penWidth=.36}={}){
  const [width,height]=pageSize(paper,orientation);
  if(![margin,aspect,penWidth].every(v=>typeof v==='number'&&Number.isFinite(v))||margin<0||margin*2>=Math.min(width,height)||aspect<=0||aspect>8||penWidth<=0||penWidth>3)throw new RangeError('Invalid export parameters');
  const innerW=Math.min(width-2*margin,(height-2*margin)*aspect),innerH=innerW/aspect;
  const map=p=>{
    if(!p||![p.x,p.y].every(Number.isFinite)||Math.abs(p.x)>1+1e-6||Math.abs(p.y)>1+1e-6)throw new RangeError('Invalid projected endpoint');
    const bound=n=>Math.max(-1,Math.min(1,n));
    return [width/2+bound(p.x)*innerW/2,height/2-bound(p.y)*innerH/2];
  };
  const seen=new Set(),paths=[];let lengthMm=0;
  for(const {a,b} of segments){
    const p=map(a),q=map(b),P=p.map(format).join(' '),Q=q.map(format).join(' ');
    const key=[P,Q].sort().join('|');
    if(P===Q||seen.has(key))continue;
    seen.add(key);paths.push(`<path d="M ${P} L ${Q}"/>`);lengthMm+=Math.hypot(q[0]-p[0],q[1]-p[1]);
  }
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${width}mm" height="${height}mm" viewBox="0 0 ${width} ${height}">\n<g fill="none" stroke="#000000" stroke-width="${format(penWidth)}" stroke-linecap="round" stroke-linejoin="round">\n${paths.join('\n')}\n</g>\n</svg>\n`;
  return {svg,width,height,segments:paths.length,lengthMm,viewWidth:innerW,viewHeight:innerH};
}
