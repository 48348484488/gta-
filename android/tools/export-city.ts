// Original map definitions are the source of truth. No duplicate city layout.
import { CITY_W, CITY_H, CITY_BUILDINGS, CITY_ROADS, CITY_SOLID_RECTS, CITY_BLOCKS } from '../../src/gameLogic';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const dir=fileURLToPath(new URL('../app/src/main/cpp/generated/',import.meta.url));
mkdirSync(dir,{recursive:true});
type Rect={x:number;y:number;w:number;h:number};
function emit(name:string,items:readonly Rect[]) {
  if(!items.length) throw new Error(name+' is empty');
  return 'inline constexpr Rect '+name+'[] = {\n'+items.map(r=>{
    const v=[r.x,r.y,r.w,r.h];
    if(!v.every(Number.isFinite)||r.w<=0||r.h<=0)throw new Error('Invalid '+name);
    return '  {'+v.map(n=>n.toFixed(4)+'f').join(',')+'},';
  }).join('\n')+'\n};\n';
}
writeFileSync(dir+'city.hpp','#pragma once\nnamespace city {\nstruct Rect { float x,y,w,h; };\ninline constexpr float width='+CITY_W+'.0f, height='+CITY_H+'.0f;\n'+emit('roads',CITY_ROADS)+emit('blocks',CITY_BLOCKS)+emit('buildings',CITY_BUILDINGS)+emit('solids',CITY_SOLID_RECTS)+'}\n');
console.log('Exported', CITY_BUILDINGS.length,'buildings,',CITY_ROADS.length,'roads,',CITY_SOLID_RECTS.length,'obstacles');
