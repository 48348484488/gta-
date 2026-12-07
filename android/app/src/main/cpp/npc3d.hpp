#pragma once
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <string_view>
namespace npc3d {
struct V {float x,y,z;};
inline V operator+(V a,V b){return {a.x+b.x,a.y+b.y,a.z+b.z};}
inline V operator-(V a,V b){return {a.x-b.x,a.y-b.y,a.z-b.z};}
inline V operator*(V a,float b){return {a.x*b,a.y*b,a.z*b};}
inline float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
inline V cross(V a,V b){return {a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
inline V unit(V a){return a*(1/std::max(.0001f,std::sqrt(dot(a,a))));}
struct RGB {float r,g,b;};
struct Profile {float height,width,hips;RGB skin,shirt,pants,hair;int hairStyle;bool uniform;};
inline constexpr std::array<Profile,12> profiles={{
 {36,.92f,1.05f,{.75f,.51f,.36f},{.27f,.49f,.61f},{.20f,.23f,.30f},{.12f,.08f,.06f},0,false},
 {34,.82f,1.12f,{.61f,.39f,.27f},{.66f,.24f,.32f},{.25f,.25f,.28f},{.09f,.06f,.05f},2,false},
 {39,1.12f,1.06f,{.39f,.23f,.16f},{.76f,.70f,.52f},{.32f,.29f,.22f},{.06f,.05f,.04f},1,false},
 {35,.86f,1.02f,{.87f,.67f,.51f},{.34f,.55f,.35f},{.19f,.26f,.38f},{.45f,.29f,.13f},2,false},
 {37,1.02f,.94f,{.68f,.45f,.31f},{.70f,.72f,.72f},{.26f,.31f,.37f},{.16f,.12f,.09f},0,false},
 {35,.96f,1.08f,{.48f,.29f,.20f},{.48f,.31f,.59f},{.20f,.22f,.25f},{.08f,.06f,.04f},3,false},
 {38,1.07f,1.f,{.78f,.56f,.40f},{.12f,.21f,.34f},{.13f,.17f,.24f},{.10f,.09f,.08f},1,true},
 {37,1.02f,1.f,{.43f,.26f,.17f},{.12f,.21f,.34f},{.13f,.17f,.24f},{.07f,.06f,.05f},1,true},
 {38,1.06f,1.f,{.56f,.35f,.23f},{.30f,.13f,.33f},{.17f,.19f,.22f},{.10f,.07f,.05f},1,false},
 {36,.96f,1.f,{.73f,.51f,.36f},{.31f,.15f,.37f},{.33f,.28f,.22f},{.14f,.10f,.08f},0,false},
 {40,1.16f,1.05f,{.68f,.45f,.31f},{.16f,.16f,.19f},{.12f,.13f,.16f},{.08f,.06f,.05f},1,false},
 {37,1.f,1.f,{.80f,.58f,.42f},{.24f,.31f,.38f},{.24f,.22f,.20f},{.22f,.14f,.09f},0,false}
}};
inline unsigned variant(int id,std::string_view role){unsigned n=std::uint32_t(id)*2654435761u;if(role=="cop")return 6+n%2;if(role=="gangster")return 8+n%2;if(role=="boss")return 10;if(role=="vinnie")return 11;return n%6;}
inline constexpr unsigned gaitFrames=8,poseCount=21,aimPose=9,fallenPose=10,runStart=11,blinkPose=19,talkPose=20;
inline unsigned pose(float phase,bool moving,bool aiming,bool fallen,bool running=false,bool blinking=false,bool speaking=false){
 if(fallen)return fallenPose;
 if(aiming)return aimPose;
 if(!moving||!std::isfinite(phase))return speaking?talkPose:blinking?blinkPose:0;
 float t=std::fmod(phase,8.f);if(t<0)t+=8;return (running?runStart:1)+unsigned(t)%8;
}
inline bool gait(unsigned f){return (f>=1&&f<=gaitFrames)||(f>=runStart&&f<runStart+gaitFrames);}
inline unsigned nextGait(unsigned f){return f==gaitFrames?1:f==runStart+gaitFrames-1?runStart:f+1;}
inline constexpr float pi=3.14159265358979323846f;
// A full-volume body falls around its horizontal axis; no flattened vertices.
inline float fallAngle(float age){float t=std::clamp(age/.72f,0.f,1.f);return 90.f*t*t*(3.f-2.f*t);}
inline float rotatedHeight(V v,float degrees){float a=degrees*pi/180.f;return v.z*std::cos(a)-v.x*std::sin(a);}

template<class Emit> void mesh(unsigned profile,unsigned frame,Emit emit,bool lowDetail=false){
 auto p=profiles[profile%profiles.size()];frame=std::min(frame,poseCount-1);bool fallen=frame==fallenPose,aim=frame==aimPose,walk=gait(frame),run=frame>=runStart&&frame<runStart+gaitFrames,blink=frame==blinkPose,talk=frame==talkPose;
 float a=walk?2*pi*(frame-(run?runStart:1))/gaitFrames:0,s=walk?std::sin(a):0,bob=walk?(run?.85f:.55f)*std::cos(a*2):0;
 auto vertex=[&](V q,RGB c,float light){q.x*=p.height/36;q.y*=p.height/36;q.z*=p.height/36;if(run)q.x+=std::max(0.f,q.z-19.f)*.12f;emit(q,c,light);};
 auto tri=[&](V x,V y,V z,RGB c){V n=unit(cross(y-x,z-x));float light=.65f+.35f*std::abs(dot(n,unit({.4f,-.6f,1.f})));vertex(x,c,light);vertex(y,c,light);vertex(z,c,light);};
 // Elliptical limb surfaces and capped cross sections, without separate draw calls.
 auto tube=[&](V a,V b,float r0,float r1,float depth,RGB c,int sides=8){if(lowDetail)sides=std::max(4,sides/2);V axis=unit(b-a),u=unit(cross(axis,std::abs(axis.z)>.9f?V{0,1,0}:V{0,0,1})),v=cross(axis,u);auto ring=[&](V q,float radius,int i){float t=2*pi*i/sides;return q+u*(std::cos(t)*radius)+v*(std::sin(t)*radius*depth);};for(int i=0;i<sides;++i){V x=ring(a,r0,i),y=ring(a,r0,i+1),z=ring(b,r1,i+1),w=ring(b,r1,i);tri(x,y,z,c);tri(x,z,w,c);tri(a,y,x,c);tri(b,w,z,c);}};
 auto oval=[&](V center,V r,RGB c,int sides=8,int rings=4){if(lowDetail){sides=std::max(4,sides/2);rings=std::max(3,rings-2);}auto q=[&](int j,int i){float lat=pi*j/rings,lon=2*pi*i/sides;return center+V{r.x*std::sin(lat)*std::cos(lon),r.y*std::sin(lat)*std::sin(lon),r.z*std::cos(lat)};};for(int j=0;j<rings;++j)for(int i=0;i<sides;++i){V x=q(j,i),y=q(j,i+1),z=q(j+1,i+1),w=q(j+1,i);if(j>0)tri(x,y,z,c);if(j<rings-1)tri(x,z,w,c);}};
 RGB shoe{.12f,.12f,.13f};float w=p.width,h=p.hips;
 oval({0,0,20+bob},{2.7f,3.2f*h,3.8f},p.pants);
 tube({0,0,20+bob},{0,0,28+bob},2.15f*h,2.55f*w,1.48f,p.shirt,12);
 oval({0,0,28+bob},{2.25f,3.75f*w,2.1f},p.shirt);
 tube({0,0,28+bob},{0,0,30.8f+bob},1.05f,1.02f,.9f,p.skin);
 // Jaw and cheeks are separate volumes; eyes, brows and lips sit on the facial surface.
 float faceWidth=1.48f+.18f*(w-1.f);
 oval({.15f,0,33+bob},{1.75f,faceWidth,2.56f},p.skin,14,6);
 oval({.42f,0,31.8f+bob},{1.22f,faceWidth*.78f,1.25f},p.skin,10,4);
 oval({1.83f,0,33+bob},{.40f,.28f,.47f},p.skin,8,4);
 RGB lip{p.skin.r*.74f,p.skin.g*.57f,p.skin.b*.57f};
 for(float side:{-1.f,1.f}){
  oval({.05f,side*faceWidth,33+bob},{.42f,.26f,.64f},p.skin,8,4);
  oval({1.73f,side*.65f,33.53f+bob},{.15f,.32f,blink?.035f:.15f},blink?lip:RGB{.87f,.85f,.79f},8,3);
  if(!blink)oval({1.87f,side*.65f,33.53f+bob},{.045f,.115f,.115f},{.13f,.10f,.08f},6,3);
  tube({1.65f,side*.34f,33.91f+bob},{1.65f,side*.94f,33.86f+bob},.055f,.045f,1.f,p.hair,6);
 }
 oval({1.68f,0,32.11f+bob},{.09f,.53f,talk?.18f:.055f},lip,8,4);
 if(talk)oval({1.76f,0,32.11f+bob},{.04f,.38f,.11f},{.20f,.09f,.08f},8,3);
 oval({-.12f,0,34.65f+bob},{1.75f,1.63f,1.35f},p.hair,10,4);
 if(p.hairStyle>=2){oval({-.85f,0,32.3f+bob},{1.05f,1.65f,p.hairStyle==3?3.3f:2.3f},p.hair);for(float side:{-1.f,1.f})oval({-.25f,side*1.3f,32.7f+bob},{.75f,.47f,1.6f},p.hair,8,4);}
 else if(p.hairStyle==1)for(float side:{-1.f,1.f})oval({-.35f,side*1.32f,34.1f+bob},{.85f,.36f,.85f},p.hair,8,3);
 // Belt, neckline and two sleeve hems remain integrated into the same vertex batch.
 RGB seam{p.shirt.r*.72f,p.shirt.g*.72f,p.shirt.b*.72f};
 tube({0,0,19.9f+bob},{0,0,20.4f+bob},2.24f*h,2.24f*h,1.48f,shoe,12);
 tube({0,0,28.55f+bob},{0,0,28.85f+bob},1.24f,1.19f,.94f,seam,10);
 if(p.uniform){oval({0,0,35+bob},{1.8f,1.8f,.65f},p.shirt);oval({1.2f,0,34.8f+bob},{1.2f,1.6f,.20f},shoe);oval({2.3f,-1.2f,26+bob},{.12f,.4f,.52f},{.8f,.67f,.24f},6,3);}
 for(float side:{-1.f,1.f}){float swing=s*side*(run?1.65f:1.f),lift=walk?std::max(0.f,std::cos(a+(side>0?pi:0)))*(run?3.5f:1.7f):0;V hip{0,side*1.7f*h,19+bob},knee{fallen?(side>0?2.1f:.6f):swing*2.3f,side*1.7f*h,10+lift*.4f},ankle{fallen?(side>0?.8f:-1.1f):swing*4.6f,side*(fallen?2.15f:1.8f)*h,1.5f+lift};tube(hip,knee,1.65f,1.2f,.92f,p.pants);tube(knee,ankle,1.2f,.8f,.92f,p.pants);oval(ankle+V{.8f,0,-.35f},{1.9f,.94f,.85f},shoe);
  V shoulder{0,side*3.75f*w,27.5f+bob},elbow{aim?4.1f:-swing*1.8f,side*(aim?2.f:4.15f)*w,aim?26.f:22.f+bob},hand{aim?7.f:run?2.f-swing*2.8f:-swing*3.5f,side*(aim?.65f:4.05f)*w,aim?26.5f:run?23.f+bob:17.5f+bob};
  if(fallen){elbow={side>0?1.2f:-.6f,side*5.1f*w,23.6f};hand={side>0?3.1f:.5f,side*6.6f*w,20.7f};}
  V cuff=shoulder+(elbow-shoulder)*.43f;tube(shoulder,cuff,1.35f,1.1f,.94f,p.shirt);tube(cuff,elbow,1.05f,.87f,.94f,p.uniform?p.shirt:p.skin);tube(elbow,hand,.87f,.57f,.9f,p.skin);oval(hand,{.65f,.48f,.78f},p.skin,6,3);
 }
 if(aim)tube({6.4f,0,26.7f},{9.f,0,26.7f},.38f,.38f,.8f,shoe,4);
}
}
