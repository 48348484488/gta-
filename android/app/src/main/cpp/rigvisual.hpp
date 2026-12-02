#pragma once
#include "skeleton.hpp"
#include <cmath>
#include <algorithm>
namespace rigvisual {
constexpr float pi=3.14159265358979323846f;
struct Direction {
 int sector=-1;
 void reset(){sector=-1;}
 int choose(float heading){
  if(!std::isfinite(heading))return sector<0?0:sector;
  float h=std::remainder(heading,2*pi);
  int nearest=(int(std::floor(h/(pi*.5f)+.5f))+4)%4;
  if(sector<0||std::abs(std::remainder(h-sector*pi*.5f,2*pi))>pi*.25f+pi/36.f)sector=nearest;
  return sector;
 }
};
inline char textureDirection(int sector){return sector==1?'F':sector==3?'B':'S';}
inline float textureFlip(int sector){return sector==2?-1.f:1.f;}
inline float shade(skeleton::V axis,float heading,float daylight,float sunAngle){
 using namespace skeleton;
 axis=unit(axis);
 float c=std::cos(heading),s=std::sin(heading);
 V view=unit({.8f*c,.8f*s,.6f});
 V normal=view-axis*dot(view,axis);
 if(len(normal)<.001f)normal=view;else normal=unit(normal);
 float lx=std::cos(sunAngle),ly=std::sin(sunAngle);
 V light=unit({-s*lx+c*ly,c*lx+s*ly,.9f});
 float diffuse=std::max(0.f,dot(normal,light));
 return std::clamp(1.f-std::clamp(daylight,0.f,1.f)*.28f*(1.f-diffuse),.72f,1.f);
}
}
