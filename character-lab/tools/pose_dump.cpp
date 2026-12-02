#include "../app/src/main/cpp/labmotion.hpp"
#include "worldrig.hpp"
#include "../app/src/main/cpp/labmodular.hpp"
#include "../app/src/main/cpp/labjointed.hpp"
#include "posture.hpp"
#include <iostream>
int main(int argc,char** argv){
 bool art=argc>1,jointed=art&&std::string(argv[1])=="joint";
 using namespace labmotion;
 constexpr int width=256,height=320;
 std::cout<<"{\"width\":"<<width<<",\"height\":"<<height<<",\"frames\":[";
 bool first=true;
 for(int gaitIndex=0;gaitIndex<(art?4:3);gaitIndex++)for(int angle: (art?std::vector<int>{0,45,90,135,180,225,270,315}:std::vector<int>{0,45,90,180}))for(float phase:{0.f,.25f,.5f,.75f})for(int improved:{0,1}){
  auto gait=gaitIndex==1?Gait::Run:gaitIndex==2?Gait::Crouch:Gait::Walk;
  float heading=camera3d::pi/2,yaw=angle*camera3d::pi/180;
  auto c=config(gait);float speed=gait==Gait::Run?245:gait==Gait::Crouch?91:175;
  Pose p;
  if(art&&gaitIndex==3){p=articulated::pose(0,0,false,0,0,0);articulated::refinePose(p,0,-1);}
  else if(improved||art)p=sample(gait,phase);
  else{p=articulated::pose(0,speed,false,0,phase*c.period,0,-1,phase*2*camera3d::pi,0);articulated::refinePose(p,0,-1);if(gait==Gait::Crouch){posture::State st;st.crouch=1;st.crouchTarget=true;posture::apply(p,st,false);}}
  camera3d::Camera cam;cam.configure(0,0,yaw,90,float(width)/height);rigvisual::Direction d;
  int sector=d.choose(heading-yaw);auto surfaces=art&&improved?(jointed?labjointed::surfaces(p,0,0,heading,false,sector,cam,1,.6f):labmodular::surfaces(p,0,0,heading,false,cam,1,.6f)):worldrig::surfaces(p,0,0,heading,false,sector,cam,1,.6f);
  if(!first)std::cout<<",";first=false;
  std::cout<<"{\"gait\":"<<gaitIndex<<",\"angle\":"<<angle<<",\"phase\":"<<phase<<",\"v2\":"<<improved<<",\"surfaces\":[";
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
