#pragma once
#include <array>
#include <algorithm>
#include <cmath>
namespace camera3d {
struct V{float x=0,y=0,z=0;};
inline V operator+(V a,V b){return {a.x+b.x,a.y+b.y,a.z+b.z};}
inline V operator-(V a,V b){return {a.x-b.x,a.y-b.y,a.z-b.z};}
inline V operator*(V a,float b){return {a.x*b,a.y*b,a.z*b};}
inline float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
inline constexpr float pi=3.141592653589793f,characterScale=.76f,pitchDegrees=22.f,followDistance=125.f,closeDistance=95.f;
// Exponential follow and shortest-arc orbit, independent of frame rate.
struct Follow {
 float x=0,y=0,yaw=0,distance=followDistance;bool ready=false;
 void reset(){ready=false;}
 void step(float tx,float ty,float angle,float range,float dt){
  if(!ready){x=tx;y=ty;yaw=angle;distance=range;ready=true;return;}
  float t=std::clamp(dt,0.f,.1f),a=1-std::exp(-12.f*t),b=1-std::exp(-9.f*t);
  x+=(tx-x)*a;y+=(ty-y)*a;distance+=(range-distance)*b;
  yaw=std::remainder(yaw+std::remainder(angle-yaw,2*pi)*b,2*pi);
 }
};
struct Camera {
 V eye{},right{},up{},forward{},target{};float aspect=1,tanHalf=.46630766f,nearZ=4,farZ=1800;
 void configure(float x,float y,float yaw,float distance,float ratio,float floorZ=0,float pitchAngle=pitchDegrees){
  nearZ=4;aspect=std::max(.1f,ratio);float pitch=pitchAngle*pi/180,c=std::cos(yaw),s=std::sin(yaw),cp=std::cos(pitch),sp=std::sin(pitch);
  right={c,s,0};forward={s*cp,-c*cp,-sp};up={s*sp,-c*sp,cp};target={x,y,24+floorZ};eye=target-forward*distance;
 }
 // Eye-level camera: heading in world XY, pitch positive when looking down.
 void firstPerson(float x,float y,float z,float heading,float pitch,float ratio){
  aspect=std::max(.1f,ratio);nearZ=.25f;farZ=1800;tanHalf=.70020754f;
  pitch=std::clamp(pitch,-1.25f,1.25f);
  float c=std::cos(heading),s=std::sin(heading),cp=std::cos(pitch),sp=std::sin(pitch);
  eye={x,y,z};forward={c*cp,s*cp,-sp};right={s,-c,0};up={c*sp,s*sp,cp};target=eye+forward*100;
 }
 void driver(float x,float y,float z,float heading,float ratio){
  aspect=std::max(.1f,ratio);nearZ=.35f;
  float c=std::cos(heading),s=std::sin(heading),p=4*pi/180,cp=std::cos(p),sp=std::sin(p);
  eye={x,y,z};forward={c*cp,s*cp,-sp};right={s,-c,0};up={c*sp,s*sp,cp};target=eye+forward*100;
 }
 std::array<float,16> matrix()const{return {right.x,up.x,-forward.x,0,right.y,up.y,-forward.y,0,right.z,up.z,-forward.z,0,-dot(right,eye),-dot(up,eye),dot(forward,eye),1};}
 bool project(V p,float& nx,float& ny)const{V q=p-eye;float d=dot(q,forward);if(d<nearZ||d>farZ)return false;nx=dot(q,right)/(d*tanHalf*aspect);ny=dot(q,up)/(d*tanHalf);return std::isfinite(nx)&&std::isfinite(ny);}
 bool ground(float nx,float ny,V& p,float floorZ=0)const{V ray=forward+right*(nx*tanHalf*aspect)+up*(ny*tanHalf);if(ray.z>=-1e-5f)return false;float t=(floorZ-eye.z)/ray.z;if(t<nearZ||t>farZ)return false;p=eye+ray*t;return true;}
};
}
