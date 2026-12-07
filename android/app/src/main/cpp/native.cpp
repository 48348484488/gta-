#include <jni.h>
#include <GLES/gl.h>
#include <chrono>
#include <cstdio>
#include <vector>
#include <string>
#include <algorithm>
#include <unordered_map>
#include <array>
#include <cstdlib>
#include <cstring>
#include "gameplay.hpp"
#include "menu.hpp"
#include "traffic_visual.hpp"
#include "skeleton.hpp"
#include "articulated.hpp"
#include "animation_clock.hpp"
#include "lighting.hpp"
#include "camera3d.hpp"
#include "market3d.hpp"
#include "building3d.hpp"
#include "building_light.hpp"
#include "architecture.hpp"
#include "urban3d.hpp"
#include "road3d.hpp"
#include "npc3d.hpp"
#include "vehicle3d.hpp"
#include "vehicle_audio.hpp"
#include "adrian_mesh.hpp"
#include "adrian_ragdoll.hpp"
#include <android/asset_manager.h>
#include <android/asset_manager_jni.h>
#include <android/log.h>
namespace {
port::Game game;const port::TrafficGeometry trafficArt;port::Input input;port::FixedClock sim;int W=1,H=1;bool started=false;port::Menu menu;float tour=0;float zoom=1.48f,viewX=0,viewY=0,viewW=1,viewH=1,fps=0,perfTime=0;int perfFrames=0,totalFrames=0;bool showMap=true,showRig=false,articulatedMode=true,rigLogged=false,firePending=false;float telemetryTime=0;int reportedAmmo=-1;skeleton::Ragdoll ragdoll;animation::Clock animClock;rigvisual::Direction rigDirection;camera3d::Camera followCam;camera3d::Follow followState;bool perspectiveMode=true,perspectiveActive=false,cameraLogged=false;float cameraYaw=camera3d::pi;std::vector<GLuint> tex;auto last=std::chrono::steady_clock::now();
void color(float r,float g,float b,float a=1){glColor4f(r,g,b,a);}
void quad(float x,float y,float w,float h,int t=-1,bool flip=false){
 GLfloat v[]={x,y,x+w,y,x+w,y+h,x,y+h};glVertexPointer(2,GL_FLOAT,0,v);
 if(t>=0&&t<int(tex.size())&&tex[t]){auto m=original::textures[t];float u=float(m.w)/m.tw,k=float(m.h)/m.th;GLfloat uv[]={flip?u:0,0,flip?0:u,0,flip?0:u,k,flip?u:0,k};
 glEnable(GL_TEXTURE_2D);glBindTexture(GL_TEXTURE_2D,tex[t]);glEnableClientState(GL_TEXTURE_COORD_ARRAY);glTexCoordPointer(2,GL_FLOAT,0,uv);glDrawArrays(GL_TRIANGLE_FAN,0,4);glDisableClientState(GL_TEXTURE_COORD_ARRAY);glDisable(GL_TEXTURE_2D);}
 else if(t==-1)glDrawArrays(GL_TRIANGLE_FAN,0,4);
}
using AnimTable=std::array<std::vector<int>,12>;
const auto& animCache(){static const auto cache=[](){std::unordered_map<std::string,AnimTable> m;for(auto f:original::animations)m[f.key][f.d*4+f.s].push_back(f.tex);return m;}();return cache;}
int anim(const char* key,float angle,int state,float phase){
 float x=std::cos(angle),y=std::sin(angle);int dir=std::abs(y)>std::abs(x)*1.15f?(y<0?1:0):2;
 const auto& cache=animCache();auto it=cache.find(key);static const std::vector<int> empty;const auto& list=it==cache.end()?empty:it->second[dir*4+state];
 if(list.empty()&&state!=0)return anim(key,angle,0,phase);if(list.empty()&&!port::eq(key,"player"))return anim("player",angle,state,phase);
 return list.empty()?-2:list[int(std::abs(phase))%list.size()];
}
void line(float x,float y,float a,float b){GLfloat v[]={x,y,a,b};glVertexPointer(2,GL_FLOAT,0,v);glDrawArrays(GL_LINES,0,2);}
void disk(float x,float y,float rx,float ry){GLfloat v[68];v[0]=x;v[1]=y;for(int i=0;i<=32;i++){float a=i*2*port::pi/32;v[2+i*2]=x+rx*std::cos(a);v[3+i*2]=y+ry*std::sin(a);}glVertexPointer(2,GL_FLOAT,0,v);glDrawArrays(GL_TRIANGLE_FAN,0,34);}
void ring(float x,float y,float rx,float ry){GLfloat v[64];for(int i=0;i<32;i++){float a=i*2*port::pi/32;v[i*2]=x+rx*std::cos(a);v[i*2+1]=y+ry*std::sin(a);}glVertexPointer(2,GL_FLOAT,0,v);glDrawArrays(GL_LINE_LOOP,0,32);}
int flashArt(const char* key){static const auto cache=[](){std::unordered_map<std::string,int> m;for(auto a:original::flashArt)m[a.key]=a.tex;return m;}();auto i=cache.find(key);return i==cache.end()?-1:i->second;}
void actor(const char* key,float x,float y,float angle,int state,float phase,bool dead=false,float opacity=1,float hit=0,const char* kind=""){
 color(opacity,opacity,opacity,opacity);if(!dead)quad(x-12,y+11,24,10,original::shadow);glPushMatrix();glTranslatef(x,y,0);
 if(dead){glRotatef(90,0,0,1);quad(-12,11,24,10,original::shadow);}
 int tx=hit>0?flashArt(key):-1;if(tx<0)tx=anim(key,angle,state,phase);
 quad(-25,-34,50,50,tx,std::cos(angle)<0&&std::abs(std::cos(angle))>=std::abs(std::sin(angle))/1.15f);
 glPopMatrix();
 if(!dead&&port::eq(key,"player")){color(.13f,.82f,.93f);glLineWidth(2);ring(x,y+16,15,7);}
}
bool drawArticulated(const skeleton::Pose& p,float x,float y,float heading,bool armed,float hit){
 float daylight=1.f-port::night(game.clock),sunAngle=(port::dayHour(game.clock)-6.f)*rigvisual::pi/12.f;
 auto cards=articulated::cards(p,heading,armed,rigDirection.choose(heading),daylight,sunAngle);if(cards.size()!=(armed?16u:15u))return false;
 for(auto&c:cards)if(c.tex<0||c.tex>=int(tex.size())||!tex[c.tex])return false;
 auto shadow=articulated::meshShadow(p,heading);if(!shadow.empty()){std::vector<GLfloat> v;v.reserve(shadow.size()*12);for(auto q:shadow){float l=x+q.l*camera3d::characterScale,r=x+q.r*camera3d::characterScale,t=y+12+q.y0*camera3d::characterScale,b=y+12+q.y1*camera3d::characterScale;v.insert(v.end(),{l,t,r,t,r,b,l,t,r,b,l,b});}color(0,0,0,.23f);glVertexPointer(2,GL_FLOAT,0,v.data());glDrawArrays(GL_TRIANGLES,0,GLsizei(v.size()/2));}
 glEnable(GL_TEXTURE_2D);glEnableClientState(GL_TEXTURE_COORD_ARRAY);color(1,hit>0?.65f:1,hit>0?.65f:1);
 for(auto&c:cards){color(c.light,c.light*(hit>0?.65f:1.f),c.light*(hit>0?.65f:1.f));auto m=original::textures[c.tex];float u=float(m.w)/m.tw,k=float(m.h)/m.th;GLfloat uv[]={0,0,u,0,u,k,0,k},v[8];for(int i=0;i<4;i++){v[i*2]=x+c.corners[i].x*camera3d::characterScale;v[i*2+1]=y+16+c.corners[i].y*camera3d::characterScale;}
  glBindTexture(GL_TEXTURE_2D,tex[c.tex]);glTexCoordPointer(2,GL_FLOAT,0,uv);glVertexPointer(2,GL_FLOAT,0,v);glDrawArrays(GL_TRIANGLE_FAN,0,4);}
 glDisableClientState(GL_TEXTURE_COORD_ARRAY);glDisable(GL_TEXTURE_2D);color(.13f,.82f,.93f);glLineWidth(2);ring(x,y+16,15,7);
 if(!rigLogged){rigLogged=true;__android_log_print(ANDROID_LOG_INFO,"GTA","ARTICULATED_RENDER cards=%zu joints=16 shadow_triangles=%d rig=%s",cards.size(),skinproxy::triangles,original::rigIdentity);}return true;
}
void rigOverlay(const skeleton::Pose& p,float x,float y,float heading){
 articulated::View view(heading);
 auto project=[&](skeleton::V v){auto q=view.project(v);return std::array<float,2>{x+q.x,y+16+q.y};};
 std::vector<GLfloat> vertices;vertices.reserve(skinproxy::triangles*6);
 skinproxy::mesh(p,[&](skeleton::V a,skeleton::V b,skeleton::V c){for(auto v:{a,b,c}){auto q=project(v);vertices.push_back(q[0]);vertices.push_back(q[1]);}});
 color(.05f,.12f,.14f,.20f);glVertexPointer(2,GL_FLOAT,0,vertices.data());glDrawArrays(GL_TRIANGLES,0,GLsizei(vertices.size()/2));
 glLineWidth(2);color(.20f,.85f,.92f,1);
 for(auto b:skeleton::bones){auto a=project(p.j[b.a]),z=project(p.j[b.b]);line(a[0],a[1],z[0],z[1]);}
 for(auto f:skinproxy::frames(p)){
  auto o=project(f.origin);
  auto axis=[&](skeleton::V v,float r,float g,float b){auto q=project(f.origin+v*.10f);color(r,g,b);line(o[0],o[1],q[0],q[1]);};
  axis(f.x,1,.2f,.2f);axis(f.y,.2f,1,.2f);axis(f.z,.2f,.4f,1);
 }
 color(1,.83f,.2f);for(auto q:p.j){auto v=project(q);quad(v[0]-1.5f,v[1]-1.5f,3,3);}
}
// Experimental outdoor perspective renderer. Original map collision remains authoritative.
using WorldV=camera3d::V;
void worldQuad(const std::array<WorldV,4>& p,int t=-1,bool flip=false){
 GLfloat vertices[12];for(int i=0;i<4;i++){vertices[i*3]=p[i].x;vertices[i*3+1]=p[i].y;vertices[i*3+2]=p[i].z;}glVertexPointer(3,GL_FLOAT,0,vertices);
 if(t>=0&&t<int(tex.size())&&tex[t]){auto m=original::textures[t];float u=float(m.w)/m.tw,v=float(m.h)/m.th;GLfloat uv[]={flip?u:0,0,flip?0:u,0,flip?0:u,v,flip?u:0,v};glEnable(GL_TEXTURE_2D);glEnableClientState(GL_TEXTURE_COORD_ARRAY);glBindTexture(GL_TEXTURE_2D,tex[t]);glTexCoordPointer(2,GL_FLOAT,0,uv);glDrawArrays(GL_TRIANGLE_FAN,0,4);glDisableClientState(GL_TEXTURE_COORD_ARRAY);glDisable(GL_TEXTURE_2D);}
 else if(t==-1)glDrawArrays(GL_TRIANGLE_FAN,0,4);
}
void floor3(float x,float y,float w,float h,float z,int t=-1){worldQuad({WorldV{x,y,z},{x+w,y,z},{x+w,y+h,z},{x,y+h,z}},t);}
void upright3(float x,float y,float w,float h,int t,bool flip=false,float z=0){
 WorldV base{x,y,z},half=followCam.right*(w*.5f),up{0,0,h};
 worldQuad({base-half+up,base+half+up,base+half,base-half},t,flip);
}
void box3(float x,float y,float w,float h,float z,int roof){
 color(.27f,.31f,.35f);worldQuad({WorldV{x,y,z},{x+w,y,z},{x+w,y,0},{x,y,0}});
 color(.37f,.40f,.42f);worldQuad({WorldV{x+w,y,z},{x+w,y+h,z},{x+w,y+h,0},{x+w,y,0}});
 color(.43f,.44f,.43f);worldQuad({WorldV{x+w,y+h,z},{x,y+h,z},{x,y+h,0},{x+w,y+h,0}});
 color(.32f,.35f,.38f);worldQuad({WorldV{x,y+h,z},{x,y,z},{x,y,0},{x,y+h,0}});
 color(1,1,1);floor3(x,y,w,h,z,roof);
}
// Market world geometry, cached as opaque vertex batches. Doors use two tiny moving batches.
struct MarketVertex {GLfloat x,y,z,r,g,b,a;};
using MarketMesh=std::vector<MarketVertex>;
void appendMarketBox(MarketMesh& v,market3d::Box box){
 using M=market3d::Material;
 std::array<float,3> rgb{.67f,.67f,.61f};
 switch(box.material){
 case M::Trim:rgb={.10f,.42f,.29f};break;
 case M::Glass:rgb={.32f,.55f,.58f};break;
 case M::Door:rgb={.26f,.43f,.46f};break;
 case M::Roof:rgb={.43f,.45f,.45f};break;
 case M::Floor:rgb={.72f,.72f,.68f};break;
 case M::Tile:rgb={.64f,.65f,.61f};break;
 case M::Shelf:rgb={.83f,.83f,.79f};break;
 case M::Metal:rgb={.52f,.57f,.57f};break;
 case M::Dark:rgb={.14f,.16f,.16f};break;
 case M::Red:rgb={.74f,.16f,.13f};break;
 case M::Yellow:rgb={.88f,.70f,.18f};break;
 case M::Green:rgb={.34f,.60f,.21f};break;
 case M::Blue:rgb={.18f,.38f,.74f};break;
 case M::Stock:rgb={.86f,.78f,.64f};break;
 default:break;
 }
 float x=box.x,y=box.y,z=box.z,X=x+box.w,Y=y+box.d,Z=z+box.h;
 std::array<WorldV,8> p={WorldV{x,y,z},{X,y,z},{X,Y,z},{x,Y,z},{x,y,Z},{X,y,Z},{X,Y,Z},{x,Y,Z}};
 const int faces[5][4]={{0,1,5,4},{1,2,6,5},{2,3,7,6},{3,0,4,7},{4,5,6,7}};
 const float light[]={.8f,.9f,1.f,.83f,1.f};
 for(int i=0;i<5;i++)for(int k:{0,1,2,0,2,3}){auto q=p[faces[i][k]];v.push_back({q.x,q.y,q.z,rgb[0]*light[i],rgb[1]*light[i],rgb[2]*light[i],1});}
}
void drawMarketMesh(const MarketMesh& v){
 if(v.empty())return;
 glEnableClientState(GL_COLOR_ARRAY);
 glVertexPointer(3,GL_FLOAT,sizeof(MarketVertex),&v[0].x);
 glColorPointer(4,GL_FLOAT,sizeof(MarketVertex),&v[0].r);
 glDrawArrays(GL_TRIANGLES,0,GLsizei(v.size()));glDisableClientState(GL_COLOR_ARRAY);
}
// Original Dot product packaging atlas: one textured batch, not one draw per product.
void drawMarketLabels(){
 int id=original::marketBrandTexture;
 if(id<0||id>=int(tex.size())||!tex[id])return;
 struct V {GLfloat x,y,z,u,v;};
 static const auto labels=[](){
  std::vector<V> v;
  market3d::productLabels([&](market3d::Label q){
   // Dot's WebGL uses flipped image Y; Android's bitmap upload uses top-left UV.
   float u0=(q.product%8)/8.f+.003f,u1=(q.product%8)/8.f+.122f;
   float v0=(4+q.product/8)/8.f+.003f,v1=(4+q.product/8)/8.f+.122f;
   float y0=q.y,y1=q.y+q.w;
   if(q.facing<0)std::swap(y0,y1);
   V a{q.x,y0,q.z+q.h,u0,v0},b{q.x,y1,q.z+q.h,u1,v0},
     c{q.x,y1,q.z,u1,v1},d{q.x,y0,q.z,u0,v1};
   v.insert(v.end(),{a,b,c,a,c,d});
  });
  return v;
 }();
 auto m=original::textures[id];
 glMatrixMode(GL_TEXTURE);glPushMatrix();glLoadIdentity();
 glScalef(float(m.w)/m.tw,float(m.h)/m.th,1);
 glMatrixMode(GL_MODELVIEW);
 color(.92f,.92f,.92f);
 glEnable(GL_TEXTURE_2D);glBindTexture(GL_TEXTURE_2D,tex[id]);
 glEnableClientState(GL_TEXTURE_COORD_ARRAY);
 glVertexPointer(3,GL_FLOAT,sizeof(V),&labels[0].x);
 glTexCoordPointer(2,GL_FLOAT,sizeof(V),&labels[0].u);
 glDrawArrays(GL_TRIANGLES,0,GLsizei(labels.size()));
 glDisableClientState(GL_TEXTURE_COORD_ARRAY);glDisable(GL_TEXTURE_2D);
 glMatrixMode(GL_TEXTURE);glPopMatrix();glMatrixMode(GL_MODELVIEW);
 color(1,1,1);
}
int marketIndex(){static const int id=[](){for(int i=0;i<int(sizeof(original::buildings)/sizeof(original::buildings[0]));++i)if(port::eq(original::buildings[i].id,"shop-0c"))return i;return -1;}();return id;}
bool marketInteriorActive(){
 int id=marketIndex();if(id<0||game.inCar>=0)return false;auto b=original::buildings[id];
 return game.x>=b.x&&game.x<=b.x+b.w&&game.y>=b.y&&game.y<=b.y+b.h;
}
float marketOpening=0;
void updateMarketDoor(float dt){
 int id=marketIndex();if(id<0)return;auto b=original::buildings[id];
 bool near=game.inCar<0&&std::abs(game.x-b.x-b.w*.5f)<32&&std::abs(game.y-b.y-b.h)<72;
 bool opens=near&&(port::buildingOpen(id,port::dayHour(game.clock))||marketInteriorActive());
 marketOpening=std::clamp(marketOpening+(opens?1.f:-1.f)*std::clamp(dt,0.f,.1f)*6.f,0.f,1.f);
}
void marketExterior3(const original::Building& b){
 static const auto shell=[](){MarketMesh v;market3d::exterior([&](auto box){appendMarketBox(v,box);},false,false);return v;}();
 static const auto roof=[](){MarketMesh v;appendMarketBox(v,{-455,-525,270,910,1050,4,market3d::Material::Roof});return v;}();
 static const auto contents=[](){MarketMesh v;market3d::interior([&](auto box){appendMarketBox(v,box);});return v;}();
 static const auto doors=[](){std::array<MarketMesh,2> v;int i=0;market3d::slidingDoors(0,[&](auto box){appendMarketBox(v[i++],box);});return v;}();
 market3d::Transform t{b.x,b.y,b.w,b.h};
 bool inside=marketInteriorActive();
 glPushMatrix();glTranslatef(t.px(0),t.py(0),0);glScalef(t.sx(),t.sy(),t.scale());
 drawMarketMesh(shell);
 // Roof cutaway is restricted to the market player, not global city state.
 if(!inside)drawMarketMesh(roof);
 if(inside){drawMarketMesh(contents);drawMarketLabels();}
 for(int i=0;i<2;++i){glPushMatrix();glTranslatef((i?89.f:-89.f)*marketOpening,0,0);drawMarketMesh(doors[i]);glPopMatrix();}
 glPopMatrix();color(1,1,1);
}
// Cached building geometry from the authoritative exported floor plans.
struct ArchitectureVertex {float x,y,z,r,g,b,a,u,v;};
using ArchitectureMesh=std::vector<ArchitectureVertex>;
using ArchitectureBatches=std::array<ArchitectureMesh,9>;
std::array<float,3> architectureColor(const char* hex){
 if(!hex||hex[0]!='#'||std::strlen(hex)!=7)return {.65f,.65f,.65f};
 unsigned c=unsigned(std::strtoul(hex+1,nullptr,16));
 return {float((c>>16)&255)/255,float((c>>8)&255)/255,float(c&255)/255};
}
int wallTexture(std::string_view material){return material=="brick"?0:material=="steel"?3:material=="marble"?2:1;}
int floorTexture(std::string_view floor){return floor=="wood"?4:floor=="garage"?3:floor=="brick"?0:5;}
void texturedArchitecture(ArchitectureMesh& dst,const MarketMesh& source,std::size_t start=0){
 for(std::size_t i=start;i+2<source.size();i+=3){
  const auto& a=source[i];const auto& b=source[i+1];const auto& c=source[i+2];
  float nx=(b.y-a.y)*(c.z-a.z)-(b.z-a.z)*(c.y-a.y),ny=(b.z-a.z)*(c.x-a.x)-(b.x-a.x)*(c.z-a.z),nz=(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
  bool flat=std::abs(nz)>=std::max(std::abs(nx),std::abs(ny));
  for(auto p:{a,b,c})dst.push_back({p.x,p.y,p.z,p.r,p.g,p.b,p.a,(flat||std::abs(ny)>=std::abs(nx)?p.x:p.y)/48.f,(flat?p.y:-p.z)/48.f});
 }
}
void drawArchitecture(const ArchitectureBatches& batches){
 glEnableClientState(GL_COLOR_ARRAY);glEnableClientState(GL_TEXTURE_COORD_ARRAY);glEnable(GL_TEXTURE_2D);
 for(unsigned i=0;i<batches.size();++i){auto& v=batches[i];int id=original::architectureTextures[i];if(v.empty()||id<0||id>=int(tex.size())||!tex[id])continue;
  glBindTexture(GL_TEXTURE_2D,tex[id]);glTexParameteri(GL_TEXTURE_2D,GL_TEXTURE_WRAP_S,GL_REPEAT);glTexParameteri(GL_TEXTURE_2D,GL_TEXTURE_WRAP_T,GL_REPEAT);
  glVertexPointer(3,GL_FLOAT,sizeof(ArchitectureVertex),&v[0].x);glColorPointer(4,GL_FLOAT,sizeof(ArchitectureVertex),&v[0].r);glTexCoordPointer(2,GL_FLOAT,sizeof(ArchitectureVertex),&v[0].u);
  glDrawArrays(GL_TRIANGLES,0,GLsizei(v.size()));
 }
 glDisableClientState(GL_TEXTURE_COORD_ARRAY);glDisableClientState(GL_COLOR_ARRAY);glDisable(GL_TEXTURE_2D);color(1,1,1);
}
struct FloorGeometry3 {MarketMesh shell,cutaway,contents,roof,closedDoors,fixtures,pitched;ArchitectureBatches exteriorTextures,interiorTextures,roofTextures;std::vector<buildinglight::Lamp> lamps;};
struct BuildingGeometry3 {std::array<FloorGeometry3,2> floors;};
const auto& buildingMeshes3(){
 static const auto result=[](){
  std::vector<BuildingGeometry3> all(std::size(original::buildings));
  auto rect=[](auto p){return building3d::Rect{p.x,p.y,p.w,p.h};};
  for(unsigned i=0;i<all.size();++i){
   auto info=original::blueprintInfo[i];auto& g=all[i];
   for(int f=0;f<info.floors;++f){
    auto& m=g.floors[f];float z=f*building3d::floorHeight;
    std::vector<building3d::Rect> rooms;
    for(auto p:original::blueprintRooms)if(p.building==int(i)&&p.floor==f)rooms.push_back(rect(p));
    auto box=[&](MarketMesh& mesh,building3d::Rect q,float base,float h,building3d::Mat mat){building3d::box(q,base,h,mat,[&](auto b){appendMarketBox(mesh,b);});};
    building3d::Rect hole{};
    for(auto p:original::blueprintStairs)if(p.building==int(i)&&p.floor==0)hole={p.x,p.y,p.w,std::max(1.f,p.h-3)};
    auto roofType=architecture::style(info.kind,info.archetype);
    auto roofColor=architectureColor(info.roofColor);
    auto accent=architectureColor(info.accent);
    auto addSurface=[&](ArchitectureBatches& batch,int texId,building3d::Rect cell,float base,float h,building3d::Mat material){
     MarketMesh temp;box(temp,cell,base,h,material);texturedArchitecture(batch[texId],temp);
    };
    for(auto q:building3d::partition(rooms)){
     auto floors=f==1&&building3d::valid(hole)?building3d::subtract(q,hole):std::vector<building3d::Rect>{q};
     auto ceilings=f==0&&info.floors==2&&building3d::valid(hole)?building3d::subtract(q,hole):std::vector<building3d::Rect>{q};
     for(auto cell:floors){box(m.shell,cell,z-.1f,.3f,building3d::floorMaterial(info.flooring));box(m.cutaway,cell,z-.1f,.3f,building3d::floorMaterial(info.flooring));
      addSurface(m.interiorTextures,floorTexture(info.flooring),cell,z+.21f,.02f,building3d::floorMaterial(info.flooring));}
     for(auto cell:ceilings)box(m.roof,cell,z+building3d::wallHeight,building3d::slab,building3d::Mat::Roof);
     if(f==info.floors-1){
      architecture::roof(q,z+building3d::floorHeight,roofType,[&](auto face){
       for(auto v:{face.a,face.b,face.c})m.pitched.push_back({v.x,v.y,v.z,roofColor[0]*face.shade,roofColor[1]*face.shade,roofColor[2]*face.shade,1});
      });
      if(roofType==architecture::Roof::Flat)addSurface(m.roofTextures,6,q,z+building3d::floorHeight+.02f,.02f,building3d::Mat::Roof);
     }
    }
    for(auto p:original::blueprintWalls)if(p.building==int(i)&&p.floor==f){
     box(m.shell,rect(p),z,building3d::wallHeight,building3d::wallMaterial(info.material));
     box(m.cutaway,rect(p),z,9,building3d::wallMaterial(info.material));
     auto q=rect(p);auto surface=q;surface.x-=.03f;surface.y-=.03f;surface.w+=.06f;surface.h+=.06f;
     addSurface(m.exteriorTextures,wallTexture(info.material),surface,z,building3d::wallHeight+.03f,building3d::wallMaterial(info.material));
     // Narrow painted trim follows each real wall, never crosses door gaps.
     auto begin=m.shell.size();box(m.shell,{q.x-.16f,q.y-.16f,q.w+.32f,q.h+.32f},z+36,3,building3d::Mat::Wall);
     for(auto k=begin;k<m.shell.size();++k){m.shell[k].r=accent[0];m.shell[k].g=accent[1];m.shell[k].b=accent[2];}

    }
    for(auto p:original::blueprintDoors)if(p.building==int(i)&&p.floor==f){
     box(m.shell,rect(p),z+32,10,building3d::wallMaterial(info.material));
     box(m.closedDoors,rect(p),z,32,building3d::Mat::Door);
    }
    // Windows are colored inset panels over the existing wall footprint, not openings in collision.
    for(auto p:original::blueprintWindows)if(p.building==int(i)&&p.floor==f){
     auto q=rect(p);q.x-=.2f;q.y-=.2f;q.w+=.4f;q.h+=.4f;
     box(m.shell,q,z+15,19,building3d::Mat::Glass);
    }
    for(auto p:original::blueprintFurniture)if(p.building==int(i)&&p.floor==f)building3d::furniture(p.kind,rect(p),z+.3f,[&](auto b){appendMarketBox(m.contents,b);});
    for(auto p:original::blueprintStairs)if(p.building==int(i)&&p.floor==f)building3d::stairs(rect(p),z,f==1,[&](auto b){appendMarketBox(m.contents,b);});
    // Bake fixed ceiling lamps on the room grid, never in open courtyards.
    auto tint=buildinglight::temperature(info.kind);
    for(auto q:building3d::partition(rooms)){
     int nx=std::clamp(int(std::ceil(q.w/100)),1,4),ny=std::clamp(int(std::ceil(q.h/100)),1,4);
     for(int iy=0;iy<ny;++iy)for(int ix=0;ix<nx;++ix){
      float x=q.x+q.w*(ix+.5f)/nx,y=q.y+q.h*(iy+.5f)/ny;
      m.lamps.push_back({x,y,z+39,95,tint});
      box(m.fixtures,{x-4,y-2,8,4},z+39,1.5f,building3d::Mat::Shelf);
     }
    }
    auto shade=[&](MarketMesh& mesh){for(auto& v:mesh){auto c=buildinglight::evaluate(v.x,v.y,v.z,m.lamps.data(),unsigned(m.lamps.size()));v.r=std::min(1.f,v.r*c.r);v.g=std::min(1.f,v.g*c.g);v.b=std::min(1.f,v.b*c.b);}};
    shade(m.cutaway);shade(m.contents);
    for(auto& batch:m.interiorTextures)for(auto& v:batch){auto c=buildinglight::evaluate(v.x,v.y,v.z,m.lamps.data(),unsigned(m.lamps.size()));v.r=std::min(1.f,v.r*c.r);v.g=std::min(1.f,v.g*c.g);v.b=std::min(1.f,v.b*c.b);}
    texturedArchitecture(m.roofTextures[6],m.pitched);
   }
  }
  return all;
 }();
 return result;
}
int activeBuilding3(){return game.playerBuilding();}
float playerFloor3(){return activeBuilding3()>=0?game.floorElevation():0.f;}
struct AnimatedDoor3 {MarketMesh panel;float x,y;int index;bool horizontal;};
const auto& animatedDoors3(){
 static const auto doors=[](){
  std::vector<AnimatedDoor3> result;
  for(unsigned i=0;i<game.buildingDoors.size();++i){
   auto d=original::doors[i];bool horizontal=d.w>d.h;float span=horizontal?d.w:d.h;
   AnimatedDoor3 item{{},d.x+(horizontal?0:d.w*.5f),d.y+(horizontal?d.h*.5f:0),int(i),horizontal};
   appendMarketBox(item.panel,{0,-1,0,span,2,31,market3d::Material::Door});
   appendMarketBox(item.panel,{span-5,-1.8f,14,2,3.6f,2,market3d::Material::Metal});
   result.push_back(std::move(item));
  }return result;
 }();return doors;
}
void drawBuildingDoors3(int i,bool interior){
 if(interior&&game.upper&&!game.stairTravel.active())return;
 for(const auto& d:animatedDoors3()){
  if(original::doors[d.index].building!=i)continue;
  glPushMatrix();glTranslatef(d.x,d.y,0);glRotatef((d.horizontal?0.f:90.f)+game.buildingDoors[d.index].opening*95.f,0,0,1);drawMarketMesh(d.panel);glPopMatrix();
 }
}
void drawBuilding3(int i,int active){
 auto& g=buildingMeshes3()[i];auto info=original::blueprintInfo[i];
 if(i==active){
  int f=std::clamp(game.upper,0,info.floors-1);
  for(int lower=0;lower<f;++lower){drawMarketMesh(g.floors[lower].shell);drawMarketMesh(g.floors[lower].roof);}
  drawMarketMesh(g.floors[f].cutaway);drawMarketMesh(g.floors[f].contents);drawArchitecture(g.floors[f].interiorTextures);
  if(game.stairTravel.active()&&info.floors>1&&f==0&&game.floorElevation()>24.f){drawMarketMesh(g.floors[1].cutaway);drawMarketMesh(g.floors[1].contents);drawArchitecture(g.floors[1].interiorTextures);}
 }else for(int f=0;f<info.floors;++f){
  auto& m=g.floors[f];drawMarketMesh(m.shell);drawArchitecture(m.exteriorTextures);
  if(f==info.floors-1){drawMarketMesh(m.roof);int roofId=original::architectureTextures[6];if(roofId<0||roofId>=int(tex.size())||!tex[roofId])drawMarketMesh(m.pitched);drawArchitecture(m.roofTextures);}

 }
 drawBuildingDoors3(i,i==active);
}
bool driverView=false;
struct VehicleMesh3 {
 MarketMesh body,steering,pedal,needle,mid,far;
 std::array<MarketMesh,4> wheels;
 std::array<vehicle3d::Wheel,4> wheelHinges{};
 std::array<MarketMesh,2> doors,lids;
 std::array<vehicle3d::Door,2> hinges{};std::array<vehicle3d::Lid,2> lidHinges{};
};
const auto& vehicleMeshes3(){
 static const auto meshes=[](){
  std::array<VehicleMesh3,15> result;
  constexpr float paint[15][3]={{.66f,.13f,.10f},{.18f,.25f,.36f},{.85f,.65f,.11f},{.26f,.43f,.27f},{.42f,.28f,.16f},{.70f,.73f,.74f},{.22f,.46f,.59f},{.87f,.87f,.83f},{.36f,.37f,.40f},{.16f,.48f,.54f},{.17f,.20f,.22f},{.19f,.20f,.22f},{.47f,.48f,.39f},{.49f,.18f,.47f},{.61f,.62f,.56f}};
  for(unsigned i=0;i<result.size();++i){
   auto kind=vehicle3d::Kind(i);auto& mesh=result[i];
   auto box=[&](MarketMesh& dst,vehicle3d::Box b){
    using V=vehicle3d::Mat;using M=market3d::Material;
    M m=M::Dark;
    switch(b.mat){case V::Body:m=M::Wall;break;case V::Glass:m=M::Glass;break;case V::Metal:m=M::Metal;break;case V::Headlight:m=M::Shelf;break;case V::Tail:m=M::Red;break;case V::Signal:m=i==2?M::Yellow:M::Blue;break;default:break;}
    auto start=dst.size();appendMarketBox(dst,{b.x,b.y,b.z,b.w,b.d,b.h,m});
    for(auto j=start;j<dst.size();++j){auto& v=dst[j];float shade=std::clamp(v.r/.67f,0.f,1.3f);if(b.mat==V::Body){float sheen=.035f*std::clamp((v.z-b.z)/std::max(1.f,b.h),0.f,1.f);v.r=std::clamp(paint[i][0]*shade+sheen,0.f,1.f);v.g=std::clamp(paint[i][1]*shade+sheen,0.f,1.f);v.b=std::clamp(paint[i][2]*shade+sheen,0.f,1.f);}else if(b.mat==V::Seat){v.r=.23f;v.g=.22f;v.b=.20f;}else if(b.mat==V::Glass){v.r=.12f;v.g=.20f;v.b=.25f;}}
   };
   vehicle3d::body(kind,[&](auto b){box(mesh.body,b);});
   vehicle3d::simplified(kind,vehicle3d::Detail::Mid,[&](auto b){box(mesh.mid,b);});
   vehicle3d::simplified(kind,vehicle3d::Detail::Far,[&](auto b){box(mesh.far,b);});
   vehicle3d::cabinDetails(kind,[&](auto b){box(mesh.body,b);});
   auto cabin=vehicle3d::cabin(kind);
   if(kind!=vehicle3d::Kind::Moto){
    // Steering wheel in its own local plane; three spokes and a real ring.
    auto ring=[&](float a,float radius,float x){return MarketVertex{x,radius*std::cos(a),radius*std::sin(a),.12f,.13f,.14f,1};};
    for(int j=0;j<24;++j){float a=2*camera3d::pi*j/24,b=2*camera3d::pi*(j+1)/24;
     auto p=ring(a,cabin.wheelRadius,0),q=ring(b,cabin.wheelRadius,0),r=ring(b,cabin.wheelRadius-.65f,0),t=ring(a,cabin.wheelRadius-.65f,0);
     mesh.steering.insert(mesh.steering.end(),{p,q,r,p,r,t});
    }
    box(mesh.steering,{-.5f,-cabin.wheelRadius+.4f,-.32f,1,cabin.wheelRadius*2-.8f,.64f,vehicle3d::Mat::Dark});
    box(mesh.steering,{-.5f,-.32f,-cabin.wheelRadius+.4f,1,.64f,cabin.wheelRadius,vehicle3d::Mat::Dark});
    box(mesh.steering,{-1,-1.2f,-1.2f,2,2.4f,2.4f,vehicle3d::Mat::Metal});
    box(mesh.pedal,{-.4f,-.8f,-1.6f,.8f,1.6f,3.2f,vehicle3d::Mat::Metal});
    box(mesh.needle,{-.12f,-.13f,0,.24f,.26f,2.5f,vehicle3d::Mat::Signal});
   }
   unsigned wheelIndex=0;
   vehicle3d::wheels(kind,[&](auto w){
    mesh.wheelHinges[wheelIndex]=w;auto& wheelMesh=mesh.wheels[wheelIndex++];
    // Distant tires use 8 radial segments in the same static batch.
    auto lowWheel=[&](MarketMesh& dst,int segments){
     auto pt=[&](float a,float side,float radius){return MarketVertex{w.x+radius*std::cos(a),w.y+side*w.width/2,w.z+radius*std::sin(a),.085f,.09f,.10f,1};};
     for(int j=0;j<segments;++j){float a=2*camera3d::pi*j/segments,b=2*camera3d::pi*(j+1)/segments;
      auto p=pt(a,-1,w.radius),q=pt(b,-1,w.radius),r=pt(b,1,w.radius),t=pt(a,1,w.radius);
      dst.insert(dst.end(),{p,q,r,p,r,t});
      for(float side:{-1.f,1.f})dst.insert(dst.end(),{pt(a,side,w.radius),pt(b,side,w.radius),pt(0,side,0)});
     }
    };
    lowWheel(mesh.mid,8);lowWheel(mesh.far,4);
    auto point=[&](float t,float side,float radius){return MarketVertex{radius*std::cos(t),side*w.width/2,radius*std::sin(t),.09f,.10f,.11f,1};};
    for(int j=0;j<12;++j){
     float a=2*camera3d::pi*j/12,b=2*camera3d::pi*(j+1)/12;
     auto p=point(a,-1,w.radius),q=point(b,-1,w.radius),r=point(b,1,w.radius),t=point(a,1,w.radius);
     wheelMesh.insert(wheelMesh.end(),{p,q,r,p,r,t});
     for(float side:{-1.f,1.f}){
      auto v=point(a,side,w.radius),u=point(b,side,w.radius),center=point(0,side,0);
      wheelMesh.insert(wheelMesh.end(),{v,u,center});
      auto h=point(a,side*1.01f,w.radius*.48f),k=point(b,side*1.01f,w.radius*.48f),c=point(0,side*1.01f,0);
      for(auto* x:{&h,&k,&c})x->r=x->g=x->b=.48f;
      wheelMesh.insert(wheelMesh.end(),{h,k,c});
     }
    }
   });
   unsigned n=0;
   vehicle3d::doors(kind,[&](auto d){
    mesh.hinges[n]=d;box(mesh.doors[n],{-d.length,-d.thickness/2,0,d.length,d.thickness,d.height,vehicle3d::Mat::Body});++n;
   });
   n=0;vehicle3d::lids(kind,[&](auto d){
    mesh.lidHinges[n]=d;box(mesh.lids[n],{d.direction>0?0.f:-d.length,-d.width/2,0,d.length,d.width,1,vehicle3d::Mat::Body});++n;
   });
  }
  return result;
 }();
 return meshes;
}
void drawVehicle3(const port::Car& c,vehicle3d::Detail lod){
 auto v=c.v;auto kind=vehicle3d::classify(v.kind);auto& mesh=vehicleMeshes3()[unsigned(kind)];
 glPushMatrix();glTranslatef(v.x,v.y,0);glRotatef(v.angle*180.f/camera3d::pi,0,0,1);
 if(lod!=vehicle3d::Detail::Near){drawMarketMesh(lod==vehicle3d::Detail::Mid?mesh.mid:mesh.far);glPopMatrix();color(1,1,1);return;}
 // Rotate body about the chassis center, keeping wheel contact points on the ground.
 auto spec=vehicle3d::spec(kind);auto cabin=vehicle3d::cabin(kind);
 constexpr float deg=180.f/camera3d::pi;
 for(unsigned i=0;i<mesh.wheels.size();++i){
  if(mesh.wheels[i].empty())continue;auto w=mesh.wheelHinges[i];
  glPushMatrix();glTranslatef(w.x,w.y,w.z);
  if(w.x>0)glRotatef(c.motion.steer*28.f,0,0,1);
  glRotatef(c.motion.spin*deg,0,1,0);drawMarketMesh(mesh.wheels[i]);glPopMatrix();
 }
 glTranslatef(0,0,spec.radius);glRotatef(c.motion.roll*deg,1,0,0);glRotatef(c.motion.pitch*deg,0,1,0);glTranslatef(0,0,-spec.radius);
 drawMarketMesh(mesh.body);
 if(kind!=vehicle3d::Kind::Moto){
  glPushMatrix();glTranslatef(cabin.wheelX,cabin.wheelY,cabin.wheelZ);glRotatef(-18,0,1,0);glRotatef(c.motion.steer*(.85f*deg),1,0,0);drawMarketMesh(mesh.steering);glPopMatrix();
  for(unsigned i=0;i<2;++i){glPushMatrix();glTranslatef(spec.length*.22f-4,cabin.wheelY+(i?2.f:-2.f),10.5f);glRotatef(30*(i?c.motion.throttle:c.motion.brake),0,1,0);drawMarketMesh(mesh.pedal);glPopMatrix();}
  glPushMatrix();glTranslatef(spec.length*.22f-6.15f,cabin.wheelY,spec.hood+1.2f);glRotatef(-120+240*c.motion.speedRatio(v.maxSpeed),1,0,0);drawMarketMesh(mesh.needle);glPopMatrix();
 }
 if(kind!=vehicle3d::Kind::Moto)for(unsigned i=0;i<2;++i){auto d=mesh.hinges[i];glPushMatrix();glTranslatef(d.x,d.y,d.z);glRotatef(-d.side*70.f*(d.side>0?c.doorLeft:c.doorRight),0,0,1);drawMarketMesh(mesh.doors[i]);glPopMatrix();}
 for(unsigned i=0;i<2;++i){auto d=mesh.lidHinges[i];if(mesh.lids[i].empty())continue;glPushMatrix();glTranslatef(d.x,d.y,d.z);glRotatef(-d.direction*65.f*(i?c.trunk:c.hood),0,1,0);drawMarketMesh(mesh.lids[i]);glPopMatrix();}
 glPopMatrix();color(1,1,1);
}
// Near windshield is translucent, drawn after opaque actors and vehicle bodies.
void drawVehicleGlass3(const port::Car& c){
 auto kind=vehicle3d::classify(c.v.kind);if(kind==vehicle3d::Kind::Moto)return;
 auto spec=vehicle3d::spec(kind);float front=spec.length*.22f-1.6f,w=spec.width/2-3;
 float bottom=spec.hood+1,top=spec.roof-1.8f;
 if(top<=bottom)return;
 glPushMatrix();glTranslatef(c.v.x,c.v.y,spec.radius);glRotatef(c.v.angle*180.f/camera3d::pi,0,0,1);
 glRotatef(c.motion.roll*180.f/camera3d::pi,1,0,0);glRotatef(c.motion.pitch*180.f/camera3d::pi,0,1,0);glTranslatef(0,0,-spec.radius);
 // Premultiplied color for GL_ONE, GL_ONE_MINUS_SRC_ALPHA.
 GLfloat v[]={front,-w,bottom,front,w,bottom,front,w,top,front,-w,top};
 glDisable(GL_TEXTURE_2D);color(.023f,.055f,.067f,.15f);
 glVertexPointer(3,GL_FLOAT,0,v);glDrawArrays(GL_TRIANGLE_FAN,0,4);
 glPopMatrix();color(1,1,1);
}
adrianmesh::Cache adrianCache;
adrianragdoll::Skin adrianSkin;
bool adrianLogged=false;
bool drawAdrianMesh(float heading,bool armed,float reload,const skeleton::Pose* fallen=nullptr){
 int id=original::adrianMeshTexture;
 if(!adrianCache.count()||id<0||id>=int(tex.size())||!tex[id])return false;
 const bool driving=game.inCar>=0&&!game.access.active();
 float px=game.x,py=game.y,seated=game.access.active()?game.access.seated():driving?1.f:0.f;
 if(driving){const auto& car=game.cars[game.inCar].v;auto spec=vehicle3d::spec(vehicle3d::classify(car.kind));auto pos=game.carWorld(car,{2,spec.width*.22f});px=pos.x;py=pos.y;heading=car.angle;armed=false;}
 const float motion=driving?0.f:std::clamp(animClock.speed/175.f,0.f,1.f);
 adrianmesh::Actions action;
 action.crouch=game.stance.bend();action.tuck=game.stance.tuck();
 action.drive=seated;
 int seatCar=game.access.active()?game.access.car:game.inCar;
 float seatedScale=1.f;
 if(seatCar>=0&&seatCar<int(game.cars.size())){
  const auto& car=game.cars[seatCar];auto spec=vehicle3d::spec(vehicle3d::classify(car.v.kind));
  action.steer=car.motion.steer;
  // Preserve the standing scale outside; fit seated height to the roof clearance.
  seatedScale=std::clamp((spec.roof-9.f)/(134.f*(38.f/171.55f)),.42f,1.f);
 }
 action.aim=armed?animClock.aim:0.f;
 action.longgun=game.stats.weapon==2;
 action.recoil=armed?std::clamp(game.cooldown/port::weapons[game.stats.weapon].cooldown,0.f,1.f):0.f;
 action.reload=reload>=0?std::sin(camera3d::pi*std::clamp(reload,0.f,1.f)):0.f;
 const adrianmesh::Vertex* v=nullptr;
 if(fallen){
  if(!adrianSkin.count())adrianSkin.bind(adrianCache.sample(0,0),adrianCache.count());
  v=adrianSkin.sample(*fallen);
  armed=false;
 }else v=adrianCache.sample(animClock.phase,motion,action);
 if(!v)return false;
 const auto count=adrianCache.count();
 static std::vector<GLubyte> colors;colors.resize(std::size_t(count)*4);
 const float hit=game.hitFlash>0?.65f:1.f;
 buildinglight::RGB actorLight{1,1,1};
 int building=activeBuilding3();
 if(building>=0&&!marketInteriorActive()){
  const auto& floor=buildingMeshes3()[building].floors[std::clamp(game.upper,0,1)];
  actorLight=buildinglight::evaluate(px,py,playerFloor3()+22,floor.lamps.data(),unsigned(floor.lamps.size()));
 }
 for(unsigned i=0;i<count;++i){
  float light=std::clamp(v[i].light,0.f,1.f);
  colors[4*i]=GLubyte(std::clamp(light*actorLight.r,0.f,1.f)*255);colors[4*i+1]=GLubyte(std::clamp(light*hit*actorLight.g,0.f,1.f)*255);colors[4*i+2]=GLubyte(std::clamp(light*hit*actorLight.b,0.f,1.f)*255);colors[4*i+3]=255;
 }
 // Ground shadow and opaque solid mesh. Coordinates use forward/side/up.
 const float ground=playerFloor3()+(building>=0?.29f:.15f);
 // Cheap directional contact shadow. Shift away from the nearest ceiling lamp
 // indoors, or along the changing sun direction outdoors; no shadow-map pass.
 float dx=0,dy=0;
 if(building>=0&&!marketInteriorActive()){
  const auto& lamps=buildingMeshes3()[building].floors[std::clamp(game.upper,0,1)].lamps;
  float closest=1e9f;
  for(const auto& lamp:lamps){float d=std::hypot(px-lamp.x,py-lamp.y);if(d<closest){closest=d;dx=(px-lamp.x)*.18f;dy=(py-lamp.y)*.18f;}}
 }else if(building<0){float h=port::dayHour(game.clock)*camera3d::pi/12;dx=5*std::cos(h);dy=5*std::sin(h);}
 float length=std::hypot(dx,dy);if(length>7){dx*=7/length;dy*=7/length;}
 GLfloat shadow[3*18]={px+dx,py+dy,ground};
 GLubyte shadowColors[4*18]={0,0,0,76};
 for(int i=0;i<=16;++i){float a=2*camera3d::pi*i/16;float sx=px+dx+7*std::cos(a),sy=py+dy+5*std::sin(a);
  if(building>=0&&!marketInteriorActive()){bool inside=false;for(auto r:original::blueprintRooms)if(r.building==building&&r.floor==game.upper&&sx>=r.x&&sx<=r.x+r.w&&sy>=r.y&&sy<=r.y+r.h){inside=true;break;}if(!inside){sx=px;sy=py;}}
  shadow[3*(i+1)]=sx;shadow[3*(i+1)+1]=sy;shadow[3*(i+1)+2]=ground;
 }
 glDisable(GL_ALPHA_TEST);glDepthMask(GL_FALSE);color(0,0,0,.28f);
 if(!driving){glEnableClientState(GL_COLOR_ARRAY);glColorPointer(4,GL_UNSIGNED_BYTE,0,shadowColors);glVertexPointer(3,GL_FLOAT,0,shadow);glDrawArrays(GL_TRIANGLE_FAN,0,18);glDisableClientState(GL_COLOR_ARRAY);}
 glDepthMask(GL_TRUE);glEnable(GL_ALPHA_TEST);
 glPushMatrix();glTranslatef(px,py,ground+.12f+seated*7.f+(fallen?0.f:game.stance.height()*38.f/1.7155f));
 glRotatef(heading*180.f/camera3d::pi,0,0,1);
 constexpr float modelScale=38.f/171.55f;
 glScalef(modelScale,modelScale,modelScale*(1+(seatedScale-1)*seated));
 auto m=original::textures[id];
 glMatrixMode(GL_TEXTURE);glPushMatrix();glLoadIdentity();glScalef(float(m.w)/m.tw,float(m.h)/m.th,1);glMatrixMode(GL_MODELVIEW);
 glEnable(GL_TEXTURE_2D);glBindTexture(GL_TEXTURE_2D,tex[id]);
 glEnableClientState(GL_TEXTURE_COORD_ARRAY);glEnableClientState(GL_COLOR_ARRAY);
 glVertexPointer(3,GL_FLOAT,sizeof(adrianmesh::Vertex),&v[0].x);
 glTexCoordPointer(2,GL_FLOAT,sizeof(adrianmesh::Vertex),&v[0].u);
 glColorPointer(4,GL_UNSIGNED_BYTE,0,colors.data());
 glDrawArrays(GL_TRIANGLES,0,GLsizei(count));
 glDisableClientState(GL_COLOR_ARRAY);glDisableClientState(GL_TEXTURE_COORD_ARRAY);glDisable(GL_TEXTURE_2D);
 glMatrixMode(GL_TEXTURE);glPopMatrix();glMatrixMode(GL_MODELVIEW);
 // Simple solid game-weapon silhouettes, drawn in the same local model space.
 if(armed){
  using M=market3d::Material;
  static const auto pistol=[](){MarketMesh m;appendMarketBox(m,{0,-2,0,17,4,4,M::Dark});appendMarketBox(m,{0,-2,-8,5,4,8,M::Metal});return m;}();
  static const auto longgun=[](){MarketMesh m;appendMarketBox(m,{-16,-3,0,44,6,5,M::Dark});appendMarketBox(m,{-3,-2,-9,6,4,9,M::Metal});appendMarketBox(m,{-15,-3,-3,12,6,6,M::Dark});return m;}();
  glPushMatrix();glTranslatef(47.f*action.aim-5.f*action.recoil-24.f*action.reload,7.f,85.f+39.f*action.aim-32.f*action.crouch+4.f*action.recoil-14.f*action.reload);
  glRotatef(-18.f*action.reload,0,1,0);
  drawMarketMesh(action.longgun?longgun:pistol);
  glPopMatrix();
 }
 glPopMatrix();color(1,1,1);
 static bool loggedFall=false;
 if(fallen&&!loggedFall){loggedFall=true;__android_log_print(ANDROID_LOG_INFO,"GTA","ADRIAN_3D_RAGDOLL vertices=%u joints=16",count);}
 static unsigned loggedActions=0;
 unsigned mode=(action.crouch>.2f?1u:0u)|(action.tuck>.1f?2u:0u)|(action.aim>.5f?4u:0u)|(action.recoil>.2f?8u:0u)|(action.reload>.2f?16u:0u);
 if(mode&~loggedActions){loggedActions|=mode;__android_log_print(ANDROID_LOG_INFO,"GTA","ADRIAN_3D_ACTIONS mask=%u",loggedActions);}
 if(!adrianLogged){adrianLogged=true;__android_log_print(ANDROID_LOG_INFO,"GTA","ADRIAN_MESH_RENDER vertices=%u triangles=%u frames=%u",count,count/3,adrianmesh::frameCount);}
 return true;
}
bool player3(const skeleton::Pose& p,float heading,bool armed){
 float relative=heading-followState.yaw,day=1-port::night(game.clock);
 auto cs=articulated::cards(p,relative,armed,rigDirection.choose(relative),day,(port::dayHour(game.clock)-6)*rigvisual::pi/12);
 if(cs.size()!=(armed?16u:15u))return false;for(auto c:cs)if(c.tex<0||c.tex>=int(tex.size())||!tex[c.tex])return false;
 // Each card remains on a camera-facing plane, with its projected bone attachments retained.
 WorldV base{game.x,game.y,playerFloor3()+1};float f=camera3d::characterScale;
 // Ground-projected skinned shadow, merged before alpha blending.
 auto mask=articulated::meshShadow(p,relative);WorldV down{-followCam.right.y,followCam.right.x,0};
 glDisable(GL_ALPHA_TEST);glDepthMask(GL_FALSE);color(0,0,0,.25f);
 std::vector<GLfloat> sv;sv.reserve(mask.size()*18);
 auto sp=[&](float x,float y){auto v=WorldV{game.x,game.y,playerFloor3()+.15f}+followCam.right*(x*f)+down*(y*f/.45f);sv.insert(sv.end(),{v.x,v.y,v.z});};
 for(auto q:mask){sp(q.l,q.y0);sp(q.r,q.y0);sp(q.r,q.y1);sp(q.l,q.y0);sp(q.r,q.y1);sp(q.l,q.y1);}
 if(!sv.empty()){glVertexPointer(3,GL_FLOAT,0,sv.data());glDrawArrays(GL_TRIANGLES,0,GLsizei(sv.size()/3));}
 glEnable(GL_ALPHA_TEST);
 for(auto c:cs){std::array<WorldV,4> v;for(int k=0;k<4;k++)v[k]=base+followCam.right*(c.corners[k].x*f)+followCam.up*(-c.corners[k].y*f);
 color(c.light,c.light*(game.hitFlash>0?.65f:1),c.light*(game.hitFlash>0?.65f:1));worldQuad(v,c.tex);}
 glDepthMask(GL_TRUE);
 if(!rigLogged){rigLogged=true;__android_log_print(ANDROID_LOG_INFO,"GTA","ARTICULATED_RENDER cards=%zu joints=16 shadow_triangles=%d rig=%s",cs.size(),skinproxy::triangles,original::rigIdentity);}
 return true;
}
// Pick a clear outdoor spawn for the third-person free-roam mode.
void startOutdoor(){
 game.startFreeRoam();
 if(game.inside(game.x,game.y,-16)<0)return;
 float sx=game.x,sy=game.y,best=1e9f;port::Position chosen{sx,sy,false};
 for(int dy=-256;dy<=256;dy+=16)for(int dx=-256;dx<=256;dx+=16){
  float d=float(dx*dx+dy*dy);if(d>=best)continue;
  float x=sx+dx,y=sy+dy;if(game.inside(x,y,-18)>=0)continue;
  auto p=port::resolve(x,y,18);if(p.hit||game.collideProps(x,y,18).pos.hit)continue;
  bool occupied=false;for(auto& c:game.cars)if(!c.dead&&port::dist(x,y,c.v.x,c.v.y)<60){occupied=true;break;}
  if(occupied)continue;chosen=p;best=d;
 }
 if(best<1e9f){game.x=game.lastX=chosen.x;game.y=game.lastY=chosen.y;}
 __android_log_print(ANDROID_LOG_INFO,"GTA","OUTDOOR_SPAWN x=%.2f y=%.2f room=%d",game.x,game.y,game.inside(game.x,game.y));
}
void drawMinimap(){glMatrixMode(GL_PROJECTION);glLoadIdentity();glOrthof(0,W,H,0,-1,1);glMatrixMode(GL_MODELVIEW);glLoadIdentity();float sz=std::min(W*.11f,H*.19f),mw=sz*city::width/city::height,mh=sz,mx=(W-mw)*.5f,my=H-mh-12;float sx=mw/city::width,sy=mh/city::height;color(.02f,.04f,.07f,1);quad(mx-3,my-3,mw+6,mh+6);color(.18f,.25f,.23f);quad(mx,my,mw,mh);color(.38f,.42f,.46f);for(auto r:city::roads)quad(mx+r.x*sx,my+r.y*sy,r.w*sx,r.h*sy);color(.65f,.65f,.62f);for(auto r:city::buildings)quad(mx+r.x*sx,my+r.y*sy,r.w*sx,r.h*sy);color(.2f,.9f,1);quad(mx+game.x*sx-2,my+game.y*sy-2,4,4);glLineWidth(1);line(mx+game.x*sx,my+game.y*sy,mx+game.x*sx+std::cos(game.angle)*7,my+game.y*sy+std::sin(game.angle)*7);}
// Prevent the close follow camera from entering the approximate exterior building volumes.
float cameraClearance(const camera3d::Camera& c,float distance){
 float safe=distance;int active=activeBuilding3();auto delta=c.eye-c.target;
 if(active>=0){
  // The active level is rendered as a cutaway; allow a high camera above its walls.
  // Restrict horizontal excursions outside the actual room union, including courtyards.
  auto inRoom=[&](float x,float y){for(auto r:original::blueprintRooms)if(r.building==active&&r.floor==game.upper&&x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h)return true;return false;};
  if(inRoom(c.target.x,c.target.y))for(int n=1;n<=24;++n){float t=n/24.f;if(!inRoom(c.target.x+delta.x*t,c.target.y+delta.y*t)){safe=std::min(safe,std::max(18.f,distance*(n-1)/24.f));break;}}
 }
 for(auto r:original::blueprintRooms){
  if(r.building==active)continue;
  float base=r.floor*building3d::floorHeight;
  float t0=0,t1=1;
  auto slab=[&](float start,float d,float low,float high){
   if(std::abs(d)<.00001f)return start>=low&&start<=high;
   float a=(low-start)/d,z=(high-start)/d;if(a>z)std::swap(a,z);
   t0=std::max(t0,a);t1=std::min(t1,z);return t0<=t1;
  };
  if(slab(c.target.x,delta.x,r.x-3,r.x+r.w+3)&&slab(c.target.y,delta.y,r.y-3,r.y+r.h+3)&&slab(c.target.z,delta.z,base,base+building3d::floorHeight+3)&&t1>0&&t0>0)
   safe=std::min(safe,std::max(18.f,t0*distance-5.f));
 }
 return safe;
}
// Cached street fixtures share the positions and damage state of the original map.
const auto& streetMeshes3(){
 static const auto meshes=[](){
  std::array<MarketMesh,5> out;
  for(unsigned k=0;k<out.size();++k)urban3d::prop(urban3d::Kind(k),[&](auto b){appendMarketBox(out[k],b);});
  urban3d::palmLeaves([&](auto a,auto b,auto c,float light){for(auto v:{a,b,c})out[4].push_back({v.x,v.y,v.z,.15f*light,.43f*light,.19f*light,1});});
  return out;
 }();return meshes;
}
struct RoadGeometry3 {ArchitectureBatches surfaces;MarketMesh markings;};
const auto& roadMeshes3(){
 static const auto meshes=[](){
  RoadGeometry3 out;
  std::vector<road3d::Edge> edges;
  for(unsigned i=0;i<std::size(original::nodes);++i){
   auto a=original::nodes[i];
   for(int j:a.neighbors)if(j>int(i)&&j<int(std::size(original::nodes))){auto b=original::nodes[j];edges.push_back({{a.x,a.y},{b.x,b.y}});}
  }
  // Horizontal top faces only; no duplicate layers at intersections.
  auto surface=[&](road3d::Rect r,float z,int texture,float red,float green,float blue){
   auto& m=out.surfaces[texture];
   auto v=[&](float x,float y){return ArchitectureVertex{x,y,z,red,green,blue,1,x/48.f,y/48.f};};
   auto a=v(r.x,r.y),b=v(r.x+r.w,r.y),c=v(r.x+r.w,r.y+r.h),d=v(r.x,r.y+r.h);
   m.insert(m.end(),{a,b,c,a,c,d});
  };
  for(auto r:road3d::roadUnion(edges,original::roadHalf))surface(r,.025f,7,.32f,.34f,.36f);
  for(auto b:city::blocks)road3d::sidewalk({b.x,b.y,b.w,b.h},36,[&](auto q){surface(q,.035f,8,.62f,.62f,.58f);});
  for(auto e:edges)road3d::markings(e,original::roadHalf,[&](road3d::Stripe stripe){
   if(stripe.type==road3d::Mark::Stop)return; // Use the authoritative traffic stop bars below.
   auto r=stripe.rect;bool center=stripe.type==road3d::Mark::Center;
   float red=.89f,green=center?.73f:.89f,blue=center?.23f:.84f;
   auto v=[&](float x,float y){return MarketVertex{x,y,.045f,red,green,blue,1};};
   auto a=v(r.x,r.y),b=v(r.x+r.w,r.y),c=v(r.x+r.w,r.y+r.h),d=v(r.x,r.y+r.h);
   out.markings.insert(out.markings.end(),{a,b,c,a,c,d});
  });
  for(auto bar:trafficArt.bars){
   auto v=[](float x,float y){return MarketVertex{x,y,.05f,.88f,.88f,.83f,1};};
   auto a=v(bar.x,bar.y),b=v(bar.x+bar.w,bar.y),c=v(bar.x+bar.w,bar.y+bar.h),d=v(bar.x,bar.y+bar.h);
   out.markings.insert(out.markings.end(),{a,b,c,a,c,d});
  }
  return out;
 }();return meshes;
}
void drawRoadSurfaces3(){
 const auto& m=roadMeshes3();drawArchitecture(m.surfaces);drawMarketMesh(m.markings);
}
const auto& signalMeshes3(){
 static const auto meshes=[](){
  std::array<MarketMesh,3> result;
  using M=market3d::Material;
  for(unsigned state=0;state<3;++state){auto& m=result[state];
   appendMarketBox(m,{-2,-2,0,4,4,2,M::Metal});
   appendMarketBox(m,{-.9f,-.9f,2,1.8f,1.8f,37,M::Dark});
   appendMarketBox(m,{0,-.8f,36,13,1.6f,1.6f,M::Metal});
   appendMarketBox(m,{10,-2.4f,26,5,4.8f,12,M::Dark});
   for(unsigned lamp=0;lamp<3;++lamp){
    float z=34.f-lamp*3.4f;auto color=lamp==0?M::Red:lamp==1?M::Yellow:M::Green;
    for(float face:{-2.6f,2.4f}){
     auto start=m.size();appendMarketBox(m,{11,face,z,3,.2f,2.3f,color});
     if(lamp!=state)for(auto i=start;i<m.size();++i){m[i].r*=.24f;m[i].g*=.24f;m[i].b*=.24f;}
    }
   }
  }return result;
 }();return meshes;
}
void drawTrafficSignals3(){
 for(auto p:trafficArt.poles){
  if(port::dist(p.x,p.y,game.x,game.y)>700)continue;
  int state=std::clamp(port::signal(p.node,game.clock,p.ns),0,2);
  glPushMatrix();glTranslatef(p.x,p.y,0);glRotatef(p.ns?0.f:90.f,0,0,1);drawMarketMesh(signalMeshes3()[state]);glPopMatrix();
 }
}
void drawStreetCurbs3(){
 static const auto meshes=[](){
  std::vector<MarketMesh> m;
  for(auto b:city::blocks){m.emplace_back();urban3d::curb(b,[&](auto q){appendMarketBox(m.back(),q);});}return m;
 }();
 unsigned i=0;for(auto b:city::blocks){if(std::abs(b.x+b.w/2-game.x)<900+b.w/2&&std::abs(b.y+b.h/2-game.y)<900+b.h/2)drawMarketMesh(meshes[i]);++i;}
}
// Small cached NPC meshes: one draw call per actor, no texture uploads or per-limb GL calls.
const MarketMesh& npcMesh3(unsigned profile,unsigned pose){
 static std::array<std::array<MarketMesh,npc3d::poseCount>,npc3d::profiles.size()> cache;
 auto& m=cache[profile][pose];
 if(m.empty())npc3d::mesh(profile,pose,[&](npc3d::V v,npc3d::RGB c,float l){m.push_back({v.x,v.y,v.z,c.r*l,c.g*l,c.b*l,1});});
 return m;
}
void drawNpc3(const port::Ped& p){
 unsigned profile=npc3d::variant(p.p.id,p.p.kind);
 bool fallen=p.hp<=0,aim=p.windup>0&&!fallen;
 bool running=p.moving&&p.state==2;
 float phase=p.phase/(running?8.5f:6.f);
 float blinkPhase=std::fmod(game.clock+float(std::uint32_t(p.p.id)%29)*.137f,3.7f);
 bool blinking=blinkPhase<.13f;
 bool speaking=p.speechTimer>0&&std::fmod(game.clock*5.f+float(std::uint32_t(p.p.id)%7),1.f)<.55f;
 unsigned frame=npc3d::pose(phase,p.moving,aim,fallen,running,blinking,speaking);
 const auto& base=npcMesh3(profile,frame);
 // Interpolate gait frames to prevent the eight cached keyframes snapping.
 const MarketMesh* mesh=&base;
 static MarketMesh blended;
 if(npc3d::gait(frame)){
  const auto& next=npcMesh3(profile,npc3d::nextGait(frame));
  if(next.size()==base.size()){
   float t=phase-std::floor(phase);blended.resize(base.size());
   for(unsigned i=0;i<base.size();++i){auto a=base[i],b=next[i];blended[i]={a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,a.z+(b.z-a.z)*t,a.r+(b.r-a.r)*t,a.g+(b.g-a.g)*t,a.b+(b.b-a.b)*t,1};}
   mesh=&blended;
  }
 }
 glDisable(GL_TEXTURE_2D);
 glPushMatrix();glTranslatef(p.x,p.y,.12f);glRotatef(p.angle*180.f/camera3d::pi,0,0,1);
 drawMarketMesh(*mesh);glPopMatrix();
}
void drawPerspective(){
 float darkness=port::night(game.clock);glClearColor(.38f*(1-.82f*darkness),.53f*(1-.78f*darkness),.64f*(1-.65f*darkness),1);glClear(GL_COLOR_BUFFER_BIT|GL_DEPTH_BUFFER_BIT);
 float near=followCam.nearZ,top=near*followCam.tanHalf,right=top*followCam.aspect;
 glMatrixMode(GL_PROJECTION);glLoadIdentity();glFrustumf(-right,right,-top,top,near,followCam.farZ);
 glMatrixMode(GL_MODELVIEW);auto m=followCam.matrix();glLoadMatrixf(m.data());
 glEnable(GL_DEPTH_TEST);glDepthFunc(GL_LEQUAL);glDepthMask(GL_TRUE);glEnable(GL_ALPHA_TEST);glAlphaFunc(GL_GREATER,.5f);
 auto nearPlayer=[&](float x,float y,float r=0){return std::abs(x-game.x)<900+r&&std::abs(y-game.y)<900+r;};
 color(.18f,.24f,.22f);floor3(0,0,city::width,city::height,-.5f);
 color(1,1,1);for(auto t:original::tiles)if(nearPlayer(t.x,t.y,std::max(t.w,t.h)))floor3(t.x,t.y,t.w,t.h,0,t.tex);
 drawRoadSurfaces3();drawStreetCurbs3();drawTrafficSignals3();
 int active=activeBuilding3();
 for(unsigned i=0;i<std::size(original::buildings);++i){auto b=original::buildings[i];if(nearPlayer(b.x,b.y,std::max(b.w,b.h))){if(port::eq(b.id,"shop-0c"))marketExterior3(b);else drawBuilding3(int(i),active);}}
 if(telemetryTime>=1&&active>=0)__android_log_print(ANDROID_LOG_INFO,"GTA","BUILDING_3D id=%s floor=%d",original::buildings[active].id,game.upper+1);
 for(const auto& p:game.props)if(!p.broken&&nearPlayer(p.p.x,p.p.y)){
  auto kind=urban3d::classify(p.p.kind);
  if(kind!=urban3d::Kind::Unknown&&port::dist(p.p.x,p.p.y,game.x,game.y)<420){
   glPushMatrix();glTranslatef(p.p.x,p.p.y,.08f);drawMarketMesh(streetMeshes3()[unsigned(kind)]);glPopMatrix();
  }else{bool tree=kind==urban3d::Kind::Palm,lamp=kind==urban3d::Kind::Lamp;color(1,1,1);upright3(p.p.x,p.p.y,tree?40:28,tree?52:lamp?36:22,p.p.tex);}
 }
 int vehicleNear=0,vehicleMid=0,vehicleFar=0;
 for(const auto& c:game.cars)if(nearPlayer(c.v.x,c.v.y)){
  if(!c.dead){
   bool interactive=(game.inCar>=0&& &c==&game.cars[game.inCar])||c.accessHold||c.doorLeft>.01f||c.doorRight>.01f||c.hood>.01f||c.trunk>.01f;
   auto lod=vehicle3d::detail(port::dist(c.v.x,c.v.y,game.x,game.y),interactive);
   if(lod==vehicle3d::Detail::Near)++vehicleNear;else if(lod==vehicle3d::Detail::Mid)++vehicleMid;else ++vehicleFar;
   drawVehicle3(c,lod);
  }
  else {auto v=c.v;float cs=std::cos(v.angle),sn=std::sin(v.angle);auto pt=[&](float x,float y){return WorldV{v.x+cs*y-sn*x,v.y+sn*y+cs*x,6};};color(1,1,1);worldQuad({pt(-26,40),pt(26,40),pt(26,-40),pt(-26,-40)},v.wreck>=0?v.wreck:v.tex);}
 }
 if(telemetryTime>=1)__android_log_print(ANDROID_LOG_INFO,"GTA","VEHICLE_LOD near=%d mid=%d far=%d",vehicleNear,vehicleMid,vehicleFar);
 for(auto& i:game.items)if(!i.taken&&nearPlayer(i.p.x,i.p.y)){color(1,1,1);upright3(i.p.x,i.p.y,20,20,i.p.tex,false,3+std::sin(game.clock*4.2f+i.p.bob)*2);}
 // Sort billboards from far to near; cutout depth prevents drawing through opaque walls.
 struct Actor3{float depth;int index;};std::vector<Actor3> actors;
 for(int i=0;i<int(game.peds.size());i++){auto& p=game.peds[i];if(nearPlayer(p.x,p.y)&&(!game.upper||game.inside(p.x,p.y)!=active))actors.push_back({camera3d::dot(WorldV{p.x,p.y,0}-followCam.eye,followCam.forward),i});}
 if(game.inCar<0||game.access.active()||!driverView)actors.push_back({camera3d::dot(WorldV{game.x,game.y,0}-followCam.eye,followCam.forward),-1});
 std::stable_sort(actors.begin(),actors.end(),[](auto a,auto b){return a.depth>b.depth;});
 // Keep a bounded 3D crowd budget, prioritizing nearby actors in the camera frustum.
 std::vector<std::pair<float,int>> npcCandidates;
 for(auto a:actors)if(a.index>=0){
  const auto& p=game.peds[a.index];float distance=port::dist(p.x,p.y,game.x,game.y),nx=0,ny=0;
  if(distance<=240&&followCam.project({p.x,p.y,18},nx,ny)&&std::abs(nx)<1.25f&&std::abs(ny)<1.6f)npcCandidates.emplace_back(distance,a.index);
 }
 std::sort(npcCandidates.begin(),npcCandidates.end());
 std::vector<unsigned char> npcDetailed(game.peds.size(),0);
 unsigned npcCount=std::min<std::size_t>(12,npcCandidates.size());
 for(unsigned j=0;j<npcCount;++j)npcDetailed[npcCandidates[j].second]=1;
 if(telemetryTime>=1)__android_log_print(ANDROID_LOG_INFO,"GTA","NPC_3D_COUNT detailed=%u candidates=%zu",npcCount,npcCandidates.size());

 for(auto a:actors){if(a.index>=0){auto& p=game.peds[a.index];if(npcDetailed[a.index]){drawNpc3(p);continue;}float angle=p.angle-followState.yaw;int state=p.windup>0?3:p.moving?(p.state==2?2:1):0;int t=anim(p.p.anim,angle,state,p.moving?p.phase/18:game.clock*2.4f);color(1,1,1);upright3(p.x,p.y,38,p.hp<=0?12:38,t,std::cos(angle)<0);}else{
 bool armed=game.weaponDrawn&&game.stats.weapon!=0,shoot=game.cooldown>.04f&&armed;float heading=armed?game.aim:game.angle;
 float reload=armed&&game.stats.reload>0?port::reloadProgress(game.stats.reload,port::weapons[game.stats.weapon].reload):-1.f;
 auto p=ragdoll.active()?ragdoll.pose():articulated::pose(game.walk,animClock.speed,armed,0,game.clock,shoot?game.cooldown/port::weapons[game.stats.weapon].cooldown:0,reload,animClock.phase,animClock.aim);
 if(!ragdoll.active()){articulated::refinePose(p,animClock.aim,reload);posture::apply(p,game.stance,armed);}
 bool meshRendered=articulatedMode&&drawAdrianMesh(heading,armed,reload,ragdoll.active()?&p:nullptr);
 if(!meshRendered&&game.inCar<0&&(!articulatedMode||!player3(p,heading,armed&&!ragdoll.active()))){color(1,1,1);upright3(game.x,game.y,38,38,anim("player",heading-followState.yaw,game.moving?1:0,game.walk/18),false,playerFloor3());}
 }}
 // Render the glass pass after opaque actors, with depth writes disabled.
 glDisable(GL_ALPHA_TEST);glDepthMask(GL_FALSE);
 std::vector<const port::Car*> glass;
 for(const auto& c:game.cars)if(!c.dead&&port::dist(c.v.x,c.v.y,game.x,game.y)<180)glass.push_back(&c);
 std::sort(glass.begin(),glass.end(),[](const auto* a,const auto* b){return camera3d::dot(WorldV{a->v.x,a->v.y,0}-followCam.eye,followCam.forward)>camera3d::dot(WorldV{b->v.x,b->v.y,0}-followCam.eye,followCam.forward);});
 for(auto* c:glass)drawVehicleGlass3(*c);
 glDepthMask(GL_TRUE);glEnable(GL_ALPHA_TEST);
 // Display projectile tracers at their actual approximate vertical height.
 glDisable(GL_ALPHA_TEST);glDepthMask(GL_FALSE);
 for(auto b:game.bullets)if(b.floor==game.upper&&nearPlayer(b.x,b.y)){float z=b.z*32*camera3d::characterScale+b.floor*building3d::floorHeight;GLfloat v[]={b.prevX,b.prevY,z,b.x,b.y,z};color(.95f,.8f,.32f);glVertexPointer(3,GL_FLOAT,0,v);glDrawArrays(GL_LINES,0,2);}
 glDisable(GL_DEPTH_TEST);glDepthMask(GL_TRUE);
 // Apply ambient night tint in screen space; local lights are still pending.
 auto tint=lighting::tint(game.clock);if(activeBuilding3()>=0)tint.a*=.28f;if(tint.a>.01f){glMatrixMode(GL_PROJECTION);glLoadIdentity();glOrthof(0,W,H,0,-1,1);glMatrixMode(GL_MODELVIEW);glLoadIdentity();color(tint.r*tint.a,tint.g*tint.a,tint.b*tint.a,tint.a);quad(0,0,W,H);}
 glClearColor(.09f,.12f,.17f,1);
 if(!cameraLogged){cameraLogged=true;__android_log_print(ANDROID_LOG_INFO,"GTA","CAMERA_3D pitch=22 fov=50 scale=0.76");}
}
struct Draw {float y;int kind,i;};
bool visible(float x,float y,float cx,float cy,float vw,float vh){return x>=cx-110&&y>=cy-110&&x<=cx+vw+110&&y<=cy+vh+110;}
}
extern "C" JNIEXPORT void JNICALL Java_com_urbanpixel_gtanative_MainActivity_nativeInit(JNIEnv*,jclass,jint,jint,jint){last=std::chrono::steady_clock::now();lighting::clear();totalFrames=0;if(!started){game.reset();menu.returnTitle();started=true;}glDisable(GL_DEPTH_TEST);glEnableClientState(GL_VERTEX_ARRAY);glEnable(GL_BLEND);glBlendFunc(GL_ONE,GL_ONE_MINUS_SRC_ALPHA);glClearColor(.09f,.12f,.17f,1);}
extern "C" JNIEXPORT void JNICALL Java_com_urbanpixel_gtanative_MainActivity_nativeRig(JNIEnv*e,jclass,jintArray a){std::vector<jint> v(e->GetArrayLength(a));e->GetIntArrayRegion(a,0,v.size(),v.data());tex.assign(v.begin(),v.end());int missing=0;for(auto t:tex)if(!t)missing++;__android_log_print(ANDROID_LOG_INFO,"GTA","TEXTURES_READY %zu missing=%d",tex.size(),missing);}
extern "C" JNIEXPORT void JNICALL Java_com_urbanpixel_gtanative_MainActivity_nativeLoadAdrian(JNIEnv* e,jclass,jobject assets){
 if(adrianCache.count())return;
 auto* manager=AAssetManager_fromJava(e,assets);
 if(!manager){__android_log_print(ANDROID_LOG_WARN,"GTA","ADRIAN_MESH_FALLBACK no asset manager");return;}
 auto* asset=AAssetManager_open(manager,"adrian_mesh.bin",AASSET_MODE_BUFFER);
 if(!asset){__android_log_print(ANDROID_LOG_WARN,"GTA","ADRIAN_MESH_FALLBACK no mesh asset");return;}
 auto length=AAsset_getLength(asset);
 bool ok=length>0&&length<=21*1024*1024&&adrianCache.load(AAsset_getBuffer(asset),std::size_t(length));
 AAsset_close(asset);
 __android_log_print(ok?ANDROID_LOG_INFO:ANDROID_LOG_WARN,"GTA","%s vertices=%u",ok?"ADRIAN_MESH_READY":"ADRIAN_MESH_FALLBACK",adrianCache.count());
}
extern "C" JNIEXPORT void JNICALL Java_com_urbanpixel_gtanative_MainActivity_nativeSize(JNIEnv*,jclass,jint w,jint h){W=std::max(1,int(w));H=std::max(1,int(h));glViewport(0,0,W,H);}
extern "C" JNIEXPORT void JNICALL Java_com_urbanpixel_gtanative_MainActivity_nativeInput(JNIEnv*,jclass,jfloat x,jfloat y,jboolean r,jboolean,jboolean f){if(f&&!input.fire)firePending=true;input={x,y,bool(r),bool(f)};}
extern "C" JNIEXPORT void JNICALL Java_com_urbanpixel_gtanative_MainActivity_nativeAim(JNIEnv*,jclass,jfloat x,jfloat y){float wx=viewX+(x/W+.5f)*viewW,wy=viewY+(y/H+.5f)*viewH;if(perspectiveActive){camera3d::V p;if(!followCam.ground(2*x/W,-2*y/H,p,playerFloor3()))return;wx=p.x;wy=p.y;}game.setAim(std::atan2(wy-game.y,wx-game.x));}
extern "C" JNIEXPORT void JNICALL Java_com_urbanpixel_gtanative_MainActivity_nativeReleaseAim(JNIEnv*,jclass){game.releaseAim();}
extern "C" JNIEXPORT void JNICALL Java_com_urbanpixel_gtanative_MainActivity_nativeToggle(JNIEnv*,jclass,jint a){
 auto p=menu.phase(game.stats.health);
 auto clear=[](){input={};firePending=false;game.releaseAim();sim.reset();};
 auto logStart=[](){driverView=false;followState.reset();cameraYaw=std::remainder(game.angle+camera3d::pi/2,2*camera3d::pi);cameraLogged=false;rigDirection.reset();animClock.reset(game.walk);telemetryTime=0;reportedAmmo=game.stats.pistol;__android_log_print(ANDROID_LOG_INFO,"GTA","GAMEPLAY_START x=%.2f y=%.2f ammo=%d",game.x,game.y,game.stats.pistol);};
 if(a==13){clear();ragdoll.reset();rigLogged=false;startOutdoor();menu.start();logStart();return;}
 if(a==14){clear();game.reset();menu.returnTitle();return;}
 if(a==15||a==5){clear();ragdoll.reset();rigLogged=false;startOutdoor();menu.start();logStart();return;}
 if(a==10){game.muted=!game.muted;return;}if(a==11){showMap=!showMap;return;}if(a==12){articulatedMode=!articulatedMode;rigDirection.reset();game.stance.reset();rigLogged=false;__android_log_print(ANDROID_LOG_INFO,"GTA","ART_MODE %d",int(articulatedMode));return;}if(a==16){showRig=!showRig;return;}if(a==19){if(game.stairTravel.active())return;perspectiveMode=!perspectiveMode;cameraLogged=false;return;}if(a==23){cameraYaw=std::remainder(cameraYaw+camera3d::pi/4,2*camera3d::pi);cameraLogged=false;return;}if(a==24){cameraYaw=std::remainder(game.angle+camera3d::pi/2,2*camera3d::pi);return;}
 if(a==0){clear();menu.toggle(game.stats.health);__android_log_print(ANDROID_LOG_INFO,"GTA","PHASE_CHANGE %d elapsed=%.2f",int(menu.phase(game.stats.health)),game.stats.elapsed);return;}
 if(p!=port::Phase::Playing)return;
 if(a==17||a==18){if(articulatedMode&&game.inCar<0&&!game.stairTravel.active()){bool ok=a==17?game.stance.jump():game.stance.toggleCrouch();if(ok)__android_log_print(ANDROID_LOG_INFO,"GTA","POSTURE action=%d crouch=%d",a,int(game.stance.crouchTarget));}return;}
 if(a>=20&&a<=22){game.select(a-20);return;}
 if(a==25){if(game.inCar>=0&&!game.access.active())driverView=!driverView;return;}if(a>=26&&a<=28){game.toggleCarPart(a-26);return;}
 if(a==1){if(perspectiveMode)game.requestCarAccess();else if(!game.access.active())game.carToggle();if(game.inCar>=0)game.stance.reset();__android_log_print(ANDROID_LOG_INFO,"GTA","CAR_STATE inCar=%d stolen=%d wanted=%d",game.inCar,game.stats.stolen,game.stats.wanted);}else if(a==2){if(game.inCar<0&&game.stats.startReload()){game.sound(11);game.floating(game.x,game.y-26,"RECARREGANDO...",0xfffbbf24);}}else if(a==3)game.select((game.stats.weapon+1)%(game.stats.hasSmg?3:2));else if(a==4)game.clock+=720;else if(a==6)zoom=zoom>1.6f?1.48f:2.0f;else if(a==7){game.continuousStairs=perspectiveMode;game.interact();}
}
extern "C" JNIEXPORT jintArray JNICALL Java_com_urbanpixel_gtanative_MainActivity_nativeSounds(JNIEnv*e,jclass){jintArray a=e->NewIntArray(game.sounds.size());if(!game.sounds.empty())e->SetIntArrayRegion(a,0,game.sounds.size(),game.sounds.data());game.sounds.clear();return a;}
extern "C" JNIEXPORT jfloatArray JNICALL Java_com_urbanpixel_gtanative_MainActivity_nativeEngineMix(JNIEnv* e,jclass){
 jfloat packet[12]={-1,0,0,0,0,0,-1,0,0,0,0,0};
 if(menu.phase(game.stats.health)==port::Phase::Playing&&!game.muted){
  std::array<int,2> selected{-1,-1};
  std::array<float,2> distances{1e9f,1e9f};
  if(game.inCar>=0&&!game.cars[game.inCar].dead){selected[0]=game.inCar;distances[0]=0;}
  for(int i=0;i<int(game.cars.size());++i){
   const auto& c=game.cars[i];if(c.dead||i==game.inCar||(!c.v.driver&&std::abs(c.v.speed)<1))continue;
   float d=port::dist(c.v.x,c.v.y,game.x,game.y);if(d>340)continue;
   if(d<distances[0]){distances[1]=distances[0];selected[1]=selected[0];distances[0]=d;selected[0]=i;}
   else if(d<distances[1]){distances[1]=d;selected[1]=i;}
  }
  for(int slot=0;slot<2;++slot){
   int i=selected[slot];if(i<0)continue;const auto&c=game.cars[i];bool own=i==game.inCar;
   float d=distances[slot],p=(perspectiveActive?camera3d::dot(WorldV{c.v.x-game.x,c.v.y-game.y,0},followCam.right):c.v.x-game.x)/std::max(65.f,d);
   float load=own?c.motion.throttle:std::clamp(.15f+std::abs(c.v.speed)/std::max(1.f,c.v.maxSpeed)*.55f,0.f,1.f);
   auto m=vehicleaudio::mix(vehicle3d::classify(c.v.kind),c.v.speed,c.v.maxSpeed,load,d,p,own,driverView);
   int o=slot*6;packet[o]=float(c.v.id);packet[o+1]=float(m.family);packet[o+2]=m.rpm;packet[o+3]=m.load;packet[o+4]=m.gain;packet[o+5]=m.pan;
  }
 }
 auto result=e->NewFloatArray(12);e->SetFloatArrayRegion(result,0,12,packet);return result;
}
extern "C" JNIEXPORT jintArray JNICALL Java_com_urbanpixel_gtanative_MainActivity_nativeStatus(JNIEnv* e,jclass){
 auto&s=game.stats;int hp=0,speed=0;if(game.inCar>=0){auto v=game.cars[game.inCar].v;hp=int(v.hp/std::max(1.f,v.maxHp)*100);speed=int(std::abs(v.speed)*.42f);}
 int v[]={s.health,s.armor,s.money,s.wanted,game.seen?1:game.disguised?2:0,s.weapon,s.weapon?s.mag():0,port::weapons[s.weapon].mag,s.reserve,s.reload>0?int(std::clamp(1-s.reload/port::weapons[s.weapon].reload,0.f,1.f)*100):-1,s.hasSmg?1:0,int(port::dayHour(game.clock)*60),game.inCar>=0?1:0,hp,speed,game.upper,int(menu.phase(s.health)),0,game.muted?1:0,int(fps+.5f),game.bestMoney,s.kills,s.respect,s.stolen,-1,0,int(s.elapsed),articulatedMode?1:0};
 jintArray a=e->NewIntArray(sizeof(v)/sizeof(v[0]));e->SetIntArrayRegion(a,0,sizeof(v)/sizeof(v[0]),v);return a;
}
extern "C" JNIEXPORT void JNICALL Java_com_urbanpixel_gtanative_MainActivity_nativeBest(JNIEnv*,jclass,jint best){game.bestMoney=std::max(game.bestMoney,int(best));}
extern "C" JNIEXPORT jobjectArray JNICALL Java_com_urbanpixel_gtanative_MainActivity_nativeText(JNIEnv*e,jclass){
 std::string context;
 if(game.inCar>=0)context=game.cars[game.inCar].v.kind;
 else if(port::dist(game.x,game.y,1646,368)<=46)context="Ammunation · $150";
 else if(port::dist(game.x,game.y,400,1502)<=56)context="Pay'n'Spray · $250";
 else {int room=game.playerBuilding();if(room>=0){auto f=original::facilities[room];if(f.stairs&&port::dist(game.x,game.y,f.sx,f.sy)<=30)context=game.upper?"Descer escada":"Subir escada";}if(context.empty())for(auto c:game.cars)if(!c.dead&&port::dist(game.x,game.y,c.v.x,c.v.y)<72){context="Entrar no veículo";break;}}
 jobjectArray a=e->NewObjectArray(5,e->FindClass("java/lang/String"),nullptr);const char* v[]={"MUNDO ABERTO","Explore Vice Pixel livremente.","",context.c_str(),game.noticeTime>0?game.notice.c_str():""};for(int i=0;i<5;i++){jstring s=e->NewStringUTF(v[i]);e->SetObjectArrayElement(a,i,s);e->DeleteLocalRef(s);}return a;
}
extern "C" JNIEXPORT jobjectArray JNICALL Java_com_urbanpixel_gtanative_MainActivity_nativeLabels(JNIEnv*e,jclass){
 std::vector<std::string> labels;
 auto add=[&](float x,float y,float alpha,uint32_t col,bool bubble,const std::string&text){
  if(x<viewX||x>viewX+viewW||y<viewY||y>viewY+viewH||labels.size()>=80)return;
  float sx=(x-viewX)/viewW,sy=(y-viewY)/viewH;if(perspectiveActive){float nx,ny;if(!followCam.project({x,y,34},nx,ny)||std::abs(nx)>1||std::abs(ny)>1)return;sx=(nx+1)*.5f;sy=(1-ny)*.5f;}
  labels.push_back(std::to_string(sx)+"\t"+std::to_string(sy)+"\t"+std::to_string(alpha)+"\t"+std::to_string(col)+"\t"+(bubble?"1":"0")+"\t"+text);
 };
 if(menu.phase(game.stats.health)==port::Phase::Playing){
  for(auto&f:game.floatingTexts)add(f.x,f.y,std::min(1.f,f.life/.4f),f.color,false,f.text);
  for(auto&p:game.peds)if(p.hp>0&&p.speechTimer>0&&!game.upper)add(p.x,p.y-34,1,0xfff8fafc,true,p.speechText);
 }
 auto arr=e->NewObjectArray(labels.size(),e->FindClass("java/lang/String"),nullptr);
 for(int i=0;i<int(labels.size());i++){auto st=e->NewStringUTF(labels[i].c_str());e->SetObjectArrayElement(arr,i,st);e->DeleteLocalRef(st);}return arr;
}
extern "C" JNIEXPORT void JNICALL Java_com_urbanpixel_gtanative_MainActivity_nativeFrame(JNIEnv*,jclass){
 auto now=std::chrono::steady_clock::now();float dt=std::chrono::duration<float>(now-last).count();last=now;perfTime+=dt;perfFrames++;if(perfTime>=1){fps=perfFrames/perfTime;perfFrames=0;perfTime=0;}if(++totalFrames==120)__android_log_print(ANDROID_LOG_INFO,"GTA","RUNTIME_READY fps=%.1f",fps);auto phase=menu.phase(game.stats.health);if(phase==port::Phase::Playing)sim.advance(dt,[&](float tick){
 auto controls=input;controls.fire=controls.fire||firePending;firePending=false;if(perspectiveActive&&game.inCar<0){float c=std::cos(followState.yaw),s=std::sin(followState.yaw),x=controls.x,y=controls.y;controls.x=c*x-s*y;controls.y=s*x+c*y;}game.continuousStairs=perspectiveMode;game.step(controls,tick);
 if(game.inCar>=0)animClock.reset(game.walk);else animClock.step(tick,game.moving?game.stance.speed(game.running?245.f:175.f):0.f,game.walk,game.weaponDrawn&&game.stats.weapon!=0);
 if(game.stats.health<=0&&articulatedMode&&!ragdoll.active())ragdoll.begin(articulated::pose(game.walk,0,false,0,game.clock,0),{.25f,-.5f,.1f});
 });else if(phase==port::Phase::Title){firePending=false;sim.advance(dt,[&](float tick){game.ambient(tick);});tour+=std::min(dt,.25f);}else if(phase==port::Phase::Defeat&&articulatedMode){firePending=false;if(!ragdoll.active())ragdoll.begin(articulated::pose(game.walk,0,false,0,game.clock,0),{.25f,-.5f,.1f});sim.advance(dt,[&](float tick){ragdoll.step(tick);});}else{sim.reset();firePending=false;}
 if(phase==port::Phase::Playing){telemetryTime+=dt;if(reportedAmmo<0)reportedAmmo=game.stats.pistol;if(game.stats.pistol<reportedAmmo)__android_log_print(ANDROID_LOG_INFO,"GTA","FIRE_OBSERVED ammo=%d",game.stats.pistol);reportedAmmo=game.stats.pistol;}
 updateMarketDoor(dt);
 perspectiveActive=perspectiveMode&&phase!=port::Phase::Title;
 if(perspectiveActive){if(game.inCar<0)driverView=false;followState.step(game.x,game.y,game.inCar>=0?game.angle+camera3d::pi/2:cameraYaw,activeBuilding3()>=0?48.f:(zoom>1.6f?camera3d::closeDistance:camera3d::followDistance),dt);followCam.configure(followState.x,followState.y,followState.yaw,followState.distance,float(W)/H,playerFloor3(),activeBuilding3()>=0?52.f:camera3d::pitchDegrees);float safe=cameraClearance(followCam,followState.distance);if(safe<followState.distance)followCam.configure(followState.x,followState.y,followState.yaw,safe,float(W)/H,playerFloor3(),activeBuilding3()>=0?52.f:camera3d::pitchDegrees);if(driverView&&game.inCar>=0&&!game.access.active()){
 auto v=game.cars[game.inCar].v;auto k=vehicle3d::classify(v.kind);auto spec=vehicle3d::spec(k);auto cabin=vehicle3d::cabin(k);auto pos=game.carWorld(v,{cabin.eyeX,cabin.eyeY});
 followCam.driver(pos.x,pos.y,cabin.eyeZ,v.angle,float(W)/H);
 }viewX=game.x-900;viewY=game.y-900;viewW=viewH=1800;game.setCamera(viewX,viewY,viewW,viewH);drawPerspective();if(phase==port::Phase::Playing&&showMap)drawMinimap();if(phase==port::Phase::Playing&&telemetryTime>=1){telemetryTime=0;__android_log_print(ANDROID_LOG_INFO,"GTA","PLAY_STATE x=%.2f y=%.2f ammo=%d hp=%d fps=%.1f reserve=%d elapsed=%.2f inCar=%d",game.x,game.y,game.stats.pistol,game.stats.health,fps,game.stats.reserve,game.stats.elapsed,game.inCar);}return;}
 followState.reset();glClear(GL_COLOR_BUFFER_BIT);float scale=zoom*std::max(1.f,H/540.f),vw=W/scale,vh=H/scale;float focusX=game.x,focusY=game.y;if(phase==port::Phase::Title){focusX=1100+std::cos(tour*.2f)*380;focusY=810+std::sin(tour*.15f)*280;}float cx=std::clamp(focusX-vw/2,0.f,std::max(0.f,city::width-vw)),cy=std::clamp(focusY-vh/2,0.f,std::max(0.f,city::height-vh));
 viewX=cx;viewY=cy;viewW=vw;viewH=vh;game.setCamera(cx,cy,vw,vh);glMatrixMode(GL_PROJECTION);glLoadIdentity();glOrthof(cx,cx+vw,cy+vh,cy,-1,1);glMatrixMode(GL_MODELVIEW);glLoadIdentity();
 color(1,1,1);for(auto t:original::tiles)if(t.x+t.w>=cx&&t.x<=cx+vw&&t.y+t.h>=cy&&t.y<=cy+vh)quad(t.x,t.y,t.w,t.h,t.tex);
 int inside=(phase==port::Phase::Playing||phase==port::Phase::Paused)?game.inside(game.x,game.y,game.inCar>=0?0:6):-1;std::vector<Draw> q;q.reserve(256);int j=0;
 for(auto b:original::buildings){if(j==inside&&b.inside>=0){int tx=game.upper&&b.upper>=0?b.upper:b.inside;auto m=original::textures[tx];quad(b.x,b.y,m.w,m.h,tx);}else if(b.x+b.w>=cx-90&&b.x<=cx+vw+90&&b.y+b.h>=cy-90&&b.y<=cy+vh+90)q.push_back({b.sort,0,j});j++;}
 color(.41f,.42f,.42f,.42f);for(auto s:trafficArt.bars)if(visible(s.x,s.y,cx,cy,vw,vh)&&port::signal(s.node,game.clock,s.ns)!=2)quad(s.x,s.y,s.w,s.h);
 for(int i=0;i<int(trafficArt.poles.size());i++){auto p=trafficArt.poles[i];if(visible(p.x,p.y,cx,cy,vw,vh))q.push_back({p.y+2,6,i});}
 j=0;for(auto p:game.props){if((!p.broken||port::eq(p.p.kind,"palm"))&&visible(p.p.x,p.p.y,cx,cy,vw,vh))q.push_back({p.p.y+(port::eq(p.p.kind,"lamp")?2.f:4.f),1,j});j++;}
 for(int i=0;i<int(game.cars.size());i++){auto v=game.cars[i].v;int room=i==game.inCar?-1:game.inside(v.x,v.y,4);if(visible(v.x,v.y,cx,cy,vw,vh)&&(room<0||(room==inside&&!game.upper)))q.push_back({v.y+16,2,i});}
 for(int i=0;i<int(game.peds.size());i++){auto&p=game.peds[i];int room=game.inside(p.x,p.y,-2);if(visible(p.x,p.y,cx,cy,vw,vh)&&(room<0||(room==inside&&!game.upper)))q.push_back({p.y+original::characterSortOffset,3,i});}
 for(int i=0;i<int(game.items.size());i++){auto&p=game.items[i];int room=game.inside(p.p.x,p.p.y,6);if(!p.taken&&(room<0||(room==inside&&!game.upper))&&visible(p.p.x,p.p.y,cx,cy,vw,vh))q.push_back({p.p.y+8,4,i});}
 if(game.inCar<0)q.push_back({game.y+original::characterSortOffset,5,0});std::stable_sort(q.begin(),q.end(),[](auto a,auto b){auto order=[](int k){return k==0?0:k==1||k==4||k==6?1:k==2?2:k==3?3:4;};return a.y<b.y||(a.y==b.y&&order(a.kind)<order(b.kind));});
 for(auto d:q){color(1,1,1);switch(d.kind){
 case 0:{auto b=original::buildings[d.i];int tx=!game.open(d.i)&&b.closed>=0?b.closed:b.roof;if(tx>=0){auto m=original::textures[tx];quad(b.x,b.y,m.w,m.h,tx);}if(!game.open(d.i)&&b.closed<0)for(auto s:original::shutters)if(s.building==d.i){color(24/255.f,27/255.f,36/255.f);quad(s.x-1,s.y-1,s.w+2,s.h+2);if(s.house)color(82/255.f,41/255.f,22/255.f);else color(100/255.f,116/255.f,139/255.f);quad(s.x,s.y,s.w,s.h);}break;}
 case 1:{auto p=game.props[d.i].p;bool tree=port::eq(p.kind,"palm"),lamp=port::eq(p.kind,"lamp");bool bench=port::eq(p.kind,"bench"),hydrant=port::eq(p.kind,"hydrant");float w=tree?40:lamp||bench?28:hydrant?20:22,h=tree?52:lamp?36:22,top=tree?44:lamp?34:bench?12:13;if(tree)quad(p.x-10,p.y-3,20,9,original::shadow);else if(lamp)quad(p.x-6,p.y-3,12,6,original::shadow);else if(bench)quad(p.x-13,p.y-5,26,14,original::shadow);else quad(p.x-8,p.y+3,16,7,original::shadow);quad(p.x-w/2,p.y-top,w,h,p.tex);break;}
 case 2:{auto c=game.cars[d.i];auto v=c.v;glPushMatrix();glTranslatef(v.x,v.y,0);glRotatef((v.angle+port::pi/2)*180/port::pi,0,0,1);quad(-16,-29,36,64,original::shadow);quad(-26,-40,52,80,c.dead&&v.wreck>=0?v.wreck:v.tex);if(!c.dead&&v.driver){bool moto=port::eq(v.kind,"moto");if(port::night(game.clock)>=.25f){color(1,.95f,.8f);if(moto)quad(-3,-34,6,4);else{quad(-13,-34,5,4);quad(8,-34,5,4);}}float a=v.speed<8?.85f:.55f;color(.94f*a,.27f*a,.27f*a,a);if(moto)quad(-3,28,6,3);else{quad(-13,30,5,3);quad(8,30,5,3);}}bool nearby=game.danger>0&&port::dist(v.x,v.y,game.x,game.y)<520;bool emergency=!c.dead&&((port::eq(v.kind,"police")||port::eq(v.kind,"swat"))?(game.stats.wanted>0||nearby):port::eq(v.kind,"ambulance")&&nearby);if(emergency){bool red=std::sin(game.clock*14+v.id)>0;color(red?.39f:.10f,red?.11f:.21f,red?.11f:.42f,.42f);disk(red?-7:7,-4,17,17);}glPopMatrix();break;}
 case 3:{auto&p=game.peds[d.i];actor(p.p.anim,p.x,p.y,p.angle,p.windup>0?3:p.moving?(p.state==2?2:1):0,p.moving?p.phase/(p.state==2?20:18):game.clock*2.4f,p.hp<=0,p.hp<=0?std::clamp(p.ko/3,.25f,1.f):1.f,p.hitFlash,p.p.kind);break;}
 case 4:{auto&p=game.items[d.i].p;quad(p.x-11,p.y+7,22,10,original::shadow);quad(p.x-16,p.y-16+std::sin(game.clock*4.2f+p.bob)*4,32,32,p.tex);break;}
 case 5:{bool shooting=game.cooldown>.04f&&game.stats.weapon!=0;bool armed=game.weaponDrawn&&game.stats.weapon!=0;float heading=armed?game.aim:game.angle;auto p=ragdoll.active()?ragdoll.pose():articulated::pose(game.walk,animClock.speed,armed,0,game.clock,shooting?game.cooldown/port::weapons[game.stats.weapon].cooldown:0,armed&&game.stats.reload>0?port::reloadProgress(game.stats.reload,port::weapons[game.stats.weapon].reload):-1.f,animClock.phase,animClock.aim);
 if(articulatedMode&&!ragdoll.active()){articulated::refinePose(p,animClock.aim,game.stats.reload>0?1.f:-1.f);posture::apply(p,game.stance,armed);}
 if(!articulatedMode||!drawArticulated(p,game.x,game.y,heading,armed&&!ragdoll.active(),game.hitFlash)){int state=shooting?3:game.moving?(game.running?2:1):0;actor("player",game.x,game.y,shooting?game.aim:game.angle,state,game.moving?game.walk/(game.running?20:18):game.clock*2.4f,game.stats.health<=0,1,game.hitFlash);}if(showRig&&phase==port::Phase::Playing)rigOverlay(p,game.x,game.y,heading);break;}
 case 6:{auto p=trafficArt.poles[d.i];int state=port::signal(p.node,game.clock,p.ns);const int glow[]={original::fx_signal_glow_0,original::fx_signal_glow_1,original::fx_signal_glow_2};quad(p.x-6,p.y-2,12,6,original::shadow);if(original::fx_signal>=0)quad(p.x-5,p.y-34,34,36,original::fx_signal);else{color(.06f,.09f,.13f);quad(p.x-5,p.y-16,10,18);}if(glow[state]>=0){color(1,1,1);auto m=original::textures[glow[state]];quad(p.x+11,p.y-22,m.w,m.h,glow[state]);}else{color(state==2?.13f:1,state==0?.17f:state==1?.8f:.77f,.18f);quad(p.x+16,p.y-17,6,6);}break;}
 }}
 if(phase==port::Phase::Playing&&!game.upper){int telegraphs=0;for(auto&p:game.peds){if(p.hp<=0||!visible(p.x,p.y,cx,cy,vw,vh))continue;int room=game.inside(p.x,p.y);if(room>=0&&room!=inside)continue;if(p.windup>0&&telegraphs<3&&(!port::eq(p.p.kind,"cop")||game.stats.wanted)){color(.52f,.15f,.15f,.55f);glLineWidth(1.75f);line(p.x,p.y,game.x,game.y);telegraphs++;}if(p.reload>0){color(.06f,.09f,.16f);quad(p.x-14,p.y-30,28,5);color(.98f,.75f,.14f);quad(p.x-13,p.y-29,26*port::reloadProgress(p.reload,p.p.reload),3);}}}
 if(game.inCar<0&&game.stats.reload>0){color(.06f,.09f,.16f);quad(game.x-16,game.y-33,32,6);color(.22f,.74f,.97f);quad(game.x-15,game.y-32,30*port::reloadProgress(game.stats.reload,port::weapons[game.stats.weapon].reload),4);}
 if(game.melee>0){color(.99f,.90f,.54f);glLineWidth(4);for(int i=0;i<12;i++){float a=game.aim-.8f+i*1.6f/12,b=a+1.6f/12;line(game.x+34*std::cos(a),game.y+34*std::sin(a),game.x+34*std::cos(b),game.y+34*std::sin(b));}}
 if(phase==port::Phase::Playing&&telemetryTime>=1){telemetryTime=0;__android_log_print(ANDROID_LOG_INFO,"GTA","PLAY_STATE x=%.2f y=%.2f ammo=%d hp=%d fps=%.1f reserve=%d elapsed=%.2f inCar=%d",game.x,game.y,game.stats.pistol,game.stats.health,fps,game.stats.reserve,game.stats.elapsed,game.inCar);}
 if(inside>=0){auto b=original::buildings[inside];float ax=b.x,ay=b.y,bx=b.x+b.w,by=b.y+b.h;
 color(5/255.f*.56f,8/255.f*.56f,16/255.f*.56f,.56f);
 if(ay>cy)quad(cx,cy,vw,ay-cy);if(cy+vh>by)quad(cx,by,vw,cy+vh-by);
 if(ax>cx)quad(cx,ay,ax-cx,b.h);if(cx+vw>bx)quad(bx,ay,cx+vw-bx,b.h);}
 glLineWidth(2.2f);for(auto b:game.bullets)if(b.floor==game.upper&&visible(b.x,b.y,cx,cy,vw,vh)){
  if(b.player)color(253/255.f*.55f,224/255.f*.55f,71/255.f*.55f,.55f);
  else if(b.allied)color(96/255.f*.6f,165/255.f*.6f,250/255.f*.6f,.6f);
  else color(248/255.f*.6f,113/255.f*.6f,113/255.f*.6f,.6f);
  line(b.prevX,b.prevY,b.x,b.y);
 }
  for(auto e:game.explosions){float p=std::clamp(e.life/.55f,0.f,1.f),sz=(1+(1-p)*.8f)*68*1.35f,a=std::min(1.f,p*1.6f);color(a,a,a,a);quad(e.x-sz/2,e.y-sz/2,sz,sz,original::fx_explosion);}
 for(auto b:game.bullets)if(b.floor==game.upper&&visible(b.x,b.y,cx,cy,vw,vh)){int tx=b.kind==1?original::fx_bullet_1:b.kind==2?original::fx_bullet_2:original::fx_bullet_0;float bw=b.kind==1?22:16;glPushMatrix();glTranslatef(b.x,b.y,0);glRotatef(std::atan2(b.vy,b.vx)*180/port::pi,0,0,1);color(1,1,1);quad(-bw/2,-5,bw,10,tx);glPopMatrix();}
 for(auto f:game.flashes){float a=std::clamp(f.life/.065f,0.f,1.f);glPushMatrix();glTranslatef(f.x,f.y,0);glRotatef(f.angle*180/port::pi,0,0,1);color(a,a,a,a);quad(-8,-11,22,22,original::fx_bullet_3);glPopMatrix();}
 for(auto p:game.particles)if(p.life>0&&visible(p.x,p.y,cx,cy,vw,vh)){float raw=std::clamp(p.life/p.maxLife,0.f,1.f),a=raw>.75f?1:raw>.5f?.75f:raw>.25f?.5f:.25f;auto c=original::particleColors[std::clamp(p.kind,0,5)];color(c.r*a,c.g*a,c.b*a,a);quad(p.x-p.size/2,p.y-p.size/2,p.size,p.size);}
 
 
 lighting::draw(game,cx,cy,vw,vh,inside);
 if(phase==port::Phase::Playing&&showMap)drawMinimap();
}
