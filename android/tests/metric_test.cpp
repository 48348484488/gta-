#include "../app/src/main/cpp/metric.hpp"
#include "../app/src/main/cpp/vehicle3d.hpp"
#include "../app/src/main/cpp/building3d.hpp"
#include "../app/src/main/cpp/building_access.hpp"
#include "../app/src/main/cpp/npc3d.hpp"
#include <cassert>
#include <iostream>
#include <limits>
int main(){
 using namespace metric;
 assert(std::abs(meters(walk)-1.45f)<.001f);
 assert(std::abs(kmh(walk)-5.22f)<.001f);
 assert(std::abs(kmh(run)-11.88f)<.001f);
 assert(movementSpeed(.12f,false,0)==0);
 assert(std::abs(movementSpeed(.56f,false,0)-walk*.5f)<.001f);
 assert(movementSpeed(1,true,1)==crouch);
 assert(eyeHeight<adultHeight&&doorHeight>adultHeight&&wall>doorHeight);
 assert(building3d::floorHeight==buildingaccess::levelHeight);
 for(unsigned i=0;i<vehicle3d::specs.size();++i){
  auto s=vehicle3d::spec(vehicle3d::Kind(i));auto shape=vehicleCapsule(s.length,s.width);
  assert(s.wheelbase<s.length&&s.roof>s.hood&&s.radius>0);
  assert(std::abs(shape.offset+shape.radius-s.length*.5f)<.001f);
  assert(vehicle3d::contourY(s,s.length*.5f,s.width*.5f,s.hood)<s.width*.5f);
  assert(vehicle3d::cabinX(s,s.length*.2f,s.roof)<s.length*.2f);
 }
 assert(npc3d::fallAngle(0)==0&&npc3d::fallAngle(1)==90);
 unsigned tested=0;
 for(unsigned i=0;i<npc3d::profiles.size();++i)for(bool low:{false,true}){
  for(float angle:{0.f,30.f,60.f,90.f,-90.f}){
   float lo=std::numeric_limits<float>::max(),hi=-lo;
   npc3d::mesh(i,npc3d::fallenPose,[&](npc3d::V p,npc3d::RGB,float){
    float z=npc3d::rotatedHeight(p,angle);lo=std::min(lo,z);hi=std::max(hi,z);
   },low);
   assert(std::isfinite(lo)&&std::isfinite(hi)&&hi-lo>metric::m(.15f));
   if(std::abs(angle)==90)assert(hi-lo<metric::m(.85f));
   ++tested;
  }
 }
 for(int hz:{30,60,120}){
  buildingaccess::Stair stair;stair.begin(0,0,{0,0},{0,0},{0,30});
  int ticks=0;while(!stair.step(1.f/hz)){assert(++ticks<hz*6);}
  assert(std::abs(stair.elevation()-storey)<.01f);
 }
 std::cout<<"Metric motion, "<<vehicle3d::specs.size()<<" vehicle classes, "<<tested<<" full-volume death rotations and stair height validated\n";
}
