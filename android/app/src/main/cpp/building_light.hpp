#pragma once
#include <algorithm>
#include <cmath>
#include <string_view>
namespace buildinglight {
struct RGB {float r,g,b;};
struct Lamp {float x,y,z,radius;RGB tint;};
inline RGB temperature(std::string_view kind){
 if(kind=="house"||kind=="safehouse")return {1.f,.86f,.66f};
 if(kind=="club")return {.74f,.72f,1.f};
 if(kind=="bank"||kind=="precinct")return {.89f,.94f,1.f};
 return {1.f,.96f,.86f};
}
inline RGB evaluate(float x,float y,float z,const Lamp* lamps,unsigned count){
 RGB result{.48f,.48f,.50f};
 for(unsigned i=0;i<count;++i){auto l=lamps[i];float d=std::hypot(std::hypot(x-l.x,y-l.y),z-l.z);float a=std::max(0.f,1-d/std::max(1.f,l.radius));a*=a;
  result.r+=l.tint.r*a*.85f;result.g+=l.tint.g*a*.85f;result.b+=l.tint.b*a*.85f;
 }
 return {std::clamp(result.r,0.f,1.2f),std::clamp(result.g,0.f,1.2f),std::clamp(result.b,0.f,1.2f)};
}
}
