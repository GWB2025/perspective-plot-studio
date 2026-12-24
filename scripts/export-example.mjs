import {mkdir,writeFile} from 'node:fs/promises';
import {WORLDS} from '../src/worlds.mjs';
import {validateWorld,buildScene,initialPlayer} from '../src/world.mjs';
import {renderScene} from '../src/projection.mjs';
import {exportSVG} from '../src/export.mjs';

const folder=new URL('../examples/',import.meta.url);
await mkdir(folder,{recursive:true});
for(const specification of WORLDS){
  const world=validateWorld(specification);
  const slug=world.name.toLowerCase().replaceAll(' ','-');
  const result=exportSVG(renderScene(buildScene(world),initialPlayer(world)));
  await writeFile(new URL(slug+'.json',folder),JSON.stringify(specification,null,2)+'\n');
  await writeFile(new URL(slug+'.svg',folder),result.svg);
  console.log(world.name+': '+result.segments+' paths, '+result.lengthMm.toFixed(1)+' mm pen-down travel');
}
