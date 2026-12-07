#pragma once
#include <algorithm>
#include <cmath>
#include "vehicle3d.hpp"
namespace vehicleaudio {
struct Mix {float rpm,load,gain,pan;int family,gear;};
inline int family(vehicle3d::Kind k){
 using K=vehicle3d::Kind;
 switch(k){case K::Moto:return 3;case K::Cargo:case K::Van:case K::Swat:case K::Ambulance:case K::Pickup:return 2;
 case K::Sports:case K::Muscle:case K::Convertible:case K::Lowrider:return 1;default:return 0;}
}
inline Mix mix(vehicle3d::Kind kind,float speed,float maxSpeed,float throttle,float distance,float pan,bool own,bool cabin){
 float ratio=std::clamp(std::abs(speed)/std::max(1.f,maxSpeed),0.f,1.f);
 float load=std::clamp(throttle,0.f,1.f);
 // Virtual gears approximate RPM from road speed, not a physical gearbox.
 constexpr float shifts[]={0,.16f,.32f,.51f,.74f,1.01f};
 int gear=1;while(gear<5&&ratio>=shifts[gear])++gear;
 float travel=(ratio-shifts[gear-1])/(shifts[gear]-shifts[gear-1]);
 float rpm=std::clamp(.18f+.60f*travel+.20f*load,.15f,1.f);
 float gain=own?(cabin?.60f:.78f):.58f/(1.f+distance*distance/(95.f*95.f));
 return {rpm,load,std::clamp(gain,0.f,1.f),own?0.f:std::clamp(pan,-1.f,1.f),family(kind),gear};
}
}
