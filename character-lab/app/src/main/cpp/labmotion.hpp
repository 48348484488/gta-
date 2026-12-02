#pragma once
#include "skeleton.hpp"
#include <cmath>
#include <algorithm>
namespace labmotion {
using skeleton::V;using skeleton::Pose;
enum class Gait { Walk, Run, Crouch };
struct Config {float period,stance,travel,lift,hip,bob,lean,swing,roll,twist;};
inline Config config(Gait g){
 if(g==Gait::Run)return {.72f,.42f,1.15f,.22f,.80f,.025f,.13f,.25f,.016f,.11f};
 if(g==Gait::Crouch)return {1.4f,.68f,.43f,.07f,.59f,.012f,.13f,.075f,.012f,.045f};
 return {1.10f,.62f,.80f,.12f,.80f,.018f,.045f,.17f,.018f,.085f};
}
inline float wrap(float x){return x-std::floor(x);}
inline float mix(float a,float b,float t){return a+(b-a)*t;}
struct Foot {V target;bool planted;};
inline Foot foot(Config c,float phase,int side){
 float u=wrap(phase+side*.5f),half=c.travel*c.stance*.5f;
 float y,z=.09f;bool planted=u<c.stance;
 if(planted)y=half-c.travel*u;
 else{
  float q=(u-c.stance)/(1-c.stance),q2=q*q,q3=q2*q;
  // Hermite swing returns to the next contact with matched stance velocity.
  float tangent=-c.travel*(1-c.stance);
  y=(2*q3-3*q2+1)*(-half)+(q3-2*q2+q)*tangent+(-2*q3+3*q2)*half+(q3-q2)*tangent;
  z+=c.lift*16*q2*(1-q)*(1-q);
 }
 return {{side?.13f:-.13f,y,z},planted};
}
// Authored cyclic pose keys: contact, down, passing, up, opposite contact.
struct Key{float hip,shift,roll,twist;};
inline constexpr Key keys[]={{0,0,0,1},{-1,-1,-1,.55f},{0,-.8f,-.65f,0},{1,-.35f,-.25f,-.55f},{0,0,0,-1},{-1,1,1,-.55f},{0,.8f,.65f,0},{1,.35f,.25f,.55f},{0,0,0,1}};
inline Key body(float phase){
 float u=wrap(phase)*8;int i=int(u);float q=u-i;q=q*q*(3-2*q);
 auto a=keys[i],b=keys[i+1];return {mix(a.hip,b.hip,q),mix(a.shift,b.shift,q),mix(a.roll,b.roll,q),mix(a.twist,b.twist,q)};
}
inline Pose sample(Gait gait,float phase,bool armed=false){
 Config c=config(gait);Key k=body(phase);Pose p;auto&j=p.j;
 float x=k.shift*.025f,z=c.hip+k.hip*c.bob;
 j[0]={x,0,z};j[1]={x,c.lean*.4f,z+.22f};j[2]={x,c.lean,z+.55f};j[3]={x,c.lean,z+.77f};
 for(int side=0;side<2;side++){
  int l=10+3*side,a=4+3*side;float sign=side?1.f:-1.f;
  j[l]={x+sign*.13f,sign*k.twist*c.twist*.35f,z+sign*k.roll*c.roll};
  auto f=foot(c,phase,side);
  skeleton::solve(j[l],f.target,{0,1,0},.40f,.40f,j[l+1],j[l+2]);
  j[a]={x+sign*.195f,c.lean-sign*k.twist*c.twist,z+.455f-sign*k.roll*c.roll*.6f};
  float arm=-sign*k.twist*c.swing;
  V hand{x+sign*.235f,c.lean+arm,z-.035f+std::abs(arm)*.25f};
  if(armed)hand={.045f+sign*.025f,.405f+(side?0.f:.025f),z+.36f};
  skeleton::solve(j[a],hand,{sign*.22f,0,-1},.26f,.25f,j[a+1],j[a+2]);
 }
 return p;
}
}
