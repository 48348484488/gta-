#pragma once
#include "skeleton.hpp"
#include <algorithm>
#include <cmath>
namespace posture {
struct State {
 static constexpr float prep=.16f,air=.60f,landing=.20f,total=prep+air+landing;
 float elapsed=-1.f,crouch=0.f;
 bool crouchTarget=false;
 bool jumping()const{return elapsed>=0.f;}
 bool jump(){if(jumping()||crouchTarget||crouch>.001f)return false;elapsed=0;return true;}
 bool toggleCrouch(){if(jumping())return false;crouchTarget=!crouchTarget;return true;}
 void reset(){*this=State{};}
 void step(float dt){
  dt=std::clamp(dt,0.f,.05f);
  float target=crouchTarget?1.f:0.f;
  crouch+=std::clamp(target-crouch,-dt*5.f,dt*5.f);
  if(jumping()){elapsed+=dt;if(elapsed>=total-1e-6f)elapsed=-1;}
 }
 float height()const{if(!jumping()||elapsed<=prep||elapsed>=prep+air)return 0;float u=(elapsed-prep)/air;return .48f*4*u*(1-u);}
 float tuck()const{if(!jumping()||elapsed<=prep||elapsed>=prep+air)return 0;return std::sin(3.14159265f*(elapsed-prep)/air);}
 float bend()const{
  if(!jumping())return skeleton::smooth(crouch);
  if(elapsed<prep)return .6f*std::sin(3.14159265f*elapsed/prep);
  if(elapsed<prep+air)return .2f*tuck();
  return .65f*std::sin(3.14159265f*std::clamp((elapsed-prep-air)/landing,0.f,1.f));
 }
 float speed(float base)const{return base*(1.f-.48f*skeleton::smooth(crouch));}
};
inline void apply(skeleton::Pose& p,const State&s,bool armed){
 using namespace skeleton;
 float b=s.bend(),t=s.tuck(),h=s.height();
 if(b<1e-6f&&t<1e-6f&&h<1e-6f)return;
 auto old=p.j;auto&j=p.j;
 V shift{0,.08f*b,-.28f*b};
 for(int i=0;i<10;i++)j[i]=old[i]+shift;
 for(int k=0;k<2;k++){
  int a=4+3*k,l=10+3*k;float sign=k?1.f:-1.f;
  j[l]=old[l]+shift;
  V foot=old[l+2]+V{0,.07f*t,.19f*t};
  solve(j[l],foot,{0,1,0},.40f,.40f,j[l+1],j[l+2]);
  if(!armed){V hand=old[a+2]+shift+V{sign*.04f*t,.13f*t,.10f*t};solve(j[a],hand,{sign*.3f,0,-1},.26f,.25f,j[a+1],j[a+2]);}
 }
 for(auto&v:j)v.z+=h;
}
}
