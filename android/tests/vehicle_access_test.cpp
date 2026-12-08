#include "../app/src/main/cpp/vehicle_access.hpp"
#include <cassert>
#include <iostream>
using namespace vehicleaccess;
int main(){
 for(int fps:{30,60,120})for(bool exit:{false,true}){
  Sequence s;s.begin(3,1,{2,65},{2,38},{2,8},exit);
  unsigned phases=0;int n=0;bool done=false;float last=s.seated();
  for(;n<fps*4&&!done;++n){phases|=1u<<unsigned(s.phase);auto d=s.door();assert(d>=0&&d<=1);float p=s.seated();assert(exit?p<=last+1e-5:p>=last-1e-5);last=p;done=s.step(1.f/fps);}
  assert(done&&!s.active());assert(std::abs(float(n)/fps-(exit?1.15f:1.8f))<=2.f/fps);
  assert(phases==(exit?224u:30u));
 }
 std::cout<<"Entry/exit state transitions verified at 30, 60 and 120 Hz\n";
}
