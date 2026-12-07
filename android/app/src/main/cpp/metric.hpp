#pragma once
#include <algorithm>
#include <cmath>
namespace metric {
inline constexpr float unitsPerMeter=20.f;
constexpr float m(float meters){return meters*unitsPerMeter;}
constexpr float meters(float units){return units/unitsPerMeter;}
constexpr float kmh(float unitsPerSecond){return meters(unitsPerSecond)*3.6f;}
inline constexpr float adultHeight=m(1.78f),eyeHeight=m(1.65f),shoulderRadius=m(.26f);
inline constexpr float walk=m(1.45f),run=m(3.3f),crouch=m(.75f);
inline constexpr float storey=m(2.85f),slab=m(.15f),wall=storey-slab;
inline constexpr float doorHeight=m(2.10f),doorWidth=m(.90f),windowSill=m(.90f),windowHeight=m(1.20f);
inline constexpr float jumpHeight=m(.42f);
inline float movementSpeed(float stick,bool sprint,float bend){
 float n=std::clamp(stick,0.f,1.f);
 if(n<=.12f)return 0;
 float t=(n-.12f)/.88f;
 float base=sprint?run:walk;
 return t*(base+(crouch-base)*std::clamp(bend,0.f,1.f));
}
struct Capsule{float offset,radius;};
inline Capsule vehicleCapsule(float length,float width){return {std::max(0.f,length*.5f-width*.5f),width*.5f};}
}
