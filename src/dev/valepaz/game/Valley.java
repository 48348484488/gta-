package dev.valepaz.game;

import android.opengl.GLES20;
import android.opengl.GLSurfaceView;
import android.opengl.Matrix;
import android.util.Log;
import java.nio.*;
import javax.microedition.khronos.egl.EGLConfig;
import javax.microedition.khronos.opengles.GL10;

final class Valley implements GLSurfaceView.Renderer,ObserverHud.Input {
    private static final int SHADOW_SIZE=2048;
    private final float[] proj=new float[16],view=new float[16],vp=new float[16],light=new float[16],lightNear=new float[16];
    private final float[] reflectedVP=new float[16], mirror=new float[16], lightView=new float[16], lightProj=new float[16];
    private int shadowFB, shadowRB, shadowProg, shPos, shFlex, shColor, shClock, shWind, shLight, wClip, shConifer;
    private int reflectionFB, reflectionRB, reflectionTex, reflectionW, reflectionH;
    private boolean shadowReady, reflectionReady;
    private boolean hdrSupported,hdrReady,aoReady;
    private int hdrFB,hdrRB,hdrTex,hdrDepth,hdrW,hdrH,toneProg,tonePos,toneSampler,wHdr,toneDepth,toneAO,toneTexel,toneProjection;
    private float shadowAt=-100, shadowX,shadowZ;
    private final Ambience audio;
    private final AssetPack assets;
    private float[] irradiance;
    private int wHasIrradiance,wHasSpecular,wSpecular,specularTex;
    private final int[] wIrradiance=new int[6];
    private final Water water=new Water();
    private final Fauna fauna=new Fauna();
    private int faunaBuffer,faunaCount,doorBuffer,doorCount;
    private FloatBuffer doorSource,doorVertices;
    private float doorOpen=1f,doorTarget=1f,uploadedDoor=-1;
    private boolean nextInteraction,seated;
    private float standX,standZ;
    private volatile int interaction;
    private static final int DOOR=1, PORCH_SEAT=2, INSIDE_SEAT=3, STAND=4;
    private final Climate climate=new Climate();
    private volatile int climatePreset;
    private int rainProg,rainPos,wFlex,wClock,wWind,rTime,rRain,rWind,rAspect,rDay;
    private final int[] worldEnv=new int[4],skyEnv=new int[4];
    private final int[] world=new int[5],vertices=new int[5],worldIndex=new int[5];
    private final int[][] indexBase=new int[5][];
    private final FloatBuffer skyVertices=ByteBuffer.allocateDirect(32).order(ByteOrder.nativeOrder()).asFloatBuffer();
    private int width=1,height=1,detail,objectTex,normalTex,coniferTex,shadow,worldProg,skyProg;
    private int wPos,wCol,wVP,wLight,wLightNear,wEye,wMat,wTex,wObject,wNormal,wShadow,wUseShadow,wConifer;
    private int sPos,sLook,sRight,sUp,sScale,sTime;
    private boolean cast;
    private volatile boolean resumed;
    private volatile float lat,fwd;
    private boolean nextSpot;
    private float dragX,dragY;
    private float speedX,speedZ;
    private float eyeBase=4.22f,walkPhase,walkBob;
    private boolean rightFoot;
    private static final float WALK_SPEED=1.40f, SPECTATOR_SPEED=4.0f;
    private static final float WATER_LIMIT=-.32f;
    private float x=-26,z=29,y=4.22f,yaw=.24f,pitch=-.105f,raised=1.70f,seconds;
    private int preset,frames;
    private long last;
    private float fx,fy,fz,rx,rz,ux,uy,uz, aspect=1.7f;
    Valley(Ambience audio,AssetPack assets){this.audio=audio;this.assets=assets;skyVertices.put(new float[]{-1,-1,1,-1,-1,1,1,1}).position(0);}
    @Override public synchronized void move(float s,float f){lat=s;fwd=f;}
    @Override public synchronized void look(float dx,float dy){dragX+=dx;dragY+=dy;}
    @Override public synchronized void spot(){nextSpot=true;}
    @Override public synchronized void interact(){nextInteraction=true;}
    @Override public String interactionLabel(){switch(interaction){case DOOR:return doorTargetLabel;case PORCH_SEAT:case INSIDE_SEAT:return "Sentar";case STAND:return "Levantar";default:return "";}}
    private volatile String doorTargetLabel="Fechar porta";
    @Override public void sound(){audio.toggle();}
    void resume(){resumed=true;}
    @Override public void climate(int mode){climatePreset=mode;}

    static final String WORLD_V=
      "attribute vec3 pos;attribute vec3 rgb;attribute float flex;uniform mediump float clock;uniform float wind;uniform mat4 vp,light,lightNear;\n#ifdef RELIEF\nvarying highp vec3 p;varying highp vec4 sh,shNear;\n#else\nvarying mediump vec3 p;varying mediump vec4 sh,shNear;\n#endif\nvarying mediump vec3 rawCol;"
      +"void main(){p=pos;float gust=sin(clock*1.8+pos.x*.19+pos.z*.14);p.x+=flex*wind*(.65+gust*.35);p.z+=flex*wind*.30*sin(clock*2.2+pos.x*.12+pos.z*.17);rawCol=rgb;sh=light*vec4(p,1.);shNear=lightNear*vec4(p,1.);gl_Position=vp*vec4(p,1.);}";
    static final String RELIEF_VERTEX_PREFIX="#define RELIEF 1\n";
    static final String RELIEF_PREFIX="#extension GL_OES_standard_derivatives : enable\n#define RELIEF 1\n";
    static final String WORLD_F=
      "#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n"
      +"uniform vec3 eye,sunDir;uniform vec3 irradiancePX,irradianceNX,irradiancePY,irradianceNY,irradiancePZ,irradianceNZ;uniform float hasIrradiance,hasSpecular;uniform sampler2D specularAtlas;uniform float daylight,rain;uniform mediump float clock;uniform sampler2D detail,shadow,objectAtlas,normalAtlas,coniferAtlas;uniform float material,shadowEnabled,clipWater,hdrOutput;\n#ifdef RELIEF\nvarying highp vec3 p;varying highp vec4 sh,shNear;\n#else\nvarying mediump vec3 p;varying mediump vec4 sh,shNear;\n#endif\nvarying mediump vec3 rawCol;"
      +"vec3 specTile(vec2 uv,float level,float weather){vec2 st=(vec2(weather*64.,level*32.)+vec2(1.)+uv*vec2(62.,30.))/128.;vec3 e=texture2D(specularAtlas,st).rgb;return e*e*4.;}vec3 specEnvironment(vec3 dir,float rough,float wet){vec2 uv=vec2(fract(atan(dir.z,dir.x)/6.2831853+1.),acos(clamp(dir.y,-1.,1.))/3.14159265);float lod=rough<.35?clamp((rough-.12)/.23,0.,1.):rough<.60?1.+(rough-.35)/.25:2.+clamp((rough-.60)/.30,0.,1.);float lo=floor(lod),hi=min(3.,lo+1.);vec3 clear=mix(specTile(uv,lo,0.),specTile(uv,hi,0.),fract(lod));vec3 cloudy=mix(specTile(uv,lo,1.),specTile(uv,hi,1.),fract(lod));return mix(clear,cloudy,wet);}vec3 environmentBRDF(vec3 f0,float r,float nv){vec4 t=r*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04);float a=min(t.x*t.x,exp2(-9.28*nv))*t.x+t.y;vec2 ab=vec2(-1.04,1.04)*a+t.zw;return clamp(f0*ab.x+ab.y,vec3(0.),vec3(1.));}vec3 ambientCube(vec3 n){vec3 q=n*n;return q.x*mix(irradianceNX,irradiancePX,step(0.,n.x))+q.y*mix(irradianceNY,irradiancePY,step(0.,n.y))+q.z*mix(irradianceNZ,irradiancePZ,step(0.,n.z));}float leafMask(vec2 u){float x=u.x,y=u.y-.5;float a=abs(y);float phase=fract(x*3.0+step(0.,y)*.16);float lx=(phase-.55)*3.15-a*1.65;float ly=(a-.235)*4.9;float edge=1.-(lx*lx+ly*ly);float tooth=.055*sin(phase*42.+a*38.);float pair=edge+tooth;float tx=(x-.86)*7.5;float ty=y*6.7;float tip=1.-tx*tx-ty*ty;float stem=(.019-abs(y))*15.;return max(max(pair,tip),stem);}float depth(vec2 uv){vec2 rg=texture2D(shadow,uv).rg;return dot(rg,vec2(1.,1./255.));}float cascadePCF(vec3 q,float tile,float bias){vec2 uv=vec2(q.x*.5+tile*.5,q.y);vec2 dx=vec2(.00048828125,0.),dy=vec2(0.,.00048828125);float z=q.z-bias;return (2.*step(z,depth(uv))+step(z,depth(uv+dx))+step(z,depth(uv-dx))+step(z,depth(uv+dy))+step(z,depth(uv-dy)))/6.;}float hazeDensity(float h){return exp(-max(0.,h-1.5)*.075);}vec3 atmosphere(vec3 color,vec3 point,float d){vec3 ray=point-eye;vec3 dir=ray/max(d,.001);float h0=hazeDensity(eye.y),h1=hazeDensity(point.y),hm=hazeDensity((eye.y+point.y)*.5);float avg=(h0+4.*hm+h1)/6.;float tau=d*(.0029+.012*rain+avg*(.006+.016*rain));float fog=1.-exp(-min(tau,6.));float toward=max(0.,dot(dir,sunDir));float warm=(1.-smoothstep(.12,.65,sunDir.y))*daylight*(1.-rain);vec3 horizon=mix(vec3(.075,.105,.175),mix(vec3(.64,.74,.77),vec3(.48,.55,.59),rain),daylight);horizon=mix(horizon,vec3(.91,.65,.43),warm*(.35+.48*pow(toward,4.)));float scatter=pow(toward,12.)*daylight*(1.-rain)*.17;vec3 mistCenter=vec3(10.,1.15,-30.8);float mt=clamp(dot(mistCenter-eye,dir),0.,d);vec3 md=(eye+dir*mt-mistCenter)/vec3(4.2,1.5,3.0);float spray=exp(-min(dot(md,md),70.)*1.8)*smoothstep(1.,5.,d)*(.19+.06*rain);return mix(color,horizon+vec3(1.,.71,.40)*scatter,clamp(fog+spray*(1.-fog),0.,.96));}"
      +"void main(){bool photo=rawCol.r<-5.5;bool mapped=rawCol.r<-3.&&!photo;bool card=rawCol.r<-.5&&!mapped&&!photo;vec2 leafUV=vec2(-rawCol.r-1.,rawCol.g);bool woodAsset=rawCol.r>5.5;bool stoneAsset=rawCol.r>3.5&&!woodAsset;bool fabric=rawCol.r>1.5&&!stoneAsset&&!woodAsset;vec3 col=rawCol;if(woodAsset)col.r-=6.;if(stoneAsset)col.r-=4.;if(fabric)col.r-=2.;if(card){float off=abs(leafUV.y-.5);float vein=1.-smoothstep(.012,.034,off);float phase=fract(leafUV.x*3.+step(.5,leafUV.y)*.16);float rib=(1.-smoothstep(.018,.05,abs(fract(phase*4.-off*3.)-.5)))*smoothstep(.035,.12,off);float tone=clamp(rawCol.b,.55,1.45);vec3 foliage=mix(vec3(.073,.185,.057),vec3(.26,.41,.14),smoothstep(.65,1.4,tone));col=foliage*(.90+.15*leafUV.x)+vein*vec3(.027,.041,.013)+rib*vec3(.012,.018,.006);}if(clipWater>.5&&p.y<.015)discard;float d=distance(p,eye);vec2 uv=p.xz;if(material>3.5){float t=clock;float flow=texture2D(detail,vec2(p.x*.95,p.z*.49-t*.76)).r;float streak=texture2D(detail,vec2(p.x*3.7+flow*.14,p.z*.24-t*1.25)).g;float eddy=texture2D(detail,vec2(p.x*2.1+t*.11,p.z*1.6-t*.82)).a;float edge=smoothstep(.70,1.,col.g);float impact=1.-smoothstep(.08,1.2,abs(p.y));float ribbons=smoothstep(.39,.72,flow*.43+streak*.57);float foam=clamp(ribbons*.70+edge*.22*eddy+impact*(.35+.32*eddy),0.,1.);vec3 c=mix(vec3(.16,.36,.38),vec3(.88,.95,.94),foam);c+=vec3(.06,.09,.09)*smoothstep(.67,.93,streak)*(1.-foam);c*=mix(vec3(.16,.23,.39),vec3(1.),daylight)*mix(1.,.78,rain);gl_FragColor=vec4(atmosphere(c,p,d),1.);return;}float dw=1.-smoothstep(12.,85.,d);float pattern=.5;vec3 base=col;float normalLight=1.;float ambient=1.;float reliefSpec=0.;vec3 specularTint=vec3(1.,.94,.84);vec3 envReflection=vec3(0.);float metallic=0.;float roughness=.82;float foliageMask=0.;vec3 indirect=vec3(1.);vec2 objUV=clamp(vec2(-rawCol.r-4.,rawCol.g),0.,1.);vec2 atlasUV=vec2(0.);"
      +"if(photo){vec2 photoUV=vec2((floor(rawCol.b+.5)*256.+.5+clamp(-rawCol.r-6.,0.,1.)*255.)/512.,(.5+clamp(rawCol.g,0.,1.)*511.)/512.);vec4 art=texture2D(coniferAtlas,photoUV);if(art.a<.48)discard;base=art.rgb;pattern=.5;roughness=.86;foliageMask=.80;}else if(mapped){float slot=floor(rawCol.b+.5);vec2 tile=vec2(mod(slot,2.),floor(slot*.5));atlasUV=(tile*256.+vec2(4.5)+objUV*247.)/512.;vec4 art=texture2D(objectAtlas,atlasUV);base=art.rgb;pattern=art.a;roughness=slot<.5?.43:clamp(texture2D(normalAtlas,atlasUV).a,.40,.96);metallic=slot<.5?.72:0.;if(material>1.5&&material<2.5&&slot>.5&&slot<2.5){base*=vec3(.72,.57,.43);pattern=mix(.5,pattern,.60);}}else if(woodAsset){vec2 grain=vec2(p.z*.16+p.y*.11,p.x*1.65+p.y*.23);vec4 fibers=texture2D(detail,grain*2.0);float stepWidth=mix(.257,.333,step(4.95,p.z));float boardID=floor((p.x+32.9)/stepWidth);vec2 shift=vec2(fract(boardID*.618),fract(boardID*.371));vec2 woodUV=(vec2(260.5,4.5)+fract(grain+shift)*247.)/512.;vec3 scanned=texture2D(objectAtlas,woodUV).rgb*vec3(.66,.52,.39);pattern=.5+(fibers.b-.5)*.21;base=mix(base,scanned,.31);roughness=clamp(texture2D(normalAtlas,woodUV).a,.45,.96); }else if(fabric){vec2 cloth=vec2(p.x+p.y*.37,p.z+p.y*.69);vec4 tx=texture2D(detail,cloth*3.2);float threads=sin(cloth.x*220.)*sin(cloth.y*210.);float nearCloth=1.-smoothstep(1.5,4.,d);pattern=.5+(tx.r-.5)*.42+threads*.075*nearCloth;roughness=.93; }else if(stoneAsset){vec4 a=texture2D(detail,vec2(p.x+p.y*.7,p.z)*2.5);vec4 b=texture2D(detail,vec2(p.z+p.x*.47,p.y)*5.1);pattern=.5+(a.g-.5)*.65+(b.r-.5)*.42;base*=mix(vec3(.83,.87,.90),vec3(1.12,1.09,1.02),a.b);roughness=mix(.88,.53,rain); }else if(material<.5){float rock=1.-smoothstep(.015,.085,col.g-col.r);float soil=smoothstep(-.005,.045,col.r-col.g);rock*=1.-soil;roughness=mix(mix(.86,.92,soil),.72,rock);"
      +"vec4 nearTex=texture2D(detail,uv*.60);vec4 broad=texture2D(detail,uv*.095);vec4 vertical=texture2D(detail,vec2((p.x+p.z)*.30,p.y*.47));\n#ifdef RELIEF\nvec3 axisWeight=abs(cross(dFdx(p),dFdy(p)));axisWeight*=axisWeight;axisWeight/=max(.00000001,axisWeight.x+axisWeight.y+axisWeight.z);vec4 tx=texture2D(detail,p.zy*.60);vec4 tz=texture2D(detail,p.xy*.60);nearTex=tx*axisWeight.x+nearTex*axisWeight.y+tz*axisWeight.z;vertical=mix(vertical,nearTex,.68);\n#endif\n"
      +"float grass=mix(nearTex.r,broad.r,.28);float earth=mix(nearTex.r,broad.r,.26);float strata=mix(nearTex.g,vertical.g,.50);float band=.5+.5*sin(p.y*1.18+p.x*.06+p.z*.045+vertical.r*2.1);float fractured=smoothstep(.30,.74,vertical.g);strata=mix(strata,.50+.14*(band-.5)+.19*(fractured-.5),.55);base*=mix(vec3(1.),mix(vec3(.79,.88,.68),vec3(1.14,1.08,.91),broad.r), (1.-rock)*(1.-soil)*.52);base*=mix(vec3(1.),mix(vec3(.75,.79,.84),vec3(1.13,1.09,1.02),vertical.g),rock*.69);pattern=mix(mix(grass,earth,soil),strata,rock);"
      +"float groundPatch=smoothstep(.37,.66,broad.r);base=mix(base,base*vec3(1.04,.96,.83),soil);base*=mix(vec3(.88,.91,.79),vec3(1.06,1.08,.96),groundPatch*(1.-rock)*(1.-soil)+.5*max(rock,soil));base*=mix(1.,.80,rain);float damp=(1.-smoothstep(2.5,8.,abs(p.x-10.)))*(1.-smoothstep(3.,10.,abs(p.z+35.)));base=mix(base,base*vec3(.69,1.08,.63),damp*rock*smoothstep(.25,.72,nearTex.a)*.68);"
      +"}else if(material<1.5){float foliage=smoothstep(.015,.065,col.g-col.r);vec4 t=texture2D(detail,vec2((p.x+p.z)*.70,p.y*.79));vec4 fine=texture2D(detail,vec2(p.z*.93,p.y*.93));"
      +"float bark=smoothstep(.025,.10,col.r-col.g);foliageMask=foliage;roughness=mix(mix(.74,.91,bark),.63,foliage);pattern=mix(mix(t.g,texture2D(detail,vec2(p.y*.26,(p.x+p.z)*1.15)).b,bark),mix(t.a,fine.a,.34),foliage);base*=mix(vec3(1.),mix(vec3(.83,.95,.82),vec3(1.13,1.05,.91),texture2D(detail,p.xz*.18).r),foliage*.65*dw);"
      +"}else if(material>2.5){vec4 coat=texture2D(detail,vec2((p.x+p.z)*9.,p.y*4.));roughness=.91;pattern=.5+(coat.r-.5)*.23;}else{float wood=smoothstep(.025,.095,col.r-col.g);float emissive=smoothstep(.48,.72,col.r);vec4 h=texture2D(detail,vec2((p.x+p.z)*.29,p.y*1.3));vec4 floorTex=texture2D(detail,vec2(p.z*.24,p.x*.96));"
      +"roughness=mix(.75,.66,wood);pattern=mix(h.g,mix(h.b,floorTex.b,.22),wood);pattern=mix(pattern,.5,emissive);}"
      +"float micro=texture2D(detail,vec2((p.x+p.z)*2.17,p.y*2.11+p.z*.63)).r;if(!mapped)pattern+=(micro-.5)*.22*dw;vec3 c=base*(1.+(pattern-.5)*(1.05*dw+.12));if(material<.5){vec2 cabinDist=max(abs(p.xz-vec2(-29.,2.))-vec2(3.65,2.82),vec2(0.));float contact=1.-smoothstep(.05,1.7,length(cabinDist));c*=1.-.24*contact;}"
      +"\n#ifdef RELIEF\n"
      +"vec3 px=dFdx(p),py=dFdy(p);vec3 crossN=cross(px,py);float lenN=length(crossN);vec3 N=lenN>1.e-7?crossN/lenN:vec3(0.,1.,0.);if(dot(N,eye-p)<0.)N=-N;"
      +"if(material<.5&&N.y<0.)N=-N;vec3 R1=cross(py,N),R2=cross(N,px);float det=dot(px,R1);"
      +"vec3 grad=abs(det)>1.e-7?(R1*dFdx(pattern)+R2*dFdy(pattern))/det:vec3(0.);grad=clamp(grad,vec3(-3.),vec3(3.));"
      +"vec3 bump=normalize(N-grad*(fabric?.017:stoneAsset?.085:woodAsset?.018:material<.5?.105:.055)*dw);vec2 ux=dFdx(objUV),uy=dFdy(objUV);float uvDet=ux.x*uy.y-ux.y*uy.x;if(mapped&&abs(uvDet)>1.e-10){vec3 t=(px*uy.y-py*ux.y)/uvDet;vec3 b=(py*ux.x-px*uy.x)/uvDet;t-=N*dot(t,N);b-=N*dot(b,N);if(length(t)>1.e-5&&length(b)>1.e-5){t=normalize(t);b-=t*dot(b,t);if(length(b)>1.e-5){b=normalize(b);vec3 nm=(texture2D(normalAtlas,atlasUV).rgb*255.-vec3(128.))/127.;nm.z=max(.1,nm.z);bump=normalize(bump+(t*nm.x+b*nm.y)*dw*.80);}}}float foliage=foliageMask;"
      +"float nl=max(0.,dot(bump,sunDir));float diffuse=mix(nl,abs(dot(bump,sunDir)),foliage*.58);normalLight=mix(.70,1.19,diffuse);if(material<.5)normalLight=mix(normalLight,1.,smoothstep(35.,110.,d));float hemi=clamp(N.y*.5+.5,0.,1.);vec3 skyIrr=mix(vec3(.89,.98,1.15),vec3(.95,.99,1.04),rain);vec3 groundIrr=mix(vec3(.71,.75,.61),vec3(.67,.72,.68),rain);indirect=mix(groundIrr,skyIrr,hemi);indirect=mix(indirect,vec3(1.),.22);if(hasIrradiance>.5){vec3 photoIrr=ambientCube(normalize(mix(N,bump,.30)));indirect=mix(indirect,clamp(photoIrr*1.12,vec3(.52),vec3(1.35)),.72*daylight);}"
      +"ambient=mix(.94,1.06,clamp(N.y*.5+.5,0.,1.))*(1.-max(0.,.48-pattern)*dw*.22);"
      +"vec3 V=normalize(eye-p);vec3 H=normalize(V+sunDir+vec3(.0001));float nv=max(.05,dot(bump,V)),nh=max(0.,dot(bump,H)),vh=clamp(dot(V,H),0.,1.);float wetMask=rain*(fabric?.12:woodAsset?.50:1.);float r=mix(roughness,max(.24,roughness*.48),wetMask);float a2=r*r*r*r;float den=nh*nh*(a2-1.)+1.;float D=a2/(3.14159*max(.002,den*den));float k=(r+1.)*(r+1.)*.125;float G=(nl/(nl*(1.-k)+k))*(nv/(nv*(1.-k)+k));vec3 f0=mix(vec3(.04),clamp(base*base,vec3(.04),vec3(.85)),metallic);vec3 F=f0+(vec3(1.)-f0)*pow(1.-vh,5.);float fMean=max(.001,dot(F,vec3(.2126,.7152,.0722)));specularTint=F/fMean*vec3(1.,.96,.90);reliefSpec=min(.26,D*G*fMean/(4.*max(.05,nv*nl))*nl)*daylight*(1.-rain*.45)*mix(.42,.85,rain)*dw;normalLight*=1.-fMean*.45;reliefSpec+=foliage*.025*max(0.,dot(-bump,sunDir))*daylight*(1.-rain);vec3 refl=reflect(-V,bump);float skyWeight=smoothstep(-.15,.80,refl.y);float envF=dot(f0+(vec3(1.)-f0)*pow(1.-nv,5.),vec3(.2126,.7152,.0722));float envSpec=envF*mix(.008,.065,skyWeight)*mix(.72,.30,r)*mix(.15,1.,daylight);if(hasSpecular>.5){vec3 fr=environmentBRDF(f0,r,nv);envReflection=specEnvironment(refl,r,rain)*fr*.22*daylight*(1.-foliage*.86)*dw;}else reliefSpec+=envSpec*(1.-foliage*.75);"
      +"\n#endif\n"
      +"vec3 q=sh.xyz*.5+.5;float shade=1.;if(shadowEnabled>.5&&q.x>0.002&&q.y>0.002&&q.x<.998&&q.y<.998&&q.z>0.&&q.z<1.){"
      +"float bias=material<.5?.00235:(material>1.5&&material<2.5?.0058:.0025);"
      +"\n#ifdef RELIEF\n"
      +"bias+=.0018*(1.-abs(dot(N,sunDir)));"
      +"\n#endif\n"
      +"vec3 nq=shNear.xyz*.5+.5;"
      +"float s=cascadePCF(q,0.,bias);float edge=min(min(nq.x,1.-nq.x),min(nq.y,1.-nq.y));if(edge>.008&&nq.z>0.&&nq.z<1.){float nearS=cascadePCF(nq,1.,bias*.72);s=mix(s,nearS,smoothstep(.012,.13,edge));}"
      +"shade=mix(1.,mix(.61,1.,s),daylight*(1.-rain*.85)*smoothstep(.08,.28,sunDir.y));}"
      +"vec3 tint=mix(vec3(.34,.41,.55),mix(vec3(1.12,.90,.69),vec3(1.02,1.08,1.02),smoothstep(.1,.65,sunDir.y)),daylight);float wetness=rain*(fabric?.18:1.);vec3 lit=c*tint*shade*mix(1.,.83,wetness)*ambient*indirect*mix(1.,normalLight,daylight*(1.-rain*.75))*(1.-metallic*.68)+specularTint*reliefSpec*mix(.65,1.,shade)+envReflection*mix(.55,1.,ambient);lit+=c*vec3(.10,.13,.17)*(1.-daylight)*(.70+.30*rain);"
      +"float cabinDist=distance(p,vec3(-26.51,2.97,6.24));float cabin=1./(1.+cabinDist*cabinDist*.48);lit+=c*vec3(.45,.26,.10)*cabin*(1.-daylight*.72);float inside=(1.-smoothstep(3.62,3.82,abs(p.x+29.)))*(1.-smoothstep(2.72,2.91,abs(p.z-2.)))*smoothstep(1.85,2.18,p.y)*(1.-smoothstep(5.0,5.32,p.y));inside*=step(1.5,material)*(1.-step(2.5,material));if(inside>.001){vec3 winA=vec3(-31.43,3.72,5.08),winB=vec3(-26.57,3.72,5.08);vec3 wa=winA-p,wb=winB-p;float skyA=1./(1.+dot(wa,wa)*.28),skyB=1./(1.+dot(wb,wb)*.28);float skyFill=clamp((skyA+skyB)*1.35,0.,1.);float wall=min(3.75-abs(p.x+29.),2.8-abs(p.z-2.));float contact=mix(.82,1.,smoothstep(0.,.56,max(0.,wall)));float corner=mix(.90,1.,smoothstep(0.,.48,abs(p.y-2.25)));float lampD=distance(p,vec3(-26.76,3.34,.64));float lamp=1./(1.+lampD*lampD*.34);float warm=.56+.44*(1.-daylight);float roomBounce=1./(1.+lampD*lampD*.12);vec3 doorway=vec3(-29.,3.45,4.94)-p;float entry=1./(1.+dot(doorway,doorway)*.55);vec3 ambientRoom=mix(vec3(.24,.27,.36),vec3(.46,.48,.49),daylight);vec3 room=c*(ambientRoom+vec3(.92,.96,1.02)*skyFill*daylight*(1.-rain*.35)+vec3(.44,.40,.33)*entry*daylight)*contact*corner;room+=c*vec3(1.65,.99,.45)*lamp*warm;room+=c*vec3(.32,.20,.10)*roomBounce*warm;room*=mix(.87,1.13,clamp(normalLight-.20,0.,1.));float t=(5.08-p.z)/max(.001,sunDir.z);vec3 hit=p+sunDir*t;float wx=min(abs(hit.x+31.43),abs(hit.x+26.57));float wy=abs(hit.y-3.72);float aperture=(1.-smoothstep(.72,.82,wx))*(1.-smoothstep(.51,.60,wy))*smoothstep(.035,.085,wx)*smoothstep(.035,.085,wy);float beam=step(.035,sunDir.z)*step(0.,t)*aperture*daylight*(1.-rain)*shade;room+=c*vec3(.83,.69,.48)*beam;float emit=smoothstep(.55,.82,col.r)*smoothstep(.25,.5,col.g)*step(lampD,.34)*(fabric?0.:1.);room+=vec3(.34,.19,.065)*emit;lit=mix(lit,room,inside);}"
      +"if(card&&leafMask(leafUV)<.035)discard;vec3 sceneColor=max(vec3(0.),atmosphere(lit,p,d));float peak=max(sceneColor.r,max(sceneColor.g,sceneColor.b));float shoulder=max(0.,peak-.72);float mappedPeak=min(peak,.72)+shoulder/(1.+shoulder/.28);if(hdrOutput<.5)sceneColor*=mappedPeak/max(.0001,peak);gl_FragColor=vec4(sceneColor,1.);}";
    static final String SHADOW_V=
      "attribute vec3 pos;attribute vec3 rgb;attribute float flex;uniform float clock,wind;uniform mat4 light;varying mediump vec2 leafUV,photoUV;void main(){leafUV=rgb.r<-3.?vec2(-1.,0.):vec2(-rgb.r-1.,rgb.g);photoUV=rgb.r<-5.5?vec2((floor(rgb.b+.5)*256.+.5+clamp(-rgb.r-6.,0.,1.)*255.)/512.,(.5+clamp(rgb.g,0.,1.)*511.)/512.):vec2(-1.,0.);vec3 p=pos;float gust=sin(clock*1.8+pos.x*.19+pos.z*.14);p.x+=flex*wind*(.65+gust*.35);p.z+=flex*wind*.30*sin(clock*2.2+pos.x*.12+pos.z*.17);gl_Position=light*vec4(p,1.);}";
    static final String SHADOW_F=
      "#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n"
      +"uniform sampler2D coniferAtlas;varying mediump vec2 leafUV,photoUV;float leafMask(vec2 u){float x=u.x,y=u.y-.5;float a=abs(y);float phase=fract(x*3.0+step(0.,y)*.16);float lx=(phase-.55)*3.15-a*1.65;float ly=(a-.235)*4.9;float edge=1.-(lx*lx+ly*ly);float tooth=.055*sin(phase*42.+a*38.);float pair=edge+tooth;float tx=(x-.86)*7.5;float ty=y*6.7;float tip=1.-tx*tx-ty*ty;float stem=(.019-abs(y))*15.;return max(max(pair,tip),stem);}void main(){if(photoUV.x>=0.&&texture2D(coniferAtlas,photoUV).a<.48)discard;if(leafUV.x>-.5&&leafMask(leafUV)<.035)discard;float z=gl_FragCoord.z;vec2 e=fract(vec2(1.,255.)*z);e.x-=e.y/255.;gl_FragColor=vec4(e,0.,1.);}";
    static final String SKY_V=
      "attribute vec2 pos;varying mediump vec2 uv;void main(){uv=pos;gl_Position=vec4(pos,0.,1.);}";
    static final String SKY_F=
      "#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n"
      +"uniform vec3 look,side,up,sunDir;uniform vec2 scale;uniform float time,daylight,rain,wind;varying mediump vec2 uv;"
      +"float h(vec2 n){return fract(sin(dot(n,vec2(67.71,32.49)))*439.7);}"
      +"float noise(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}"
      +"void main(){vec3 ray=normalize(look+side*uv.x*scale.x+up*uv.y*scale.y);"
      +"float height=max(0.,ray.y);vec3 sky=mix(mix(vec3(.09,.13,.23),vec3(.015,.025,.075),height),mix(vec3(.82,.74,.61),vec3(.39,.62,.73),smoothstep(0.,.68,height)),daylight);"
      +"vec3 sun=sunDir;float sd=max(0.,dot(ray,sun));"
      +"sky+=(1.-rain)*daylight*(vec3(.30,.16,.045)*pow(sd,9.)+vec3(.63,.40,.19)*smoothstep(.99945,.99981,sd));float moon=max(0.,dot(ray,-sun));sky+=vec3(.56,.66,.79)*smoothstep(.9994,.9998,moon)*(1.-daylight)*(1.-rain);vec2 star=ray.xz/(max(.12,ray.y)+.4)*145.;float st=step(.985,h(floor(star)))*(1.-smoothstep(.04,.18,length(fract(star)-.5)));sky+=vec3(st*(1.-daylight)*(1.-rain)*smoothstep(.05,.28,ray.y));"
      +"vec2 n=ray.xz/max(.085,ray.y)*2.1+vec2(time*(.009+.021*wind),.8);"
      +"float cloud=.52*noise(n)+.25*noise(n*1.93)+.15*noise(n*3.46)+.08*noise(n*7.1);"
      +"float mask=smoothstep(.57-rain*.23,.75-rain*.12,cloud)*smoothstep(.04,.22,ray.y)*(.63+rain*.34);"
      +"float lowSun=(1.-smoothstep(.12,.65,sun.y))*daylight*(1.-rain);sky=mix(sky,vec3(.91,.65,.43),lowSun*(1.-smoothstep(.0,.38,height))*(.35+.48*pow(sd,4.)));vec3 cloudColor=mix(vec3(.77,.80,.81),vec3(.98,.97,.91),smoothstep(.56,.83,cloud));cloudColor=mix(cloudColor,vec3(1.,.76,.51),lowSun*(.45+.45*pow(sd,3.)));sky=mix(sky,mix(vec3(.06,.08,.14),mix(cloudColor,vec3(.29,.34,.39),rain),daylight),mask);"
      +"float birds=0.;float travel=fract(time*.007);vec2 bp=vec2(atan(ray.x,-ray.z),ray.y);for(int i=0;i<5;i++){float j=float(i);vec2 q=bp-vec2(-.85+travel*2.0-j*.035,.20+sin(j*2.4)*.021+sin(time*.2)*.014);float wing=abs(q.x);float arch=wing*(.40+.25*sin(time*7.+j));float line=1.-smoothstep(.0013,.003,abs(q.y-arch));birds=max(birds,line*(1.-smoothstep(.008,.014,wing)));}sky=mix(sky,vec3(.12,.16,.17),birds*daylight*(1.-rain)*smoothstep(0.,.06,travel)*(1.-smoothstep(.94,1.,travel)));gl_FragColor=vec4(sky,1.);}";
    static final String TONE_F=
      "#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n"
      +"varying mediump vec2 uv;uniform sampler2D scene,sceneDepth;uniform float aoEnabled;uniform vec2 texel,projectionScale;"
      +"float linearDepth(vec2 st){float d=texture2D(sceneDepth,clamp(st,texel*.5,1.-texel*.5)).r;return .22/(1.-d*(1.-.22/360.));}"
      +"vec3 viewPoint(vec2 st,float z){return vec3((st*2.-1.)*projectionScale*z,-z);}"
      +"float horizonTap(vec2 st,vec3 p,vec3 n){if(st.x<0.||st.x>1.||st.y<0.||st.y>1.)return 0.;float z=linearDepth(st);vec3 delta=viewPoint(st,z)-p;float d=length(delta);float elevation=dot(n,delta)/max(.001,d);return clamp((elevation-.08)/.92,0.,1.)*(1.-smoothstep(.45,1.35,d))*smoothstep(.035,.10,d);}"
      +"float horizonSector(vec2 st,vec2 ray,vec3 p,vec3 n){float h=max(horizonTap(st+ray*.45,p,n),horizonTap(st+ray,p,n));return h*h;}"
      +"float contactAO(vec2 st){float z=linearDepth(st);if(z>32.||z<.25)return 1.;vec3 p=viewPoint(st,z);vec2 x=vec2(texel.x,0.),y=vec2(0.,texel.y);vec3 a=viewPoint(st+x,linearDepth(st+x))-p,b=p-viewPoint(st-x,linearDepth(st-x)),c=viewPoint(st+y,linearDepth(st+y))-p,d=p-viewPoint(st-y,linearDepth(st-y));vec3 dx=length(a)<length(b)?a:b,dy=length(c)<length(d)?c:d;vec3 n=cross(dx,dy);float nl=length(n);if(nl<.000001)return 1.;n/=nl;if(dot(n,-p)<0.)n=-n;float r=clamp(.85/(2.*projectionScale.y*z*texel.y),3.,28.);vec2 u=texel*r;float o=0.;o+=horizonSector(st,vec2(u.x,0.),p,n);o+=horizonSector(st,vec2(-u.x,0.),p,n);o+=horizonSector(st,vec2(0.,u.y),p,n);o+=horizonSector(st,vec2(0.,-u.y),p,n);o+=horizonSector(st,u*.70710678,p,n);o+=horizonSector(st,-u*.70710678,p,n);o+=horizonSector(st,vec2(u.x,-u.y)*.70710678,p,n);o+=horizonSector(st,vec2(-u.x,u.y)*.70710678,p,n);return 1.-clamp(o*.20,0.,.36)*(1.-smoothstep(16.,32.,z));}"
      +"void main(){vec2 st=uv*.5+.5;vec3 c=max(vec3(0.),texture2D(scene,st).rgb);if(aoEnabled>.5)c*=contactAO(st);float p=max(c.r,max(c.g,c.b));float s=max(0.,p-.72);float m=min(p,.72)+s/(1.+s/.28);gl_FragColor=vec4(c*m/max(.0001,p),1.);}";
    static final String RAIN_F=
      "precision mediump float;varying mediump vec2 uv;uniform float time,rain,wind,aspect,daylight;"
      +"float hash(vec2 p){return fract(sin(dot(mod(p,97.),vec2(23.31,61.7)))*175.7);}"
      +"float drops(vec2 v,float scale,float speed,float seed){float x=(v.x*aspect+v.y*(.045+.13*wind))*scale;float col=floor(x);float stagger=hash(vec2(col,seed));float y=v.y*scale*.27+time*speed+stagger*7.;vec2 id=vec2(col,floor(y)+seed);float h=hash(id),j=hash(id+vec2(7.,19.));float center=.13+.74*h;float wid=.012+.017*j;float line=1.-smoothstep(wid,wid*2.7,abs(fract(x)-center));float len=.15+.46*j;float tail=smoothstep(.02,.16,fract(y))*(1.-smoothstep(len,len+.15,fract(y)));return line*tail*step(.46,h)*(.45+.55*j);}void main(){float far= drops(uv,77.,15.,11.);float mid=drops(uv+vec2(.033,.071),42.,19.,31.);float near= drops(uv+vec2(.071,.029),21.,24.,53.);float a=(far*.09+mid*.19+near*.24)*rain;vec3 color=mix(vec3(.40,.48,.57),vec3(.69,.75,.78),daylight);gl_FragColor=vec4(color,clamp(a,0.,.38));}";
    private static void cacheEnvironment(int p,int[] u){
        u[0]=uniform(p,"sunDir");u[1]=uniform(p,"daylight");u[2]=uniform(p,"rain");u[3]=uniform(p,"wind");
    }
    private void environment(int[] u){
        GLES20.glUniform3f(u[0],climate.sx,climate.sy,climate.sz);
        GLES20.glUniform1f(u[1],climate.daylight);
        GLES20.glUniform1f(u[2],climate.rain);
        GLES20.glUniform1f(u[3],climate.wind);
    }
    private void rain(){
        if(climate.rain<.02f || (raised<3 && Math.abs(x+29)<3.75f && Math.abs(z-2)<2.85f))return;
        GLES20.glDisable(GLES20.GL_DEPTH_TEST);GLES20.glDepthMask(false);GLES20.glEnable(GLES20.GL_BLEND);GLES20.glBlendFunc(GLES20.GL_SRC_ALPHA,GLES20.GL_ONE_MINUS_SRC_ALPHA);
        GLES20.glUseProgram(rainProg);GLES20.glUniform1f(rTime,seconds%100f);GLES20.glUniform1f(rRain,climate.rain);GLES20.glUniform1f(rWind,climate.wind);GLES20.glUniform1f(rAspect,aspect);GLES20.glUniform1f(rDay,climate.daylight);
        GLES20.glBindBuffer(GLES20.GL_ARRAY_BUFFER,0);skyVertices.position(0);GLES20.glEnableVertexAttribArray(rainPos);GLES20.glVertexAttribPointer(rainPos,2,GLES20.GL_FLOAT,false,0,skyVertices);GLES20.glDrawArrays(GLES20.GL_TRIANGLE_STRIP,0,4);GLES20.glDisableVertexAttribArray(rainPos);
        GLES20.glDisable(GLES20.GL_BLEND);GLES20.glDepthMask(true);GLES20.glEnable(GLES20.GL_DEPTH_TEST);
    }
    private static int shader(int type,String text){
        int id=GLES20.glCreateShader(type);GLES20.glShaderSource(id,text);GLES20.glCompileShader(id);
        int[] check={0};GLES20.glGetShaderiv(id,GLES20.GL_COMPILE_STATUS,check,0);
        if(check[0]==0)throw new IllegalStateException(GLES20.glGetShaderInfoLog(id));return id;
    }
    private static int program(String vert,String frag){
        int v=shader(GLES20.GL_VERTEX_SHADER,vert),f=shader(GLES20.GL_FRAGMENT_SHADER,frag);
        int p=GLES20.glCreateProgram();GLES20.glAttachShader(p,v);GLES20.glAttachShader(p,f);GLES20.glLinkProgram(p);
        GLES20.glDeleteShader(v);GLES20.glDeleteShader(f);
        int[] check={0};GLES20.glGetProgramiv(p,GLES20.GL_LINK_STATUS,check,0);
        if(check[0]==0)throw new IllegalStateException(GLES20.glGetProgramInfoLog(p));return p;
    }
    private static int uniform(int p,String n){return GLES20.glGetUniformLocation(p,n);}
    private static int texture(int n,ByteBuffer buf,boolean smooth){
        int[] t={0};GLES20.glGenTextures(1,t,0);GLES20.glBindTexture(GLES20.GL_TEXTURE_2D,t[0]);
        int f=smooth?GLES20.GL_LINEAR:GLES20.GL_NEAREST;
        GLES20.glTexParameteri(GLES20.GL_TEXTURE_2D,GLES20.GL_TEXTURE_MAG_FILTER,f);
        GLES20.glTexParameteri(GLES20.GL_TEXTURE_2D,GLES20.GL_TEXTURE_MIN_FILTER,smooth?GLES20.GL_LINEAR_MIPMAP_LINEAR:f);
        int wrap=smooth?GLES20.GL_REPEAT:GLES20.GL_CLAMP_TO_EDGE;
        GLES20.glTexParameteri(GLES20.GL_TEXTURE_2D,GLES20.GL_TEXTURE_WRAP_S,wrap);
        GLES20.glTexParameteri(GLES20.GL_TEXTURE_2D,GLES20.GL_TEXTURE_WRAP_T,wrap);
        GLES20.glTexImage2D(GLES20.GL_TEXTURE_2D,0,GLES20.GL_RGBA,n,n,0,GLES20.GL_RGBA,GLES20.GL_UNSIGNED_BYTE,buf);
        if(smooth)GLES20.glGenerateMipmap(GLES20.GL_TEXTURE_2D);
        return t[0];
    }
    // Keep the original RGBA assets for unsupported GPUs and invalid compressed assets.
    private int staticMaterial(String name,int n,int block,ByteBuffer fallback){
        String ext=GLES20.glGetString(GLES20.GL_EXTENSIONS);
        boolean supported=ext!=null&&(ext.contains("GL_KHR_texture_compression_astc_ldr")||ext.contains("GL_KHR_texture_compression_astc_hdr"));
        ByteBuffer data=supported?assets.compressedMaterial(name,n,block):null;
        if(data!=null){
            int[] id={0};GLES20.glGenTextures(1,id,0);GLES20.glBindTexture(GLES20.GL_TEXTURE_2D,id[0]);
            GLES20.glTexParameteri(GLES20.GL_TEXTURE_2D,GLES20.GL_TEXTURE_MIN_FILTER,GLES20.GL_LINEAR);
            GLES20.glTexParameteri(GLES20.GL_TEXTURE_2D,GLES20.GL_TEXTURE_MAG_FILTER,GLES20.GL_LINEAR);
            GLES20.glTexParameteri(GLES20.GL_TEXTURE_2D,GLES20.GL_TEXTURE_WRAP_S,GLES20.GL_CLAMP_TO_EDGE);
            GLES20.glTexParameteri(GLES20.GL_TEXTURE_2D,GLES20.GL_TEXTURE_WRAP_T,GLES20.GL_CLAMP_TO_EDGE);
            GLES20.glCompressedTexImage2D(GLES20.GL_TEXTURE_2D,0,block==6?0x93B4:0x93B0,n,n,0,data.remaining(),data);
            int error=GLES20.glGetError();
            if(error==GLES20.GL_NO_ERROR){Log.i("ValeBruma","ASTC "+name+" "+data.remaining()+" bytes");return id[0];}
            GLES20.glDeleteTextures(1,id,0);Log.w("ValeBruma","ASTC fallback "+name+" error="+error);
        }
        return texture(n,fallback,false);
    }
    private int detailTex(){return texture(SurfaceDetail.SIZE,assets.atlasOrDefault(),true); }
    private static final float FINE_RADIUS=32f;
    private final SceneChunks[] chunks=new SceneChunks[5];
    private void drawVisible(int which,float[] matrix,int pos,int color,int flex){
        SceneChunks.Part[] parts=chunks[which].parts;
        int[] base=indexBase[which];
        if(base!=null)GLES20.glBindBuffer(GLES20.GL_ELEMENT_ARRAY_BUFFER,worldIndex[which]);
        for(int i=0;i<parts.length;i++){
            SceneChunks.Part part=parts[i];if(!part.visible(matrix)||(which==3&&!part.near(x,z,FINE_RADIUS)))continue;
            if(base==null)GLES20.glDrawArrays(GLES20.GL_TRIANGLES,part.first,part.count);
            else{
                int offset=base[i]*28;
                GLES20.glVertexAttribPointer(pos,3,GLES20.GL_FLOAT,false,28,offset);
                GLES20.glVertexAttribPointer(color,3,GLES20.GL_FLOAT,false,28,offset+12);
                GLES20.glVertexAttribPointer(flex,1,GLES20.GL_FLOAT,false,28,offset+24);
                GLES20.glDrawElements(GLES20.GL_TRIANGLES,part.count,GLES20.GL_UNSIGNED_SHORT,part.first*2);
            }
        }
        if(base!=null)GLES20.glBindBuffer(GLES20.GL_ELEMENT_ARRAY_BUFFER,0);
    }
    private void mesh(int which,Mesh m){
        chunks[which]=new SceneChunks(m.buffer(),which==3?8f:32f);
        vertices[which]=m.size();GLES20.glBindBuffer(GLES20.GL_ARRAY_BUFFER,world[which]);
        AssetPack.Indexed packed=assets.indexed(which,chunks[which]);
        indexBase[which]=null;
        if(packed!=null){
            GLES20.glBufferData(GLES20.GL_ARRAY_BUFFER,packed.vertices.remaining(),packed.vertices,GLES20.GL_STATIC_DRAW);
            GLES20.glBindBuffer(GLES20.GL_ELEMENT_ARRAY_BUFFER,worldIndex[which]);
            GLES20.glBufferData(GLES20.GL_ELEMENT_ARRAY_BUFFER,packed.indices.remaining(),packed.indices,GLES20.GL_STATIC_DRAW);
            GLES20.glBindBuffer(GLES20.GL_ELEMENT_ARRAY_BUFFER,0);
            if(GLES20.glGetError()==GLES20.GL_NO_ERROR){indexBase[which]=packed.base;Log.i("ValeBruma","Meshoptimizer mesh="+which+" bytes="+(packed.vertices.remaining()+packed.indices.remaining()));}
            else GLES20.glBufferData(GLES20.GL_ARRAY_BUFFER,m.size()*28,chunks[which].data,GLES20.GL_STATIC_DRAW);
        }else GLES20.glBufferData(GLES20.GL_ARRAY_BUFFER,m.size()*28,chunks[which].data,GLES20.GL_STATIC_DRAW);
        chunks[which].data=null;
    }
    @Override public void onSurfaceCreated(GL10 gl,EGLConfig cfg){
        String extensions=GLES20.glGetString(GLES20.GL_EXTENSIONS);
        hdrSupported=extensions!=null&&extensions.contains("GL_OES_texture_half_float")&&(extensions.contains("GL_EXT_color_buffer_half_float")||extensions.contains("GL_EXT_color_buffer_float"));hdrFB=hdrRB=hdrTex=hdrDepth=0;hdrReady=aoReady=false;
        boolean derivatives=extensions!=null&&(" "+extensions+" ").contains(" GL_OES_standard_derivatives ");
        try{worldProg=program(derivatives?RELIEF_VERTEX_PREFIX+WORLD_V:WORLD_V,derivatives?RELIEF_PREFIX+WORLD_F:WORLD_F);}catch(IllegalStateException error){if(!derivatives)throw error;Log.w("ValeBruma","Relief fallback",error);worldProg=program(WORLD_V,WORLD_F);}skyProg=program(SKY_V,SKY_F);rainProg=program(SKY_V,RAIN_F);rainPos=GLES20.glGetAttribLocation(rainProg,"pos");wFlex=GLES20.glGetAttribLocation(worldProg,"flex");wClock=uniform(worldProg,"clock");wWind=uniform(worldProg,"wind");cacheEnvironment(worldProg,worldEnv);cacheEnvironment(skyProg,skyEnv);rTime=uniform(rainProg,"time");rRain=uniform(rainProg,"rain");rWind=uniform(rainProg,"wind");rAspect=uniform(rainProg,"aspect");rDay=uniform(rainProg,"daylight");
        wPos=GLES20.glGetAttribLocation(worldProg,"pos");wCol=GLES20.glGetAttribLocation(worldProg,"rgb");
        wVP=uniform(worldProg,"vp");wLight=uniform(worldProg,"light");wLightNear=uniform(worldProg,"lightNear");wEye=uniform(worldProg,"eye");wMat=uniform(worldProg,"material");
        toneProg=program(SKY_V,TONE_F);tonePos=GLES20.glGetAttribLocation(toneProg,"pos");toneSampler=uniform(toneProg,"scene");toneDepth=uniform(toneProg,"sceneDepth");toneAO=uniform(toneProg,"aoEnabled");toneTexel=uniform(toneProg,"texel");toneProjection=uniform(toneProg,"projectionScale");wHdr=uniform(worldProg,"hdrOutput");wTex=uniform(worldProg,"detail");wObject=uniform(worldProg,"objectAtlas");wNormal=uniform(worldProg,"normalAtlas");wConifer=uniform(worldProg,"coniferAtlas");irradiance=assets.irradiance();wHasSpecular=uniform(worldProg,"hasSpecular");wSpecular=uniform(worldProg,"specularAtlas");wHasIrradiance=uniform(worldProg,"hasIrradiance");String[] directions={"PX","NX","PY","NY","PZ","NZ"};for(int i=0;i<6;i++)wIrradiance[i]=uniform(worldProg,"irradiance"+directions[i]);wShadow=uniform(worldProg,"shadow");wUseShadow=uniform(worldProg,"shadowEnabled");wClip=uniform(worldProg,"clipWater");
        sPos=GLES20.glGetAttribLocation(skyProg,"pos");sLook=uniform(skyProg,"look");sRight=uniform(skyProg,"side");sUp=uniform(skyProg,"up");sScale=uniform(skyProg,"scale");sTime=uniform(skyProg,"time");
        GLES20.glGenBuffers(5,world,0);GLES20.glGenBuffers(5,worldIndex,0);
        int[] faunaId={0};GLES20.glGenBuffers(1,faunaId,0);faunaBuffer=faunaId[0];
        Mesh m=new Mesh();Terrain.build(m);mesh(0,m);
        Mesh fine=new Mesh();m=new Mesh(fine);Vegetation.build(m,assets.uvAvailable(),assets.conifersAvailable());mesh(1,m);mesh(3,fine);
        m=new Mesh();Cabin.buildInteractive(m,assets);mesh(2,m);
        initDoor();
        m=new Mesh();Waterfall.build(m);mesh(4,m);
        detail=detailTex();objectTex=staticMaterial("object",AssetPack.UV_SIZE,6,assets.uvAtlasOrDefault());GLES20.glTexParameteri(GLES20.GL_TEXTURE_2D,GLES20.GL_TEXTURE_MAG_FILTER,GLES20.GL_LINEAR);GLES20.glTexParameteri(GLES20.GL_TEXTURE_2D,GLES20.GL_TEXTURE_MIN_FILTER,GLES20.GL_LINEAR);normalTex=staticMaterial("normal",AssetPack.UV_SIZE,4,assets.normalAtlasOrDefault());GLES20.glTexParameteri(GLES20.GL_TEXTURE_2D,GLES20.GL_TEXTURE_MAG_FILTER,GLES20.GL_LINEAR);GLES20.glTexParameteri(GLES20.GL_TEXTURE_2D,GLES20.GL_TEXTURE_MIN_FILTER,GLES20.GL_LINEAR);coniferTex=texture(AssetPack.UV_SIZE,assets.coniferAtlasOrDefault(),true);ByteBuffer spec=assets.specularAtlas();specularTex=spec==null?0:staticMaterial("specular",128,4,spec);if(specularTex!=0){GLES20.glTexParameteri(GLES20.GL_TEXTURE_2D,GLES20.GL_TEXTURE_MIN_FILTER,GLES20.GL_LINEAR);GLES20.glTexParameteri(GLES20.GL_TEXTURE_2D,GLES20.GL_TEXTURE_MAG_FILTER,GLES20.GL_LINEAR);}initShadow();water.init();reflectionFB=reflectionRB=reflectionTex=0;reflectionReady=false;last=0;
        Log.i("ValeBruma","VALE_3D pronto shadow="+cast+" verts="+(vertices[0]+vertices[1]+vertices[2]+vertices[3]+vertices[4]));
    }
    private void initDoor(){
        Mesh door=Cabin.doorMesh();doorCount=door.size();doorSource=door.buffer();
        doorVertices=ByteBuffer.allocateDirect(doorCount*28).order(ByteOrder.nativeOrder()).asFloatBuffer();
        int[] id={0};GLES20.glGenBuffers(1,id,0);doorBuffer=id[0];uploadedDoor=-1;
        uploadDoor();
    }
    private void uploadDoor(){
        if(uploadedDoor==doorOpen)return;
        double angle=(doorOpen-1)*Math.PI*.5;
        float c=(float)Math.cos(angle),sn=(float)Math.sin(angle);
        doorSource.position(0);doorVertices.clear();
        while(doorSource.hasRemaining()){
            float px=doorSource.get()-Cabin.HINGE_X,py=doorSource.get(),pz=doorSource.get()-Cabin.HINGE_Z;
            doorVertices.put(Cabin.HINGE_X+px*c-pz*sn).put(py).put(Cabin.HINGE_Z+px*sn+pz*c);
            for(int k=0;k<4;k++)doorVertices.put(doorSource.get());
        }
        doorVertices.flip();GLES20.glBindBuffer(GLES20.GL_ARRAY_BUFFER,doorBuffer);
        GLES20.glBufferData(GLES20.GL_ARRAY_BUFFER,doorCount*28,doorVertices,GLES20.GL_DYNAMIC_DRAW);
        GLES20.glBindBuffer(GLES20.GL_ARRAY_BUFFER,0);uploadedDoor=doorOpen;
    }
    private void drawDoor(int pos,int color,int flex){
        GLES20.glBindBuffer(GLES20.GL_ARRAY_BUFFER,doorBuffer);
        GLES20.glVertexAttribPointer(pos,3,GLES20.GL_FLOAT,false,28,0);
        GLES20.glVertexAttribPointer(color,3,GLES20.GL_FLOAT,false,28,12);
        GLES20.glVertexAttribPointer(flex,1,GLES20.GL_FLOAT,false,28,24);
        GLES20.glDrawArrays(GLES20.GL_TRIANGLES,0,doorCount);
    }
    private void initShadow(){
        int[] fb={0},rb={0};GLES20.glGenFramebuffers(1,fb,0);GLES20.glGenRenderbuffers(1,rb,0);
        shadowFB=fb[0];shadowRB=rb[0];shadow=texture(SHADOW_SIZE,null,false);
        GLES20.glBindRenderbuffer(GLES20.GL_RENDERBUFFER,shadowRB);
        GLES20.glRenderbufferStorage(GLES20.GL_RENDERBUFFER,GLES20.GL_DEPTH_COMPONENT16,SHADOW_SIZE,SHADOW_SIZE);
        GLES20.glBindFramebuffer(GLES20.GL_FRAMEBUFFER,shadowFB);
        GLES20.glFramebufferTexture2D(GLES20.GL_FRAMEBUFFER,GLES20.GL_COLOR_ATTACHMENT0,GLES20.GL_TEXTURE_2D,shadow,0);
        GLES20.glFramebufferRenderbuffer(GLES20.GL_FRAMEBUFFER,GLES20.GL_DEPTH_ATTACHMENT,GLES20.GL_RENDERBUFFER,shadowRB);
        cast=GLES20.glCheckFramebufferStatus(GLES20.GL_FRAMEBUFFER)==GLES20.GL_FRAMEBUFFER_COMPLETE;
        shadowProg=program(SHADOW_V,SHADOW_F);shPos=GLES20.glGetAttribLocation(shadowProg,"pos");shFlex=GLES20.glGetAttribLocation(shadowProg,"flex");shColor=GLES20.glGetAttribLocation(shadowProg,"rgb");shLight=uniform(shadowProg,"light");shClock=uniform(shadowProg,"clock");shWind=uniform(shadowProg,"wind");shConifer=uniform(shadowProg,"coniferAtlas");
        Matrix.setIdentityM(light,0);Matrix.setIdentityM(lightNear,0);shadowAt=-100;shadowReady=false;
        GLES20.glBindFramebuffer(GLES20.GL_FRAMEBUFFER,0);GLES20.glBindRenderbuffer(GLES20.GL_RENDERBUFFER,0);
    }
    private void updateShadow(){
        if(!cast||climate.sy<.08f||climate.rain>.97f){shadowReady=false;return;}
        float cx=Math.round(x/8f)*8f,cz=Math.round(z/8f)*8f;
        if(shadowReady&&seconds-shadowAt<.45f&&cx==shadowX&&cz==shadowZ)return;
        shadowAt=seconds;shadowX=cx;shadowZ=cz;
        // Follow the sun; choose a non-parallel up vector near zenith.
        Matrix.setLookAtM(lightView,0,cx+climate.sx*130,climate.sy*130,cz+climate.sz*130,cx,0,cz,0,Math.abs(climate.sy)>.95f?0:1,Math.abs(climate.sy)>.95f?1:0);
        Matrix.orthoM(lightProj,0,-64,64,-64,64,2,260);Matrix.multiplyMM(light,0,lightProj,0,lightView,0);
        Matrix.orthoM(lightProj,0,-18,18,-18,18,2,260);Matrix.multiplyMM(lightNear,0,lightProj,0,lightView,0);
        GLES20.glBindFramebuffer(GLES20.GL_FRAMEBUFFER,shadowFB);GLES20.glViewport(0,0,SHADOW_SIZE/2,SHADOW_SIZE);
        GLES20.glClearColor(1,1,1,1);GLES20.glEnable(GLES20.GL_DEPTH_TEST);GLES20.glDepthMask(true);GLES20.glClear(GLES20.GL_COLOR_BUFFER_BIT|GLES20.GL_DEPTH_BUFFER_BIT);
        GLES20.glUseProgram(shadowProg);GLES20.glActiveTexture(GLES20.GL_TEXTURE5);GLES20.glBindTexture(GLES20.GL_TEXTURE_2D,coniferTex);GLES20.glUniform1i(shConifer,5);GLES20.glActiveTexture(GLES20.GL_TEXTURE0);GLES20.glUniformMatrix4fv(shLight,1,false,light,0);GLES20.glUniform1f(shClock,seconds);GLES20.glUniform1f(shWind,climate.wind);
        GLES20.glEnable(GLES20.GL_POLYGON_OFFSET_FILL);GLES20.glPolygonOffset(1.5f,3f);
        GLES20.glEnableVertexAttribArray(shPos);GLES20.glEnableVertexAttribArray(shFlex);GLES20.glEnableVertexAttribArray(shColor);
        for(int cascade=0;cascade<2;cascade++){
            float[] lm=cascade==0?light:lightNear;
            GLES20.glViewport(cascade*SHADOW_SIZE/2,0,SHADOW_SIZE/2,SHADOW_SIZE);
            GLES20.glUniformMatrix4fv(shLight,1,false,lm,0);
            for(int i=0;i<4;i++){GLES20.glBindBuffer(GLES20.GL_ARRAY_BUFFER,world[i]);GLES20.glVertexAttribPointer(shPos,3,GLES20.GL_FLOAT,false,28,0);GLES20.glVertexAttribPointer(shFlex,1,GLES20.GL_FLOAT,false,28,24);GLES20.glVertexAttribPointer(shColor,3,GLES20.GL_FLOAT,false,28,12);drawVisible(i,lm,shPos,shColor,shFlex);}
            drawDoor(shPos,shColor,shFlex);
        }
        GLES20.glDisable(GLES20.GL_POLYGON_OFFSET_FILL);GLES20.glDisableVertexAttribArray(shPos);GLES20.glDisableVertexAttribArray(shFlex);GLES20.glDisableVertexAttribArray(shColor);GLES20.glBindBuffer(GLES20.GL_ARRAY_BUFFER,0);
        GLES20.glBindFramebuffer(GLES20.GL_FRAMEBUFFER,0);shadowReady=true;
    }
    private void releaseHDR(){
        int[] id={hdrFB};if(hdrFB!=0)GLES20.glDeleteFramebuffers(1,id,0);
        id[0]=hdrRB;if(hdrRB!=0)GLES20.glDeleteRenderbuffers(1,id,0);
        id[0]=hdrTex;if(hdrTex!=0)GLES20.glDeleteTextures(1,id,0);
        id[0]=hdrDepth;if(hdrDepth!=0)GLES20.glDeleteTextures(1,id,0);
        hdrFB=hdrRB=hdrTex=hdrDepth=0;hdrReady=aoReady=false;
    }
    private void initHDR(){
        releaseHDR();if(!hdrSupported)return;
        float scale=Math.min(1f,1280f/Math.max(width,height));
        hdrW=Math.max(1,Math.round(width*scale));hdrH=Math.max(1,Math.round(height*scale));
        int[] id={0};GLES20.glGenTextures(1,id,0);hdrTex=id[0];GLES20.glBindTexture(GLES20.GL_TEXTURE_2D,hdrTex);
        String extensions=GLES20.glGetString(GLES20.GL_EXTENSIONS);
        int filter=extensions!=null&&extensions.contains("GL_OES_texture_half_float_linear")?GLES20.GL_LINEAR:GLES20.GL_NEAREST;
        GLES20.glTexParameteri(GLES20.GL_TEXTURE_2D,GLES20.GL_TEXTURE_MIN_FILTER,filter);GLES20.glTexParameteri(GLES20.GL_TEXTURE_2D,GLES20.GL_TEXTURE_MAG_FILTER,filter);
        GLES20.glTexParameteri(GLES20.GL_TEXTURE_2D,GLES20.GL_TEXTURE_WRAP_S,GLES20.GL_CLAMP_TO_EDGE);GLES20.glTexParameteri(GLES20.GL_TEXTURE_2D,GLES20.GL_TEXTURE_WRAP_T,GLES20.GL_CLAMP_TO_EDGE);
        GLES20.glTexImage2D(GLES20.GL_TEXTURE_2D,0,GLES20.GL_RGBA,hdrW,hdrH,0,GLES20.GL_RGBA,0x8D61,null);
        GLES20.glGenRenderbuffers(1,id,0);hdrRB=id[0];GLES20.glBindRenderbuffer(GLES20.GL_RENDERBUFFER,hdrRB);GLES20.glRenderbufferStorage(GLES20.GL_RENDERBUFFER,GLES20.GL_DEPTH_COMPONENT16,hdrW,hdrH);
        GLES20.glGenFramebuffers(1,id,0);hdrFB=id[0];GLES20.glBindFramebuffer(GLES20.GL_FRAMEBUFFER,hdrFB);
        GLES20.glFramebufferTexture2D(GLES20.GL_FRAMEBUFFER,GLES20.GL_COLOR_ATTACHMENT0,GLES20.GL_TEXTURE_2D,hdrTex,0);
        GLES20.glFramebufferRenderbuffer(GLES20.GL_FRAMEBUFFER,GLES20.GL_DEPTH_ATTACHMENT,GLES20.GL_RENDERBUFFER,hdrRB);
        int status=GLES20.glCheckFramebufferStatus(GLES20.GL_FRAMEBUFFER),error=GLES20.glGetError();
        hdrReady=status==GLES20.GL_FRAMEBUFFER_COMPLETE&&error==GLES20.GL_NO_ERROR;
        GLES20.glBindFramebuffer(GLES20.GL_FRAMEBUFFER,0);GLES20.glBindRenderbuffer(GLES20.GL_RENDERBUFFER,0);
        if(!hdrReady)releaseHDR();else if(extensions!=null&&extensions.contains("GL_OES_depth_texture")&&fragmentHighp())initAODepth();
        Log.i("ValeBruma","HDR half-float enabled="+hdrReady+" "+hdrW+"x"+hdrH);
    }
    private static boolean fragmentHighp(){
        int[] range=new int[2],precision=new int[1];
        GLES20.glGetShaderPrecisionFormat(GLES20.GL_FRAGMENT_SHADER,GLES20.GL_HIGH_FLOAT,range,0,precision,0);
        return precision[0]>0;
    }
    private void initAODepth(){
        // Use the existing HDR depth attachment as a texture instead of an extra geometry pass.
        int[] id={0};GLES20.glGenTextures(1,id,0);hdrDepth=id[0];GLES20.glBindTexture(GLES20.GL_TEXTURE_2D,hdrDepth);
        GLES20.glTexParameteri(GLES20.GL_TEXTURE_2D,GLES20.GL_TEXTURE_MIN_FILTER,GLES20.GL_NEAREST);GLES20.glTexParameteri(GLES20.GL_TEXTURE_2D,GLES20.GL_TEXTURE_MAG_FILTER,GLES20.GL_NEAREST);
        GLES20.glTexParameteri(GLES20.GL_TEXTURE_2D,GLES20.GL_TEXTURE_WRAP_S,GLES20.GL_CLAMP_TO_EDGE);GLES20.glTexParameteri(GLES20.GL_TEXTURE_2D,GLES20.GL_TEXTURE_WRAP_T,GLES20.GL_CLAMP_TO_EDGE);
        GLES20.glTexImage2D(GLES20.GL_TEXTURE_2D,0,GLES20.GL_DEPTH_COMPONENT,hdrW,hdrH,0,GLES20.GL_DEPTH_COMPONENT,GLES20.GL_UNSIGNED_SHORT,null);
        GLES20.glBindFramebuffer(GLES20.GL_FRAMEBUFFER,hdrFB);
        GLES20.glFramebufferTexture2D(GLES20.GL_FRAMEBUFFER,GLES20.GL_DEPTH_ATTACHMENT,GLES20.GL_TEXTURE_2D,hdrDepth,0);
        int status=GLES20.glCheckFramebufferStatus(GLES20.GL_FRAMEBUFFER),error=GLES20.glGetError();
        aoReady=status==GLES20.GL_FRAMEBUFFER_COMPLETE&&error==GLES20.GL_NO_ERROR;
        if(aoReady){id[0]=hdrRB;GLES20.glDeleteRenderbuffers(1,id,0);hdrRB=0;}
        else{GLES20.glFramebufferRenderbuffer(GLES20.GL_FRAMEBUFFER,GLES20.GL_DEPTH_ATTACHMENT,GLES20.GL_RENDERBUFFER,hdrRB);id[0]=hdrDepth;GLES20.glDeleteTextures(1,id,0);hdrDepth=0;}
        GLES20.glBindFramebuffer(GLES20.GL_FRAMEBUFFER,0);
        Log.i("ValeBruma","Screen-space contact AO enabled="+aoReady);
    }
    private void presentHDR(){
        GLES20.glBindFramebuffer(GLES20.GL_FRAMEBUFFER,0);GLES20.glViewport(0,0,width,height);
        GLES20.glDisable(GLES20.GL_DEPTH_TEST);GLES20.glDepthMask(false);GLES20.glDisable(GLES20.GL_BLEND);
        GLES20.glUseProgram(toneProg);GLES20.glActiveTexture(GLES20.GL_TEXTURE0);GLES20.glBindTexture(GLES20.GL_TEXTURE_2D,hdrTex);GLES20.glUniform1i(toneSampler,0);GLES20.glActiveTexture(GLES20.GL_TEXTURE1);GLES20.glBindTexture(GLES20.GL_TEXTURE_2D,aoReady?hdrDepth:hdrTex);GLES20.glUniform1i(toneDepth,1);GLES20.glUniform1f(toneAO,aoReady?1:0);GLES20.glUniform2f(toneTexel,1f/hdrW,1f/hdrH);GLES20.glUniform2f(toneProjection,.543f*aspect,.543f);GLES20.glActiveTexture(GLES20.GL_TEXTURE0);
        GLES20.glBindBuffer(GLES20.GL_ARRAY_BUFFER,0);skyVertices.position(0);GLES20.glEnableVertexAttribArray(tonePos);GLES20.glVertexAttribPointer(tonePos,2,GLES20.GL_FLOAT,false,0,skyVertices);
        GLES20.glDrawArrays(GLES20.GL_TRIANGLE_STRIP,0,4);GLES20.glDisableVertexAttribArray(tonePos);GLES20.glDepthMask(true);GLES20.glEnable(GLES20.GL_DEPTH_TEST);
    }
    private void initReflection(){
        int[] id={0};if(reflectionFB!=0){id[0]=reflectionFB;GLES20.glDeleteFramebuffers(1,id,0);id[0]=reflectionRB;GLES20.glDeleteRenderbuffers(1,id,0);id[0]=reflectionTex;GLES20.glDeleteTextures(1,id,0);}
        float scale=Math.min(.5f,768f/Math.max(width,height));reflectionW=Math.max(1,Math.round(width*scale));reflectionH=Math.max(1,Math.round(height*scale));
        GLES20.glGenTextures(1,id,0);reflectionTex=id[0];GLES20.glBindTexture(GLES20.GL_TEXTURE_2D,reflectionTex);
        GLES20.glTexParameteri(GLES20.GL_TEXTURE_2D,GLES20.GL_TEXTURE_MIN_FILTER,GLES20.GL_LINEAR);GLES20.glTexParameteri(GLES20.GL_TEXTURE_2D,GLES20.GL_TEXTURE_MAG_FILTER,GLES20.GL_LINEAR);
        GLES20.glTexParameteri(GLES20.GL_TEXTURE_2D,GLES20.GL_TEXTURE_WRAP_S,GLES20.GL_CLAMP_TO_EDGE);GLES20.glTexParameteri(GLES20.GL_TEXTURE_2D,GLES20.GL_TEXTURE_WRAP_T,GLES20.GL_CLAMP_TO_EDGE);
        GLES20.glTexImage2D(GLES20.GL_TEXTURE_2D,0,GLES20.GL_RGBA,reflectionW,reflectionH,0,GLES20.GL_RGBA,GLES20.GL_UNSIGNED_BYTE,null);
        GLES20.glGenRenderbuffers(1,id,0);reflectionRB=id[0];GLES20.glBindRenderbuffer(GLES20.GL_RENDERBUFFER,reflectionRB);GLES20.glRenderbufferStorage(GLES20.GL_RENDERBUFFER,GLES20.GL_DEPTH_COMPONENT16,reflectionW,reflectionH);
        GLES20.glGenFramebuffers(1,id,0);reflectionFB=id[0];GLES20.glBindFramebuffer(GLES20.GL_FRAMEBUFFER,reflectionFB);
        GLES20.glFramebufferTexture2D(GLES20.GL_FRAMEBUFFER,GLES20.GL_COLOR_ATTACHMENT0,GLES20.GL_TEXTURE_2D,reflectionTex,0);GLES20.glFramebufferRenderbuffer(GLES20.GL_FRAMEBUFFER,GLES20.GL_DEPTH_ATTACHMENT,GLES20.GL_RENDERBUFFER,reflectionRB);
        reflectionReady=GLES20.glCheckFramebufferStatus(GLES20.GL_FRAMEBUFFER)==GLES20.GL_FRAMEBUFFER_COMPLETE;GLES20.glBindFramebuffer(GLES20.GL_FRAMEBUFFER,0);GLES20.glBindRenderbuffer(GLES20.GL_RENDERBUFFER,0);
    }
    private boolean reflectLake(){
        if(!reflectionReady||!SceneChunks.visible(vp,-19,0,39,0,-32,6))return false;
        Matrix.setIdentityM(mirror,0);mirror[5]=-1;Matrix.multiplyMM(reflectedVP,0,vp,0,mirror,0);
        GLES20.glBindFramebuffer(GLES20.GL_FRAMEBUFFER,reflectionFB);GLES20.glViewport(0,0,reflectionW,reflectionH);GLES20.glClear(GLES20.GL_DEPTH_BUFFER_BIT);
        sky(true);solids(reflectedVP,true);
        GLES20.glBindFramebuffer(GLES20.GL_FRAMEBUFFER,0);return true;
    }
    @Override public void onSurfaceChanged(GL10 gl,int w,int h){
        width=w;height=Math.max(1,h);aspect=w/(float)height;GLES20.glViewport(0,0,width,height);
        Matrix.perspectiveM(proj,0,57,aspect,.22f,360f);initReflection();initHDR();
    }
    // Preserve the open cabin route; only reject entry into deeper water.
    // If a spawn is already in water, allow movement toward shallower ground.
    private boolean walkingAllowed(float fromX,float fromZ,float toX,float toZ){
        if(!Cabin.walkable(toX,toZ,doorOpen))return false;
        if(Math.hypot(toX+31.39f,toZ-6.12f)<.42f)return false;
        float next=Terrain.surface(toX,toZ);
        return next>=WATER_LIMIT||next>Terrain.surface(fromX,fromZ);
    }
    // Match the cabin floor and porch footprint; outside, use the rendered terrain.
    private static int footSurface(float x,float z){
        float a=Math.abs(x+29f), b=z-2f;
        if((a<3.85f&&b>-2.82f&&b<5.2f)||(a<1.22f&&b>=5.2f&&b<6f))
            return Ambience.STEP_WOOD;
        float h=Terrain.surface(x,z);
        if(h<0)return Ambience.STEP_WATER;
        float slopeX=Terrain.surface(x+.3f,z)-Terrain.surface(x-.3f,z);
        float slopeZ=Terrain.surface(x,z+.3f)-Terrain.surface(x,z-.3f);
        float slope=(float)Math.hypot(slopeX,slopeZ)/.6f;
        if(h>30||(h>8&&slope>.85f)||Waterfall.ridge(x,z)>1.4f)return Ambience.STEP_STONE;
        if(Terrain.pathDistance(x,z)<.85f||Terrain.radius(x,z)<1.12f)return Ambience.STEP_EARTH;
        return Ambience.STEP_GRASS;
    }
    private boolean facing(float tx,float tz,float reach){
        float dx=tx-x,dz=tz-z,d=(float)Math.hypot(dx,dz);
        return d<=reach&&(d<.25f||(dx*Math.sin(yaw)-dz*Math.cos(yaw))/d>.35);
    }
    private int availableInteraction(){
        if(seated)return STAND;
        if(raised>3)return 0;
        if(facing(-29.05f,4.75f,1.8f)&&Math.abs(x+29f)<1.6f)return DOOR;
        if(z>5.35f&&facing(-31.39f,6.12f,1.25f))return PORCH_SEAT;
        if(z<3.5f&&z>1.55f&&x>-28.0f&&facing(-26.54f,2.10f,1.25f))return INSIDE_SEAT;
        return 0;
    }
    private void stand(){
        x=standX;z=standZ;seated=false;speedX=speedZ=walkBob=walkPhase=0;
    }
    private void useInteraction(int action){
        if(action==DOOR){doorTarget=doorTarget>.5f?0f:1f;doorTargetLabel=doorTarget>.5f?"Fechar porta":"Abrir porta";}
        else if(action==STAND)stand();
        else if(action==PORCH_SEAT||action==INSIDE_SEAT){
            standX=x;standZ=z;seated=true;speedX=speedZ=walkBob=walkPhase=0;
            x=action==PORCH_SEAT?-31.39f:-26.54f;
            z=action==PORCH_SEAT?6.12f:2.10f;
            yaw=(float)Math.PI;pitch=0;
        }
    }
    private void animateDoor(float dt){
        float next=doorOpen+Math.copySign(Math.min(Math.abs(doorTarget-doorOpen),dt*1.5f),doorTarget-doorOpen);
        if(next!=doorOpen&&raised<=3&&Cabin.doorBlocks(x,z,next)){
            doorTarget=doorOpen;doorTargetLabel=doorOpen>.5f?"Fechar porta":"Abrir porta";
            // Reverse to the nearest safe endpoint if the player blocks the sweep.
            doorTarget=next<doorOpen?1f:0f;doorTargetLabel=doorTarget>.5f?"Fechar porta":"Abrir porta";
        }else doorOpen=next;
    }
    private void camera(float dt){
        float dx,dy,forward,strafe;boolean spot,use;
        synchronized(this){dx=dragX;dy=dragY;spot=nextSpot;use=nextInteraction;forward=fwd;strafe=lat;dragX=dragY=0;nextSpot=nextInteraction=false;}
        if(spot){
            seated=false;
            preset=(preset+1)%5;
            switch(preset){
                case 1: x=-14;z=6;yaw=.76f;pitch=-.04f;raised=1.70f;break;
                case 2: x=-34;z=13;yaw=.43f;pitch=-.02f;raised=1.70f;break;
                case 3: x=-41;z=39;yaw=.59f;pitch=-.29f;raised=15;break;
                case 4: x=-6;z=-19;yaw=.785f;pitch=.055f;raised=5.5f;break;
                default: x=-26;z=29;yaw=.24f;pitch=-.105f;raised=1.70f;break;
            }
            speedX=speedZ=walkPhase=walkBob=0;rightFoot=false;
            eyeBase=y=Math.max(1.32f,Cabin.floorHeight(x,z)+raised);
            Log.i("ValeBruma","MIRANTE "+preset);
        }
        yaw=(yaw+dx*.0055f)%6.2831855f;pitch=Math.max(-1.18f,Math.min(1.04f,pitch-dy*.0051f));
        if(use&&!spot)useInteraction(availableInteraction());
        if(seated){forward=strafe=0;speedX=speedZ=0;}
        animateDoor(dt);
        float sy=(float)Math.sin(yaw),cy=(float)Math.cos(yaw);
        boolean spectator=raised>3;
        float norm=Math.max(1f,(float)Math.hypot(forward,strafe));
        float speed=spectator?SPECTATOR_SPEED:WALK_SPEED;
        if(!spectator&&Terrain.surface(x,z)<.08f)speed*=.62f;
        float input=(float)Math.hypot(forward,strafe);
        float blend=1f-(float)Math.exp(-dt*(input<.01f?12f:7f));
        speedX+=((forward*sy+strafe*cy)*speed/norm-speedX)*blend;
        speedZ+=((-forward*cy+strafe*sy)*speed/norm-speedZ)*blend;
        if(input<.01f&&Math.hypot(speedX,speedZ)<.015f)speedX=speedZ=0;
        float oldX=x,oldZ=z;
        // Sweep in short steps so a slow frame cannot jump through thin walls.
        int steps=Math.max(1,(int)Math.ceil(Math.hypot(speedX,speedZ)*dt/.08f));
        for(int step=0;step<steps;step++){
            float nx=Math.min(126,Math.max(-126,x+speedX*dt/steps));
            float nz=Math.min(126,Math.max(-126,z+speedZ*dt/steps));
            if(spectator||walkingAllowed(x,z,nx,z))x=nx;else speedX=0;
            if(spectator||walkingAllowed(x,z,x,nz))z=nz;else speedZ=0;
        }
        float distance=(float)Math.hypot(x-oldX,z-oldZ);
        // Drive the subtle head motion by actual distance, not by the joystick.
        float moving=spectator||dt<=0?0:Math.min(1f,distance/(dt*WALK_SPEED));
        if(!spectator){
            float phase=walkPhase+distance*9.0f;
            if(phase>=6.2831855f&&moving>.08f){
                rightFoot=!rightFoot;
                audio.footstep(footSurface(x,z),rightFoot?1f:-1f,.40f+.60f*moving);
            }
            walkPhase=phase%6.2831855f;
        }
        float targetBob=moving*.024f*(float)Math.sin(walkPhase);
        walkBob+=(targetBob-walkBob)*(1f-(float)Math.exp(-dt*14f));
        float ideal=Math.max(1.32f,Cabin.floorHeight(x,z)+(seated?1.20f:raised));
        eyeBase+=(ideal-eyeBase)*(1f-(float)Math.exp(-dt*5f));
        // Keep the camera above the floor even during a sudden uphill step.
        eyeBase=Math.max(ideal-.12f,eyeBase);
        interaction=availableInteraction();
        y=eyeBase+walkBob;
        float cp=(float)Math.cos(pitch),sp=(float)Math.sin(pitch);
        fx=sy*cp;fy=sp;fz=-cy*cp;rx=cy;rz=sy;ux=-sy*sp;uy=cp;uz=cy*sp;
        Matrix.setLookAtM(view,0,x,y,z,x+fx,y+fy,z+fz,0,1,0);Matrix.multiplyMM(vp,0,proj,0,view,0);
    }
    private void sky(boolean reflected){
        GLES20.glDisable(GLES20.GL_DEPTH_TEST);GLES20.glDepthMask(false);
        GLES20.glUseProgram(skyProg);GLES20.glBindBuffer(GLES20.GL_ARRAY_BUFFER,0);
        GLES20.glUniform3f(sLook,fx,reflected?-fy:fy,fz);GLES20.glUniform3f(sRight,rx,0,rz);GLES20.glUniform3f(sUp,ux,reflected?-uy:uy,uz);
        GLES20.glUniform2f(sScale,.543f*aspect,.543f);GLES20.glUniform1f(sTime,seconds);environment(skyEnv);
        GLES20.glEnableVertexAttribArray(sPos);GLES20.glVertexAttribPointer(sPos,2,GLES20.GL_FLOAT,false,0,skyVertices);
        GLES20.glDrawArrays(GLES20.GL_TRIANGLE_STRIP,0,4);GLES20.glDisableVertexAttribArray(sPos);
        GLES20.glEnable(GLES20.GL_DEPTH_TEST);GLES20.glDepthMask(true);
    }
    private void solids(float[] matrix,boolean reflected){
        GLES20.glUseProgram(worldProg);GLES20.glUniformMatrix4fv(wVP,1,false,matrix,0);GLES20.glUniformMatrix4fv(wLight,1,false,light,0);GLES20.glUniformMatrix4fv(wLightNear,1,false,lightNear,0);
        GLES20.glUniform3f(wEye,x,reflected?-y:y,z);GLES20.glUniform1f(wUseShadow,shadowReady?1:0);GLES20.glUniform1f(wClip,reflected?1:0);GLES20.glUniform1f(wHdr,hdrReady&&!reflected?1:0);environment(worldEnv);GLES20.glUniform1f(wHasIrradiance,irradiance==null?0f:1f);if(irradiance!=null){float blend=climate.rain;for(int i=0;i<6;i++){int p=i*3;GLES20.glUniform3f(wIrradiance[i],irradiance[p]*(1-blend)+irradiance[p+18]*blend,irradiance[p+1]*(1-blend)+irradiance[p+19]*blend,irradiance[p+2]*(1-blend)+irradiance[p+20]*blend);}}GLES20.glUniform1f(wClock,seconds);GLES20.glUniform1f(wWind,climate.wind);
        GLES20.glActiveTexture(GLES20.GL_TEXTURE0);GLES20.glBindTexture(GLES20.GL_TEXTURE_2D,detail);GLES20.glUniform1i(wTex,0);
        GLES20.glActiveTexture(GLES20.GL_TEXTURE1);GLES20.glBindTexture(GLES20.GL_TEXTURE_2D,shadow);GLES20.glUniform1i(wShadow,1);
        GLES20.glActiveTexture(GLES20.GL_TEXTURE3);GLES20.glBindTexture(GLES20.GL_TEXTURE_2D,objectTex);GLES20.glUniform1i(wObject,3);
        GLES20.glActiveTexture(GLES20.GL_TEXTURE4);GLES20.glBindTexture(GLES20.GL_TEXTURE_2D,normalTex);GLES20.glUniform1i(wNormal,4);GLES20.glActiveTexture(GLES20.GL_TEXTURE5);GLES20.glBindTexture(GLES20.GL_TEXTURE_2D,coniferTex);GLES20.glUniform1i(wConifer,5);GLES20.glActiveTexture(GLES20.GL_TEXTURE6);GLES20.glBindTexture(GLES20.GL_TEXTURE_2D,specularTex);GLES20.glUniform1i(wSpecular,6);GLES20.glUniform1f(wHasSpecular,specularTex!=0?1:0);GLES20.glActiveTexture(GLES20.GL_TEXTURE0);
        GLES20.glEnableVertexAttribArray(wPos);GLES20.glEnableVertexAttribArray(wCol);GLES20.glEnableVertexAttribArray(wFlex);
        for(int i=0;i<5;i++){
            GLES20.glUniform1f(wMat,i==3?1:i);GLES20.glBindBuffer(GLES20.GL_ARRAY_BUFFER,world[i]);
            GLES20.glVertexAttribPointer(wPos,3,GLES20.GL_FLOAT,false,28,0);GLES20.glVertexAttribPointer(wCol,3,GLES20.GL_FLOAT,false,28,12);
            GLES20.glVertexAttribPointer(wFlex,1,GLES20.GL_FLOAT,false,28,24);drawVisible(i,matrix,wPos,wCol,wFlex);
        }
        GLES20.glUniform1f(wMat,2);drawDoor(wPos,wCol,wFlex);
        // Same geometry in main and reflected passes; underwater fish are clipped in reflection.
        if(faunaCount>0){GLES20.glUniform1f(wMat,3);GLES20.glBindBuffer(GLES20.GL_ARRAY_BUFFER,faunaBuffer);
            GLES20.glVertexAttribPointer(wPos,3,GLES20.GL_FLOAT,false,28,0);GLES20.glVertexAttribPointer(wCol,3,GLES20.GL_FLOAT,false,28,12);GLES20.glVertexAttribPointer(wFlex,1,GLES20.GL_FLOAT,false,28,24);GLES20.glDrawArrays(GLES20.GL_TRIANGLES,0,faunaCount);}
        GLES20.glDisableVertexAttribArray(wFlex);GLES20.glDisableVertexAttribArray(wPos);GLES20.glDisableVertexAttribArray(wCol);
        GLES20.glBindBuffer(GLES20.GL_ARRAY_BUFFER,0);GLES20.glActiveTexture(GLES20.GL_TEXTURE0);
    }
    @Override public void onDrawFrame(GL10 gl){
        long n=System.nanoTime();float dt=last==0||resumed?1f/60:Math.min(.095f,(n-last)*1e-9f);resumed=false;last=n;seconds+=dt;
        camera(dt);climate.update(seconds,climatePreset);audio.environment(climate.rain,climate.daylight,climate.wind,x,z);
        fauna.update(seconds,climate.daylight,climate.rain);FloatBuffer animals=fauna.geometry(x,z);faunaCount=animals.remaining()/7;
        GLES20.glBindBuffer(GLES20.GL_ARRAY_BUFFER,faunaBuffer);GLES20.glBufferData(GLES20.GL_ARRAY_BUFFER,faunaCount*28,animals,GLES20.GL_DYNAMIC_DRAW);GLES20.glBindBuffer(GLES20.GL_ARRAY_BUFFER,0);
        uploadDoor();updateShadow();boolean reflected=reflectLake();
        GLES20.glBindFramebuffer(GLES20.GL_FRAMEBUFFER,hdrReady?hdrFB:0);GLES20.glViewport(0,0,hdrReady?hdrW:width,hdrReady?hdrH:height);GLES20.glClear(GLES20.GL_DEPTH_BUFFER_BIT);
        sky(false);solids(vp,false);water.render(vp,x,y,z,seconds,climate,reflectionTex,reflected);rain();if(hdrReady)presentHDR();
        if(frames++==0)Log.i("ValeBruma","QUADRO_3D glError="+GLES20.glGetError());
    }
}
