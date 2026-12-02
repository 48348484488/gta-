#pragma once
#include "skeleton.hpp"
#include <algorithm>
#include <cmath>
namespace boneframe {
using skeleton::V;
struct Frame { V origin,x,y,z; float length; };
// Right-handed orthonormal local frame. The reference vector fixes roll except at its pole.
inline Frame from(V a,V b,V reference={1,0,0}){
 V delta=b-a;float length=skeleton::len(delta);V y=skeleton::unit(delta);
 V x=reference-y*skeleton::dot(reference,y);
 if(skeleton::len(x)<.001f){V fallback=std::abs(y.z)<.9f?V{0,0,1}:V{0,1,0};x=fallback-y*skeleton::dot(fallback,y);}
 x=skeleton::unit(x);V z=skeleton::unit(skeleton::cross(x,y));x=skeleton::cross(y,z);
 return {a,x,y,z,length};
}
inline V local(const Frame& f,V p){V v=p-f.origin;return {skeleton::dot(v,f.x),skeleton::dot(v,f.y),skeleton::dot(v,f.z)};}
inline V world(const Frame& f,V p){return f.origin+f.x*p.x+f.y*p.y+f.z*p.z;}
inline V transform(const Frame& bind,const Frame& pose,V p){
 V q=local(bind,p);if(bind.length>.0001f)q.y*=pose.length/bind.length;return world(pose,q);
}
// Two-influence linear blend skinning; bind and posed frames must refer to the same bones.
inline V skin(V p,const Frame& b0,const Frame& p0,const Frame& b1,const Frame& p1,float w){
 w=std::clamp(w,0.f,1.f);return transform(b0,p0,p)*(1-w)+transform(b1,p1,p)*w;
}
}
