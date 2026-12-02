#pragma once
#include <algorithm>
#include <cmath>
namespace animation {
struct Clock {
 float speed=0,phase=0,aim=0,lastDistance=0;
 void reset(float distance=0){speed=phase=aim=0;lastDistance=distance;}
 void step(float dt,float targetSpeed,float distance,bool armed){
  dt=std::clamp(dt,0.f,.05f);
  targetSpeed=std::clamp(targetSpeed,0.f,245.f);
  speed+=std::clamp(targetSpeed-speed,-1400.f*dt,1400.f*dt);
  aim+=std::clamp((armed?1.f:0.f)-aim,-8.f*dt,8.f*dt);
  float travel=std::clamp(distance-lastDistance,0.f,32.f);
  lastDistance=distance;
  float run=std::clamp((speed-175.f)/70.f,0.f,1.f);
  phase=std::fmod(phase+travel/(20.f-4.f*run),6.2831853f);
 }
};
}
