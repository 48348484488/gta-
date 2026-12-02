#include "../app/src/main/cpp/labmodular.hpp"
#include "../app/src/main/cpp/labmotion.hpp"
#include <cassert>
#include <iostream>
int main(){
 using namespace labmodular;
 int frames=0,triangles=0;
 bool seen[8]={};
 for(int sector=0;sector<8;sector++){
  std::string prefix="D"+std::to_string(sector)+"_";
  for(const char* name:{"head","torso","pelvis","upper0","lower0","hand0","upper1","lower1","hand1","thigh0","calf0","foot0","thigh1","calf1","foot1"}){
   auto p=articulated::part(prefix+name);assert(p&&p->w>0&&p->h>0);
   assert(p->px>=0&&p->px<=p->w&&p->py>=0&&p->py<=p->h);
  }
 }
 for(int deg=0;deg<360;deg+=5)for(auto g:{labmotion::Gait::Walk,labmotion::Gait::Run,labmotion::Gait::Crouch})for(int i=0;i<24;i++)for(bool armed:{false,true}){
  float yaw=deg*camera3d::pi/180,heading=camera3d::pi/2;
  camera3d::Camera cam;cam.configure(0,0,yaw,110,1.5f);
  int sector=direction(heading-yaw);seen[sector]=true;
  auto p=labmotion::sample(g,i/24.f,armed);
  auto ss=labmodular::surfaces(p,0,0,heading,armed,cam,1,.6f);
  assert(ss.size()==(armed?16u:15u));
  for(auto& s:ss){
   assert(s.tex>=0&&s.tex<166);
   assert(s.tex>=46||armed);
   for(auto v:s.vertices){
    assert(std::isfinite(v.p.x)&&std::isfinite(v.p.y)&&std::isfinite(v.p.z));
    assert(v.u>=0&&v.u<=1&&v.v>=0&&v.v<=1);
   }
   triangles+=32;
  }
  frames++;
 }
 for(bool v:seen)assert(v);
 std::cout<<"V3 poses="<<frames<<" triangles="<<triangles<<" directions=8 atlas=166\n";
}
