#pragma once
#include <algorithm>
#include <cmath>
#include "metric.hpp"
namespace buildingaccess {
struct Point{float x=0,y=0;};
inline constexpr float levelHeight=metric::storey;
struct Stair {
 int building=-1,from=0;
 float elapsed=0,duration=4.35f;
 Point start{},entry{},exit{};
 bool active()const{return building>=0;}
 void begin(int id,int floor,Point p,Point low,Point high){
  building=id;from=floor;elapsed=0;start=p;entry=floor?high:low;exit=floor?low:high;
  duration=.35f+4.f;
 }
 float progress()const{return std::clamp((elapsed-.35f)/(duration-.35f),0.f,1.f);}
 float elevation()const{return levelHeight*(from?1-progress():progress());}
 Point position()const{
  auto mix=[](Point a,Point b,float t){return Point{a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t};};
  if(elapsed<.35f)return mix(start,entry,std::clamp(elapsed/.35f,0.f,1.f));
  return mix(entry,exit,progress());
 }
 bool step(float dt){elapsed=std::min(duration,elapsed+std::clamp(dt,0.f,.05f));return elapsed>=duration-1e-5f;}
};
struct Door {
 float opening=0,hold=0;
 bool requested=false;
 void update(float dt,bool permitted,bool near){
  dt=std::clamp(dt,0.f,.05f);
  if(permitted&&(near||requested))hold=1.25f;else hold=std::max(0.f,hold-dt);
  requested=false;
  float target=permitted&&hold>0?1.f:0.f;
  opening+=std::clamp(target-opening,-dt*2.8f,dt*2.8f);
 }
 bool passable()const{return opening>=.82f;}
};
}
