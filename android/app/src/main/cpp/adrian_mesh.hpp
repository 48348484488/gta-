#pragma once
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstring>
#include <vector>
namespace adrianmesh {
struct Vertex {float x,y,z,u,v,light;};
static_assert(sizeof(Vertex)==24,"Adrian vertex binary format");
class Cache {
 std::vector<Vertex> frames_,pose_;
 unsigned count_=0;
 static constexpr unsigned frameCount=17, gaitFrames=16;
public:
 bool load(const void* raw,std::size_t size){
  frames_.clear();pose_.clear();count_=0;
  if(!raw||size<16)return false;
  auto bytes=static_cast<const unsigned char*>(raw);
  if(std::memcmp(bytes,"ADRNM001",8)!=0)return false;
  auto u32=[&](int offset){return std::uint32_t(bytes[offset])|std::uint32_t(bytes[offset+1])<<8|std::uint32_t(bytes[offset+2])<<16|std::uint32_t(bytes[offset+3])<<24;};
  auto frames=u32(8),count=u32(12);
  if(frames!=frameCount||count<1000||count>50000||count%3||size!=16+std::size_t(frames)*count*sizeof(Vertex))return false;
  frames_.resize(std::size_t(frames)*count);
  std::memcpy(frames_.data(),bytes+16,frames_.size()*sizeof(Vertex));
  for(auto v:frames_)if(!std::isfinite(v.x)||!std::isfinite(v.y)||!std::isfinite(v.z)||!std::isfinite(v.u)||!std::isfinite(v.v)||!std::isfinite(v.light)||std::abs(v.x)>50||std::abs(v.y)>50||v.z< -1||v.z>180||v.u<0||v.u>1||v.v<0||v.v>1||v.light<0||v.light>1.01f){frames_.clear();return false;}
  count_=count;pose_.resize(count);return true;
 }
 unsigned count()const{return count_;}
 const Vertex* sample(float phase,float motion){
  if(!count_||!std::isfinite(phase)||!std::isfinite(motion))return nullptr;
  motion=std::clamp(motion,0.f,1.f);if(motion==0)return frames_.data();
  constexpr float tau=6.283185307179586f;
  float index=std::fmod(phase,tau)*gaitFrames/tau;if(index<0)index+=gaitFrames;
  unsigned a=unsigned(index)%gaitFrames,b=(a+1)%gaitFrames;float t=index-std::floor(index);
  const auto* idle=frames_.data();const auto* first=idle+(a+1)*count_;const auto* next=idle+(b+1)*count_;
  for(unsigned i=0;i<count_;++i){
   auto blend=[&](float base,float x,float y){return base+motion*(x+(y-x)*t-base);};
   auto l=idle[i],p=first[i],q=next[i];
   pose_[i]={blend(l.x,p.x,q.x),blend(l.y,p.y,q.y),blend(l.z,p.z,q.z),l.u,l.v,blend(l.light,p.light,q.light)};
  }
  return pose_.data();
 }
};
}
