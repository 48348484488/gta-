#include "../app/src/main/cpp/labmotion.hpp"
#include <cassert>
#include <iostream>
int main(){
 using namespace labmotion;
 int frames=0,planted=0;float maxError=0,maxSlip=0,maxStep=0;
 constexpr int count=4096;
 for(auto g:{Gait::Walk,Gait::Run,Gait::Crouch})for(bool armed:{false,true}){
  auto c=config(g);
  auto prev=sample(g,0,armed);
  for(int i=0;i<=count;i++){
   float u=float(i)/count;auto p=sample(g,u,armed);
   for(int side=0;side<2;side++){
    int l=10+side*3,a=4+side*3;
    for(int bone:{l,l+1,a,a+1}){
     float expected=bone==a?.26f:bone==a+1?.25f:.40f;
     float err=std::abs(skeleton::len(p.j[bone+1]-p.j[bone])-expected);
     maxError=std::max(maxError,err);assert(err<.0001f);
    }
    auto f=foot(c,u,side);auto before=foot(c,u-1.f/count,side);
    if(f.planted){
     float err=skeleton::len(p.j[l+2]-f.target);assert(err<.002f);planted++;
     assert(std::abs(p.j[l+2].z-.09f)<.002f);
     if(i>0&&before.planted){
      float slip=std::abs(p.j[l+2].y-prev.j[l+2].y+c.travel/count);
      maxSlip=std::max(maxSlip,slip);assert(slip<.0001f);
     }
    }
    assert(p.j[l+2].z>=.088f);
   }
   for(int j=0;j<16;j++){
    assert(std::isfinite(p.j[j].x)&&std::isfinite(p.j[j].y)&&std::isfinite(p.j[j].z));
    if(i>0){float step=skeleton::len(p.j[j]-prev.j[j]);maxStep=std::max(maxStep,step);assert(step<.01f);}
   }
   frames++;prev=p;
  }
  auto a=sample(g,0,armed),b=sample(g,1,armed);
  for(int j=0;j<16;j++)assert(skeleton::len(a.j[j]-b.j[j])<.0001f);
 }
 std::cout<<"frames="<<frames<<" planted="<<planted<<" max_bone_error="<<maxError<<" max_virtual_foot_slip="<<maxSlip<<" max_joint_step="<<maxStep<<"\n";
}
