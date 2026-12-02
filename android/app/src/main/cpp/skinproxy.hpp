#pragma once
#include "boneframe.hpp"
#include <array>
namespace skinproxy {
using skeleton::V;using skeleton::Pose;using boneframe::Frame;
constexpr int count=sizeof(skeleton::bones)/sizeof(skeleton::bones[0]),slices=8;
using Frames=std::array<Frame,count>;
inline Frames frames(const Pose&p){Frames f{};for(int i=0;i<count;i++){auto b=skeleton::bones[i];f[i]=boneframe::from(p.j[b.a],p.j[b.b]);}return f;}
inline int parent(int i){for(int k=0;k<count;k++)if(skeleton::bones[k].b==skeleton::bones[i].a)return k;return -1;}
inline int child(int i){for(int k=0;k<count;k++)if(skeleton::bones[k].a==skeleton::bones[i].b)return k;return -1;}
// Tapered bone volumes with a midpoint ring and two-weight deformation near joints.
// This is a shadow proxy, not a watertight humanoid surface.
template<class Emit>void mesh(const Pose& p,Emit emit){
 static const Pose bind=skeleton::make(0,0,false);
 static const Frames rest=frames(bind);
 auto posed=frames(p);
 for(int i=0;i<count;i++){
  auto b=skeleton::bones[i];int prev=parent(i),next=child(i);
  std::array<std::array<V,slices>,3> ring{};
  for(int r=0;r<3;r++)for(int k=0;k<slices;k++){
   float angle=6.2831853f*k/slices,t=r*.5f,rad=b.radius*(r==1?1.f:.78f);
   V q=boneframe::world(rest[i],{rad*std::cos(angle),rest[i].length*t,rad*std::sin(angle)});
   int other=r==0?prev:r==2?next:-1;
   ring[r][k]=other<0?boneframe::transform(rest[i],posed[i],q):boneframe::skin(q,rest[i],posed[i],rest[other],posed[other],.25f);
  }
  for(int k=0;k<slices;k++){int n=(k+1)%slices;
   for(int r=0;r<2;r++){emit(ring[r][k],ring[r][n],ring[r+1][n]);emit(ring[r][k],ring[r+1][n],ring[r+1][k]);}
   emit(p.j[b.a],ring[0][n],ring[0][k]);emit(p.j[b.b],ring[2][k],ring[2][n]);
  }
 }
}
constexpr int triangles=count*slices*6;
}
