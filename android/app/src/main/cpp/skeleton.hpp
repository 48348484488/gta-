#pragma once
#include <array>
#include <algorithm>
#include <cmath>
namespace skeleton {
struct V {float x=0,y=0,z=0;};
inline V operator+(V a,V b){return {a.x+b.x,a.y+b.y,a.z+b.z};}
inline V operator-(V a,V b){return {a.x-b.x,a.y-b.y,a.z-b.z};}
inline V operator*(V a,float b){return {a.x*b,a.y*b,a.z*b};}
inline float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
inline V cross(V a,V b){return {a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
inline float len(V a){return std::sqrt(dot(a,a));}
inline V unit(V a){float l=len(a);return l>1e-6f?a*(1/l):V{0,0,1};}
struct Pose {std::array<V,16> j{};};
struct Bone {int a,b;float radius;};
inline constexpr Bone bones[]={{0,1,.13f},{1,2,.15f},{2,3,.10f},{2,4,.08f},{4,5,.055f},{5,6,.045f},{2,7,.08f},{7,8,.055f},{8,9,.045f},{0,10,.08f},{10,11,.075f},{11,12,.055f},{0,13,.08f},{13,14,.075f},{14,15,.055f}};
inline void solve(V root,V target,V pole,float a,float b,V& joint,V& end){
 V dir=unit(target-root);float d=std::clamp(len(target-root),std::abs(a-b)+.001f,a+b-.001f);
 float along=(a*a-b*b+d*d)/(2*d),h=std::sqrt(std::max(0.f,a*a-along*along));
 V normal=pole-dir*dot(pole,dir);if(len(normal)<1e-5f)normal=cross(dir,V{1,0,0});if(len(normal)<1e-5f)normal=cross(dir,V{0,1,0});
 joint=root+dir*along+unit(normal)*h;end=root+dir*d;
}
inline Pose make(float distance,float speed,bool firing,float relative=0,float phaseOverride=-1.f,float aimWeight=-1.f){
 Pose p;auto&j=p.j;float moving=std::clamp(speed/175.f,0.f,1.f),run=std::clamp((speed-175)/70,0.f,1.f),phase=phaseOverride>=0?phaseOverride:distance/(run>.5f?16.f:20.f);
 float hip=.885f-.055f*moving+moving*(.012f+.015f*run)*std::cos(phase*2),lean=moving*(.025f+.09f*run);
 j[0]={0,0,hip};j[1]={0,lean*.4f,hip+.22f};j[2]={0,lean,hip+.55f};j[3]={0,lean,hip+.77f};
 for(int k=0;k<2;k++){float sign=k?1.f:-1.f,ph=phase+k*3.14159265f,s=std::sin(ph),c=std::cos(ph);int a=4+3*k,l=10+3*k;
 j[l]={sign*.12f,0,hip};V foot{sign*.12f,(.18f+.14f*run)*moving*s,.09f+moving*std::max(0.f,c)*(.09f+.1f*run)};
 solve(j[l],foot,{0,1,0},.40f,.40f,j[l+1],j[l+2]);
 j[a]={sign*.21f,lean,hip+.47f};V hand{sign*(.23f+.01f*moving),lean-.18f*moving*s,hip-.035f+.065f*moving+.12f*run};
 float weight=aimWeight<0?(firing?1.f:0.f):std::clamp(aimWeight,0.f,1.f);V aimTarget{-std::sin(relative)*.45f+sign*.05f,std::cos(relative)*.45f,hip+.36f};hand=hand*(1-weight)+aimTarget*weight;
 solve(j[a],hand,{sign*.3f,0,-1},.26f,.25f,j[a+1],j[a+2]);
 }
 return p;
}
// Reload pose driven by the existing gameplay timer, no change to ammunition logic.
inline float smooth(float t){t=std::clamp(t,0.f,1.f);return t*t*(3.f-2.f*t);}
inline void reloadPose(Pose& p,float progress){
 auto& j=p.j;float t=std::clamp(progress,0.f,1.f);
 float lower=smooth(t/.25f)*smooth((1.f-t)/.25f);
 float reach=smooth((t-.18f)/.22f)*smooth((.82f-t)/.22f);
 V hold=j[9]+V{.07f,-.13f,-.19f}*lower;
 V support=j[6]+V{-.02f,-.13f,-.19f}*lower+V{-.10f,-.04f,-.12f}*reach;
 solve(j[7],hold,{.3f,0,-1},.26f,.25f,j[8],j[9]);
 solve(j[4],support,{-.3f,0,-1},.26f,.25f,j[5],j[6]);
}
template<class Emit> void proxy(const Pose&p,Emit emit){
 constexpr int slices=8;
 for(auto b:bones){V a=p.j[b.a],z=p.j[b.b],dir=unit(z-a),u=unit(cross(dir,std::abs(dir.z)>.9f?V{1,0,0}:V{0,0,1}))*b.radius,v=unit(cross(dir,u))*b.radius;
 for(int i=0;i<slices;i++){float t=i*6.2831853f/slices,q=(i+1)*6.2831853f/slices;V r=u*std::cos(t)+v*std::sin(t),s=u*std::cos(q)+v*std::sin(q);emit(a+r,a+s,z+s);emit(a+r,z+s,z+r);emit(a,a+s,a+r);emit(z,z+r,z+s);}
 }
}
class Ragdoll {
 Pose p{},prev{};std::array<float,15> lengths{};bool enabled=false;
public:
 void reset(){enabled=false;}
 bool active()const{return enabled;}
 const Pose& pose()const{return p;}
 void begin(const Pose&start,V impulse){p=start;prev=start;for(int i=0;i<16;i++)prev.j[i]=p.j[i]-impulse*(1.f/60);int i=0;for(auto b:bones)lengths[i++]=len(p.j[b.b]-p.j[b.a]);enabled=true;}
 void step(float dt){if(!enabled)return;dt=std::clamp(dt,0.f,1.f/30);if(dt<=0)return;
  for(int i=0;i<16;i++){V q=p.j[i],vel=(q-prev.j[i])*.985f;prev.j[i]=q;p.j[i]=q+vel+V{0,0,-9.81f*dt*dt};}
  for(int k=0;k<10;k++){int i=0;for(auto b:bones){V delta=p.j[b.b]-p.j[b.a];float l=len(delta),target=lengths[i++];if(l>1e-6f){V fix=delta*((l-target)/(2*l));p.j[b.a]=p.j[b.a]+fix;p.j[b.b]=p.j[b.b]-fix;}}
   for(auto&v:p.j)v.z=std::max(.045f,v.z);
  }
 }
};
}
