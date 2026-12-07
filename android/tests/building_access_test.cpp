#include "../app/src/main/cpp/building_access.hpp"
#include "../app/src/main/cpp/building_light.hpp"
#include "../app/src/main/cpp/building3d.hpp"
#include <cassert>
#include <iostream>
int main(){
 using namespace buildingaccess;
 for(int hz:{30,60,120})for(int floor:{0,1}){
  Stair s;s.begin(1,floor,{12,14},{12,1},{12,27});float previous=s.elevation();int ticks=0;
  while(true){bool done=s.step(1.f/hz);float z=s.elevation();assert(z>=0&&z<=levelHeight);assert(floor?z<=previous+.001f:z>=previous-.001f);previous=z;++ticks;if(done)break;assert(ticks<hz*6);}
  assert(std::abs(s.elevation()-(floor?0:levelHeight))<.001f);assert(std::abs(float(ticks)/hz-4.35f)<2.f/hz);
  Door d;for(int i=0;i<hz;++i)d.update(1.f/hz,true,true);assert(d.passable()&&d.opening==1);
  for(int i=0;i<hz*2;++i){d.update(1.f/hz,true,false);}assert(d.opening==0);
  for(int i=0;i<hz;++i){d.update(1.f/hz,false,true);}assert(!d.passable());
 }
 using namespace building3d;
 float area=0;for(auto r:subtract({0,0,100,100},{20,20,24,25})){area+=r.w*r.h;assert(!contains(r,32,32));}assert(area==9400);
 buildinglight::Lamp l{0,0,40,95,buildinglight::temperature("house")};
 auto near=buildinglight::evaluate(0,0,30,&l,1),far=buildinglight::evaluate(200,0,0,&l,1);
 assert(near.r>far.r&&near.r>near.b&&far.r==.48f);
 std::cout<<"Stair traversal, animated door, stairwell and interior light regression passed\n";
}
