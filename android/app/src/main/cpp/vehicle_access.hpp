#pragma once
#include <algorithm>
#include <cmath>
namespace vehicleaccess {
struct Point {float x=0,y=0;};
inline float smooth(float t){t=std::clamp(t,0.f,1.f);return t*t*(3-2*t);}
inline Point mix(Point a,Point b,float t){return {a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t};}
enum class Phase {Idle,Approach,Open,Board,Close,ExitOpen,ExitMove,ExitClose};
struct Sequence {
 Phase phase=Phase::Idle;int car=-1,side=1;float time=0;
 Point start{},outside{},seat{};
 bool active()const{return phase!=Phase::Idle;}
 bool exiting()const{return phase==Phase::ExitOpen||phase==Phase::ExitMove||phase==Phase::ExitClose;}
 void begin(int index,int s,Point from,Point atDoor,Point atSeat,bool exit){
  *this={exit?Phase::ExitOpen:Phase::Approach,index,s,0,from,atDoor,atSeat};
 }
 float duration()const{
  switch(phase){case Phase::Approach:return .65f;case Phase::Open:case Phase::Close:case Phase::ExitOpen:case Phase::ExitClose:return .3f;case Phase::Board:case Phase::ExitMove:return .55f;default:return 1;}
 }
 float progress()const{return smooth(time/duration());}
 float door()const{
  switch(phase){case Phase::Open:case Phase::ExitOpen:return progress();case Phase::Board:case Phase::ExitMove:return 1;case Phase::Close:case Phase::ExitClose:return 1-progress();default:return 0;}
 }
 Point position()const{
  switch(phase){case Phase::Approach:return mix(start,outside,progress());case Phase::Open:return outside;case Phase::Board:return mix(outside,seat,progress());case Phase::Close:case Phase::ExitOpen:return seat;case Phase::ExitMove:return mix(seat,outside,progress());case Phase::ExitClose:return outside;default:return outside;}
 }
 float seated()const{
  switch(phase){case Phase::Board:return progress();case Phase::Close:case Phase::ExitOpen:return 1;case Phase::ExitMove:return 1-progress();default:return 0;}
 }
 // Return true when the final phase completes; the caller commits gameplay ownership.
 bool step(float dt){
  if(!active())return false;
  time+=std::clamp(dt,0.f,.1f);
  while(time>=duration()){
   time-=duration();
   switch(phase){
    case Phase::Approach:phase=Phase::Open;break;case Phase::Open:phase=Phase::Board;break;case Phase::Board:phase=Phase::Close;break;
    case Phase::ExitOpen:phase=Phase::ExitMove;break;case Phase::ExitMove:phase=Phase::ExitClose;break;
    case Phase::Close:case Phase::ExitClose:phase=Phase::Idle;return true;default:return false;
   }
  }return false;
 }
};
}
