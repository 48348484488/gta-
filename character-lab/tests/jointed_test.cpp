#include "../app/src/main/cpp/labjointed.hpp"
#include "../app/src/main/cpp/labmotion.hpp"
#include <cassert>
#include <iostream>
int main(){
 int poses=0,joins=0;float maxError=0;
 for(int h=0;h<8;h++)for(int a=0;a<72;a++)for(auto gait:{labmotion::Gait::Walk,labmotion::Gait::Run,labmotion::Gait::Crouch})for(int phase=0;phase<16;phase++)for(bool armed:{false,true}){
  float heading=h*camera3d::pi/4,yaw=a*camera3d::pi/36;
  camera3d::Camera cam;cam.configure(0,0,yaw,110,1.5f);
  auto p=labmotion::sample(gait,phase/16.f,armed);rigvisual::Direction d;
  auto surfaces=labjointed::surfaces(p,0,0,heading,armed,d.choose(heading-yaw),cam,1,.6f);
  assert(surfaces.size()==(armed?12u:11u));int ribbons=0;
  for(auto&s:surfaces){
   for(auto v:s.vertices)assert(std::isfinite(v.p.x)&&std::isfinite(v.p.y)&&std::isfinite(v.p.z));
   if(s.tex<166)continue;
   assert(s.tex<176);ribbons++;
   for(int row:{0,2,4}){
    auto j=worldrig::joint(p.j[s.a+row/2],0,0,heading);
    float error=worldrig::len(s.vertices[row*5+2].p-j);
    maxError=std::max(maxError,error);assert(error<.001f);joins++;
   }
  }
  assert(ribbons==4);poses++;
 }
 std::cout<<"continuous_pose_samples="<<poses<<" anchor_checks="<<joins<<" max_error="<<maxError<<"\n";
}
