#pragma once
#include <algorithm>
#include <cmath>
#include "generated/city.hpp"
namespace gta {
constexpr float pi=3.14159265359f;
struct Vec3 {float x,y,z;};
struct Input {float x=0,y=0; bool run=false,jump=false,fire=false;};
struct Game {
 float x=362,y=610,z=0,vx=0,vy=0,vz=0,facing=0,phase=0,camera=0,shot=0;
 bool jumpHeld=false,fireHeld=false; int ammo=12;
 bool blocked(float nx,float ny) const {
   constexpr float r=12;
   if(nx<r||ny<r||nx>city::width-r||ny>city::height-r)return true;
   for(auto b:city::solids){
     float dx=nx-std::clamp(nx,b.x,b.x+b.w),dy=ny-std::clamp(ny,b.y,b.y+b.h);
     if(dx*dx+dy*dy<r*r)return true;
   }
   return false;
 }
 void step(Input i,float dt) {
   dt=std::clamp(dt,0.0f,0.05f);
   float n=std::hypot(i.x,i.y); if(n>1){i.x/=n;i.y/=n;}
   float s=i.run?230:105;
   // Input in camera-relative screen space.
   float c=std::cos(camera),a=std::sin(camera);
   float tx=(i.x*c-i.y*a)*s,ty=(i.x*a+i.y*c)*s;
   float blend=1-std::exp(-dt*12);
   vx+=(tx-vx)*blend;vy+=(ty-vy)*blend;
   if(!blocked(x+vx*dt,y))x+=vx*dt;else vx=0;
   if(!blocked(x,y+vy*dt))y+=vy*dt;else vy=0;
   float speed=std::hypot(vx,vy);
   if(speed>3){facing=std::atan2(vx,vy);phase+=dt*(i.run?14:7);}
   if(i.jump&&!jumpHeld&&z<=0)vz=220;
   jumpHeld=i.jump;
   if(z>0||vz>0){vz-=620*dt;z+=vz*dt;if(z<0){z=0;vz=0;}}
   shot=std::max(0.0f,shot-dt);
   if(i.fire&&!fireHeld&&ammo>0){--ammo;shot=.16f;}
   fireHeld=i.fire;
 }
 // Local 3D joint positions; y is vertical, z is forward. Continuous animation.
 void pose(Vec3 (&j)[15]) const {
   float speed=std::hypot(vx,vy), stride=std::min(speed/230,1.f);
   float t=std::sin(phase)*stride, q=std::cos(phase)*stride;
   float lift=std::abs(t)*2;
   j[0]={0,30+lift,0};j[1]={0,43+lift,0};j[2]={0,53+lift,0};
   for(int k=0;k<2;k++){
     float side=k?1.f:-1.f, swing=t*side;
     int a=3+k*3,l=9+k*3;
     j[a]={side*10,42+lift,0};
     j[a+1]={side*12,31+lift,-swing*10};
     j[a+2]={side*12,20+lift,-swing*15};
     if(shot>0){j[a+1]={side*8,39,8};j[a+2]={side*4,40,18};}
     j[l]={side*5,29+lift,0};
     j[l+1]={side*5,15+lift,swing*13};
     j[l+2]={side*5,std::max(1.f,2+side*q*7),swing*19};
   }
 }
};
}
