#include "../app/src/main/cpp/labmotion.hpp"
#include "worldrig.hpp"
#include "posture.hpp"
#include <iostream>
int main(){
 using namespace labmotion;
 constexpr int width=256,height=320;
 std::cout<<"{\"width\":"<<width<<",\"height\":"<<height<<",\"frames\":[";
 bool first=true;
 for(auto gait:{Gait::Walk,Gait::Run,Gait::Crouch})for(int angle:{0,45,90,180})for(float phase:{0.f,.25f,.5f,.75f})for(int improved:{0,1}){
  float heading=camera3d::pi/2,yaw=angle*camera3d::pi/180;
  auto c=config(gait);float speed=gait==Gait::Run?245:gait==Gait::Crouch?91:175;
  Pose p;
  if(improved)p=sample(gait,phase);
  else{p=articulated::pose(0,speed,false,0,phase*c.period,0,-1,phase*2*camera3d::pi,0);articulated::refinePose(p,0,-1);if(gait==Gait::Crouch){posture::State st;st.crouch=1;st.crouchTarget=true;posture::apply(p,st,false);}}
  camera3d::Camera cam;cam.configure(0,0,yaw,90,float(width)/height);rigvisual::Direction d;
  auto surfaces=worldrig::surfaces(p,0,0,heading,false,d.choose(heading-yaw),cam,1,.6f);
  if(!first)std::cout<<",";first=false;
  std::cout<<"{\"gait\":"<<int(gait)<<",\"angle\":"<<angle<<",\"phase\":"<<phase<<",\"v2\":"<<improved<<",\"surfaces\":[";
  bool sf=true;
  for(auto& s:surfaces){
   if(!sf)std::cout<<",";sf=false;
   std::cout<<"{\"tex\":"<<s.tex<<",\"light\":"<<s.light<<",\"vertices\":[";
   bool vf=true;for(auto v:s.vertices){
    float x=0,y=0;cam.project(v.p,x,y);
    if(!vf)std::cout<<",";vf=false;
    std::cout<<"["<<(x+1)*width*.5f<<","<<(1-y)*height*.5f<<","<<v.u<<","<<v.v<<"]";
   }std::cout<<"]}";
  }std::cout<<"]}";
 }std::cout<<"]}\n";
}
