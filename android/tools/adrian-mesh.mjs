// Original Dot studio mesh, copied without changing the geometry profiles.
// Source: labs/dot/mercadinho/Studio-Mercadinho-Adrian-3D.html
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,v)=>a.map(x=>x*v);
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),len=a=>Math.hypot(...a),unit=a=>mul(a,1/len(a));
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export function adrianMesh(phase=0,active=false,pose='idle'){
 const vertices=[],N=16;
 const make=(x,y,z)=>[x,y,z];
 const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
 // Pose deltas are baked from the unchanged mesh profiles. The arm centerline
 // is articulated independently of the torso; vertex order and UVs never change.
 let part='body',side=0;
 const crouch=pose==='crouch',tuck=pose==='tuck';
 const driving=pose==='drive'||pose==='driveLeft'||pose==='driveRight';
 const combat=['pistol','longgun','pistolRecoil','longgunRecoil','reload'].includes(pose);
 const longgun=pose==='longgun'||pose==='longgunRecoil';
 const recoil=pose==='pistolRecoil'||pose==='longgunRecoil';
 function deform(p){
  let [x,y,z]=p;
  if(combat&&part==='arm'){
   // Shoulder, elbow and hand offsets; the forearm bends toward the grip.
   const t=Math.max(0,Math.min(1,(137-y)/51)), k=side;
   const e=pose==='reload'?[k*3,5,14]:longgun?[k*-3,7,19]:[k*1,8,17];
   const h=pose==='reload'?[k*-12,25,19]:longgun?[k*-15,38,43]:[k*-14,39,47];
   if(recoil){e[1]+=2;h[1]+=4;h[2]-=5;}
   const d=t<.55?e.map(v=>v*t/.55):e.map((v,i)=>v+(h[i]-v)*(t-.55)/.45);
   x+=d[0];y+=d[1];z+=d[2];
  }
  if(crouch||tuck){
   const drop=crouch?32:16,back=crouch?9:5;
   if(part==='leg'||part==='foot'){
    const t=Math.max(0,Math.min(1,y/86));
    y-=drop*t;
    z+=(crouch?27:24)*Math.sin(Math.PI*t)-back*t;
    if(tuck){y+=12*(1-t);z+=8*(1-t);}
   }else{
    y-=drop;z-=back;
    if(part==='arm'&&tuck){const t=Math.max(0,Math.min(1,(137-p[1])/51));y+=15*t;z+=18*t;}
   }
  }
  if(driving){
   // Knees extend forward from the lowered hip; calves descend to the floor.
   // Preserve clothing UVs and vertex order. Hands track steering-wheel rotation.
   const drop=40;
   if(part==='leg'||part==='foot'){
    const t=Math.max(0,Math.min(1,y/89));
    if(t<.48){y*=.74;z+=35*t/.48;}
    else{y=89*.48*.74+(y-89*.48)*.37;z+=35*(1-t)/.52;}
   }else{
    y-=drop;
    if(part==='arm'){
     const t=Math.max(0,Math.min(1,(137-p[1])/51));
     const spin=pose==='driveLeft'?-.85:pose==='driveRight'?.85:0;
     const gripX=side*19,gripY=70;
     const gx=gripX*Math.cos(spin),gy=gripY+gripX*Math.sin(spin);
     x+=(gx-side*21.2)*t;
     y+=(gy-(86-drop))*t;
     z+=32*t;
    }
   }
  }
  return [x,y,z];
 }
 function vtx(pos,n,u,v,mat){
   pos=deform(pos);
   const U=(mat%4+Math.max(.007,Math.min(.993,u)))/4;
   const V=(1-Math.floor(mat/4)+Math.max(.007,Math.min(.993,v)))/2;
   vertices.push(...pos,...n,U,V,49);
 }
 function sweep(profiles,mat,segments=N,roundCaps=true){
  const R=profiles.length, rings=[];
  for(let i=0;i<R;i++){
   const a=profiles[i],c=[a[0],a[1],a[2]],rx=a[3],rz=a[4];
   const d=sub(profiles[Math.min(R-1,i+1)].slice(0,3),profiles[Math.max(0,i-1)].slice(0,3));
   const axis=unit(d), seed=Math.abs(axis[0])>.89?[0,0,1]:[1,0,0];
   const side=unit(sub(seed,mul(axis,dot(seed,axis))));
   let ff=cross(side,axis);
   if(ff[2]<0){ff=mul(ff,-1);}
   const slopeSide=(profiles[Math.min(R-1,i+1)][3]-profiles[Math.max(0,i-1)][3])/Math.max(3,len(d));
   const slopeFront=(profiles[Math.min(R-1,i+1)][4]-profiles[Math.max(0,i-1)][4])/Math.max(3,len(d));
   const ring=[];
   for(let j=0;j<=segments;j++){
    const ang=j*2*Math.PI/segments-Math.PI/2,A=Math.sin(ang),B=Math.cos(ang);
    const pos=add(c,add(mul(side,rx*A),mul(ff,rz*B)));
    const n=unit(add(add(mul(side,A/Math.max(.8,rx)),mul(ff,B/Math.max(.8,rz))),mul(axis,-(slopeSide*Math.abs(A)+slopeFront*Math.abs(B))/Math.max(2,rx))));
    ring.push([pos,n,j/segments,a[5]??i/(R-1)]);
   }
   rings.push(ring);
  }
  for(let i=0;i<R-1;i++)for(let j=0;j<segments;j++){
   const A=rings[i][j],B=rings[i][j+1],C=rings[i+1][j+1],D=rings[i+1][j];
   for(const q of [A,B,C,A,C,D])vtx(...q,mat);
  }
  if(roundCaps)for(let end of [0,R-1]){
   const n=[0,end?1:-1,0],c=profiles[end].slice(0,3),v=profiles[end][5]??(end?1:0);
   for(let j=0;j<segments;j++){vtx(c,n,(j+.5)/segments,v,mat);vtx(...rings[end][j],mat);vtx(...rings[end][j+1],mat);}
  }
 }
 function panel(a,b,c,d,n,mat,h=0,tn=1){
  vtx(a,n,.02,h,mat);vtx(b,n,.48,h,mat);vtx(c,n,.48,tn,mat);
  vtx(a,n,.02,h,mat);vtx(c,n,.48,tn,mat);vtx(d,n,.02,tn,mat);
 }
 const bob=active?1.25*Math.cos(phase*2)-.95:0,turn=active?1.6*Math.sin(phase):0;
 // Upper garment follows the rib cage rather than a box; neck and shoulders stay skin.
 sweep([[0,94+bob,-.6,13.0,9.1,0],[0,101+bob,-.3,13.0,9.2,.16],[0,117+bob,-.1,14.2,9.6,.44],
 [turn*.4,128+bob,.2,16.2,10.2,.69],[turn*.6,137+bob,0,16.1,9.45,.86],[turn*.55,142+bob,-.2,12.35,7.4,1]],2,20);
 sweep([[0,137+bob,-1.3,6.2,4.8],[0,142+bob,-.7,4.9,4.5],[0,148+bob,.1,4.9,4.35]],0);
 // Skull, forehead, jaw, ears and a raised nose; eyes and hair are in material.
 sweep([[0,146.4+bob,1.65,3.6,4.6,.02],[0,150.0+bob,1.4,5.75,6.0,.20],[0,155.0+bob,1.1,7.0,7.0,.46],
 [0,161.6+bob,.05,7.15,6.55,.70],[0,166.0+bob,-.95,6.4,5.6,.94]],1,20);
 for(const sign of [-1,1])sweep([[sign*6.8,151.8+bob,.4,.9,1.1],[sign*7.5,154.9+bob,.0,1.25,1.4],[sign*7.25,157.1+bob,0,1.03,1.03]],0,10);
 sweep([[0,151.5+bob,7.1,1.2,1.2],[0,154.3+bob,8.4,1.26,1.6],[0,156.3+bob,7.5,.81,1]],0,10);
 // Baseball cap crown and true projecting, curved visor.
 sweep([[0,162.15+bob,-1.35,7.65,7.2,.06],[0,163.55+bob,-1.5,7.95,7.5,.19],[0,167.8+bob,-1.6,7.35,7.0,.63],[0,171.0+bob,-1.6,4.55,4.9,.94],[0,171.55+bob,-1.4,1.5,1.65,1]],5,20);
 for(let j=0;j<12;j++){
  const A=-.93+j*1.86/12,B=-.93+(j+1)*1.86/12;
  const v=(angle,r)=>[Math.sin(angle)*r*.94,165.8+bob-.168*r-.010*Math.abs(Math.sin(angle)*r)**2,Math.cos(angle)*r-.65];
  panel(v(A,5.7),v(B,5.7),v(B,13.2),v(A,13.2),[0,.94,.24],5);
  panel(v(A,12.68),v(B,12.68),v(B,13.26),v(A,13.26),[0,.88,.46],4);
 }
 // Hip garment plus separate uninterrupted sleeves of denim for each animated leg.
 sweep([[0,82+bob,-.5,12.0,8.4,.74],[0,87+bob,-1,14.1,9.1,.84],[0,94+bob,-.9,14.2,9.0,.98],[0,98+bob,-1,13.4,8.88,1]],3,20);
 sweep([[0,96+bob,-1,13.6,9.03,.22],[0,98.5+bob,-1,13.65,9.11,.8]],6,20);
 for(const k of [-1,1]){
  const q=phase+(k>0?Math.PI:0),S=active?Math.sin(q):0,G=active?Math.cos(q):1;
  const foot=18*S, lift=active?Math.max(0,G)*6:0;
  const legX=k*8.9, knee=foot*.47+Math.abs(S)*3.2;
  part='leg';side=k;
  sweep([[legX,6+lift,foot,4.8,4.8,.03],[legX*.99,15+lift*.86,foot*.88,5.15,5.33,.13],
   [legX*.94,34+lift*.38,foot*.59,5.35,5.79,.35],[legX*.89,47+lift*.39,knee,5.5,6.03,.52],
   [k*8.3,65+bob*.4,knee*.46,6.54,7.36,.73],[k*8.24,80+bob,-.3,7.56,8.17,.91],[k*8.05,89+bob,-.8,7.30,7.94,1]],3,16);
  part='foot';
  sweep([[legX,lift-.02,foot+2.7,5.1,9.85,.09],[legX,lift+1.9,foot+3.0,5.0,9.9,.33]],7,16);
  sweep([[legX,lift+1.8,foot+2.9,5.05,9.7,.02],[legX,lift+3.7,foot+2.65,4.95,9.75,.35],
   [legX,lift+6.2,foot+.1,4.75,6.92,.69],[legX,lift+7.35,foot-.6,4.48,5.07,.96]],4,16);
  part='arm';
  const arm=-S*10.7,armX=k*(21.2+Math.abs(S)*1.38),shoulder=k*17.8;
  sweep([[armX,83.5+bob,arm*1.12,2.45,2.90,.01],[armX+k*.25,88.7+bob,arm*1.07,2.86,3.0,.12],
   [armX+k*.35,94.3+bob,arm*.88,2.40,2.68,.25],[k*22.4,104.2+bob,arm*.59,3.23,3.11,.48],
   [k*21.9,113.7+bob,arm*.33,3.49,3.40,.66],[k*20,124+bob,arm*.15,4.8,4.55,.82],
   [shoulder,135.2+bob,turn*k*.18,5.35,4.97,.95],[shoulder-k*.55,139+bob,-.36,3.45,3.83,1]],0,16);
  sweep([[armX-k*2.14,86.1+bob,arm*1.05+.90,1,1.1,.12],[armX-k*2.18,89.4+bob,arm*1.03+.8,1.1,1.24,.34],
   [armX-k*1.15,92.5+bob,arm*.92+.85,1.05,1.2,.62]],0,8);
 }
 return vertices;
}

// Stable triangle-list animation cache. Frame zero is idle, followed by 16 gait poses.
// Vertex layout: forward, side, height (cm), U, V (top-left), baked diffuse light.
export const actionPoses=['crouch','tuck','pistol','longgun','pistolRecoil','longgunRecoil','reload','drive','driveLeft','driveRight'];
export const frameCount=17+actionPoses.length;
export function buildAdrianMesh(){
 const frames=[adrianMesh(0,false),...Array.from({length:16},(_,i)=>adrianMesh(i*2*Math.PI/16,true)),...actionPoses.map(p=>adrianMesh(0,false,p))];
 const count=frames[0].length/9;
 if(!Number.isInteger(count)||count%3||count<1000||count>50000)throw Error('Adrian vertex count '+count);
 const bytes=Buffer.alloc(16+frames.length*count*24);
 bytes.write('ADRNM003',0,'ascii');
 bytes.writeUInt32LE(frames.length,8);bytes.writeUInt32LE(count,12);
 let offset=16;
 for(const source of frames){
  if(source.length!==count*9)throw Error('Adrian topology changed between poses');
  for(let i=0;i<source.length;i+=9){
   const [x,y,z,nx,ny,nz,u,v]=source.slice(i,i+8);
   if(![x,y,z,nx,ny,nz,u,v].every(Number.isFinite)||u<0||u>1||v<0||v>1||y< -2||y>180||Math.abs(x)>50||Math.abs(z)>70)
    throw Error('Invalid Adrian vertex '+i);
   const light=.63+.37*Math.max(0,nx*.35+ny*.8+nz*.48);
   for(const value of [z,x,y+1.6,u,1-v,light]){bytes.writeFloatLE(value,offset);offset+=4;}
  }
 }
 if(offset!==bytes.length)throw Error('Adrian buffer size');
 return bytes;
}
