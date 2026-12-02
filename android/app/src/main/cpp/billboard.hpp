#pragma once
#include "skeleton.hpp"
#include <array>
#include <cmath>
namespace billboard {
using skeleton::V;
struct Plane { V root,along,across; bool valid=false; };
// Camera-facing plane constrained to contain the complete animated 3D bone.
// Sign is chosen so the transverse direction matches clockwise image-space rotation.
inline Plane make(V root,V end,float heading){
 using namespace skeleton;
 V axis=end-root;float length=len(axis);if(length<1e-6f)return {};
 float c=std::cos(heading),s=std::sin(heading);
 V right{-s,c,0},down{.45f*c,.45f*s,-1},camera{c,s,.45f};
 float x=dot(axis,right),y=dot(axis,down);
 V transverse=cross(axis,camera);float width=len(transverse);
 if(width<1e-5f||std::hypot(x,y)<.0002f)return {};
 transverse=transverse*(1.f/width);
 if(dot(transverse,right)*(-y)+dot(transverse,down)*x<0)transverse=transverse*(-1.f);
 return {root,axis,transverse,true};
}
// Source longitudinal coordinate 0..1 maps exactly to the two bone joints.
// Across is in world units; texture overhang is preserved outside the joint interval.
inline V point(const Plane&p,float longitudinal,float transverse){return p.root+p.along*longitudinal+p.across*transverse;}
}
