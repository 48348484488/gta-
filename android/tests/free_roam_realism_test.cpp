#include "../app/src/main/cpp/gameplay.hpp"
#include "../app/src/main/cpp/world_light.hpp"
#include <cassert>
#include <iostream>
int main(){
 port::Game g;g.continuousStairs=true;g.cars.clear();g.props.clear();
 int closed=0;
 for(unsigned i=0;i<g.buildingDoors.size();++i){
  auto d=original::doors[i];if(d.building<0)continue;
  float clock=-1;
  for(int t=0;t<1440;t+=15)if(!port::buildingOpen(d.building,port::dayHour(float(t)))){clock=float(t);break;}
  if(clock<0)continue;
  ++closed;g.clock=clock;g.x=d.x+d.w*.5f;g.y=d.y+d.h*.5f;g.upper=0;g.lastInterior=-1;
  g.buildingDoors={};
  for(int t=0;t<60;++t)g.updateBuildingDoors(1.f/60);
  assert(g.buildingDoors[i].passable());
  g.x=24;g.y=24;
  for(int t=0;t<180;++t)g.updateBuildingDoors(1.f/60);
  assert(!g.buildingDoors[i].passable());
 }
 assert(closed>0);
 auto morning=worldlight::at(7,0),noon=worldlight::at(12,0),evening=worldlight::at(17,0),night=worldlight::at(0,1);
 assert(morning.sun[0]<0&&evening.sun[0]>0&&noon.sun[2]>morning.sun[2]);
 assert(noon.sky[2]>night.sky[2]&&night.daylight==0&&noon.daylight==1);
 for(auto v:{morning,noon,evening,night})assert(std::abs(std::hypot(std::hypot(v.sun[0],v.sun[1]),v.sun[2])-1)<.001f);
 std::cout<<"Free-roam scheduled doors tested: "<<closed<<"; directional daylight regression passed\n";
}
