#include "../app/src/main/cpp/vehicle_motion.hpp"
#include "../app/src/main/cpp/vehicle3d.hpp"
#include <cassert>
#include <iostream>
int main(){
 using namespace vehiclemotion;
 for(int hz:{30,60,120}){
  State s;float dt=1.f/hz;
  for(int i=0;i<hz;++i)s.step(40,0,8,dt,.8f,1,0);
  assert(std::abs(std::remainder(s.spin-5.f,2*pi))<.001f);
  assert(s.steer>.79f&&s.throttle>.99f);
  assert(std::abs(s.pitch)<.001f&&std::abs(s.roll)<.001f);
  for(int i=0;i<hz;++i)s.step(120,float(i+1)*dt,8,dt,-.6f,0,1);
  assert(s.steer<-.59f&&s.brake>.99f&&s.roll>0);
  for(int i=0;i<hz*3;++i)s.step(0,1,8,dt,0,0,0);
  assert(std::abs(s.pitch)<.001f&&std::abs(s.roll)<.001f&&std::abs(s.steer)<.001f);
  s.reset();assert(!s.ready&&s.spin==0);
 }
 for(unsigned i=0;i<vehicle3d::names.size();++i){
  auto kind=vehicle3d::Kind(i);auto s=vehicle3d::spec(kind);auto c=vehicle3d::cabin(kind);
  assert(c.wheelRadius>0&&c.eyeX<c.wheelX&&std::abs(c.eyeY)<s.width/2);
  int details=0;
  vehicle3d::cabinDetails(kind,[&](auto b){++details;assert(b.w>0&&b.d>0&&b.h>0);assert(b.z+b.h<=s.roof);assert(b.x>=-s.length/2&&b.x+b.w<=s.length/2);});
  assert(details==(kind==vehicle3d::Kind::Moto?0:7));
 }
 std::cout<<"Visual suspension, steering, pedal timing and 15 cockpit bounds validated at 30/60/120 Hz\n";
}
