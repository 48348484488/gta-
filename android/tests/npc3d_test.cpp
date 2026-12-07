#include "../app/src/main/cpp/npc3d.hpp"
#include <cassert>
#include <iostream>
int main(){
 using namespace npc3d;
 unsigned max=0,checked=0;
 for(unsigned i=0;i<profiles.size();++i){
  std::array<unsigned,poseCount> sizes{};
  for(unsigned f=0;f<poseCount;++f){
   mesh(i,f,[&](V v,RGB c,float light){
    ++sizes[f];assert(std::isfinite(v.x)&&std::isfinite(v.y)&&std::isfinite(v.z));
    assert(v.z>=-.5f&&v.z<42);assert(c.r>=0&&c.r<=1&&light>=.64f&&light<=1.001f);
   });assert(sizes[f]%3==0&&sizes[f]>0&&sizes[f]<7000);max=std::max(max,sizes[f]);++checked;
  }
  for(unsigned f=0;f<poseCount;++f)if(gait(f))assert(sizes[f]==sizes[nextGait(f)]);
 }
 assert(variant(10,"cop")>=6&&variant(10,"cop")<=7&&variant(5,"boss")==10);
 assert(pose(3,true,false,false)==4&&pose(0,false,true,false)==9&&pose(0,false,false,true)==10);
 assert(pose(3,true,false,false,true)==14&&nextGait(18)==11);
 assert(pose(0,false,false,false,false,true)==blinkPose);
 assert(pose(0,false,false,false,false,false,true)==talkPose);
 std::cout<<checked<<" NPC poses validated; max vertices="<<max<<"\n";
}
