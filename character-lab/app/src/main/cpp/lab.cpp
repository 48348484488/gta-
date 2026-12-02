#include <jni.h>
#include <GLES/gl.h>
#include <android/log.h>
#include <chrono>
#include "worldrig.hpp"
#include "posture.hpp"
#include "labmotion.hpp"
#include "labmodular.hpp"
#include "labjointed.hpp"
namespace {
using V=camera3d::V;
using skeleton::Pose;
constexpr float pi=camera3d::pi;
int W=1,H=1,mode=0,debug=0,scene=0,anim=0;
float yaw=pi,heading=pi/2,dist=110,speed=1,t=0;
bool playing=true,shadowOn=true,logged=false,keyframed=true,modular=false,jointedOn=true;
std::vector<GLuint> tex;
auto last=std::chrono::steady_clock::now();
void color(float r,float g,float b,float a=1){glColor4f(r,g,b,a);}
void quad(V a,V b,V c,V d){GLfloat v[]={a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z,d.x,d.y,d.z};glVertexPointer(3,GL_FLOAT,0,v);glDrawArrays(GL_TRIANGLE_FAN,0,4);}
void line(V a,V b){GLfloat v[]={a.x,a.y,a.z,b.x,b.y,b.z};glVertexPointer(3,GL_FLOAT,0,v);glDrawArrays(GL_LINES,0,2);}
void block(float x,float y,float w,float h,float z){
 color(.66f,.69f,.70f);quad({x,y,0},{x+w,y,0},{x+w,y,z},{x,y,z});
 color(.46f,.51f,.54f);quad({x+w,y,0},{x+w,y+h,0},{x+w,y+h,z},{x+w,y,z});
 color(.56f,.60f,.63f);quad({x+w,y+h,0},{x,y+h,0},{x,y+h,z},{x+w,y+h,z});
 color(.42f,.48f,.52f);quad({x,y+h,0},{x,y,0},{x,y,z},{x,y+h,z});
 color(.82f,.84f,.83f);quad({x,y,z},{x+w,y,z},{x+w,y+h,z},{x,y+h,z});
}
float duration(){return anim==1?1.10f:anim==2?.72f:anim==3?.96f:anim==4?1.4f:anim==5?1.25f:anim==6?.85f:anim==7?1.5f:2.f;}
Pose pose(bool improved){
 if(improved&&(anim==1||anim==2||anim==4||anim==7)){auto g=anim==2?labmotion::Gait::Run:anim==4?labmotion::Gait::Crouch:labmotion::Gait::Walk;return labmotion::sample(g,t/duration(),anim==7);}
 float u=t/duration();bool armed=anim>=5;
 float movement=anim==1?175:anim==2?245:anim==4?91:anim==7?175:0;
 float reload=anim==6?u:-1;
 auto p=articulated::pose(0,movement,armed,0,t,anim==5?std::exp(-u*12):0,reload,u*2*pi,armed?1:0);
 articulated::refinePose(p,armed?1:0,reload);
 posture::State st;if(anim==3)st.elapsed=u*posture::State::total;if(anim==4){st.crouchTarget=true;st.crouch=1;}posture::apply(p,st,armed);return p;
}
void surface(const worldrig::Surface& s){
 if(s.tex<0||s.tex>=int(tex.size())||!tex[s.tex])return;
 auto m=original::textures[s.tex];GLfloat v[75],uv[50];
 for(int i=0;i<25;i++){auto p=s.vertices[i];v[i*3]=p.p.x;v[i*3+1]=p.p.y;v[i*3+2]=p.p.z;uv[i*2]=p.u*float(m.w)/m.tw;uv[i*2+1]=p.v*float(m.h)/m.th;}
 color(s.light,s.light,s.light);glBindTexture(GL_TEXTURE_2D,tex[s.tex]);glEnable(GL_TEXTURE_2D);glEnableClientState(GL_TEXTURE_COORD_ARRAY);glVertexPointer(3,GL_FLOAT,0,v);glTexCoordPointer(2,GL_FLOAT,0,uv);
 glDrawElements(GL_TRIANGLES,GLsizei(worldrig::indices.size()),GL_UNSIGNED_SHORT,worldrig::indices.data());glDisableClientState(GL_TEXTURE_COORD_ARRAY);glDisable(GL_TEXTURE_2D);
}
void texQuad(int id,const std::array<V,4>& v){
 if(id<0||id>=int(tex.size())||!tex[id])return;
 auto m=original::textures[id];float u=float(m.w)/m.tw,k=float(m.h)/m.th;GLfloat uv[]={0,0,u,0,u,k,0,k};glEnable(GL_TEXTURE_2D);glEnableClientState(GL_TEXTURE_COORD_ARRAY);glBindTexture(GL_TEXTURE_2D,tex[id]);glTexCoordPointer(2,GL_FLOAT,0,uv);quad(v[0],v[1],v[2],v[3]);glDisableClientState(GL_TEXTURE_COORD_ARRAY);glDisable(GL_TEXTURE_2D);
}
void render(const Pose& p,int variant,int x,int w,bool newArt,int jointed=-1){
 bool smooth=jointed<0?jointedOn:jointed!=0;
 glViewport(x,0,w,H);camera3d::Camera c;c.configure(0,0,yaw,dist,float(w)/H);
 float n=c.nearZ,top=n*c.tanHalf,r=top*c.aspect;glMatrixMode(GL_PROJECTION);glLoadIdentity();glFrustumf(-r,r,-top,top,n,c.farZ);
 glMatrixMode(GL_MODELVIEW);auto m=c.matrix();glLoadMatrixf(m.data());glEnable(GL_DEPTH_TEST);glDepthMask(GL_TRUE);glDepthFunc(GL_LEQUAL);
 color(.78f,.79f,.76f);quad({-300,-300,0},{300,-300,0},{300,300,0},{-300,300,0});
 color(.66f,.68f,.66f);glLineWidth(1);
 for(int k=-200;k<=200;k+=10){line({float(k),-200,.03f},{float(k),200,.03f});line({-200,float(k),.03f},{200,float(k),.03f});}
 if(scene){block(-50,35,100,10,24);block(-46,-26,19,25,10);block(30,-45,20,18,16);}
 if(shadowOn){glDepthMask(GL_FALSE);glEnable(GL_BLEND);glBlendFunc(GL_SRC_ALPHA,GL_ONE_MINUS_SRC_ALPHA);color(.16f,.21f,.25f,.52f);auto q=worldrig::shadow(p,heading,.6f);std::vector<GLfloat> sv;sv.reserve(q.size()*18);
 for(auto a:q)sv.insert(sv.end(),{a.l,a.y0,.12f,a.r,a.y0,.12f,a.r,a.y1,.12f,a.l,a.y0,.12f,a.r,a.y1,.12f,a.l,a.y1,.12f});
 if(!sv.empty()){glVertexPointer(3,GL_FLOAT,0,sv.data());glDrawArrays(GL_TRIANGLES,0,GLsizei(sv.size()/3));}glDisable(GL_BLEND);}
 glDepthMask(GL_FALSE);glEnable(GL_ALPHA_TEST);glAlphaFunc(GL_GREATER,.5f);float rel=heading-yaw;rigvisual::Direction d;int sector=d.choose(rel);bool armed=anim>=5;
 auto getSurfaces=[&](){return newArt?labmodular::surfaces(p,0,0,heading,armed,c,1,.6f):smooth?labjointed::surfaces(p,0,0,heading,armed,sector,c,1,.6f):worldrig::surfaces(p,0,0,heading,armed,sector,c,1,.6f);};
 if(variant==0){auto surfaces=getSurfaces();for(auto& s:surfaces)surface(s);}
 else if(variant==1){for(auto s:articulated::cards(p,rel,armed,sector,1,.6f)){std::array<V,4> v{};for(int k=0;k<4;k++)v[k]=V{0,0,1}+c.right*(s.corners[k].x*camera3d::characterScale)+c.up*(-s.corners[k].y*camera3d::characterScale);color(s.light,s.light,s.light);texQuad(s.tex,v);}}
 else{std::string name="ref";name+=rigvisual::textureDirection(sector);auto a=articulated::part(name);if(a){float s=42.f/a->h;V right=c.right*rigvisual::textureFlip(sector),up{0,0,1};auto pt=[&](float u,float v){return V{0,0,.25f}+right*((u-a->px)*s)+up*((a->h-v)*s);};color(1,1,1);texQuad(a->tex,{pt(0,0),pt(a->w,0),pt(a->w,a->h),pt(0,a->h)});}}
 glDisable(GL_ALPHA_TEST);glDisable(GL_DEPTH_TEST);glDepthMask(GL_TRUE);
 if(debug&&variant!=2){auto j=[&](int i){return worldrig::joint(p.j[i],0,0,heading);};
 if(debug==1||debug==2){color(.08f,.78f,.85f);glLineWidth(2.5f);for(auto b:skeleton::bones)line(j(b.a),j(b.b));}
 if(debug==1||debug==3){color(1,.52f,.09f);GLfloat pts[48];for(int i=0;i<16;i++){auto a=j(i);pts[3*i]=a.x;pts[3*i+1]=a.y;pts[3*i+2]=a.z;}glPointSize(6);glVertexPointer(3,GL_FLOAT,0,pts);glDrawArrays(GL_POINTS,0,16);}
 if(debug==4){glLineWidth(1.5f);color(.95f,.37f,.14f);for(auto& s:getSurfaces())for(int i=0;i<5;i++)for(int k=0;k<4;k++){line(s.vertices[i*5+k].p,s.vertices[i*5+k+1].p);line(s.vertices[k*5+i].p,s.vertices[(k+1)*5+i].p);}}}
}
}
extern "C" JNIEXPORT void JNICALL Java_com_urbanpixel_characterlab_MainActivity_init(JNIEnv* e,jclass,jintArray ids){std::vector<jint> v(e->GetArrayLength(ids));e->GetIntArrayRegion(ids,0,v.size(),v.data());tex.assign(v.begin(),v.end());int missing=0;for(auto id:tex)if(!id)missing++;glEnableClientState(GL_VERTEX_ARRAY);glClearColor(.53f,.61f,.65f,1);logged=false;last=std::chrono::steady_clock::now();__android_log_print(ANDROID_LOG_INFO,"LAB","LAB_TEXTURES %zu missing=%d",tex.size(),missing);}
extern "C" JNIEXPORT void JNICALL Java_com_urbanpixel_characterlab_MainActivity_size(JNIEnv*,jclass,jint w,jint h){W=std::max(1,int(w));H=std::max(1,int(h));}
extern "C" JNIEXPORT void JNICALL Java_com_urbanpixel_characterlab_MainActivity_control(JNIEnv*,jclass,jint key,jfloat val){switch(key){case 0:anim=std::clamp(int(val),0,7);t=0;break;case 1:playing=val!=0;break;case 2:t=std::fmod(std::max(0.f,val),duration());break;case 3:yaw=val*pi/180;break;case 4:dist=std::clamp(float(val),85.f,210.f);break;case 5:debug=std::clamp(int(val),0,4);break;case 6:mode=std::clamp(int(val),0,6);break;case 7:speed=std::clamp(float(val),.25f,2.f);break;case 8:scene=val!=0;break;case 9:shadowOn=val!=0;break;case 10:t=std::clamp(t+val/30,0.f,duration()-.00001f);playing=false;break;case 11:heading=val*pi/180;break;case 12:keyframed=val!=0;break;case 13:modular=val!=0;break;case 14:jointedOn=val!=0;break;}logged=false;}
extern "C" JNIEXPORT void JNICALL Java_com_urbanpixel_characterlab_MainActivity_draw(JNIEnv*,jclass){auto now=std::chrono::steady_clock::now();float dt=std::chrono::duration<float>(now-last).count();last=now;if(playing)t=std::fmod(t+std::clamp(dt,0.f,.05f)*speed,duration());glDepthMask(GL_TRUE);glClear(GL_COLOR_BUFFER_BIT|GL_DEPTH_BUFFER_BIT);auto p=pose(keyframed);if(mode==3){render(p,1,0,W/2,false,0);render(p,0,W/2,W-W/2,false,0);}else if(mode==4){render(pose(false),0,0,W/2,modular);render(pose(true),0,W/2,W-W/2,modular);}else if(mode==5){render(p,0,0,W/2,false,0);render(p,0,W/2,W-W/2,true,0);}else if(mode==6){render(p,0,0,W/2,false,0);render(p,0,W/2,W-W/2,false,1);}else render(p,mode,0,W,modular);if(!logged&&tex.size()==176&&std::all_of(tex.begin(),tex.end(),[](auto a){return a!=0;})){__android_log_print(ANDROID_LOG_INFO,"LAB","LAB_RENDER anim=%d view=%d debug=%d yaw=%.0f t=%.3f motion=%s art=%s sector8=%d",anim,mode,debug,yaw*180/pi,t,keyframed?"keyframe":"legacy",modular?"modular-v3":"baseline",labmodular::direction(heading-yaw));logged=true;}}
extern "C" JNIEXPORT jfloat JNICALL Java_com_urbanpixel_characterlab_MainActivity_time(JNIEnv*,jclass){return t;}
extern "C" JNIEXPORT jfloat JNICALL Java_com_urbanpixel_characterlab_MainActivity_length(JNIEnv*,jclass){return duration();}
