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
 bool jumpHeld=false,fireHeld=false,armed=false; int ammo=12;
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
   if(i.fire&&!fireHeld&&ammo>0){armed=true;--ammo;shot=.16f;}
   fireHeld=i.fire;
 }
 // Local 3D joint positions; y is vertical, z is forward. Continuous animation.
 void pose(Vec3 (&j)[16]) const {
   // Joint positions in meters, then convert to original city units.
   float speed=std::hypot(vx,vy), moving=std::clamp(speed/105.f,0.f,1.f);
   float running=std::clamp((speed-105)/125.f,0.f,1.f);
   float amp=(.19f+.13f*running)*moving;
   bool air=z>.01f;
   float hip=.77f+(moving*(.012f+.023f*running)*std::cos(phase*2))-(air?.09f:0);
   float lean=moving*(.035f+.095f*running);
   j[0]={0,hip,0};j[1]={0,hip+.22f,lean*.45f};
   j[2]={0,hip+.64f,lean};j[3]={0,hip+.83f,lean};
   for(int k=0;k<2;k++){
     float sign=k?1.f:-1.f,t=phase+k*pi,swing=std::sin(t);
     float lift=moving*std::max(0.f,std::cos(t))*(.075f+.085f*running);
     int l=10+k*3,a=4+k*3;
     Vec3 H{sign*.115f,hip,0}, A{sign*.115f,.13f+lift,amp*swing};
     if(air){A.y=.27f+(vz>0?.05f:0);A.z=k?.10f:-.12f;}
     float dy=A.y-H.y,dz=A.z-H.z,len=std::max(.001f,std::hypot(dy,dz));
     constexpr float L=.335f,M=.325f;
     if(len>L+M-.003f){float f=(L+M-.003f)/len;dy*=f;dz*=f;len=L+M-.003f;A.y=H.y+dy;A.z=H.z+dz;}
     float along=(L*L-M*M+len*len)/(2*len),bend=std::sqrt(std::max(0.f,L*L-along*along));
     j[l]=H;j[l+1]={H.x,H.y+dy/len*along+dz/len*bend,H.z+dz/len*along-dy/len*bend};j[l+2]=A;
     Vec3 S{sign*.20f,hip+.53f,lean};
     float angle=-swing*moving*(.43f+.45f*running), elbow=moving*(.22f+.96f*running)+.10f;
     if(air){angle=.7f;elbow=.8f;}
     if(armed&&speed<12&&!air){angle=k?1.36f:1.08f;angle+=shot*.6f;elbow=k?.38f:.90f;}
     Vec3 E{S.x+sign*.035f,S.y-.23f*std::cos(angle),S.z+.23f*std::sin(angle)};
     Vec3 W{E.x+sign*.018f,E.y-.22f*std::cos(angle+elbow),E.z+.22f*std::sin(angle+elbow)};
     if(armed&&speed<12&&!air&&!k){W.x=.11f;W.y+=.035f;}
     j[a]=S;j[a+1]=E;j[a+2]=W;
   }
   for(auto& v:j){v.x*=36;v.y*=36;v.z*=36;}
 }

};
}
