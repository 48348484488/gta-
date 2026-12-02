#pragma once
#include <algorithm>
#include <cmath>
#include <cstring>
namespace vertical {
struct Range {float lo,hi;};
constexpr float standingHeight=1.80f, crouchDrop=.28f, muzzleHeight=1.05f, margin=.03f;
inline Range body(float elevation,float bend){float z=std::max(0.f,elevation);return {z,z+standingHeight-crouchDrop*std::clamp(bend,0.f,1.f)};}
inline float muzzle(float elevation,float bend){return std::max(0.f,elevation)+muzzleHeight-crouchDrop*std::clamp(bend,0.f,1.f);}
inline bool intersects(Range a,float z,float radius=0.f){return std::isfinite(z)&&std::isfinite(radius)&&radius>=0&&z+radius>=a.lo&&z-radius<=a.hi;}
// Only explicitly tuned low props can be cleared. Unknown objects remain solid.
inline float propTop(const char* kind){if(std::strcmp(kind,"bench")==0)return .24f;if(std::strcmp(kind,"crate")==0)return .32f;return INFINITY;}
inline bool clearsProp(const char* kind,float feet){return std::isfinite(feet)&&feet>propTop(kind)+margin;}
}
