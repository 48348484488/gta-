// Build-time only: use the original game's own pixel pipeline; Android runtime is C++.
import { chromium } from 'playwright';
import { mkdirSync,writeFileSync,readFileSync,existsSync,unlinkSync } from 'node:fs';
import { resolve } from 'node:path';
import { buildAdrianMesh } from './adrian-mesh.mjs';
import { CITY_BUILDINGS, getBuildingBlueprint, getHouseArchetype, getBuildingFloorKind, getBuildingWallMaterial, getBuildingWallRect, getBuildingDepthSortY, ROAD_NODES, getLaneTargetPoint, WEAPON_SPECS, createInitialPlayerStats, getDayNightState, applyDamageToPlayer, startPlayerReload,finishPlayerReload, getBuildingOpenHours, isBuildingOpenAtHour, getBuildingStairs, extractSecondFloorObstacles, CITY_DOORWAYS, CITY_SOLID_RECTS, getIntersectionSignalPhase, getPrecinctSpawnPoint, getPrecinctRoadNodes, CITY_NAV_GRID, NAV_CELL, NAV_COLS, NAV_ROWS, getDesiredCitizenRoutineTarget, buildCornerCrosswalkTransition, ROAD_WIDTH, getCharacterDepthSortY, LANE_OFFSET, getSidewalkCorner, stepOffscreenRoadVehicle, stepOffscreenPedestrian, separatePedestrianPair, getBuildingRoomRects, getBuildingContainingPoint, stepVehiclePhysics, findSafeVehicleExit, resolveCityPropCollisions, PARTICLE_COLORS, createParticlePool, spawnBurst, stepParticles } from '../../src/gameLogic';
const out=resolve('android/app/src/main/assets'),gen=resolve('android/app/src/main/cpp/generated');
mkdirSync(out,{recursive:true});mkdirSync(gen,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
try {
 const page=await browser.newPage({viewport:{width:1280,height:720}});
 page.on('pageerror',e=>console.error('Source game:',e.message));
 await page.goto('http://127.0.0.1:4173/',{waitUntil:'load'});
 await page.waitForFunction(()=>{const g=(window as any).__GTA_GAME__;return g?.spritesReady&&g.animSets.player&&g.cityCacheCanvas;},{},{timeout:180000});
 const data=await page.evaluate(()=>{
  const g=(window as any).__GTA_GAME__, images:Record<string,{png:string,w:number,h:number,tw:number,th:number}>={};
  function image(name:string,c:HTMLCanvasElement|null|undefined){
   if(!c||!c.width||!c.height)return '';
   if(images[name])return name;
   const t=document.createElement('canvas');t.width=2**Math.ceil(Math.log2(c.width));t.height=2**Math.ceil(Math.log2(c.height));
   t.getContext('2d')!.drawImage(c,0,0);
   images[name]={png:t.toDataURL('image/png').split(',')[1],w:c.width,h:c.height,tw:t.width,th:t.height};return name;
  }
  const tiles=[];const city=g.cityCacheCanvas;
  for(let y=0;y<city.height;y+=512)for(let x=0;x<city.width;x+=512){
   const t=document.createElement('canvas');t.width=Math.min(512,city.width-x);t.height=Math.min(512,city.height-y);
   t.getContext('2d')!.drawImage(city,x,y,t.width,t.height,0,0,t.width,t.height);
   tiles.push({name:image('tile_'+x+'_'+y,t),x,y,w:t.width,h:t.height});
  }
  for(const [id,c] of g.buildingRoofSprites)image('roof_'+id,c);
  for(const [id,c] of g.buildingClosedRoofSprites)image('closed_'+id,c);
  for(const [id,c] of g.buildingInteriorSprites)image('inside_'+id.replace(':','_'),c);
  const anims:Record<string,any>={};
  function anim(prefix:string,a:any){
   if(!a||anims[prefix])return;
   const res:Record<string,string[]>={};
   for(const d of ['down','up','side'])for(const s of ['idle','walk','run','shoot']){
    const raw=a[d]?.[s]||a[d]?.idle||[];
    const frames=Array.isArray(raw)?raw:[raw];
    res[d+'_'+s]=frames.map((c:HTMLCanvasElement,i:number)=>image(prefix+'_'+d+'_'+s+'_'+i,c));
   }
   res.flash=[image(prefix+'_flash',a.flash)];
   anims[prefix]=res;
  }
  for(const [key,a] of Object.entries(g.animSets))anim(key,a);
  const vehicles=g.vehicles.map((v:any)=>{const p=g.getVehicleVariantPair(v);return {...v,sprite:image('car_'+v.id,p?.sprite||g.getBaseVehicleSprite(v.kind)),wreck:image('wreck_'+v.id,p?.wreck)};});
  const pedestrians=g.pedestrians.map((p:any)=>{let key=p.kind;if(p.visualKey&&g.pedAnimPool.has(p.visualKey)){key='ped_'+p.visualKey.replace(/[^a-zA-Z0-9_-]/g,'_');anim(key,g.pedAnimPool.get(p.visualKey));}return {...p,anim:key};});
  const props=g.cityProps.map((p:any)=>{let c;
   if(p.kind==='palm')c=g.sprites.trees[(p.variant||0)%Math.min(4,g.sprites.trees.length)];
   else if(p.kind==='lamp')c=(p.variant||0)%2?g.modernLampSprite||g.sprites.props[1]:g.sprites.props[1]||g.modernLampSprite;
   else if(p.kind==='bench')c=g.sprites.streetFixtures[3];
   else c=g.sprites.props[p.kind==='hydrant'?2:3];
   return {...p,sprite:image('prop_'+p.kind+'_'+(p.variant||0),c)};
  });
  const pickups=g.pickups.map((p:any)=>({...p,sprite:image('pickup_'+p.kind,p.kind==='cash'?g.sprites.pickups[0]:p.kind==='weapon'?g.sprites.pickups[1]:p.kind==='star'?g.sprites.pickups[2]:p.kind==='armor'?g.sprites.itemsFx[0]:g.sprites.itemsFx[1])}));
  image('shadow',g.shadowSprite);
  for(let i=0;i<4;i++)image('bullet_'+i,g.sprites.bullets[i]);
  image('explosion',g.sprites.itemsFx[2]);image('signal',g.sprites.streetFixtures[2]);
  for(const [i,col] of ['#ef4444','#facc15','#22c55e'].entries())image('signal_glow_'+i,g.signalGlowSprites[col]);
  return {images,tiles,anims,vehicles,pedestrians,props,pickups,player:{x:g.player.x,y:g.player.y}};
 });
 const quote=(v:any)=>JSON.stringify(String(v??''));
 const f=(v:any)=>{if(!Number.isFinite(Number(v)))throw Error('Nonfinite scene value '+v);return Number(v).toFixed(5)+'f';};
 const rect=(b:any)=>[b.x,b.y,b.w,b.h].map(f).join(',');
 const arr=(type:string,name:string,rows:string[])=>'inline const '+type+' '+name+'[]={\n'+rows.join(',\n')+'\n};\n';
 // Keep the approved prototype as default; custom Adrian artwork is opt-in.
 const approved=JSON.parse(readFileSync('android/approved-assets/atlas.json','utf8'));
 const override=process.env.ADRIAN_ATLAS;
 const raw=override?JSON.parse(readFileSync(override,'utf8')):approved;
 const pixelScale=Number(process.env.ADRIAN_PIXEL_SCALE||'1');
 if(!Number.isInteger(pixelScale)||pixelScale<1||pixelScale>16||(!override&&pixelScale!==1))throw Error('Invalid Adrian pixel scale');
 const expected=["Fhead","Ftorso","Fpelvis","Fupper0","Flower0","Fhand0","Fupper1","Flower1","Fhand1","Fthigh0","Fcalf0","Ffoot0","Fthigh1","Fcalf1","Ffoot1","Bhead","Btorso","Bpelvis","Bupper0","Blower0","Bhand0","Bupper1","Blower1","Bhand1","Bthigh0","Bcalf0","Bfoot0","Bthigh1","Bcalf1","Bfoot1","Shead","Storso","Spelvis","Supper","Slower","Shand","Sthigh","Scalf","Sfoot","refF","refS","refB","zF","zS","zB","gun"];
 if(Object.keys(raw).length!==expected.length||expected.some(name=>!Object.prototype.hasOwnProperty.call(raw,name)))throw Error('Rig atlas names mismatch');
 const atlas:Record<string,any>={};
 const pair=(p:any):p is [number,number]=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite);
 for(const name of expected){
  const t=raw[name];
  if(!t||!Number.isInteger(t.w)||!Number.isInteger(t.h)||t.w<1||t.h<1||t.w*pixelScale>1024||t.h*pixelScale>1024)throw Error('Rig dimensions '+name);
  if(!pair(t.p)||t.p[0]<0||t.p[0]>t.w||t.p[1]<0||t.p[1]>t.h)throw Error('Rig pivot '+name);
  const segment=/^(F|B|S)(torso|pelvis|upper|lower|thigh|calf)/.test(name);
  if(segment!==Boolean(t.end)||segment&&(!pair(t.end)||Math.hypot(...t.end)<.001||t.p[0]+t.end[0]<0||t.p[0]+t.end[0]>t.w||t.p[1]+t.end[1]<0||t.p[1]+t.end[1]>t.h))throw Error('Rig endpoint '+name);
  if(typeof t.src!=='string'||!t.src.startsWith('data:image/png;base64,'))throw Error('Rig PNG '+name);
  atlas[name]={...t,sourceW:t.w,sourceH:t.h,w:t.w*pixelScale,h:t.h*pixelScale,p:t.p.map((v:number)=>v*pixelScale),...(segment?{end:t.end.map((v:number)=>v*pixelScale)}:{})};
 }
 const cards=await page.evaluate(async({atlas,strict})=>{
  const result:Record<string,{png:string,w:number,h:number,tw:number,th:number}>={};
  for(const [name,t] of Object.entries(atlas) as [string,any][]){
   const im=new Image();im.src=t.src;await im.decode();if(im.width!==t.sourceW||im.height!==t.sourceH)throw Error('Atlas size '+name);
   const c=document.createElement('canvas');c.width=2**Math.ceil(Math.log2(t.w));c.height=2**Math.ceil(Math.log2(t.h));
   const ctx=c.getContext('2d')!;ctx.imageSmoothingEnabled=false;ctx.drawImage(im,0,0,t.w,t.h);
   if(strict){
    const rgba=ctx.getImageData(0,0,t.w,t.h).data;let opaque=0,transparent=0;
    for(let i=3;i<rgba.length;i+=4){if(rgba[i]===255)opaque++;else if(rgba[i]===0)transparent++;else throw Error('Non-binary alpha '+name);}
    if(!opaque||!transparent)throw Error('Missing artwork or transparency '+name);
   }
   result['rig_'+name]={png:c.toDataURL('image/png').split(',')[1],w:t.w,h:t.h,tw:c.width,th:c.height};
  }return result;
 },{atlas,strict:Boolean(override)});
 console.log('RIG ATLAS',override?'Adrian candidate':'approved prototype',expected.length,'parts, pixel scale',pixelScale);
 Object.assign(data.images,cards);
 // Reuse original material atlases from Dot's approved standalone studio.
 // Extract only known PNG data URLs; do not execute the HTML or depend on network assets.
 const dotStudio=readFileSync('labs/dot/mercadinho/Studio-Mercadinho-Adrian-3D.html','utf8');
 const brand=dotStudio.match(/'brand'\s*:\s*'(data:image\/png;base64,[A-Za-z0-9+/=]+)'/)?.[1];
 const body=dotStudio.match(/const MAT_ADRIAN\s*=\s*'(data:image\/png;base64,[A-Za-z0-9+/=]+)'/)?.[1];
 if(!brand||!body)throw Error('Dot material atlas missing');
 const dotTextures=await page.evaluate(async(srcs)=>{
  const result:Record<string,{png:string,w:number,h:number,tw:number,th:number}>={};
  for(const [name,src] of Object.entries(srcs)){
   const im=new Image();im.src=src;await im.decode();
   if(im.width<128||im.height<128||im.width>2048||im.height>2048)throw Error('Dot texture dimensions '+name);
   const canvas=document.createElement('canvas');
   canvas.width=2**Math.ceil(Math.log2(im.width));canvas.height=2**Math.ceil(Math.log2(im.height));
   canvas.getContext('2d')!.drawImage(im,0,0);
   result[name]={png:canvas.toDataURL('image/png').split(',')[1],w:im.width,h:im.height,tw:canvas.width,th:canvas.height};
  }
  return result;
 },{market_brand:brand,adrian_mesh_material:body});
 Object.assign(data.images,dotTextures);
 const adrianMesh=buildAdrianMesh();
 writeFileSync(out+'/adrian_mesh.bin',adrianMesh);
 console.log('ADRIAN MESH',adrianMesh.readUInt32LE(8),'frames',adrianMesh.readUInt32LE(12),'vertices',adrianMesh.length,'bytes');
 console.log('DOT MATERIALS',Object.keys(dotTextures).join(','));

 // Seamless 128px surface maps, generated at build time (no external assets).
 const architectureTextures=await page.evaluate(()=>{
  const images:Record<string,{png:string,w:number,h:number,tw:number,th:number}>={};
  for(const name of ['brick','plaster','stone','metal','wood','tile','roof','asphalt','concrete']){
   const n=128,c=document.createElement('canvas');c.width=c.height=n;
   const ctx=c.getContext('2d')!,im=ctx.createImageData(n,n);
   for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const a=2*Math.PI*x/n,b=2*Math.PI*y/n;
    const grain=7*Math.sin(29*a+11*b)+4*Math.sin(43*a-37*b)+3*Math.sin(57*a+61*b);
    let shade=230+grain;
    if(name==='brick'){const row=Math.floor(y/16),xx=(x+(row%2)*16)%32;shade=(y%16<2||xx<2?145:231+9*Math.sin(row*1.7+Math.floor((x+(row%2)*16)/32)*2.4))+grain*.55;}
    else if(name==='wood')shade=222+13*Math.sin(12*a+1.8*Math.sin(3*b))+8*Math.sin(34*a+2*Math.sin(b))-(x%32<2?54:0)+grain*.45;
    else if(name==='tile')shade=(x%32<2||y%32<2?143:238)+grain*.35;
    else if(name==='stone')shade=225+18*Math.sin(2*a+3*b+Math.sin(4*a))+grain*.5;
    else if(name==='metal')shade=223+11*Math.sin(16*b)+grain*.3;
    else if(name==='asphalt')shade=195+grain*1.6+12*Math.sin(17*a+19*b)*Math.cos(31*a-23*b);
    else if(name==='concrete')shade=(x%64<2||y%64<2?172:235)+grain*.7;
    else if(name==='roof')shade=(y%16<2||x%16<1?155:211+22*Math.sin(2*Math.PI*(x%16)/16))+grain*.45;
    const k=(y*n+x)*4;im.data[k]=im.data[k+1]=im.data[k+2]=Math.max(0,Math.min(255,Math.round(shade)));im.data[k+3]=255;
   }
   ctx.putImageData(im,0,0);images['arch_'+name]={png:c.toDataURL('image/png').split(',')[1],w:n,h:n,tw:n,th:n};
  }
  return images;
 });
 Object.assign(data.images,architectureTextures);
 const texKeys=Object.keys(data.images);const idx=(s:string)=>texKeys.indexOf(s);
 if(!data.anims.player?.down_idle?.length||data.vehicles.length<50||data.pedestrians.length<100)throw Error('Incomplete original export');
 // Delete old generated sprite PNGs on repeat builds, not unrelated assets.
 const previous=out+'/original_names.txt';
 if(existsSync(previous))for(const name of readFileSync(previous,'utf8').split(/\r?\n/)){
  if(/^[A-Za-z0-9_-]+$/.test(name)&&!name.startsWith('arch_')&&name!=='market_brand'&&name!=='adrian_mesh_material'){
   const p=out+'/'+name+'.png';if(existsSync(p))unlinkSync(p);
  }
 }
 if(existsSync(out+'/hud_rico.png'))unlinkSync(out+'/hud_rico.png');
 const unique=new Map<string,string>(), aliases:string[]=[];
 // Keep logical texture IDs stable for legacy generated metadata, but do not
 // package legacy pixel sprites. Only physical 3D surface maps are emitted.
 for(const name of texKeys){
  if(!name.startsWith('arch_')&&name!=='market_brand'&&name!=='adrian_mesh_material'){aliases.push('__unused_legacy_texture__');continue;}
  const t=data.images[name];
  writeFileSync(out+'/'+name+'.png',Buffer.from(t.png,'base64'));
  unique.set(name,name);aliases.push(name);
 }
 writeFileSync(out+'/original_names.txt',aliases.join('\n')+'\n');
 console.log('TEXTURE DEDUP',texKeys.length,'logical',unique.size,'unique');
 let h='#pragma once\nnamespace original {\nstruct Tex {int w,h,tw,th;};\nstruct Tile {int tex;float x,y,w,h;};\nstruct Building {const char* id;float x,y,w,h,sort;int roof,closed,inside,upper;};\nstruct Anim {const char* key;int d,s,frame,tex;};\nstruct Vehicle {int id;const char* kind;float x,y,angle,speed,maxSpeed,hp,maxHp;int driver,prev,next,tex,wreck;};\nstruct Ped {int id;const char* kind;float x,y,hp;const char* anim;int block,corner;float speed=55;int mag=12;float reload=1.5f;float homeX=0,homeY=0,homeR=0;int patrol=1;float radius=15;int strafe=1;};\nstruct Prop {const char* kind;float x,y;int tex;float radius=9;};\nstruct Pickup {const char* kind;float x,y;int amount,tex;float bob=0;};\nstruct Node {float x,y;int neighbors[4];};\nstruct Lane {int from,to;float x,y;};\nstruct Facility {int open,close;float sx,sy;bool stairs;};\nstruct Obstacle {int building;float x,y,w,h;};\nstruct SightRect {float x,y,w,h;};\n';
 h+=arr('Tex','textures',texKeys.map(k=>{let t=data.images[k];return '{'+[t.w,t.h,t.tw,t.th].join(',')+'}';}));
 h+='inline constexpr int marketBrandTexture='+idx('market_brand')+',adrianMeshTexture='+idx('adrian_mesh_material')+';\n';
 h+=arr('int','architectureTextures',['brick','plaster','stone','metal','wood','tile','roof','asphalt','concrete'].map(k=>String(idx('arch_'+k))));
 h+=arr('Tile','tiles',data.tiles.map((t:any)=>'{'+idx(t.name)+','+rect(t)+'}'));
 h+=arr('Building','buildings',CITY_BUILDINGS.map(b=>{const w=getBuildingWallRect(b);return '{'+[quote(b.id),rect(w),f(getBuildingDepthSortY(b)),idx('roof_'+b.id),idx('closed_'+b.id),idx('inside_'+b.id+'_1'),idx('inside_'+b.id+'_2')].join(',')+'}';}));
 const frames:string[]=[];for(const [key,a] of Object.entries(data.anims))for(const [d,dir] of ['down','up','side'].entries())for(const [s,state] of ['idle','walk','run','shoot'].entries())(a[dir+'_'+state]||[]).forEach((n:string,i:number)=>frames.push('{'+[quote(key),d,s,i,idx(n)].join(',')+'}'));
 h+=arr('Anim','animations',frames);
 h+='struct FlashArt {const char* key;int tex;};\n';
 h+=arr('FlashArt','flashArt',Object.entries(data.anims).map(([k,a])=>'{'+quote(k)+','+idx(a.flash?.[0]||'')+'}'));
 h+=arr('Vehicle','vehicles',data.vehicles.map((v:any)=>'{'+[v.id,quote(v.kind),...([v.x,v.y,v.angle,v.speed,v.maxSpeed,v.hp,v.maxHp].map(f)),v.driver==='none'?0:v.driver==='cop'?2:1,v.prevNodeIndex,v.targetNodeIndex,idx(v.sprite),idx(v.wreck)].join(',')+'}'));
 h+=arr('Ped','peds',data.pedestrians.map((p:any,i:number)=>'{'+[i+1,quote(p.kind),f(p.x),f(p.y),f(p.hp??100),quote(p.anim),p.patrolBlockIndex??0,p.patrolCornerIndex??0,f(p.speed??55),p.maxMag??12,f(p.reloadDuration??1.5),f(p.homeAnchor?.x??0),f(p.homeAnchor?.y??0),f(p.homeAnchor?.radius??0),p.patrolDir??1,f(p.radius??15),p.strafeSign??1].join(',')+'}'));
 h+=arr('Prop','props',data.props.map((p:any)=>'{'+[quote(p.kind),f(p.x),f(p.y),idx(p.sprite),f(p.radius??9)].join(',')+'}'));
 h+=arr('Pickup','pickups',data.pickups.map((p:any)=>'{'+[quote(p.kind),f(p.x),f(p.y),Math.round(p.amount??p.value??100),idx(p.sprite),f(p.bobSeed??0)].join(',')+'}'));
 h+=arr('Node','nodes',ROAD_NODES.map(n=>'{'+[f(n.x),f(n.y),'{'+[...n.neighbors,...Array(4-n.neighbors.length).fill(-1)].join(',')+'}'].join(',')+'}'));
 h+=arr('Lane','lanes',ROAD_NODES.flatMap(n=>n.neighbors.map(to=>{const p=getLaneTargetPoint(n.index,to);return '{'+[n.index,to,f(p.x),f(p.y)].join(',')+'}';})));
 h+='inline constexpr float spawnX='+f(data.player.x)+',spawnY='+f(data.player.y)+';\n';
 h+='inline constexpr int shadow='+idx('shadow')+';\n';
 for(const id of ['club','bank','paintspray','casino']){const p=CITY_BUILDINGS.find(b=>b.id===id)?.pad;if(!p)throw Error('Missing landmark pad '+id);h+='inline constexpr float '+id+'X='+f(p.x)+','+id+'Y='+f(p.y)+';\n';}
 h+=arr('Facility','facilities',CITY_BUILDINGS.map(b=>{const o=getBuildingOpenHours(b),s=getBuildingStairs(b);return '{'+[o?.openHour??-1,o?.closeHour??-1,f(s?s.x+s.w/2:0),f(s?s.y+s.h/2:0),s?'true':'false'].join(',')+'}';}));
 h+=arr('Obstacle','doors',CITY_DOORWAYS.map(d=>'{'+CITY_BUILDINGS.findIndex(b=>b.id===d.buildingId)+','+rect(d)+'}'));
 h+=arr('Obstacle','upperSolids',CITY_BUILDINGS.flatMap((b,i)=>getBuildingStairs(b)?extractSecondFloorObstacles(b).map(r=>'{'+i+','+rect(r)+'}'):[]));
 h+=arr('SightRect','sight',CITY_SOLID_RECTS.filter(r=>r.isWall||r.blocksBullets).map(r=>'{'+rect(r)+'}'));
 h+='inline constexpr float roadHalf='+f(ROAD_WIDTH/2)+',characterSortOffset='+f(getCharacterDepthSortY(0))+';\n';
 h+=arr('int','signalStagger',ROAD_NODES.map(n=>String((n.row+n.col)%2*6)));
 // No pixel-art HUD portrait in the first-person build.
 const precinct=getPrecinctSpawnPoint();
 h+='inline constexpr float precinctX='+f(precinct.x)+',precinctY='+f(precinct.y)+';\n';
 h+=arr('Lane','precinctLanes',getPrecinctRoadNodes().map(n=>{const p=getLaneTargetPoint(n.prevNodeIndex,n.targetNodeIndex);return '{'+[n.prevNodeIndex,n.targetNodeIndex,f(p.x),f(p.y)].join(',')+'}';}));
 h+='inline constexpr int navCell='+NAV_CELL+',navCols='+NAV_COLS+',navRows='+NAV_ROWS+';\n';
 h+='inline constexpr unsigned char navGrid[]={'+Array.from(CITY_NAV_GRID).join(',')+'};\n';
 h+='struct Routine {float x,y;bool idle,valid;};\n';
 h+='inline constexpr Routine routines[][48]={\n'+data.pedestrians.map((p:any)=>'{'+Array.from({length:48},(_,i)=>{const r=getDesiredCitizenRoutineTarget(p,i/2);return r?'{'+[f(r.x),f(r.y),r.idleAtTarget?'true':'false','true'].join(',')+'}':'{0,0,false,false}';}).join(',')+'}').join(',\n')+'\n};\n';
 h+='struct Crosswalk {int node,block,corner,axis,destBlock,destCorner;float cx,cy,fx,fy;};\n';
 const crosses:string[]=[];for(let b=0;b<12;b++)for(let c=0;c<4;c++)for(const axis of ['ew','ns'] as const){const q=buildCornerCrosswalkTransition(b,c,axis);if(q&&q.axis===axis)crosses.push('{'+[q.nodeIdx,b,c,axis==='ns'?1:0,q.destBlockIndex,q.destCornerIndex,f(q.curbX),f(q.curbY),f(q.farX),f(q.farY)].join(',')+'}');}
 h+=arr('Crosswalk','crosswalks',crosses);
 for(const name of ['bullet_0','bullet_1','bullet_2','bullet_3','explosion','signal','signal_glow_0','signal_glow_1','signal_glow_2'])h+='inline constexpr int fx_'+name+'='+idx(name)+';\n';
 h+='inline constexpr float laneOffset='+f(LANE_OFFSET)+';\n';
 h+=arr('Obstacle','rooms',CITY_BUILDINGS.flatMap((b,i)=>getBuildingRoomRects(b,1).map(r=>'{'+i+','+rect(r)+'}')));
 h+=arr('bool','openInterior',CITY_BUILDINGS.map(b=>b.openInterior?'true':'false'));
 // The 3D renderer consumes the same blueprint as collision and the legacy 2D art.
 h+='struct BlueprintPart {int building,floor;const char* kind;float x,y,w,h;};\n';
 h+='struct BlueprintInfo {const char* kind;const char* material;const char* flooring;const char* archetype;const char* accent;const char* roofColor;int floors;};\n';
 const plans=CITY_BUILDINGS.flatMap((b,i)=>{
  const first=getBuildingBlueprint(b,1);
  return [first,...(first.hasSecondFloor?[getBuildingBlueprint(b,2)]:[])].map(p=>({b,i,p}));
 });
 h+=arr('BlueprintInfo','blueprintInfo',CITY_BUILDINGS.map(b=>'{'+[quote(b.kind),quote(getBuildingWallMaterial(b)),quote(getBuildingFloorKind(b)),quote(getHouseArchetype(b)??''),quote(b.accent),quote(b.roofColor??(b.kind==='house'||b.kind==='safehouse'?'#885044':'#56616a')),getBuildingBlueprint(b,1).hasSecondFloor?2:1].join(',')+'}'));
 const part=(i:number,floor:number,kind:string,r:{x:number,y:number,w:number,h:number})=>'{'+[i,floor-1,quote(kind),rect(r)].join(',')+'}';
 h+=arr('BlueprintPart','blueprintRooms',plans.flatMap(({i,p})=>p.roomRects.map(r=>part(i,p.floor,'room',r))));
 h+=arr('BlueprintPart','blueprintWalls',plans.flatMap(({i,p})=>p.wallRects.map(r=>part(i,p.floor,'wall',r))));
 h+=arr('BlueprintPart','blueprintDoors',plans.flatMap(({i,p})=>p.doorways.map(r=>part(i,p.floor,r.side,r))));
 h+=arr('BlueprintPart','blueprintWindows',plans.flatMap(({i,p})=>p.windows.map(r=>part(i,p.floor,r.side,r))));
 h+=arr('BlueprintPart','blueprintFurniture',plans.flatMap(({i,p})=>p.furniture.map(r=>part(i,p.floor,r.kind,{x:r.x-r.w*.5,y:r.y-r.h*.5,w:r.w,h:r.h}))));
 h+=arr('BlueprintPart','blueprintStairs',plans.flatMap(({i,p})=>p.stairs?[part(i,p.floor,p.stairs.direction,p.stairs)]:[]));
 console.log('3D BLUEPRINTS',CITY_BUILDINGS.length,'buildings',plans.length,'floors',plans.reduce((n,x)=>n+x.p.furniture.length,0),'furniture pieces');

 h+='struct Color {float r,g,b;};\n';
 h+=arr('Color','particleColors',PARTICLE_COLORS.map(c=>'{'+[1,3,5].map(i=>f(parseInt(c.slice(i,i+2),16)/255)).join(',')+'}'));
 h+='struct Shutter {int building;float x,y,w,h;bool house;};\n';
 h+=arr('Shutter','shutters',CITY_DOORWAYS.flatMap(d=>{const i=CITY_BUILDINGS.findIndex(b=>b.id===d.buildingId);if(i<0)return [];const b=CITY_BUILDINGS[i];if(d.side==='north'&&!b.openInterior)return [];const horiz=d.side==='north'||d.side==='south',span=Math.min(28,Math.max(14,(horiz?d.w:d.h)-8));const x=horiz?Math.round(d.cx-span*.5):d.side==='west'?d.x:d.x+d.w-6,y=horiz?(d.side==='north'?d.y:d.y+d.h-6):Math.round(d.cy-span*.5);return ['{'+[i,...[x,y,horiz?span:6,horiz?6:span].map(f),b.kind==='house'||b.id==='safehouse'?'true':'false'].join(',')+'}'];}));
 h+='inline constexpr const char* rigIdentity='+quote(override?.endsWith('atlas-v10.json')?'adrian-v10':override?'adrian-candidate':'approved-prototype')+';\n';
 h+='struct RigPart {const char* name;int tex;float w,h,px,py,ex,ey;bool segment;};\n';
 h+=arr('RigPart','rigParts',Object.entries(atlas).map(([name,t]:[string,any])=>'{'+[quote(name),idx('rig_'+name),...[t.w,t.h,...t.p,...(t.end||[0,0])].map(f),t.end?'true':'false'].join(',')+'}'));
 h+='}\n';writeFileSync(gen+'/original.hpp',h);
 console.log('ORIGINAL EXPORT',texKeys.length,'textures',data.vehicles.length,'vehicles',data.pedestrians.length,'NPCs',data.tiles.length,'map tiles',data.props.length,'props');
 // Generate authoritative reference fixtures for native unit tests.
 let t='#pragma once\nnamespace fixtures {\nstruct Damage {int armor,health,damage,outArmor,outHealth;};\n';
 t+=arr('Damage','damage', [0,1,25,100].flatMap(armor=>[0,1,22,45,100,300].map(d=>{let s=createInitialPlayerStats();s.armor=armor;applyDamageToPlayer(s,d);return '{'+[armor,100,d,s.armor,s.health].join(',')+'}';})));
 t+='struct Reload {int weapon,mag,reserve,outMag,outReserve;bool start;};\n';
 t+=arr('Reload','reload',[0,1,2].flatMap(w=>[0,5,12,30].flatMap(m=>[0,3,60].map(a=>{let s=createInitialPlayerStats();s.weapon=(['fists','pistol','smg'] as const)[w];s.pistolMag=m;s.smgMag=m;s.ammo=a;const ok=startPlayerReload(s);if(ok)finishPlayerReload(s);return '{'+[w,m,a,w===1?s.pistolMag:w===2?s.smgMag:m,s.ammo,ok?'true':'false'].join(',')+'}';}))));
 t+='struct Night {float clock,factor;};\n'+arr('Night','night',[0,432,480,624,700,900,1104,1200,1296,1440,-120].map(n=>'{'+f(n)+','+f(getDayNightState(n).nightFactor)+'}'));
 t+='struct Hours {int building,hour;bool open;};\n'+arr('Hours','hours',CITY_BUILDINGS.flatMap((b,i)=>Array.from({length:24},(_,hour)=>'{'+[i,hour,isBuildingOpenAtHour(b,hour)?'true':'false'].join(',')+'}')));
 t+='struct Signal {int node;float clock;int ns,ew;};\n'+arr('Signal','signal',ROAD_NODES.flatMap((node,i)=>[0,4.9,6.1,11,12.1,36.5].map(clock=>{const s=getIntersectionSignalPhase(clock,node.index),v=(x:string)=>['red','yellow','green'].indexOf(x);return '{'+[i,f(clock),v(s.ns),v(s.ew)].join(',')+'}';})));
 t+='struct OffCar {int index;float x,y,angle,speed,jam,dt,clock,outX,outY,outAngle,outSpeed,outJam;int prev,next,outPrev,outNext;};\n';
 const carCases:string[]=[];
 for(let i=0;i<data.vehicles.length;i++){
  const src=data.vehicles[i];if(src.driver==='none'||src.driver==='player')continue;
  for(const variant of [0,1,2]){
   const v={...src,exploded:false,jamTimer:0};const dt=variant===0?.016:variant===1?.05:.032,clock=variant*3.1;
   const lane=getLaneTargetPoint(v.prevNodeIndex,v.targetNodeIndex);
   if(variant===1){v.x=lane.x+3;v.y=lane.y+2;v.speed=76;}
   if(variant===2){v.x=lane.x-Math.cos(v.angle)*140;v.y=lane.y-Math.sin(v.angle)*140;v.speed=100;}
   const before={...v};stepOffscreenRoadVehicle(v,dt,()=>.5,clock,[]);
   carCases.push('{'+[i,...[before.x,before.y,before.angle,before.speed,before.jamTimer,dt,clock,v.x,v.y,v.angle,v.speed,v.jamTimer??0].map(f),before.prevNodeIndex,before.targetNodeIndex,v.prevNodeIndex,v.targetNodeIndex].join(',')+'}');
  }
 }
 t+=arr('OffCar','offCars',carCases);
 t+='struct OffPed {int index,corner;float x,y,dt,hour,outX,outY,outWalk;int outCorner;};\n';
 const pedCases:string[]=[];
 for(let i=0;i<data.pedestrians.length;i++){const src=data.pedestrians[i];if(src.kind==='vinnie'||src.homeAnchor)continue;
  for(const hour of [0,9,13,20])for(const near of [false,true]){
   const p={...src,state:'wander',walkDist:0,hitFlash:0,speechTimer:0,investigateTimer:0};const dt=.05;
   if(near){const target=(p.kind==='pedestrian'?getDesiredCitizenRoutineTarget(p,hour):null)||getSidewalkCorner(p.patrolBlockIndex,p.patrolCornerIndex);p.x=target.x+2;p.y=target.y+1;}
   const before={...p};stepOffscreenPedestrian(p,dt,CITY_BUILDINGS,hour);
   pedCases.push('{'+[i,before.patrolCornerIndex,...[before.x,before.y,dt,hour,p.x,p.y,p.walkDist].map(f),p.patrolCornerIndex].join(',')+'}');
  }
 }
 t+=arr('OffPed','offPeds',pedCases);
 t+='struct Pair {float ax,ay,bx,by,ar,br,share,outAX,outAY,outBX,outBY;bool hit;};\n';
 const pairs:string[]=[];
 for(const node of ROAD_NODES)for(const offset of [0,12,29,30,40])for(const share of [0,.5,1]){let a={x:node.x,y:node.y,radius:15},b={x:node.x+offset,y:node.y,radius:15};const beforeA={...a},beforeB={...b};const hit=separatePedestrianPair(a,b,share);pairs.push('{'+[...([beforeA.x,beforeA.y,beforeB.x,beforeB.y,15,15,share,a.x,a.y,b.x,b.y].map(f)),hit?'true':'false'].join(',')+'}');}
 t+=arr('Pair','pairs',pairs);
 t+='struct RoomCheck {float x,y,inset;int expected;};\n';
 const rooms:string[]=[];
 for(const b of CITY_BUILDINGS){const w=getBuildingWallRect(b);for(const fx of [0,.03,.25,.5,.75,.97,1])for(const fy of [0,.03,.25,.5,.75,.97,1])for(const inset of [0,6,10]){const x=w.x+w.w*fx,y=w.y+w.h*fy,actual=getBuildingContainingPoint(x,y,CITY_BUILDINGS,inset);rooms.push('{'+[f(x),f(y),f(inset),actual?CITY_BUILDINGS.indexOf(actual):-1].join(',')+'}');}}
 t+=arr('RoomCheck','roomChecks',rooms);
 t+='struct DriveCheck {int index;float x,y,angle,speed,throttle,steer,dt;bool brake;float ox,oy,oa,os,hp;bool collided;float impact;};\n';
 const drives:string[]=[];
 for(let i=0;i<data.vehicles.length;i++)for(const [throttle,steer,brake,speed] of [[1,0,false,0],[1,.8,false,100],[-1,-1,false,120],[-1,1,false,-30],[0,0,true,160],[0,-.4,false,60]] as const){
 const v={...data.vehicles[i],x:ROAD_NODES[5].x,y:ROAD_NODES[5].y,angle:.3,speed,exploded:false};const orig={...v},dt=.05;const out=stepVehiclePhysics(v,throttle,steer,brake,dt);
 drives.push('{'+[i,...[orig.x,orig.y,orig.angle,orig.speed,throttle,steer,dt].map(f),brake?'true':'false',...[v.x,v.y,v.angle,v.speed,v.hp].map(f),out.collidedWall?'true':'false',f(out.impactSpeed)].join(',')+'}');}
 t+=arr('DriveCheck','driveChecks',drives);
 t+='struct ExitCheck {float x,y,angle,ox,oy;};\n';
 const exits:string[]=[];
 for(const node of ROAD_NODES)for(const angle of [0,.7,1.57,3.14]){const v={...data.vehicles[0],x:node.x,y:node.y,angle};const out=findSafeVehicleExit(v);exits.push('{'+[v.x,v.y,v.angle,out.x,out.y].map(f).join(',')+'}');}
 t+=arr('ExitCheck','exitChecks',exits);
 t+='struct ParticleCheck {int count,kind,index;float speed,size,dt,x,y,vx,vy,life,maxLife,outSize;};\n';
 const pc:string[]=[];
 for(const count of [1,3,6,12])for(const kind of [0,1,2,3,4,5])for(const dt of [0,.016,.05,.3]){const pool=createParticlePool(260);spawnBurst(pool,100,200,count,kind,135,3.5,()=>.5);stepParticles(pool,dt);for(let i=0;i<count;i++)pc.push('{'+[count,kind,i,...[135,3.5,dt,pool.x[i],pool.y[i],pool.vx[i],pool.vy[i],pool.life[i],pool.maxLife[i],pool.size[i]].map(f)].join(',')+'}');}
 t+=arr('ParticleCheck','particleChecks',pc);
 t+='}\n';writeFileSync(gen+'/fixtures.hpp',t);
 // Capture source engine canvas independently of the Android HUD. Reference only, not a pixel parity assertion.
 mkdirSync('android-validation',{recursive:true});
 try {
  await page.setViewportSize({width:640,height:320});
  const reference=await page.evaluate(()=>{const g=(window as any).__GTA_GAME__;g.startGame(true);g.pauseGame();g.render();return g.canvas.toDataURL('image/png').split(',')[1];});
  writeFileSync('android-validation/original-spawn.png',Buffer.from(reference,'base64'));
 }catch(error){writeFileSync('android-validation/visual-reference-error.txt',String(error));}
}finally{await browser.close();}
