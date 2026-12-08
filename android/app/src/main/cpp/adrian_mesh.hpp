#pragma once
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstring>
#include <vector>
namespace adrianmesh {
struct Vertex {float x,y,z,u,v,light;};
static_assert(sizeof(Vertex)==24,"Adrian vertex binary format");
struct Actions {
 float crouch=0,tuck=0,aim=0,recoil=0,reload=0,drive=0,steer=0;
 bool longgun=false;
};
inline constexpr unsigned frameCount=27,gaitFrames=16;
enum Pose:unsigned {Crouch=17,Tuck,Pistol,Longgun,PistolRecoil,LonggunRecoil,Reload,Drive,DriveLeft,DriveRight};
class Cache {
 std::vector<Vertex> frames_,pose_;
 unsigned count_=0;
public:
 bool load(const void* raw,std::size_t size){
  frames_.clear();pose_.clear();count_=0;
  if(!raw||size<16)return false;
  auto bytes=static_cast<const unsigned char*>(raw);
  if(std::memcmp(bytes,"ADRNM003",8)!=0)return false;
  auto u32=[&](int offset){return std::uint32_t(bytes[offset])|std::uint32_t(bytes[offset+1])<<8|std::uint32_t(bytes[offset+2])<<16|std::uint32_t(bytes[offset+3])<<24;};
  auto frames=u32(8),count=u32(12);
  if(frames!=frameCount||count<1000||count>50000||count%3||size!=16+std::size_t(frames)*count*sizeof(Vertex))return false;
  frames_.resize(std::size_t(frames)*count);
  std::memcpy(frames_.data(),bytes+16,frames_.size()*sizeof(Vertex));
  for(auto v:frames_)if(!std::isfinite(v.x)||!std::isfinite(v.y)||!std::isfinite(v.z)||!std::isfinite(v.u)||!std::isfinite(v.v)||!std::isfinite(v.light)||std::abs(v.x)>70||std::abs(v.y)>50||v.z< -1||v.z>180||v.u<0||v.u>1||v.v<0||v.v>1||v.light<0||v.light>1.01f){frames_.clear();return false;}
  count_=count;pose_.resize(count);return true;
 }
 unsigned count()const{return count_;}
 const Vertex* sample(float phase,float motion,Actions action={}){
  if(!count_||!std::isfinite(phase)||!std::isfinite(motion))return nullptr;
  auto clamp=[](float a){return std::isfinite(a)?std::clamp(a,0.f,1.f):0.f;};
  motion=clamp(motion);
  const float crouch=clamp(action.crouch),tuck=clamp(action.tuck),aim=clamp(action.aim),recoil=clamp(action.recoil),reload=clamp(action.reload);
  const float drive=clamp(action.drive),steer=std::isfinite(action.steer)?std::clamp(action.steer,-1.f,1.f):0.f;
  if(motion==0&&crouch==0&&tuck==0&&aim==0&&drive==0)return frames_.data();
  motion*=1-.80f*crouch;
  motion*=1-tuck;
  motion*=1-.65f*aim;
  constexpr float tau=6.283185307179586f;
  float index=std::fmod(phase,tau)*gaitFrames/tau;if(index<0)index+=gaitFrames;
  unsigned a=unsigned(index)%gaitFrames,b=(a+1)%gaitFrames;float t=index-std::floor(index);
  const auto* idle=frames_.data();const auto* first=idle+(a+1)*count_;const auto* next=idle+(b+1)*count_;
  const auto* crouched=idle+Crouch*count_;
  const auto* tucked=idle+Tuck*count_;
  const auto* aimed=idle+(action.longgun?Longgun:Pistol)*count_;
  const auto* kicked=idle+(action.longgun?LonggunRecoil:PistolRecoil)*count_;
  const auto* loading=idle+Reload*count_;
  const auto* driver=idle+Drive*count_;const auto* turning=idle+(steer<0?DriveLeft:DriveRight)*count_;
  for(unsigned i=0;i<count_;++i){
   auto blend=[&](float base,float x,float y){return base+motion*(x+(y-x)*t-base);};
   auto l=idle[i],p=first[i],q=next[i];
   const auto c=crouched[i],j=tucked[i],a=aimed[i],r=kicked[i],d=loading[i];
   const auto driverPose=driver[i],turnPose=turning[i];
   auto coord=[&](float base,float walk,float next,float down,float air,float grip,float kick,float load,float seated,float turn){
    const float combat=grip+(kick-grip)*recoil;
    float ordinary=blend(base,walk,next)+(down-base)*crouch+(air-base)*tuck+aim*(combat+(load-combat)*reload-base);
    float seatedTurn=seated+(turn-seated)*std::abs(steer);
    return ordinary+(seatedTurn-ordinary)*drive;
   };
   pose_[i]={coord(l.x,p.x,q.x,c.x,j.x,a.x,r.x,d.x,driverPose.x,turnPose.x),
             coord(l.y,p.y,q.y,c.y,j.y,a.y,r.y,d.y,driverPose.y,turnPose.y),
             std::max(0.f,coord(l.z,p.z,q.z,c.z,j.z,a.z,r.z,d.z,driverPose.z,turnPose.z)),
             l.u,l.v,blend(l.light,p.light,q.light)};
  }
  return pose_.data();
 }
};
}
