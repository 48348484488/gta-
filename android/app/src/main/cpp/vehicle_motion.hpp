#pragma once
#include <algorithm>
#include <cmath>
namespace vehiclemotion {
inline constexpr float pi=3.14159265358979323846f;
struct State {
 float steer=0,spin=0,pitch=0,roll=0,pitchRate=0,rollRate=0,lastSpeed=0,lastHeading=0;
 float throttle=0,brake=0;bool ready=false;
 void reset(){*this={};}
 void step(float speed,float heading,float radius,float dt,float inputSteer=2.f,float gas=0,float braking=0){
  if(!std::isfinite(speed)||!std::isfinite(heading)||dt<=0)return;
  dt=std::min(dt,.05f);
  if(!ready){lastSpeed=speed;lastHeading=heading;ready=true;}
  const float yaw=std::remainder(heading-lastHeading,2*pi)/dt;
  const float acceleration=std::clamp((speed-lastSpeed)/dt,-450.f,450.f);
  const float steering=inputSteer<=1.f?std::clamp(inputSteer,-1.f,1.f):std::clamp(yaw*.8f,-1.f,1.f);
  steer+=(steering-steer)*(1-std::exp(-10.f*dt));
  spin=std::remainder(spin+speed*dt/std::max(1.f,radius),2*pi);
  // Critically damped cosmetic load transfer; does not modify wheel contacts or handling.
  const float pitchTarget=std::clamp(-acceleration*.00012f,-.065f,.065f);
  const float rollTarget=std::clamp(speed*yaw*.00018f,-.085f,.085f);
  auto spring=[dt](float& value,float& velocity,float target){
   velocity+=(110.f*(target-value)-21.f*velocity)*dt;value+=velocity*dt;
  };
  spring(pitch,pitchRate,pitchTarget);spring(roll,rollRate,rollTarget);
  throttle+=(std::clamp(gas,0.f,1.f)-throttle)*(1-std::exp(-12.f*dt));
  brake+=(std::clamp(braking,0.f,1.f)-brake)*(1-std::exp(-12.f*dt));
  lastSpeed=speed;lastHeading=heading;
 }
 float speedRatio(float maxSpeed)const{return std::clamp(std::abs(lastSpeed)/std::max(1.f,maxSpeed),0.f,1.f);}
};
}
